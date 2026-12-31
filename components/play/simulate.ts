// The Simulation: a wide place where the Pokémon you put there live by themselves, with real physics under it. What they do
// with each other is in acts.ts. On its feet somebody walks by itself; thrown, hit or falling it is a body like any other.
import { careFor } from "@/lib/care";
import { Bodies, Body, Composite, Constraint, Engine, Events, Sleeping, Vector } from "matter-js";
import { drawBit, type Bit } from "@/components/WorldAir";
import { playBook, playHit } from "@/lib/bookSounds";
import { lineFor } from "@/lib/characterLines";
import { tasteOf, type Berry, type Character } from "@/lib/characters";
import { itemIconUrl } from "@/lib/itemIcons";
import type { Mood as Look } from "@/lib/portraits";
import { menuIcon } from "@/lib/menuIcons";
import { BOND, bondName, MOST, pair, PROPS, PULLS, weatherLine, weatherSuits, type Block, type Hour, type PropKind, type Pull, type Resident, type Visit, type Weather } from "@/lib/simulation";
import { comeRound, home, nap, petted } from "./acts";
import { playCry } from "./cries";
import { dress, drawCritter, feel, health, measure, newCritter, sparksOn } from "./critters";
import { director } from "./director";
import { about, battle, game, moodOf, obey, type About, type Game, type Trick } from "./games";
import styles from "./Play.module.css";
import own from "./Simulate.module.css";
import { abit, isLike, oneOf, some, type Critter, type Floor, type Lively, type Magic, type Script, type Thing, type World } from "./world";

export type Item = Berry | "toy" | Magic | "voltorb";
export interface Status { uid: string; key: string; food: number; rest: number; joy: number; friends: { uid: string; name: string; icon: string; word: string }[]; about: About }
export const BUILDS = { tower: "Tower", pins: "Bowling", bridge: "Bridge" } as const;
export type Build = keyof typeof BUILDS;
export interface Guest { uid: string; key: string; name: string; icon: string }
export type Picked = { uid: string } | { block: number; name: string } | null;
export interface Simulation {
  add: (key: string, at?: { x: number; y: number }) => boolean; item: (what: Item, at?: { x: number; y: number }) => void; block: (kind: PropKind, at?: { x: number; y: number }) => void; build: (what: Build) => void;
  /** All blocks gone, or one. */
  sweep: (one?: number) => void; flute: () => void; /** Has them play something, `who` among them. */ play: (what: Game, who?: string, foe?: string) => void; ask: (who: string, what: Trick) => void; shake: () => void; weather: (w: Weather) => void; hour: (h: Hour) => void; pull: (p: Pull) => void; speed: (n: number) => void;
  follow: (uid: string | null) => void; status: (uid: string) => Status | null; leave: (uid: string) => void; restore: (from: Pick<Visit, "who" | "blocks" | "bonds">) => void; empty: () => void; visit: () => Pick<Visit, "who" | "blocks" | "bonds">; stop: () => void;
}
export interface Face { uid: string; key: string; icon: string; mood: Look }
interface Told { say: (line: string, face?: Face) => void; note: (line: string) => void; here: (who: Guest[]) => void; pick: (what: Picked) => void }
interface Prop { id: number; kind: PropKind | "voltorb"; body: Body; el: HTMLElement; w: number; h: number; fuse: number; hold: boolean }
type Mood = Pick<Resident, "food" | "rest" | "joy">;

const MOST_PROPS = 40, STEP = 1000 / 60, WALL = 500, FASTEST = 40;
const heft = (c: Critter) => Math.max(0, Math.min(1, Math.log10(Math.max(0.5, c.is.weightKg)) / 2.7));

export function startSimulation(stage: HTMLElement, look: { back: HTMLElement; stageName: string }, find: (key: string) => (Lively & { next?: string[] }) | undefined, characters: Record<string, Character>, from: Visit, told: Told): Simulation {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, small = innerWidth < 760, scale = small ? 0.82 : 1.12;
  const W = Math.round(small ? Math.max(1050, innerWidth * 2.6) : Math.max(1700, innerWidth * 1.7));
  let H = innerHeight;
  // Things are to scale with whoever plays with them. Their top is seen from above, so what stands on one covers that.
  const near = scale * 0.82, sizeOf = (kind: PropKind): [number, number] => { const { at, size, lap = 0 } = PROPS[kind]; return [at[2] * size * near, at[3] * size * near * (1 - lap)]; };
  const under = small ? 152 : 112, top = () => (small ? 64 : 70);
  let ground = H - under;

  const layer = document.createElement("div"), air = document.createElement("canvas"), sparks = sparksOn(air);
  layer.className = own.layer;
  layer.ariaHidden = air.ariaHidden = "true";
  air.className = styles.sparks;
  stage.append(layer, air);

  /* ---------- the world under it ---------- */
  const engine = Engine.create({ enableSleeping: false, positionIterations: 8, velocityIterations: 6 });
  let pull: Pull = from.pull;
  engine.gravity.scale = 0.0017 * PULLS[pull];
  const still = { isStatic: true, friction: 0.8 };
  const floor = Bodies.rectangle(W / 2, ground + WALL / 2, W * 2, WALL, still);
  Composite.add(engine.world, [floor, Bodies.rectangle(-WALL / 2, 0, WALL, 9000, still), Bodies.rectangle(W + WALL / 2, 0, WALL, 9000, still), Bodies.rectangle(W / 2, -900, W * 2, WALL, still)]);
  const bodies = new Map<Critter | Thing, Body>(), whose = new Map<number, Critter | Thing | Prop>(), idle = new Map<object, number>(), was = new Map<Thing, Thing["state"]>();
  let props: Prop[] = [], count = 0;
  const bouncy = (p: Prop) => p.kind !== "voltorb" && !!PROPS[p.kind].spring;
  const isCritter = (o: Critter | Thing | Prop): o is Critter => "who" in o, isThing = (o: Critter | Thing | Prop): o is Thing => "bites" in o;
  const adrift = () => pull === "none";
  function enter(o: Critter | Thing | Prop, body: Body) { whose.set(body.id, o); if (isCritter(o) || isThing(o)) bodies.set(o, body); body.frictionAir = adrift() ? 0.004 : 0.01; Composite.add(engine.world, body); }
  function away(o: Critter | Thing | Prop) { const body = isCritter(o) || isThing(o) ? bodies.get(o) : o.body; if (!body) return; if (hand && hand.body === body) letGo(); Composite.remove(engine.world, body); whose.delete(body.id); if (isCritter(o) || isThing(o)) bodies.delete(o); idle.delete(o); }

  /* ---------- who is there ---------- */
  const moods = new Map<string, Mood>(), bonds: Record<string, number> = { ...from.bonds }, cools = new Map<string, number>(), depth = new Map<string, number>(), shades = new Map<string, HTMLElement>(), hurried = new Map<string, number>();
  const mood = (c: Critter) => moods.get(c.key)!;
  const cheer = (c: Critter, by: number) => { const m = mood(c); if (m) m.joy = Math.max(0, Math.min(1, m.joy + by)); };
  let toldAt = -9000, lastLine = "", playing: Critter | null = null, watched: Critter[] = [];
  const faceOf = (c?: Critter): Face | undefined => c && { uid: c.key, key: c.el.dataset.key!, icon: c.who.icon, mood: moodOf(c) };
  /** It goes into the diary, and is said out loud if nothing else is being said. */
  function say(line: string, loud = false, uid?: string) {
    if (line === lastLine) return;
    lastLine = line;
    told.note(line);
    const now = performance.now();
    if (loud || now - toldAt > 3600) { toldAt = now; told.say(line, faceOf(uid ? w.critters.find((c) => c.key === uid) : w.critters.filter((c) => line.startsWith(c.who.name)).sort((a, b) => b.who.name.length - a.who.name.length)[0])); }
  }
  const ink = (c: Critter) => ({ x: c.x - cam, y: c.y - c.high - c.h * 0.5 });
  const w: World = {
    floors: [], critters: [], things: [], pointer: { x: -999, y: -999, fast: 0, near: false }, night: from.hour === "night",
    floorOf: (c) => w.floors.find((f) => f.key === c.floor),
    feel,
    burst(c, n, shapes = c.who.shapes, ahead = false) { if (!calm) { const at = ink(c); sparks.add(at.x + (ahead ? c.dir * c.w * 0.45 : 0), at.y, n, shapes, c.who.colors, ahead ? c.dir : 0, scale); } },
    cry: (c) => playCry(c.who.cry),
    tell: (line) => say(line),
    shout: (line) => say(line, true),
    health,
    thump(c) {
      playHit("soft", { size: 1, hard: 0.9 });
      for (const o of [...w.critters]) if (o !== c && o.floor === c.floor && !o.act && o.state === "own" && Math.abs(o.x - c.x) < 340) { loose(o, 0, -some(4, 7)); feel(o, "surprise", 0.7); }
    },
    free: (c) => quit(c),
    remove(t) { away(t); was.delete(t); w.things = w.things.filter((x) => x !== t); t.el.remove(); },
    ate(c, t) {
      const m = mood(c);
      if (!m) return;
      if (t.magic === "candy") return grow(c);
      if (t.magic) {
        const next = Math.max(0.42, Math.min(2.3, c.size * (t.magic === "big" ? 1.36 : 1 / 1.36)));
        if (next === c.size || Math.abs(next / c.size - 1) < 0.02) say(`${c.who.name} can’t get any ${t.magic === "big" ? "bigger" : "smaller"}.`, true); else say(`${c.who.name} ${t.magic === "big" ? "grows" : "shrinks"}!`, true);
        c.size = next;
        measure(c, scale);
        w.burst(c, 9, ["star", "sparkle"]);
        playBook("theme");
        return;
      }
      m.food = Math.min(1, m.food + 0.34);
      const taste = t.berry && tasteOf(c.is.natures[0], t.berry);
      cheer(c, taste === "likes" ? 0.16 : taste ? 0.05 : -0.08);
    },
    met(a, b, how) {
      const k = pair(a.key, b.key), before = bonds[k] ?? 0, now = bonds[k] = Math.max(-12, Math.min(12, before + BOND[how]));
      const good = BOND[how] > 0;
      for (const c of [a, b]) cheer(c, good ? 0.07 : isLike(c, "fierce", "naughty") ? 0.05 : -0.06);
      const word = bondName(now);
      if (word && word !== bondName(before) && Math.abs(now) > Math.abs(before)) say(now > 0 ? `${a.who.name} and ${b.who.name} are ${word.toLowerCase()} now!` : word === "Sworn rivals" ? `${a.who.name} and ${b.who.name} are sworn rivals now!` : `${a.who.name} and ${b.who.name} don’t get on.`, true);
    },
    bond: (a, b) => bonds[pair(a.key, b.key)] ?? 0,
  };
  const { begin, quit, next, step } = director(w);

  const here = () => told.here(w.critters.map((c) => ({ uid: c.key, key: c.el.dataset.key!, name: c.who.name, icon: c.who.icon })));
  function arrive(key: string, r: Partial<Resident>, at?: { x: number; y: number }): Critter | null {
    const who = find(key), is = who && characters[who.id];
    if (!who || !is || w.critters.length >= MOST) return null;
    const uid = r.uid ?? crypto.randomUUID(), old = !!r.uid, x = Math.max(60, Math.min(W - 60, at?.x ?? r.x ?? cam + some(innerWidth * 0.3, innerWidth * 0.75))), c = newCritter(uid, who, is, "ground", x, ground);
    c.size = r.size ?? 1;
    c.fond = r.fond ?? 0;
    moods.set(uid, { food: r.food ?? some(0.5, 0.9), rest: r.rest ?? some(0.6, 1), joy: r.joy ?? some(0.5, 0.75) });
    depth.set(uid, Math.random());
    c.el.dataset.key = key;
    const shade = document.createElement("div");
    shade.className = own.shade;
    shades.set(uid, shade);
    dress(c, () => {
      if (over || !w.critters.includes(c)) return;
      const feet = c.y;
      measure(c, scale);
      if (c.el.isConnected) { if (bodies.has(c)) { c.y = feet; loose(c, 0, -2); } return; }
      layer.append(shade, c.el);
      if (old || calm) return;
      // Out of the light it comes, and drops in.
      c.y = at ? at.y + c.h / 2 : ground - some(260, 420);
      loose(c, some(-1.5, 1.5), 0);
      c.img.animate([{ scale: "0", filter: "brightness(0) invert(1)" }, { scale: "1.2", filter: "brightness(0) invert(1)", offset: 0.6 }, { scale: "1", filter: "none" }], { duration: 480, easing: "ease-out" });
      w.burst(c, 10);
      w.cry(c);
    });
    w.critters.push(c);
    here();
    return c;
  }
  function gone(c: Critter) {
    quit(c);
    away(c);
    w.critters = w.critters.filter((x) => x !== c);
    moods.delete(c.key);
    for (const k of Object.keys(bonds)) if (k.split("|").includes(c.key)) delete bonds[k];
    shades.get(c.key)?.remove();
    shades.delete(c.key);
    c.el.remove();
    if (followed === c.key) followed = null;
    here();
  }
  /** A Rare Candy: whoever can still evolve does. */
  function grow(c: Critter) {
    const to = (c.who as { next?: string[] }).next?.filter((k) => find(k)) ?? [];
    cheer(c, 0.2);
    if (!to.length) { say(`${c.who.name} is already fully grown, but it liked the candy.`, true); return; }
    const key = oneOf(to), who = find(key)!, before = c.who.name;
    say(`What? ${before} is evolving!`, true, c.key);
    playBook("catch");
    const change = () => {
      if (over || !w.critters.includes(c)) return;
      c.who = who;
      c.is = characters[who.id] ?? c.is;
      c.el.dataset.key = key;
      here();
      dress(c, () => { const feet = c.y; measure(c, scale); c.y = feet; });
      w.burst(c, 16, ["star", "sparkle"]);
      w.cry(c);
      say(`${before} evolved into ${who.name}!`, true, c.key);
      told.pick({ uid: c.key });
    };
    if (calm) return change();
    void c.img.animate([{ filter: "brightness(1)" }, { filter: "brightness(0) invert(1)", scale: "1", offset: 0.2 }, { scale: ".86", offset: 0.45 }, { scale: "1.1", offset: 0.6 }, { scale: ".86", offset: 0.75 }, { filter: "brightness(0) invert(1)", scale: "1.24" }], { duration: 1500, easing: "ease-in-out" }).finished.then(change, change);
  }

  /** Off its feet: from here on it falls, bounces and rolls until it lies still. */
  function loose(c: Critter, vx = 0, vy = 0, spin = 0) {
    quit(c);
    const old = bodies.get(c), y = c.y - c.high - c.h / 2;
    if (old) away(c);
    const body = Bodies.rectangle(c.x, y, Math.max(20, c.w * 0.62), Math.max(20, c.h * 0.86), { chamfer: { radius: Math.min(c.w, c.h) * 0.24 }, friction: 0.5, restitution: 0.32, density: 0.0007 + heft(c) * 0.0022, angle: (c.turn * Math.PI) / 180 });
    enter(c, body);
    Body.setVelocity(body, { x: vx, y: vy });
    Body.setAngularVelocity(body, spin);
    Object.assign(c, { state: adrift() ? "drift" : "air", high: 0, sunk: 0, clear: 1, lean: 0, tall: 1, follows: 0 });
  }
  /** Lies still: on its feet again, if there is something to stand on. */
  function stand(c: Critter) {
    const body = bodies.get(c)!, low = body.bounds.max.y;
    const f = w.floors.filter((x) => c.x > x.left - 10 && c.x < x.right + 10 && Math.abs(x.y - low) < 26).sort((a, b) => Math.abs(a.y - low) - Math.abs(b.y - low))[0];
    if (!f) { Body.setVelocity(body, { x: some(-5, 5), y: -some(5, 9) }); return; }
    const turn = Math.abs(Math.atan2(Math.sin(body.angle), Math.cos(body.angle)));
    away(c);
    c.turn = (Math.atan2(Math.sin(body.angle), Math.cos(body.angle)) * 180) / Math.PI;
    Object.assign(c, { state: "own", floor: f.key, y: f.y, vx: 0, vy: 0, spin: 0 });
    c.x = Math.max(f.left + c.w / 3, Math.min(f.right - c.w / 3, c.x));
    if (!calm) begin(comeRound(w, c, turn > 0.7 || (hurried.get(c.key) ?? 0) > 14), c);
    hurried.delete(c.key);
  }

  /* ---------- blocks ---------- */
  function put(kind: PropKind | "voltorb", x: number, y: number, turn = 0): Prop {
    const el = document.createElement("div"), [pw, ph] = kind === "voltorb" ? [58, 58] : sizeOf(kind), is = kind === "voltorb" ? null : PROPS[kind], how = { friction: 0.7, restitution: is?.bounce ?? 0.12, density: 0.0014 * (is?.heavy ?? 1) };
    el.className = own.prop;
    el.dataset.kind = kind;
    Object.assign(el.style, { width: `${pw}px`, height: `${ph}px` });
    if (kind === "voltorb") { const img = new Image(); img.src = menuIcon(100); img.alt = ""; img.draggable = false; el.append(img); }
    if (is) {
      const img = new Image(), [x0, y0, , tall] = is.at;
      img.referrerPolicy = "no-referrer";
      img.src = is.pic;
      img.alt = "";
      img.draggable = false;
      Object.assign(img.style, { width: `${is.wide * is.size * near}px`, left: `${-x0 * is.size * near}px`, top: `${(-y0 - tall * (is.lap ?? 0)) * is.size * near}px` });
      el.append(img);
    }
    const body = !is ? Bodies.circle(x, y, pw / 2 - 1, { ...how, restitution: 0.62, friction: 0.3, density: 0.0008 }) : is.round ? Bodies.circle(x, y, pw / 2 - 1, { ...how, friction: 0.3 }) : Bodies.rectangle(x, y, pw, ph, { ...how, ...(is.soft ? { chamfer: { radius: Math.min(pw, ph) * 0.22 } } : {}), ...(is.spring ? { inertia: Infinity } : {}) });
    Body.setAngle(body, is?.spring ? 0 : turn);
    const p: Prop = { id: ++count, kind, body, el, w: pw, h: ph, fuse: kind === "voltorb" ? 2.6 : 0, hold: false };
    props.push(p);
    enter(p, body);
    layer.append(el);
    return p;
  }
  function take(p: Prop) { away(p); props = props.filter((x) => x !== p); p.el.remove(); }
  function boom(p: Prop) {
    const { x, y } = p.body.position;
    take(p);
    playBook("bump");
    playHit("book", { size: 1, hard: 1 });
    if (!calm) { sparks.add(x - cam, y, 34, ["impact", "star", "puff"], ["#ffd21f", "#ff8a1f", "#ffffff"], 0, scale * 1.6); stage.animate([{ translate: "0 0" }, { translate: "-9px 6px" }, { translate: "8px -5px" }, { translate: "-4px 3px" }, { translate: "0 0" }], { duration: 340 }); }
    const throwBy = (at: Vector, far: number) => { const d = Vector.sub(at, { x, y: y + 50 }), long = Math.max(1, Vector.magnitude(d)), hard = 1 - long / far; return hard > 0 ? Vector.mult(d, (hard * 32) / long) : null; };
    for (const c of [...w.critters]) if (c.state === "own") { const v = throwBy({ x: c.x, y: c.y - c.h / 2 }, 430); if (v) { loose(c, v.x, v.y - 5, some(-0.2, 0.2)); hurried.set(c.key, 20); feel(c, abit(c, "playful", "naughty") ? "star" : "surprise", 1.4); cheer(c, abit(c, "playful", "naughty") ? 0.08 : -0.08); } }
    for (const [id, o] of whose) { const body = Composite.get(engine.world, id, "body") as Body | null; if (!body || body.isStatic || isCritter(o)) continue; const v = throwBy(body.position, 460); if (v) Body.setVelocity(body, Vector.add(body.velocity, v)); }
    say("Boom! Voltorb used Self-Destruct.", true);
  }
  function floors() {
    const tops: Floor[] = [{ key: "ground", y: ground, left: 24, right: W - 24, keys: [] }];
    for (const p of props) {
      if (p.kind === "voltorb" || !PROPS[p.kind].flat) continue;
      const { bounds: b, angle } = p.body, off = Math.abs((((angle % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)));
      if (p.hold || Body.getSpeed(p.body) > 0.8 || Math.min(off, Math.PI / 2 - off) > 0.14) continue;
      // Not where another one stands on it.
      if (props.some((o) => o !== p && Math.abs(o.body.bounds.max.y - b.min.y) < 8 && Math.min(o.body.bounds.max.x, b.max.x) - Math.max(o.body.bounds.min.x, b.min.x) > 34)) continue;
      tops.push({ key: `block ${p.id}`, y: b.min.y, left: b.min.x, right: b.max.x, keys: [] });
    }
    w.floors = tops.sort((a, b) => a.y - b.y);
  }
  Events.on(engine, "collisionStart", ({ pairs }) => {
    for (const { bodyA, bodyB, collision } of pairs) {
      const a = whose.get(bodyA.id), b = whose.get(bodyB.id), one = a ?? b;
      if (!one) continue;
      for (const [spring, other, body] of [[a, b, bodyB], [b, a, bodyA]] as const) if (spring && !isCritter(spring) && !isThing(spring) && bouncy(spring) && other && !body.isStatic && body.position.y < spring.body.position.y - 8) {
        const mine = body;
        queueMicrotask(() => { if (whose.has(mine.id)) Body.setVelocity(mine, { x: mine.velocity.x + some(-2, 2), y: -some(21, 26) }); });
        playBook("boing");
        spring.el.animate([{ scale: "1 1" }, { scale: "1.06 .55" }, { scale: ".96 1.3" }, { scale: "1 1" }], { duration: 320 });
      }
      const meets = Math.abs(Vector.dot(Vector.sub(bodyA.velocity, bodyB.velocity), collision.normal));
      if (meets < 3) continue;
      const main = one;
      if (isThing(main)) { if (meets > 5) { if (main.kind === "toy") playBook("boing"); else playHit("soft", { size: 0.05, hard: 0.35 }); } }
      else if (isCritter(main)) { hurried.set(main.key, Math.max(hurried.get(main.key) ?? 0, meets)); playHit("soft", { size: heft(main), hard: Math.min(1, meets / 20) }); if (meets > 15) { playCry(main.who.cry, true); if (main.is.weightKg > 150 && !b) w.thump(main); } }
      else playHit(main.kind !== "voltorb" && !PROPS[main.kind].soft ? "book" : "soft", { size: main.kind !== "voltorb" && PROPS[main.kind].soft ? 0.2 : 0.8, hard: Math.min(1, meets / 24) });
    }
  });

  /* ---------- the weather ---------- */
  let weather: Weather = from.weather, flash = some(3, 7);
  let sky: Bit[] = [];
  function fall(c: CanvasRenderingContext2D, wide: number, tall: number, dt: number) {
    const kind = weather === "storm" ? "rain" : weather;
    const wanted = calm || kind === "clear" || kind === "sun" ? 0 : Math.round((wide * tall) / { rain: 7200, snow: 13000, sand: 8500, wind: 90000 }[kind]);
    if (sky.length > wanted) sky.length = wanted;
    while (sky.length < wanted) sky.push({ x: some(0, wide), y: some(-tall, tall), vx: 0, vy: 0, size: some(0.5, 1), near: 1, turn: some(0, 6), spin: some(-2, 2), age: 0, life: 9, phase: some(0, 6), color: "#fff", shape: "leaf", angle: 0, reach: 0 });
    if (!wanted) return false;
    c.lineCap = "round";
    for (const b of sky) {
      b.phase += dt;
      const s = b.size;
      if (kind === "rain") { b.x -= 190 * s * dt; b.y += 1150 * s * dt; c.strokeStyle = `rgb(214 236 255 / ${0.25 + s * 0.35})`; c.lineWidth = 1 + s * 1.2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + 4 * s, b.y - 26 * s); c.stroke(); }
      else if (kind === "snow") { b.x += Math.sin(b.phase * 1.3) * 22 * dt; b.y += (46 + 74 * s) * dt; c.fillStyle = `rgb(255 255 255 / ${0.5 + s * 0.45})`; c.beginPath(); c.arc(b.x, b.y, 1.6 + s * 3, 0, 7); c.fill(); }
      else if (kind === "sand") { b.x += 1000 * s * dt; b.y += Math.sin(b.phase * 3) * 34 * dt + 30 * dt; c.strokeStyle = `rgb(236 196 120 / ${0.3 + s * 0.4})`; c.lineWidth = 1.4 + s * 1.8; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - 20 * s, b.y - 1); c.stroke(); }
      else { b.x += (330 + 260 * s) * dt; b.y += Math.sin(b.phase * 2.4) * 90 * dt; b.turn += b.spin * dt * 2; drawBit(c, { ...b, size: 9 + s * 5, color: "#a9d65a" }, 0.9); }
      if (b.y > tall + 30) { b.y = -30; b.x = some(0, wide + 200); }
      if (b.x > wide + 40) { b.x = -30; b.y = some(-60, tall); } else if (b.x < -40) b.x = wide + 30;
    }
    return true;
  }
  /** What it thinks of the weather, once in a while. */
  function minds(c: Critter) {
    const suits = weatherSuits(c.who.types, weather);
    if (!suits) return;
    if (suits > 0) { feel(c, oneOf(["note", "heart"] as const), 1.4); if (!calm && !c.act) begin((function* (): Script { for (let i = 0; i < 2; i++) for (let t = 0; t < 0.36;) { t += yield; c.high = c.aim = Math.max(0, Math.sin((Math.min(t, 0.36) / 0.36) * Math.PI)) * 20; } })(), c); }
    else feel(c, weather === "storm" ? "surprise" : "sweat", 1.6);
    if (Math.random() < 0.55) say(weatherLine(c.who.name, suits, weather));
  }

  /* ---------- looking about ---------- */
  let cam = Math.max(0, (W - innerWidth) / 2), goal: number | null = null, glide = 0, followed: string | null = null, speed = 1, over = false;
  const wall = look.back;
  const see = () => {
    cam = Math.max(0, Math.min(W - innerWidth, cam));
    layer.style.transform = `translate(${-cam}px, 0)`;
    wall.style.transform = `translate(${-cam * 0.3}px, 0)`;
  };
  wall.style.width = `${innerWidth + (W - innerWidth) * 0.3}px`;

  /* ---------- every moment ---------- */
  let owed = 0, quarrel = some(20, 40);
  const sore = (a: Critter, b: Critter) => a !== b && Math.abs(a.x - b.x) < 700 && (w.bond!(a, b) <= -4 || !!a.is.rivals?.includes(b.who.id) || (isLike(a, "fierce") && isLike(b, "fierce")));
  function live(dt: number) {
    floors();
    step(dt);
    // A toy that was kicked goes its way as a body.
    for (const t of w.things) if (t.state === "air" && was.get(t) === "rest") { const body = bodies.get(t); if (body) Body.setVelocity(body, { x: t.vx / 60, y: t.vy / 60 }); idle.delete(t); }
    for (owed += dt * 1000; owed >= STEP; owed -= STEP) {
      for (const [id, o] of whose) {
        const body = isCritter(o) || isThing(o) ? bodies.get(o) : o.body;
        if (!body || body.id !== id || body.isStatic) continue;
        if (Body.getSpeed(body) > FASTEST) Body.setSpeed(body, FASTEST);
        if (!isCritter(o) && !isThing(o) && o.kind !== "voltorb" && PROPS[o.kind].floats && !adrift()) Body.applyForce(body, body.position, { x: 0, y: -body.mass * engine.gravity.scale * 0.72 });
        if (weather === "wind" && body.mass < 9) Body.applyForce(body, body.position, { x: body.mass * 0.00032, y: 0 });
        if (adrift() && body !== hand?.body && Body.getSpeed(body) < 0.5) Body.setVelocity(body, { x: some(-1.4, 1.4), y: some(-1.2, 1.2) });
      }
      Engine.update(engine, STEP);
    }
    for (const p of [...props]) {
      if (p.body.position.y > ground + 200) Body.setPosition(p.body, { x: p.body.position.x, y: ground - 200 });
      if (p.fuse && !p.hold && (p.fuse -= dt) <= 0) { boom(p); continue; }
      if (p.fuse) p.el.dataset.hot = p.fuse < 1.1 ? "2" : "1";
      // Something heavy and fast knocks over whoever stands in its way.
      if (Body.getSpeed(p.body) > 6 && !p.hold) hits(p.body, p);
    }
    for (const c of [...w.critters]) {
      if (!c.el.isConnected) continue;
      const m = mood(c), body = bodies.get(c);
      c.going -= dt;
      c.busy -= dt;
      if (c.bubble && (c.bubbleLeft -= dt) <= 0) { c.bubble.remove(); c.bubble = null; }
      if (body) {
        Object.assign(c, { x: body.position.x, y: body.position.y + c.h / 2, turn: (body.angle * 180) / Math.PI, vx: body.velocity.x * 60 });
        // Wings are for this.
        if (c.who.flies && c.state === "air" && body.velocity.y > 2.4) Body.setVelocity(body, { x: body.velocity.x, y: 2.4 });
        if (c.state === "air") { const slow = Body.getSpeed(body) < 0.9 ? (idle.get(c) ?? 0) + dt : 0; idle.set(c, slow); if (slow > 0.16) { idle.delete(c); stand(c); } else if (Body.getSpeed(body) > 9) hits(body, c); }
      } else {
        c.high += (c.aim - c.high) * Math.min(1, dt * 3);
        c.turn *= Math.max(0, 1 - dt * 9);
        const f = w.floorOf(c);
        if (!f && !c.act) loose(c);
        else if (f && !c.act) {
          if (Math.abs(f.y - c.y) > 4) loose(c); else c.y = f.y;
          c.x = Math.max(f.left + c.w / 4, Math.min(f.right - c.w / 4, c.x));
          if (c.state === "own" && c.busy <= 0 && !calm) {
            if (m.rest < 0.2 && Math.random() < 0.7) { say(`${c.who.name} is tired and lies down.`); begin(nap(w, c), c); }
            else { if (m.food < 0.25 && Math.random() < 0.4) { feel(c, "dots", 1.4); say(`${c.who.name} is looking for something to eat.`); } next(c, m.food < 0.35); }
          }
        }
        // A spring is there to be jumped on.
        const cool = (cools.get(c.key) ?? 0) - dt;
        cools.set(c.key, cool);
        if (cool <= 0 && c.state === "own" && c.floor === "ground" && c.high < 8 && !c.asleep) { const s = props.find((p) => bouncy(p) && !p.hold && Math.abs(p.body.position.x - c.x) < 34 && Math.abs(p.body.bounds.max.y - c.y) < 12); if (s) { cools.set(c.key, 5); loose(c, c.dir * some(1, 4), -some(19, 25), some(-0.1, 0.1)); feel(c, abit(c, "shy", "calm") ? "surprise" : "star", 1.3); cheer(c, 0.06); playBook("boing"); s.el.animate([{ scale: "1 1" }, { scale: "1.06 .55" }, { scale: ".96 1.3" }, { scale: "1 1" }], { duration: 320 }); } }
      }
      m.food = Math.max(0, m.food - dt / 260);
      m.rest = c.asleep ? Math.min(1, m.rest + dt / 26) : Math.max(0, m.rest - dt / (w.night && !c.who.types.some((t) => t === "ghost" || t === "dark") ? 190 : 330));
      m.joy += (0.5 - m.joy) * (dt / 260) + (weatherSuits(c.who.types, weather) * dt) / 220;
      if (m.food < 0.15) m.joy -= dt / 300;
      m.joy = Math.max(0, Math.min(1, m.joy));
      if (weather !== "clear" && c.state === "own" && !c.asleep && (!c.act || c.act.idle) && Math.random() < dt / 24) minds(c);
      // A doll close by is good company.
      if (c.state === "own" && !c.asleep && (!c.act || c.act.idle) && !isLike(c, "fierce", "proud") && Math.random() < dt / 14) {
        const doll = props.find((p) => p.kind !== "voltorb" && PROPS[p.kind].soft && !p.hold && Math.abs(p.body.position.x - c.x) < 130 && Math.abs(p.body.position.y - c.y) < 130);
        if (doll) { c.dir = doll.body.position.x > c.x ? 1 : -1; feel(c, "heart", 1.6); cheer(c, 0.06); say(`${c.who.name} cuddles up to the ${PROPS[doll.kind as PropKind].name}.`); }
      }
      if (weather === "wind" && c.state === "own" && !c.who.flies && c.is.weightKg < 6 && !c.act && Math.random() < dt / 9) { loose(c, some(6, 11), -some(4, 8), some(0.05, 0.2)); say(`The wind picks up ${c.who.name}!`); }
    }
    // Those who can't stand each other don't wait to be asked.
    if (!calm && (quarrel -= dt) <= 0) {
      quarrel = some(35, 70);
      const ready = w.critters.filter((c) => c.floor === "ground" && c.state === "own" && !c.asleep && (!c.act || c.act.idle)), a = ready.find((c) => ready.some((o) => sore(c, o))), b = a && ready.find((o) => sore(a, o));
      if (a && b && !playing?.act) { quit(a); quit(b); a.y = b.y = ground; begin(battle(w, a, b), a, b); }
    }
    for (const t of [...w.things]) {
      const body = bodies.get(t);
      t.age += dt;
      if (!body) continue;
      Object.assign(t, { x: body.position.x, y: body.position.y + t.size / 2, turn: (body.angle * 180) / Math.PI });
      if (t.state !== "held") {
        const pace = Body.getSpeed(body), slow = pace < 0.7 ? (idle.get(t) ?? 0) + dt : 0;
        idle.set(t, slow);
        if (adrift()) t.state = "drift";
        else if (slow > 0.2) { const f = w.floors.find((x) => t.x > x.left - 6 && t.x < x.right + 6 && Math.abs(x.y - t.y) < 22); t.floor = f?.key ?? null; t.state = f ? "rest" : "air"; }
        else if (pace > 1.4) t.state = "air";
        if (t.kind !== "toy" && t.age > 110 && t.state === "rest") { w.remove(t); continue; }
      }
      was.set(t, t.state);
    }
    if (weather === "storm" && (flash -= dt) <= 0) {
      flash = some(6, 13);
      if (!calm) wall.parentElement!.animate([{ filter: "brightness(1)" }, { filter: "brightness(2.1)" }, { filter: "brightness(1.1)" }, { filter: "brightness(1.8)" }, { filter: "brightness(1)" }], { duration: 420 });
      setTimeout(() => { if (!over) playHit("book", { size: 1, hard: 0.8 }); }, 500);
      for (const c of w.critters) if (c.state === "own" && !c.asleep && (!c.act || c.act.idle)) { if (c.who.types.includes("electric")) { feel(c, "star", 1.4); w.burst(c, 6); cheer(c, 0.05); } else if (abit(c, "shy") || weatherSuits(c.who.types, "storm") < 0) { feel(c, "surprise", 1.2); cheer(c, -0.03); } }
    }
  }
  function hits(body: Body, by: Prop | Critter) {
    for (const c of [...w.critters]) {
      // Nothing that rolls by ends a battle or a game.
      if (c === by || c.state !== "own" || (c.act && c.act === playing?.act) || c.sunk > 0.2 || (cools.get(`hit ${c.key}`) ?? 0) > performance.now()) continue;
      const b = body.bounds;
      if (b.max.x < c.x - c.w * 0.3 || b.min.x > c.x + c.w * 0.3 || b.max.y < c.y - c.high - c.h * 0.85 || b.min.y > c.y - c.high) continue;
      cools.set(`hit ${c.key}`, performance.now() + 900);
      const light = 1.05 - heft(c) * 0.75, v = body.velocity;
      loose(c, v.x * 0.75 * light, v.y * 0.4 * light - 5 * light, some(-0.12, 0.12));
      Body.setVelocity(body, Vector.mult(v, 0.72));
      feel(c, isLike(c, "fierce", "proud") ? "anger" : "surprise", 1.2);
      cheer(c, -0.05);
      if (isCritter(by)) say(`${by.who.name} bowls ${c.who.name} over!`);
    }
  }

  let last = performance.now(), frame = requestAnimationFrame(function tick(now) {
    frame = requestAnimationFrame(tick);
    const real = Math.min(0.05, Math.max(0, (now - last) / 1000)), time = now / 1000;
    last = now;
    w.pointer.fast *= 1 - Math.min(1, real * 4);
    // Held near the edge, the place goes along.
    if (hand?.moved) { const edge = small ? 34 : 70, by = hand.at.x < edge ? -1 : hand.at.x > innerWidth - edge ? 1 : 0; if (by) cam += by * 620 * real; carry(); }
    else if (playing?.act && watched.length && watched.every((c) => c.act === playing!.act)) {
      // A battle stays in the middle, wherever they meet.
      const mid = watched.reduce((sum, c) => sum + c.x, 0) / watched.length - innerWidth / 2;
      if (Math.abs(mid - cam) > innerWidth * 0.12) cam += (mid - cam) * Math.min(1, real * 2.2);
    }
    else if (goal !== null) { cam += (goal - cam) * Math.min(1, real * 4); if (Math.abs(goal - cam) < 3) goal = null; }
    else if (followed) { const c = w.critters.find((x) => x.key === followed); if (c) cam += (c.x - innerWidth / 2 - cam) * Math.min(1, real * 3); }
    else if (Math.abs(glide) > 4) { cam += glide * real; glide *= 1 - Math.min(1, real * 3.4); }
    see();
    for (let i = 0; i < speed; i++) live(real);
    for (const c of w.critters) {
      if (!c.el.isConnected) continue;
      const deep = (depth.get(c.key) ?? 0) * (small ? 13 : 16), low = c.floor === "ground" && c.state === "own" ? deep : 0, held = cools.get(`near ${c.key}`) ?? 0, near = held + (low - held) * Math.min(1, real * 7);
      cools.set(`near ${c.key}`, near);
      drawCritter(c, speed ? time : 0, near);
      c.el.style.zIndex = c.state === "own" ? String(10 + Math.round(deep)) : "60";
      const shade = shades.get(c.key)!, f = w.floors.filter((x) => c.x > x.left && c.x < x.right && x.y > c.y - 14).sort((a, b) => a.y - b.y)[0], off = f ? Math.max(0, f.y - c.y + c.high) : 999;
      shade.style.opacity = c.sunk > 0.5 || c.clear < 0.5 ? "0" : String(Math.max(0, 1 - off / 420));
      if (f) shade.style.transform = `translate(${c.x - c.w * 0.42}px, ${f.y + (f.key === "ground" ? near : 0) - 8}px)`;
      shade.style.width = `${c.w * 0.84}px`;
    }
    for (const p of props) p.el.style.transform = `translate(${p.body.position.x - p.w / 2}px, ${p.body.position.y - p.h / 2 + 6}px) rotate(${p.body.angle}rad)`;
    for (const t of w.things) t.el.style.transform = `translate(${t.x - t.size / 2}px, ${t.y - t.size + 12}px) rotate(${t.turn}deg) scale(${1 - Math.min(3, t.bites) * 0.22})`;
    sparks.draw(real, sky.length || (weather !== "clear" && weather !== "sun") ? (c, wide, tall) => fall(c, wide, tall, real * Math.max(speed ? 1 : 0, 0)) : undefined);
  });

  /* ---------- your hand ---------- */
  let hand: { id: number; what: Critter | Thing | Prop | null; body: Body | null; grip: Constraint | null; x: number; y: number; at: { x: number; y: number }; since: number; moved: boolean; cam: number; vx: number; t: number } | null = null;
  const inWorld = (p: { x: number; y: number }) => ({ x: Math.max(10, Math.min(W - 10, p.x + cam)), y: Math.min(ground - 6, p.y) });
  function letGo() { if (hand?.grip) Composite.remove(engine.world, hand.grip); if (hand) { hand.grip = null; hand.body = null; } }
  function carry() {
    if (!hand?.body) return;
    const to = inWorld(hand.at);
    if (hand.body.isStatic || !speed) Body.setPosition(hand.body, to);
    else if (hand.grip) hand.grip.pointA = to;
  }
  const down = (e: PointerEvent) => {
    if (hand || e.button !== 0) return;
    const el = (e.target as Element).closest(`.${styles.critter}, .${styles.thing}, .${own.prop}`);
    const what = el ? w.critters.find((c) => c.el === el) ?? w.things.find((t) => t.el === el) ?? props.find((p) => p.el === el) ?? null : null;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    hand = { id: e.pointerId, what, body: null, grip: null, x: e.clientX, y: e.clientY, at: { x: e.clientX, y: e.clientY }, since: performance.now(), moved: false, cam, vx: 0, t: e.timeStamp };
    glide = 0;
    goal = null;
    stage.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!hand || hand.id !== e.pointerId) return;
    const dx = e.clientX - hand.at.x, dt = Math.max(8, e.timeStamp - hand.t) / 1000;
    hand.at = { x: e.clientX, y: e.clientY };
    hand.t = e.timeStamp;
    if (!hand.moved && Math.hypot(e.clientX - hand.x, e.clientY - hand.y) > 6) {
      hand.moved = true;
      const { what } = hand;
      stage.dataset.holding = what ? "thing" : "place";
      if (!what) { followed = null; watched = []; }
      else {
        if (isCritter(what)) { if (!bodies.has(what)) loose(what); what.state = "held"; feel(what, abit(what, "playful") ? "star" : isLike(what, "fierce", "proud") ? "anger" : "surprise"); playCry(what.who.cry); } else { playBook("lift"); if (isThing(what)) what.state = "held"; else what.hold = true; }
        const body = hand.body = isCritter(what) || isThing(what) ? bodies.get(what)! : what.body, at = inWorld({ x: hand.x, y: hand.y });
        if (!body.isStatic) { hand.grip = Constraint.create({ pointA: at, bodyB: body, pointB: Vector.sub(at, body.position), length: 0, stiffness: 0.14, damping: 0.1 }); Composite.add(engine.world, hand.grip); }
        for (const [, o] of whose) { const b = isCritter(o) || isThing(o) ? bodies.get(o) : o.body; if (b?.isSleeping) Sleeping.set(b, false); }
      }
    }
    if (!hand.moved) return;
    if (hand.what) carry(); else { cam = hand.cam - (e.clientX - hand.x); hand.vx = hand.vx * 0.6 + (-dx / dt) * 0.4; }
  };
  const up = (e: PointerEvent) => {
    if (!hand || hand.id !== e.pointerId) return;
    const h = hand, { what, body, moved } = h, tapped = !moved && e.type === "pointerup" && performance.now() - h.since < 450;
    letGo();
    hand = null;
    delete stage.dataset.holding;
    if (!what) { if (moved) glide = e.timeStamp - h.t > 90 ? 0 : Math.max(-2600, Math.min(2600, h.vx)); else if (tapped) told.pick(null); return; }
    if (moved) {
      if (isCritter(what)) { what.state = adrift() ? "drift" : "air"; idle.delete(what); if (body && Body.getSpeed(body) > 13) playCry(what.who.cry, true); }
      else if (isThing(what)) { what.state = adrift() ? "drift" : "air"; what.age = 0; idle.delete(what); } else what.hold = false;
      return;
    }
    if (!tapped) return;
    if (isThing(what)) { const b = bodies.get(what); if (b) Body.setVelocity(b, { x: some(-3, 3), y: -8 }); if (what.kind === "toy") playBook("boing"); return; }
    if (!isCritter(what)) { if (what.kind === "voltorb") what.fuse = 0.05; else told.pick({ block: what.id, name: PROPS[what.kind].name }); return; }
    // Petted.
    const c = what, slept = c.asleep;
    w.pointer.x = c.x;
    c.pokes = Math.max(0, c.pokes) + 1;
    if (!slept) c.fond++;
    careFor(c.el?.dataset.key ?? c.key, "pet");
    cheer(c, slept ? -0.04 : 0.09);
    told.pick({ uid: c.key });
    toldAt = performance.now();
    told.say(lineFor(c.who.name, c.is.natures[0], c.fond, slept, c.pokes), faceOf(c));
    w.cry(c);
    if (calm || c.state !== "own") { feel(c, "heart"); return; }
    if (c.act) { quit(c); const f = w.floorOf(c); if (f && Math.abs(f.y - c.y) > 40) { loose(c); return; } if (f) c.y = f.y; }
    if (slept) c.asleep = true;
    begin(petted(w, c), c);
  };
  const wheel = (e: WheelEvent) => { followed = goal = null; watched = []; glide = 0; cam += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; };
  const key = (e: KeyboardEvent) => { if ((e.target as Element).closest?.("input, select, textarea, [role=dialog]")) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { followed = goal = null; watched = []; glide = e.key === "ArrowLeft" ? -900 : 900; } };
  const resize = () => {
    const by = innerHeight - H;
    H = innerHeight;
    ground += by;
    Body.translate(floor, { x: 0, y: by });
    for (const p of props) Body.translate(p.body, { x: 0, y: by });
    for (const [, b] of bodies) Body.translate(b, { x: 0, y: by });
    for (const c of w.critters) c.y += by;
    wall.style.width = `${innerWidth + Math.max(0, W - innerWidth) * 0.3}px`;
  };
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", wheel, { passive: true });
  addEventListener("keydown", key);
  addEventListener("resize", resize);

  floors();
  from.blocks.forEach((b) => put(b.kind, b.x, b.y + ground, b.turn));
  from.who.forEach((r) => arrive(r.key, r));

  // Next to what is open on the left, where there is room for that.
  const middle = () => cam + innerWidth * (small ? some(0.35, 0.65) : some(0.5, 0.7));
  return {
    add(k, at) { const c = arrive(k, {}, at && inWorld(at)); if (!c) return false; say(`${c.who.name} joins in!`); return true; },
    item(what, at) {
      const p = at ? inWorld(at) : { x: middle(), y: top() + 90 };
      if (what === "voltorb") { put("voltorb", p.x, p.y); playCry(menuCry(100)); return; }
      const toy = what === "toy", magic = what === "candy" || what === "big" || what === "tiny" ? what : undefined, same = w.things.filter((t) => (t.kind === "toy") === toy);
      if (same.length >= (toy ? 4 : 14)) w.remove(same[0]);
      const el = document.createElement("div"), img = new Image(), size = toy ? 50 : 42;
      el.className = styles.thing;
      img.src = itemIconUrl(toy ? "poke-toy" : magic ? { candy: "rare-candy", big: "big-mushroom", tiny: "tiny-mushroom" }[magic] : `${what}-berry`);
      img.alt = "";
      img.draggable = false;
      el.append(img);
      layer.append(el);
      const t: Thing = { kind: toy ? "toy" : "berry", berry: toy || magic ? undefined : (what as Berry), magic, el, x: p.x, y: p.y, vx: 0, vy: 0, turn: 0, size, state: adrift() ? "drift" : "air", floor: null, bites: 0, age: 0 };
      w.things.push(t);
      enter(t, Bodies.circle(p.x, p.y, size * 0.4, { restitution: toy ? 0.72 : 0.35, friction: 0.4, density: 0.0006 }));
      playBook("drop");
      for (const c of w.critters) if (c.state === "own" && !c.asleep && Math.abs(c.x - p.x) < 520 && (!c.act || c.act.idle)) { quit(c); c.busy = some(0.7, 1.6); if (!calm) c.dir = p.x > c.x ? 1 : -1; if (abit(c, toy ? "playful" : "hungry")) feel(c, "surprise", 0.8); }
    },
    block(kind, at) {
      if (props.length >= MOST_PROPS) return say("That’s as many things as fit in here.", true);
      const p = at ? inWorld(at) : { x: middle(), y: top() + 110 };
      put(kind, p.x, p.y, some(-0.08, 0.08));
      playBook("drop");
    },
    build(what) {
      const x = middle(), [cw, ch] = sizeOf("crate"), stack = (kind: PropKind, dx: number, up: number) => { if (props.length < MOST_PROPS) { const [, h] = sizeOf(kind); put(kind, Math.max(60, Math.min(W - 60, x + dx)), ground - up - h / 2); } };
      let wide = cw * 1.8;
      if (what === "tower") [3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) stack("crate", (i - (n - 1) / 2) * (cw + 3), row * (ch + 1)); });
      else if (what === "bridge") { const [bw, bh] = sizeOf("shelf"), far = bw / 2 - 34; for (const side of [-1, 1]) for (let up = 0; up < 2; up++) stack(up ? "crate" : "hay", side * far, up * (sizeOf("hay")[1] + 1)); stack("shelf", 0, sizeOf("hay")[1] + ch + 2); stack("pikachu", 0, sizeOf("hay")[1] + ch + bh + 4); wide = bw * 0.8; }
      else { const [dw, dh] = sizeOf("substitute"); [3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) stack("substitute", 130 + (i - (n - 1) / 2) * (dw + 4), row * (dh + 1)); }); stack("iron", -230, 0); wide = 240; say("Throw the iron ball at them!", true); }
      playBook("land");
      for (const c of w.critters) if (c.state === "own" && Math.abs(c.x - x) < wide) loose(c, c.x < x ? -6 : 6, -7);
    },
    sweep(one) { for (const p of [...props]) if (one === undefined || p.id === one) take(p); playBook("lift"); },
    play(what, who, foe) {
      const [lead, other] = [who, foe].map((k) => (k ? w.critters.find((c) => c.key === k) : undefined));
      if (calm) return say("Your device asks for less movement, so there are no games.", true);
      if (adrift()) return say("They need gravity for that.", true);
      if (!speed) return say("Press Play first.", true);
      if (playing) quit(playing);
      glide = 0;
      // Whoever was asked for comes, whatever it was up to, and the view goes along to where it is.
      for (const c of [lead, other]) if (c?.act && c.state === "own") { quit(c); const f = w.floorOf(c); if (f) c.y = f.y; }
      const to = Math.max(0, Math.min(W - innerWidth, lead && Math.abs(lead.x - cam - innerWidth / 2) > innerWidth * 0.38 ? lead.x - innerWidth / 2 : cam));
      if (to !== cam) goal = to;
      const sight = { left: Math.max(30, to + 20), right: Math.min(W - 30, to + innerWidth - 20) };
      const on = game({ ...w, floors: w.floors.filter((f) => f.key === "ground") }, what, (c) => c.el.isConnected && (c === other || (c.x > sight.left - 400 && c.x < sight.right + 400)), () => sight, lead, other);
      if (!on) return say(lead ? "It needs somebody to play with, and its feet on the ground." : "At least two of them have to be here for that.", true);
      playing = on.cast[0];
      watched = what === "battle" ? on.cast : [];
      begin(on.run, ...on.cast);
    },
    ask(who, what) {
      const c = w.critters.find((x) => x.key === who);
      if (!c) return;
      if (calm || !speed || c.state !== "own") return say(calm ? "Your device asks for less movement." : speed ? `${c.who.name} has to stand on its feet for that.` : "Press Play first.", true);
      quit(c);
      const f = w.floorOf(c);
      if (f) c.y = f.y;
      const { run, line, did } = obey(w, c, what);
      if (did) { c.fond += 0.5; cheer(c, 0.05); careFor(c.el?.dataset.key ?? c.key, "played"); }
      say(line, true, c.key);
      begin(run, c);
    },
    flute() {
      playBook("flute");
      let woke = 0;
      for (const c of w.critters) {
        if (c.asleep) woke++;
        if (c.state !== "own") continue;
        const f = w.floorOf(c);
        quit(c);
        if (f) c.y = f.y;
        cheer(c, 0.05);
        if (calm) { feel(c, "note"); continue; }
        begin((function* (): Script {
          for (let t = 0, wait = some(0, 0.25); t < wait;) t += yield;
          feel(c, "note", 1.8);
          const high = isLike(c, "sleepy", "calm", "proud") ? 6 : isLike(c, "playful") ? 22 : 14, y = c.y;
          for (let t = 0; t < 2.7;) { const dt = yield; t += dt; const p = t * Math.PI * 2.4; c.y = y - Math.abs(Math.sin(p)) * high; c.lean = Math.sin(p) * 9; if (Math.sin(p / 2) * c.dir < -0.98) c.dir = c.dir === 1 ? -1 : 1; }
          c.y = y;
          c.lean = 0;
        })(), c);
      }
      if (w.critters.length) say(woke ? `The flute woke ${woke === 1 ? "one of them" : `${woke} of them`} up!` : "Everyone dances to the flute!", true);
    },
    shake() {
      playBook("slide");
      if (!calm) stage.animate([{ translate: "0 0" }, { translate: "-11px 6px" }, { translate: "10px -6px" }, { translate: "-7px 4px" }, { translate: "0 0" }], { duration: 420 });
      for (const c of w.critters) { if (c.state === "held") continue; if (calm) { feel(c, "surprise"); continue; } const v = [some(-6, 6), -some(7, 15), some(-0.15, 0.15)] as const; loose(c, ...v); feel(c, "surprise", 0.9); }
      for (const [, o] of whose) if (!isCritter(o)) { const b = isThing(o) ? bodies.get(o) : o.body; if (b && !b.isStatic) { Body.setVelocity(b, { x: some(-6, 6), y: -some(5, 13) }); Body.setAngularVelocity(b, some(-0.15, 0.15)); } }
      say("The ground is shaking!", true);
    },
    weather(next_) { weather = next_; flash = 1.4; sky = []; },
    hour(h) { w.night = h === "night"; },
    pull(p) {
      const before = pull;
      pull = p;
      engine.gravity.scale = 0.0017 * PULLS[p];
      for (const [, b] of bodies) b.frictionAir = p === "none" ? 0.004 : 0.01;
      for (const q of props) q.body.frictionAir = p === "none" ? 0.004 : 0.01;
      if (p === "none") {
        for (const c of w.critters) if (c.state === "own") { loose(c, some(-1.5, 1.5), -some(1, 3), some(-0.03, 0.03)); feel(c, isLike(c, "playful", "calm") ? "star" : "surprise"); }
        for (const q of props) if (!q.body.isStatic) Body.setVelocity(q.body, { x: some(-1, 1), y: -some(0.5, 2) });
        for (const t of w.things) { const b = bodies.get(t); if (b) Body.setVelocity(b, { x: some(-1, 1), y: -some(1, 2.5) }); }
        if (w.critters.length) say("Everyone is floating!", true);
      } else if (before === "none") { for (const c of w.critters) if (c.state === "drift") { c.state = "air"; idle.delete(c); } for (const t of w.things) if (t.state === "drift") t.state = "air"; }
    },
    speed(n) { speed = n; layer.dataset.paused = n ? "" : "yes"; if (!n) delete layer.dataset.running; },
    follow(uid) { followed = uid; },
    status(uid) {
      const c = w.critters.find((x) => x.key === uid), m = moods.get(uid);
      if (!c || !m) return null;
      const known = about(c, (id) => find(String(id))?.name);
      // Not doing well shows on its face too.
      if (known.mood === "Normal" || known.mood === "Happy") known.mood = m.food < 0.2 || m.joy < 0.25 ? "Sad" : m.rest < 0.2 ? "Sigh" : m.joy > 0.75 ? "Happy" : known.mood;
      const friends = w.critters.flatMap((o) => { const n = o === c ? 0 : bonds[pair(uid, o.key)] ?? 0, word = bondName(n); return word ? [{ uid: o.key, name: o.who.name, icon: o.who.icon, word, n }] : []; }).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, 4).map(({ uid: u, name, icon, word }) => ({ uid: u, name, icon, word }));
      return { uid, key: c.el.dataset.key!, ...m, friends, about: known };
    },
    leave(uid) {
      const c = w.critters.find((x) => x.key === uid);
      if (!c) return;
      say(`${c.who.name} goes home.`, true);
      playBook("slide");
      if (calm || c.state !== "own") return gone(c);
      begin((function* (): Script { yield* home(w, c, { x: c.x, y: ground - c.h * 1.5 }); w.burst(c, 10); queueMicrotask(() => gone(c)); while (true) yield; })(), c);
    },
    restore(old) { Object.assign(bonds, old.bonds); old.blocks.forEach((b) => put(b.kind, b.x, b.y + ground, b.turn)); old.who.forEach((r) => arrive(r.key, r)); },
    empty() { [...w.critters].forEach(gone); [...w.things].forEach(w.remove); [...props].forEach(take); followed = null; lastLine = ""; },
    visit: () => ({
      who: w.critters.map((c) => ({ uid: c.key, key: c.el.dataset.key!, x: Math.round(c.x), size: c.size, fond: c.fond, ...mood(c) })), bonds: { ...bonds },
      // Counted from the ground, which is somewhere else on another screen.
      blocks: props.filter((p) => p.kind !== "voltorb").map((p): Block => ({ kind: p.kind as PropKind, x: Math.round(p.body.position.x), y: Math.round(p.body.position.y - ground), turn: Math.round(p.body.angle * 1000) / 1000 })),
    }),
    stop() {
      if (over) return;
      over = true;
      cancelAnimationFrame(frame);
      for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["wheel", wheel]] as const) stage.removeEventListener(name, f as EventListener);
      removeEventListener("keydown", key);
      removeEventListener("resize", resize);
      Engine.clear(engine);
      layer.remove();
      air.remove();
    },
  };
}
const menuCry = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
