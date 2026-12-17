import { h, Fragment } from "preact";
import { useState, useEffect } from "preact/hooks";
import { Sparkles, X, BookOpen } from "lucide-preact";
import { api } from "./client";
import { tasks } from "./model";

export function Audit({ result }) {
  const rows = result.value.rows;
  const total = (k) => +rows.reduce((n, r) => n + r[k], 0).toFixed(3);
  return (
    <>
      {rows.length > 0 && (
        <div class="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Criterio</th>
                <th>Interno</th>
                <th>IA</th>
                <th>Diferencia</th>
                <th>Máximo</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...rows,
                {
                  label: "Total",
                  points: total("points"),
                  suggested: total("suggested"),
                  max: total("max"),
                },
              ].map((r) => (
                <tr>
                  <th>{r.label}</th>
                  <td>{r.points}</td>
                  <td>{r.suggested}</td>
                  <td>{+(r.suggested - r.points).toFixed(3)}</td>
                  <td>{r.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.map((r) => (
        <p>
          <b>{r.label}</b> · {r.reason}
        </p>
      ))}
      <p class="pre">{result.value.text}</p>
      <small>
        Evaluación orientativa de {result.model}. Verifica las referencias y los
        originales.
      </small>
    </>
  );
}

export function Sources({ result }) {
  return (
    <>
      {result.partial && (
        <p>Se usaron fragmentos seleccionados por relevancia.</p>
      )}
      {result.sources.length > 0 ? (
        <details>
          <summary>
            <BookOpen /> Fragmentos citados ({result.sources.length})
          </summary>
          {result.sources.map((s) => (
            <div>
              <b>
                {s.id} · {s.name} · pág. {s.page}
              </b>
              <p class="pre">{s.text}</p>
            </div>
          ))}
        </details>
      ) : (
        <small>Sin citas verificables en esta respuesta.</small>
      )}
    </>
  );
}

export function Assistant({
  row,
  model,
  task: initial,
  label = "",
  original = "",
  close,
  apply,
  field = false,
}) {
  const [task, select] = useState(initial);
  const [files, list] = useState(null),
    [selected, choose] = useState([]);
  const [busy, wait] = useState(false),
    [result, show] = useState(null),
    [error, warn] = useState(""),
    [question, ask] = useState("");
  const base = "/" + row.id;
  useEffect(() => {
    Promise.all([api(base + "/files"), api("/library/files")])
      .then(([local, library]) => {
        const linked = library.filter((f) => row.data.library.includes(f.id));
        list([...local, ...linked]);
        choose(local.filter((f) => f.state === "ready").map((f) => f.id));
      })
      .catch((e) => warn(e.message));
  }, []);
  async function run() {
    wait(true);
    warn("");
    show(null);
    try {
      show(
        await api(base + "/ai", {
          revision: row.revision,
          legacy_revision: row.legacy_revision,
          task,
          question,
          label,
          original,
          files: selected,
        }),
      );
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const output = result?.value;
  return (
    <dialog
      class="ai-modal"
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div class="row">
        <strong>
          <Sparkles size={16} />{" "}
          {field ? "Asistente de redacción" : tasks[task]}
        </strong>
        <button disabled={busy} onClick={close} aria-label="Cerrar">
          <X />
        </button>
      </div>
      <div class="ai-body">
        {!model ? (
          <p>
            La IA está desactivada. Configura OPENROUTER_API_KEY y
            OPENROUTER_MODEL en el servidor.
          </p>
        ) : (
          <>
            {label && <h2>{label}</h2>}
            {field && (
              <div class="tools">
                {["suggest", "improve", "expand", "review", "proof"].map(
                  (t) => (
                    <button
                      class={task === t ? "chosen" : ""}
                      disabled={busy}
                      onClick={() => {
                        select(t);
                        show(null);
                        warn("");
                      }}
                    >
                      {tasks[t]}
                    </button>
                  ),
                )}
              </div>
            )}
            {original && (
              <details open={field}>
                <summary>Texto actual</summary>
                <p class="pre">{original}</p>
              </details>
            )}
            {!result && (
              <>
                <p>
                  Al continuar, OpenRouter recibirá{" "}
                  {task === "extract"
                    ? "los archivos seleccionados"
                    : "las respuestas técnicas guardadas, la consulta y fragmentos de los archivos seleccionados"}
                  . Excluye datos sensibles y revisa el texto antes de usarlo.
                </p>
                <small>Modelo · {model}</small>
                <fieldset disabled={busy}>
                  <legend>Fuentes</legend>
                  {files === null
                    ? "Cargando…"
                    : !files.length
                      ? "Sin archivos. Agrega documentos en Bases y anexos."
                      : files.map((f) => (
                          <label class="tick">
                            <input
                              type="checkbox"
                              disabled={f.state !== "ready"}
                              checked={selected.includes(f.id)}
                              onChange={(e) =>
                                choose(
                                  e.target.checked
                                    ? [...selected, f.id]
                                    : selected.filter((id) => id !== f.id),
                                )
                              }
                            />
                            {f.name}{" "}
                            {f.state !== "ready" ? "· No disponible" : ""}
                          </label>
                        ))}
                </fieldset>
                {task !== "audit" && (
                  <label>
                    {task === "ask"
                      ? "Pregunta"
                      : "Indicaciones adicionales (opcional)"}
                    <textarea
                      rows={3}
                      value={question}
                      disabled={busy}
                      onInput={(e) => ask(e.target.value)}
                    />
                  </label>
                )}
                {error && (
                  <p role="alert" class="danger">
                    {error}
                  </p>
                )}
                <button
                  class="primary"
                  disabled={
                    busy || !files || (task === "ask" && !question.trim())
                  }
                  onClick={run}
                >
                  <Sparkles />
                  {busy ? "Procesando…" : tasks[task]}
                </button>
              </>
            )}
            {result && (
              <>
                {task === "extract" ? (
                  <>
                    <h3>Revisar antes de incorporar</h3>
                    <p>
                      {[
                        output.code,
                        output.title,
                        output.institution,
                        output.deadline,
                        output.budget,
                        output.threshold && "Mínimo " + output.threshold,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p class="pre">{output.schedule}</p>
                    <p>
                      Se completarán los campos vacíos sin sustituir tus
                      respuestas. Desmarca cualquier requisito que quieras
                      omitir.
                    </p>
                    {output.items.map((i) => (
                      <label class="tick">
                        <input
                          type="checkbox"
                          checked={!i.skip}
                          onChange={(e) => {
                            i.skip = !e.target.checked;
                            show({ ...result });
                          }}
                        />
                        {i.area} · {i.title} · {i.max || "Sin puntaje"} ·{" "}
                        {i.source}
                      </label>
                    ))}
                  </>
                ) : task === "audit" ? (
                  <>
                    <Audit result={result} />
                    <p>Informe guardado en Versiones.</p>
                  </>
                ) : (
                  <>
                    <h3>{tasks[task]}</h3>
                    <p class="pre">{output.text}</p>
                  </>
                )}
                <Sources result={result} />
                <div class="tools">
                  {apply &&
                    [
                      "extract",
                      "suggest",
                      "improve",
                      "expand",
                      "draft",
                    ].includes(task) && (
                      <button
                        class="primary"
                        onClick={() => {
                          apply(output);
                          close();
                        }}
                      >
                        Incorporar al borrador
                      </button>
                    )}
                  <button onClick={() => show(null)}>Volver</button>
                  <button onClick={close}>Cerrar</button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
