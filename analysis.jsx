import { h, Fragment } from "preact";
import {
  ArrowRight,
  ArrowUpRight,
  CircleDashed,
  FileSearch,
  Target,
  CalendarDays,
  Users,
} from "lucide-preact";
import { url } from "./data";
import { money } from "./docs";

const cases = {
  "tss (newton)": [
    "Experiencia con el Estado",
    "El sitio, el widget y la administración de usuarios y documentos respaldan la experiencia técnica. El anuncio de la TSS confirma el lanzamiento.",
    "Verificar que el contrato de Baroli incluya desarrollo a medida y flujos transaccionales. Pedir a la TSS una constancia con monto, período, aceptación y contacto. El sitio y el panel forman una sola referencia.",
  ],
  icourier: [
    "Operación móvil",
    "Las aplicaciones distribuidas y el portal de administración demuestran experiencia móvil y web para varias marcas.",
    "Identificar un encargo a medida recibido por un cliente concreto. Aislar el valor de ese contrato y evitar sumar facturación de marcas o suscripciones independientes.",
  ],
  farmavisión: [
    "Visitas y supervisión",
    "Es el caso más cercano por las visitas, los territorios y el trabajo sin conexión. El Vault lo describe como SaaS con piloto pendiente en la revisión inicial.",
    "Usarlo para explicar el flujo de campo. Para acreditarlo, documentar un encargo a medida concluido y aceptado. La promoción médica por sí sola no justifica la bonificación de salud.",
  ],
};
const Action = ({ children, onClick }) => (
  <button class="link" onClick={onClick}>
    {children} <ArrowRight />
  </button>
);

export function Analysis({ d, a, go, show, openQs }) {
  const count = a.apt.length,
    team = a.team.filter((x) => x.base).length,
    gap = Math.max(0, 75 - a.score),
    firmGap = Math.max(0, 11 - a.firm),
    room = a.firm + 64;
  const headline =
    count < 3
      ? "Acreditar las referencias antes de decidir"
      : firmGap
        ? "Reforzar la experiencia de la firma"
        : a.missing.length
          ? "Resolver los requisitos pendientes"
          : gap
            ? "Mejorar la puntuación técnica"
            : "Hacer la revisión final de la oferta";
  const recommendation =
    count < 3
      ? "Reúne los soportes de los tres proyectos. Si alguno queda fuera, " +
        (a.partner
          ? "confirma qué referencia aporta el socio."
          : "evalúa en paralelo un consorcio que cubra la diferencia.")
      : firmGap
        ? "Las referencias alcanzan el mínimo declarado, pero los méritos actuales de la empresa limitan el puntaje. Revisa certificaciones, experiencia adicional o un socio."
        : a.missing.length
          ? "Revisa los controles pendientes antes de cerrar ambos sobres. Llegar al mínimo técnico no resuelve un requisito obligatorio incumplido."
          : gap
            ? "Contrasta las certificaciones y los años por rol con el cronograma y completa los elementos de metodología que aún no tengan soporte."
            : "El expediente supera los controles registrados. Coteja las evidencias y las adendas, confirma las firmas y revisa la separación de sobres antes de entregarlos.";
  const active = a.sections.filter((s) => s.n < s.total);
  const first =
    count < 3
      ? 2
      : firmGap
        ? 1
        : (active[0]?.page ?? (gap ? (team < 12 ? 3 : 4) : 8));
  const areas = [
    "",
    "Empresa y finanzas",
    "Referencias",
    "Personal clave",
    "Propuesta técnica",
    "Matriz de cumplimiento",
    "Oferta económica",
  ];
  const price = a.total || 20000000,
    exempt = d.mipyme === "Sí";
  return (
    <div class="insights">
      <section class="decision">
        <div>
          <div class="eyebrow">
            Recomendación · {a.partner ? "Consorcio" : "Oferta individual"}
          </div>
          <h2>{headline}</h2>
          <p>{recommendation}</p>
          <button class="primary" onClick={() => go(first)}>
            Revisar {areas[first]?.toLowerCase() || "documentos"} <ArrowRight />
          </button>
        </div>
        <div class="decisionStats">
          {[
            [FileSearch, "Referencias con respaldo", count + " / 3"],
            [Users, "Perfiles completos", team + " / 12"],
            [Target, "Puntaje estimado", a.score + " / 90"],
          ].map(([Icon, label, n]) => (
            <div>
              <Icon size={18} />
              <span>{label}</span>
              <b>{n}</b>
            </div>
          ))}
        </div>
      </section>
      <p class="caption">
        La recomendación se actualiza con tus respuestas. Los controles reflejan
        lo declarado y requieren verificación documental.
      </p>
      <section class="box">
        <div class="row head">
          <h2>Hallazgos por proyecto</h2>
          <Action onClick={() => go(2)}>Editar referencias</Action>
        </div>
        <p>
          Para contar un proyecto debe constar el desarrollo a medida de una web
          transaccional con usuarios, roles y flujos, un contrato de al menos{" "}
          <b>RD$10 millones</b> y la recepción satisfactoria en los diez años
          previos a la oferta. Se admiten clientes públicos y privados.
        </p>
        {a.projects.map((x, i) => {
          const key = (x.title || "")
            .toLowerCase()
            .replace("farmavision", "farmavisión");
          const [category, found, tip] = Object.prototype.hasOwnProperty.call(
            cases,
            key,
          )
            ? cases[key]
            : [
                "Referencia adicional",
                "Revisa el objeto contractual y el alcance de la implementación con el cliente.",
                "Solicita una constancia firmada que permita verificar cada requisito.",
              ];
          return (
            <div class="finding">
              <div>
                <strong>{x.title || "Proyecto sin nombre"}</strong>
                <small>{category}</small>
                <span class={"tag " + (x.ok ? "good" : "warm")}>
                  {x.ok ? "Respaldo declarado" : "Por acreditar"}
                </span>
              </div>
              <div>
                {found}
                <p>
                  {x.ok
                    ? "Antes del envío, coteja la constancia con el contrato original y el monto registrado."
                    : tip}
                </p>
                {!x.ok && (
                  <small>
                    <b>Por verificar</b> · {x.missing.join(" · ")}
                  </small>
                )}
                <Action onClick={() => go(2, i)}>Abrir ficha</Action>
              </div>
            </div>
          );
        })}
        {!a.projects.length && (
          <p>
            No hay fichas en este expediente. Agrega un proyecto desde
            Experiencia.
          </p>
        )}
      </section>
      <div class="twocol">
        <section class="box">
          <h2>¿Alcanza el puntaje?</h2>
          <p>
            {gap
              ? "Faltan " + gap + " puntos para alcanzar 75."
              : "Alcanzas el umbral técnico de trabajo."}{" "}
            Con los méritos de empresa actuales, el techo estimado es{" "}
            <b>{room} / 90</b>.
          </p>
          {["Empresa", "Equipo técnico", "Metodología"].map((label, i) => (
            <div class="rating">
              <div class="row">
                {label}
                <b>
                  {a.parts[i]} / {[25, 42, 23][i]}
                </b>
              </div>
              <div class="track">
                <i
                  style={{ width: (a.parts[i] * 100) / [25, 42, 23][i] + "%" }}
                />
              </div>
            </div>
          ))}
          <p>
            {firmGap
              ? "Faltan al menos " +
                firmGap +
                " puntos de empresa aun con equipo y metodología al máximo."
              : "La empresa alcanza los 11 puntos que exigiría un escenario de equipo y metodología al máximo."}{" "}
            El detalle de UX/UI permite sumar 2 de los 3 puntos anunciados. Por
            prudencia calculamos hasta 41 de equipo y 23 de metodología.
          </p>
          <div class="example">
            <b>Ejemplo con las tres referencias</b>
            <p>
              Supongamos que las tres califican, solo TSS recibe bonificación
              pública y Baroli acredita más de diez años. Sin otros méritos, la
              empresa sumaría 5 puntos y el máximo total sería 69/90. Con los 6
              puntos de ambas certificaciones de empresa se llegaría justo a
              75/90, sin margen para perder puntos en equipo o metodología.
            </p>
          </div>
          <Action onClick={() => go(0, "sim")}>Simular escenarios</Action>
        </section>
        <section class="box">
          <h2>Prioridades del expediente</h2>
          <p>
            Quedan {a.missing.length} de {a.checks.length} controles internos.
            Los requisitos habilitantes se revisan antes de puntuar.
          </p>
          {active.map((s) => (
            <button class="pending" onClick={() => go(s.page)}>
              <CircleDashed size={16} />
              <span>
                <b>{areas[s.page]}</b>
                <small>{a.missing.find((x) => x.page === s.page).label}</small>
              </span>
              <b>{s.total - s.n}</b>
              <ArrowRight />
            </button>
          ))}
          {!active.length && (
            <p>
              Todos los controles están marcados. Confirma que el respaldo está
              disponible y vigente.
            </p>
          )}
          <Action onClick={() => show("01")}>Ver diagnóstico en Word</Action>
        </section>
      </div>
      <section class="box">
        <div class="row head">
          <h2>Qué encontramos en la revisión inicial</h2>
          <span class="tag">16 dic 2026</span>
        </div>
        <div class="finding">
          <strong>Registro de Baroli</strong>
          <div>
            La constancia del RPE 8768 muestra el rubro 81110000 activo y
            registro desde 2008. La certificación MIPYME figuraba vencida. Para
            acreditar siete años de desarrollo e integración se necesitan
            contratos u órdenes que prueben ese trabajo.
            <p>
              Verifica la vigencia al firmar, el IR-2 y los estados certificados
              sin pérdidas. Usa activo total dividido entre pasivo total mayor
              de 1.20 como criterio conservador.
            </p>
            <Action onClick={() => go(1)}>Revisar credenciales</Action>
          </div>
        </div>
        <div class="finding">
          <strong>Historial público</strong>
          <div>
            En el archivo consultado de la DGCP se identificaron 183 contratos
            de Baroli entre diciembre de 2016 y junio de 2026. El mayor fue
            INDOTEL-2026-00011 por RD$7,979,315. Ninguno alcanzó por sí solo el
            umbral exigido.
            <p>
              La cobertura de 2026 era parcial. Revisa contratos privados y
              posteriores. No atribuyas a Newton el importe de otro servicio
              contratado por la TSS.
            </p>
          </div>
        </div>
        <div class="finding">
          <strong>Equipo y alianza</strong>
          <div>
            Prioriza arquitectura con tres años de experiencia gubernamental,
            ambos perfiles SQA con ISTQB CTFL o equivalentes acreditables y
            seguridad. Una persona puede asumir hasta dos roles compatibles.
            <p>
              El art. 61.2 del Decreto 52-26 contempla acumular credenciales en
              consorcio. Solicita por escrito cómo se computarán las referencias
              y méritos. Cada proyecto conserva su umbral individual.
            </p>
            <Action onClick={() => go(3)}>Revisar los 12 perfiles</Action>
          </div>
        </div>
        <div class="finding">
          <strong>Exposición financiera</strong>
          <div>
            Sobre {a.total ? "el total ingresado" : "la base de referencia"} de{" "}
            {money(price)}, prevé{" "}
            <b>
              {exempt
                ? "exención de seriedad sujeta a acreditación"
                : money(price * 0.01) + " de seriedad"}
            </b>{" "}
            y{" "}
            <b>{money(price * (exempt ? 0.01 : 0.04))} de fiel cumplimiento</b>{" "}
            si hay adjudicación. Son importes garantizados según la condición
            declarada.
            <p>
              Incluye doce meses de garantía y seis adicionales de mantenimiento
              en el costo. El precio solo aporta hasta diez puntos después de
              superar la evaluación técnica.
            </p>
            <Action onClick={() => go(6)}>Revisar la oferta económica</Action>
          </div>
        </div>
      </section>
      <section class="box">
        <div class="row head">
          <h2>Aclaraciones y fechas clave</h2>
          <CalendarDays size={20} />
        </div>
        <div class="finding">
          <strong>14 ene 2027 · 11:30 a. m.</strong>
          <div>
            Solicita la matriz unificada. El pliego usa 75/90 y los TDR también
            indican 75/100 y un mínimo financiero de 10/10. Confirma los topes
            de UX/UI, metodología y transferencia, la cobertura de RF 01–17
            frente a 22 apartados y la vigencia de la garantía.
            <br />
            <Action onClick={() => go(7)}>
              Ver inquietudes ({openQs} abiertas)
            </Action>
          </div>
        </div>
        <div class="finding">
          <strong>11 feb 2027 · 9:00 a. m.</strong>
          <div>
            Antes de entregar ambos sobres, comprueba las adendas previstas
            hasta el 29 de enero. Deja incluidas las referencias y el personal
            al cierre. No cuentes con agregar proyectos nuevos en subsanación.
          </div>
        </div>
        <div class="finding">
          <strong>Semana 22 · Versión 1</strong>
          <div>
            La firma se prevé el 12 de marzo y la licencia actual vence el 3 de
            junio. Solicita el plan de continuidad a cargo de Supérate. Programa
            la extracción en semana 8, ensayos en 14 y 18, conciliación en 21 y
            salida en 22 desde la orden de inicio.
          </div>
        </div>
      </section>
      <section class="box sources">
        <h2>Fuentes del análisis</h2>
        <p>
          Pliego de condiciones, pp. 5–28, 34 y 37. Términos de referencia, pp.
          6, 29–36 y 39–48. Constancia de Baroli y fichas técnicas del Vault
          revisadas el 16 de diciembre de 2026. Las fechas y reglas requieren
          cotejo con las adendas vigentes.
        </p>
        {[
          [url, "Expediente SECP"],
          [
            "https://www.dgcp.gob.do/constancia/descargar/700397052",
            "Constancia RPE",
          ],
          [
            "https://www.datos.gob.do/dataset/adjudicaciones-secp",
            "Adjudicaciones DGCP",
          ],
          [
            "https://tss.gob.do/tesoreria-de-la-seguridad-social-lanza-dos-chatbots-con-inteligencia-artificial/",
            "Newton en la TSS",
          ],
          [
            "https://www.dgcp.gob.do/new_dgcp/documentos/politicas_normas_y_procedimientos/leyes_y_decretos/Decreto%20N%C3%BAm.%2052-26.pdf",
            "Decreto 52-26",
          ],
        ].map(([href, t]) => (
          <a class="link" href={href} target="_blank" rel="noopener noreferrer">
            {t}
            <ArrowUpRight />
          </a>
        ))}
      </section>
    </div>
  );
}
