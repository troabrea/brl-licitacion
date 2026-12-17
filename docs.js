import { answers, rfAnswers } from "./suggestions.js";
import {
  ref,
  group,
  roles,
  plans,
  matrix,
  functions,
  phases,
  dates,
} from "./data.js";
import {
  Document,
  Paragraph,
  TextRun,
  Header,
  Footer,
  PageNumber,
  Packer,
  HeadingLevel,
} from "docx";
import { zipSync } from "fflate";
export const money = (x) =>
  "RD$" +
  Number(x).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const costs = [
  "Inicio y gestión",
  "Requisitos y diseño",
  "Desarrollo web y móvil V1",
  "Migración, pruebas y despliegue V1",
  "Integraciones, analítica y V2",
  "Cierre, garantía y mantenimiento incluido",
];
export const fields = {
  arch: "Stack, versiones, arquitectura, ambientes y licencias",
  tools: "Herramientas SAST, DAST, SCA y responsables",
  secure: "Política de seguridad y gestión de incidentes",
  cell: "Células, responsables, dedicación por fase y horarios",
  critical: "Ruta crítica, dependencias y mitigaciones",
  cloud:
    "Cómputo, IOPS, almacenamiento, retención, crecimiento y consumo mensual",
  third: "Componentes, titulares, licencias y restricciones",
  sla: "Niveles de soporte, canales, medición y contactos en RD",
  dr: "Respaldo, recuperación, pruebas y responsables",
  sub: "Subcontratistas, tareas y porcentaje, o indicar ninguno",
};
const val = (x) => String(x ?? "").trim() || "[PENDIENTE]",
  par = (x, label) => label + " · " + val(x),
  sign = "~Firma autorizada y sello";
export function docs(d, a) {
  let out = [],
    add = (folder, id, title, body) =>
      out.push({ folder, id, title, body: body.flat(4).filter(Boolean) });
  const org = a.partner
    ? "Consorcio " +
      val(d.consortium) +
      " · " +
      val(d.name) +
      " y " +
      val(d.partner)
    : val(d.name) + " · RNC " + val(d.rnc);
  const firm = [
      org,
      "Representación de la oferta · " + val(d.rep),
      "Contacto · " + val(d.contact),
    ],
    dest = [
      "Comité de Contrataciones Públicas",
      "Dirección de Desarrollo Social Supérate",
      "Santo Domingo, República Dominicana",
      "[Fecha de suscripción]",
    ],
    sig = [sign, val(d.rep), org];
  let note = (kind, code, title, lines) =>
    add(kind, code, title, [dest, ...lines, sig]);
  add("Interno", "01", "Diagnóstico de participación", [
    firm,
    "#Resultado provisional",
    a.score +
      " de 90 puntos técnicos. Empresa " +
      a.firm +
      "/25, equipo " +
      a.personnel +
      "/42, metodología " +
      a.method +
      "/23. Umbral de trabajo 75. Validar adendas y la diferencia con TDR 21.1 y 21.2.",
    a.missing.length +
      " verificaciones pendientes. La autoevaluación no acredita admisibilidad.",
    "#Verificaciones pendientes",
    ...a.missing.map((x) => "• " + x.label),
    "#Calendario SECP",
    ...dates.map((x) => x.join(" · ")),
  ]);
  add("Interno", "02", "Control de sobres y evidencias", [
    firm,
    ...Object.entries(group).map(([k, items]) => [
      "#" +
        (k === "price" ? "Sobre B" : "Sobre A") +
        " · " +
        {
          legal: "Credenciales",
          fin: "Finanzas",
          tech: "Documentación técnica",
          letters: "Compromisos",
          price: "Documentación económica",
        }[k],
      ...items.map(
        (x, i) =>
          x +
          " — " +
          (d[k + i] || "Por revisar") +
          " · " +
          (d[k + i + "ref"] || "Sin ubicación"),
      ),
    ]),
    "#Control final",
    "Comparar con adendas y originales. Firmar, sellar y separar la oferta económica. En papel, foliar y rotular según la página 8 del pliego. No agregar proyectos ni personal después del cierre.",
  ]);
  add(
    "Interno",
    "03",
    "Seguimiento de inquietudes",
    d.qs.map((x, i) => [
      "#" + (i + 1) + ". " + x.kind + " · " + x.status,
      val(x.q),
      par(x.owner, "Responsable"),
      par(x.answer, "Respuesta"),
      par(x.source, "Fuente o circular"),
    ]),
  );
  if (a.partner)
    add("Interno", "05", "Acuerdo de consorcio para revisión legal", [
      firm,
      "#Partes y objeto",
      "Las partes proyectan constituir un consorcio para preparar la propuesta y, de resultar adjudicadas, ejecutar la gestión informática de cuidados domiciliarios de Supérate. Identificación, domicilio, RNC, RPE, representante y capacidad de cada parte · [PENDIENTE].",
      "#Distribución de funciones",
      par(d.partRoles, "Obligaciones y porcentajes de cada miembro"),
      "Incorporar soportes de solvencia, experiencia, equipo y habilitación de los integrantes.",
      "#Representación y responsabilidad",
      "Designación de gerente único y facultades · " +
        val(d.rep) +
        ". Las partes asumirán responsabilidad solidaria durante la selección y ejecución. No presentarán otra oferta individual ni participarán en otra agrupación para este procedimiento.",
      "Validar el acto notarial, las firmas, los poderes y el registro definitivo previo a la firma del contrato con asesoría legal. Pliego p. 12, Ley 47-25 arts. 35 y 36, Decreto 52-26 art. 61.",
    ]);
  let sent = d.qs.filter(
    (x) =>
      x.send && x.kind === "Supérate" && x.status !== "Resuelta" && x.q.trim(),
  );
  if (sent.length)
    note("Consultas", "04", "Solicitud de aclaraciones", [
      "En relación con la licitación para la gestión integral de cuidados domiciliarios, solicitamos por escrito las siguientes aclaraciones para preparar nuestra propuesta.",
      ...sent.map((x, i) => i + 1 + ". " + x.q),
      "Agradecemos su respuesta mediante los canales oficiales del procedimiento.",
      val(d.contact),
    ]);
  a.projects
    .filter((x) => x.title && (!x.partner || a.partner))
    .forEach((x, i) =>
      add("Modelos", "REF-" + (i + 1), "Constancia de ejecución · " + x.title, [
        "[Membrete del cliente y fecha]",
        "Quien suscribe, en representación de " +
          val(x.client) +
          ", hace constar que " +
          val(x.partner ? d.partner : d.name) +
          " ejecutó el proyecto " +
          x.title +
          " bajo el contrato u orden " +
          val(x.id) +
          ".",
        par(
          x.scope,
          "Objeto, funcionalidades, usuarios, roles y flujos de trabajo",
        ),
        par(
          x.original || (+x.amount ? money(x.amount) : ""),
          "Monto y moneda contratados",
        ),
        par(x.start, "Inicio"),
        par(x.end, "Finalización"),
        "Resultado de la recepción · [El cliente debe indicar expresamente si recibió el proyecto a satisfacción y la fecha del acta].",
        sign,
        val(x.signer),
      ]),
    );
  add("Sobre A", "E01-E03", "Experiencia de la firma", [
    firm,
    par(d.years, "Años de experiencia específica"),
    par(d.history, "Contratos y órdenes de respaldo"),
    "#Referencias seleccionadas",
    a.apt.length
      ? a.apt.map((x) => [
          "#" + x.title + " · " + x.client,
          val(x.partner ? d.partner : d.name) +
            " · " +
            x.id +
            " · " +
            money(x.amount) +
            " · " +
            val(x.start) +
            " a " +
            x.end,
          x.scope,
          par(x.proof, "Anexo"),
          par(x.signer, "Contacto verificable"),
        ])
      : "[PENDIENTE · Tres referencias válidas como mínimo]",
    par(d.qual === "Sí" ? d.qualRef : "No declarada", "Calidad"),
    par(d.iso === "Sí" ? d.isoRef : "No declarada", "Seguridad"),
  ]);
  let plan = (i) =>
    plans[i][2].map((x, j) => par(d["p" + i + j]?.trim() || answers[i][j], x));
  add("Sobre A", "T01", "Propuesta técnica de cuidados domiciliarios", [
    firm,
    "#Objetivo y alcance",
    "Proponemos desarrollar una plataforma a medida que gestione el ciclo de cuidado desde el alta de la persona beneficiaria hasta la fiscalización y el cálculo del pago. La institución controlará el código y los ambientes desde el inicio.",
    "#Primera versión",
    "En la semana 22 proponemos habilitar el padrón migrado, casos y asignación a prestadores, programación, aplicación móvil sin conexión con GPS, fotos, firma y formularios, excepciones, seguridad y exportación de pagos.",
    "#Segunda versión",
    "Para la semana 46 proponemos integrar SIPS, SIPS 360, CONAPE, contabilidad y la plataforma de interoperabilidad de OGTIC. Se incorporan DWH, Power BI, calidad, gestión documental avanzada, parametrización y alertas.",
    par(d.sub, fields.sub),
    "#Cobertura funcional",
    functions.map((x, i) =>
      par(d["rf" + i]?.trim() || rfAnswers[i], "8." + (i + 1) + " · " + x),
    ),
  ]);
  add("Sobre A", "T02", "Matriz de cumplimiento técnico", [
    "TDR, tabla 6. Trasladar a la matriz oficial y cotejar las referencias antes de firmar.",
    matrix.map(([c, x, y], i) => [
      "#" + c + " · " + x,
      "Cumplimiento · " +
        (d["m" + i] || "[PENDIENTE]") +
        "   /   Evidencia requerida · " +
        y,
      par(d["ev" + i], "Documento y página"),
    ]),
    sig,
  ]);
  add("Sobre A", "T03", "Metodología y aseguramiento de calidad", [
    "Proponemos iteraciones quincenales con demostración al área usuaria. Para cada requisito, el equipo vinculará historia, responsable, entregable, caso de prueba, acta e hito. Los cambios que afecten plazo, alcance o costo requerirán aprobación formal.",
    plan(0),
    "#Prueba de rendimiento",
    "Reproducir 500 conexiones simultáneas en ambiente equivalente. Medir el percentil 95 por operación. Límites en segundos para búsqueda y expediente, 3 cada uno. Formulario con evidencias, 5. Reportes en pantalla, 15. Exportación, 60. Sincronización de 100 registros con fotos, 120. Adjuntar configuración, muestras, resultados y repetición de fallos.",
  ]);
  add("Sobre A", "T04", "Plan y cronograma preliminar", [
    par(d.cell, fields.cell),
    par(d.critical, fields.critical),
    "#Semanas desde la orden de inicio",
    phases.map((x, i) => "Fase " + (i + 1) + " · Semanas " + x),
    "#Dependencias y aceptación",
    "La extracción de Supérate condiciona ensayos y conciliación. Antes de la salida V1 se validarán seguridad, capacitación y restauración. Coordinar la continuidad institucional de la plataforma anterior al vencer su licencia el 03/06/2027. Vincular las actas de las fases 1, 2–3, 4, 5–8, 9–11 y 12–14 a los seis hitos.",
    plan(1),
  ]);
  add("Sobre A", "T05", "Arquitectura y seguridad", [
    "Propuesta base para validación técnica. Backend .NET LTS, frontend React, app Flutter y API REST documentada en OpenAPI. Separar los datos por prestador y aplicar roles, MFA administrativo, cifrado y auditoría. Segregar desarrollo, pruebas y producción en la nube institucional. Repositorio Git de Supérate desde el inicio.",
    par(d.arch, fields.arch),
    par(d.tools, fields.tools),
    par(d.secure, fields.secure),
    "Antes de producción se consolidarán el inventario SBOM, las pruebas estáticas, dinámicas y de dependencias y el informe de pruebas de penetración con evidencias de corrección y repetición. Bloquear la salida con hallazgos críticos o altos abiertos.",
  ]);
  add("Sobre A", "T06", "Plan preliminar de migración", [
    "Inventariar la extracción institucional de semana 8 con Tecnología. Documentar mapeos, catálogos, cantidades por entidad, identificadores y evidencias. Proteger la copia de origen y separar el ambiente de ensayos.",
    "Ejecutar una muestra representativa antes del fin de semana 14 y el volumen completo en semana 18. Documentar duración, duplicados, rechazos y trazabilidad unitaria. Resolver excepciones con las reglas aprobadas y conservar descartes autorizados en formato abierto.",
    "En semana 21 conciliar por entidad, período y empresa. Exigir completitud de al menos 99.9 % por entidad, cero pérdidas de identificadores o evidencias y cero diferencias inexplicadas. Si falla un control, suspender el corte, conservar el origen, corregir y repetir. Solicitar acta firmada antes de habilitar V1.",
    par(d.p05?.trim() || answers[0][5], "Procedimiento y responsables"),
  ]);
  add("Sobre A", "T07", "Transferencia de conocimiento", [
    "Programar talleres institucionales de 12 horas por grupo de hasta 10 personas. Formación técnica de 40 horas para hasta 5 personas y formación de formadores de 8 horas para hasta 100 participantes. Entregar videotutoriales y guía rápida para cuidadores.",
    "Evaluar con ejercicios por perfil y despliegue reproducido por Tecnología desde el repositorio institucional. Documentar resultados y repetir las prácticas pendientes antes del cierre.",
    plan(2),
  ]);
  add("Sobre A", "T08", "Acuerdo de niveles de servicio", [
    "De lunes a viernes, de 8 a. m. a 6 p. m. Disponibilidad mensual mínima de 99 %. Registrar cada incidente con hora, severidad, responsable, respuesta, solución y validación.",
    "Respuesta y solución · Crítica 2 h y 24 h. Alta 8 h y 3 días hábiles. Media 24 h y 10 días hábiles. Baja 48 h y 15 días hábiles.",
    par(d.sla, fields.sla),
  ]);
  add("Sobre A", "T09", "Continuidad y recuperación", [
    "Recuperación en un máximo de 8 horas hábiles con pérdida máxima de 1 hora. Incluir datos, documentos y fotos. Probar restauración aislada, cotejar identificadores y evidencias, registrar tiempos reales y obtener aprobación de Tecnología.",
    par(d.dr, fields.dr),
  ]);
  add("Sobre A", "T10", "Equipo y dedicación por fase", [
    par(d.cell, fields.cell),
    a.team.map((x) => [
      "#" + x.title + " · " + val(x.partner && !a.partner ? "" : x.person),
      par(
        x.partner && !a.partner ? "" : x.load,
        "Responsabilidades y dedicación",
      ),
      par(
        x.partner && !a.partner ? "" : x.doc,
        "CV, título, certificaciones y constancias",
      ),
    ]),
  ]);
  a.team
    .filter((x) => x.person && (!x.partner || a.partner))
    .forEach((x, i) =>
      add("Modelos", "DED-" + (i + 1), "Compromiso de dedicación", [
        "Yo, " +
          x.person +
          ", manifiesto mi disponibilidad para desempeñar el rol de " +
          x.title +
          " en el proyecto de cuidados domiciliarios de Supérate, de resultar adjudicada la propuesta de " +
          org +
          ".",
        par(x.load, "Funciones y dedicación por fase"),
        "Adjunto mi hoja de vida firmada y los soportes académicos y laborales correspondientes.",
        "~Firma del profesional",
        x.person,
        "[Lugar y fecha]",
      ]),
    );
  const letters = [
    "Entregaremos a la institución el código fuente completo y comentado con el historial de versiones. Cedemos los derechos patrimoniales de los desarrollos originales a favor de la institución según los TDR y mantendremos el repositorio bajo su control.",
    "Colaboraremos, cuando la institución lo solicite, en el registro de la solución a su nombre ante la Oficina Nacional de Derecho de Autor.",
    "Prestaremos soporte en República Dominicana y mantenimiento preventivo y correctivo conforme al SLA. Incluimos seis meses de mantenimiento correctivo y evolutivo después de la garantía en colaboración con el servidor designado por Supérate.",
    "Garantizaremos la solución durante al menos doce meses desde la firma del acta de aceptación final. Corregiremos sin costo los defectos de funcionamiento, desempeño y disponibilidad conforme a los criterios de aceptación.",
    "Ejecutaremos el plan de formación y transferencia, incluidos materiales, prácticas guiadas, evaluación y acompañamiento para la operación autónoma de la solución.",
    "El despliegue se propone sobre la nube de Supérate. La institución asumirá el consumo. La memoria considerará 30,000 beneficiarios activos, 40,000 casos, 1.2 millones de visitas anuales, 500 conexiones simultáneas y hasta 2 TB en el primer año. " +
      par(d.cloud, fields.cloud),
    "Declaramos bajo juramento que mantendremos la confidencialidad de la información y los datos personales, limitaremos el acceso a personas autorizadas y los utilizaremos exclusivamente para ejecutar el contrato. Aplicaremos las obligaciones de la Ley 172-13 y los controles institucionales.",
    "Declaramos los componentes de terceros y las condiciones que permiten el uso continuado de la solución por Supérate. " +
      par(d.third, fields.third),
  ];
  letters.forEach((l, i) =>
    note("Sobre A", "C0" + (i + 1), group.letters[i].slice(6), [org, l]),
  );
  note("Sobre B", "F02", "Desglose económico preliminar", [
    "Documento auxiliar del SNCC.F.033. Dirección de Desarrollo Social Supérate, RNC 430436275.",
    costs.map(
      (x, i) =>
        x + " · " + (d["cost" + i] ? money(d["cost" + i]) : "[PENDIENTE]"),
    ),
    "Total con impuestos · " + (a.total ? money(a.total) : "[PENDIENTE]"),
    par(d.tax, "Detalle de impuestos y gastos incluidos"),
    "Tarifa anual posterior al mantenimiento incluido, informativa y excluida del total · " +
      (d.after ? money(d.after) : "[PENDIENTE]"),
  ]);
  return out;
}

// Keep the matrix, references and commitments as independent files.
export function prepareOffer(list) {
  const select = (folder, id) => {
    const file = list.find((x) => x.folder === folder && x.id === id);
    if (!file) throw new Error("Falta el documento " + id);
    return file;
  };
  const technical = (id) => select("Sobre A", id);
  const chapters = [
    "T01",
    "T03",
    "T04",
    "T05",
    "T06",
    "T07",
    "T08",
    "T09",
    "T10",
  ].map(technical);
  const proposal = {
    folder: "Sobre A",
    id: "PT",
    title: "Propuesta técnica consolidada",
    body: [
      "Sistema de gestión integral de cuidados domiciliarios",
      "Dirección de Desarrollo Social Supérate",
      ref,
      "#Contenido",
      ...chapters.map((x) => x.id + " · " + x.title),
    ],
    chapters,
  };
  return {
    proposal,
    envelopeA: [
      proposal,
      technical("T02"),
      technical("E01-E03"),
      ...group.letters.map((_, i) => technical("C0" + (i + 1))),
    ],
    envelopeB: [select("Sobre B", "F02")],
  };
}

export async function word(x) {
  let compact = ["01", "02", "04", "T10"].includes(x.id);
  let line = (s, opts = {}) =>
    new Paragraph({
      spacing: { after: compact ? 65 : 120, line: compact ? 253 : 295 },
      ...opts,
      children: [
        new TextRun({
          text: s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ""),
          font: "Times New Roman",
          size: x.id === "04" ? 22 : 24,
        }),
      ],
    });
  const paragraphs = (body) =>
    body
      .flatMap((v) => String(v).split("\n"))
      .map((s, j, all) =>
        s.startsWith("#")
          ? new Paragraph({
              heading: x.chapters
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_1,
              keepNext: true,
              spacing: {
                before: compact ? 95 : 160,
                after: compact ? 45 : 100,
              },
              children: [
                new TextRun({
                  text: s.slice(1),
                  bold: true,
                  size: 27,
                  font: "Times New Roman",
                  color: "163B42",
                }),
              ],
            })
          : s.startsWith("~")
            ? line("_______________________________   " + s.slice(1), {
                spacing: { before: 950, after: 100 },
                keepNext: true,
              })
            : line(s, {
                keepLines: s.length < 280,
                keepNext:
                  (all[j + 1]?.startsWith("~") ||
                    all[j - 1]?.startsWith("~") ||
                    s.startsWith("Cumplimiento ·") ||
                    s.startsWith("Responsabilidades y dedicación ·") ||
                    s.startsWith("Agradecemos")) &&
                  j < all.length - 1,
              }),
      );
  const doc = new Document({
    creator: "Baroli · Licitaciones",
    title: x.title,
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text:
                      (x.reference || ref) +
                      "     /     " +
                      x.id +
                      "     /     BORRADOR PARA REVISIÓN",
                    size: 18,
                    color: "42565B",
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    children: [
                      x.folder + "     ·     ",
                      PageNumber.CURRENT,
                      " / ",
                      PageNumber.TOTAL_PAGES,
                    ],
                    size: 18,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            keepNext: true,
            spacing: { after: 260 },
            children: [
              new TextRun({
                text: x.title,
                size: 38,
                font: "Times New Roman",
                bold: true,
                color: "103C45",
              }),
            ],
          }),
          ...paragraphs(x.body),
          ...(x.chapters || []).flatMap((chapter) => [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              pageBreakBefore: chapter.id === "T01",
              keepNext: true,
              spacing: { before: 360, after: 180 },
              children: [
                new TextRun({
                  text: chapter.id + " · " + chapter.title,
                  font: "Times New Roman",
                  bold: true,
                  size: 34,
                  color: "103C45",
                }),
              ],
            }),
            ...paragraphs(chapter.body),
          ]),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
export function save(content, name, type = "application/octet-stream") {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
export async function bundle(list, name = "Baroli-0006-Borradores.zip") {
  let files = {};
  for (let x of list)
    files[
      x.folder +
        "/" +
        x.id +
        " - " +
        x.title.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ ]/g, "").slice(0, 72) +
        ".docx"
    ] = await word(x);
  save(zipSync(files, { level: 0 }), name, "application/zip");
}
