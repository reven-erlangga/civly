#!/usr/bin/env node
/**
 * Keep the application version in sync across package.json,
 * package-lock.json (when present), tauri.conf.json and Cargo.toml.
 *
 * Usage:
 *   node scripts/set-version.mjs 0.2.0-beta.1
 *   node scripts/set-version.mjs --check 0.2.0-beta.1
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, data) {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

const packagePath = join(root, "package.json");
const tauriPath = join(root, "src-tauri", "tauri.conf.json");
const cargoPath = join(root, "src-tauri", "Cargo.toml");
const packageLockPath = join(root, "package-lock.json");

function currentVersions() {
  const pkg = readJson(packagePath);
  const tauri = readJson(tauriPath);
  const cargo = readFileSync(cargoPath, "utf8");
  const cargoVersion = cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  return { pkg: pkg.version, tauri: tauri.version, cargo: cargoVersion };
}

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const version = args.find((arg) => arg !== "--check");

if (!version || !SEMVER.test(version)) {
  console.error(`Invalid SemVer version: ${version ?? "(missing)"}`);
  console.error("Usage: node scripts/set-version.mjs [--check] <semver>");
  process.exit(1);
}

if (checkOnly) {
  const current = currentVersions();
  const mismatches = Object.entries(current).filter(([, value]) => value !== version);
  if (mismatches.length > 0) {
    console.error(`Version mismatch for ${version}:`, current);
    process.exit(1);
  }
  console.log(`Version ${version} is in sync across package.json, tauri.conf.json, and Cargo.toml.`);
} else {
  const pkg = readJson(packagePath);
  pkg.version = version;
  writeJson(packagePath, pkg);

  if (existsSync(packageLockPath)) {
    const lock = readJson(packageLockPath);
    lock.version = version;
    if (lock.packages?.[""]) lock.packages[""].version = version;
    writeJson(packageLockPath, lock);
  }

  const tauri = readJson(tauriPath);
  tauri.version = version;
  writeJson(tauriPath, tauri);

  const cargo = readFileSync(cargoPath, "utf8");
  const updatedCargo = cargo.replace(/^version\s*=\s*"[^"]+"/m, `version = "${version}"`);
  if (updatedCargo === cargo) {
    console.error("Could not find the package version in Cargo.toml");
    process.exit(1);
  }
  writeFileSync(cargoPath, updatedCargo);
  console.log(`Version set to ${version}.`);
}
