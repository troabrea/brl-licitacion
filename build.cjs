const fs = require("fs"),
  es = require("esbuild"),
  dir = __dirname + "/expediente/bases/",
  out = __dirname + "/dist/";
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync("templates.js"))
  fs.writeFileSync(
    "templates.js",
    "export const templates=" +
      JSON.stringify(
        fs
          .readdirSync(dir)
          .filter((n) =>
            /^SNCC_F0(34_Presentacion_de_Oferta|42_Informacion_Oferente)\.docx$/.test(
              n,
            ),
          )
          .map((n) => [n, fs.readFileSync(dir + n, "base64")]),
      ),
  );
let code = es.buildSync({
  entryPoints: ["app.jsx"],
  bundle: true,
  write: false,
  minify: true,
  jsxFactory: "h",
  jsxFragment: "Fragment",
  target: "es2020",
}).outputFiles[0].text;
let font = ["dm-sans", "manrope"]
  .map(
    (n, i) =>
      "@font-face{font-family:f" +
      i +
      ";font-weight:100 900;src:url(data:font/woff2;base64," +
      fs.readFileSync(
        "node_modules/@fontsource-variable/" +
          n +
          "/files/" +
          n +
          "-latin-wght-normal.woff2",
        "base64",
      ) +
      ') format("woff2")}',
  )
  .join("");
fs.writeFileSync(
  out + "Baroli-Superate-0006.html",
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Baroli Ofertas · Supérate 0006</title><style>' +
    font +
    fs.readFileSync("style.css", "utf8") +
    '</style><div id="app"></div><script>' +
    code.replace(/<\/script/gi, "<\\/script") +
    "</script></html>",
);
