#!/usr/bin/env node
/*
 * abaplint over the ABAP conformance apps (conformance/apps/abaplint.jsonc),
 * against the framework of the installed @abap2ui5/node-runtime.
 *
 *   node scripts/lint-abap.mjs        (npm run lint:abap)
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APPS = path.join(ROOT, "conformance", "apps");
const require = createRequire(path.join(ROOT, "package.json"));
const abaplint = path.join(path.dirname(require.resolve("@abaplint/cli/package.json")), "abaplint");

const r = spawnSync(process.execPath, [abaplint, "abaplint.jsonc"], { cwd: APPS, stdio: "inherit" });
process.exitCode = r.status ?? 1;
