import { word, save, money, bundle } from "../docs.js";
import { areas } from "./model.js";
export function projectDocs(d) {
  const missing = "[PENDIENTE]";
  const firm = [
    d.title,
    d.institution,
    d.company.name || missing,
    "RNC · " + (d.company.rnc || missing),
    "Representante · " + (d.company.rep || missing),
    "Contacto · " + (d.company.contact || missing),
  ];
  const file = (folder, id, title, body) => ({
    reference: d.code,
    folder,
    id,
    title,
    body: [...firm, ...body],
  });
  const technical = d.items.filter((i) => i.area !== "Económica");
  const sections = areas
    .filter((a) => a !== "Económica" && technical.some((i) => i.area === a))
    .flatMap((a) => [
      "#" + a,
      ...technical
        .filter((i) => i.area === a)
        .flatMap((i) => [
          i.title || missing,
          i.answer || missing,
          "Soporte · " + (i.evidence || missing),
        ]),
    ]);
  const proposal = file("Sobre A", "PT", "Propuesta técnica", [
    d.proposal || missing,
    ...sections,
  ]);
  const matrix = file(
    "Sobre A",
    "MC",
    "Matriz de cumplimiento",
    technical.flatMap((i) => [
      "#" + (i.title || missing),
      i.source || missing,
      i.done && i.evidence ? "Respaldo declarado" : missing,
      i.evidence || missing,
    ]),
  );
  const price = file("Sobre B", "PE", "Oferta económica", [
    "Monto ofertado · " + (d.amount ? money(d.amount) : missing),
    d.breakdown || missing,
    ...d.items
      .filter((i) => i.area === "Económica")
      .flatMap((i) => [
        "#" + (i.title || missing),
        i.answer || missing,
        i.evidence || missing,
      ]),
  ]);
  return { proposal, A: [proposal, matrix], B: [price] };
}
export async function downloadOffer(d, which) {
  const files = projectDocs(d);
  const name = d.code.replace(/[^a-zA-Z0-9_-]/g, "-") + "-Borrador-";
  if (which === "proposal")
    save(await word(files.proposal), name + "Propuesta.docx");
  else await bundle(files[which], name + "Sobre-" + which + ".zip");
}
