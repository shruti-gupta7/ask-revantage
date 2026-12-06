// Lists the documents in public/knowledge so cited file names can be opened in the browser.
// Runs before `next dev` and `next build`. Office files open through a same-named PDF copy when one exists.
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const folder = path.join(root, "public", "knowledge");
const allowed = /\.(pdf|docx?|xlsx?|pptx?|csv|txt|md)$/i;

const files = (await readdir(folder).catch(() => [])).filter((name) => allowed.test(name) && !name.startsWith(".")).sort();
await writeFile(path.join(root, "data", "knowledge-manifest.json"), `${JSON.stringify(files, null, 2)}\n`);
console.log(`knowledge manifest: ${files.length} documents in public/knowledge`);
