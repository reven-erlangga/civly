#!/usr/bin/env node
/**
 * Generate English release notes for a tag from conventional commits since
 * the previous version tag.
 *
 * Usage:
 *   node scripts/release-notes.mjs --tag v0.2.0-beta.5 --out release-notes.md
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

const tag = arg("--tag");
const out = arg("--out", "release-notes.md");
if (!tag) {
  console.error("Missing required --tag argument.");
  process.exit(1);
}

const version = tag.replace(/^v/, "");
const channel = /-/.test(version) ? "Beta" : "Stable";

let previous = arg("--from", "");
if (!previous) {
  try {
    const tags = git(["tag", "--list", "v*.*.*", "--sort=-v:refname"])
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const index = tags.indexOf(tag);
    previous = index >= 0 ? tags[index + 1] ?? "" : git(["describe", "--tags", "--abbrev=0", `${tag}^`]);
  } catch {
    previous = "";
  }
}

const range = previous ? `${previous}..${tag}` : tag;
let raw = "";
try {
  raw = git(["log", "--no-merges", "--reverse", "--format=%s%x1f%b%x1e", range]);
} catch {
  raw = "";
}

const groups = [
  ["feat", "New Features"],
  ["perf", "Performance Improvements"],
  ["fix", "Bug Fixes"],
  ["docs", "Documentation"],
  ["test", "Tests"],
  ["refactor", "Refactoring"],
  ["chore", "Release & Internal"],
  ["release", "Release & Internal"],
  ["build", "Release & Internal"],
  ["ci", "Release & Internal"],
  ["style", "Release & Internal"],
  ["other", "Other Changes"],
];

const grouped = new Map(groups.map(([key]) => [key, []]));

for (const record of raw.split("\x1e").map((part) => part.trim()).filter(Boolean)) {
  const [subject] = record.split("\x1f");
  const match = /^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/.exec(subject.trim());
  const type = match ? match[1].toLowerCase() : "other";
  const text = match ? match[2].trim() : subject.trim();
  const key = grouped.has(type) ? type : "other";
  // Repeated version-bump releases are still listed, but keep notes readable:
  // the subject already explains the change in English conventional-commit form.
  grouped.get(key).push(text);
}

const lines = [
  `\u0023\u0023 Civly ${tag}`,
  "",
  `**Channel:** ${channel}  `,
  `**Version:** ${version}`,
  "",
  "### What's changed",
  "",
];

let hasEntries = false;
for (const [key, title] of groups) {
  const items = grouped.get(key) ?? [];
  if (items.length === 0) continue;
  hasEntries = true;
  lines.push(`#### ${title}`, "");
  for (const item of items) {
    const sentence = item.endsWith(".") ? item : `${item}.`;
    lines.push(`- ${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}`);
  }
  lines.push("");
}

if (!hasEntries) {
  lines.push("- Maintenance and internal improvements.", "");
}

if (previous) {
  lines.push(
    "### Full changes",
    "",
    `Compare \`${previous}...${tag}:\` https://github.com/reven-erlangga/civly/compare/${previous}...${tag}`,
    "",
  );
}

writeFileSync(out, `${lines.join("\n")}\n`);
console.log(`Wrote ${out} for ${tag} (previous: ${previous || "none"}).`);
