import assert from "node:assert/strict";
import { test } from "node:test";
import { alone, comeRound, emerge, goEat, home, kick, petted, scene, tag } from "../components/play/acts";
import { about, battle, bestHit, game, GAMES, habit, obey, TRICKS, willing, type Game, type Trick } from "../components/play/games";
import type { Act, Critter, Floor, Script, Thing, World } from "../components/play/world";
import { canFly } from "./fliers";
import characters from "./characters.json";
import type { Character } from "./characters";
import data from "./pokemon-data.json";

const is = characters as unknown as Record<string, Character>;
const dex = data as unknown as { id: number; name: string; types: string[] }[];

/** A page with shelves and Pokémon on them, without the pictures. */
function shelves(ids: number[]): World {
  const floors: Floor[] = [300, 520, 740].map((y, i) => ({ key: `f${i}`, y, left: 20, right: 700, keys: [] }));
  const w = {
    floors, things: [], pointer: { x: 300, y: 300, fast: 0, near: true }, night: false,
    floorOf: (c: Critter) => floors.find((f) => f.key === c.floor), feel() {}, burst() {}, cry() {}, tell() {}, thump() {}, free() {},
    remove(t: Thing) { w.things = w.things.filter((x) => x !== t); },
  } as unknown as World;
  w.critters = ids.map((id, i) => ({
    key: `${id}`, who: { id, name: dex[id - 1].name, types: dex[id - 1].types, flies: canFly(dex[id - 1]) }, is: is[id], floor: `f${i % 3}`, x: 100 + ((i * 97) % 520), y: floors[i % 3].y, w: 70, h: 70, dir: 1,
    state: "own", vx: 0, vy: 0, turn: 0, spin: 0, act: null, gone: 0, going: 0, high: 0, aim: 0, lean: 0, tall: 1, sunk: 0, clear: 1, phase: 0, asleep: i % 5 === 4, fond: i % 6, pokes: 0, follows: i % 4 ? 0 : 5, busy: 0,
  }) as unknown as Critter);
  return w;
}
/** Plays it frame by frame. A step that never lets go of the page would hang this too, so the frames are counted. */
function play(run: Script, w: World, most = 90): number {
  let frames = 0, step = run.next(0);
  while (!step.done && frames < 60 * most) {
    step = run.next(1 / 60);
    frames++;
    for (const c of w.critters) assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y) && c.x > -200 && c.x < 900, `${c.who.name} is at ${c.x}, ${c.y}`);
  }
  assert.ok(step.done, "it comes to an end");
  return frames;
}

test("every scene comes to an end, on the shelf", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 700; i++) {
    const ids = Array.from({ length: 9 }, (_, n) => ((i * 13 + n * (i % 3 ? 1 : 71)) % 1025) + 1), w = shelves(ids), c = w.critters[i % 9];
    c.asleep = false;
    const two = scene(w, c);
    if (two) { seen.add(String(two.cast.length)); play(two.run, w); } else play(alone(w, c), w);
  }
  assert.ok(seen.has("2"));
});

test("berries are eaten once, toys are kicked, and everyone can be petted and sent home", () => {
  for (let i = 1; i <= 1025; i += 6) {
    const w = shelves([i, (i % 1025) + 1, 143]), [c] = w.critters;
    const berry = { kind: "berry", berry: "pecha", x: 400, y: 520, size: 40, state: "rest", floor: "f1", bites: 0 } as unknown as Thing;
    w.things = [berry];
    play(goEat(w, c, berry), w);
    assert.equal(w.things.length, 0);
    const toy = { ...berry, kind: "toy" } as Thing;
    w.things = [toy];
    play(kick(w, c, toy), w);
    for (const run of [petted(w, c), comeRound(w, c, true), tag(w, c), home(w, c, { x: 100, y: 300 }), emerge(w, c, { x: 200, y: 180 }, 0.4, () => {})]) play(run, w);
  }
});

test("rivals fight, the hunter gives chase, and each knows it of the other", () => {
  const zangoose = 335, seviper = 336;
  assert.ok(is[zangoose].rivals?.includes(seviper) && is[seviper].rivals?.includes(zangoose));
  let act: Pick<Act, "cast"> | null = null;
  for (let i = 0; i < 60 && !act; i++) act = scene(shelves([zangoose, seviper]), shelves([zangoose, seviper]).critters[0]);
  assert.ok(act);
});

test("games, battles, tricks and what types do to each other all come to an end on the shelf", () => {
  const lane = (f: Floor) => ({ left: f.left, right: f.right });
  for (let i = 0; i < 150; i++) {
    const w = shelves(Array.from({ length: 7 }, (_, n) => ((i * 37 + n * 149) % 1025) + 1)), [a, b] = w.critters;
    for (const kind of Object.keys(GAMES) as Game[]) { const on = game(w, kind, () => true, lane, i % 2 ? a : undefined)!; assert.ok(on.cast.length >= 2 && new Set(on.cast).size === on.cast.length && (i % 2 === 0 || on.cast.includes(a))); play(on.run, w, kind === "cup" ? 240 : 90); }
    play(battle(w, a, b), w);
    play(habit(w, a, b), w);
    for (const t of Object.keys(TRICKS) as Trick[]) { const { run, line } = obey(w, a, t); assert.ok(!line.includes("{")); play(run, w); }
    for (const c of w.critters) assert.ok(c.sunk < 0.9 && c.clear === 1, `${c.who.name} can be seen again`);
  }
  assert.equal(game(shelves([25]), "race", () => true, lane), null);
});

test("types count in a battle, friends listen better, and there is something to tell of everybody", () => {
  assert.deepEqual(bestHit(["water"], ["fire", "rock"]), { type: "water", much: 4 });
  assert.equal(bestHit(["normal"], ["ghost"]).much, 0);
  const w = shelves(dex.filter((p) => is[p.id]).map((p) => p.id));
  for (const c of w.critters) { const it = about(c, (id) => dex[id - 1]?.name); assert.ok(it.doing && (it.loves || c.is.natures[0] === "hungry") && it.heightM > 0 && it.weightKg! > 0, c.who.name); }
  const [c] = w.critters, before = willing({ ...c, fond: 0 }, "jump");
  assert.ok(willing({ ...c, fond: 5 }, "jump") > before && willing({ ...c, fond: 9 }, "jump") === 1);
});
