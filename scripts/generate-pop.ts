// Cuts out who is on every full art, shiny and ex card, so that they and the foil round them shine each in their own way (components/sheen.ts). In two steps: macOS says who is meant, by what they look like in
// their official picture (scripts/lift), and then a model that knows drawings draws the outline from close by (scripts/cutouts/cutout.py), without border, name and attacks in its sight.
// Only cards it hasn't seen are looked at; with AGAIN=1 also those nobody was found on. Anywhere but on a Mac what there is stays as it is.
// Run: npm run generate:pop
//      npm run generate:pop -- --redo [--sets sv02,sv08.5] [--cards sv2-203,sv8pt5-161] [--most 200]   draws those again that the model hasn't done yet, the most wanted first; named cards always.
// What looks wrong lies in cutouts/review, all of it side by side in cutouts/sheets. A mask of one's own goes to cutouts/overrides/<card>.png and is never written over: then --redo --cards <card>.
// Once: python3 -m venv ~/.venvs/card-cutouts && ~/.venvs/card-cutouts/bin/pip install "rembg[cpu]" pillow opencv-python numpy
import { execFile, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs, promisify } from "node:util";
import sharp from "sharp";
import { cardKey } from "../lib/fullArtCards";
import { cardBooks } from "../lib/cardBooks";
import { lookNumbers } from "../lib/cast";
import { boxOf, foilAt, type Foils } from "../lib/foil";
import { plainName } from "../lib/mascot";
import { isBlock, isStrong, popsOut, POP, type Pops } from "../lib/pop";
import { fullArt, scenes } from "../lib/sceneryKeys";
import { pictureAt, rareName, withPicture, type TcgSet, type TcgSets } from "../lib/tcgSets";
import type { TcgPrices } from "../lib/tcgPrices";

const run = promisify(execFile), OUT = "public/pop", INDEX = `${OUT}/index.json`, ART = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork";
const PYTHON = process.env.CUTOUT_PYTHON ?? join(homedir(), ".venvs/card-cutouts/bin/python"), DONE = "cutouts/done.json";
interface Job { id: string; picture: string; profile: "framed" | "popout" | "fullart"; box?: number[]; person: boolean; hint?: string; out: string }
interface Answer { id: string; model?: string; flags?: string[]; error?: string }
/** What a card is called in cutouts/: its key, without what a file can't be called. */
const idOf = (key: string) => key.replace(/^.*tcgplayer.*\/product\/(\d+).*$/, "tcgplayer-$1").replace(/[^\w.-]+/g, "_");
/** The model, loaded once for all cards. They are done one after the other. */
function cutter() {
  if (!existsSync(PYTHON)) { console.log(`No ${PYTHON}: the outlines stay rough (see the top of this file).`); return; }
  const it = spawn(PYTHON, ["scripts/cutouts/cutout.py", "--size", `${POP.w}x${POP.h}`, "--name", new Date().toISOString().slice(0, 16).replace(/\D/g, "-"), ...(process.env.CAREFUL ? ["--careful", process.env.CAREFUL] : [])], { stdio: ["pipe", "pipe", "inherit"] }), waits = new Map<string, (a: Answer) => void>();
  createInterface({ input: it.stdout }).on("line", (l) => { const a = JSON.parse(l) as Answer; waits.get(a.id)?.(a); waits.delete(a.id); });
  const over = new Promise<void>((done) => it.on("close", () => { for (const [id, tell] of waits) tell({ id, error: "stopped" }); done(); }));
  return { cut: (job: Job) => new Promise<Answer>((done) => { waits.set(job.id, done); it.stdin.write(`${JSON.stringify(job)}\n`); }), end: () => { it.stdin.end(); return over; } };
}
const greyOf = async (file: string | Buffer) => (await sharp(file).resize(POP.w, POP.h, { fit: "fill" }).extractChannel(0).raw().toBuffer({ resolveWithObject: true })).data;
/** Puts cut-outs where they belong in the pictures of their set, and leaves the others there as they are. */
async function putIn(set: string, cuts: Map<number, Buffer>, total: number) {
  for (const k of new Set([...cuts.keys()].map((n) => Math.floor(n / POP.most)))) {
    const width = POP.w * POP.across, height = POP.h * Math.ceil((Math.min(total, (k + 1) * POP.most) - k * POP.most) / POP.across), file = `${OUT}/${set}-${k}.webp`, sheet = Buffer.alloc(width * height);
    if (existsSync(file)) { const { data } = await sharp(await readFile(file)).extractChannel(0).raw().toBuffer({ resolveWithObject: true }); data.copy(sheet, 0, 0, Math.min(data.length, sheet.length)); }
    for (const [n, dots] of cuts) if (Math.floor(n / POP.most) === k) { const at = n % POP.most; for (let y = 0; y < POP.h; y++) dots.copy(sheet, (Math.floor(at / POP.across) * POP.h + y) * width + (at % POP.across) * POP.w, y * POP.w, (y + 1) * POP.w); }
    await sharp(sheet, { raw: { width, height, channels: 1 } }).webp({ quality: 70, effort: 5 }).toFile(file);
  }
}
const cellOf = async (set: string, n: number) => sharp(await readFile(`${OUT}/${set}-${Math.floor(n / POP.most)}.webp`)).extract({ left: (n % POP.across) * POP.w, top: Math.floor((n % POP.most) / POP.across) * POP.h, width: POP.w, height: POP.h }).png().toBuffer();
async function main() {
  const { values: asked } = parseArgs({ options: { redo: { type: "boolean" }, sets: { type: "string" }, cards: { type: "string" }, most: { type: "string" } } });
  if (process.platform !== "darwin") { console.log("Not a Mac: the cut-outs stay as they are."); return; }
  const { sets } = JSON.parse(readFileSync("lib/tcg-sets.json", "utf-8")) as TcgSets, prices = (JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")) as TcgPrices).sets;
  const tool = mkdtempSync(join(tmpdir(), "lift-"));
  try {
    await run("swiftc", ["-O", "scripts/lift/lift.swift", "-o", join(tool, "lift")]);
    await mkdir(OUT, { recursive: true });
    const index: Pops = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf-8")) : {};
    let made = 0, lost = 0;
    const done: Record<string, string[]> = existsSync(DONE) ? JSON.parse(readFileSync(DONE, "utf-8")) : {};
    await mkdir("cutouts", { recursive: true });
    /** Which model drew it, and what looked wrong. */
    const note = (key: string, a: Answer) => { done[key] = [a.model ?? "", ...(a.flags ?? [])]; };
    const save = () => { writeFileSync(INDEX, JSON.stringify(index)); writeFileSync(DONE, JSON.stringify(done, Object.keys(done).sort(), 0).replaceAll("],", "],\n")); };
    const foils = JSON.parse(readFileSync("public/foils.json", "utf-8")) as Foils, bookOf = cardBooks(), looks = lookNumbers();
    const load = async (url: string, to: string) => {
      for (let go = 0; go < 3; go++) try {
        const r = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20000) });
        if (r.status === 404) return false;
        if (!r.ok) throw new Error(String(r.status));
        await writeFile(to, Buffer.from(await r.arrayBuffer()));
        return true;
      } catch { await new Promise((k) => setTimeout(k, 800 * (go + 1))); }
      return false;
    };
    // What they look like, asked for once each.
    const arts = new Map<number, Promise<string | undefined>>();
    const artOf = (look: number) => { let a = arts.get(look); if (!a) { const to = join(tool, `art-${look}.png`); arts.set(look, a = load(`${ART}/${look}.png`, to).then((ok) => (ok ? to : undefined))); } return a; };
    const wanted = sets.map((s) => ({ s, cards: s.cards.flatMap((c) => {
      const card = withPicture(c, prices[s.id], s.id), url = pictureAt(s, card, true), code = prices[s.id]?.rare[c[0]], key = url && cardKey(url);
      if (!key) return [];
      const full = fullArt().has(key) || scenes().has(key) || popsOut(rareName(code) ?? code);
      const strong = isStrong(c[1], s.series), foil = foilAt(foils, key)?.finish ?? "n";
      // The printed foil goes round whoever is on the card, not over them.
      if (!full && !strong && /[nr]/.test(foil)) return [];
      const who = plainName(c[1]).split(/ & /).flatMap((one) => { const id = bookOf(one); return typeof id === "number" && id ? [looks[one] ?? id] : []; });
      return [{ key, who, full, how: full ? 1 : strong ? 2 : 0, url, worth: prices[s.id]?.cards[c[0]] ?? 0, thumb: /tcgdex/.test(url) ? url : pictureAt(s, card, false) }];
    }) }));
    const jobOf = (s: TcgSet, c: (typeof wanted)[number]["cards"][number]): Omit<Job, "picture" | "out"> => ({ id: idOf(c.key), person: !c.who.length, ...(c.full ? { profile: "fullart" } : { profile: c.how === 2 ? "popout" : "framed", box: [...(foilAt(foils, c.key)?.box ?? boxOf(s))] }) });
    const model = cutter();
    /** Those that are there get a finer outline, with the one they have to go by. */
    async function redo() {
      if (!model) return;
      const only = asked.sets?.split(","), named = asked.cards?.split(","), most = Number(asked.most ?? Infinity), t0 = Date.now();
      const all = wanted.flatMap(({ s, cards }) => (only && !only.includes(s.id) ? [] : cards.flatMap((c) => { const at = index[s.id]?.find(([k]) => k === c.key); return at?.length === 5 && (named ? named.includes(idOf(c.key)) : !done[c.key]) ? [{ s, c, nth: at[1] }] : []; })))
        .sort((a, b) => Number(b.c.how > 0) - Number(a.c.how > 0) || b.c.worth - a.c.worth).slice(0, most);
      const cuts = new Map<string, Map<number, Buffer>>(), flush = async () => { for (const [set, own] of cuts) await putIn(set, own, index[set].reduce((n, c) => Math.max(n, (c[1] ?? -1) + 1), 0)); cuts.clear(); save(); };
      let n = 0, odd = 0;
      for (const { s, c, nth } of all) {
        const picture = join(tool, "card.img"), small = join(tool, "small.img"), hint = join(tool, "hint.png"), out = join(tool, "cut.png");
        if (!await load(c.url, picture) && !await load(c.thumb, picture)) { console.log(`${c.key}: no picture`); continue; }
        // Who is meant: the rough outline that is there. Once the model has been at it that is its own, which may be a bad one, and it is asked anew.
        await writeFile(hint, await cellOf(s.id, nth));
        if (done[c.key]) {
          await writeFile(join(tool, "one.txt"), ["again", await load(c.thumb, small) ? small : picture, (await Promise.all(c.who.map(artOf))).filter(Boolean).join("|") || "-", c.full ? "-" : (foilAt(foils, c.key)?.box ?? boxOf(s)).join(",")].join("\t"));
          const { stdout } = await run(join(tool, "lift"), [tool, join(tool, "one.txt")]);
          if (!/none/.test(stdout)) await writeFile(hint, await readFile(join(tool, "again.png")));
        }
        const a = await model.cut({ ...jobOf(s, c), picture, hint, out });
        if (a.error) { console.log(`${c.key}: ${a.error}`); continue; }
        const own = cuts.get(s.id) ?? new Map<number, Buffer>(); own.set(nth, await greyOf(out)); cuts.set(s.id, own); note(c.key, a);
        if (a.flags?.length) odd++;
        if (++n % 25 === 0) { await flush(); console.log(`${n} of ${all.length}, ${odd} to look at, ${((Date.now() - t0) / n / 1000).toFixed(1)} s each`); }
      }
      await flush(); await model.end();
      console.log(`${n} drawn again, ${odd} of them in cutouts/review`);
    }
    if (asked.redo) { await redo(); return; }
    const todo = wanted.map(({ s, cards }) => { const seen = new Set((index[s.id] ?? []).filter((k) => k.length > 1 || !process.env.AGAIN).map(([k]) => k)); return { s, cards: cards.filter((c) => !seen.has(c.key)) }; }).filter((t) => t.cards.length);
    const one = async ({ s, cards }: (typeof todo)[number]) => {
      const dir = mkdtempSync(join(tool, "set-")), there: string[] = [];
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => { while (next < cards.length) { const i = next++, c = cards[i], to = join(dir, `${i}.img`); if (await load(c.thumb, to)) there.push([i, to, (await Promise.all(c.who.map(artOf))).filter(Boolean).join("|") || "-", c.full ? "-" : (foilAt(foils, c.key)?.box ?? boxOf(s)).join(",")].join("\t")); } }));
      // A set that wasn't all there is done another time.
      if (there.length < cards.length * .8 && cards.length - there.length > 2) { lost++; console.log(`${s.id}: only ${there.length} of ${cards.length} pictures`); return; }
      await writeFile(join(dir, "list.txt"), there.join("\n"));
      const { stdout } = await run(join(tool, "lift"), [dir, join(dir, "list.txt")], { maxBuffer: 1e8 }), found = new Map(stdout.trim().split("\n").map((l) => { const [n, top, under] = l.trim().split(" "); return [Number(n), [Number(top), Number(under)]]; }));
      const cut = new Map<number, Buffer>();
      for (const [i, f] of found) if (Number.isFinite(f[0])) {
        const hint = join(dir, `${i}.png`), c = cards[i], out = join(dir, `${i}.cut.png`), a = await model?.cut({ ...jobOf(s, c), picture: join(dir, `${i}.img`), hint, out });
        if (a && !a.error) note(c.key, a);
        const data = await greyOf(a && !a.error ? out : hint); if (!isBlock(data)) cut.set(i, data);
      }
      // They come after those that are there already.
      const fresh = new Set(cards.map((c) => c.key)), was = (index[s.id] ?? []).filter(([k]) => !fresh.has(k)), first = was.reduce((n, c) => Math.max(n, (c[1] ?? -1) + 1), 0), all = cards.flatMap((_, i) => (cut.has(i) ? [i] : []));
      await putIn(s.id, new Map(all.map((i, m) => [first + m, cut.get(i)!])), first + all.length);
      index[s.id] = [...was, ...cards.map(({ key, how }, i): Pops[string][number] => (cut.has(i) ? [key, first + all.indexOf(i), found.get(i)![0], found.get(i)![1], how] : [key]))];
      save();
      made += all.length;
      rmSync(dir, { recursive: true });
      console.log(`${s.id}: ${all.length} of ${cards.length}`);
    };
    let next = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < todo.length) await one(todo[next++]); }));
    await model?.end();
    console.log(`${made} cut out, ${lost} sets left for another time`);
  } finally { rmSync(tool, { recursive: true, force: true }); }
}
main().catch((e) => { console.error(e); process.exit(1); });
