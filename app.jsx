import { Platform } from "./platform/Workspace";
import { Assistant } from "./platform/AI";
import { api, projectLink } from "./platform/client";
import { Brand } from "./Brand";
import { signOut } from "./access";
import { Help } from "./Help";
import { pages, sections, fieldHelp, rowHelp } from "./guidance";
import { Analysis } from "./analysis";
import { answers, rfAnswers } from "./suggestions";
import { h, render, Fragment } from "preact";
import { useEffect, useState, useMemo } from "preact/hooks";
import {
  LogOut,
  Sparkles,
  ChartNoAxesCombined,
  LayoutDashboard,
  Building2,
  BriefcaseBusiness,
  Users,
  Layers,
  ClipboardCheck,
  Calculator,
  MessagesSquare,
  FolderOpen,
  Database,
  ExternalLink,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Check,
  CloudCheck,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  FileText,
  Plus,
  Menu,
  X,
  Download,
  Trash2,
  Info,
  AlertTriangle,
  CheckCircle2,
  Upload,
  Search,
  Clock3,
  Printer,
  BookOpen,
  FolderDown,
  FileDown,
  Landmark,
  Flag,
  OctagonAlert,
  ListChecks,
} from "lucide-preact";
import { analyze, migrateV1 } from "./engine";
import { validateExpediente } from "./expediente-data";
import { expedienteRequest, useExpediente } from "./workspace";
import {
  roles,
  plans,
  ref,
  group,
  dates,
  functions,
  matrix,
  url,
} from "./data";
import {
  docs,
  word,
  money,
  costs,
  fields,
  save,
  bundle,
  prepareOffer,
} from "./docs";
import { templates } from "./templates";
const labels = [
    "Resumen",
    "Empresa",
    "Experiencia",
    "Equipo técnico",
    "Propuesta técnica",
    "Matriz de cumplimiento",
    "Oferta económica",
    "Inquietudes",
    "Documentos",
    "Datos y respaldo",
    "Análisis",
  ],
  icons = [
    LayoutDashboard,
    Building2,
    BriefcaseBusiness,
    Users,
    Layers,
    ClipboardCheck,
    Calculator,
    MessagesSquare,
    FolderOpen,
    Database,
    ChartNoAxesCombined,
  ];
const opt = ["Sí", "No"],
  categ = ["Privado", "Público", "Social"];
const date = (x) =>
  new Date(x + "T12:00:00").toLocaleDateString("es-DO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const Tag = ({ children, tone = "" }) => (
  <span class={"tag " + tone}>{children}</span>
);
function ConflictDetails({ conflicts, draft, remote }) {
  const groups = {
    projects: "Experiencia",
    qs: "Inquietudes",
    team: "Equipo técnico",
  };
  const fields = {
    q: "Pregunta",
    owner: "Responsable",
    status: "Estado",
    kind: "Destino",
    source: "Fuente",
    answer: "Respuesta",
    send: "Incluir en carta",
    title: "Proyecto",
    client: "Cliente",
    amount: "Monto",
    scope: "Alcance",
    proof: "Respaldo",
    note: "Nota",
    rep: "Representante autorizado",
    contact: "Contacto de la oferta",
  };
  const showValue = (value) => {
    if (value === undefined) return "Eliminado";
    if (typeof value === "object")
      return value.q || value.title || "Registro sin título";
    if (typeof value === "boolean") return value ? "Sí" : "No";
    return value || "Vacío";
  };
  return (
    <details>
      <summary>Comparar cambios ({conflicts.length})</summary>
      {conflicts.map(({ path, local, remote: saved }) => {
        const [group, key, field] = path;
        const row = ["projects", "qs"].includes(group)
          ? draft[group].find((item) => item.rowKey === key) ||
            remote[group].find((item) => item.rowKey === key)
          : null;
        const title = [
          groups[group],
          row && (row.q || row.title),
          group === "team" && roles[key][0],
          field
            ? fields[field] || field
            : !groups[group] && (fields[group] || group),
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <div class="sync-change" key={path.join("/")}>
            <strong>{title}</strong>
            <div>Tu versión · {showValue(local)}</div>
            <div>Equipo · {showValue(saved)}</div>
          </div>
        );
      })}
    </details>
  );
}
function Box({ title, aside, children, cls = "", help = sections[title] }) {
  return (
    <section class={"box " + cls}>
      {title && (
        <div class="row head">
          <h2>
            {title}
            {help && <Help name={title} text={help} />}
          </h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
const Alert = ({ children }) => (
  <div class="alert">
    <Info size={18} />
    <span>{children}</span>
  </div>
);
const Group = ({
  title,
  sub,
  right,
  children,
  open = false,
  help = sections[title],
  target,
}) => {
  const [initial] = useState(open);
  return (
    <details open={initial} id={target}>
      <summary>
        <ChevronRight size={17} />
        <div>
          <strong>{title}</strong>
          {typeof help === "string" && <Help name={title} text={help} />}
          {sub && <small>{sub}</small>}
        </div>
        {right}
      </summary>
      <div class="fold">{children}</div>
    </details>
  );
};
function Offer({ offer, a, d, busy, download, show, run, go }) {
  const { proposal, envelopeA, envelopeB } = offer;
  const reviews = a.sections
    .map(({ page }) => {
      const items = a.missing
        .filter((x) => x.page === page)
        .map((x) => x.label);
      if (page === 4) {
        for (const [key, label] of Object.entries(fields))
          if (!d[key]?.trim()) items.push(label);
        plans.forEach(([title, , parts], i) => {
          const remaining = parts.length - a.plan[i].n;
          if (remaining)
            items.push(title + " · " + remaining + " por revisar o respaldar");
        });
      }
      return { page, items };
    })
    .filter(({ items }) => items.length);
  return (
    <Box
      title="Preparar oferta"
      aside={<Tag tone="blue">Borradores editables</Tag>}
    >
      <div class="offer-main">
        <div>
          <strong>{proposal.title}</strong>
          <small>
            Un solo Word con alcance, metodología, cronograma, arquitectura,
            migración, capacitación, soporte, continuidad y equipo.
          </small>
        </div>
        <button class="link" onClick={() => show(proposal.id)}>
          <BookOpen /> Vista previa
        </button>
        <button
          class="primary"
          disabled={busy}
          onClick={() => download(proposal)}
        >
          <FileDown /> Generar propuesta
        </button>
      </div>
      <div class="offer-folders">
        {[
          [
            "A",
            "Oferta técnica",
            envelopeA,
            "Propuesta consolidada, matriz, experiencia de la firma y ocho cartas de compromiso.",
          ],
          [
            "B",
            "Oferta económica",
            envelopeB,
            "Desglose económico F02. Completa aparte el formulario oficial SNCC.F.033.",
          ],
        ].map(([id, title, files, description]) => (
          <div>
            <h3>
              Sobre {id} · {title}
            </h3>
            <p>{description}</p>
            <button
              class="outline"
              disabled={busy}
              onClick={() =>
                run(() =>
                  bundle(files, ref + "-Sobre-" + id + "-Borradores.zip"),
                )
              }
            >
              <FolderDown /> Descargar sobre {id} · ZIP
            </button>
          </div>
        ))}
      </div>
      <Alert>
        Los campos vacíos de metodología y flujos usan textos sugeridos. Revisa
        esos textos, los datos pendientes y las adendas. Agrega los formularios
        oficiales, firmas y anexos por separado. Verifica que el precio ofertado
        figure solo en el sobre B.
      </Alert>
      {reviews.map(({ page, items }) => (
        <Group
          key={page}
          title={labels[page]}
          help={false}
          right={<Tag tone="warm">{items.length} por revisar</Tag>}
        >
          <ul>
            {items.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
          <button class="link" onClick={() => go(page)}>
            Revisar sección <ArrowRight />
          </button>
        </Group>
      ))}
    </Box>
  );
}

function Art() {
  return (
    <svg class="art" viewBox="0 0 490 210" fill="none" aria-hidden="true">
      <circle cx="325" cy="112" r="92" fill="currentColor" opacity=".15" />
      <circle cx="325" cy="112" r="67" fill="currentColor" opacity=".18" />
      <g stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        {[20, 52, 76, 98, 141, 158, 203, 252, 420, 464].map((x, i) => (
          <path
            d={"M" + x + " 215v-" + (30 + ((i * 13) % 55)) + "h25V215"}
            opacity=".38"
          />
        ))}
        <path
          d="M80 192h395M110 184h336m-298-8h265M160 105h236v71H160zM155 98h247v7H155zM152 96h252l-6-6H158zM163 90v-9h229v9M214 176v-67l64-27 64 27v67M203 112l75-35 75 35zM218 116h120m-118 6h115m-113 46h112M240 82V69h76v13m-72-13v-6h68v6m-64-6v-9h60v9m-58-9q0-20 28-36 28 16 28 36zM278 18v-17l18 4-18 5m-13 44q0-22 13-36 13 14 13 36M278 18v36"
          fill="#195e91"
        />
        {[170, 186, 202, 348, 364, 380].map((x) => (
          <path d={"M" + x + " 175v-33q5-11 10 0v33m-10-46v-17h10v17z"} />
        ))}
        {[222, 242, 262, 282, 302, 322].map((x) => (
          <path d={"M" + x + " 122v46h7v-46m-10 43h13m-13-39h13"} />
        ))}
        {[133, 419, 449].map((x, i) => (
          <g
            transform={
              "translate(" +
              x +
              " " +
              (i === 2 ? 138 : 119) +
              ") scale(" +
              (i === 2 ? 0.64 : 1) +
              ")"
            }
          >
            <path d="M0 68Q4 42 0 0Q-8-19-25-12Q-10-10 0 0Q-21-5-26 12Q-10 2 0 0Q-12 7-9 21Q0 4 0 0Q7 6 17 18Q16 4 0 0Q13-5 29 6Q18-12 0 0Q5-11 20-15Q3-20 0 0Q7 44 5 68" />
          </g>
        ))}
        <path d="M107 57h90m-64-6h36m192 3h74m-47-6h29M193 37q7-1 11 5 3-8 11-8m145 32q7-2 11 4 4-7 10-7" />
      </g>
    </svg>
  );
}
function Simulator({ a }) {
  const [values, adjust] = useState(a.parts);
  const sum = values.reduce((total, x) => total + x, 0);
  return (
    <Group
      title="Simular otro escenario"
      target="sim"
      sub="Prueba una alianza o un cambio de equipo sin modificar el expediente."
      right={<Tag tone={sum >= 75 ? "good" : "warm"}>{sum} / 90 pts</Tag>}
    >
      <div class="sliders">
        {["Empresa", "Equipo técnico", "Metodología"].map((t, i) => (
          <div class="control">
            <label for={"sim" + i}>
              {t} · {values[i]} de {[25, 41, 23][i]}
            </label>
            <Help
              name={"Simular " + t}
              text={
                "Desliza para estimar el puntaje de " +
                t.toLowerCase() +
                " en un escenario hipotético. El valor no afecta tu expediente."
              }
            />
            <input
              id={"sim" + i}
              type="range"
              min="0"
              max={[25, 41, 23][i]}
              step={i === 1 ? 0.5 : 1}
              value={values[i]}
              onInput={(e) =>
                adjust(values.map((v, j) => (j === i ? +e.target.value : v)))
              }
            />
          </div>
        ))}
      </div>
      <p>
        {sum >= 75
          ? "Supera o iguala el umbral por " + (sum - 75) + " puntos."
          : "Faltarían " + (75 - sum) + " puntos."}{" "}
        La simulación no valida mínimos ni se incluye en documentos.
      </p>
      <div class="tools">
        <button class="outline" onClick={() => adjust([3, 41, 23])}>
          Tres privados sin extras
        </button>
        <button class="outline" onClick={() => adjust([19, 37, 21])}>
          Ejemplo con socio
        </button>
        <button class="link" onClick={() => adjust(a.parts)}>
          Restaurar puntaje actual
        </button>
      </div>
    </Group>
  );
}
function App({ initial }) {
  const workspace = useExpediente(initial);
  const { draft: d, set, shared, pending, conflict, replace } = workspace;
  const [pg, page] = useState(0),
    [menu, toggle] = useState(false),
    [filter, change] = useState(""),
    [preview, show] = useState(""),
    [busy, wait] = useState(false),
    [tab, choose] = useState("Todos"),
    [error, warn] = useState("");
  const [assistant, assist] = useState(null);
  const [leaving, setLeaving] = useState(false);
  async function logout() {
    if (
      pending &&
      !confirm("Quedan cambios sin guardar. ¿Cerrar sesión y descartarlos?")
    )
      return;
    setLeaving(true);
    try {
      await signOut();
      workspace.leave();
      location.replace("/");
    } catch {
      warn("No se pudo cerrar la sesión. Inténtalo de nuevo.");
      setLeaving(false);
    }
  }
  const a = useMemo(() => analyze(d), [d]),
    list = useMemo(() => docs(d, a), [d]),
    offer = pg === 8 ? prepareOffer(list) : null,
    view =
      preview === offer?.proposal.id
        ? offer?.proposal
        : list.find((x) => x.id === preview);
  if (workspace.error === "auth")
    return (
      <main class="workspace-loading">
        <Box title="Tu sesión terminó">
          <p>
            Hay cambios pendientes en esta pestaña. Inicia sesión en otra
            pestaña y vuelve aquí para reanudar el guardado.
          </p>
          <a class="primary" href="/" target="_blank" rel="noopener">
            Iniciar sesión
          </a>
        </Box>
      </main>
    );
  const storageStatus = conflict
    ? "Cambios en conflicto"
    : workspace.error
      ? shared
        ? "Sin conexión"
        : "Exportar ahora"
      : pending
        ? workspace.saving
          ? "Guardando…"
          : "Pendiente de guardar"
        : shared
          ? "Expediente sincronizado"
          : "Guardado local";
  function go(i, target) {
    if (target !== undefined)
      requestAnimationFrame(() => {
        const group = document.getElementById(
          target === "sim" ? "sim" : "reference-" + target,
        );
        if (group) {
          group.open = true;
          group.scrollIntoView({ block: "start" });
        }
      });
    page(i);
    toggle(false);
    change("");
    choose("Todos");
    window.scrollTo(0, 0);
  }
  function update(k, v, arr, i) {
    set((prev) =>
      arr
        ? {
            ...prev,
            [arr]: prev[arr].map((o, j) => (j === i ? { ...o, [k]: v } : o)),
          }
        : { ...prev, [k]: v },
    );
  }
  function add(arr, o) {
    const row = shared ? { ...o, rowKey: crypto.randomUUID() } : o;
    set((prev) => ({ ...prev, [arr]: [row, ...prev[arr]] }));
    change("");
    choose("Todos");
    window.scrollTo(0, 0);
  }
  function remove(arr, i) {
    if (confirm("¿Quitar este registro del expediente?"))
      set((prev) => ({ ...prev, [arr]: prev[arr].filter((x, j) => j !== i) }));
  }
  const F = (k, label, type = "text", placeholder = "", arr, i) => {
    let v = (arr ? d[arr][i] : d)[k] ?? "",
      attrs = {
        value: v,
        "aria-label": label,
        placeholder,
        onInput: (e) =>
          update(
            k,
            type === "number" && (+e.target.value < 0 || +e.target.value > 1e15)
              ? ""
              : e.target.value,
            arr,
            i,
          ),
      };
    const id = "input-" + (arr ? arr + "-" + i + "-" : "") + k;
    const guidance = fieldHelp(k, arr, i);
    const hint = <Help name={label} text={guidance} />;
    if (type === "check")
      return (
        <div class="tick-field">
          <label class="tick">
            <input
              type="checkbox"
              checked={!!v}
              onChange={(e) => update(k, e.target.checked, arr, i)}
            />
            {label}
          </label>
          {hint}
        </div>
      );
    attrs.id = id;
    const control = Array.isArray(type) ? (
      <select {...attrs} class={v === "Sí" ? "yes" : v === "No" ? "no" : ""}>
        <option value="">Pendiente</option>
        {type.map((t) => (
          <option value={t} selected={v === t}>
            {t}
          </option>
        ))}
      </select>
    ) : type === "area" ? (
      <textarea rows="3" {...attrs} />
    ) : (
      <input
        type={type}
        min={type === "number" ? 0 : undefined}
        step="any"
        {...attrs}
      />
    );
    const ai = shared && (pg === 4 || pg === 5) && type === "area" && !arr && (
      <button
        class="link ai-field"
        disabled={pending || busy || !!conflict}
        onClick={() =>
          run(async () => {
            const [row, home] = await Promise.all([api("/" + ref), api()]);
            if (row.legacy_revision !== workspace.base.revision)
              return warn("Sincroniza el expediente antes de consultar.");
            assist({ row, model: home.model, label, original: v, keyName: k });
          })
        }
      >
        <Sparkles /> Asistente IA
      </button>
    );
    if (!guidance && !ai)
      return (
        <label>
          {label}
          {control}
        </label>
      );
    return (
      <div class={"control " + (type === "area" ? "span" : "")}>
        <label for={id}>{label}</label>
        {hint}
        {ai}
        {control}
      </div>
    );
  };
  const sub = (arr, i) => (k, l, t, p) => F(k, l, t, p, arr, i);
  const checkList = (k) => (
    <div>
      {group[k].map((s, i) => (
        <div class="checkrow" key={k + i}>
          <span>
            {s}
            <Help name={s} text={rowHelp(k, i)} />
          </span>
          {F(k + i, s, opt)}
          <div class="ref-field">
            {F(k + i + "ref", "Referencia de " + s, "text", "Documento o nota")}
            <Help
              name={"Referencia de " + s}
              text="Indica archivo, fecha y página donde se verifica este requisito. Si está pendiente, deja una nota con la gestión necesaria. Evita incluir números de identificación personal."
            />
          </div>
        </div>
      ))}
    </div>
  );

  const nav = (i) => {
    let I = icons[i];
    return (
      <button class={"nav " + (pg === i ? "active" : "")} onClick={() => go(i)}>
        <I size={18} />
        {labels[i]}
        {i === 7 && <b>{d.qs.filter((x) => x.status !== "Resuelta").length}</b>}
      </button>
    );
  };
  const sec = a.sections[pg - 1],
    msg = a.ready
      ? "Revisión final"
      : a.missing.length
        ? "En preparación"
        : "Puntaje insuficiente";
  const gaps = [
    a.apt.length < 3 && [
      2,
      "Acreditar tres proyectos similares",
      a.apt.length + " de 3 con evidencia · RD$10 millones por proyecto",
    ],
    !a.team.every((t) => t.base) && [
      3,
      "Completar los perfiles técnicos",
      a.team.filter((x) => x.base).length + " de 12 perfiles con respaldo",
    ],
    a.sections[0].n < a.sections[0].total && [
      1,
      "Validar credenciales y solvencia",
      "Revisar IR-2, estados financieros y experiencia",
    ],
    a.method < 23 && [
      4,
      "Desarrollar el plan de trabajo",
      "Hasta " + (23 - a.method) + " puntos adicionales",
    ],
    a.sections[3].n < a.sections[3].total && [
      4,
      "Revisar anexos del sobre A",
      "Documentación, seguridad y cartas",
    ],
    a.sections[4].n < a.sections[4].total && [
      5,
      "Completar la matriz técnica",
      "Registrar evidencias y alcance",
    ],
    a.sections[5].n < a.sections[5].total && [
      6,
      "Verificar el sobre B",
      "Desglose y garantías",
    ],
    a.score < 75 && [
      2,
      "Revisar alternativas de consorcio",
      "Evaluar referencias y méritos adicionales",
    ],
    [8, "Revisar borradores", "Verificar firmas, anexos y adendas"],
  ].filter(Boolean);
  const next = gaps[0][0],
    openQs = d.qs.filter((x) => x.status !== "Resuelta").length;
  const calendar = (
    <div class="calendar">
      {dates.map(([day, title, hour], i) => (
        <div class="event">
          <div class="date">
            <b>{day.slice(8)}</b>
            {["ENE", "FEB", "MAR"][+day.slice(5, 7) - 1]}
          </div>
          <div>
            <strong>{title}</strong>
            <small>
              {date(day)} · {hour}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
  async function run(fn) {
    wait(true);
    try {
      await fn();
    } catch (e) {
      warn("No se pudo generar el archivo. " + e.message);
    } finally {
      wait(false);
    }
  }
  const download = (x) =>
    run(async () =>
      save(
        await word(x),
        x.id + " - " + x.title.replaceAll("/", "-") + ".docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    );
  const backup = () =>
    save(
      JSON.stringify({ version: 2, data: d }, null, 2),
      "Baroli-respaldo-" + new Date().toISOString().slice(0, 10) + ".json",
      "application/json",
    );
  const finder = (
    <div class="find">
      <Search size={18} />
      <input
        placeholder="Buscar…"
        aria-label="Buscar"
        value={filter}
        onInput={(e) => change(e.target.value)}
      />
    </div>
  );
  const matches = (x) => x.toLowerCase().includes(filter.toLowerCase());
  const tabs = (opts) => (
    <div class="tools">
      {opts.map((x) => (
        <button onClick={() => choose(x)} class={tab === x ? "chosen" : ""}>
          {x}
        </button>
      ))}
      {finder}
    </div>
  );
  const meter = (
    <Box
      title="Puntaje técnico"
      aside={<Tag tone="blue">Escala provisional</Tag>}
    >
      <div class="score">
        <div class="dial">
          <svg viewBox="0 0 200 135">
            <path
              id="arc"
              d="M20,110 A82,82 0 1 1 180,110"
              pathLength="90"
              stroke="#e9eeef"
              stroke-width="13"
              fill="none"
              stroke-linecap="round"
            />
            <use href="#arc" style="display:none" />
            <path
              d="M20,110 A82,82 0 1 1 180,110"
              pathLength="90"
              stroke={a.score ? "var(--primary)" : "transparent"}
              stroke-width="13"
              stroke-dasharray={a.score + " 100"}
              fill="none"
              stroke-linecap="round"
            />
            <path
              d="M162 51l16-7"
              stroke="#dd8824"
              stroke-width="3"
              stroke-linecap="round"
            />
          </svg>
          <div>
            <b>{a.score}</b> / 90<small>Meta · 75 pts</small>
          </div>
        </div>
        <div class="bars">
          {["Empresa", "Equipo técnico", "Metodología"].map((x, i) => (
            <div>
              <div class="row">
                <span>{x}</span>
                <b>
                  {a.parts[i]} <em>/ {[25, 42, 23][i]}</em>
                </b>
              </div>
              <div class="track">
                <i
                  style={{
                    width: (100 * a.parts[i]) / [25, 42, 23][i] + "%",
                    background: ["var(--primary)", "#6372ba", "#d99639"][i],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div class="stripe">
        <Flag size={16} />
        {a.score < 75
          ? "Faltan " + (75 - a.score) + " puntos para alcanzar el mínimo."
          : "Umbral alcanzado. Revisar requisitos habilitantes."}
      </div>
    </Box>
  );
  function suggest(values) {
    const additions = Object.fromEntries(values.filter(([k]) => !d[k]?.trim()));
    if (!Object.keys(additions).length) {
      warn("Ya hay texto en todos los campos de esta sección.");
      return;
    }
    set({ ...d, ...additions });
  }
  let content;
  if (pg === 10)
    content = <Analysis a={a} d={d} go={go} show={show} openQs={openQs} />;
  if (pg === 0)
    content = (
      <>
        <div class="hero">
          <Art />
          <div>
            <div class="eyebrow">
              LICITACIÓN PÚBLICA NACIONAL <span>•</span> SUPÉRATE
            </div>
            <h1>Cuidados domiciliarios</h1>
            <p>Desarrollo e implementación del sistema de gestión integral</p>
            <div class="herofoot">
              <span>
                <BriefcaseBusiness size={16} />
                RD$20,000,000
              </span>
              <span>
                <CalendarDays size={16} />
                11 feb 2027 · 9:00 a. m.
              </span>
            </div>
          </div>
        </div>
        <div class="twocol">
          {meter}
          <Box title="Próximas acciones" aside={<Tag tone="warm">{msg}</Tag>}>
            {gaps.slice(0, 3).map(([n, t, s], i) => (
              <button class="action" onClick={() => go(n)}>
                <i>0{i + 1}</i>
                <div>
                  <strong>{t}</strong>
                  <small>{s}</small>
                </div>
                <ChevronRight size={17} />
              </button>
            ))}
            <button class="link analysis-link" onClick={() => go(10)}>
              Ver análisis y recomendaciones <ArrowRight />
            </button>
          </Box>
        </div>
        <div class="twocol lower">
          <Box
            title="Preparación del expediente"
            aside={
              <b class="muted">
                {a.checks.length - a.missing.length} / {a.checks.length}
              </b>
            }
          >
            {a.sections.map(({ page: i, n, total }) => {
              let I = icons[i];
              return (
                <button class="progress" onClick={() => go(i)}>
                  <I size={17} />
                  {labels[i]}
                  <div class="track">
                    <i style={{ width: (100 * n) / total + "%" }} />
                  </div>
                  <small>
                    {n} / {total}
                  </small>
                  <ChevronRight size={16} />
                </button>
              );
            })}
          </Box>
          <Box
            title="Calendario"
            aside={<CalendarDays size={19} />}
            cls="short"
          >
            {calendar}
            <button class="link" onClick={() => go(9)}>
              Ver calendario completo <ArrowRight size={15} />
            </button>
          </Box>
        </div>
        <Box
          title="Cómo acercarse al mínimo"
          aside={<Tag tone="blue">Escenario de trabajo</Tag>}
        >
          <p>
            Con los {a.firm} puntos actuales de empresa y los topes aplicables
            de equipo (41 según el desglose de UX/UI) y metodología (23), el
            techo estimado es <b>{a.firm + 64}/90</b>.{" "}
            {a.firm < 11
              ? "Harían falta al menos " +
                (11 - a.firm) +
                " puntos adicionales de empresa, incluso con el resto al máximo."
              : "Evalúa cuánto puede aportar el equipo con sus soportes."}
          </p>
          <div class="tools">
            <button class="link" onClick={() => go(2)}>
              Revisar referencias <ArrowRight />
            </button>{" "}
            <button class="link" onClick={() => go(1)}>
              Evaluar consorcio <ArrowRight />
            </button>
          </div>
          <Simulator a={a} />
        </Box>
        <Alert>
          El pliego (pp. 19–27) asigna 90 puntos técnicos y 10 económicos. Los
          TDR (pp. 42–47) también describen una escala técnica de 100. El
          cálculo es provisional y depende de la evidencia que declares.{" "}
          <button class="link" onClick={() => go(7)}>
            Ver consultas
          </button>
        </Alert>
      </>
    );
  if (pg === 1)
    content = (
      <>
        <Box title="Identidad del oferente">
          <div class="grid">
            {F("name", "Razón social")}
            {F("rnc", "RNC")}
            {F("rep", "Representante autorizado")}
            {F("contact", "Contacto de la oferta")}
            {F("mode", "Modalidad", ["Individual", "Consorcio"])}
            {F("mipyme", "MIPYME certificada para esta oferta", opt)}
            {a.partner && (
              <>
                {F("consortium", "Nombre del consorcio")}
                {F("partner", "Socio y RPE")}
                {F(
                  "partRoles",
                  "Obligaciones y porcentajes por integrante",
                  "area",
                )}
                {F(
                  "pact",
                  "Acuerdo formal, registros y requisitos de todos los miembros",
                  opt,
                )}
              </>
            )}
          </div>
          <p>
            RPE 8768 · 81110000 · Activo al 16/12/2026. Certificación MIPYME de
            Baroli vencida. Verificar cualquier renovación y la condición
            aplicable al consorcio.
          </p>
        </Box>
        <Box
          title="Experiencia de la firma"
          aside={<Tag tone="blue">{a.firm} / 25 pts</Tag>}
        >
          <div class="grid">
            {F(
              "years",
              "Años acreditables en desarrollo e integración",
              "number",
            )}
            {F("hist", "¿Trayectoria documentada?", opt)}
            {F("history", "Contratos y órdenes de respaldo", "area")}
            {F("qual", "CMMI 3+ o ISO 9001 de desarrollo vigente", opt)}
            {F("qualRef", "Referencia de calidad")}
            {F("iso", "ISO 27001 vigente", opt)}
            {F("isoRef", "Referencia de seguridad")}
          </div>
          <p>
            La fecha de registro no prueba experiencia específica. Acreditar 7
            años mínimo. Más de 7 hasta 10 suma 1 punto, más de 10 suma 3.
            Calidad y seguridad suman 3 cada una con referencia.
          </p>
        </Box>
        <Box
          title="Solvencia financiera"
          aside={
            <Tag tone={a.ratio > 1.2 ? "good" : "warm"}>
              {a.ratio === null ? "Sin calcular" : a.ratio.toFixed(3)}
            </Tag>
          }
        >
          <div class="grid">
            {F("assets", "Activo total (RD$)", "number")}
            {F("debt", "Pasivo total (RD$)", "number")}
          </div>
          <p>
            Activo / pasivo mayor de 1.20. Si el pasivo es cero, si la razón es
            exactamente 1.20 o si participa un consorcio, confirma el
            tratamiento con Supérate. Usar importes del último ejercicio
            certificado.
          </p>
          {checkList("fin")}
        </Box>
        <Box title="Documentación legal" aside={<Tag>Pliego · pp. 9–10</Tag>}>
          {checkList("legal")}
        </Box>
      </>
    );
  if (pg === 2)
    content = (
      <>
        <Box
          title="Referencias de proyectos"
          aside={
            <button
              class="primary"
              onClick={() =>
                add("projects", { title: "", client: "", id: "", category: "" })
              }
            >
              <Plus /> Proyecto
            </button>
          }
        >
          <p>
            {a.apt.length} referencias válidas declaradas. Mínimo de 3. Se exige
            cierre antes de presentar la oferta, dentro de los diez años
            anteriores, por al menos RD$10 millones cada uno. Ingresar el
            equivalente en RD$ a la fecha de firma. No acumular órdenes sin
            respaldo de un proyecto único. TDR p. 33.
          </p>
          <div class="metrics">
            {[
              "Antigüedad",
              "Adicionales",
              "Públicos",
              "Sociales",
              "Calidad",
              "Seguridad",
            ].map((x, i) => (
              <div>
                {x}
                <b>
                  {a.firmParts[i]} / {[3, 7, 4, 5, 3, 3][i]}
                </b>
              </div>
            ))}
          </div>
          <p>
            Se asigna una bonificación por referencia, de forma conservadora.
            Público suma 2 o 4 por una o dos referencias. Social suma 3 o 5 por
            una o dos de salud, protección o cuidados con gestión de casos,
            servicios o personal de campo. El cuarto y quinto proyecto dan 3
            puntos en total, seis o más dan 7.
          </p>
          {a.projects.map((x, i) => {
            let f = sub("projects", i);
            return (
              <Group
                key={x.rowKey || "proj" + (a.projects.length - i)}
                open={!x.title}
                title={x.title || "Nueva referencia"}
                target={"reference-" + i}
                help="Identifica el contrato y las funciones desarrolladas. Completa el monto, el período, la aceptación y el contacto del cliente según sus documentos."
                sub={x.client || "Cliente pendiente"}
                right={
                  x.ok ? (
                    <Tag tone="good">Apta declarada</Tag>
                  ) : (
                    <Tag tone="warm">Por acreditar</Tag>
                  )
                }
              >
                <div class="grid">
                  {f("title", "Proyecto")}
                  {f("client", "Cliente")}
                  {f("id", "Contrato u orden")}
                  {f("amount", "Monto equivalente en RD$", "number")}
                  {f("original", "Monto original y moneda si aplica")}
                  {f("category", "Bonificación a evaluar", categ)}
                  {f("start", "Inicio", "date")}
                  {f("end", "Cierre satisfactorio", "date")}
                  {f("custom", "¿Desarrollo a medida?", opt)}
                  {f(
                    "web",
                    "¿Web transaccional con usuarios, roles y flujos?",
                    opt,
                  )}
                  {f(
                    "accept",
                    "¿Carta, acta o certificado firmado y verificable?",
                    opt,
                  )}
                  {f("proof", "Referencia de contrato y constancia")}
                  {f("signer", "Firmante y contacto del cliente")}
                  {f("partner", "Proyecto aportado por socio", "check")}
                  {f(
                    "scope",
                    "Objeto, funcionalidades y flujos acreditados",
                    "area",
                  )}
                  {f("note", "Nota interna", "area")}
                </div>
                {!x.ok && (
                  <Alert>Falta verificar {x.missing.join(", ")}.</Alert>
                )}
                <button class="danger" onClick={() => remove("projects", i)}>
                  <Trash2 /> Quitar referencia
                </button>
              </Group>
            );
          })}
        </Box>
      </>
    );
  if (pg === 3)
    content = (
      <>
        <Alert>
          Hasta dos perfiles compatibles por persona. Usa el mismo nombre en
          ambos. Declara méritos respaldados una sola vez. El cálculo revisa
          años, incompatibilidades y constancias declaradas. Revisa manualmente
          las dedicaciones y equivalencias. TDR pp. 34–36 y pliego pp. 21–24.
        </Alert>
        <Box
          title="Personal clave"
          aside={<Tag tone="blue">{a.personnel} / 42 pts</Tag>}
        >
          {roles.map(([title, max, g, s, desc, lim, w, extras], i) => {
            let x = a.team[i],
              f = sub("team", i);
            return (
              <Group
                key={i}
                help={
                  "Comprueba " +
                  g +
                  " años generales y " +
                  s +
                  " específicos. " +
                  desc
                }
                title={title}
                sub={
                  (x.person || "Sin asignar") +
                  " · " +
                  g +
                  " años generales / " +
                  s +
                  " específicos"
                }
                right={
                  <Tag tone={x.conflict ? "bad" : x.base ? "good" : ""}>
                    {x.conflict ? "Conflicto" : x.pts + " / " + max + " pts"}
                  </Tag>
                }
              >
                <p>{desc}</p>
                <div class="grid">
                  {f("person", "Profesional propuesto")}
                  {f("doc", "Referencia del CV y anexos")}
                  {f("general", "Años generales", "number")}
                  {f("specific", "Años en este rol", "number")}
                  {[0, 1, 3].includes(i) &&
                    f(
                      "gov",
                      i === 3
                        ? "N.º de proyectos públicos o sociales"
                        : "Años en este rol en gobierno",
                      "number",
                    )}
                  {f(
                    "skills",
                    "¿Título, conocimientos y mínimos específicos acreditados?",
                    opt,
                  )}
                  {f(
                    "cv",
                    "¿CV firmado, cartas laborales y compromiso de dedicación?",
                    opt,
                  )}
                  {f("partner", "Aportado por socio", "check")}
                  {f(
                    "load",
                    "Funciones, fases y porcentaje de dedicación",
                    "area",
                  )}
                </div>
                <h3>Méritos con soporte</h3>
                <p>
                  {i === 0
                    ? "Gerencia pública de software hasta 3 años suma 2, más de 3 suma 3."
                    : i === 3
                      ? "Un proyecto suma 1, dos o más suman 2."
                      : w
                        ? "Más de " +
                          s +
                          " años suma " +
                          w / 2 +
                          " y más de " +
                          lim +
                          " suma " +
                          w +
                          "."
                        : ""}{" "}
                  {i === 7 &&
                    "El desglose solo permite 2 de los 3 puntos publicados."}
                </p>
                {Object.entries(extras).map(([t, n], j) =>
                  f("x" + j, t + " (+" + n + ")", "check"),
                )}
                {x.conflict && (
                  <Alert>
                    Revisa el máximo de dos perfiles y la separación entre
                    desarrollo, control, DevOps y seguridad.
                  </Alert>
                )}
                {!x.base && (
                  <p>
                    Perfil pendiente. Revisa experiencia profesional, mínimos,
                    soportes y dedicación. Los años específicos no pueden
                    superar los generales.
                  </p>
                )}
              </Group>
            );
          })}
        </Box>
      </>
    );
  if (pg === 4)
    content = (
      <>
        <Alert>
          Escribe una respuesta específica y marca su revisión para computar el
          elemento. Un texto genérico puede obtener cero en la evaluación
          oficial. Puedes insertar textos propuestos en campos vacíos. Revísalos
          y adapta los compromisos antes de marcar cada elemento. Aplicamos los
          topes de columna del pliego, pp. 24–26.
        </Alert>
        <Box
          title="Plan de ejecución"
          aside={<Tag tone="blue">{a.method} / 23 pts</Tag>}
        >
          {plans.map(([title, max, items], i) => (
            <Group
              title={title}
              sub={a.plan[i].n + " de " + items.length + " elementos revisados"}
              right={
                <Tag>
                  {a.plan[i].pts} / {max} pts
                </Tag>
              }
            >
              <p>
                {
                  [
                    "Con 6 o 7 elementos, 5 puntos. Con 8, tope de 8.",
                    "Con 4, 5 o 6 elementos, 5, 7 o 9 puntos.",
                    "Con 3, 4 o 5 elementos, 3, 5 o 6 puntos.",
                  ][i]
                }
              </p>
              <button
                class="link"
                onClick={() =>
                  suggest(answers[i].map((x, j) => ["p" + i + j, x]))
                }
              >
                <Plus /> Proponer respuestas en campos vacíos
              </button>
              {items.map((t, j) => (
                <div class="item">
                  {F(
                    "p" + i + j,
                    t,
                    "area",
                    "Explica cómo se ejecutará y cómo se verificará.",
                  )}
                  {F("ok" + i + j, "Revisado y respaldado", "check")}
                </div>
              ))}
            </Group>
          ))}
        </Box>
        <Box title="Contenido de los anexos">
          <p>
            Los borradores proponen .NET LTS, React y Flutter como base. Ajusta
            la arquitectura y el texto de Word si eliges otra tecnología
            permitida.
          </p>
          {Object.entries(fields).map(([k, t]) => F(k, t, "area"))}
        </Box>
        <Box title="Control documental del sobre A">
          {checkList("tech")}
          {checkList("letters")}
        </Box>
      </>
    );
  if (pg === 5)
    content = (
      <>
        <Alert>
          Completa la tabla 6 de los TDR, pp. 39–42. Registra el anexo y la
          página que lo sustentan. Traslada el borrador al formato oficial antes
          de firmar.
        </Alert>
        <Box
          title="Alcance funcional"
          aside={
            <Tag>
              {functions.filter((_, i) => d["rf" + i]?.trim()).length} / 22
            </Tag>
          }
        >
          <Group
            title="Respuesta por apartado 8.1 a 8.22"
            sub="Se agrega al documento T01"
          >
            <button
              class="link"
              onClick={() => suggest(rfAnswers.map((x, i) => ["rf" + i, x]))}
            >
              <Plus /> Proponer flujos y pruebas en campos vacíos
            </button>
            <p>
              Valida y amplía cada texto con el apartado correspondiente de los
              TDR. Esta acción no marca la aceptación de la matriz.
            </p>
            {functions.map((x, i) =>
              F(
                "rf" + i,
                "8." + (i + 1) + " · " + x,
                "area",
                "Flujo, validaciones y prueba de aceptación",
              ),
            )}
          </Group>
        </Box>
        <Box title="Matriz habilitante">
          {tabs(["Todos", "Pendientes", "Cumple"])}
          {matrix.map(([id, t, req], i) => {
            let ok = d["m" + i] === "Sí" && d["ev" + i]?.trim();
            return (
              matches(id + t + req) &&
              (tab === "Todos" || (tab === "Cumple" ? ok : !ok)) && (
                <div class="checkrow" key={id}>
                  <div>
                    <strong>
                      {id} · {t}
                    </strong>
                    <Help name={id} text={rowHelp("matrix", i)} />
                    <small>{req}</small>
                  </div>
                  {F("m" + i, id, opt)}
                  <div class="ref-field">
                    {F(
                      "ev" + i,
                      "Evidencia de " + id,
                      "text",
                      "Anexo y página",
                    )}
                    <Help
                      name={"Evidencia de " + id}
                      text={
                        "Indica archivo, sección y página de la evidencia para " +
                        id +
                        ". Soporte solicitado: " +
                        req +
                        "."
                      }
                    />
                  </div>
                </div>
              )
            );
          })}
        </Box>
      </>
    );
  if (pg === 6)
    content = (
      <>
        <Alert>
          Uso exclusivo del sobre B. La base de RD$20,000,000 es una referencia.
          El costo de nube institucional queda fuera. Incluye 12 meses de
          garantía y 6 meses adicionales de mantenimiento.
        </Alert>
        <Box
          title="Desglose de la oferta"
          aside={<Tag tone="good">{money(a.total)}</Tag>}
        >
          <div class="grid">
            {costs.map((x, i) => F("cost" + i, x + " · RD$", "number"))}
            {F("after", "Tarifa anual posterior, excluida del total", "number")}
            {F("min", "Menor oferta admisible hipotética (RD$)", "number")}
            {F(
              "tax",
              "Impuestos y gastos incluidos en los componentes",
              "area",
            )}
          </div>
          <h3>Simulación de adjudicación</h3>
          <p>
            10 × precio menor / precio ofertado, con tope de 10.{" "}
            {a.econ === null
              ? "Ingresa ambos valores para simular."
              : "Economía " +
                a.econ.toFixed(2) +
                " / 10 · Combinado " +
                (a.score + a.econ).toFixed(2) +
                " / 100."}{" "}
            {a.score < 75 && "El precio no compensa el mínimo técnico."}
          </p>
          <div class="metrics">
            <div>
              Seriedad
              <b>{d.mipyme === "Sí" ? "Exención*" : money(a.total * 0.01)}</b>
            </div>
            <div>
              Fiel cumplimiento
              <b>{money(a.total * (d.mipyme === "Sí" ? 0.01 : 0.04))}</b>
            </div>
          </div>
          <p>
            * Sujeto a certificación vigente aplicable. Son montos garantizados.
            Aclarar fecha de vencimiento antes de emitir la póliza.
          </p>
        </Box>
        <Box title="Pagos por aceptación de hitos">
          {[
            "Inicio",
            "Levantamiento y diseño",
            "Pruebas V1",
            "Producción V1",
            "Versión 2",
            "Cierre",
          ].map((t, i) => (
            <div class="row item">
              {t} · {[15, 15, 15, 20, 20, 15][i]} %{" "}
              <b>{money(a.total * [0.15, 0.15, 0.15, 0.2, 0.2, 0.15][i])}</b>
            </div>
          ))}
        </Box>
        <Box title="Control económico">{checkList("price")}</Box>
      </>
    );
  if (pg === 7)
    content = (
      <>
        <Alert>
          Las consultas para Supérate seleccionadas y sin resolver alimentan el
          borrador Word. Las notas internas y las respuestas permanecen en el
          expediente. El sitio no envía mensajes. Plazo de consultas hasta el 14
          de enero de 2027, 11:30 a. m.
        </Alert>
        <Box
          title={openQs + " inquietudes abiertas"}
          help={pages[7]}
          aside={
            <button
              class="primary"
              onClick={() =>
                add("qs", {
                  q: "",
                  status: "Abierta",
                  kind: "Interna",
                  send: false,
                })
              }
            >
              <Plus />
              Nueva inquietud
            </button>
          }
        >
          {tabs(["Todos", "Interna", "Supérate", "Resuelta"])}
          {d.qs.map((x, i) => {
            let f = sub("qs", i);
            return (
              (tab === "Todos" || tab === x.kind || tab === x.status) &&
              matches([x.q, x.answer, x.owner].join(" ")) && (
                <Group
                  key={x.rowKey || "q" + (d.qs.length - i)}
                  open={!x.q}
                  title={x.q || "Nueva inquietud"}
                  help="Elige el destinatario y un responsable. Documenta la respuesta, su fuente y cualquier cambio que implique para la propuesta."
                  sub={
                    x.kind +
                    " · " +
                    (x.owner || "Sin responsable") +
                    (x.send &&
                    x.kind === "Supérate" &&
                    x.status !== "Resuelta" &&
                    x.q.trim()
                      ? " · Incluida en carta"
                      : "")
                  }
                  right={
                    <Tag tone={x.status === "Resuelta" ? "good" : "warm"}>
                      {x.status}
                    </Tag>
                  }
                >
                  <div class="grid">
                    {f("q", "Pregunta o inquietud", "area")}
                    {f("kind", "Destino", ["Interna", "Supérate"])}
                    {f("status", "Estado", [
                      "Abierta",
                      "En seguimiento",
                      "Resuelta",
                    ])}
                    {f("owner", "Responsable")}
                    {f("source", "Fuente, fecha o circular")}
                    {f("answer", "Respuesta y decisión", "area")}
                    {x.kind === "Supérate" &&
                      f("send", "Incluir pregunta en la carta", "check")}
                  </div>
                  <button class="danger" onClick={() => remove("qs", i)}>
                    <Trash2 />
                    Eliminar
                  </button>
                </Group>
              )
            );
          })}
          <button class="link" onClick={() => go(8)}>
            Revisar documentos <ArrowRight />
          </button>
        </Box>
      </>
    );
  if (pg === 8) {
    let filtered = list.filter(
      (x) => (tab === "Todos" || x.folder === tab) && matches(x.title + x.id),
    );
    content = (
      <>
        <Offer {...{ offer, a, d, busy, download, show, run, go }} />
        <Box
          title="Centro de documentos"
          aside={
            <button
              class="primary"
              disabled={busy || !filtered.length}
              onClick={() => run(() => bundle(filtered))}
            >
              <FolderDown />
              {busy ? "Generando…" : "ZIP de trabajo (" + filtered.length + ")"}
            </button>
          }
        >
          <p>
            Esta descarga incluye los archivos del filtro actual. «Todos» mezcla
            material interno y ambos sobres. No subas ese ZIP al SECP.
          </p>
          {tabs([
            "Todos",
            "Interno",
            "Consultas",
            "Modelos",
            "Sobre A",
            "Sobre B",
          ])}
          {filtered.map((x) => (
            <div class="file">
              <FileText />
              <button onClick={() => show(x.id)}>
                <small>
                  {x.folder} · {x.id}
                </small>
                <strong>{x.title}</strong>
              </button>
              <button title="Vista previa" onClick={() => show(x.id)}>
                <BookOpen />
              </button>
              <button
                disabled={busy}
                title="Descargar Word"
                onClick={() => download(x)}
              >
                <Download /> DOCX
              </button>
            </div>
          ))}
          {!filtered.length && <p>Sin documentos para este filtro.</p>}
        </Box>
        <Box title="Formularios originales disponibles">
          <p>
            Completar y cotejar con la última versión publicada. Los demás
            anexos se encuentran en el portal oficial.
          </p>
          {templates.map(([name, data]) => (
            <a
              class="file"
              href={
                "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64," +
                data
              }
              download={name}
            >
              <FileDown />
              {name}
            </a>
          ))}
          <a class="link" target="_blank" href={url}>
            Abrir expediente oficial <ArrowUpRight />
          </a>
        </Box>
      </>
    );
  }
  if (pg === 9)
    content = (
      <>
        <Box title="Respaldo del expediente">
          <p>
            {shared
              ? "Los cambios se guardan automáticamente en el expediente que comparte el equipo. Para traer respuestas del HTML local, exporta un JSON desde esa copia y restáuralo aquí."
              : "Guardado automático en este navegador y esta ruta. Exporta antes de cambiar de equipo, renombrar el archivo o borrar datos."}{" "}
            El archivo JSON contiene las respuestas sin cifrar. Conserva los
            anexos originales por separado.
          </p>
          <div class="tools">
            <button class="primary" onClick={backup}>
              <Download />
              Exportar JSON
            </button>
            <label class="upload">
              <Upload size={16} /> Restaurar respaldo
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  let input = e.target;
                  try {
                    let r = JSON.parse(await input.files[0].text());
                    if (
                      ![1, 2].includes(r.version) ||
                      !validateExpediente(r.data)
                    )
                      throw Error();
                    if (r.version === 1) r.data = migrateV1(r.data);
                    docs(r.data, analyze(r.data));
                    if (
                      confirm(
                        r.version === 1
                          ? "Del respaldo anterior solo se importarán las referencias TSS (Newton), iCourier y FarmaVisión. ¿Reemplazar el expediente actual?"
                          : shared
                            ? "¿Reemplazar todas las respuestas del expediente compartido por este respaldo? El cambio se aplicará a todo el equipo."
                            : "¿Reemplazar todas las respuestas actuales por este respaldo?",
                      )
                    ) {
                      workspace.restore(r.data);
                      go(0);
                    }
                  } catch {
                    warn("El respaldo no es válido para este expediente.");
                  }
                  input.value = "";
                }}
              />
            </label>
            <Help
              name="Restaurar respaldo"
              text="Elige el JSON que exportaste de Baroli Ofertas. Guarda una copia del estado actual antes de confirmar el reemplazo."
            />
          </div>
        </Box>
        <Box
          title="Calendario del proceso"
          aside={<Tag>Hora de Santo Domingo</Tag>}
        >
          {calendar}
        </Box>
        <Box title="Documentos de referencia">
          <p>
            Pliego de condiciones LPN-0006, pp. 5–28, 34 y 37. Términos de
            referencia, pp. 6, 21–31 y 33–49. Constancia RPE del 16/12/2026.
            Confirmar cualquier adenda antes de presentar la oferta.
          </p>
          <a class="link" href={url} target="_blank">
            Ver proceso oficial <ExternalLink />
          </a>
        </Box>
      </>
    );
  return (
    <div class="layout">
      {menu && (
        <button
          class="scrim"
          aria-label="Cerrar menú"
          onClick={() => toggle(false)}
        />
      )}
      <aside class={"sidebar " + (menu ? "opened" : "")}>
        <Brand />
        <nav>
          {shared && (
            <>
              <a class="nav" href="/">
                <FolderOpen />
                Licitaciones
              </a>
              <a class="nav" href={projectLink(ref, "ai")}>
                <Sparkles />
                Evaluación IA
              </a>
            </>
          )}
          {nav(0)}
          {nav(10)}
          <h5>Evaluación</h5>
          {[1, 2, 3, 4, 5, 6].map(nav)}
          <h5>Expediente</h5>
          {[7, 8, 9].map(nav)}
        </nav>
        <a class="portal" href={url} target="_blank">
          <Landmark size={17} />
          Portal de compras
          <ArrowUpRight size={16} />
        </a>
        <div class="org">
          <b>BT</b>
          <div>
            <strong>Baroli Technologies</strong>
            <small>RPE 8768 · {a.partner ? "Consorcio" : "Individual"}</small>
          </div>
        </div>
      </aside>
      <div class="main">
        <header>
          <button
            class="hamb"
            aria-label="Abrir menú"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div class="crumb">
            <FolderOpen size={17} /> <span>{ref}</span>{" "}
            <ChevronRight size={15} />
            <strong>{labels[pg]}</strong>
          </div>
          <button class="saved" onClick={() => go(9)}>
            {workspace.error || conflict ? (
              <AlertTriangle size={17} />
            ) : pending ? (
              <Clock3 size={17} />
            ) : (
              <CloudCheck size={17} />
            )}
            <span role="status">{storageStatus}</span>
          </button>
          <button
            title="Volver al resumen y ver el desglose"
            class="scorechip"
            onClick={() => go(0)}
          >
            {a.score} / 90 pts
          </button>
          {shared && (
            <button
              class="logout"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              disabled={leaving}
              onClick={logout}
            >
              <LogOut />
              <span>Cerrar sesión</span>
            </button>
          )}
        </header>
        <main key={pg}>
          {error && (
            <div class="alert" role="alert">
              {error}
              <button onClick={() => warn("")}>Cerrar</button>
            </div>
          )}
          {workspace.error && (
            <div class="alert sync-alert" role="alert">
              <p>
                {!shared
                  ? "Sin almacenamiento disponible en este navegador."
                  : pending
                    ? "El servidor no responde. Tus cambios siguen en esta pestaña y se volverán a intentar guardar."
                    : "No se pudo consultar el expediente compartido. Se volverá a intentar automáticamente."}
              </p>
              <div class="tools">
                {shared && (
                  <button disabled={workspace.saving} onClick={workspace.sync}>
                    Reintentar
                  </button>
                )}
                {(!shared || pending) && (
                  <button onClick={backup}>Exportar JSON</button>
                )}
              </div>
            </div>
          )}
          {conflict && (
            <div class="alert sync-alert" role="alert">
              <p>
                {replace
                  ? "El expediente cambió mientras restaurabas el respaldo. Elige si quieres reemplazar la versión compartida más reciente."
                  : workspace.conflicts.length
                    ? "Tu elección se aplica a los cambios en conflicto. Los demás se combinan."
                    : "Las versiones ya coinciden en los cambios pendientes. Puedes continuar para guardar."}
              </p>
              {workspace.conflicts.length > 0 && (
                <ConflictDetails
                  conflicts={workspace.conflicts}
                  draft={d}
                  remote={conflict.remote.data}
                />
              )}
              <div class="tools">
                <button onClick={() => workspace.resolve(false)}>
                  Conservar versión del equipo
                </button>
                <button onClick={() => workspace.resolve(true)}>
                  {replace ? "Aplicar respaldo" : "Conservar mis cambios"}
                </button>
                <button onClick={backup}>Exportar mis respuestas</button>
              </div>
            </div>
          )}
          <div class="row pagehead">
            <div>
              <h1>
                {pg === 10
                  ? "Análisis de participación"
                  : pg
                    ? labels[pg]
                    : "Panel de oferta"}
                <Help name={labels[pg]} text={pages[pg]} />
              </h1>
              {pg === 10 ? (
                <p>Hallazgos y recomendaciones · {d.name}</p>
              ) : pg === 0 ? (
                <p>
                  {d.name} <span>·</span>{" "}
                  {d.mode === "Consorcio"
                    ? "Participación en consorcio"
                    : "Participación individual"}
                </p>
              ) : (
                sec && (
                  <p>
                    {sec.n} de {sec.total} verificaciones completadas ·
                    Autoevaluación
                  </p>
                )
              )}
            </div>
            {!pg ? (
              <div class="panel-actions">
                <button class="outline" onClick={() => go(8)}>
                  <FolderOpen /> Preparar oferta
                </button>
                <button class="primary" onClick={() => go(next)}>
                  Continuar evaluación <ArrowRight />
                </button>
              </div>
            ) : (
              <button class="outline" onClick={() => go(pg >= 9 ? 0 : pg + 1)}>
                {pg >= 9 ? "Resumen" : "Siguiente"} <ArrowRight />
              </button>
            )}
          </div>
          {content}
          {sec && (
            <div class="row tail">
              <button onClick={() => go(pg - 1)}>← {labels[pg - 1]}</button>
              <button class="primary" onClick={() => go(pg + 1)}>
                {labels[pg + 1]} <ArrowRight />
              </button>
            </div>
          )}
        </main>
      </div>
      {assistant && (
        <Assistant
          {...assistant}
          task="suggest"
          field
          close={() => assist(null)}
          apply={(result) => {
            const k = assistant.keyName;
            if ((d[k] ?? "") !== assistant.original)
              return warn(
                "La respuesta cambió. Vuelve a generar la sugerencia.",
              );
            set((prev) => ({
              ...prev,
              [k]: result.text,
              ...(/^p[0-9]+$/.test(k) ? { ["ok" + k.slice(1)]: false } : {}),
            }));
          }}
        />
      )}
      {view && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show("")}
        >
          <div class="row">
            <Tag>
              {view.folder} · {view.id}
            </Tag>
            <button onClick={() => window.print()}>
              <Printer /> Imprimir
            </button>
            <button
              class="primary"
              disabled={busy}
              onClick={() => download(view)}
            >
              <Download /> Word
            </button>
            <button aria-label="Cerrar" onClick={() => show("")}>
              <X />
            </button>
          </div>
          <article>
            <small>{ref} · BORRADOR</small>
            <h1>{view.title}</h1>
            {[view, ...(view.chapters || [])].map((part) => (
              <>
                {part !== view && (
                  <h2>
                    {part.id} · {part.title}
                  </h2>
                )}
                {part.body.map((x) =>
                  String(x).startsWith("#") ? (
                    <h3>{x.slice(1)}</h3>
                  ) : (
                    <p>{String(x).replace(/^~/, "_________________  ")}</p>
                  ),
                )}
              </>
            ))}
          </article>
        </dialog>
      )}
    </div>
  );
}
function SharedApp() {
  const [initial, ready] = useState(null);
  const [status, setStatus] = useState("loading");
  async function open() {
    setStatus("loading");
    try {
      ready((await expedienteRequest()).snapshot);
    } catch (error) {
      if (error.message === "auth") return location.replace("/");
      setStatus("error");
    }
  }
  useEffect(() => {
    open();
  }, []);
  if (initial) return <App initial={initial} />;
  return (
    <main class="workspace-loading">
      <Box title="Baroli Ofertas">
        {status === "loading" ? (
          <p role="status">Cargando expediente compartido…</p>
        ) : (
          <>
            <p role="alert">No se pudo abrir el expediente compartido.</p>
            <button class="primary" onClick={open}>
              Reintentar
            </button>
          </>
        )}
      </Box>
    </main>
  );
}

render(
  location.protocol === "file:" ? (
    <App />
  ) : new URLSearchParams(location.search).get("superate") === "1" ||
    location.pathname.endsWith(".html") ? (
    <SharedApp />
  ) : (
    <Platform />
  ),
  document.getElementById("app"),
);
