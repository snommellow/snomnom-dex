// Cut-out game sprites for the trainers who can step on the scale: which file is whose, who drew it,
// and where in the picture the trainer stands (the browser isn't allowed to look inside these).
// Run with: npm run generate:trainer-figures
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { TrainerEntry } from "../lib/trainerapi";
import type { TrainerFigure } from "../lib/trainerFigures";

const BASE = "https://play.pokemonshowdown.com/sprites/trainers/";
const lib = (file: string) => join(import.meta.dirname, "../lib", file);
// Newest first, for names that only exist with a game behind them: "arven-s", "lorelei-lgpe".
const GAMES = ["-s", "-v", "-gen9", "-gen8", "-gen7", "-usum", "-gen6", "-lgpe", "-gen4", "-gen3"];
const plain = (name: string) => name.normalize("NFD").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

async function main() {
  const page = await (await fetch(BASE)).text();
  const artists = new Map([...page.matchAll(/<a href="([\w-]+)\.png">[^<]*<\/a>(?:<br \/>by ([^<]+))?<\/figcaption>/g)].map((m) => [m[1], m[2]?.trim()]));
  if (artists.size < 1000) throw new Error(`Only ${artists.size} sprites listed; keeping the saved ones.`);

  const trainers = JSON.parse(readFileSync(lib("trainer-data.json"), "utf-8")) as TrainerEntry[];
  const checked = JSON.parse(readFileSync(lib("trainer-sprites.json"), "utf-8")) as Record<string, { sprite: string }>;
  function spriteOf(name: string) {
    const known = checked[name]?.sprite;
    if (known) return known;
    const key = plain(name.replace(/^Professor /, ""));
    return [key, ...GAMES.map((g) => key + g)].find((s) => artists.has(s));
  }

  const wanted = [...new Set(trainers.map((t) => t.name))].flatMap((name) => { const sprite = spriteOf(name); return sprite ? [{ name, sprite }] : []; });
  const figures: Record<string, TrainerFigure> = {};
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const res = await fetch(`${BASE}${next.sprite}.png`);
      if (!res.ok) throw new Error(`${next.sprite}: ${res.status}`);
      const { data, info: { width: W, height: H } } = await sharp(Buffer.from(await res.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let left = W, right = -1, top = H, bottom = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 40) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
      const artist = artists.get(next.sprite);
      figures[next.name] = { sprite: next.sprite, ...(artist ? { artist } : {}), box: [left, top, right - left + 1, bottom - top + 1, W, H] };
    }
  }));
  writeFileSync(lib("trainer-figures.json"), `{\n${wanted.map(({ name }) => `  ${JSON.stringify(name)}: ${JSON.stringify(figures[name])}`).join(",\n")}\n}\n`);
  console.log(`${wanted.length} of ${new Set(trainers.map((t) => t.name)).size} trainers have a sprite.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
