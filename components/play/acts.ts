// What they get up to in alive mode. Who does what with whom follows from what the Pokédex says of them (lib/characters.ts).
import { careFor } from "@/lib/care";
import { tasteOf } from "@/lib/characters";
import { playBook } from "@/lib/bookSounds";
import { TYPE_CHART } from "@/lib/typeChart";
import { habit } from "./games";
import { abit, isLike, oneOf, some, type Critter, type Floor, type Script, type Thing, type World } from "./world";

const pace = (c: Critter) => 24 + c.is.speed * 0.42;
export const facing = (c: Critter, x: number) => { if (Math.abs(x - c.x) > 3) c.dir = x > c.x ? 1 : -1; };

/** What it is up to, for whoever taps it, and the reason if there is one. */
export const now = (c: Critter, doing: string, why?: string) => { c.doing = doing; c.why = why; };

/* ---------- steps every scene is made of ---------- */
export function* wait(seconds: number): Script { for (let t = 0; t < seconds;) t += yield; }

/** Goes somewhere on its own floor. */
export function* go(w: World, c: Critter, x: number | (() => number), times = 1, near = 4, most = 9): Script {
  for (let t = 0; t < most;) {
    const f = w.floorOf(c), to = typeof x === "number" ? x : x();
    if (!f) return;
    const goal = Math.max(f.left + c.w / 2, Math.min(f.right - c.w / 2, to)), off = goal - c.x;
    if (Math.abs(off) <= near) break;
    c.dir = off > 0 ? 1 : -1;
    const dt = yield, step = Math.min(Math.abs(off), pace(c) * times * dt);
    t += dt;
    c.x += c.dir * step;
    c.gone += step;
    c.going = 0.12;
  }
}
/** A jump straight up, as high as asked. */
export function* hop(c: Critter, high = 22, times = 1): Script {
  for (let i = 0; i < times; i++) {
    const long = 0.16 + Math.sqrt(high) * 0.045, from = c.y;
    for (let t = 0; t < long;) { t += yield; const p = Math.min(1, t / long); c.y = from - Math.sin(p * Math.PI) * high; c.tall = 1 + Math.sin(p * Math.PI) * 0.08; }
    c.y = from;
    for (let t = 0; t < 0.09;) { t += yield; c.tall = 0.84; }
    c.tall = 1;
  }
}
/** To another shelf: in a leap, or on the wing. */
export function* leap(w: World, c: Critter, to: Floor, x = c.x): Script {
  const from = { x: c.x, y: c.y }, goal = Math.max(to.left + c.w / 2, Math.min(to.right - c.w / 2, x)), far = Math.hypot(goal - from.x, to.y - from.y);
  if (!c.who.flies) { for (let t = 0; t < 0.2;) { t += yield; c.tall = 0.78; } }
  c.tall = 1;
  facing(c, goal);
  c.floor = to.key;
  const long = c.who.flies ? 0.5 + far / 260 : 0.45 + far / 640, arc = c.who.flies ? 24 : Math.max(46, 70 - (to.y - from.y) * 0.1);
  for (let t = 0; t < long;) {
    t += yield;
    const p = Math.min(1, t / long), y = w.floors.find((f) => f.key === to.key)?.y ?? to.y;
    c.x = from.x + (goal - from.x) * p;
    c.y = from.y + (y - from.y) * p - Math.sin(p * Math.PI) * arc;
    if (c.who.flies) c.going = 0.1;
  }
  if (c.is.weightKg > 150 && !c.who.flies) w.thump(c);
  for (let t = 0; t < 0.12;) { t += yield; c.tall = 0.8; }
  c.tall = 1;
}
/** Everybody at once, until the last is done. */
export function* together(...all: Script[]): Script {
  let left = all;
  for (let dt = 0; ;) { left = left.filter((s) => !s.next(dt).done); if (!left.length) return; dt = yield; }
}
/** The same again and again. It takes a frame each time at the least, or it would never let go of the page. */
export function* keepAt(step: () => Script, done = () => false): Script {
  while (!done()) { yield* step(); yield; }
}
function* sink(c: Critter, to: number, seconds: number): Script {
  const from = c.sunk;
  for (let t = 0; t < seconds;) { t += yield; c.sunk = from + (to - from) * Math.min(1, t / seconds); }
}
function* fade(c: Critter, to: number, seconds: number): Script {
  const from = c.clear;
  for (let t = 0; t < seconds;) { t += yield; c.clear = from + (to - from) * Math.min(1, t / seconds); }
}
export function* meet(w: World, a: Critter, b: Critter, times = 1.2, gap = 0): Script {
  const f = w.floorOf(b);
  if (!f) return;
  if (a.floor !== b.floor) yield* leap(w, a, f, b.x + (a.x < b.x ? -1 : 1) * (a.w + b.w));
  const side = a.x < b.x ? -1 : 1, room = (a.w + b.w) * 0.44 + gap;
  // Not over the edge of the shelf.
  const s = b.x + side * room < f.left + a.w / 2 || b.x + side * room > f.right - a.w / 2 ? -side : side;
  yield* go(w, a, () => b.x + s * room, times);
  facing(a, b.x);
  facing(b, a.x);
}

/* ---------- on its own ---------- */
/** How much of a floor is taken by those who are on it. */
export const taken = (w: World, f: Floor, but?: Critter) => w.critters.reduce((sum, o) => sum + (o !== but && o.floor === f.key && o.state === "own" ? o.w : 0), 0) / Math.max(1, f.right - f.left);
/** Whether it stands in the middle of somebody else. */
export const squeezed = (w: World, c: Critter) => w.critters.some((o) => o !== c && o.floor === c.floor && o.state === "own" && Math.abs(o.x - c.x) < (o.w + c.w) * 0.26);
/** Where there is the most room, of a few places it could go. */
function roomy(w: World, c: Critter, f: Floor, far: number): number {
  const gap = (x: number) => Math.min(400, ...w.critters.filter((o) => o !== c && o.floor === f.key).map((o) => Math.abs(o.x - x) - (o.w + c.w) / 2));
  return Array.from({ length: 5 }, () => Math.max(f.left + c.w / 2, Math.min(f.right - c.w / 2, c.x + some(-far, far)))).reduce((a, b) => (gap(b) > gap(a) ? b : a));
}
export function* wander(w: World, c: Critter): Script {
  now(c, "Walking about");
  const f = w.floorOf(c);
  if (!f) return;
  yield* go(w, c, roomy(w, c, f, squeezed(w, c) ? 620 : 320), isLike(c, "sleepy", "calm") ? 0.65 : 1);
  yield* wait(some(0.3, isLike(c, "playful") ? 0.9 : 2.2));
}
function* lookRound(w: World, c: Critter): Script {
  now(c, "Looking around");
  for (let i = 0; i < 3; i++) { yield* wait(some(0.4, 1)); c.dir = c.dir === 1 ? -1 : 1; }
  if (Math.random() < 0.4) w.feel(c, "question");
  yield* wait(0.8);
}
export function* nap(w: World, c: Critter, long = some(9, 20)): Script {
  now(c, "Sleeping", isLike(c, "sleepy") ? "It is always sleepy." : w.night ? "It is late." : undefined);
  c.aim = 0;
  w.feel(c, "dots", 0.9);
  yield* wait(1);
  c.asleep = true;
  w.feel(c, "sleep", long);
  for (let t = 0; t < long;) { t += yield; c.tall = 0.87 + Math.sin(t * 1.9) * 0.03; }
  yield* wakeUp(w, c);
}
function* wakeUp(w: World, c: Critter): Script {
  c.asleep = false;
  c.tall = 1.1;
  yield* wait(0.25);
  c.tall = 1;
  yield* lookRound(w, c);
}
function* zoom(w: World, c: Critter): Script {
  now(c, "Running for the fun of it", "It is full of energy.");
  const f = w.floorOf(c);
  if (!f) return;
  w.feel(c, "star");
  yield* hop(c, 14, 2);
  for (let i = 0; i < 3; i++) yield* go(w, c, c.x + (i % 2 ? -1 : 1) * some(170, 300), 3);
  yield* hop(c, 26);
}
export function* pose(w: World, c: Critter): Script {
  now(c, "Showing how good it looks");
  for (let t = 0; t < 0.4;) { t += yield; c.tall = 1 + t * 0.35; }
  w.burst(c, 9, ["sparkle"]);
  yield* wait(1.3);
  c.dir = c.dir === 1 ? -1 : 1;
  w.burst(c, 5, ["sparkle"]);
  yield* wait(1);
  c.tall = 1;
}
/** What it is known for: fire, bubbles, leaves, whatever is its own. */
export function* show(w: World, c: Critter): Script {
  now(c, "Showing what it can do");
  c.lean = -9;
  yield* wait(0.45);
  c.lean = 13;
  for (let i = 0; i < 5; i++) { w.burst(c, 4, undefined, true); yield* wait(0.1); }
  c.lean = 0;
  yield* wait(0.7);
}
function* peek(w: World, c: Critter): Script {
  now(c, "Hiding", "It is shy.");
  yield* sink(c, 0.72, 0.35);
  yield* wait(some(1.2, 3));
  yield* sink(c, 0.5, 0.3);
  c.dir = c.dir === 1 ? -1 : 1;
  yield* wait(1);
  if (Math.hypot(w.pointer.x - c.x, w.pointer.y - c.y) < 150) { yield* sink(c, 0.8, 0.12); yield* wait(1.6); }
  yield* sink(c, 0, 0.4);
}
function* dig(w: World, c: Critter): Script {
  now(c, "Digging a tunnel", "The Pokédex says it digs.");
  for (let i = 0; i < 4; i++) { c.lean = i % 2 ? 7 : -7; w.burst(c, 3, ["rock"]); yield* wait(0.12); }
  c.lean = 0;
  yield* sink(c, 1, 0.45);
  yield* wait(some(0.7, 1.5));
  const f = w.floorOf(c);
  if (f) c.x = some(f.left + c.w / 2, Math.max(f.left + c.w / 2 + 1, f.right - c.w / 2));
  w.burst(c, 8, ["rock"]);
  c.sunk = 0;
  yield* hop(c, 34);
}
function* vanish(w: World, c: Critter): Script {
  now(c, "Vanishing", "The Pokédex says it can.");
  w.burst(c, 5);
  yield* fade(c, 0, 0.35);
  yield* wait(some(0.5, 1.3));
  const f = oneOf(w.floors);
  if (f) { c.floor = f.key; c.y = f.y; c.x = some(f.left + c.w / 2, Math.max(f.left + c.w / 2 + 1, f.right - c.w / 2)); }
  yield* fade(c, 1, 0.3);
  w.burst(c, 5);
  // Turning up right beside somebody is half the fun.
  const near = w.critters.find((o) => o !== c && o.floor === c.floor && !o.act && Math.abs(o.x - c.x) < 130);
  if (near) { facing(c, near.x); w.feel(near, "surprise"); yield* hop(near, 26); }
  yield* wait(0.5);
}
export function* spin(w: World, c: Critter): Script {
  now(c, "Spinning round and round");
  for (let i = 0; i < 12; i++) { c.dir = c.dir === 1 ? -1 : 1; yield* wait(0.075); }
  w.feel(c, "star");
  yield* wait(0.6);
}
/** Those close by turn round for it, and join in. */
export function* perform(w: World, c: Critter, how: "sing" | "dance"): Script {
  now(c, how === "sing" ? "Singing" : "Dancing", "The Pokédex says it does.");
  const crowd = w.critters.filter((o) => o !== c && !o.asleep && (!o.act || o.act.idle) && onFeet(w, o) && o.sunk === 0 && o.state === "own" && Math.abs(o.x - c.x) < 420 && Math.abs(o.y - c.y) < 30).slice(0, 5);
  crowd.forEach((o) => { w.free(o); o.busy = 5; facing(o, c.x); });
  if (crowd.length) w.tell(how === "sing" ? `${c.who.name} sings, and everyone listens.` : `${c.who.name} starts to dance!`);
  if (how === "sing") w.cry(c);
  for (let i = 0; i < 4; i++) {
    w.feel(c, "note", 0.8);
    w.burst(c, 3, ["note"]);
    yield* together(hop(c, 12, 2), (function* () { c.lean = i % 2 ? 8 : -8; if (how === "dance") c.dir = c.dir === 1 ? -1 : 1; yield; })(),
      ...crowd.filter((o) => !o.act && o.state === "own").map((o) => (function* () { yield* wait(0.1 + Math.random() * 0.12); if (!o.act && o.state === "own") yield* hop(o, isLike(o, "playful") ? 18 : 7); })()));
    yield* wait(0.16);
  }
  c.lean = 0;
  for (const o of crowd) if (!o.act && o.state === "own") {
    // A lullaby does its work.
    if (how === "sing" && isLike(c, "sleepy")) o.pokes = -1;
    w.feel(o, how === "sing" && isLike(c, "sleepy") ? "sleep" : isLike(o, "proud") ? "dots" : "heart");
  }
  yield* wait(0.8);
}

/* ---------- berries and toys ---------- */
export function* goEat(w: World, c: Critter, berry: Thing): Script {
  now(c, "After a berry", abit(c, "hungry") ? "It is always hungry." : undefined);
  w.feel(c, abit(c, "hungry") ? "star" : "surprise", 0.7);
  if (isLike(c, "shy")) yield* wait(1.2);
  const f = w.floors.find((x) => x.key === berry.floor);
  if (f && c.floor !== f.key) yield* leap(w, c, f, berry.x);
  yield* go(w, c, () => berry.x - (c.x < berry.x ? 1 : -1) * c.w * 0.36, abit(c, "hungry") ? 3 : isLike(c, "shy") ? 0.8 : 1.9, 8);
  if (berry.state !== "rest" || !w.things.includes(berry) || berry.bites > 0 || Math.abs(berry.x - c.x) > c.w) {
    // Somebody was there first.
    w.feel(c, isLike(c, "fierce") ? "anger" : "sweat");
    yield* wait(1);
    return;
  }
  facing(c, berry.x);
  const taste = berry.berry ? tasteOf(c.is.natures[0], berry.berry) : "likes", other = w.critters.find((o) => o !== c && o.floor === c.floor && !o.act && o.state === "own" && Math.abs(o.x - c.x) < 170);
  berry.bites = 1;
  if (isLike(c, "gentle") && other && !berry.magic) {
    // There is enough for two.
    berry.bites = 0;
    w.feel(c, "heart");
    other.busy = 3;
    w.tell(`${c.who.name} leaves the berry for ${other.who.name}.`);
    yield* go(w, c, c.x - (berry.x > c.x ? 1 : -1) * 60, 1);
    facing(c, berry.x);
    yield* go(w, other, () => berry.x - (other.x < berry.x ? 1 : -1) * other.w * 0.36, 1.6, 8);
    if (w.things.includes(berry)) yield* chew(w, other, berry);
    w.feel(other, "heart");
    yield* hop(other, 14, 2);
    return;
  }
  yield* chew(w, c, berry);
  if (berry.magic) { yield* wait(1.4); yield* hop(c, 20, 2); return; }
  if (taste === "leaves") {
    w.feel(c, "sweat");
    c.lean = -10;
    w.tell(`${c.who.name} pulls a face. Too ${{ cheri: "spicy", chesto: "dry", pecha: "sweet", rawst: "bitter", aspear: "sour" }[berry.berry!]}!`);
    yield* wait(1.2);
    c.lean = 0;
  } else {
    c.fond += taste === "loves" ? 2 : 1;
    careFor(c.el?.dataset.key ?? c.key, "fed");
    w.feel(c, "heart", 1.6);
    if (taste === "loves") { w.burst(c, 6, ["heart"]); w.tell(`${c.who.name} loves that berry!`); yield* hop(c, 24, 3); } else yield* hop(c, 12);
  }
}
function* chew(w: World, c: Critter, berry: Thing): Script {
  for (berry.bites = 1; berry.bites <= 3; berry.bites++) { c.lean = 12; playBook("munch"); yield* wait(0.16); c.lean = 0; yield* wait(0.24); }
  w.remove(berry);
  w.ate?.(c, berry);
}
export function* kick(w: World, c: Critter, toy: Thing): Script {
  now(c, "Playing with the toy");
  w.feel(c, "surprise", 0.6);
  for (let i = 0; i < 3 && w.things.includes(toy); i++) {
    const f = w.floors.find((x) => x.key === toy.floor);
    if (toy.state === "held" || !f) return;
    if (c.floor !== f.key) yield* leap(w, c, f, toy.x);
    yield* go(w, c, () => toy.x, 2.6, c.w * 0.4 + 8, 4);
    if ((toy.state as Thing["state"]) === "held" || Math.abs(toy.x - c.x) > c.w * 0.5 + 24) return;
    toy.vx = (toy.x > c.x ? 1 : -1) * some(190, 380);
    toy.vy = -some(150, 380);
    toy.state = "air";
    playBook("boing");
    yield* hop(c, 16);
    yield* wait(0.25);
  }
  w.feel(c, "note");
  yield* hop(c, 18, 2);
}

/* ---------- with one another ---------- */
function* greet(w: World, a: Critter, b: Critter): Script {
  now(a, `Saying hello to ${b.who.name}`, a.is.likes?.includes(b.who.id) ? "The Pokédex says they get on." : undefined);
  now(b, `Meeting ${a.who.name}`);
  yield* meet(w, a, b);
  if (isLike(b, "proud") && !isLike(a, "proud")) {
    yield* hop(a, 12, 2);
    b.dir = a.x < b.x ? 1 : -1;
    w.feel(b, "dots", 1.6);
    w.tell(`${b.who.name} is too proud to say hello to ${a.who.name}.`);
    yield* wait(1.1);
    w.feel(a, "sweat");
    return yield* wait(1);
  }
  yield* hop(a, 13);
  w.feel(a, "note");
  yield* hop(b, 13);
  w.feel(b, Math.random() < 0.5 ? "note" : "heart");
  yield* together(hop(a, 10, 2), hop(b, 10, 2));
  w.met?.(a, b, "friendly");
  yield* wait(0.6);
}
function* duel(w: World, a: Critter, b: Critter, sworn: boolean): Script {
  now(a, `Fighting ${b.who.name}`, sworn ? "The Pokédex calls them rivals." : undefined);
  now(b, `Fighting ${a.who.name}`, a.why);
  yield* meet(w, a, b, 2, 54);
  w.feel(a, "anger", 1.2);
  w.feel(b, "anger", 1.2);
  w.cry(a);
  w.tell(sworn ? `${a.who.name} and ${b.who.name} can’t stand each other!` : `${a.who.name} challenges ${b.who.name}!`);
  a.lean = b.lean = 8;
  yield* wait(0.9);
  const home = [a.x, b.x], side = a.x < b.x ? 1 : -1;
  for (let i = 0; i < 3; i++) {
    for (let t = 0; t < 0.13;) { const dt = yield; t += dt; a.x += side * 230 * dt; b.x -= side * 230 * dt; }
    w.burst(i % 2 ? a : b, 5, ["impact"], true);
    playBook("bump");
    for (let t = 0; t < 0.22;) { const dt = yield; t += dt; a.x += (home[0] - a.x) * 9 * dt; b.x += (home[1] - b.x) * 9 * dt; }
    yield* wait(0.15);
  }
  a.lean = b.lean = 0;
  const strong = (x: Critter, y: Critter) => x.is.might * some(0.6, 1.4) * (x.who.types.some((t) => y.who.types.some((o) => TYPE_CHART[t]?.strong?.includes(o))) ? 1.35 : 1);
  const [won, lost] = strong(a, b) > strong(b, a) ? [a, b] : [b, a];
  w.feel(lost, "sweat", 2);
  w.met?.(a, b, "fight");
  yield* together(go(w, lost, lost.x + (lost.x > won.x ? 1 : -1) * 260, 2.6), (function* () { yield* wait(0.3); w.feel(won, "star", 1.5); yield* hop(won, 24, 2); yield* pose(w, won); })());
}
function* chase(w: World, a: Critter, b: Critter, dinner: boolean): Script {
  now(a, `Chasing ${b.who.name}`, dinner ? "The Pokédex says it hunts it." : "Only for fun.");
  now(b, `Running from ${a.who.name}`, a.why);
  facing(a, b.x);
  w.feel(a, dinner ? "star" : "note");
  yield* wait(0.5);
  w.feel(b, "surprise");
  yield* hop(b, 24);
  if (dinner) w.tell(`${a.who.name} is after ${b.who.name}! Run!`);
  const away = () => { const f = w.floorOf(b); if (!f) return b.x; const d = b.x > a.x ? 1 : -1, x = b.x + d * 200; return x > f.right - b.w ? f.left : x < f.left + b.w ? f.right : x; };
  const f = w.floorOf(b);
  if (f && a.floor !== b.floor) yield* leap(w, a, f, b.x);
  // Up and down the shelf, and at the end onto another one.
  let until = 3.4;
  const run = keepAt(() => go(w, b, away(), 2.5, 8, 1.6)), after = keepAt(() => go(w, a, () => b.x, 2.4, (a.w + b.w) * 0.42, 1));
  for (let dt = 0; until > 0;) { run.next(dt); after.next(dt); dt = yield; until -= dt; }
  const next = w.floors.filter((x) => x.key !== b.floor && Math.abs(x.y - b.y) < 420), to = next.length ? oneOf(next) : null;
  if (to) yield* leap(w, b, to, b.x);
  w.met?.(a, b, dinner ? "hunt" : "play");
  if (dinner) { w.feel(a, "dots", 1.5); w.feel(b, "sweat", 1.5); } else { w.feel(a, "note"); w.feel(b, "heart"); yield* together(hop(a, 16, 2), hop(b, 16, 2)); }
  yield* wait(1);
}
export function* prank(w: World, a: Critter, b: Critter): Script {
  now(a, `Playing a trick on ${b.who.name}`, "It is up to no good.");
  // On tiptoe, from behind.
  const slept = b.asleep;
  b.dir = a.x < b.x ? 1 : -1;
  const f = w.floorOf(b);
  if (f && a.floor !== b.floor) yield* leap(w, a, f, b.x - b.dir * 150);
  yield* go(w, a, () => b.x - b.dir * (a.w + b.w) * 0.42, 0.75);
  w.feel(a, "dots", 0.7);
  yield* wait(0.8);
  w.cry(a);
  yield* hop(a, 30);
  b.asleep = false;
  w.feel(b, "surprise");
  yield* hop(b, 46);
  w.tell(slept ? `${a.who.name} woke ${b.who.name} up. On purpose.` : `${a.who.name} played a trick on ${b.who.name}!`);
  b.dir = a.x < b.x ? -1 : 1;
  w.met?.(a, b, "mean");
  w.feel(a, "note", 1.4);
  if (abit(b, "fierce", "proud", "sleepy")) { w.feel(b, "anger", 1.3); yield* wait(0.5); yield* chase(w, b, a, false); } else { yield* together(hop(a, 10, 3), wait(0.8)); w.feel(b, "sweat"); yield* wait(0.8); }
}
function* comfort(w: World, a: Critter, b: Critter): Script {
  now(a, `Being kind to ${b.who.name}`, "It has a gentle nature.");
  yield* meet(w, a, b, 0.8, -8);
  yield* wait(0.4);
  a.lean = 7;
  w.feel(a, "heart", 1.6);
  w.tell(b.asleep ? `${a.who.name} lies down next to ${b.who.name}.` : `${a.who.name} is being kind to ${b.who.name}.`);
  yield* wait(1.2);
  a.lean = 0;
  w.met?.(a, b, "kind");
  if (!b.asleep) { w.feel(b, "heart", 1.6); yield* hop(b, 12, 2); } else yield* nap(w, a, 7);
}
/** The little ones behind the big one, there and back. */
function* parade(w: World, line: Critter[]): Script {
  const [head, ...rest] = line;
  for (const c of rest) { c.busy = 2; const f = w.floorOf(head); if (f && c.floor !== f.key) yield* leap(w, c, f, head.x - head.dir * 80); }
  now(head, "Out for a walk with its family");
  rest.forEach((c) => now(c, `Walking behind ${head.who.name}`, "They are family."));
  w.feel(head, "heart");
  w.tell(rest.length > 1 ? `The whole family is out for a walk behind ${head.who.name}.` : `${rest[0].who.name} walks behind ${head.who.name}.`);
  yield* together(...rest.map((c) => hop(c, 14, 2)));
  const f = w.floorOf(head);
  if (!f) return;
  for (const x of [head.x > (f.left + f.right) / 2 ? f.left : f.right, (f.left + f.right) / 2]) {
    let there = false;
    const lead = (function* (): Script { yield* go(w, head, x, 1.1, 6, 6); there = true; })();
    yield* together(lead, ...rest.map((c, i) => { const before = i ? rest[i - 1] : head; return keepAt(() => go(w, c, () => before.x - before.dir * (before.w + c.w) * 0.46, 1.7, 7, 0.4), () => there); }));
  }
  line.forEach((c) => w.feel(c, "heart"));
  rest.forEach((c) => w.met?.(head, c, "friendly"));
  yield* wait(1);
}
function* scare(w: World, a: Critter, b: Critter): Script {
  now(a, `Scaring ${b.who.name}`, "It has a fierce nature.");
  now(b, `Hiding from ${a.who.name}`, "It is shy.");
  facing(a, b.x);
  w.feel(a, "anger");
  a.lean = 9;
  w.feel(b, "sweat", 1.6);
  yield* wait(0.7);
  a.lean = 0;
  w.tell(`${b.who.name} hides from ${a.who.name}.`);
  w.met?.(a, b, "mean");
  yield* go(w, b, b.x + (b.x > a.x ? 1 : -1) * 260, 2.6);
  yield* peek(w, b);
}
/** Two of a kind make something of it together. */
function* duet(w: World, a: Critter, b: Critter): Script {
  now(a, `Showing off with ${b.who.name}`, "They are of the same type.");
  now(b, `Showing off with ${a.who.name}`, a.why);
  yield* meet(w, a, b, 1.2, 40);
  for (let i = 0; i < 3; i++) { w.burst(a, 4, undefined, true); w.burst(b, 4, undefined, true); yield* together(hop(a, 16), hop(b, 16)); yield* wait(0.12); }
  w.feel(a, "star");
  w.feel(b, "star");
  w.met?.(a, b, "friendly");
  yield* wait(0.8);
}

/* ---------- who does what ---------- */
export function pick(options: [number, () => Script | null][]): Script | null {
  let roll = Math.random() * options.reduce((sum, [n]) => sum + n, 0);
  for (const [n, make] of options) if ((roll -= n) < 0) return make();
  return null;
}
/** What it would do with somebody close by: the scene, and everyone it takes. */
const onFeet = (w: World, c: Critter) => Math.abs((w.floorOf(c)?.y ?? -99) - c.y) < 2;
export function scene(w: World, a: Critter): { cast: Critter[]; run: Script } | null {
  const free = w.critters.filter((b) => b !== a && b.state === "own" && b.sunk === 0 && b.clear === 1 && onFeet(w, b) && b.follows <= 0 && (!b.act || b.act.idle || b.asleep) && Math.abs(b.y - a.y) < 420 && Math.abs(b.x - a.x) < 620);
  const awake = free.filter((b) => !b.asleep), near = awake.filter((b) => b.floor === a.floor);
  const tie = (list?: number[]) => awake.find((b) => list?.includes(b.who.id));
  const rival = tie(a.is.rivals) ?? awake.find((b) => b.is.rivals?.includes(a.who.id));
  if (rival && Math.random() < 0.7) return { cast: [a, rival], run: duel(w, a, rival, true) };
  const prey = tie(a.is.hunts);
  if (prey && Math.random() < 0.6) return { cast: [a, prey], run: chase(w, a, prey, true) };
  const kin = awake.filter((b) => b.is.family === a.is.family).slice(0, 3);
  if (kin.length && Math.random() < 0.28) { const line = [a, ...kin].sort((x, y) => y.h - x.h); return { cast: line, run: parade(w, line) }; }
  // What has been between them before counts for more than what the Pokédex says.
  const known = w.bond && awake.map((b) => ({ b, bond: w.bond!(a, b) })).filter(({ bond }) => Math.abs(bond) >= 4);
  if (known?.length && Math.random() < 0.5) { const { b, bond } = oneOf(known); return { cast: [a, b], run: bond > 0 ? (Math.random() < 0.5 ? greet(w, a, b) : chase(w, a, b, false)) : duel(w, a, b, false) }; }
  const friend = tie(a.is.likes);
  if (friend && Math.random() < 0.6) return { cast: [a, friend], run: greet(w, a, friend) };
  const sleeper = free.find((b) => b.asleep);
  if (sleeper && abit(a, "naughty") && Math.random() < 0.7) return { cast: [a, sleeper], run: prank(w, a, sleeper) };
  if (sleeper && isLike(a, "gentle") && Math.random() < 0.4) return { cast: [a], run: comfort(w, a, sleeper) };
  const b = near.length ? oneOf(near) : Math.random() < 0.3 && awake.length ? oneOf(awake) : null;
  if (!b) return null;
  const two = (run: Script) => ({ cast: [a, b], run });
  // What their types do to each other.
  if (Math.random() < 0.38) return two(habit(w, a, b));
  if (abit(a, "naughty") && Math.random() < 0.5) return two(prank(w, a, b));
  if (isLike(a, "fierce") && isLike(b, "shy")) return two(scare(w, a, b));
  if (isLike(a, "fierce") && isLike(b, "fierce", "proud") && Math.random() < 0.6) return two(duel(w, a, b, false));
  if (isLike(a, "gentle") && isLike(b, "shy")) return two(comfort(w, a, b));
  if (abit(a, "playful") && abit(b, "playful", "naughty") && Math.random() < 0.6) return two(chase(w, a, b, false));
  if (a.who.types[0] === b.who.types[0] && Math.random() < 0.5) return two(duet(w, a, b));
  if (isLike(a, "shy", "proud", "calm") && Math.random() < 0.6) return null;
  return two(greet(w, a, b));
}
export function alone(w: World, c: Critter): Script {
  const f = w.floorOf(c), has = (s: string) => c.is.skills?.includes(s as never), i = w.floors.indexOf(f!), next = [w.floors[i - 1], w.floors[i + 1]].filter((x) => x && taken(w, x) + c.w / (x.right - x.left) < 0.62);
  // Sung to sleep.
  if (c.pokes < 0) { c.pokes = 0; return nap(w, c); }
  return pick([
    [3, () => wander(w, c)], [1, () => lookRound(w, c)], [0.9, () => show(w, c)],
    [(isLike(c, "sleepy") ? 3.5 : abit(c, "sleepy") ? 1 : 0.15) * (w.night ? 3 : 1), () => nap(w, c)],
    [isLike(c, "playful") ? 1.6 : abit(c, "playful") ? 0.5 : 0, () => zoom(w, c)],
    [isLike(c, "proud") ? 2 : 0, () => pose(w, c)], [isLike(c, "shy") && !c.who.flies ? 2 : 0, () => peek(w, c)],
    [has("sing") ? 1.6 : 0, () => perform(w, c, "sing")], [has("dance") ? 1.6 : 0, () => perform(w, c, "dance")],
    [has("dig") && !c.who.flies ? 1.4 : 0, () => dig(w, c)], [has("vanish") ? 1.4 : 0, () => vanish(w, c)], [has("spin") ? 0.8 : 0, () => spin(w, c)],
    [next.length ? (c.who.flies ? 1.6 : isLike(c, "sleepy", "calm") ? 0.2 : 0.8) : 0, () => { const to = oneOf(next); return leap(w, c, to, c.x + some(-160, 160)); }],
  ]) ?? wander(w, c);
}
/** After it has been thrown, scared or shaken. */
export function* comeRound(w: World, c: Critter, thrown: boolean): Script {
  if (thrown && abit(c, "playful", "naughty")) { w.feel(c, "star"); yield* hop(c, 20, 2); w.feel(c, "note"); return; }
  c.lean = 0;
  for (let i = 0; i < 4; i++) { c.lean = i % 2 ? 9 : -9; yield* wait(0.13); }
  c.lean = 0;
  w.feel(c, isLike(c, "fierce", "proud") ? "anger" : isLike(c, "calm") ? "dots" : "sweat");
  yield* wait(1);
}
/** What it does when it is petted. */
export function* petted(w: World, c: Critter): Script {
  now(c, "Being petted");
  const slept = c.asleep;
  c.asleep = false;
  facing(c, w.pointer.x);
  if (slept) {
    w.feel(c, "surprise");
    yield* hop(c, 18);
    if (isLike(c, "sleepy")) { w.feel(c, "dots"); yield* wait(0.8); return yield* nap(w, c); }
    if (abit(c, "fierce")) { w.feel(c, "anger"); return yield* wait(1); }
    return yield* lookRound(w, c);
  }
  if (c.fond < 3 && isLike(c, "shy")) { w.feel(c, "sweat"); yield* go(w, c, c.x + (w.pointer.x > c.x ? -1 : 1) * 110, 2.2); facing(c, w.pointer.x); return yield* wait(1); }
  if (c.fond < 3 && isLike(c, "fierce")) { w.feel(c, "anger"); c.lean = 10; yield* wait(0.3); c.lean = 0; w.burst(c, 6, undefined, true); return yield* wait(0.8); }
  if (c.fond < 3 && isLike(c, "proud")) { c.dir = w.pointer.x > c.x ? -1 : 1; w.feel(c, "dots"); return yield* wait(1.2); }
  w.feel(c, "heart", 1.4);
  if (c.fond >= 5) w.burst(c, 5, ["heart"]);
  yield* hop(c, isLike(c, "sleepy", "calm") ? 9 : 22, isLike(c, "playful") ? 3 : 1);
  yield* wait(0.5);
}
/** Friends now: it stays close to the pointer for a while. */
export function* tag(w: World, c: Critter): Script {
  now(c, "Following you", "It likes you.");
  while (c.follows > 0) {
    if (w.pointer.near && Math.abs(w.pointer.x - c.x) > c.w * 0.7) yield* go(w, c, () => w.pointer.x, 2, c.w * 0.5, 1);
    facing(c, w.pointer.x);
    const dt = yield;
    c.follows -= Math.max(dt, 0.016);
  }
}
/** Out of its own picture: small and bright at first, then a leap down onto the shelf in front of it. */
export function* emerge(w: World, c: Critter, from: { x: number; y: number }, wait: number, out: () => void): Script {
  const f = w.floorOf(c), up = Math.max(0, (f?.y ?? c.y) - from.y - c.h / 2);
  const stay = (high: number) => { c.aim = c.high = high; };
  c.x = from.x;
  for (let t = 0; t < wait;) { c.clear = 0; stay(up); t += yield; }
  c.clear = 1;
  out();
  for (let t = 0; t < 0.52;) { stay(up); c.lean = Math.sin(t * 30) * 5; t += yield; }
  c.lean = 0;
  const to = f ? Math.max(f.left + c.w / 2, Math.min(f.right - c.w / 2, c.x + some(-60, 60))) : c.x, start = c.x, long = 0.34 + up / 900;
  facing(c, to);
  for (let t = 0; t < long;) { t += yield; const p = Math.min(1, t / long); c.x = start + (to - start) * p; stay(up * (1 - p * p) + Math.sin(p * Math.PI) * 46); c.tall = 1.06; }
  stay(0);
  w.burst(c, 5);
  for (let t = 0; t < 0.14;) { t += yield; c.tall = 0.78; }
  c.tall = 1;
  if (c.who.flies) { c.aim = some(20, 62); return; }
  yield* hop(c, abit(c, "playful", "fierce") ? 26 : 12);
}
/** `at` is the middle of its picture, or beyond the edge of the window when that is out of sight. */
export function* home(w: World, c: Critter, at: { x: number; y: number } | null): Script {
  c.asleep = false;
  if (!at) { yield* sink(c, 1, 0.22); return; }
  const from = { x: c.x, y: c.y - c.high }, to = { x: at.x, y: at.y + c.h / 2 }, long = 0.4 + Math.min(700, Math.hypot(to.x - from.x, to.y - from.y)) / 1100;
  c.aim = c.high = 0;
  c.y = from.y;
  facing(c, to.x);
  for (let t = 0; t < 0.14;) { t += yield; c.tall = 0.8; }
  c.tall = 1;
  for (let t = 0; t < long;) { t += yield; const p = Math.min(1, t / long); c.x = from.x + (to.x - from.x) * p; c.y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 70; }
}
