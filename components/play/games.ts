// What they do for each other's types, the games they play when you ask them to, and the tricks they do for you.
import { playBook } from "@/lib/bookSounds";
import { BERRIES, tasteOf, type Berry, type Nature } from "@/lib/characters";
import type { Mood } from "@/lib/portraits";
import { TYPE_CHART } from "@/lib/typeChart";
import { facing, go, hop, leap, meet, nap, now, perform, pose, prank, show, spin, together, wait } from "./acts";
import { abit, isLike, oneOf, some, type Critter, type Feeling, type Floor, type Script, type World } from "./world";

const has = (c: Critter, ...types: string[]) => c.who.types.some((t) => types.includes(t));
const onFloor = (f: Floor, c: Critter, x: number) => Math.max(f.left + c.w / 2, Math.min(f.right - c.w / 2, x));

/* ---------- its type, and somebody close by ---------- */
function* shiver(c: Critter, seconds: number): Script { for (let t = 0; t < seconds;) { t += yield; c.lean = Math.sin(t * 42) * 4; } c.lean = 0; }
function* spray(w: World, c: Critter, seconds: number): Script { for (let t = 0, at = 0; t < seconds;) { t += yield; c.lean = 9; if (t > at) { at += 0.13; w.burst(c, 3, undefined, true); } } c.lean = 0; }
function* backOff(w: World, c: Critter, from: Critter, far = 150): Script { yield* go(w, c, c.x + (c.x > from.x ? 1 : -1) * far, 2.2); facing(c, from.x); }
type Habit = (w: World, a: Critter, b: Critter) => Script;
const WITH: Record<string, Habit> = {
  *fire(w, a, b) {
    now(a, `Keeping a fire going for ${b.who.name}`, "It is a Fire type.");
    const minds = has(b, "ice", "grass", "bug", "steel");
    if (!minds) yield* meet(w, b, a, 1, 26); else facing(a, b.x);
    now(b, minds ? `Keeping away from ${a.who.name}’s fire` : `Warming up at ${a.who.name}’s fire`, minds ? "Fire hurts its type." : undefined);
    w.tell(minds ? `${b.who.name} keeps away from ${a.who.name}’s fire.` : `${b.who.name} warms up at ${a.who.name}’s fire.`);
    if (minds) { w.feel(b, "sweat", 1.6); yield* together(spray(w, a, 1.2), backOff(w, b, a)); return; }
    for (let i = 0; i < 3; i++) { yield* spray(w, a, 0.5); yield* wait(0.6); }
    w.feel(b, "heart", 1.6);
    w.met?.(a, b, "kind");
    if (abit(b, "sleepy") || w.night) yield* nap(w, b, 5); else yield* hop(b, 10);
  },
  *water(w, a, b) {
    now(a, `Splashing ${b.who.name}`, "It is a Water type.");
    yield* meet(w, a, b, 1.2, 46);
    now(b, `Being splashed by ${a.who.name}`);
    const minds = has(b, "fire", "rock", "ground");
    w.tell(minds ? `${a.who.name} splashes ${b.who.name}. It hates water!` : `${a.who.name} gives ${b.who.name} a cool shower.`);
    yield* together(spray(w, a, 1.4), minds ? wait(0.3) : hop(b, 14, 3));
    w.feel(b, minds ? "anger" : "heart", 1.6);
    w.met?.(a, b, minds ? "mean" : "play");
    if (minds) yield* backOff(w, b, a); else yield* wait(0.6);
  },
  *grass(w, a, b) {
    now(a, "Letting flowers bloom", "It is a Grass type.");
    yield* meet(w, a, b, 1, 10);
    now(b, `Smelling ${a.who.name}’s flowers`);
    for (let i = 0; i < 4; i++) { w.burst(a, 5, ["petal", "leaf"]); yield* wait(0.35); }
    w.tell(`${a.who.name} lets flowers bloom for ${b.who.name}.`);
    w.feel(b, "heart", 1.6);
    w.met?.(a, b, "kind");
    yield* hop(b, 12, 2);
  },
  *electric(w, a, b) {
    now(a, `Sending sparks at ${b.who.name}`, "It is an Electric type.");
    yield* meet(w, a, b, 1.3, 30);
    yield* shiver(a, 0.5);
    w.burst(a, 9, ["bolt"]);
    playBook("bump");
    if (has(b, "ground")) { now(b, "Not feeling a thing", "Electricity does nothing to a Ground type."); w.feel(b, "dots", 1.6); w.tell(`${a.who.name}’s sparks do nothing to ${b.who.name}.`); return yield* wait(1.2); }
    if (has(b, "electric")) { now(b, "Charging up"); w.burst(b, 9, ["bolt"]); w.feel(b, "star", 1.5); w.tell(`${a.who.name} and ${b.who.name} charge each other up!`); w.met?.(a, b, "friendly"); return yield* together(hop(a, 18, 2), hop(b, 18, 2)); }
    now(b, `Getting a shock from ${a.who.name}`);
    w.feel(b, "surprise", 1);
    w.tell(`${b.who.name} gets a little shock from ${a.who.name}.`);
    w.met?.(a, b, "mean");
    yield* together(shiver(b, 0.7), hop(b, 34));
  },
  *ice(w, a, b) {
    now(a, "Making it freezing cold", "It is an Ice type.");
    yield* meet(w, a, b, 1, 34);
    now(b, has(b, "ice") ? "Enjoying the cold" : "Freezing");
    for (let i = 0; i < 3; i++) { w.burst(a, 5, ["flake"]); yield* wait(0.2); }
    if (has(b, "ice")) { w.feel(b, "heart", 1.5); w.met?.(a, b, "friendly"); w.tell(`${a.who.name} and ${b.who.name} enjoy the cold.`); return yield* hop(b, 14, 2); }
    w.feel(b, "sweat", 1.5);
    w.tell(`${b.who.name} is shivering next to ${a.who.name}.`);
    yield* shiver(b, 1.5);
    yield* backOff(w, b, a, 90);
  },
  *psychic(w, a, b) {
    now(a, `Lifting ${b.who.name} with its mind`, "It is a Psychic type.");
    facing(a, b.x);
    w.burst(a, 6, ["ring", "sparkle"]);
    yield* wait(0.5);
    if (has(b, "dark")) { now(b, "Not moving an inch", "Psychic power does nothing to a Dark type."); w.feel(a, "question", 1.5); w.feel(b, "dots", 1.5); w.tell(`${a.who.name} can’t lift ${b.who.name}. Dark types are immune.`); return yield* wait(1.6); }
    now(b, `Being lifted by ${a.who.name}’s mind`);
    w.feel(b, isLike(b, "playful", "calm") ? "star" : "surprise", 1.6);
    w.tell(`${a.who.name} lifts ${b.who.name} with its mind!`);
    b.aim = 96;
    for (let t = 0; t < 3.2;) { t += yield; b.lean = Math.sin(t * 2.4) * 13; a.tall = 1 + Math.sin(t * 5) * 0.03; if (Math.random() < 0.05) w.burst(b, 2, ["ring", "sparkle"]); }
    b.aim = b.who.flies ? 30 : 0;
    b.lean = 0;
    a.tall = 1;
    yield* wait(0.9);
    w.met?.(a, b, isLike(b, "shy", "proud") ? "mean" : "play");
  },
  *fighting(w, a, b) {
    now(a, "Training", "It is a Fighting type.");
    facing(a, b.x);
    const joins = has(b, "fighting") || isLike(b, "fierce");
    now(b, joins ? `Training with ${a.who.name}` : `Watching ${a.who.name} train`);
    if (joins) facing(b, a.x);
    w.tell(joins ? `${a.who.name} and ${b.who.name} train together.` : `${b.who.name} watches ${a.who.name} train.`);
    for (let i = 0; i < 4; i++) {
      for (const c of joins ? [a, b] : [a]) { c.lean = 16; w.burst(c, 3, ["impact"], true); }
      playBook("bump");
      yield* wait(0.14);
      for (const c of joins ? [a, b] : [a]) c.lean = -6;
      yield* wait(0.2);
    }
    a.lean = b.lean = 0;
    w.feel(b, "star", 1.4);
    w.met?.(a, b, "friendly");
    yield* wait(0.8);
  },
  *normal(w, a, b) {
    now(a, "Chasing its own tail");
    now(b, `Laughing at ${a.who.name}`);
    facing(b, a.x);
    yield* spin(w, a);
    w.feel(b, isLike(b, "proud") ? "dots" : "note", 1.4);
    w.tell(`${a.who.name} chases its tail. ${b.who.name} ${isLike(b, "proud") ? "looks away" : "finds it funny"}.`);
    yield* hop(b, 9, 3);
  },
  *flying(w, a, b) {
    now(a, `Flying loops over ${b.who.name}`, "It is a Flying type.");
    now(b, `Looking up at ${a.who.name}`);
    facing(b, a.x);
    w.tell(`${a.who.name} flies loops over ${b.who.name}.`);
    a.aim = 130;
    yield* go(w, a, () => b.x + 150, 2, 8, 2.5);
    yield* go(w, a, () => b.x - 150, 2.4, 8, 2.5);
    facing(b, a.x);
    yield* go(w, a, () => b.x + 60, 2.4, 8, 2.5);
    w.burst(a, 7, ["feather"]);
    a.aim = a.who.flies ? 40 : 0;
    w.feel(b, "star", 1.4);
    yield* wait(0.8);
  },
  *poison(w, a, b) {
    now(a, "Letting off a stink", "It is a Poison type.");
    yield* meet(w, a, b, 0.9, 20);
    for (let i = 0; i < 3; i++) { w.burst(a, 5, ["puff", "bubble"]); yield* wait(0.25); }
    if (has(b, "poison", "steel")) { now(b, "Not minding the smell", "Poison does little to its type."); w.feel(b, "dots", 1.4); w.tell(`${b.who.name} doesn’t mind ${a.who.name}’s smell.`); return yield* wait(1); }
    now(b, `Running from ${a.who.name}’s smell`);
    w.feel(b, "sweat", 1.6);
    w.tell(`${a.who.name} stinks! ${b.who.name} makes room.`);
    yield* backOff(w, b, a, 220);
  },
  *ground(w, a, b) {
    now(a, "Stomping the ground", `It weighs ${a.is.weightKg} kg.`);
    facing(a, b.x);
    const stays = b.who.flies || b.is.weightKg > a.is.weightKg * 1.5;
    now(b, stays ? `Not impressed by ${a.who.name}` : "Being shaken about");
    w.tell(stays ? `${a.who.name} stomps, but ${b.who.name} doesn’t budge.` : `${a.who.name} makes the ground shake under ${b.who.name}!`);
    for (let i = 0; i < 3; i++) { yield* hop(a, 20); w.burst(a, 6, ["rock"]); playBook("bump"); if (!stays) yield* hop(b, 24); else yield* wait(0.2); }
    w.feel(b, stays ? "dots" : "surprise", 1.3);
    yield* wait(0.6);
  },
  *bug(w, a, b) {
    now(a, `Buzzing around ${b.who.name}`, "It is a Bug type.");
    now(b, `Wondering what ${a.who.name} wants`);
    w.tell(`${a.who.name} buzzes around ${b.who.name}.`);
    for (let i = 0; i < 4; i++) { yield* go(w, a, () => b.x + (i % 2 ? -1 : 1) * (a.w + b.w) * 0.6, 2.4, 8, 1.4); facing(b, a.x); }
    w.feel(a, "note");
    w.feel(b, isLike(b, "fierce", "proud") ? "anger" : "question", 1.4);
    yield* wait(0.8);
  },
  *ghost(w, a, b) {
    now(a, `Passing right through ${b.who.name}`, "It is a Ghost type.");
    const from = a.x < b.x ? 1 : -1;
    a.clear = 0.45;
    yield* go(w, a, () => b.x + from * (a.w + b.w) * 0.7, 1, 6, 5);
    a.clear = 1;
    now(b, "Getting the shivers");
    w.tell(`${a.who.name} floats right through ${b.who.name}!`);
    if (has(b, "ghost")) { w.feel(b, "note", 1.4); w.met?.(a, b, "play"); return yield* hop(b, 14, 2); }
    w.feel(b, "surprise", 1.4);
    w.met?.(a, b, "mean");
    yield* shiver(b, 1.2);
  },
  *dragon(w, a, b) {
    now(a, "Roaring", "It is a Dragon type.");
    facing(a, b.x);
    a.tall = 1.12;
    w.cry(a);
    yield* spray(w, a, 0.8);
    a.tall = 1;
    facing(b, a.x);
    if (has(b, "dragon", "fairy") || isLike(b, "fierce", "proud")) { now(b, `Roaring back at ${a.who.name}`); w.cry(b); w.tell(`${a.who.name} roars, and ${b.who.name} roars back!`); yield* spray(w, b, 0.8); w.feel(b, "star", 1.3); return yield* wait(0.5); }
    now(b, `Backing away from ${a.who.name}`);
    w.feel(b, "surprise", 1.3);
    w.tell(`${a.who.name}’s roar frightens ${b.who.name}.`);
    yield* backOff(w, b, a, 170);
  },
  *dark(w, a, b) { yield* prank(w, a, b); },
  *steel(w, a, b) {
    now(a, "Shining", "It is a Steel type.");
    yield* meet(w, b, a, 1, 0);
    now(b, `Looking at itself in ${a.who.name}`);
    w.burst(a, 7, ["sparkle"]);
    yield* wait(0.8);
    w.tell(`${b.who.name} sees itself in ${a.who.name}’s shine.`);
    w.feel(b, isLike(b, "proud") ? "heart" : isLike(b, "fierce") ? "anger" : "question", 1.5);
    if (isLike(b, "proud")) yield* pose(w, b); else yield* hop(b, 12);
    yield* wait(0.6);
  },
  *fairy(w, a, b) {
    now(a, `Charming ${b.who.name}`, "It is a Fairy type.");
    yield* meet(w, a, b, 1, 14);
    now(b, `Charmed by ${a.who.name}`);
    for (let i = 0; i < 3; i++) { w.burst(a, 4, ["heart", "sparkle"]); a.dir = a.dir === 1 ? -1 : 1; yield* wait(0.24); }
    facing(a, b.x);
    w.feel(b, "heart", 1.8);
    w.tell(`${b.who.name} can’t stay angry with ${a.who.name} around.`);
    w.met?.(a, b, "kind");
    yield* hop(b, 14, 2);
  },
};
WITH.rock = WITH.ground;
/** What its type does to somebody next to it. A type that comes along later simply shows what it can do. */
export const habit: Habit = (w, a, b) => { const does = WITH[oneOf(a.who.types)]; return does ? does(w, a, b) : show(w, a); };

/* ---------- battles ---------- */
/** How hard its best type hits the other one: 0, 0.25, 0.5, 1, 2 or 4. */
export function bestHit(types: string[], on: string[]): { type: string; much: number } {
  return types.map((type) => { const k = TYPE_CHART[type]; return { type, much: on.reduce((n, t) => n * (k?.none?.includes(t) ? 0 : k?.strong?.includes(t) ? 2 : k?.weak?.includes(t) ? 0.5 : 1), 1) }; }).reduce((a, b) => (b.much > a.much ? b : a));
}
export function* battle(w: World, a: Critter, b: Critter, over?: (won: Critter, lost: Critter) => void): Script {
  const say = w.shout ?? w.tell, both = [a, b] as const, life = new Map(both.map((c) => [c, 1]));
  for (const c of both) c.asleep = false;
  now(a, `In a battle with ${b.who.name}`);
  now(b, `In a battle with ${a.who.name}`);
  yield* meet(w, a, b, 2.4, 110);
  say(`${a.who.name} against ${b.who.name}!`);
  for (const c of both) { w.health?.(c, 1); w.feel(c, "anger", 1); }
  w.cry(a);
  yield* wait(1.3);
  let [turn, other] = a.is.speed * some(0.85, 1.15) >= b.is.speed ? [a, b] : [b, a];
  for (let n = 0; n < 14; n++, [turn, other] = [other, turn]) {
    // Whoever has nothing to do with it turns round to look.
    for (const o of w.critters) if (!o.act && !o.asleep && o.state === "own" && o.floor === a.floor && Math.abs(o.x - a.x) < 520) { facing(o, a.x); o.busy = 1; }
    const hit = bestHit(turn.who.types, other.who.types), missed = Math.random() < 0.08, side = other.x > turn.x ? 1 : -1, home = turn.x, back = other.x;
    // With its body, where its type can't do anything.
    const much = missed ? 0 : 0.27 * Math.max(0.35, hit.much ** 0.72) * Math.min(1.5, Math.max(0.65, (turn.is.might / other.is.might) ** 0.7)) * some(0.8, 1.2);
    facing(turn, other.x);
    turn.lean = -9;
    yield* wait(0.24);
    turn.lean = 14;
    for (let t = 0; t < 0.16;) { const dt = yield; t += dt; turn.x += side * 260 * dt; }
    w.burst(turn, 10, undefined, true);
    yield* wait(0.16);
    if (missed) { say(`${other.who.name} got out of the way!`); yield* hop(other, 40); } else {
      playBook("bump");
      w.burst(other, 7, ["impact"]);
      life.set(other, Math.max(0, life.get(other)! - much));
      w.health?.(other, life.get(other)!);
      if (hit.much >= 2) say(`${turn.who.name} hits ${other.who.name}. It’s super effective!`); else if (hit.much < 1) say(`${turn.who.name} hits ${other.who.name}. It’s not very effective…`); else say(`${turn.who.name} hits ${other.who.name}.`);
      for (let t = 0; t < 0.34;) { t += yield; other.x = back + Math.sin(t * 60) * 7; other.lean = -11; }
      other.x = back;
      other.lean = 0;
    }
    for (let t = 0; t < 0.24;) { const dt = yield; t += dt; turn.x += (home - turn.x) * Math.min(1, 10 * dt); }
    turn.x = home;
    turn.lean = 0;
    yield* wait(0.62);
    if (!life.get(other)) break;
  }
  const [won, lost] = life.get(a)! >= life.get(b)! ? [a, b] : [b, a];
  over?.(won, lost);
  now(won, `Celebrating its win against ${lost.who.name}`);
  now(lost, "Catching its breath");
  w.feel(lost, "sweat", 2.4);
  say(`${won.who.name} wins the battle against ${lost.who.name}!`);
  w.cry(won);
  yield* together(hop(won, 26, 3), (function* (): Script { for (let t = 0; t < 1.6;) { t += yield; lost.tall = 0.8; } lost.tall = 1; })());
  for (const c of both) w.health?.(c, null);
  w.met?.(a, b, isLike(lost, "fierce", "proud") ? "fight" : "friendly");
  if (!isLike(lost, "fierce", "proud")) { yield* meet(w, won, lost, 1.2); w.feel(won, "heart"); w.feel(lost, "heart"); yield* hop(lost, 10, 2); }
}

/* ---------- games for more of them ---------- */
export interface Lane { left: number; right: number }
/** Whoever wins goes on, until one is left. The others watch from both ends. */
function* cup(w: World, cast: Critter[], f: Floor, lane: Lane): Script {
  const say = w.shout ?? w.tell, mid = (lane.left + lane.right) / 2, end = (i: number) => onFloor(f, cast[i], i % 2 ? lane.right - 50 - i * 22 : lane.left + 50 + i * 22);
  cast.forEach((c) => now(c, "Taking part in a tournament"));
  yield* gather(w, cast, f, lane, end);
  say(`A tournament! ${cast.length} take part.`);
  yield* wait(1);
  let left = [...cast];
  while (left.length > 1) {
    const on: Critter[] = [];
    if (left.length === 2) { say(`The final: ${left[0].who.name} against ${left[1].who.name}!`); yield* wait(1.4); }
    for (let i = 0; i + 1 < left.length; i += 2) {
      const two = [left[i], left[i + 1]];
      yield* together(...two.map((c, n) => go(w, c, onFloor(f, c, mid + (n ? 80 : -80)), 1.6)));
      yield* battle(w, two[0], two[1], (won) => on.push(won));
      yield* together(...two.map((c) => go(w, c, end(cast.indexOf(c)), 1.6)));
      two.forEach((c) => { facing(c, mid); now(c, on.includes(c) ? "Through to the next round" : "Watching the tournament"); });
    }
    // Nobody was left to fight it.
    if (left.length % 2) on.push(left[left.length - 1]);
    left = on;
  }
  const [best] = left;
  now(best, "Celebrating", "It won the tournament.");
  yield* go(w, best, onFloor(f, best, mid), 1.4);
  say(`${best.who.name} wins the tournament!`);
  w.cry(best);
  for (const c of cast) { facing(c, best.x); w.feel(c, c === best ? "star" : "note", 2.4); }
  w.burst(best, 18, ["star", "sparkle"]);
  yield* together(...cast.map((c) => hop(c, c === best ? 34 : 12, c === best ? 4 : 2)));
}
function* gather(w: World, all: Critter[], f: Floor, lane: Lane, to: (i: number) => number): Script {
  yield* together(...all.map((c, i) => (function* (): Script {
    c.asleep = false;
    if (c.floor !== f.key) yield* leap(w, c, f, onFloor(f, c, to(i)));
    yield* go(w, c, onFloor(f, c, Math.max(lane.left, Math.min(lane.right, to(i)))), 3.4, 6, 7);
  })()));
}
function* race(w: World, all: Critter[], f: Floor, lane: Lane): Script {
  const say = w.shout ?? w.tell;
  // The widest of them has room at both ends.
  const half = Math.min((lane.right - lane.left) * 0.3, Math.max(...all.map((c) => c.w)) / 2);
  lane = { left: lane.left + half, right: lane.right - half };
  all.forEach((c) => now(c, "Getting ready for the race"));
  const long = Math.max(60, lane.right - lane.left), laps = Math.max(1, Math.round(1500 / long));
  yield* gather(w, all, f, lane, (i) => lane.left + i * 9);
  all.forEach((c) => { c.dir = 1; });
  for (const word of ["Ready…", "Set…", "Go!"]) { say(word); if (word === "Go!") { playBook("on"); all.forEach((c) => w.feel(c, "star", 0.7)); } else playBook("lift"); yield* wait(word === "Go!" ? 0.1 : 0.7); }
  const runs = all.map((c) => ({ c, at: 0, pace: (112 + c.is.speed * 1.05) * some(0.88, 1.12), stop: 0, slip: some(2, 9) })), done: Critter[] = [];
  all.forEach((c) => now(c, "Running a race", `Its base Speed is ${c.is.speed}.`));
  for (let t = 0; done.length < runs.length && t < 26;) {
    const dt = yield;
    t += dt;
    for (const r of runs) {
      const { c } = r;
      if (r.at >= long * laps) continue;
      if ((r.stop -= dt) > 0) continue;
      c.asleep = false;
      // Everybody runs a race in their own way.
      if (t > r.slip) {
        r.slip = 99;
        if (isLike(c, "sleepy")) { r.stop = 1.5; c.asleep = true; w.feel(c, "sleep", 1.5); say(`${c.who.name} has fallen asleep on the way!`); continue; }
        if (isLike(c, "playful")) { r.stop = 0.4; w.feel(c, "note", 1); continue; }
        if (isLike(c, "fierce", "proud")) { r.pace *= 1.14; w.feel(c, "anger", 0.9); w.burst(c, 6); }
        if (isLike(c, "naughty")) { const near = runs.find((o) => o !== r && Math.abs(o.at - r.at) < 170 && o.at < long * laps); if (near) { near.stop = 0.9; w.feel(near.c, "surprise", 0.9); say(`${c.who.name} trips ${near.c.who.name} up!`); } }
      }
      const step = r.pace * (1 + Math.sin(t * 2.2 + c.phase) * 0.16) * dt;
      r.at = Math.min(long * laps, r.at + step);
      const lap = Math.min(laps - 1, Math.floor(r.at / long)), part = r.at - lap * long, right = lap % 2 === 0;
      c.dir = right ? 1 : -1;
      c.x = onFloor(f, c, right ? lane.left + part : lane.right - part);
      c.gone += step;
      c.going = 0.12;
      if (r.at >= long * laps) { c.asleep = false; done.push(c); if (done.length === 1) { say(`${c.who.name} wins the race!`); w.cry(c); w.burst(c, 12, ["star", "sparkle"]); playBook("catch"); } w.feel(c, done.length === 1 ? "star" : isLike(c, "fierce", "proud") ? "anger" : "sweat", 1.8); }
    }
  }
  const [first, second] = done;
  if (!first) return;
  now(first, "Celebrating its win", `Its base Speed is ${first.is.speed}.`);
  if (second) { say(`${first.who.name} wins, just ahead of ${second.who.name}.`); w.met?.(first, second, "play"); }
  yield* together(hop(first, 28, 4), wait(1.5));
}
function* tagGame(w: World, all: Critter[], f: Floor, lane: Lane): Script {
  const say = w.shout ?? w.tell, long = lane.right - lane.left;
  all.forEach((c) => now(c, "Playing tag"));
  yield* gather(w, all, f, lane, (i) => lane.left + (long * (i + 0.5)) / all.length);
  let it = oneOf(all), rest = 1.1, caught = 0, before: Critter | null = null;
  const to = new Map<Critter, { x: number; until: number }>(), mark = () => { all.forEach((c) => now(c, c === it ? "It! Trying to tag somebody" : `Running from ${it.who.name}`)); w.feel(it, "star", 30); };
  say(`Tag! ${it.who.name} is it.`);
  mark();
  for (let t = 0; t < 20;) {
    const dt = yield;
    t += dt;
    rest -= dt;
    for (const c of all) {
      let goal = c.x;
      // Not straight back to whoever it was before, if there is anybody else.
      const near = all.filter((o) => o !== it && (o !== before || all.length === 2)).sort((x, y) => Math.abs(x.x - it.x) - Math.abs(y.x - it.x))[0];
      if (c === it) goal = rest > 0 ? c.x : near.x;
      else if (Math.abs(c.x - it.x) < 230) {
        const known = to.get(c);
        // Cornered, it makes a dash for the other side, over the head of whoever is it.
        if (known && t < known.until) goal = known.x;
        else { const d = c.x > it.x ? 1 : -1, room = d > 0 ? lane.right - c.x : c.x - lane.left; goal = room > 70 ? c.x + d * 160 : it.x - d * 260; if (room <= 70) c.high = Math.max(c.high, 90); to.set(c, { x: goal, until: t + 0.7 }); }
      }
      goal = onFloor(f, c, Math.max(lane.left, Math.min(lane.right, goal)));
      const off = goal - c.x, step = Math.min(Math.abs(off), (74 + c.is.speed * 0.62) * (c === it ? 1.5 : 1.22) * dt);
      if (Math.abs(off) < 3) continue;
      c.dir = off > 0 ? 1 : -1;
      c.x += c.dir * step;
      c.gone += step;
      c.going = 0.12;
    }
    const got = rest <= 0 && all.find((o) => o !== it && (o !== before || all.length === 2) && o.high < 45 && Math.abs(o.x - it.x) < (o.w + it.w) * 0.36);
    if (got) { w.feel(it, "note", 1.2); w.met?.(it, got, "play"); before = it; it = got; caught++; rest = 1.1; playBook("boing"); w.burst(got, 6, ["star"]); say(`${got.who.name} is it now!`); mark(); }
  }
  say(caught ? `Time’s up! ${it.who.name} was it last.` : `Time’s up! Nobody let ${it.who.name} near them.`);
  all.forEach((c) => w.feel(c, c === it ? "sweat" : "note", 1.6));
  yield* together(...all.map((c) => hop(c, c === it ? 6 : 18, 2)));
}
function* hideGame(w: World, all: Critter[], f: Floor, lane: Lane): Script {
  const say = w.shout ?? w.tell, [seeker, ...others] = all, long = lane.right - lane.left, middle = lane.left + long / 2;
  now(seeker, "Counting, eyes shut");
  others.forEach((c) => now(c, `Hiding from ${seeker.who.name}`));
  yield* gather(w, [seeker], f, lane, () => middle);
  say(`${seeker.who.name} counts to ten. Hide!`);
  w.feel(seeker, "dots", 5);
  const spots = others.map((_, i) => lane.left + (long * (i + 0.5)) / others.length).sort(() => Math.random() - 0.5);
  yield* together(wait(3.2), (function* (): Script { yield* gather(w, others, f, lane, (i) => spots[i]); })());
  // Ghosts and the like don't need anything to hide behind.
  const hidden = (c: Critter) => c.is.skills?.includes("vanish") || has(c, "ghost");
  for (let t = 0; t < 0.5;) { t += yield; for (const c of others) if (hidden(c)) c.clear = Math.max(0.1, 1 - t * 1.8); else c.sunk = Math.min(0.8, t * 1.6); }
  now(seeker, "Looking for everybody");
  say("Ready or not, here it comes!");
  w.feel(seeker, "question", 1.4);
  let left = [...others], last = others[0];
  while (left.length) {
    const c = left.sort((x, y) => Math.abs(x.x - seeker.x) - Math.abs(y.x - seeker.x))[0];
    left = left.filter((o) => o !== c);
    yield* go(w, seeker, () => c.x + (seeker.x < c.x ? -1 : 1) * (c.w + seeker.w) * 0.4, 1.7, 8, 7);
    facing(seeker, c.x);
    yield* wait(some(0.4, 0.9));
    c.sunk = 0;
    c.clear = 1;
    last = c;
    now(c, `Found by ${seeker.who.name}`);
    w.feel(c, "surprise", 1.3);
    playBook("boing");
    w.burst(c, 6);
    if (left.length) say(`${seeker.who.name} found ${c.who.name}!`);
    w.met?.(seeker, c, "play");
    yield* hop(c, 36);
  }
  say(others.length > 1 ? `${last.who.name} was the last to be found. Well hidden!` : `${seeker.who.name} found ${last.who.name}!`);
  w.feel(last, "star", 1.8);
  yield* together(hop(last, 26, 3), hop(seeker, 12, 2));
}

export const GAMES = { battle: "Battle", cup: "Tournament", race: "Race", tag: "Tag", hide: "Hide and seek" } as const;
export type Game = keyof typeof GAMES;
/** Who can be asked: not in a hand, not falling. */
const free = (c: Critter) => c.state === "own" && c.sunk === 0 && c.clear === 1 && c.el?.isConnected !== false;
/** Who plays, and what: `null` when there are not enough of them. `lead` is always in it. `lane` is the part of the floor in sight. */
export function game(w: World, kind: Game, sees: (c: Critter) => boolean, lane: (f: Floor) => Lane, lead?: Critter, foe?: Critter): { cast: Critter[]; run: Script } | null {
  const all = w.critters.filter((c) => free(c) && (c === lead || sees(c))).sort(() => Math.random() - 0.5);
  if (all.length < 2 || (lead && !all.includes(lead))) return null;
  const floors = w.floors.map((f) => ({ f, wide: lane(f).right - lane(f).left, n: all.filter((c) => c.floor === f.key).length })).filter((x) => x.wide > 250);
  const f = (lead && floors.find((x) => x.f.key === lead.floor)?.f) ?? floors.sort((a, b) => b.n - a.n || b.wide - a.wide)[0]?.f;
  if (!f) return null;
  // Those on the same floor first, and those who have it in for each other.
  const near = [...all].sort((a, b) => Math.abs((w.floorOf(a)?.y ?? 0) - f.y) - Math.abs((w.floorOf(b)?.y ?? 0) - f.y));
  if (kind === "battle") {
    const a = lead ?? near[0], foes = near.filter((c) => c !== a), b = (foe && foes.includes(foe) ? foe : undefined) ?? foes.find((c) => a.is.rivals?.includes(c.who.id) || c.is.rivals?.includes(a.who.id)) ?? oneOf(foes.slice(0, 4));
    return { cast: [a, b], run: battle(w, a, b) };
  }
  const most = Math.max(2, Math.min(6, Math.round((lane(f).right - lane(f).left) / 130))), many = kind === "cup" ? (most >= 4 ? 4 : 2) : most, cast = (lead ? [lead, ...near.filter((c) => c !== lead)] : near).slice(0, many);
  return { cast, run: { cup, race, tag: tagGame, hide: hideGame }[kind](w, cast, f, lane(f)) };
}

/* ---------- tricks ---------- */
export const TRICKS = { jump: "Jump", spin: "Spin", dance: "Dance", show: "Show off", nap: "Lie down" } as const;
export type Trick = keyof typeof TRICKS;
const WILLING: Record<Nature, number> = { gentle: 0.85, playful: 0.8, calm: 0.6, hungry: 0.55, naughty: 0.5, sleepy: 0.45, shy: 0.35, fierce: 0.25, proud: 0.2 };
/** How likely it is to do as you ask. Petting and feeding it helps. */
export const willing = (c: Critter, trick: Trick) => Math.min(1, WILLING[c.is.natures[0]] + c.fond * 0.12 + (trick === "nap" && abit(c, "sleepy") ? 0.6 : 0) + (trick === "show" && isLike(c, "proud", "fierce") ? 0.4 : 0));
const WONT: Record<Nature, string> = {
  sleepy: "{n} is too tired for that.", shy: "{n} is too shy to try yet.", fierce: "{n} won’t take orders from you yet.", proud: "{n} acts as if it didn’t hear you.", gentle: "{n} doesn’t understand what you mean.",
  playful: "{n} would rather play.", hungry: "{n} wants a berry first.", naughty: "{n} does the exact opposite, and laughs.", calm: "{n} thinks about it. For a long time.",
};
export function obey(w: World, c: Critter, trick: Trick): { run: Script; line: string; did: boolean } {
  const did = Math.random() < willing(c, trick), n = c.who.name;
  if (!did) return { did, line: `${WONT[c.is.natures[0]].replace("{n}", n)} Pet it or give it a berry.`, run: (function* (): Script { now(c, "Not listening to you"); w.feel(c, isLike(c, "fierce") ? "anger" : isLike(c, "shy") ? "sweat" : "dots", 1.6); if (isLike(c, "naughty")) yield* hop(c, 10, 3); else if (isLike(c, "proud")) c.dir = c.dir === 1 ? -1 : 1; yield* wait(1.6); })() };
  const line = { jump: `${n} jumps as high as it can!`, spin: `${n} spins round and round!`, dance: `${n} dances for you!`, show: `${n} shows what it can do!`, nap: `${n} lies down.` }[trick];
  return { did, line, run: (function* (): Script {
    now(c, { jump: "Jumping", spin: "Spinning", dance: "Dancing", show: "Showing off", nap: "Lying down" }[trick], "You asked it to.");
    if (trick === "jump") yield* hop(c, 64 + c.is.speed * 0.45, 2); else if (trick === "spin") yield* spin(w, c); else if (trick === "dance") yield* perform(w, c, "dance"); else if (trick === "nap") return yield* nap(w, c, 8);
    else { w.cry(c); yield* show(w, c); yield* show(w, c); }
    w.feel(c, "heart", 1.4);
    yield* wait(0.5);
  })() };
}

/* ---------- about it ---------- */
export interface About { name: string; nature: Nature; icon: string; dex: string; mood: Mood; doing: string; why?: string; /** `null` for those who eat anything. */ loves: Berry | null; leaves: Berry | null; ties: { word: string; names: string[] }[]; heightM: number; weightKg: number | null; /** Who drew it as it walks about, and whether that is one of the pictures that lie here. */ drawn?: { by: string[]; here: boolean } }
const FACE: Record<Feeling, Mood> = { heart: "Joyous", note: "Happy", surprise: "Surprised", question: "Worried", anger: "Angry", sweat: "Worried", sleep: "Sigh", dots: "Sigh", star: "Inspired" };
/** The face it makes. */
export function moodOf(c: Critter): Mood {
  if (c.bar) return c.bar.dataset.is === "low" ? "Pain" : "Determined";
  if (c.asleep) return "Sigh";
  const feels = c.bubble?.dataset?.is as Feeling | undefined;
  if (feels) return FACE[feels];
  if (c.state === "held") return abit(c, "playful") ? "Joyous" : isLike(c, "fierce", "proud") ? "Angry" : "Surprised";
  if (c.state === "air") return c.who.flies ? "Happy" : "Shouting";
  if (c.state === "drift") return "Dizzy";
  return c.fond >= 3 ? "Happy" : "Normal";
}
export function about(c: Critter, name: (id: number) => string | undefined): About {
  const doing = c.state === "held" ? "In your hand" : c.state === "drift" ? "Floating without gravity" : c.state === "air" ? "In the air" : c.asleep ? "Sleeping" : c.doing || "Looking around";
  const all = Object.keys(BERRIES) as Berry[], nature = c.is.natures[0], names = (ids?: number[]) => (ids ?? []).flatMap((id) => name(id) ?? []).slice(0, 3);
  return {
    name: c.who.name, nature, icon: c.who.icon, dex: c.is.says, mood: moodOf(c), doing, why: c.state === "own" ? c.why : undefined, loves: all.every((b) => tasteOf(nature, b) === "loves") ? null : all.find((b) => tasteOf(nature, b) === "loves") ?? null, leaves: all.find((b) => tasteOf(nature, b) === "leaves") ?? null,
    ties: [{ word: "Gets on with", names: names(c.is.likes) }, { word: "Can’t stand", names: names(c.is.rivals) }, { word: "Hunts", names: names(c.is.hunts) }].filter((t) => t.names.length), heightM: c.who.heightM ?? c.is.heightM, weightKg: c.who.weightKg === undefined ? c.is.weightKg : c.who.weightKg,
    ...(c.pixels && { drawn: { by: c.pixels.by, here: !!c.pixels.it.own } }),
  };
}
