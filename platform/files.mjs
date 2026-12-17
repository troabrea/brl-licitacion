import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ref } from "../data.js";
import { check } from "./assistant.mjs";

export async function seedFiles(db) {
  for (const [id, name] of [
    ["pliego", "Pliego de condiciones LPN-0006.pdf"],
    ["tdr", "Terminos de Referencia.pdf"],
  ]) {
    if (
      (await db.query("SELECT 1 FROM tender_files WHERE id=$1", [id])).rowCount
    )
      continue;
    const content = await readFile(
      new URL("../expediente/bases/" + name, import.meta.url),
    );
    await db.query(
      "INSERT INTO tender_files(id,project,name,content) VALUES($1,$2,$3,$4)",
      [id, ref, name, content],
    );
  }
}

export function extract(name, content, signal) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      "python3",
      [
        fileURLToPath(new URL("./extract.py", import.meta.url)),
        name.split(".").pop().toLowerCase(),
      ],
      {
        signal,
        timeout: 900000,
        maxBuffer: 10000000,
        env: {
          PATH: process.env.PATH,
          LANG: "C.UTF-8",
          PYTHONUTF8: "1",
          TESSDATA_PREFIX: process.env.TESSDATA_PREFIX,
        },
      },
      (error, stdout) => {
        if (error) return reject(error);
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(e);
        }
      },
    );
    child.stdin.on("error", () => {});
    child.stdin.end(content);
  });
}
export function startWorker(pool) {
  // A lease lets a replacement container resume interrupted OCR jobs.
  const controller = new AbortController();
  let pending;
  async function work() {
    try {
      const {
        rows: [file],
      } =
        await pool.query(`UPDATE tender_files SET state='reading',lease=now()+interval '16 minutes'
 WHERE id=(SELECT id FROM tender_files WHERE state='queued' OR (state='reading' AND lease<now()) ORDER BY created LIMIT 1 FOR UPDATE SKIP LOCKED)
 RETURNING id,name,content`);
      if (!file) return;
      let pages;
      try {
        pages = await extract(file.name, file.content, controller.signal);
      } catch {
        if (controller.signal.aborted) {
          await pool.query(
            "UPDATE tender_files SET state='queued',lease=NULL WHERE id=$1",
            [file.id],
          );
          return;
        }
        pages = null;
      }
      await pool.query(
        "UPDATE tender_files SET state=$2,pages=$3 WHERE id=$1",
        [file.id, pages ? "ready" : "failed", JSON.stringify(pages)],
      );
    } catch (e) {
      console.error("Lectura documental", e.code || e.name);
    }
  }
  function checkQueue() {
    if (!pending)
      pending = work().finally(() => {
        pending = null;
      });
  }
  checkQueue();
  const timer = setInterval(checkQueue, 3000);
  timer.unref();
  return () => {
    clearInterval(timer);
    controller.abort();
    return pending;
  };
}
export async function upload(pool, req, project) {
  let name;
  try {
    name = decodeURIComponent(req.headers["x-file-name"] || "");
  } catch {}
  check(
    name &&
      name.length <= 180 &&
      !/[\x00-\x1f/\\]/.test(name) &&
      /\.(pdf|docx|txt)$/i.test(name),
    "Selecciona un PDF, DOCX o TXT.",
  );
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 20 * 1024 * 1024) {
      req.resume();
      check(false, "El archivo supera 20 MB.", 413);
    }
    chunks.push(chunk);
  }
  check(size, "El archivo está vacío.");
  const id = randomUUID();
  await pool.query(
    "INSERT INTO tender_files(id,project,name,content) VALUES($1,$2,$3,$4)",
    [id, project, name, Buffer.concat(chunks)],
  );
  return { id };
}
