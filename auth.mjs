import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { twoFactor } from "better-auth/plugins/two-factor";

const origin = new URL(process.env.BETTER_AUTH_URL).origin;
const secure = origin.startsWith("https://");
if (!secure && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
  throw new Error("BETTER_AUTH_URL requiere HTTPS fuera de localhost.");
if (!(process.env.BETTER_AUTH_SECRET?.length >= 32))
  throw new Error("Configura BETTER_AUTH_SECRET con al menos 32 caracteres.");

// Map existing Basic Auth names, including case-sensitive names, to internal IDs.
function internalEmail(name) {
  return createHash("sha256").update(name).digest("hex") + "@baroli.invalid";
}

function seedAccounts() {
  let users;
  try {
    users = JSON.parse(process.env.BAROLI_USERS || "{}");
  } catch {
    throw new Error("BAROLI_USERS debe ser un objeto JSON válido.");
  }
  if (!users || typeof users !== "object" || Array.isArray(users))
    throw new Error(
      "BAROLI_USERS debe ser un objeto de usuarios y contraseñas.",
    );
  return Object.entries(users).map(([name, password]) => {
    if (
      !/^[a-z0-9._@-]+$/i.test(name) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      throw new Error(
        "Revisa BAROLI_USERS. Usa nombres válidos y contraseñas de 8 a 128 caracteres.",
      );
    return { name, email: internalEmail(name), password };
  });
}

const totp = "/two-factor/verify-totp";
const recovery = "/two-factor/verify-backup-code";
const signIn = "/sign-in/email";
const enroll = "/two-factor/enable";
const signOut = "/sign-out";
const routes = new Set([signIn, enroll, totp, recovery, signOut]);

export async function initializeAuth(pool) {
  const users = seedAccounts();
  const auth = betterAuth({
    appName: "Baroli Ofertas",
    database: pool,
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      minPasswordLength: 8,
    },
    plugins: [twoFactor()],
    advanced: {
      useSecureCookies: secure,
      cookiePrefix: "baroli",
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    rateLimit: { enabled: true, storage: "database" },
    session: {
      expiresIn: 12 * 3600,
      disableSessionRefresh: true,
      additionalFields: {
        mfaVerified: { type: "boolean", input: false, defaultValue: false },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before(session, ctx) {
            // An enrollment session must never gain access when another
            // browser finishes setup for the same account.
            const mfaVerified = ctx?.path === totp || ctx?.path === recovery;
            return {
              data: {
                ...session,
                mfaVerified,
                expiresAt: mfaVerified
                  ? session.expiresAt
                  : new Date(Date.now() + 600000),
              },
            };
          },
        },
      },
    },
  });

  // The caller holds the startup advisory lock through migrations and seeding.
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  for (const user of users) {
    const existing = await pool.query('SELECT 1 FROM "user" WHERE email = $1', [
      user.email,
    ]);
    if (!existing.rowCount) await auth.api.signUpEmail({ body: user });
  }
  if (
    !users.length &&
    !(await pool.query('SELECT 1 FROM "user" LIMIT 1')).rowCount
  )
    throw new Error("Define al menos una cuenta inicial en BAROLI_USERS.");

  async function getSession(req) {
    return auth.api.getSession({
      headers: { cookie: req.headers.cookie || "" },
    });
  }

  async function authorized(req) {
    const login = await getSession(req);
    return login?.session.mfaVerified === true &&
      login.user.twoFactorEnabled === true
      ? login.user
      : null;
  }

  // Only expose the five actions used by the login screen and the workspace.
  async function handle(req, res, path, body) {
    const route = path.slice("/api/auth".length);
    if (!routes.has(route)) return [404, {}];
    if (req.headers.origin !== origin) return [403, {}];
    const { username, password, code } = body;
    let input = {};
    if (route === signIn || route === enroll) {
      if (typeof password !== "string" || !password || password.length > 128)
        return [400, {}];
      if (route === signIn) {
        if (typeof username !== "string" || !username) return [400, {}];
        input = { email: internalEmail(username), password };
      } else {
        input = { password, method: "totp" };
      }
    }
    if (route === totp || route === recovery) {
      if (typeof code !== "string" || !code) return [400, {}];
      input = { code, trustDevice: false };
    }

    const session =
      route === enroll || route === totp || route === recovery
        ? await getSession(req)
        : null;
    if (route === enroll && !session) return [401, {}];
    if (session && (session.user.twoFactorEnabled || route === recovery))
      return [403, {}];

    const headers = {
      "content-type": "application/json",
      origin,
      cookie: req.headers.cookie || "",
      "user-agent": req.headers["user-agent"] || "",
      "x-real-ip":
        (secure && req.headers["x-real-ip"]) || req.socket.remoteAddress,
    };
    const request = new Request(origin + path, {
      method: "POST",
      headers,
      body: JSON.stringify(input),
    });
    const response = session
      ? await duringEnrollment(pool, session.user.id, () =>
          auth.handler(request),
        )
      : await auth.handler(request);
    if (!response) return [409, {}];
    const cookies = response.headers.getSetCookie();
    if (route === signOut) {
      const prefix = secure ? "__Secure-" : "";
      cookies.push(
        prefix +
          "baroli.two_factor=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax" +
          (secure ? "; Secure" : ""),
      );
    }
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    const result = await response.json();
    if (!response.ok) return [response.status, { code: result.code }];
    if (route === signIn) return [200, { enroll: !result.twoFactorRedirect }];
    if (route === enroll) {
      const uri = new URL(result.totpURI);
      uri.pathname =
        "/Baroli%20Ofertas:" + encodeURIComponent(session.user.name);
      return [200, { uri: uri.href, codes: result.backupCodes }];
    }
    return [200, { success: true }];
  }
  return { authorized, handle };
}

// Serialize QR replacement and confirmation across browser tabs and replicas.
async function duringEnrollment(pool, userId, run) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const lock = await db.query(
      "SELECT pg_try_advisory_xact_lock(hashtext($1)) AS acquired",
      [userId],
    );
    if (!lock.rows[0].acquired) return null;
    const { rows } = await db.query(
      'SELECT "twoFactorEnabled" FROM "user" WHERE id = $1',
      [userId],
    );
    if (rows[0]?.twoFactorEnabled) return null;
    return await run();
  } finally {
    await db.query("ROLLBACK");
    db.release();
  }
}
