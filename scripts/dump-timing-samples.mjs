#!/usr/bin/env node
/**
 * No-LLM timing diagnostics: runs scripts/dump-timing-samples.ts via tsx (path aliases).
 *
 * Usage (from repo root):
 *   npm run dump-timing-samples
 *   npm run dump-timing-samples -- --sample slow
 *
 * Samples use fixed lat/lon + birthTimezone so GEOAPIFY_API_KEY and GOOGLE_TIMEZONE_API_KEY
 * are not required. You still need python3 + Skyfield (scripts/skyfield-context.py).
 * Optional: SKYFIELD_RANK_LIMIT (default 25 in this wrapper).
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tsEntry = path.join(root, "scripts", "dump-timing-samples.ts");
const passThroughArgs = process.argv.slice(2);

const env = {
  ...process.env,
  ASTROLOGY_PROVIDER: process.env.ASTROLOGY_PROVIDER ?? "skyfield",
  SKYFIELD_RANK_LIMIT: process.env.SKYFIELD_RANK_LIMIT ?? "25",
};

const r = spawnSync("npx", ["tsx", tsEntry, ...passThroughArgs], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env,
});

process.exit(r.status ?? 1);
