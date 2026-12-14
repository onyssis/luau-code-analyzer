import { cpSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve, join } from "node:path";

const dest = resolve(process.argv[2] || "dist", "luau-refactor");
mkdirSync(resolve(dest, ".."), { recursive: true });
mkdirSync(dest, { recursive: false });
cpSync("skills/luau-refactor", dest, { recursive: true });
mkdirSync(join(dest, "assets"));
for (const file of ["worker.js", "luau.js", "LUAU-LICENSE.txt", "LICENSE"]) {
  copyFileSync(file, join(dest, "assets", file));
}
console.log(dest);

