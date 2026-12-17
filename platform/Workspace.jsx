import { h, Fragment } from "preact";
import { useState, useEffect } from "preact/hooks";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Plus,
  Library,
  Files,
  ChartNoAxesCombined,
  LogOut,
  Sparkles,
  FileDown,
  Upload,
  Download,
  Archive,
  Search,
  Check,
  ChevronRight,
  Trash2,
  History,
} from "lucide-preact";
import { Brand } from "../Brand";
import { signOut } from "../access";
import { ref } from "../data";
import { money, save, word } from "../docs";

import { api, projectLink } from "./client";
import { Assistant, Audit, Sources } from "./AI";
import { downloadOffer } from "./offers";
import {
  companyFields,
  statuses,
  areas,
  criterion,
  evaluate,
  tasks,
  validProject,
} from "./model";

function Field({
  title,
  value = "",
  change,
  type = "text",
  disabled = false,
  options,
}) {
  const props = {
    value,
    disabled,
    onInput: (e) => change(e.currentTarget.value),
  };
  return (
    <label>
      {title}
      {options ? (
        <select {...props}>
          {options.map((x) => (
            <option value={x} selected={value === x}>
              {x}
            </option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea rows={4} {...props} />
      ) : (
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          step="any"
          {...props}
        />
      )}
    </label>
  );
}
function Profile({ data, change }) {
  return (
    <div class="grid">
      {Object.entries(companyFields).map(([k, title], i) => (
        <Field
          title={title}
          value={data[k]}
          type={i > 3 ? "area" : "text"}
          change={(v) => change({ ...data, [k]: v })}
        />
      ))}
    </div>
  );
}
function useUnsavedWarning(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
const fileState = {
  ready: "Disponible",
  queued: "En cola",
  reading: "Leyendo texto…",
  failed: "Sin texto · Prueba con TXT",
};
function LibraryPanel({ id = "library", linked, change }) {
  const [files, list] = useState([]),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const path = "/" + id + "/files";
  async function load() {
    try {
      list(await api(path));
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    load();
  }, [id]);
  useEffect(() => {
    if (files.some((f) => ["reading", "queued"].includes(f.state))) {
      const timer = setTimeout(load, 4000);
      return () => clearTimeout(timer);
    }
  }, [files]);
  async function upload(e) {
    const items = Array.from(e.target.files);
    e.target.value = "";
    warn("");
    wait(true);
    try {
      for (const f of items) {
        if (f.size > 20 * 1024 * 1024)
          throw new Error(f.name + " supera 20 MB.");
        await api(path, null, "POST", f);
      }
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
      load();
    }
  }
  return (
    <section class="box">
      <div class="row head">
        <h2>
          {linked
            ? "Fuentes de la empresa"
            : id === "library"
              ? "Biblioteca de Baroli"
              : "Bases y anexos"}
        </h2>
        {!linked && (
          <label class="upload">
            <Upload size={16} />
            {busy ? "Subiendo…" : "Subir archivos"}
            <input
              disabled={busy}
              type="file"
              accept=".pdf,.docx,.txt"
              multiple
              onChange={upload}
            />
          </label>
        )}
      </div>
      <p>
        {linked
          ? "Marca los archivos que esta licitación podrá consultar y guarda la ficha."
          : (id === "library"
              ? "Comparte contratos, CV, certificaciones, políticas y propuestas anteriores. "
              : "Carga el pliego, los TDR, adendas y soportes de este proyecto. ") +
            "PDF, DOCX o TXT de hasta 20 MB. El OCR puede introducir errores."}
      </p>
      {error && (
        <p class="danger" role="alert">
          {error}
        </p>
      )}
      {!files.length && <small>Sin archivos disponibles.</small>}
      {files.map((f) => (
        <div class="record">
          {linked && (
            <input
              aria-label={"Vincular " + f.name}
              type="checkbox"
              checked={linked.includes(f.id)}
              onChange={(e) =>
                change(
                  e.target.checked
                    ? [...linked, f.id]
                    : linked.filter((x) => x !== f.id),
                )
              }
            />
          )}
          <a href={"/api/platform" + path + "/" + f.id} download={f.name}>
            <Download size={16} />
            {f.name}
          </a>
          <small>
            {fileState[f.state]}
            {f.count ? " · " + f.count + " pág." : ""}
          </small>
          {!linked && (
            <button
              title="Retirar de la lista"
              aria-label={"Retirar " + f.name}
              onClick={async () => {
                if (
                  confirm(
                    "¿Retirar el archivo de las consultas futuras? Las versiones conservan el original.",
                  )
                )
                  try {
                    await api(path + "/" + f.id, { archive: true });
                    load();
                  } catch (e) {
                    warn(e.message);
                  }
              }}
            >
              <Archive />
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
function Portfolio({ home }) {
  const [filter, setFilter] = useState(""),
    [status, choose] = useState("Todas"),
    [create, toggle] = useState(false),
    [form, set] = useState({}),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const visible = home.projects.filter(
    (p) =>
      (status === "Todas" || status === p.status) &&
      [p.title, p.code, p.institution]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const won = home.projects.filter((x) => x.status === "Adjudicada");
  const closed =
    won.length +
    home.projects.filter((x) => x.status === "No adjudicada").length;
  const active = home.projects.filter((x) => statuses.indexOf(x.status) < 5);
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Santo_Domingo",
  });
  const deadline = active
    .filter((x) => statuses.indexOf(x.status) < 3)
    .map((x) => x.deadline)
    .filter((day) => day >= today)
    .sort()[0];
  async function add(e) {
    e.preventDefault();
    wait(true);
    try {
      const { id } = await api("/new", form);
      location.assign(projectLink(id, "files"));
    } catch (e) {
      warn(e.message);
      wait(false);
    }
  }
  return (
    <>
      <div class="row pagehead">
        <div>
          <h1>Licitaciones</h1>
          <p>Desde la evaluación inicial hasta la adjudicación.</p>
        </div>
        <button class="primary" onClick={() => toggle(!create)}>
          <Plus />
          Nueva licitación
        </button>
      </div>
      {create && (
        <form class="box" onSubmit={add}>
          <h2>Identificar proceso</h2>
          <div class="grid">
            {Object.entries({
              code: "Referencia",
              title: "Nombre del proyecto",
              institution: "Institución",
            }).map(([k, t]) => (
              <Field
                title={t}
                value={form[k]}
                change={(v) => set({ ...form, [k]: v })}
              />
            ))}
          </div>
          <p>
            El proyecto comenzará con una copia del perfil actual. En el
            siguiente paso podrás cargar las bases.
          </p>
          {error && (
            <p role="alert" class="danger">
              {error}
            </p>
          )}
          <button class="primary" disabled={busy}>
            Crear y cargar bases <ArrowRight />
          </button>{" "}
          <button type="button" class="outline" onClick={() => toggle(false)}>
            Cancelar
          </button>
        </form>
      )}
      <div class="portfolio-stats">
        {[
          ["En curso", active.length],
          ["Próximo cierre", deadline || "Sin fecha"],
          ["Adjudicadas", won.length],
          [
            "Tasa de éxito",
            closed
              ? Math.round((100 * won.length) / closed) + " %"
              : "Sin resultados",
          ],
        ].map(([k, v]) => (
          <div>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <section class="box">
        <div class="row head">
          <h2>Expedientes ({visible.length})</h2>
          <div class="portfolio-filter">
            <Search size={16} />
            <input
              aria-label="Buscar licitación"
              placeholder="Buscar licitación"
              value={filter}
              onInput={(e) => setFilter(e.target.value)}
            />
            <select
              aria-label="Filtrar por estado"
              onChange={(e) => choose(e.target.value)}
            >
              {["Todas", ...statuses].map((s) => (
                <option>{s}</option>
              ))}
            </select>
          </div>
        </div>
        {visible.map((p) => (
          <a class="project-row" href={projectLink(p.id)}>
            <div>
              <small>{p.code}</small>
              <h2>{p.title}</h2>
              <small>{p.institution}</small>
            </div>
            <div>
              <span class="tag blue">{p.status}</span>
              <small>Cierre · {p.deadline || "Por definir"}</small>
            </div>
            <div>
              <small>
                {p.total
                  ? p.n + " / " + p.total + " verificaciones"
                  : "Sin requisitos"}
              </small>
              <div class="track">
                <i
                  style={{ width: (p.total ? (100 * p.n) / p.total : 0) + "%" }}
                />
              </div>
            </div>
            <ChevronRight size={19} />
          </a>
        ))}
        {!visible.length && <p>No hay coincidencias para este filtro.</p>}
      </section>
      <section class="box">
        <h2>Resultados comerciales</h2>
        <p>
          Montos ofertados en procesos adjudicados ·{" "}
          <b>{money(won.reduce((n, p) => n + Number(p.amount), 0))}</b>
        </p>
        <small>
          La tasa compara adjudicadas y no adjudicadas. Solo se suman importes
          registrados en las fichas.
        </small>
      </section>
    </>
  );
}
function Company({ home }) {
  const [row, ready] = useState(home.company),
    [d, set] = useState(row.data),
    [message, notify] = useState("");
  useUnsavedWarning(d !== row.data);
  async function commit() {
    try {
      const saved = await api(
        "/company",
        { revision: row.revision, data: d },
        "PUT",
      );
      ready(saved);
      set(saved.data);
      notify("Perfil guardado.");
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <>
      <h1>Mi empresa</h1>
      <p>
        Datos reutilizables para nuevas licitaciones. Los expedientes anteriores
        conservan su propia copia.
      </p>
      <section class="box">
        <Profile
          data={d}
          change={(v) => {
            set(v);
            notify("");
          }}
        />
        <button class="primary" onClick={commit}>
          Guardar perfil
        </button>
        <p role="status">{message}</p>
      </section>
    </>
  );
}
function Usage({ home }) {
  return (
    <>
      <h1>Uso de IA</h1>
      <p>
        {home.model
          ? "Modelo · " + home.model
          : "IA desactivada. Faltan las variables del servidor."}
      </p>
      <section class="box">
        <h2>Consumo acumulado de OpenRouter</h2>
        <p>
          Los costos y tokens son los que informa el proveedor. Las llamadas sin
          costo informado se señalan con un asterisco.
        </p>
        <div class="scroll-table">
          <table>
            <thead>
              <tr>
                {[
                  "Licitación",
                  "Usuario",
                  "Modelo",
                  "Consultas",
                  "Tokens",
                  "USD",
                ].map((x) => (
                  <th>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {home.usage.map((u) => (
                <tr>
                  <td>{home.projects.find((x) => x.id === u.project)?.code}</td>
                  <td>{u.actor}</td>
                  <td>{u.model}</td>
                  <td>{u.calls}</td>
                  <td>{u.tokens ?? "—"}</td>
                  <td>
                    {u.cost ?? "—"}
                    {+u.unknown ? "*" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!home.usage.length && <p>Sin consultas registradas.</p>}
      </section>
    </>
  );
}
function Versions({ row, restore }) {
  const [versions, list] = useState([]),
    [old, show] = useState(null),
    [error, warn] = useState(""),
    [title, set] = useState("");
  const path = "/" + row.id + "/versions";
  function load() {
    api(path)
      .then(list)
      .catch((e) => warn(e.message));
  }
  useEffect(load, []);
  async function run(fn) {
    try {
      warn("");
      await fn();
    } catch (e) {
      warn(e.message);
    }
  }
  async function snapshot() {
    await api(path, {
      title,
      revision: row.revision,
      legacy_revision: row.legacy_revision,
    });
    set("");
    load();
  }
  const prior = old?.data;
  return (
    <section class="box">
      <h2>Historial del expediente</h2>
      <p>
        Los cambios de estado, las ediciones del texto de la propuesta y las
        auditorías generan versiones. También puedes guardar una copia en
        cualquier momento.
      </p>
      <div class="portfolio-filter">
        <input
          value={title}
          maxLength={150}
          placeholder="Nombre de esta versión"
          onInput={(e) => set(e.target.value)}
        />
        <button
          class="outline"
          disabled={!title.trim()}
          onClick={() => run(snapshot)}
        >
          <History />
          Guardar versión
        </button>
      </div>
      {error && <p class="danger">{error}</p>}
      {versions.map((v) => (
        <button
          class="record"
          onClick={() => run(async () => show(await api(path + "/" + v.id)))}
        >
          <strong>{v.title}</strong>
          <small>
            {new Date(v.created).toLocaleString("es-DO")} · {v.actor}
          </small>
          <ChevronRight />
        </button>
      ))}
      {old && (
        <dialog
          class="ai-modal"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show(null)}
        >
          <div class="row">
            <strong>
              {prior.code} · {prior.status}
            </strong>
            <button onClick={() => show(null)}>Cerrar</button>
          </div>
          <div class="ai-body">
            {old.report && (
              <>
                <Audit result={old.report} />
                <Sources result={old.report} />
              </>
            )}
            <small>
              {prior.title} · {prior.institution} · {prior.deadline}
            </small>
            <h3>Datos de la empresa</h3>
            <p class="pre">
              {Object.values(prior.company).filter(Boolean).join("\n")}
            </p>
            <h3>Texto guardado</h3>
            <p class="pre">{prior.proposal || "Sin texto adicional"}</p>
            {prior.proposal !== row.data.proposal && (
              <>
                <h3>Texto actual</h3>
                <p class="pre">{row.data.proposal || "Sin texto adicional"}</p>
              </>
            )}
            {prior.items.map((i, n) => (
              <details>
                <summary>{i.title}</summary>
                <p class="pre">{i.answer}</p>
                <p>Soporte · {i.evidence}</p>
                {row.data.items[n]?.title === i.title && (
                  <p class="pre">Actual · {row.data.items[n].answer}</p>
                )}
              </details>
            ))}
            <h3>Archivos de la versión</h3>
            {old.files.map((f) => (
              <a
                class="record"
                href={
                  "/api/platform/" +
                  (prior.library.includes(f.id) ? "library" : row.id) +
                  "/files/" +
                  f.id
                }
              >
                <FileDown />
                {f.name}
              </a>
            ))}
            <div class="tools">
              <button
                class="outline"
                onClick={() =>
                  save(
                    JSON.stringify(old, null, 2),
                    "version.json",
                    "application/json",
                  )
                }
              >
                Descargar copia JSON
              </button>
              {old.legacy ? (
                <>
                  <button
                    onClick={() =>
                      save(
                        JSON.stringify({ version: 2, data: old.legacy }),
                        "Baroli-respaldo.json",
                        "application/json",
                      )
                    }
                  >
                    Respaldo de Supérate
                  </button>
                  <small>
                    Para recuperar las respuestas originales, usa Datos y
                    respaldo en el panel de Supérate.
                  </small>
                </>
              ) : (
                <button
                  onClick={() => run(() => downloadOffer(prior, "proposal"))}
                >
                  Word de esta versión
                </button>
              )}
              <button
                class="primary"
                onClick={() => {
                  show(null);
                  restore(prior);
                }}
              >
                Recuperar ficha como borrador
              </button>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}

function Tender({ home, initial, section }) {
  const [row, ready] = useState(initial),
    [d, set] = useState(row.data),
    [tab, open] = useState(section || "info"),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [assistant, assist] = useState(null);
  const legacy = !!row.legacy,
    dirty = d !== row.data;
  useUnsavedWarning(dirty);
  const evaluation = evaluate(d, row.legacy);
  const sum = (k) => +evaluation.rows.reduce((n, r) => n + r[k], 0).toFixed(3);
  const update = (patch) => {
    set({ ...d, ...patch });
    warn("");
  };
  const field = (key, title, type, options) => (
    <Field
      disabled={legacy && key === "code"}
      value={d[key]}
      title={title}
      type={type}
      options={options}
      change={(v) => update({ [key]: v })}
    />
  );
  function edit(index, patch) {
    update({
      items: d.items.map((x, i) =>
        i === index ? { ...x, done: false, ...patch } : x,
      ),
    });
  }
  async function run(fn) {
    wait(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(e.message);
      window.scrollTo(0, 0);
    } finally {
      wait(false);
    }
  }
  async function commit() {
    if (!validProject(d))
      throw new Error(
        "Revisa la referencia, el nombre, la institución y los puntajes. Usa importes positivos con hasta cuatro decimales y puntos dentro de cada máximo.",
      );
    const saved = await api(
      "/" + row.id,
      { revision: row.revision, data: d },
      "PUT",
    );
    ready(saved);
    set(saved.data);
  }
  function applyExtract(output) {
    const next = { ...d, items: [...d.items] };
    for (const [key, v] of Object.entries(output)) {
      if (key !== "items" && !d[key] && v) next[key] = v;
    }
    for (const { skip, ...item } of output.items) {
      if (
        !skip &&
        !next.items.some((x) => x.title === item.title && x.area === item.area)
      )
        next.items.push(item);
    }
    set(next);
    open("items");
  }
  function ai(task, options = {}) {
    return (
      <button
        class="outline"
        disabled={busy || dirty}
        onClick={() => assist({ task, ...options })}
      >
        <Sparkles />
        {options.field ? "Asistente IA" : tasks[task]}
      </button>
    );
  }
  const tabs = {
    info: "Ficha",
    files: "Bases y anexos",
    ...(!legacy && { items: "Requisitos" }),
    offer: "Preparar oferta",
    ai: "Evaluación IA",
    history: "Versiones",
  };
  const original = (
    <a class="primary" href="/?superate=1">
      Abrir panel de Supérate <ArrowRight />
    </a>
  );
  return (
    <>
      <a class="link" href="/">
        <ArrowLeft /> Licitaciones
      </a>
      <div class="row pagehead">
        <div>
          <small>
            {row.data.code} · {row.data.institution}
          </small>
          <h1>{row.data.title}</h1>
        </div>
        {legacy && original}
      </div>
      <div class="project-nav">
        {Object.entries(tabs).map(([k, t]) => (
          <button class={tab === k ? "chosen" : ""} onClick={() => open(k)}>
            {t}
          </button>
        ))}
      </div>
      <div class="row project-save">
        <span role="status">
          {dirty
            ? "Cambios sin guardar · Guarda para usar la IA y el historial."
            : busy
              ? "Guardando…"
              : "Ficha guardada · Revisión " + row.revision}
        </span>
        <button
          class="primary"
          disabled={busy || !dirty}
          onClick={() => run(commit)}
        >
          <Check />
          Guardar cambios
        </button>
      </div>
      {error && (
        <div class="alert" role="alert">
          {error}
          <button
            onClick={() =>
              save(JSON.stringify(d, null, 2), "ficha.json", "application/json")
            }
          >
            Exportar mi copia
          </button>
        </div>
      )}
      <fieldset disabled={busy} class="project-body">
        {tab === "info" && (
          <>
            <section class="box">
              <div class="row head">
                <h2>Datos del proceso</h2>
                <span class="tag blue">{d.status}</span>
              </div>
              <div class="grid">
                {field("code", "Referencia")}
                {field("title", "Nombre del proyecto")}
                {field("institution", "Institución")}
                {field("status", "Estado", "text", statuses)}
                {field("deadline", "Fecha de cierre", "date")}
                {field("budget", "Presupuesto de referencia (RD$)", "number")}
                {field("threshold", "Puntaje mínimo", "number")}
                {field("amount", "Monto ofertado (RD$)", "number")}
                {field("schedule", "Calendario y condiciones", "area")}
                {field(
                  "notes",
                  "Notas internas y motivo del resultado",
                  "area",
                )}
              </div>
            </section>
            {!legacy && (
              <section class="box">
                <div class="row head">
                  <h2>Empresa en esta licitación</h2>
                  <button
                    class="outline"
                    onClick={() => {
                      if (
                        confirm(
                          "¿Sustituir los datos de la empresa en este borrador por el perfil actual?",
                        )
                      )
                        update({ company: home.company.data });
                    }}
                  >
                    Traer perfil actual
                  </button>
                </div>
                <Profile
                  data={d.company}
                  change={(company) => update({ company })}
                />
              </section>
            )}
            {legacy && (
              <p>
                El panel original conserva los datos de la empresa, la
                evaluación y los importes de Supérate. Los campos de esta ficha
                son para el seguimiento comercial.
              </p>
            )}
          </>
        )}
        {tab === "files" && (
          <>
            <LibraryPanel id={row.id} />
            <LibraryPanel
              linked={d.library}
              change={(library) => update({ library })}
            />
            {!legacy && (
              <section class="box">
                <h2>Construir la matriz</h2>
                <p>
                  Revisa las bases y confirma cada requisito antes de guardarlo.
                  También puedes definirlos manualmente.
                </p>
                {ai("extract", { apply: applyExtract })}{" "}
                <button class="outline" onClick={() => open("items")}>
                  Ver requisitos
                </button>
              </section>
            )}
          </>
        )}
        {tab === "items" && !legacy && (
          <section class="box">
            <div class="row head">
              <h2>Requisitos y respuestas</h2>
              {ai("extract", { apply: applyExtract })}
            </div>
            <p>
              {evaluation.n} de {evaluation.total} verificaciones con evidencia
              · {sum("points")} / {sum("max")} puntos. Solo cuentan los puntos
              de requisitos verificados con soporte indicado.
            </p>
            {d.items.map((item, i) => {
              const input = (key, title, type, options) => (
                <Field
                  title={title}
                  type={type}
                  value={item[key]}
                  options={options}
                  change={(v) => edit(i, { [key]: v })}
                />
              );
              return (
                <details class="requirement" key={i}>
                  <summary>
                    <ChevronRight size={16} />
                    <div>
                      <strong>
                        {i + 1}. {item.title || "Nuevo requisito"}
                      </strong>
                      <small>
                        {item.area} ·{" "}
                        {item.done && item.evidence.trim()
                          ? "Con soporte"
                          : "Por revisar"}{" "}
                        · Máximo {item.max || 0}
                      </small>
                    </div>
                  </summary>
                  <div class="fold">
                    <div class="grid">
                      {input("title", "Requisito")}
                      {input("area", "Área", "text", areas)}
                      {input("source", "Fuente y página")}
                      {input("evidence", "Evidencia / archivo")}
                      {input("max", "Máximo", "number")}
                      {input("points", "Puntos estimados", "number")}
                    </div>
                    {input("answer", "Respuesta", "area")}
                    <div class="tools">
                      {ai("suggest", {
                        label: item.title,
                        original: item.answer,
                        field: true,
                        apply: (r) => edit(i, { answer: r.text, done: false }),
                      })}
                      <label class="tick">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={(e) => edit(i, { done: e.target.checked })}
                        />
                        Verificado
                      </label>
                      <button
                        class="danger"
                        onClick={() => {
                          if (confirm("¿Quitar este requisito del borrador?"))
                            update({
                              items: d.items.filter((_, j) => i !== j),
                            });
                        }}
                      >
                        <Trash2 />
                        Quitar
                      </button>
                    </div>
                  </div>
                </details>
              );
            })}
            <button
              class="outline"
              onClick={() => {
                update({ items: [...d.items, { ...criterion }] });
                requestAnimationFrame(() => {
                  const latest =
                    document.querySelectorAll(".requirement")[d.items.length];
                  if (latest) {
                    latest.open = true;
                    latest.querySelector("input")?.focus();
                  }
                });
              }}
            >
              <Plus />
              Agregar requisito
            </button>
          </section>
        )}
        {tab === "offer" && (
          <section class="box">
            <div class="row head">
              <h2>Propuesta técnica</h2>
              {ai("draft", {
                original: d.proposal,
                apply: (r) => update({ proposal: r.text }),
              })}
            </div>
            <p>
              {legacy
                ? "Este borrador adicional es independiente de los Word del panel original. Allí puedes preparar los dos sobres de Supérate."
                : "El Word incluye este texto y las respuestas de las áreas no económicas. Revisa requisitos, precios, firmas y formularios oficiales por separado."}
            </p>
            {field("proposal", "Texto de la propuesta", "area")}
            <div class="tools">
              {legacy ? (
                <>
                  {original}
                  <button
                    class="outline"
                    disabled={!d.proposal}
                    onClick={() =>
                      run(async () =>
                        save(
                          await word({
                            id: "IA",
                            title: "Propuesta técnica",
                            body: [d.proposal],
                            folder: "Sobre A",
                          }),
                          "Propuesta-adicional.docx",
                        ),
                      )
                    }
                  >
                    Word adicional
                  </button>
                </>
              ) : (
                <>
                  <button
                    class="primary"
                    onClick={() => run(() => downloadOffer(d, "proposal"))}
                  >
                    <FileDown />
                    Generar propuesta
                  </button>
                  <button
                    class="outline"
                    onClick={() => run(() => downloadOffer(d, "A"))}
                  >
                    Sobre A · ZIP
                  </button>
                </>
              )}
            </div>
            {!legacy && (
              <>
                <h3>Oferta económica</h3>
                {field("amount", "Monto ofertado (RD$)", "number")}
                {field("breakdown", "Desglose e impuestos", "area")}
                <button
                  class="outline"
                  onClick={() => run(() => downloadOffer(d, "B"))}
                >
                  Sobre B · ZIP
                </button>
              </>
            )}
          </section>
        )}
        {tab === "ai" && (
          <section class="box">
            <h2>Evaluación independiente</h2>
            <p>
              Autoevaluación · {sum("points")} / {sum("max")} puntos{" "}
              {d.threshold && " · Mínimo de trabajo " + d.threshold}
            </p>
            <p>
              El modelo recibe los requisitos, máximos, respuestas técnicas y
              documentos seleccionados. La comparación se calcula después. Los
              importes del formulario económico quedan fuera del análisis. El
              informe se guarda en Versiones.
            </p>
            <div class="tools">
              {ai("audit")}
              {ai("ask")}
            </div>
            {!home.model && (
              <p>
                IA desactivada. Configura las variables de OpenRouter en el
                servidor.
              </p>
            )}
          </section>
        )}
        {tab === "history" &&
          (dirty ? (
            <p>Guarda la ficha para consultar las versiones.</p>
          ) : (
            <Versions
              row={row}
              restore={(data) => {
                set(data);
                open("info");
              }}
            />
          ))}
      </fieldset>
      {assistant && (
        <Assistant
          {...assistant}
          model={home.model}
          row={row}
          close={() => assist(null)}
        />
      )}
    </>
  );
}

export function Platform() {
  const params = new URLSearchParams(location.search),
    project = params.get("project"),
    tab = params.get("view") || "projects";
  useEffect(() => {
    const refresh = (e) => {
      if (e.persisted) location.reload();
    };
    const channel =
      window.BroadcastChannel && new BroadcastChannel("baroli-logout");
    if (channel) channel.onmessage = () => location.replace("/");
    window.addEventListener("pageshow", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const [home, load] = useState(null),
    [row, ready] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    Promise.all([
      api(),
      project ? api("/" + encodeURIComponent(project)) : null,
    ])
      .then(([index, initial]) => {
        load(index);
        ready(initial);
      })
      .catch((e) => warn(e.message));
  }, []);
  const nav = [
    ["projects", Files, "Licitaciones"],
    ["company", Building2, "Mi empresa"],
    ["library", Library, "Biblioteca"],
    ["usage", ChartNoAxesCombined, "Uso de IA"],
  ];
  return (
    <div class="platform">
      <header>
        <Brand />
        <nav>
          {nav.map(([key, Icon, label]) => (
            <a
              href={key === "projects" ? "/" : "/?view=" + key}
              class={key === tab ? "chosen" : ""}
            >
              <Icon size={16} />
              {label}
            </a>
          ))}
        </nav>
        <button
          class="logout"
          aria-label="Cerrar sesión"
          onClick={async () => {
            try {
              await signOut();
              if (window.BroadcastChannel) {
                const channel = new BroadcastChannel("baroli-logout");
                channel.postMessage("logout");
                channel.close();
              }
              location.replace("/");
            } catch {
              alert("Error al cerrar sesión.");
            }
          }}
        >
          <LogOut />
          <span>Cerrar sesión</span>
        </button>
      </header>
      <main>
        {error ? (
          <div role="alert" class="alert">
            {error} <a href="/">Volver al panel</a>
          </div>
        ) : !home ? (
          <p>Cargando licitaciones…</p>
        ) : row ? (
          <Tender home={home} initial={row} section={params.get("section")} />
        ) : tab === "company" ? (
          <Company home={home} />
        ) : tab === "library" ? (
          <>
            <h1>Base de conocimiento</h1>
            <p>Documentación reutilizable del equipo.</p>
            <LibraryPanel />
          </>
        ) : tab === "usage" ? (
          <Usage home={home} />
        ) : (
          <Portfolio home={home} />
        )}
      </main>
    </div>
  );
}
