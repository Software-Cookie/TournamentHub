// Copies every variable in .env.prod to the linked Vercel project's Production environment.
// Usage: node scripts/push-env.mjs   (needs `vercel login` + `vercel link` first)
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const file = process.argv[2] ?? ".env.prod";
const vars = readFileSync(file, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#") && l.includes("="))
  .map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, "$1")];
  });

const forbidden = ["DEMO_MODE", "PAYMENTS_DEV_SIMULATOR", "ADMIN_INITIAL_PASSWORD"];
const vercel = (args, input) => spawnSync("vercel", args, { input, encoding: "utf8", shell: process.platform === "win32" });

let failed = 0;
for (const [name, value] of vars) {
  if (forbidden.includes(name)) { console.log(`skip  ${name} (never set this in production)`); continue; }
  if (!value) { console.log(`skip  ${name} (empty)`); continue; }
  vercel(["env", "rm", name, "production", "--yes"]);
  const r = vercel(["env", "add", name, "production"], value);
  if (r.status === 0) console.log(`set   ${name}`);
  else { failed++; console.log(`FAIL  ${name}: ${(r.stderr || r.stdout).trim().split("\n").pop()}`); }
}
console.log(failed ? `\n${failed} variable(s) failed.` : "\nAll variables are set on Vercel (Production).");
process.exit(failed ? 1 : 0);
