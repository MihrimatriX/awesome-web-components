// tsc keeps extensionless relative imports in .d.ts files. Bundlers resolve those,
// but TypeScript's node16 / nodenext resolution does not, so add the ".js" the
// emitted JavaScript actually uses.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "lib";
const RELATIVE_IMPORT = /(from\s+|import\()(["'])(\.{1,2}\/[^"']+?)\2/g;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.endsWith(".d.ts")) fix(path);
  }
}

function fix(path) {
  const source = readFileSync(path, "utf8");
  const next = source.replace(RELATIVE_IMPORT, (match, lead, quote, specifier) =>
    /\.(c|m)?js$/.test(specifier) ? match : `${lead}${quote}${specifier}.js${quote}`,
  );
  if (next !== source) writeFileSync(path, next);
}

walk(root);
