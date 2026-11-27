/**
 * Bundle budget guard.
 *
 * Sums the JS files preloaded by the SPA entry (`build/index.html`) and fails
 * when the total exceeds the budget. Run `pnpm build` first.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const buildDir = join(process.cwd(), "build");
const htmlPath = join(buildDir, "index.html");
const budgetKb = Number(process.env.BUNDLE_BUDGET_KB ?? 400);

if (!existsSync(htmlPath)) {
  console.error("build/index.html not found. Run `pnpm build` first.");
  process.exit(1);
}

const html = readFileSync(htmlPath, "utf8");
const hrefs = [
  ...new Set(
    [...html.matchAll(/href="(\/_app\/[^"]+\.js)"/g)].map((match) => match[1]),
  ),
];

let totalBytes = 0;
const missing = [];

for (const href of hrefs) {
  const file = join(buildDir, href.replace(/^\//, "").replaceAll("/", sep));
  if (!existsSync(file)) {
    missing.push(href);
    continue;
  }
  totalBytes += statSync(file).size;
}

const totalKb = totalBytes / 1024;
console.log(
  `Preloaded JS: ${hrefs.length} files, ${totalKb.toFixed(1)} KB ` +
    `(budget ${budgetKb} KB)`,
);

if (missing.length > 0) {
  console.error(`Missing preloaded files: ${missing.join(", ")}`);
  process.exit(1);
}

if (totalKb > budgetKb) {
  console.error(
    `Bundle budget exceeded by ${(totalKb - budgetKb).toFixed(1)} KB. ` +
      "Check for new eager imports in the root layout or navigation registry.",
  );
  process.exit(1);
}
