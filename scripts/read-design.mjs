import { readFileSync } from "node:fs";

for (const file of ["DESIGN.md", "src/styles/breakpoints.mjs", "src/styles/tokens.css"]) {
  console.log(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
}
