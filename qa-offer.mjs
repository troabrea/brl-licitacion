import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import { analyze, seed } from "./engine.js";
import { docs, prepareOffer, word } from "./docs.js";

const d = {
  ...seed(),
  cost0: "456789.12",
  tax: "IMPUESTOS_PRUEBA",
  rf0: "COBERTURA_PRUEBA",
  qs: [{ kind: "Interna", q: "NOTA_INTERNA" }],
};
const list = docs(d, analyze(d));
const { proposal, envelopeA, envelopeB } = prepareOffer(list);
assert.deepEqual(
  envelopeA.map((x) => x.id),
  [
    "PT",
    "T02",
    "E01-E03",
    "C01",
    "C02",
    "C03",
    "C04",
    "C05",
    "C06",
    "C07",
    "C08",
  ],
);
assert.deepEqual(
  envelopeB.map((x) => x.id),
  ["F02"],
);
assert.deepEqual(
  proposal.chapters.map((x) => x.id),
  ["T01", "T03", "T04", "T05", "T06", "T07", "T08", "T09", "T10"],
);
assert.ok(envelopeA.every((x) => x.folder === "Sobre A"));
assert.ok(envelopeB.every((x) => x.folder === "Sobre B"));
assert.doesNotMatch(
  JSON.stringify(envelopeA),
  /456,789|IMPUESTOS_PRUEBA|NOTA_INTERNA/,
);
assert.doesNotMatch(JSON.stringify(envelopeB), /COBERTURA_PRUEBA|NOTA_INTERNA/);
assert.throws(() => prepareOffer(list.filter((x) => x.id !== "T02")), /T02/);

const file = unzipSync(await word(proposal));
const xml = strFromU8(file["word/document.xml"]);
assert.match(xml, /COBERTURA_PRUEBA/);
assert.match(xml, /PENDIENTE/);
assert.match(strFromU8(file["word/header1.xml"]), /BORRADOR/);
for (const chapter of proposal.chapters) {
  assert.ok(xml.includes(chapter.body[0].replace(/^#/, "")));
}
const economic = strFromU8(
  unzipSync(await word(envelopeB[0]))["word/document.xml"],
);
assert.match(economic, /456,789\.12/);
assert.match(economic, /IMPUESTOS_PRUEBA/);
console.log("Propuesta y separación de sobres correctas");
