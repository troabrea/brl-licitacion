# Baroli Ofertas · Supérate 0006

Proyecto de Orca `brl-licitiacion`. [Abrir el sitio](dist/Baroli-Superate-0006.html) · [Conversación de origen](CONVERSACION.md) · [Visión general en el Vault](file:///Users/temis/Vault/Proyectos/Baroli%20Ofertas/Baroli%20Ofertas.md)

El equipo de Baroli Technologies puede evaluar la participación, localizar soportes pendientes y preparar borradores para SUPERATE-CCC-LPN-2026-0006. Las referencias vigentes son TSS (Newton), iCourier y FarmaVisión.

## Expediente local

- `expediente/bases/` contiene los documentos disponibles de la convocatoria y dos formularios Word.
- `expediente/baroli/` conserva la constancia del RPE.
- `expediente/borradores/` reúne la carta de consultas y el ZIP anterior. Para incorporar cambios, generar los documentos de nuevo desde la aplicación.
- `expediente/historial/` conserva la captura del portal y la primera evaluación como antecedentes. Usar la versión de `dist/` para trabajar.

## Expediente compartido en Dokploy

1. Crea un servicio de tipo **Docker Compose** desde el repositorio del proyecto y selecciona `compose.yaml`.
2. Configura `POSTGRES_PASSWORD` y `BAROLI_USERS` en **Environment**. Usa `openssl rand -hex 24` para generar una clave por usuario y otra para PostgreSQL. `BAROLI_USERS` se define en una sola línea como `BAROLI_USERS='{"usuario":"CLAVE_GENERADA_PARA_ESE_USUARIO"}'`. Cada cuenta tiene acceso al mismo expediente.
3. Agrega un dominio HTTPS para el servicio `baroli` en el puerto interno `3000` y despliega. El navegador solicitará usuario y clave. PostgreSQL queda en la red privada de Compose. El volumen `baroli-postgres` conserva el expediente entre despliegues.
4. En **Backups**, programa el respaldo de la base `baroli`, de tipo PostgreSQL, del servicio `postgres`.

El guardado es automático. Los cambios en campos distintos se combinan al sincronizar. La aplicación solicita una decisión cuando el equipo modifica el mismo campo o una persona elimina un registro que otra editó. El botón de estado muestra si todavía hay cambios pendientes.

[Docker Compose en Dokploy](https://docs.dokploy.com/docs/core/docker-compose) · [Dominios HTTPS en Dokploy](https://docs.dokploy.com/docs/core/docker-compose/domains) · [Respaldos de bases de datos](https://docs.dokploy.com/docs/core/databases/backups#backing-up-databases-in-docker-compose)

## Migrar las respuestas del HTML local

1. Abre la copia original del HTML en el navegador y perfil donde se registraron las respuestas.
2. En **Datos y respaldo**, selecciona **Exportar JSON**.
3. Entra al sitio compartido, abre **Datos y respaldo** y elige **Restaurar respaldo**. La importación reemplaza el expediente del equipo. Si ya se registraron respuestas en el servidor, exporta primero una copia del expediente compartido.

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

Para probar el sitio compartido con PostgreSQL local, define `DATABASE_URL` y `BAROLI_USERS`, ejecuta `corepack pnpm start` y abre `http://127.0.0.1:3000`. El servidor inicializa la tabla y crea el expediente de esta convocatoria en el primer arranque.

- data.js contiene los criterios y fechas del pliego y TDR.
- engine.js evalúa controles y la matriz provisional de 90. Exige evidencia declarada. No comprueba autenticidad de archivos. Las clasificaciones pública y social se tratan como excluyentes por precaución. La suma posible actual es 89 por la rúbrica de UX.
- suggestions.js y docs.js aportan borradores y exportación a Word. Verificar con los anexos oficiales, circular y adendas antes de firmar.
- app.jsx, style.css y build.cjs implementan la interfaz y el empaquetado.

- analysis.jsx reúne hallazgos y recomendaciones. Help.jsx y guidance.js contienen las ayudas.

Para ajustar fechas, revisar también engine.js (ventana de proyectos), plazos en docs.js y textos de la interfaz. Actualizar los ejemplos y pruebas al recibir adendas.
