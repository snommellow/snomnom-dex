// The faces in the style of Mystery Dungeon, and who drew them: lib/portraits.json.
// Run: npm run generate:portraits
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { matchPortraits, type Entry } from "../lib/portraits";

const ROOT = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/", lib = join(process.cwd(), "lib");
async function get(file: string) {
  const res = await fetch(ROOT + file, { headers: { "User-Agent": "fan-site-data/1.0" } });
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return res.text();
}
async function make() {
  const [tracker, people] = await Promise.all([get("tracker.json"), get("credit_names.txt")]);
  const names = new Map(people.split("\n").slice(1).map((l) => l.split("\t")).flatMap(([name, id]) => (name && id ? [[id.trim(), name.trim()] as const] : [])));
  const { missing, ...found } = matchPortraits(JSON.parse(readFileSync(join(lib, "pokemon-data.json"), "utf-8")), JSON.parse(tracker) as Record<string, Entry>, names);
  if (Object.keys(found.faces).length < 1200) throw new Error("Hardly any portraits. Was the list changed?");
  writeFileSync(join(lib, "portraits.json"), `${JSON.stringify(found)}\n`);
  console.log(`${Object.keys(found.faces).length} portraits, none yet of ${missing.join(", ")}`);
}
make().catch((e) => { console.error(e); process.exit(1); });
