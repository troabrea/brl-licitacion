import { initializePlatform, platformRoute } from "./platform/store.mjs";
import { startWorker } from "./platform/files.mjs";
import { InputError } from "./platform/assistant.mjs";
import { randomUUID } from "node:crypto";
import { initializeAuth } from "./auth.mjs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import pg from "pg";
import { ref } from "./data.js";
import { seed } from "./engine.js";
import { assignRowKeys, validateExpediente } from "./expediente-data.js";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  connectionTimeoutMillis: 5000,
  statement_timeout: 8000,
});
pool.on("error", (error) =>
  console.error("Conexión PostgreSQL", error.code || error.name),
);

const html = await readFile(
  new URL("./dist/Baroli-Superate-0006.html", import.meta.url),
);
const login = await readFile(new URL("./dist/login.html", import.meta.url));
let auth;
const db = await pool.connect();
try {
  await db.query("BEGIN");
  await db.query(
    "SELECT pg_advisory_xact_lock(hashtext('baroli_expedientes'))",
  );
  await db.query(`CREATE TABLE IF NOT EXISTS expedientes (
    id text PRIMARY KEY,
    revision integer NOT NULL DEFAULT 0,
    data jsonb NOT NULL
  )`);
  await db.query(
    "INSERT INTO expedientes (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING",
    [ref, assignRowKeys(seed(), randomUUID)],
  );
  await initializePlatform(db);
  auth = await initializeAuth(pool);
  await db.query("COMMIT");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  db.release();
}

function json(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

async function readBody(req, isAuth = false, general = false) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > (isAuth ? 8192 : 2 * 1024 * 1024)) {
      req.resume();
      return { status: 413, error: "Solicitud demasiado grande." };
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (isAuth || general) {
      if (body && typeof body === "object" && !Array.isArray(body))
        return { body };
      return { status: 400, error: "Datos inválidos." };
    }
    if (
      Number.isSafeInteger(body?.revision) &&
      body.revision >= 0 &&
      body.revision <= 2147483647 &&
      validateExpediente(body.data, true)
    )
      return { body };
  } catch {
    // An unreadable body is handled like any other invalid document.
  }
  return { status: 400, error: "Expediente o revisión inválida." };
}

const readExpediente = () =>
  pool.query("SELECT revision, data FROM expedientes WHERE id = $1", [ref]);

const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  const path = req.url.split("?", 1)[0];
  try {
    if (path === "/healthz" && req.method === "GET") {
      const result = await pool.query(
        "SELECT 1 FROM expedientes WHERE id = $1",
        [ref],
      );
      return json(res, result.rowCount ? 200 : 503, {
        ok: Boolean(result.rowCount),
      });
    }
    if (path.startsWith("/api/auth/")) {
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return json(res, 400, {});
      const { body, status } = await readBody(req, true);
      if (!body) return json(res, status, {});
      const [result, payload] = await auth.handle(req, res, path, body);
      return json(res, result, payload);
    }
    if (
      (path === "/" || path === "/Baroli-Superate-0006.html") &&
      ["GET", "HEAD"].includes(req.method)
    ) {
      const page = (await auth.authorized(req)) ? html : login;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(req.method === "HEAD" ? undefined : page);
    }
    if (path === "/api/platform" || path.startsWith("/api/platform/")) {
      const user = await auth.authorized(req);
      if (!user) return json(res, 401, { error: "Acceso requerido." });
      return await platformRoute({
        pool,
        req,
        res,
        path,
        actor: user.name,
        readBody,
        json,
      });
    }
    if (path !== "/api/expediente")
      return json(res, 404, { error: "Ruta desconocida." });
    if (!(await auth.authorized(req)))
      return json(res, 401, { error: "Acceso requerido." });
    if (req.method === "GET") {
      const { rows } = await readExpediente();
      return rows.length
        ? json(res, 200, rows[0])
        : json(res, 503, { error: "Expediente no disponible." });
    }
    if (req.method !== "PUT") {
      res.setHeader("Allow", "GET, PUT");
      return json(res, 405, { error: "Método no permitido." });
    }
    if (
      req.headers["sec-fetch-site"] &&
      req.headers["sec-fetch-site"] !== "same-origin"
    )
      return json(res, 403, { error: "Origen no permitido." });
    if (
      req.headers["content-type"]?.split(";", 1)[0].trim().toLowerCase() !==
      "application/json"
    )
      return json(res, 415, { error: "Envía el expediente como JSON." });
    const { body, status, error } = await readBody(req);
    if (!body) return json(res, status, { error });
    const result = await pool.query(
      `UPDATE expedientes SET data = $1, revision = revision + 1
      WHERE id = $2 AND revision = $3 RETURNING revision, data`,
      [body.data, ref, body.revision],
    );
    if (result.rowCount) return json(res, 200, result.rows[0]);
    const { rows } = await readExpediente();
    return rows.length
      ? json(res, 409, rows[0])
      : json(res, 503, { error: "Expediente no disponible." });
  } catch (error) {
    if (error instanceof InputError)
      return json(res, error.status, { error: error.message });
    if (error.code === "23505")
      return json(res, 409, { error: "Ya existe esa referencia." });
    console.error("Solicitud Baroli", error.code || error.name);
    if (!res.destroyed)
      json(res, 503, { error: "Servicio temporalmente no disponible." });
  }
});

const stopWorker = startWorker(pool);
server.requestTimeout = 90000;
server.listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || "127.0.0.1",
  () => {
    console.log(`Baroli Ofertas en el puerto ${server.address().port}`);
  },
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    const stopped = stopWorker();
    server.close(async () => {
      await stopped;
      await pool.end();
    });
  });
}
