#!/usr/bin/env node
/**
 * Build a Tauri updater `latest.json` manifest for the public Pages channel.
 *
 * Usage:
 *   node scripts/release-manifest.mjs \
 *     --version 0.2.0-beta.1 --channel beta \
 *     --exe path/to/installer.exe --sig path/to/installer.exe.sig \
 *     --out dist/beta \
 *     --base-url https://reven-erlangga.github.io/civly/beta
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const version = arg("--version");
const channel = arg("--channel", "beta");
const exe = arg("--exe");
const sig = arg("--sig");
const outDir = arg("--out", join("dist-updater", channel));
const baseUrl = arg("--base-url", `https://reven-erlangga.github.io/civly/${channel}`);

if (!version || !exe || !sig) {
  console.error("Missing required --version, --exe, or --sig argument.");
  process.exit(1);
}
for (const path of [exe, sig]) {
  if (!existsSync(path)) {
    console.error(`Missing file: ${path}`);
    process.exit(1);
  }
}

const fileName = basename(exe);
const signature = readFileSync(sig, "utf8").trim();
const manifest = {
  version,
  notes: `Civly ${version}`,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature,
      url: `${baseUrl.replace(/\/$/, "")}/${fileName}`,
    },
  },
};

mkdirSync(outDir, { recursive: true });
copyFileSync(exe, join(outDir, fileName));
copyFileSync(sig, join(outDir, `${fileName}.sig`));
writeFileSync(join(outDir, "latest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote ${join(outDir, "latest.json")} for ${version} (${channel}).`);
