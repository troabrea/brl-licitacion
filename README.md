# Baroli Ofertas

Proyecto de Orca `brl-licitiacion`. [Abrir el sitio](dist/Baroli-Superate-0006.html) · [Conversación de origen](CONVERSACION.md) · [Visión general en el Vault](file:///Users/temis/Vault/Proyectos/Baroli%20Ofertas/Baroli%20Ofertas.md)

## Plataforma compartida

El servidor abre **Licitaciones**. Las cuentas del equipo tienen acceso a todos los proyectos, archivos, versiones y consumos. El HTML abierto desde disco mantiene únicamente la experiencia local de Supérate.

1. Completa **Mi empresa** y sube documentación reutilizable a **Biblioteca**. Las licitaciones nuevas copian el perfil al crearse. Cambiar el perfil no actualiza automáticamente las fichas anteriores.
2. En **Nueva licitación**, indica la referencia, el título y la institución. Adjunta las bases del proceso y vincula los archivos de la empresa que quieras consultar.
3. Crea requisitos manualmente o usa **Extraer requisitos**. Revisa los criterios, montos y fechas. La extracción completa campos vacíos y añade requisitos seleccionados. Guarda la ficha con **Guardar cambios** antes de usar el asistente. Si dos personas modifican la misma revisión, la segunda debe conservar su borrador y partir de la ficha actualizada.
4. En **Requisitos**, registra las respuestas y soportes. Se suman los puntos estimados de requisitos verificados con evidencia declarada. La suma es orientativa. Revisa las reglas especiales de cada pliego.
5. En **Preparar oferta**, revisa la propuesta técnica y genera los borradores. El sobre A agrupa los requisitos ajenos al área Económica y la matriz. El B incluye el importe, el desglose y las respuestas económicas. Las descargas no adjuntan originales de la biblioteca. Comprueba la clasificación de cada requisito, las firmas y el texto libre.
6. En **Evaluación IA** compara el análisis de los documentos seleccionados con los puntos internos. **Versiones** conserva las auditorías y permite crear copias manuales o recuperar una ficha como borrador. Los cambios en requisitos, estado o propuesta también guardan versiones. Al cambiar a Presentada se conserva una copia con el perfil, las respuestas y las referencias a archivos.
7. Actualiza el estado y el monto en la ficha para mantener las estadísticas del panel. Archivar un proyecto o retirar un documento de la lista conserva sus datos históricos.

### Actualizar la instalación de Dokploy

Antes de desplegar, verifica el último respaldo restaurable de PostgreSQL y conserva el servicio, el proyecto de Compose, el volumen `baroli-postgres`, la contraseña de la base y `BETTER_AUTH_SECRET`. El arranque añade las tablas de licitaciones, empresa, archivos, versiones y consumo bajo el bloqueo de inicio existente. Supérate sigue leyendo y guardando sus respuestas en la tabla `expedientes` anterior. El pliego y los TDR entran en la cola de lectura la primera vez. Los originales se almacenan en PostgreSQL, por lo que los respaldos aumentan de tamaño.

Tras el despliegue, comprueba `/healthz`, inicia sesión y abre **Licitaciones → Cuidados domiciliarios → Abrir panel de Supérate**. Verifica las respuestas y el puntaje antes de trabajar. Para volver al código anterior, redespliega la imagen anterior conservando la base y el volumen. Las tablas nuevas quedarán disponibles para la próxima actualización.

### IA opcional

Configura estas variables privadas en Environment de Dokploy y vuelve a desplegar.

```dotenv
OPENROUTER_API_KEY=<clave privada>
OPENROUTER_MODEL=<proveedor/modelo>
```

Usa un modelo con salida JSON y contexto suficiente para las bases. El servidor llama a [Chat Completions de OpenRouter](https://openrouter.ai/docs/api/reference/overview) solo al solicitar una acción. No requiere un modelo de intención. Sin ambas variables, la aplicación permite trabajar manualmente.

- Antes de cada consulta revisa los archivos seleccionados. La extracción envía texto de los archivos. Las demás acciones también pueden incluir datos del perfil, personal, experiencia, requisitos y respuestas del proyecto. Omite información sensible. La auditoría recibe los máximos y el servidor agrega las puntuaciones internas al recibir el resultado. Los campos de importe y desglose se excluyen, pero los archivos seleccionados y textos libres pueden contener precios.
- La búsqueda de fragmentos usa términos ponderados por frecuencia documental. Si no caben las fuentes completas para extracción o auditoría, divide la selección. Las referencias se validan contra los fragmentos enviados. Confirma su interpretación, especialmente la de tablas escaneadas. Los DOCX y TXT se tratan como texto continuo.
- **Uso de IA** muestra las consultas y los importes informados por OpenRouter por usuario, modelo y proyecto. Cada acción puede tener costo, incluso cuando se descarta la sugerencia.
- El servicio admite PDF de hasta 200 páginas, DOCX y TXT de hasta 20 MB por archivo. La imagen incluye Python 3, Poppler y Tesseract con español. Para ejecutar el servidor local instala esas herramientas y comprueba que `tesseract --list-langs` incluya `spa`.

## Supérate 0006

El equipo de Baroli Technologies puede evaluar la participación, localizar soportes pendientes y preparar borradores para SUPERATE-CCC-LPN-2026-0006. Las referencias vigentes son TSS (Newton), iCourier y FarmaVisión.

### Preparar oferta

En el panel de oferta, pulsa **Preparar oferta** o abre **Expediente → Documentos**. Revisa los pendientes por sección. **Generar propuesta** descarga un Word editable con T01 y T03 a T10.

- **Sobre A** incluye la propuesta consolidada, la matriz T02, la experiencia de la firma y ocho cartas. La matriz se mantiene aparte para cotejarla con el formato oficial.
- **Sobre B** incluye únicamente el desglose auxiliar F02. Completa el SNCC.F.033 por separado.

Las descargas por sobre siempre incluyen los mismos tipos de documento, independientemente del filtro del Centro de documentos. Son borradores. Revisa las sugerencias automáticas, adendas, formularios, firmas y soportes externos antes de presentar. El ZIP de trabajo con el filtro «Todos» mezcla documentación interna y ambos sobres.

## Expediente local

- `expediente/bases/` contiene los documentos disponibles de la convocatoria y dos formularios Word.
- `expediente/baroli/` conserva la constancia del RPE.
- `expediente/borradores/` reúne la carta de consultas y el ZIP anterior. Para incorporar cambios, generar los documentos de nuevo desde la aplicación.
- `expediente/historial/` conserva la captura del portal y la primera evaluación como antecedentes. Usar la versión de `dist/` para trabajar.

## Expediente compartido en Dokploy

1. Crea un servicio de tipo **Docker Compose** desde el repositorio del proyecto y selecciona `compose.yaml`.
2. Configura las variables de **Environment** indicadas abajo antes de desplegar. Si ya usas el volumen de PostgreSQL, conserva su contraseña actual.
3. Agrega el dominio de `BETTER_AUTH_URL` con HTTPS para el servicio `baroli` en el puerto interno `3000` y despliega. El servidor crea las tablas de Better Auth al iniciar. El volumen `baroli-postgres` conserva cuentas, sesiones, segundos factores y expediente entre despliegues.
4. En **Backups**, programa el respaldo de la base `baroli`, de tipo PostgreSQL, del servicio `postgres`.

El panel original de Supérate guarda automáticamente. Los cambios en campos distintos se combinan al sincronizar. La aplicación solicita una decisión cuando el equipo modifica el mismo campo o una persona elimina un registro que otra editó. El botón de estado muestra si todavía hay cambios pendientes.

[Docker Compose en Dokploy](https://docs.dokploy.com/docs/core/docker-compose) · [Dominios HTTPS en Dokploy](https://docs.dokploy.com/docs/core/docker-compose/domains) · [Respaldos de bases de datos](https://docs.dokploy.com/docs/core/databases/backups#backing-up-databases-in-docker-compose)

### Variables y cuentas de acceso

Sustituye los valores de ejemplo en **Environment**. Usa la URL pública exacta del sitio, sin rutas adicionales.

```dotenv
POSTGRES_PASSWORD=<contraseña de PostgreSQL>
BETTER_AUTH_URL=https://licitaciones.ejemplo.com
BETTER_AUTH_SECRET=<secreto aleatorio del servidor>
BAROLI_USERS='{"temis":"<contraseña inicial>","ana":"<otra contraseña>"}'
```

Genera `BETTER_AUTH_SECRET` una vez con `openssl rand -hex 32` y guárdalo junto a los respaldos en un lugar protegido. Better Auth lo usa para firmar cookies y cifrar los secretos del autenticador y los códigos de recuperación. Cambiarlo puede impedir el acceso de las cuentas ya configuradas.

`BAROLI_USERS` crea únicamente cuentas nuevas. El usuario distingue mayúsculas y admite letras ASCII, números, punto, guion, guion bajo y @. Las contraseñas admiten de 8 a 128 caracteres. Cada cuenta accede a la cartera compartida. Después del primer arranque puedes retirar la variable y volver a definirla para añadir cuentas. Modificar una entrada o quitarla del JSON conserva la contraseña y el acceso de la cuenta existente.

### Inicio y cierre de sesión

En el primer ingreso, introduce usuario y contraseña, escanea el QR con tu autenticador y confirma el código de seis dígitos. Guarda los códigos de recuperación antes de abrir el expediente. Cada uno sirve una sola vez en lugar del código del teléfono, después de validar la contraseña.

La sesión dura 12 horas. **Cerrar sesión** la revoca en el servidor y devuelve al inicio de sesión. Cada nuevo ingreso requiere el segundo factor. La verificación protege el sitio compartido y su API. El archivo HTML abierto desde disco sigue trabajando con datos locales.

## Migrar las respuestas del HTML local

1. Abre la copia original del HTML en el navegador y perfil donde se registraron las respuestas.
2. En **Datos y respaldo**, selecciona **Exportar JSON**.
3. Entra al sitio compartido, abre el panel de Supérate y ve a **Datos y respaldo** y elige **Restaurar respaldo**. La importación reemplaza el expediente del equipo. Si ya se registraron respuestas en el servidor, exporta primero una copia del expediente compartido.

El HTML que se abre desde disco conserva el guardado local en el navegador. Los respaldos JSON contienen respuestas sin cifrar. Las referencias de anexos son texto y los archivos originales se conservan por separado.

## Desarrollo
El proyecto requiere Node 22.13 o posterior y pnpm 11 o superior. Corepack usa la versión exacta y la suma SHA-512 declaradas en `package.json`.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm test
corepack pnpm run build
```

La instalación verifica el lockfile y exige que pasen al menos 24 horas desde la publicación de cada paquete. Los scripts de instalación de dependencias requieren aprobación explícita. esbuild usa el binario de su plataforma instalado como dependencia opcional. [Seguridad de la cadena de suministro en pnpm](https://pnpm.io/supply-chain-security)

El empaquetador incrusta fuentes y dos modelos oficiales disponibles en `templates.js` y genera `dist/Baroli-Superate-0006.html`.

Para probar el sitio compartido con PostgreSQL local, define `DATABASE_URL`, `BETTER_AUTH_URL=http://127.0.0.1:3000`, `BETTER_AUTH_SECRET` y las cuentas iniciales en `BAROLI_USERS`. Ejecuta `corepack pnpm start` y abre `http://127.0.0.1:3000`.

- data.js contiene los criterios y fechas del pliego y TDR.
- engine.js evalúa controles y la matriz provisional de 90. Exige evidencia declarada. No comprueba autenticidad de archivos. Las clasificaciones pública y social se tratan como excluyentes por precaución. La suma posible actual es 89 por la rúbrica de UX.
- suggestions.js y docs.js aportan borradores y exportación a Word. Verificar con los anexos oficiales, circular y adendas antes de firmar.
- app.jsx, style.css y build.cjs implementan la interfaz y el empaquetado.

- analysis.jsx reúne hallazgos y recomendaciones. Help.jsx y guidance.js contienen las ayudas.

Para ajustar fechas, revisar también engine.js (ventana de proyectos), plazos en docs.js y textos de la interfaz. Actualizar los ejemplos y pruebas al recibir adendas.
