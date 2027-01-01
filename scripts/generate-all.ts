// Brings everything up to date, in the order the lists need each other. A step that fails leaves what it saved last time
// and doesn't stop the others.
// Run: npm run generate:all (or with the names of the steps: npm run generate:all -- series covers)
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** What can run side by side stands together. Named after its script: generate-<name>.ts. */
export const STEPS: string[][] = [
  // New regions, games and forms: everything goes by it.
  ["series"],
  ["pokemon-data", "trainer-data"],
  ["genders", "moves", "move-clips", "abilities", "places", "region-views", "habitats", "sprites", "models", "covers", "form-texts"],
  ["go", "champions", "sleep", "trainer-facts"],
  // These look at the ones before.
  ["game-dexes", "game-facts", "trainer-figures", "nicknames"],
  ["full-art", "adventures", "plain-cards"],
  ["regular-cards"],
  // Goes by the texts of every game.
  ["tcg-sets", "characters", "portraits", "shop-decor", "walkers"],
  ["tcg-prices"], ["tcg-history"], ["tcg-drift"],
  // Goes by the rarities, for the gold cards.
  ["card-image-sets"],
  ["footage", "foils"], ["frames"], ["pop"],
];
const lib = join(process.cwd(), "lib");

function run(name: string): Promise<{ name: string; ok: boolean; last: string }> {
  return new Promise((done) => {
    let said = "";
    const child = spawn("npx", ["tsx", `scripts/generate-${name}.ts`], { stdio: ["ignore", "pipe", "pipe"] });
    const hear = (chunk: Buffer) => { said = (said + chunk).slice(-4000); };
    child.stdout.on("data", hear);
    child.stderr.on("data", hear);
    child.on("error", () => done({ name, ok: false, last: "couldn't start" }));
    child.on("close", (code) => done({ name, ok: code === 0, last: code === 0 ? said.trim().split("\n").pop() ?? "" : said.trim().split("\n").find((l) => /Error/.test(l)) ?? said.trim().slice(-300) }));
  });
}

async function main() {
  const only = process.argv.slice(2), failed: string[] = [];
  for (const step of STEPS) {
    const names = step.filter((n) => !only.length || only.includes(n));
    // A script stopped halfway may have written half a file.
    const before = new Map(readdirSync(lib).filter((f) => f.endsWith(".json")).map((f) => [f, readFileSync(join(lib, f), "utf-8")]));
    for (const { name, ok, last } of await Promise.all(names.map(run))) {
      console.log(`${ok ? "done  " : "FAILED"} ${name}: ${last.slice(0, 400)}`);
      if (!ok) failed.push(name);
    }
    for (const [file, text] of before) {
      let fine = existsSync(join(lib, file));
      if (fine) try { JSON.parse(readFileSync(join(lib, file), "utf-8")); } catch { fine = false; }
      if (!fine) { writeFileSync(join(lib, file), text); console.log(`put back ${file}`); }
    }
  }
  console.log(failed.length ? `Kept as they were: ${failed.join(", ")}` : "Everything is up to date");
}

if (process.argv[1]?.endsWith("generate-all.ts")) main().catch((e) => { console.error(e); process.exit(1); });
