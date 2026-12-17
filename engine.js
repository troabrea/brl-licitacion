import {
  roles,
  plans,
  group,
  matrix,
  candidates,
  questions,
  functions,
} from "./data.js";
export const seed = () => ({
  legal4: "Sí",
  legal4ref: "Constancia RPE 8768 del 16/12/2026",
  name: "Baroli Technologies, S.R.L.",
  rnc: "130267741",
  mode: "Individual",
  projects: candidates.map(([title, client, note], i) => ({
    title,
    client,
    note,
    category: i ? "" : "Público",
  })),
  qs: questions.map((q) => ({
    q,
    kind: "Supérate",
    status: "Abierta",
    send: true,
  })),
  team: roles.map(() => ({})),
  mipyme: "No",
});
const norm = (x) => (x || "").trim().toLowerCase().replace(/\s+/g, " "),
  yes = (x) => x === "Sí",
  has = (x) => !!norm(x),
  sum = (a) => a.reduce((a, b) => a + b, 0);
// Limit only the previous edition to the three selected references.
// New projects entered in this edition remain editable across sessions.
export function migrateV1(data) {
  const normalize = (s) =>
    norm(String(s || ""))
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  const projects = seed().projects.map((base, index) => {
    const names =
      index === 0
        ? ["newton", "tss", "tssnewton", "newtontss"]
        : [normalize(base.title)];
    const previous = data.projects.find((row) =>
      names.includes(normalize(row.title)),
    );
    return { ...base, ...previous, title: base.title };
  });
  return { ...data, projects };
}
export function analyze(d) {
  let partner = d.mode === "Consorcio",
    orgOK = (o) => !o.partner || (partner && has(d.partner)),
    scores = [],
    checks = [];
  function check(page, label, test) {
    checks.push({ page, label, ok: !!test });
  }
  function batch(name, page) {
    group[name].forEach((label, i) => check(page, label, yes(d[name + i])));
  }
  batch("legal", 1);
  batch("fin", 1);
  const ratio = +d.debt > 0 ? d.assets / d.debt : null;
  check(1, "Solvencia mayor de 1.20", ratio > 1.2);
  check(
    1,
    "Representación y datos de contacto",
    has(d.rep) && has(d.contact) && has(d.name) && has(d.rnc),
  );
  if (partner)
    check(
      1,
      "Acuerdo, RPE e idoneidad de integrantes",
      has(d.partner) && has(d.consortium) && has(d.partRoles) && yes(d.pact),
    );
  let years = +d.years || 0,
    proven = has(d.history) && yes(d.hist);
  check(1, "Siete años de desarrollo e integración", years >= 7 && proven);
  let projects = d.projects.map((o, i) => {
    const when = o.end,
      eligible =
        when &&
        when >= "2017-02-11" &&
        when <= "2027-02-11" &&
        when <=
          new Date().toLocaleDateString("sv-SE", {
            timeZone: "America/Santo_Domingo",
          });
    let missing = Object.entries({
      "participante válido": orgOK(o),
      "cliente y proyecto": has(o.title) && has(o.client),
      "RD$10 MM": +o.amount >= 1e7,
      "período válido": eligible && o.start && o.start <= when,
      "desarrollo a medida": yes(o.custom),
      "web transaccional": yes(o.web),
      alcance: has(o.scope),
      recepción: yes(o.accept),
      "contrato y constancia": has(o.proof) && has(o.id) && has(o.signer),
      "referencia única": !d.projects
        .slice(0, i)
        .some(
          (x) =>
            has(o.id) &&
            norm(x.id) == norm(o.id) &&
            norm(x.client) == norm(o.client) &&
            orgOK(x),
        ),
    })
      .filter((x) => !x[1])
      .map((x) => x[0]);
    return { ...o, missing, ok: !missing.length };
  });
  let apt = projects.filter((x) => x.ok),
    count = (c) => apt.filter((x) => x.category === c).length,
    pub = count("Público"),
    social = count("Social");
  check(2, "Tres proyectos aptos con respaldo", apt.length >= 3);
  let firmParts = [
    proven ? (years > 10 ? 3 : years > 7 ? 1 : 0) : 0,
    apt.length >= 6 ? 7 : apt.length > 3 ? 3 : 0,
    Math.min(4, pub * 2),
    social >= 2 ? 5 : social * 3,
    yes(d.qual) && has(d.qualRef) ? 3 : 0,
    yes(d.iso) && has(d.isoRef) ? 3 : 0,
  ];
  let firm = sum(firmParts);
  let team = roles.map(([title, max, g, s, desc, limit, weight, extras], i) => {
    let o = d.team[i],
      match = d.team
        .map((a, k) =>
          norm(o.person) && orgOK(a) && norm(a.person) === norm(o.person)
            ? k
            : -1,
        )
        .filter((k) => k >= 0);
    let conflict =
      match.length > 2 ||
      (match.some((k) => [4, 5, 6].includes(k)) &&
        match.some((k) => [8, 9, 11].includes(k))) ||
      (match.includes(10) && match.includes(11));
    let base =
      has(o.person) &&
      orgOK(o) &&
      +o.general >= g &&
      +o.specific >= s &&
      +o.general >= +o.specific &&
      yes(o.skills) &&
      has(o.doc) &&
      has(o.load) &&
      yes(o.cv) &&
      !conflict;
    if ([0, 1].includes(i) && +o.gov > +o.specific) base = false;
    if (i === 1 && !(+o.gov >= 3)) base = false;
    let bonus =
      i === 0
        ? +o.gov > 3
          ? 3
          : +o.gov > 0
            ? 2
            : 0
        : i === 3
          ? Math.min(2, Math.floor(+o.gov || 0))
          : o.specific > limit
            ? weight
            : o.specific > s
              ? weight / 2
              : 0;
    let pts = base
      ? Math.min(
          max,
          bonus +
            sum(Object.values(extras).map((v, j) => (o["x" + j] ? v : 0))),
        )
      : 0;
    check(3, title, base);
    return { ...o, title, max, base, conflict, pts };
  });
  let personnel = sum(team.map((x) => x.pts));
  let plan = plans.map(([title, max, items], i) => {
    let n = items.filter(
      (x, j) => d["ok" + i + j] && has(d["p" + i + j]),
    ).length;
    let pts = [
      [0, 0, 0, 0, 0, 0, 5, 5, 8],
      [0, 0, 0, 0, 5, 7, 9],
      [0, 0, 0, 3, 5, 6],
    ][i][n];
    return { n, pts, max, title };
  });
  let method = sum(plan.map((x) => x.pts));
  batch("tech", 4);
  batch("letters", 4);
  matrix.forEach(([code, title], i) =>
    check(5, code + " · " + title, yes(d["m" + i]) && has(d["ev" + i])),
  );
  check(
    5,
    "Cobertura detallada de las 22 secciones funcionales",
    functions.every((_, i) => has(d["rf" + i])),
  );
  batch("price", 6);
  const cost = Array.from({ length: 6 }, (_, i) => +d["cost" + i] || 0),
    total = Math.round(sum(cost) * 100) / 100;
  check(
    6,
    "Desglose completo, impuestos y tarifa posterior",
    total > 0 &&
      cost.every(
        (x, i) => x >= 0 && d["cost" + i] !== undefined && d["cost" + i] !== "",
      ) &&
      has(d.tax) &&
      d.after !== undefined &&
      d.after !== "",
  );
  const score = firm + personnel + method,
    econ = total && +d.min > 0 ? Math.min(10, (10 * d.min) / total) : null;
  const sections = [1, 2, 3, 4, 5, 6].map((page) => {
    const arr = checks.filter((c) => c.page === page);
    return { page, n: arr.filter((x) => x.ok).length, total: arr.length };
  });
  let missing = checks.filter((x) => !x.ok),
    ready = !missing.length && score >= 75;
  return {
    score,
    ratio,
    projects,
    apt,
    team,
    plan,
    checks,
    sections,
    missing,
    firm,
    firmParts,
    personnel,
    method,
    total,
    cost,
    econ,
    ready,
    partner,
    parts: [firm, personnel, method],
  };
}
