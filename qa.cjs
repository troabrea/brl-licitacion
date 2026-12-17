const es = require("esbuild"),
  assert = require("assert");
es.buildSync({
  entryPoints: ["engine.js"],
  bundle: true,
  platform: "node",
  outfile: "qa-engine.cjs",
});
const { analyze, seed, migrateV1 } = require("./qa-engine.cjs");
let d = seed();
const selected = ["TSS (Newton)", "iCourier", "FarmaVisión"];
assert.deepStrictEqual(
  d.projects.map((p) => p.title),
  selected,
);
const legacy = {
  ...d,
  rep: "Prueba",
  projects: [
    { title: "Newton", id: "TSS-1" },
    { title: "Otro proyecto", amount: "10000000" },
    { title: "iCourier", note: "Recibido" },
    { title: "FarmaVision", scope: "Visitas" },
  ],
};
const imported = migrateV1(legacy);
assert.deepStrictEqual(
  imported.projects.map((p) => p.title),
  selected,
);
assert.equal(imported.rep, legacy.rep);
assert.equal(imported.projects[0].id, "TSS-1");
assert.equal(imported.projects[1].note, "Recibido");
assert.equal(imported.projects[2].scope, "Visitas");
assert.equal(legacy.projects.length, 4);
assert.equal(analyze(d).score, 0);
Object.assign(d, {
  years: "11",
  history: "demo",
  hist: "Sí",
  iso: "Sí",
  isoRef: "demo",
  qual: "Sí",
  qualRef: "demo",
  debt: "100",
  assets: "120",
});
d.projects = Array.from({ length: 6 }, (_, i) => ({
  start: "2022-01-01",
  end: "2024-02-01",
  category: i < 2 ? "Público" : i < 4 ? "Social" : "Privado",
  title: "X" + i,
  id: "test" + i,
  client: "client",
  custom: "Sí",
  web: "Sí",
  amount: "10000000",
  proof: "test",
  accept: "Sí",
  signer: "test",
  scope: "test",
}));
d.team.forEach((o, i) =>
  Object.assign(o, {
    person: "Test" + i,
    general: "14",
    specific: "12",
    gov: "5",
    doc: "demo",
    load: "all",
    skills: "Sí",
    cv: "Sí",
    x0: true,
    x1: true,
  }),
);
for (let i = 0; i < 3; i++)
  for (let j = 0; j < 8; j++) {
    d["ok" + i + j] = true;
    d["p" + i + j] = "respuesta";
  }
let a = analyze(d);
console.log(a.score, a.parts);
assert.deepEqual(a.parts, [25, 41, 23]);
assert(!a.ready);
assert(a.missing.some((x) => x.label.includes("Solvencia")));
d.team[8].person = "Test4";
assert(analyze(d).team[4].conflict);
d.projects[1].id = "test0";
assert.equal(analyze(d).apt.length, 5);
d.projects[2].amount = "9999999";
assert.equal(analyze(d).apt.length, 4);
d.projects[0].partner = true;
assert(!analyze(d).projects[0].ok);
d.mode = "Consorcio";
d.partner = "X";
assert(analyze(d).projects[0].ok);
console.log("Pruebas de puntuación correctas");
