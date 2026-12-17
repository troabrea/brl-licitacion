import assert from "node:assert/strict";
import { blank, criterion, validProject, evaluate } from "./platform/model.js";
import { assist, context, passages } from "./platform/assistant.mjs";
import { seed } from "./engine.js";
import { projectDocs } from "./platform/offers.js";
import { word } from "./docs.js";
import { unzipSync, strFromU8 } from "fflate";

const data = {
  ...blank,
  code: "LPN-TEST",
  title: "Portal",
  institution: "Entidad",
  notes: "INTERNA",
  amount: "987654",
  breakdown: "SOLO_B",
  items: [
    {
      ...criterion,
      title: "Accesibilidad",
      max: "25",
      points: "17.5",
      done: true,
      evidence: "Auditoría",
      answer: "TÉCNICA",
    },
    { ...criterion, area: "Económica", title: "Desglose", answer: "PRIVADO_B" },
  ],
};
assert(validProject(data));
assert(!validProject({ ...data, deadline: "2027-02-31" }));
assert(!validProject({ ...data, items: [{ ...data.items[0], points: "26" }] }));
assert.equal(evaluate(data).rows[0].points, 17.5);
assert.equal(
  evaluate({ ...data, items: [{ ...data.items[0], evidence: "  " }] }).rows[0]
    .points,
  0,
);
const files = [{ name: "Pliego.pdf", pages: ["Bases", "Accesibilidad"] }];
assert.equal(passages(files, "accesibilidad", 100).chosen[0].page, 2);
const { A, B, proposal } = projectDocs(data);
assert.doesNotMatch(JSON.stringify(A), /987654|PRIVADO_B|SOLO_B|INTERNA/);
assert.doesNotMatch(JSON.stringify(B), /TÉCNICA|INTERNA/);
assert.match(JSON.stringify(B), /987,654.00/);
const xml = strFromU8(unzipSync(await word(proposal))["word/header1.xml"]);
assert.match(xml, /LPN-TEST/);
assert.doesNotMatch(xml, /SUPERATE/);
const legacy = {
  ...seed(),
  cost0: "COSTO",
  tax: "IMPUESTO",
  p00: "Respuesta propia",
  ok00: true,
};
const original = JSON.stringify(context(data, legacy, "audit"));
assert.doesNotMatch(original, /COSTO|IMPUESTO|ok00|puntaje.*17\.5/);
assert.match(original, /Respuesta propia/);
assert.doesNotMatch(
  JSON.stringify(context(data, null, "draft")),
  /PRIVADO_B|987654|SOLO_B|INTERNA/,
);

delete process.env.OPENROUTER_API_KEY;
await assert.rejects(assist({}), /OPENROUTER_API_KEY/);
process.env.OPENROUTER_API_KEY = "solo-prueba";
process.env.OPENROUTER_MODEL = "modelo-simulado";
let calls = 0;
async function test(task, value) {
  return assist(
    {
      body: { task },
      data,
      files,
      meter: async (model, usage) => {
        assert.equal(model, "modelo-simulado");
        assert.equal(usage.cost, 0.1);
        calls++;
      },
    },
    async (url, opts) => {
      assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
      const { messages } = JSON.parse(opts.body);
      assert.doesNotMatch(
        messages[1].content,
        /17\.5|INTERNA|987654|SOLO_B|solo-prueba/,
      );
      return Response.json({
        choices: [{ message: { content: JSON.stringify(value) } }],
        usage: { cost: 0.1 },
      });
    },
  );
}
const row = {
  label: "Técnica",
  points: 14,
  reason: "Falta evidencia D1-P2-F1",
};
const report = await test("audit", {
  text: "Contrastar D1-P2-F1",
  rows: [row],
});
assert.equal(report.value.rows[0].points, 17.5);
assert.equal(report.value.rows[0].suggested, 14);
assert.equal(report.sources[0].page, 2);
await assert.rejects(
  test("audit", { text: "Análisis", rows: [{ ...row, points: 26 }] }),
  /escala/,
);
await assert.rejects(
  test("audit", { text: "Análisis", rows: [{ ...row, reason: "Sin fuente" }] }),
  /referencias/,
);
await assert.rejects(test("improve", { text: "Ver D9-P5-F1" }), /inexistentes/);
const output = await test("extract", {
  items: [
    {
      title: "Requisito",
      area: "Técnica",
      source: "D1-P1-F1",
      max: 25,
      done: true,
      points: 25,
    },
  ],
});
assert.equal(output.value.items[0].source, "Pliego.pdf (pág. 1)");
assert.equal(output.value.items[0].done, false);
assert.equal(output.value.items[0].points, "");
assert.equal(calls, 5);
console.log("Matrices, sobres, contexto independiente y citas correctas");
