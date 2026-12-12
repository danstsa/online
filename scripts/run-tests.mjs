import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const loaderCode = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = ${JSON.stringify(root)};

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const candidate = path.join(root, specifier.slice(2));
    for (const ext of ["", ".ts", ".tsx", ".js", ".mjs", ".json"]) {
      const target = candidate + ext;
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        return nextResolve(pathToFileURL(target).href, context);
      }
    }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const baseDir = path.dirname(fileURLToPath(context.parentURL));
    const candidate = path.resolve(baseDir, specifier);
    for (const ext of ["", ".ts", ".tsx", ".js", ".mjs", ".json"]) {
      const target = candidate + ext;
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        return nextResolve(pathToFileURL(target).href, context);
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && url.endsWith(".json")) {
    const source = fs.readFileSync(fileURLToPath(url), "utf8");
    return {
      format: "json",
      shortCircuit: true,
      source,
    };
  }
  return nextLoad(url, context);
}
`;

const testFiles = fs
  .readdirSync(path.join(root, "lib"))
  .filter((name) => name.endsWith(".test.ts"))
  .sort()
  .map((name) => path.join("lib", name));

if (!testFiles.length) {
  console.error("No lib/*.test.ts files found.");
  process.exit(1);
}

const preloadUrl = `data:text/javascript;base64,${Buffer.from(
  `import { register } from "node:module"; register(${JSON.stringify(
    `data:text/javascript;base64,${Buffer.from(loaderCode).toString("base64")}`
  )});`
).toString("base64")}`;

const result = spawnSync(
  process.execPath,
  ["--import", preloadUrl, "--test", ...testFiles],
  { stdio: "inherit", cwd: root }
);

process.exit(result.status ?? 1);
