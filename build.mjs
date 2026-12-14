import fs from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";
const read = (p) => fs.readFileSync(p, "utf8");
const engine = read("luau.js");
if (
  createHash("sha256").update(engine).digest("hex") !==
  "7077e26e299dd520add10d5015d67735697bfef94e7e6c314f0be0669b1a5f48"
)
  throw Error("Wrong Luau engine");
const result = await build({
  entryPoints: ["app.js"],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
});
let css = read("style.css");
for (const [family, name, weights] of [
  ["Plex", "ibm-plex-sans", [400, 600]],
  ["Mono", "jetbrains-mono", [400]],
])
  for (const w of weights)
    css +=
      "@font-face{font-family:" +
      family +
      ";font-weight:" +
      w +
      ";src:url(data:font/woff2;base64," +
      fs.readFileSync(
        "node_modules/@fontsource/" +
          name +
          "/files/" +
          name +
          "-latin-" +
          w +
          "-normal.woff2",
        "base64",
      ) +
      ")}";
let notices = read("LUAU-LICENSE.txt");
for (const pkg of new Set([
  "@fontsource/ibm-plex-sans",
  "@fontsource/jetbrains-mono",
  ...Object.keys(result.metafile.inputs)
    .map((p) => p.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1])
    .filter(Boolean),
])) {
  const dir = "node_modules/" + pkg + "/";
  const lic = fs.readdirSync(dir).find((n) => /^licen[sc]e/i.test(n));
  if (lic) notices += "\n" + pkg + "\n" + read(dir + lic);
  else console.warn("No license file:", pkg);
}
const fields = {
  ICON:
    "data:image/svg+xml;base64," +
    fs.readFileSync("orbit.svg").toString("base64"),
  CSS: css,
  WORKER: engine + "\n;" + read("worker.js"),
  APP: result.outputFiles[0].text,
};
fs.writeFileSync(
  "Luau Code Analyzer.html",
  read("index.html").replace(/ICON|CSS|WORKER|APP/g, (k) => fields[k]) +
    "<!--" +
    notices.replaceAll("--", "—") +
    "-->",
);
