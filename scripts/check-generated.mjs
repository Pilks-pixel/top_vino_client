// Fails when the committed generated API code differs from what
// `backend.openapi.json` generates, so the snapshot and SDK cannot drift apart.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const outputDir = "src/api/generated";

const readTree = () =>
  new Map(
    readdirSync(outputDir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [path, readFileSync(path, "utf8")];
      }),
  );

const before = readTree();
execFileSync("npm", ["run", "generate"], { stdio: "inherit" });
const after = readTree();

const stale = [...new Set([...before.keys(), ...after.keys()])]
  .filter((path) => before.get(path) !== after.get(path))
  .sort();

if (stale.length > 0) {
  console.error(
    `\nGenerated API code is stale. Run "npm run generate" and commit:\n${stale.map((path) => `  ${path}`).join("\n")}`,
  );
  process.exit(1);
}
console.log("Generated API code is up to date.");
