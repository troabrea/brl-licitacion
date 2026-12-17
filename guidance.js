import { matrix, roles, plans } from "./data";
import { rfAnswers } from "./suggestions";
export const pages = [
  "Consulta el puntaje de las respuestas respaldadas y abre la siguiente acción. La simulación solo compara escenarios.",
  "Confirma quién presentará la oferta. Coteja la identificación, los soportes de experiencia y los importes del último ejercicio certificado.",
  "Abre cada proyecto y transcribe el contrato y la recepción. La ficha indica qué falta para contar la referencia.",
  "Registra al profesional propuesto para cada rol con años, certificados y dedicación. Utiliza el mismo nombre si cubre dos roles.",
  "Explica cómo entregarás la solución, valida cada compromiso y registra dónde se encuentra su respaldo en el sobre A.",
  "Describe cada flujo y vincula cada requisito de la tabla 6 con la página que demuestra su aceptación. Revisa los pendientes antes de firmar.",
  "Trabaja en pesos dominicanos con impuestos incluidos. Desglosa el precio una sola vez y revisa garantías y documentación del sobre B.",
  "Registra dudas, responsables y decisiones. Marca para la carta solo las preguntas abiertas que deseas dirigir a Supérate.",
  "Usa Preparar oferta para generar la propuesta en Word y descargar cada sobre por separado. Más abajo puedes revisar archivos individuales y formularios originales.",
  "Exporta un JSON para respaldar o trasladar las respuestas. Restaurar sustituye el expediente abierto.",
  "Los hallazgos iniciales se mantienen como referencia. La recomendación y las prioridades se recalculan con las respuestas guardadas. Abre cada ficha para resolver lo pendiente.",
];
export const sections = {
  "Identidad del oferente":
    "Usa los datos del Registro Mercantil y de la persona autorizada. Se reproducen en las cartas y documentos generados.",
  "Experiencia de la firma":
    "Declara actividad demostrable de la empresa en desarrollo e integración y certificados vigentes. La antigüedad del RPE por sí sola no acredita estos años.",
  "Solvencia financiera":
    "Toma activo y pasivo del mismo balance certificado. Confirma también que la declaración fiscal y los estados no presentan pérdidas.",
  "Documentación legal":
    "Elige Sí solo para documentos completos y vigentes. Usa No para incumplimientos conocidos y Pendiente si aún falta comprobar. Indica archivo y página al lado.",
  "Referencias de proyectos":
    "Abre una ficha por contrato de desarrollo a medida. Comprueba objeto, valor, fechas y aceptación. Evita duplicar módulos o marcas de una misma contratación.",
  "Personal clave":
    "Compara el CV de cada candidato con los mínimos de su rol. Completa primero las condiciones obligatorias y luego los méritos adicionales.",
  "Plan de ejecución":
    "Desarrolla cada elemento y marca su revisión cuando exista un respaldo específico. El texto sugerido por sí solo no suma puntos.",
  "Contenido de los anexos":
    "Detalla decisiones técnicas, responsables y compromisos reales. Se incorporarán a los documentos técnicos y las cartas.",
  "Control documental del sobre A":
    "Comprueba que cada anexo esté completo en la versión a entregar. Un borrador generado aún requiere revisión y firma.",
  "Alcance funcional":
    "Explica los 22 apartados con un usuario, una acción y una prueba verificable. Estos textos se incorporan al T01.",
  "Matriz habilitante":
    "Para cada fila indica si aceptas el requisito y dónde lo demuestras. Usa el filtro Pendientes para localizar respuestas o referencias faltantes.",
  "Desglose de la oferta":
    "Introduce los costos finales por componente, con impuestos y gastos. La suma determina el precio de la propuesta. Excluye la nube institucional y la tarifa posterior.",
  "Pagos por aceptación de hitos":
    "Revisa el importe de cada hito calculado sobre tu precio total. Los pagos dependen de la aceptación de entregables. Contrasta el calendario con el flujo de caja.",
  "Control económico":
    "Verifica los documentos contra la misma oferta final. Anota archivo y página, y comprueba que los precios de tu propuesta estén únicamente en el sobre B.",
  "Centro de documentos":
    "Pulsa un título para revisar su contenido. Filtra por destino antes de descargar. El ZIP completo contiene documentos internos.",
  "Respaldo del expediente":
    "Exporta una copia antes de restaurar. El JSON incluye respuestas sin cifrar y referencias a documentos. Guarda los anexos por separado.",
  "Simular otro escenario":
    "Mueve los controles para comparar puntos hipotéticos. Puedes restablecer los valores sin cambiar tus respuestas ni documentos.",
  Metodología:
    "Explica cómo organizarás el proyecto, cómo se validarán las entregas y qué evidencia quedará de las pruebas y decisiones.",
  "Plan de trabajo":
    "Relaciona tareas, responsables y dependencias. Justifica las fechas de producción y el plazo de doce meses.",
  Transferencia:
    "Define quién aprenderá cada tarea y cómo demostrará que puede realizarla sin asistencia.",
  "Respuesta por apartado 8.1 a 8.22":
    "Abre la lista para redactar las funciones. Si insertas sugerencias, adapta los compromisos a la solución ofertada.",
};
const basic = {
  name: "Copia la razón social completa, incluida la forma jurídica, tal como figura en el Registro Mercantil.",
  rnc: "Escribe el número de identificación tributaria del oferente, sin espacios ni guiones. Contrástalo con el RPE.",
  rep: "Escribe nombre y cargo de quien firmará por el oferente. Verifica su facultad en el acta de designación o poder.",
  contact:
    "Indica un correo y teléfono institucionales disponibles para aclaraciones. Se incluirán en documentos externos.",
  mode: "Elige Individual si Baroli presenta la oferta por sí sola. Selecciona Consorcio para identificar al socio y las credenciales aportadas.",
  mipyme:
    "Selecciona Sí únicamente con certificación vigente aplicable al oferente. Cambia las garantías estimadas. Verifica la condición del consorcio por separado.",
  consortium:
    "Usa el nombre exacto que aparecerá en la promesa o acuerdo del consorcio.",
  partner:
    "Indica la razón social y el número RPE de cada socio y verifica su inscripción activa.",
  pact: "Confirma solo tras revisar el acuerdo, representante común, obligaciones, solidaridad, exclusividad y credenciales de cada integrante.",
  partRoles:
    "Distribuye tareas, entregables y porcentajes por miembro. Verifica que sumen 100 % y coincidan con el acuerdo.",
  years:
    "Cuenta los años de actividad en desarrollo, implementación e integración que puedes respaldar. No dupliques períodos simultáneos. El mínimo es 7.",
  hist: "Marca Sí si contratos, órdenes o equivalentes respaldan el período declarado. Añade las referencias en el campo siguiente.",
  history:
    "Relaciona cliente, número de contrato u orden, alcance, fechas y ubicación de cada soporte. Incluye tanto la evidencia más antigua como la posterior.",
  qual: "Marca Sí si CMMI nivel 3 o superior está vigente, o si la ISO 9001 vigente cubre desarrollo de software. Identifica el certificado para sumar puntos.",
  iso: "Confirma que la ISO/IEC 27001 de la firma está vigente e identifica el certificado. Una certificación individual no cubre este criterio.",
  qualRef:
    "Registra emisor, número, alcance, vencimiento y anexo del certificado CMMI o ISO 9001.",
  isoRef:
    "Indica número, titular, emisor, vigencia y anexo de la ISO/IEC 27001.",
  assets:
    "Copia el total de activos del balance certificado en RD$, sin comas de miles. Incluye los activos corrientes y no corrientes.",
  debt: "Usa el pasivo total del mismo balance, incluidas obligaciones a corto y largo plazo. Si es cero, solicita el criterio de cálculo.",
  arch: "Especifica versiones compatibles, módulos, base de datos, ambientes, interfaces y licencias. Justifica cómo mantendrá Supérate la solución.",
  tools:
    "Identifica las herramientas para análisis estático, dinámico y de dependencias. Indica responsable, frecuencia y evidencia de corrección.",
  secure:
    "Explica detección, clasificación, contención, comunicación y cierre del incidente. Cita los procedimientos vigentes que entregarás.",
  cell: "Enumera las células paralelas, un frontend por célula, el responsable de cada tarea, los horarios y el porcentaje de dedicación por fase.",
  critical:
    "Identifica qué tareas retrasarían la V1 si fallan. Para cada dependencia indica fecha límite, responsable y medida alternativa.",
  cloud:
    "Estima cómputo, operaciones de disco, almacenamiento activo, archivo, copias y crecimiento. Documenta supuestos y consumo mensual para Supérate.",
  third:
    "Enumera bibliotecas y servicios, titulares y licencias. Explica por qué permiten el uso continuado y qué derechos se transfieren.",
  sla: "Detalla canales y contactos locales, responsables por nivel, escalamiento y medición de respuesta y solución según la gravedad.",
  dr: "Explica frecuencia de copias, responsable y ensayo de restauración. Demuestra recuperación en 8 horas hábiles y pérdida máxima de 1 hora.",
  sub: "Si aplica, indica razón social, tareas, porcentaje y autorización a gestionar. Si todo se ejecutará con recursos propios, indícalo expresamente.",
  after:
    "Registra en RD$ el costo anual estimado después de los 12 meses de garantía y 6 de mantenimiento. Es informativo y se excluye de la suma.",
  min: "Para simular el puntaje económico, estima el menor precio admisible, incluido el tuyo. Esta hipótesis no se imprime en la oferta.",
  tax: "Detalla base imponible, impuestos aplicables y otros gastos incluidos. Concílialos con el total sin volver a sumarlos.",
};
const projects = {
  title:
    "Escribe el nombre que identifica el proyecto en el contrato. Mantén un solo registro para sus distintos componentes.",
  client:
    "Indica la institución o razón social contratante que puede certificar la entrega. Evita usar solo la marca comercial.",
  id: "Transcribe el código único del contrato u orden. El sitio detecta coincidencias de cliente y número para evitar duplicados.",
  amount:
    "Usa el monto contratado de este proyecto en pesos dominicanos. Por ejemplo, escribe 10000000 para RD$10 millones. Si está en otra moneda, usa la equivalencia a la firma.",
  original:
    "Si el contrato está en divisas, indica monto, moneda y soporte del tipo de cambio de la fecha de firma. En RD$ puedes dejarlo vacío.",
  category:
    "Elige Público para una institución estatal o Social para un programa de salud, cuidados o protección con gestión de casos, servicios o personal de campo. Privado se usa sin bonificación. Selecciona una sola categoría.",
  start:
    "Selecciona el comienzo efectivo de la ejecución que figura en la constancia del cliente.",
  end: "Indica la fecha real de aceptación definitiva dentro de los diez años previos a la oferta. Si el proyecto sigue abierto, deja la fecha pendiente.",
  custom:
    "Responde Sí si el contrato documenta un desarrollo específico para el cliente. Una licencia, suscripción o parametrización por sí sola no basta.",
  web: "Confirma que la aplicación web permite registrar operaciones, asignar roles y ejecutar flujos. Describe una transacción verificable en el alcance.",
  accept:
    "Marca Sí si tienes carta, acta de recepción definitiva o certificado del cliente que confirme la entrega satisfactoria y pueda verificarse.",
  proof:
    "Escribe el identificador y ubicación de ambos soportes. Ejemplo: contrato 15, anexo E02, pp. 2–9 y acta firmada, p. 10.",
  signer:
    "Registra el nombre, cargo y contacto institucional del representante del cliente que puede confirmar la recepción.",
  partner:
    "Marca esta opción si la referencia pertenece al socio. Solo contará con la modalidad Consorcio y un socio identificado.",
  scope:
    "Resume qué se desarrolló, qué roles intervinieron y qué operación se completó de inicio a fin. Cita la funcionalidad aceptada por el cliente.",
  note: "Anota tareas o dudas de verificación. Este texto queda en el expediente y el respaldo, fuera de la constancia del cliente.",
};
const inquiries = {
  q: "Formula una pregunta concreta por registro. Para elevarla, cita la página, la regla dudosa y la precisión que necesitas.",
  kind: "Elige Interna para deliberaciones del equipo. Usa Supérate cuando quieras preparar una consulta para el comité.",
  status:
    "Usa Abierta al crearla, En seguimiento mientras esperas y Resuelta tras registrar la decisión. Las resueltas no aparecen en la carta.",
  owner:
    "Indica quién buscará la información y validará la respuesta. Puede ser una persona o un área de Baroli.",
  source:
    "Registra el documento o mensaje que sustenta la respuesta, su fecha y la página o número de circular.",
  answer:
    "Resume lo aclarado, la decisión y las partes de la oferta que debes cambiar. El puntaje se corrige editando los campos correspondientes.",
  send: "Marca para incluir el texto de la pregunta abierta en la carta a Supérate. Revisa el borrador en Documentos. No se enviará automáticamente.",
};
const planHelp = [
  [
    "Define el problema, los usuarios y qué funcionará en V1 y V2. Indica cómo se aceptará cada versión.",
    "Propón duración y contenido de las iteraciones, quién participa en la demostración y cómo se aprueba cada entrega.",
    "Describe cómo una necesidad se convierte en historia, prueba, acta e hito. Identifica a quien valida cada paso.",
    "Explica la separación de módulos y datos y los controles de seguridad previos a integrar y desplegar cambios.",
    "Para cada sistema, indica datos intercambiados, interfaz, responsable y prueba ante interrupciones o duplicados.",
    "Describe extracción, mapeo, dos ensayos y conciliación por entidad, período y empresa. Incluye umbrales y manejo de rechazos.",
    "Enumera pruebas funcionales, de carga, seguridad y trabajo sin conexión. Define criterio de aprobación y repetición de fallos.",
    "Para cada riesgo anota probabilidad, efecto, responsable y mitigación. Detalla quién autoriza cambios de alcance o plazo.",
  ],
  [
    "Relaciona cada producto de la sección 18 con sus tareas, responsable y evidencia de aceptación.",
    "Indica semanas de inicio y fin, dependencias, holguras y las tareas que condicionan la salida a producción.",
    "Vincula fases y actas con los seis hitos. Comprueba que todo el trabajo cabe en doce meses.",
    "Distribuye personas por célula y fase. Comprueba que las dedicaciones sean compatibles y que cada célula tenga frontend.",
    "Explica la continuidad del sistema anterior, la ventana de corte y las condiciones de reversión. Distingue responsables.",
    "Justifica cómo llegarás a semana 22. Incluye extracción, ensayos, conciliación y plan ante retrasos.",
  ],
  [
    "Distingue personal institucional, Tecnología, prestadores y cuidadores. Indica objetivos, duración y material para cada grupo.",
    "Detalla ejercicios para compilar, desplegar, restaurar, actualizar el almacén de datos y publicar un informe en Power BI.",
    "Describe una tarea que Tecnología hará primero con apoyo y luego sin asistencia. Define quién observará el ejercicio.",
    "Define una prueba observable, evidencia de aprobación y cómo repetirás la capacitación si falla.",
    "Explica cómo comunicarás cambios y cómo atenderás dudas, revisarás incidentes y ajustarás materiales tras la salida.",
  ],
];
export function fieldHelp(k, arr, i) {
  if (arr === "projects") return projects[k];
  if (arr === "qs") return inquiries[k];
  if (arr === "team") {
    const [role, , general, specific, requirements, , , extras] = roles[i];
    if (k.startsWith("x"))
      return (
        "Marca solo si adjuntas evidencia válida de " +
        Object.keys(extras)[+k.slice(1)] +
        ". Evita reutilizar el mismo mérito para otro rol."
      );
    return {
      person:
        "Escribe el nombre completo según el CV. Repite exactamente el mismo nombre si cubre otro rol para comprobar compatibilidad.",
      doc: "Cita anexo y páginas del CV firmado, título, cartas de trabajo y certificados. Deben identificar proyecto, rol y período.",
      general:
        "Suma la experiencia profesional general documentada sin duplicar fechas superpuestas. Para este perfil se piden al menos " +
        general +
        " años.",
      specific:
        "Indica los años demostrables en " +
        role +
        " dentro de los años generales. El mínimo es " +
        specific +
        ".",
      gov:
        i === 3
          ? "Cuenta proyectos diferentes de software público o social como analista. Usa un número entero y aporta una constancia por proyecto."
          : "Incluye solo años en ese rol en proyectos gubernamentales con constancias." +
            (i === 1 ? " Se exigen al menos tres años." : ""),
      skills:
        "Elige Sí tras cotejar el expediente con estos requisitos. " +
        requirements,
      cv: "Confirma que están firmados el CV y la carta de dedicación, con títulos, certificaciones y constancias de proyecto, función y fechas.",
      partner:
        "Marca si la persona pertenece al socio del consorcio. Verifica que el socio figure en Empresa.",
      load: "Indica función y dedicación por fase. Ejemplo: diseño 60 %, desarrollo 30 %. Revisa que los roles simultáneos sean compatibles.",
    }[k];
  }
  if (/^rf\d+$/.test(k))
    return "Describe el flujo y una prueba. Ejemplo: " + rfAnswers[+k.slice(2)];
  if (/^p\d\d$/.test(k)) return planHelp[k[1]][k[2]];
  if (/^ok\d\d$/.test(k))
    return (
      "Marca después de revisar «" +
      plans[k[2]][2][k[3]] +
      "» y confirmar que el texto es específico, viable y verificable. Solo cuenta si hay texto."
    );
  if (/^cost\d+$/.test(k))
    return "Introduce el precio final de esta partida en RD$, con impuestos y gastos. No dupliques costos de otras partidas. Usa 0 si el costo está cubierto en otra y acláralo en el detalle.";
  return basic[k];
}
const checks = {
  legal: [
    "Comprueba que el F.034 identifique la licitación, el oferente y la persona autorizada para firmar.",
    "Coteja en el F.042 razón social, RNC, domicilio, representante y datos de contacto.",
    "Verifica que la DGII certifique obligaciones fiscales al día y que el documento esté vigente al presentar.",
    "Comprueba en la certificación vigente de la TSS que el oferente esté al día en sus obligaciones de seguridad social.",
    "Consulta el RPE en línea y confirma estado activo y actividad 81110000. Registra fecha de consulta.",
    "Revisa que el Registro Mercantil esté vigente al cierre y corresponda a la entidad oferente.",
    "Coteja los estatutos con las últimas modificaciones registradas en la Cámara de Comercio.",
    "Reúne la nómina y el acta registrada de la última asamblea. Verifica que ambas correspondan a la misma reunión.",
    "Confirma que el acta y la nómina acrediten la autoridad del firmante actual.",
    "Revisa que el compromiso ético corresponda al formulario oficial y lleve firma y sello.",
    "Verifica que la declaración simple firmada cubra las prohibiciones del artículo 38 de la Ley 47-25.",
    "Comprueba las certificaciones de las tres funciones indicadas y que ninguna supere los tres meses.",
    "Coteja la identificación del firmante y el poder cuando aplique. Guarda solo la ubicación de los soportes.",
    "Revisa el F-040, las respuestas sobre conflictos de interés, firma y sello.",
  ],
  fin: [
    "Coteja el IR-2 presentado a la DGII. Comprueba que el ejercicio revisado no refleje pérdidas.",
    "Revisa resultado, ejercicio fiscal y certificación del CPA o firma de auditoría. Los totales deben coincidir con los de arriba.",
  ],
  tech: [
    "Coteja las 22 secciones funcionales con la propuesta y su evidencia de aceptación.",
    "Verifica todas las filas de la tabla oficial, sus referencias, firma y sello.",
    "Confirma que el método cubra alcance, iteraciones, trazabilidad, seguridad, integración, migración, pruebas y riesgos.",
    "Comprueba tareas semanales, dependencias, hitos, células y viabilidad de las semanas 22 y 46.",
    "Revisa versiones, licencias, arquitectura, integración y separación de datos.",
    "Coteja los ensayos de semanas 14 y 18, conciliación final en 21 y criterios para proceder o revertir.",
    "Verifica talleres por público, prácticas y evaluación de autonomía institucional.",
    "Confirma horarios, tiempos por severidad, canales, escalamiento y responsables locales.",
    "Revisa el procedimiento de restauración y sus pruebas para cumplir RTO y RPO.",
    "Comprueba los 12 perfiles, organigrama, roles compatibles, dedicaciones y soportes firmados.",
    "Verifica que exista un procedimiento propio de desarrollo seguro, con controles y responsables definidos.",
    "Comprueba el procedimiento escrito de detección, notificación, contención y cierre de incidentes.",
    "Verifica la declaración de las herramientas concretas para pruebas de código, aplicación y dependencias.",
    "Relaciona cada proyecto con los anexos del cliente y cada mérito con un respaldo verificable.",
  ],
  letters: [
    "Confirma la entrega del repositorio completo, historial de cambios, código comentado y cesión de derechos.",
    "Verifica el compromiso de colaborar con el registro de la obra a nombre de la institución.",
    "Confirma que el soporte en el país y el mantenimiento respeten los niveles de servicio.",
    "Revisa la garantía por al menos doce meses desde el acta de aceptación final.",
    "Confirma los compromisos de formación y transferencia descritos en T07.",
    "Comprueba que la declaración incluya arquitectura, recursos mensuales y memoria de cálculo.",
    "Verifica la declaración jurada de confidencialidad de información y datos personales.",
    "Revisa licencias y evidencia de que ningún componente impida el uso continuado por la institución.",
  ],
  price: [
    "Compara el total del F.033 con el desglose y verifica pesos, dos decimales, impuestos, firma y sello.",
    "Coteja la suma de componentes con el formulario y separa la tarifa anual informativa.",
    "Comprueba que el representante firme la declaración oficial de independencia de la oferta.",
    "Confirma vigencia, beneficiario, moneda, importe y condiciones de la garantía o la exención aplicable.",
    "Verifica la fecha de vigencia y sustituye la publicada inicialmente si hubo adenda.",
    "Coteja el índice de cada sobre y evita incluir el precio de esta oferta en los anexos técnicos.",
  ],
};
export function rowHelp(key, i) {
  if (key === "matrix") {
    const [code, title, evidence] = matrix[i];
    return (
      "Para «" +
      title +
      "» marca Sí solo si aceptas el requisito y puedes respaldarlo. Cita " +
      evidence +
      " con su página. Si falta comprobarlo, deja Pendiente."
    );
  }
  return (
    checks[key][i] +
    " Marca Sí si está completo y No si incumple. Si falta revisar, deja Pendiente."
  );
}
