import { randomUUID } from "node:crypto";
import { ref } from "../data.js";
import {
  blank,
  profile,
  summary,
  validProfile,
  validProject,
} from "./model.js";
import { assist, check, configured, InputError } from "./assistant.mjs";
import { seedFiles, upload } from "./files.mjs";

export async function initializePlatform(db) {
  await db.query(`
 CREATE TABLE IF NOT EXISTS tender_company(id int primary key, data jsonb NOT NULL,revision int NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS tenders(id text PRIMARY KEY,data jsonb NOT NULL,revision int NOT NULL DEFAULT 0,updated timestamptz NOT NULL DEFAULT now());
 CREATE UNIQUE INDEX IF NOT EXISTS tender_code ON tenders(lower(trim(data->>'code')));
 CREATE TABLE IF NOT EXISTS tender_files(id text PRIMARY KEY,project text REFERENCES tenders(id),name text NOT NULL,content bytea NOT NULL,pages jsonb,state text NOT NULL DEFAULT 'queued',lease timestamptz,created timestamptz DEFAULT now(), archived boolean NOT NULL DEFAULT false);
 CREATE INDEX IF NOT EXISTS tender_scope ON tender_files(project);
 CREATE TABLE IF NOT EXISTS tender_versions(id serial PRIMARY KEY,project text REFERENCES tenders(id),actor text NOT NULL,created timestamptz DEFAULT now(),title text NOT NULL,snapshot jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS tender_usage(project text REFERENCES tenders(id),actor text NOT NULL,created timestamptz DEFAULT now(),model text NOT NULL,tokens int,cost numeric);
 `);
  const {
    rows: [{ data }],
  } = await db.query("SELECT data FROM expedientes WHERE id=$1", [ref]);
  const company = {
    ...profile,
    name: data.name || "",
    rnc: data.rnc || "",
    rep: data.rep || "",
    contact: data.contact || "",
  };
  await db.query(
    "INSERT INTO tender_company(id,data) VALUES(1,$1) ON CONFLICT DO NOTHING",
    [company],
  );
  await db.query(
    "INSERT INTO tenders(id,data) VALUES($1,$2) ON CONFLICT DO NOTHING",
    [
      ref,
      {
        ...blank,
        code: ref,
        title: "Cuidados domiciliarios",
        institution: "Dirección de Desarrollo Social Supérate",
        deadline: "2027-02-11",
        budget: "20000000",
        status: "En preparación",
        threshold: "75",
        company,
      },
    ],
  );
  await seedFiles(db);
}

const conflict =
  "Otra persona guardó cambios. Conserva tu texto y recarga la ficha antes de continuar.";
const absent = "Licitación no encontrada.";
const inflight = new Set();
async function version(db, row, actor, title, report = null) {
  const { id, data, revision, legacy, legacy_revision } = row;
  const files = (
    await db.query(
      "SELECT id,name FROM tender_files WHERE (project=$1 AND NOT archived) OR (project IS NULL AND id=ANY($2::text[])) ORDER BY created",
      [id, data.library],
    )
  ).rows;
  await db.query(
    "INSERT INTO tender_versions(project,actor,title,snapshot) VALUES($1,$2,$3,$4)",
    [
      id,
      actor,
      title,
      { data, revision, legacy, legacy_revision, files, report },
    ],
  );
}
const readSQL =
  "SELECT t.*,e.data AS legacy,e.revision AS legacy_revision FROM tenders t LEFT JOIN expedientes e ON t.id=e.id";
async function transaction(pool, fn) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}

export async function platformRoute({
  pool,
  req,
  res,
  path,
  actor,
  readBody,
  json,
}) {
  const method = req.method;
  const ok = (result) => json(res, 200, result);
  const get = method === "GET";
  if (!get) {
    check(["PUT", "POST"].includes(method), "Método no permitido.", 405);
    check(
      req.headers.origin === new URL(process.env.BETTER_AUTH_URL).origin,
      "Origen no permitido.",
      403,
    );
  }
  const read = async () => {
    check(
      req.headers["content-type"] === "application/json",
      "Se requiere JSON.",
      415,
    );
    const { body, error, status } = await readBody(req, false, true);
    check(body, error, status);
    return body;
  };
  if (path === "/api/platform" && get) {
    const { rows } = await pool.query(readSQL + " ORDER BY t.updated DESC");
    const {
      rows: [company],
    } = await pool.query("SELECT data,revision FROM tender_company WHERE id=1");
    const { rows: usage } = await pool.query(
      "SELECT project, actor,model, count(*) calls,sum(tokens) tokens,sum(cost) cost,count(*) FILTER(WHERE cost IS NULL) unknown FROM tender_usage GROUP BY project,actor,model",
    );
    return ok({
      projects: rows.map((r) => summary(r, r.legacy)),
      company,
      usage,
      actor,
      model: configured() ? process.env.OPENROUTER_MODEL.trim() : "",
    });
  }
  if (path === "/api/platform/company" && method === "PUT") {
    const { data, revision } = await read();
    check(validProfile(data) && Number.isInteger(revision));
    const result = await pool.query(
      "UPDATE tender_company SET data=$1,revision=revision+1 WHERE revision=$2 AND id=1 RETURNING data,revision",
      [data, revision],
    );
    check(result.rowCount, conflict, 409);
    return ok(result.rows[0]);
  }
  if (path === "/api/platform/new" && method === "POST") {
    const { title, code, institution } = await read();
    const {
      rows: [company],
    } = await pool.query("SELECT data FROM tender_company WHERE id=1");
    const data = { ...blank, title, code, institution, company: company.data };
    check(validProject(data), "Revisa los datos de la licitación.");
    const id = randomUUID();
    await pool.query("INSERT INTO tenders(id,data) VALUES($1,$2)", [id, data]);
    return ok({ id });
  }
  const parts = path.match(
    /^\/api\/platform\/([a-zA-Z0-9-]+)(?:\/(files|versions|ai)(?:\/([a-zA-Z0-9-]+))?)?$/,
  );
  check(parts, absent, 404);
  const [, scope, action, key] = parts;
  const id = scope === "library" ? null : scope;
  check(id || action === "files", absent, 404);
  const {
    rows: [row],
  } = id ? await pool.query(readSQL + " WHERE t.id=$1", [id]) : { rows: [] };
  check(!id || row, absent, 404);
  if (action === "files") {
    if (!key && get)
      return ok(
        (
          await pool.query(
            "SELECT id,name,state,created,jsonb_array_length(NULLIF(pages,'null'::jsonb)) AS count FROM tender_files WHERE project IS NOT DISTINCT FROM $1 AND NOT archived ORDER BY created",
            [id],
          )
        ).rows,
      );
    if (!key && method === "POST") {
      check(
        req.headers["content-type"] === "application/octet-stream",
        "Formato inválido.",
        415,
      );
      return ok(await upload(pool, req, id));
    }
    if (key && get) {
      const {
        rows: [file],
      } = await pool.query(
        "SELECT name,content FROM tender_files WHERE project IS NOT DISTINCT FROM $1 AND id=$2",
        [id, key],
      );
      check(file, "Archivo no encontrado.", 404);
      res.writeHead(200, {
        "Content-Type": "application/octet-stream",
        "Content-Disposition":
          "attachment; filename*=UTF-8''" + encodeURIComponent(file.name),
      });
      return res.end(file.content);
    }
    if (key && method === "POST") {
      const { archive } = await read();
      check(archive === true);
      await pool.query(
        "UPDATE tender_files SET archived=true WHERE project IS NOT DISTINCT FROM $1 AND id=$2",
        [id, key],
      );
      return ok({});
    }
  }
  if (get && !action) return ok(row);
  if (!action && method === "PUT") {
    const { data, revision } = await read();
    check(
      validProject(data) && Number.isInteger(revision),
      "Verifica los campos, montos y puntajes máximos.",
    );
    check(
      id !== ref || (data.code === ref && !data.items.length),
      "El expediente original conserva su código y matriz.",
    );
    const files = await pool.query(
      "SELECT id FROM tender_files WHERE project IS NULL AND id=ANY($1::text[])",
      [data.library],
    );
    check(
      files.rowCount === data.library.length,
      "Revisa la selección de la biblioteca.",
    );
    return ok(
      await transaction(pool, async (db) => {
        const saved = await db.query(
          "UPDATE tenders SET data=$1, revision=revision+1, updated=now() WHERE id=$2 AND revision=$3 RETURNING *",
          [data, id, revision],
        );
        check(saved.rowCount, conflict, 409);
        const current = { ...row, ...saved.rows[0] };
        if (
          row.data.status !== data.status ||
          row.data.proposal !== data.proposal ||
          JSON.stringify(row.data.items) !== JSON.stringify(data.items)
        ) {
          await version(db, row, actor, "Antes de editar · " + row.data.status);
          await version(db, current, actor, data.status);
        }
        return current;
      }),
    );
  }
  if (action === "versions" && get) {
    if (!key)
      return ok(
        (
          await pool.query(
            "SELECT id,title,created,actor FROM tender_versions WHERE project=$1 ORDER BY id DESC",
            [id],
          )
        ).rows,
      );
    check(/^\d{1,9}$/.test(key));
    const {
      rows: [v],
    } = await pool.query(
      "SELECT snapshot FROM tender_versions WHERE project=$1 AND id=$2",
      [id, key],
    );
    check(v, "Versión no encontrada.", 404);
    return ok(v.snapshot);
  }
  if (!key && method === "POST" && ["versions", "ai"].includes(action)) {
    const body = await read();
    check(
      body.revision === row.revision &&
        body.legacy_revision === row.legacy_revision,
      conflict,
      409,
    );
    if (action === "versions") {
      check(
        typeof body.title === "string" &&
          body.title.trim() &&
          body.title.length <= 150,
      );
      await version(pool, row, actor, body.title);
      return ok({});
    }
    check(
      !inflight.has(actor),
      "Espera a que termine la consulta anterior.",
      429,
    );
    check(
      Array.isArray(body.files) &&
        body.files.length <= 40 &&
        body.files.every((x) => typeof x === "string"),
    );
    check(
      id !== ref || body.task !== "extract",
      "Supérate mantiene su matriz original.",
    );
    inflight.add(actor);
    try {
      const { rows: files } = await pool.query(
        `SELECT id,name,pages FROM tender_files WHERE state='ready' AND NOT archived AND id=ANY($2::text[]) AND (project=$1 OR (project IS NULL AND id=ANY($3::text[]))) ORDER BY created`,
        [id, body.files, row.data.library],
      );
      check(
        files.length === body.files.length,
        "Hay archivos pendientes, retirados o ajenos al proyecto.",
      );
      const meter = async (model, usage) =>
        pool.query(
          "INSERT INTO tender_usage(project,actor,model,tokens,cost) VALUES($1,$2,$3,$4,$5)",
          [
            id,
            actor,
            model,
            Number.isSafeInteger(usage?.total_tokens)
              ? usage.total_tokens
              : null,
            Number.isFinite(usage?.cost) ? usage.cost : null,
          ],
        );
      const result = await assist({
        body,
        data: row.data,
        legacy: row.legacy,
        files,
        meter,
      });
      if (body.task === "audit")
        await version(pool, row, actor, "Auditoría IA", result);
      return ok(result);
    } finally {
      inflight.delete(actor);
    }
  }
  throw new InputError("Ruta no disponible.", 404);
}
