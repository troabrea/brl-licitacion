import { ref } from "../data.js";
import { analyze } from "../engine.js";

export const statuses = [
  "Identificada",
  "En evaluación",
  "En preparación",
  "Presentada",
  "En evaluación institucional",
  "Adjudicada",
  "No adjudicada",
  "Descartada",
  "Cancelada",
  "Archivada",
];
export const areas = [
  "Legal",
  "Financiera",
  "Experiencia",
  "Equipo",
  "Técnica",
  "Económica",
];
export const companyFields = {
  name: "Razón social",
  rnc: "RNC",
  rep: "Representante",
  contact: "Contacto",
  certs: "Certificaciones y vigencias",
  experience: "Experiencia y contratos",
  team: "Personal y perfiles",
  methods: "Metodologías y políticas",
};
export const profile = Object.fromEntries(
  Object.keys(companyFields).map((k) => [k, ""]),
);
export const blank = {
  code: "",
  title: "",
  institution: "",
  deadline: "",
  budget: "",
  status: statuses[0],
  notes: "",
  schedule: "",
  threshold: "",
  amount: "",
  breakdown: "",
  proposal: "",
  company: profile,
  items: [],
  library: [],
};
export const criterion = {
  area: "Técnica",
  title: "",
  source: "",
  max: "",
  points: "",
  answer: "",
  evidence: "",
  done: false,
};
export const isObject = (v) =>
  !!v && typeof v === "object" && !Array.isArray(v);
const text = (v) =>
  typeof v === "string" && v.length <= 50000 && !v.includes("\0");
const fields = (d, template) =>
  isObject(d) &&
  Object.keys(d).length === Object.keys(template).length &&
  Object.keys(template).every(
    (k) =>
      Object.hasOwn(d, k) && (typeof template[k] !== "string" || text(d[k])),
  );
const number = (v) =>
  v === "" || (/^\d{1,14}(\.\d{1,4})?$/.test(v) && Number.isFinite(+v));
export const validProfile = (v) => fields(v, profile);
export const validItem = (v) =>
  fields(v, criterion) &&
  areas.includes(v.area) &&
  typeof v.done === "boolean" &&
  number(v.max) &&
  number(v.points) &&
  +v.points <= +v.max;
export function validProject(d) {
  return (
    fields(d, blank) &&
    [d.code, d.title, d.institution].every(
      (x) => x.trim() && x.length <= 250,
    ) &&
    statuses.includes(d.status) &&
    (!d.deadline ||
      (/^\d{4}-\d\d-\d\d$/.test(d.deadline) &&
        !isNaN(Date.parse(d.deadline)) &&
        new Date(d.deadline).toISOString().startsWith(d.deadline))) &&
    [d.threshold, d.amount, d.budget].every(number) &&
    validProfile(d.company) &&
    Array.isArray(d.items) &&
    d.items.length <= 500 &&
    d.items.every(validItem) &&
    Array.isArray(d.library) &&
    d.library.length <= 200 &&
    d.library.every((x) => text(x) && x.length <= 80)
  );
}
export function evaluate(d, legacy) {
  if (legacy) {
    const a = analyze(legacy);
    return {
      n: a.checks.length - a.missing.length,
      total: a.checks.length,
      rows: ["Empresa", "Equipo", "Metodología"].map((label, i) => ({
        label,
        max: [25, 42, 23][i],
        points: a.parts[i],
      })),
    };
  }
  const rows = areas
    .map((label) => {
      const items = d.items.filter((i) => i.area === label);
      const sum = (fn) =>
        Math.round(items.reduce((n, i) => n + fn(i), 0) * 10000) / 10000;
      return {
        label,
        max: sum((i) => +i.max),
        points: sum((i) => (i.done && i.evidence.trim() ? +i.points : 0)),
      };
    })
    .filter((r) => r.max > 0);
  return {
    n: d.items.filter((i) => i.done && i.evidence.trim()).length,
    total: d.items.length,
    rows,
  };
}
export function summary({ id, data, revision }, legacy) {
  const { n, total, rows } = evaluate(data, id === ref ? legacy : null);
  const { title, code, institution, status, deadline, budget, amount } = data;
  return {
    id,
    revision,
    title,
    code,
    institution,
    status,
    deadline,
    budget,
    amount,
    n,
    total,
    rows,
  };
}
export const tasks = {
  suggest: "Sugerir",
  improve: "Mejorar",
  expand: "Ampliar",
  review: "Evaluar",
  proof: "Identificar evidencias",
  extract: "Extraer requisitos",
  audit: "Auditoría independiente",
  draft: "Redactar propuesta",
  ask: "Consultar fuentes",
};
