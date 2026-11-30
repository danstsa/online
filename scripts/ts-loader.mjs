import { existsSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

export async function resolve(specifier, context, nextResolve) {
  if (isBuiltin(specifier) || specifier.startsWith("node:")) return nextResolve(specifier, context);
  if (specifier.endsWith(".json") && context.parentURL) {
    return { url: new URL(specifier, context.parentURL).href, shortCircuit: true };
  }
  if ((specifier.startsWith(".") || specifier.startsWith("/")) && !/\.(mjs|cjs|js|json|ts|tsx)$/.test(specifier) && context.parentURL) {
    const base = dirname(fileURLToPath(context.parentURL));
    const tsFile = join(base, `${specifier}.ts`);
    const tsxFile = join(base, `${specifier}.tsx`);
    if (existsSync(tsFile)) return { url: pathToFileURL(tsFile).href, shortCircuit: true };
    if (existsSync(tsxFile)) return { url: pathToFileURL(tsxFile).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) {
    return { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true };
  }
  if (url.endsWith(".ts") || url.endsWith(".tsx")) {
    const source = readFileSync(new URL(url), "utf8");
    const output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: url,
    });
    return { format: "module", source: output.outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
