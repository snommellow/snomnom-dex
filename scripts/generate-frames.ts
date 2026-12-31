// The shape of the picture on the cards of every time, for the foil in it (lib/frames.ts): public/frames.webp has the shapes, lib/frame-shapes.json their names, and public/foils.json which card has which.
// Run after generate:foils: npm run generate:frames. A time without shapes is measured where scripts/cutouts can run (see generate-pop.ts), --redo measures all again.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { boxOf, foilAt, foilKey, type Foils } from "../lib/foil";
import { ENOUGH, frameTime, SHAPE, shapeName, timesOf, withFrames } from "../lib/frames";
import { cardKey } from "../lib/fullArtCards";
import { pictureAt, withPicture, type TcgSets } from "../lib/tcgSets";
import type { TcgPrices } from "../lib/tcgPrices";

const FOILS = "public/foils.json", SHEET = "public/frames.webp", NAMES = "lib/frame-shapes.json", PYTHON = process.env.CUTOUT_PYTHON ?? join(homedir(), ".venvs/card-cutouts/bin/python"), MANY = 60;
const get = (url: string) => fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) });
async function stages() {
  const all = new Map<string, string>();
  await Promise.all(["Basic", "Stage1", "Stage2", "VMAX", "VSTAR", "MEGA"].map(async (s) => { const r = await get(`https://api.tcgdex.net/v2/en/cards?stage=eq:${s}`); if (!r.ok) throw new Error(`${s}: ${r.status}`); for (const c of await r.json() as { id: string }[]) all.set(c.id, s); }));
  if (all.size < 15_000) throw new Error(`Too few stages: ${all.size}`);
  return all;
}
async function main() {
  const { sets } = JSON.parse(readFileSync("lib/tcg-sets.json", "utf-8")) as TcgSets, prices = (JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")) as TcgPrices).sets, foils = JSON.parse(readFileSync(FOILS, "utf-8")) as Foils, stage = await stages();
  let shapes: string[] = existsSync(NAMES) && !process.argv.includes("--redo") ? JSON.parse(readFileSync(NAMES, "utf-8")) : [];
  // Of many a GX the list doesn't say it: then it is that of the others of its name. Those with other endings may be basic ones of somebody who evolved.
  const byName = new Map<string, string>(), plain = (name: string) => name.replace(/[ -]GX$/, "");
  for (const s of sets) for (const c of s.cards) { const is = stage.get(`${s.id}-${c[0]}`); if (is && !byName.has(c[1]) && /^(Basic|Stage)/.test(is)) byName.set(c[1], is); }
  const stageOf = (id: string, name: string) => stage.get(id) ?? (/ & /.test(name) ? undefined : byName.get(plain(name)));
  const cards = sets.flatMap((s) => s.cards.flatMap((c) => {
    const url = pictureAt(s, withPicture(c, prices[s.id], s.id), true), is = stageOf(`${s.id}-${c[0]}`, c[1]), finish = url && foilAt(foils, cardKey(url))?.finish;
    if (!url || !is) return [];
    // The strong ones and full arts have foil all over, but for the badge, which is where the others have it. On golden ones that is gold as well.
    const all = !!finish && !/[hri]/.test(finish);
    return all && (is === "Basic" || finish === "g") ? [] : [{ set: s, url, is, all, key: foilKey(cardKey(url), s.id), foil: !!finish }];
  }));
  const main_ = [...new Set(["xy12", ...sets.filter((s) => !/^(misc|pop|tk|mc)$/.test(s.series)).sort((a, b) => a.day.localeCompare(b.day)).map((s) => s.series)])].sort((a, b) => Number(b === "xy12") - Number(a === "xy12")), missing = main_.filter((t) => !timesOf(shapes).includes(t));
  if (missing.length && existsSync(PYTHON)) {
    const folder = mkdtempSync(join(tmpdir(), "frames-"));
    try {
      const jobs = (await Promise.all(missing.flatMap((time) => ["basic", "evolved"].map(async (kind) => {
        const from = cards.filter((c) => !c.all && !/p$|^P-/.test(c.set.id) && c.set.series !== "mc" && frameTime(c.set, main_) === time && shapeName(time, c.is) === `${time} ${kind}`), step = Math.max(1, from.length / MANY), pictures: string[] = [];
        for (let i = 0, n = 0; i < from.length && n < MANY; i += step, n++) {
          const r = await get(from[Math.floor(i)].url).catch(() => undefined), file = join(folder, `${time}-${kind}-${n}`);
          if (r?.ok) { await writeFile(file, Buffer.from(await r.arrayBuffer())); pictures.push(file); }
        }
        // On a few all sorts of things are in the same place.
        return pictures.length < 20 ? [] : [{ id: `${time} ${kind}`, pictures, badge: kind === "evolved", box: boxOf(from[0].set), out: join(folder, `${time}-${kind}.png`) }];
      })))).flat();
      const input = join(folder, "jobs"); writeFileSync(input, jobs.map((j) => JSON.stringify(j)).join("\n"));
      const { stdout } = await promisify(execFile)(PYTHON, ["-W", "ignore", "scripts/cutouts/frames.py", input], { maxBuffer: 1e8 }), much = new Map(stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as { id: string; much: number }).map((a) => [a.id, a.much]));
      const good = missing.filter((t) => ["basic", "evolved"].every((k) => (much.get(`${t} ${k}`) ?? 0) >= ENOUGH));
      console.log([...much].map(([id, m]) => `${id} ${m}`).join(", "));
      const cells = existsSync(SHEET) ? await Promise.all(shapes.map((_, i) => sharp(readFileSync(SHEET)).extract({ left: (i % SHAPE.across) * SHAPE.w, top: Math.floor(i / SHAPE.across) * SHAPE.h, width: SHAPE.w, height: SHAPE.h }).png().toBuffer())) : [];
      // The newest last: those to come are taken for it.
      for (const t of good) for (const k of ["basic", "evolved"]) { shapes = [...shapes, `${t} ${k}`]; cells.push(await sharp(join(folder, `${t}-${k}.png`)).resize(SHAPE.w, SHAPE.h, { fit: "fill" }).png().toBuffer()); }
      if (good.length) {
        await sharp({ create: { width: SHAPE.w * SHAPE.across, height: SHAPE.h * Math.ceil(cells.length / SHAPE.across), channels: 3, background: "#000" } }).composite(cells.map((input, i) => ({ input, left: (i % SHAPE.across) * SHAPE.w, top: Math.floor(i / SHAPE.across) * SHAPE.h }))).webp({ quality: 80, effort: 6 }).toFile(SHEET);
        writeFileSync(NAMES, `${JSON.stringify(shapes)}\n`);
      }
    } finally { rmSync(folder, { recursive: true, force: true }); }
  }
  if (!shapes.length) { console.log("No shapes yet: the foil stays in its box."); return; }
  const own = timesOf(shapes), list = cards.filter((c) => c.foil).map((c) => { const t = frameTime(c.set, own); return { key: c.key, shape: t && shapeName(t, c.is) }; });
  writeFileSync(FOILS, `${JSON.stringify(withFrames(foils, shapes, list))}\n`);
  console.log(`${shapes.length} shapes, ${list.filter((c) => c.shape).length} cards`);
}
main().catch((e) => { console.error(e); process.exit(1); });
