import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ignored = new Set([
  ".git",
  "node_modules",
  "dist",
  ".vercel",
  "test-results",
  "playwright-report",
]);
const violations = [];
function inspect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) inspect(file);
    } else if (
      /\.(?:[cm]?tsx?|tsbuildinfo)$|^tsconfig(?:\..*)?\.json$/i.test(entry.name)
    ) {
      violations.push(file);
    } else if (entry.name === "package.json") {
      const pkg = JSON.parse(readFileSync(file, "utf8"));
      for (const section of [
        "dependencies",
        "devDependencies",
        "optionalDependencies",
        "peerDependencies",
      ]) {
        for (const name of Object.keys(pkg[section] ?? {})) {
          if (
            /^(typescript(?:$|-)|@typescript-eslint\/|@types\/|ts-node$|tsx$)/.test(
              name,
            )
          )
            violations.push(file + " " + name);
        }
      }
    }
  }
}
inspect(".");
if (violations.length) {
  console.error(
    "Use Java or JavaScript/JSX. Remove the following TypeScript files or dependencies.",
    violations,
  );
  process.exitCode = 1;
}
