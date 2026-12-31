// Alive mode: the Pokémon on the shelves in view come out and live on them. What they do is in acts.ts; this is the ground
// under their feet, and your hand. Loaded only when it is wanted.
import { careFor } from "@/lib/care";
import { playBook, playHit } from "@/lib/bookSounds";
import { lineFor } from "@/lib/characterLines";
import { BERRIES, type Berry, type Character } from "@/lib/characters";
import { itemIconUrl } from "@/lib/itemIcons";
import type { Mood } from "@/lib/portraits";
import { comeRound, emerge, home, nap, petted, taken } from "./acts";
import { dress, drawCritter, feel, health, measure, newCritter, sparksOn } from "./critters";
import { director } from "./director";
import { playCry } from "./cries";
import { about, game, moodOf, obey, type About, type Game, type Trick } from "./games";
import styles from "./Play.module.css";
import { abit, isLike, oneOf, some, type Critter, type Floor, type Lively, type Script, type Thing, type World } from "./world";

export type { Lively } from "./world";
/** What is said under the shelves. With `key` it is about somebody whose book can be opened. */
export interface Said { line: string; key?: string; /** Who it is about, and the face it makes. */ face?: { key: string; icon: string; mood: Mood }; /** It is out, and can be asked to do something. */ out?: true }
export interface Alive { drop: (what: Berry | "toy", at?: { x: number; y: number }) => void; flute: () => void; /** Has them play something, `who` among them. */ play: (what: Game, who?: string) => void; ask: (who: string, what: Trick) => void; about: (who: string) => About | null; shake: () => void; float: (on: boolean) => void; /** One goes back into its book, and stays there until it is called. */ home: (who: string) => void; /** Everybody goes back. The shelves stay quiet until `out`, or with `close` it is over. */ back: (close?: boolean) => void; out: () => void; stop: () => void }

const FALL = 1900, BERRY_NAMES = Object.keys(BERRIES) as Berry[];
/** From a feather to a mountain, as one hears it. */
const heft = (c: Critter) => Math.max(0, Math.min(1, Math.log10(Math.max(0.5, c.is.weightKg)) / 2.7));
export const nextBerry = (last?: Berry): Berry => oneOf(BERRY_NAMES.filter((b) => b !== last));

export function startAlive(room: HTMLElement, find: (key: string) => Lively | undefined, characters: Record<string, Character>, tell: (said: Said) => void, ended: () => void, /** Whether anybody is out. */ crowd: (any: boolean) => void): Alive {
  const layer = document.createElement("div"), air = document.createElement("canvas"), sparks = sparksOn(air);
  layer.className = styles.meadow;
  // It gets darker over the books in the evening.
  layer.dataset.at = new Date().getHours() < 6 || new Date().getHours() > 20 ? "night" : "day";
  layer.ariaHidden = "true";
  air.className = styles.sparks;
  air.ariaHidden = "true";
  room.append(layer, air);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, scale = innerWidth < 760 ? 0.76 : 1, hour = new Date().getHours();
  // Those who are out come along when you scroll, so it gets busier up to a point.
  const MOST = innerWidth < 760 ? 18 : 38;
  let bornAt = 0, playing: Critter | null = null;
  let frame = 0, over = false, leaving = false, quiet = false, anybody = false, drifting = false, toldAt = -9000;
  /** Who is on the way back, and who was sent there, by the floor they were on. */
  const homing = new Set<Critter>(), sent = new Map<string, string | null>();
  const placeOf = (key: string) => room.querySelector<HTMLElement>(`main [data-shelf="${CSS.escape(key)}"]`);

  const w: World = {
    floors: [], critters: [], things: [], pointer: { x: -999, y: -999, fast: 0, near: false }, night: hour < 6 || hour > 20,
    floorOf: (c) => w.floors.find((f) => f.key === c.floor),
    feel,
    burst(c, count, shapes = c.who.shapes, ahead = false) {
      if (calm || Math.abs(c.y - scrollY - innerHeight / 2) > innerHeight * 0.7) return;
      sparks.add(c.x + (ahead ? c.dir * c.w * 0.45 : 0), c.y - scrollY - c.high - c.h * (ahead ? 0.55 : 0.5), count, shapes, c.who.colors, ahead ? c.dir : 0, scale);
    },
    cry(c) { playCry(c.who.cry); },
    // Not every squabble makes the news.
    tell(line) { const now = performance.now(); if (now - toldAt > 5000) { toldAt = now; tell({ line, face: faceIn(line) }); } },
    shout(line) { toldAt = performance.now(); tell({ line, face: faceIn(line) }); },
    health,
    // A heavy one coming down makes the shelf jump, and everyone on it.
    thump(c) {
      playHit("soft", { size: 1, hard: 0.9 });
      for (const o of w.critters) if (o !== c && o.floor === c.floor && !o.act && o.state === "own" && Math.abs(o.x - c.x) < 360) { o.state = "air"; o.vy = -some(170, 330); o.vx = 0; o.spin = 0; w.feel(o, "surprise", 0.7); }
    },
    free: (c) => quit(c),
    remove(t) { w.things = w.things.filter((x) => x !== t); t.el.remove(); },
  };

  /** Whoever is named first in what is said. */
  function faceIn(line: string) {
    const c = w.critters.filter((o) => line.startsWith(o.who.name)).sort((a, b) => b.who.name.length - a.who.name.length)[0];
    return c && { key: c.key, icon: c.who.icon, mood: moodOf(c) };
  }
  const { begin, quit, next, step } = director(w);

  /* ---------- who is out ---------- */
  // Every row of books in view is a floor to walk on.
  function look() {
    for (const c of w.critters) if (c.clear === 1 && c.el.isConnected && !homing.has(c)) placeOf(c.key)?.setAttribute("data-out", "");
    const rows = new Map<number, Floor>(), up = scrollY;
    for (const el of room.querySelectorAll<HTMLElement>("main [data-shelf]")) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 60 || r.top > innerHeight + 100 || !r.width) continue;
      const y = Math.round(r.bottom + up), row = rows.get(y);
      if (row) { row.left = Math.min(row.left, r.left); row.right = Math.max(row.right, r.right); row.keys.push(el.dataset.shelf!); }
      else rows.set(y, { key: el.dataset.shelf!, y, left: r.left, right: r.right, keys: [el.dataset.shelf!] });
    }
    // Rows of small things are close together: there every second or third is enough.
    w.floors = [...rows.values()].sort((a, b) => a.y - b.y).reduce<Floor[]>((kept, f) => {
      const above = kept[kept.length - 1];
      if (above && f.y - above.y < 105) above.keys.push(...f.keys); else kept.push(f);
      return kept;
    }, []);
    if (drifting || leaving || !w.floors.length) return;
    for (const c of w.critters) {
      const far = c.y < up - 60 || c.y > up + innerHeight + 260;
      if (c.state === "air" && c.y < up - 300) c.y = up - some(0, 160);
      if (homing.has(c) || c.state !== "own" || w.floors.some((f) => f.key === c.floor)) continue;
      const near = w.floors.find((f) => Math.abs(f.y - c.y) < 8);
      if (near) c.floor = near.key; else if (!c.act || far) follow(c);
    }
    for (const t of w.things) if (t.state === "rest" && !w.floors.some((f) => f.key === t.floor)) {
      const near = w.floors.find((f) => Math.abs(f.y - t.y) < 8);
      if (near) t.floor = near.key; else { t.state = "air"; t.vy = 0; t.y = up - some(0, 80); }
    }
    if (quiet) return;
    for (const f of w.floors) {
      const wanted = Math.max(1, Math.min(4, Math.round((f.right - f.left) / 370)));
      for (let here = w.critters.filter((c) => c.floor === f.key).length + [...sent.values()].filter((at) => at === f.key).length; here < wanted && w.critters.length < MOST && taken(w, f) < 0.5; here++) {
        const free = f.keys.filter((k) => !sent.has(k) && !w.critters.some((c) => c.key === k));
        // Whoever has something to do with those who are out comes sooner: family, friends, and those who don't get on.
        const known = free.filter((k) => { const id = find(k)?.id, is = id && characters[id]; return is && w.critters.some((c) => c.who.id !== id && (c.is.family === is.family || [is.rivals, is.hunts, is.likes].some((l) => l?.includes(c.who.id)) || [c.is.rivals, c.is.hunts, c.is.likes].some((l) => l?.includes(id)))); });
        const key = oneOf(known.length && Math.random() < 0.6 ? known : free), who = key && find(key), is = who && characters[who.id];
        if (!who || !is) break;
        come(key, who, is, f);
      }
    }
  }

  /** The book it lives in stirs, and its colours light up. */
  function stir(key: string, who: Lively, wait: number) {
    const color = who.colors[0] ?? "#fff";
    placeOf(key)?.animate([
      { rotate: "0deg", filter: "brightness(1)" }, { rotate: "-2deg", filter: `brightness(1.25) drop-shadow(0 0 8px ${color})` }, { rotate: "2.4deg" }, { rotate: "-2.8deg", filter: `brightness(1.7) drop-shadow(0 0 20px ${color})` },
      { rotate: "2deg", filter: `brightness(1.35) drop-shadow(0 0 14px ${color})` }, { rotate: "0deg", filter: "brightness(1)" },
    ], { duration: 780, delay: wait * 1000, easing: "ease-in-out" });
  }
  /** Where its picture is: on the page, in the middle of the cover, or at the head of a spine. */
  function pictureOf(key: string) {
    const place = placeOf(key), r = (place?.querySelector("[data-spot]") ?? place)?.getBoundingClientRect();
    return r?.width ? { x: r.left + r.width / 2, y: r.top + scrollY + (r.height > r.width * 2.4 ? r.width * 0.8 : r.height * 0.45) } : null;
  }
  function come(key: string, who: Lively, is: Character, f: Floor, called = false) {
    const from = pictureOf(key), c = newCritter(key, who, is, f.key, from?.x ?? some(f.left, f.right), f.y);
    c.clear = 0;
    dress(c, () => {
      if (over || homing.has(c) || !w.critters.includes(c)) return;
      measure(c, scale);
      if (c.el.isConnected) return;
      layer.append(c.el);
      const out = () => {
        placeOf(key)?.setAttribute("data-out", "");
        c.img.animate([{ scale: "0", filter: "brightness(0) invert(1)" }, { scale: "0.7", filter: "brightness(0) invert(1)", offset: 0.4 }, { scale: "1.22", filter: "brightness(1.6)", offset: 0.8 }, { scale: "1" }], { duration: 520, easing: "ease-out" });
        w.burst(c, 9);
      };
      if (calm || !from || drifting) { c.clear = 1; placeOf(key)?.setAttribute("data-out", ""); return; }
      // One after another.
      const now = performance.now(), wait = called ? 0 : Math.max(0, bornAt - now) / 1000;
      if (!called) bornAt = Math.max(now, bornAt) + some(150, 300);
      stir(key, who, wait);
      begin(emerge(w, c, from, wait + 0.45, out), c);
    });
    w.critters.push(c);
    drawCritter(c, 0);
  }

  /** Called out by a tap on its book. A second tap, once it is out, opens the book as always. */
  function call(e: MouseEvent) {
    // The button that opens its book taps it too, but not with a finger.
    const place = e.isTrusted && !leaving ? (e.target as Element).closest<HTMLElement>("main [data-shelf]") : null, key = place?.dataset.shelf;
    if (!key || w.critters.some((c) => c.key === key)) return;
    look();
    const who = find(key), is = who && characters[who.id], f = w.floors.find((x) => x.keys.includes(key));
    if (!who || !is || !f) return;
    e.preventDefault();
    e.stopPropagation();
    // Somebody nobody has met yet makes room when it is really full.
    if (w.critters.length >= MOST + 14) { const c = w.critters.find((x) => !x.fond && x.state === "own"); if (c) { quit(c); w.critters = w.critters.filter((x) => x !== c); placeOf(c.key)?.removeAttribute("data-out"); c.el.remove(); } }
    sent.delete(key);
    come(key, who, is, f, true);
    toldAt = performance.now();
    tell({ line: `${who.name} comes out of its book!`, face: { key, icon: who.icon, mood: "Joyous" } });
  }
  room.addEventListener("click", call, true);

  /** Its shelf went out of sight: it comes along, down from above or up in one great leap. */
  function follow(c: Critter) {
    quit(c);
    Object.assign(c, { state: "air", high: 0, vx: some(-40, 40), vy: 0, spin: 0, turn: 0 });
    if (c.y < scrollY + innerHeight / 2) { c.y = scrollY - some(0, 220); c.past = oneOf(w.floors).y - 4; return; }
    const f = oneOf(w.floors.slice(-2));
    c.y = scrollY + innerHeight + c.h;
    c.x = Math.max(f.left + c.w, Math.min(f.right - c.w, c.x));
    c.vy = -Math.sqrt(2 * FALL * Math.max(60, c.y - f.y + some(50, 110)));
  }

  /* ---------- falling and floating ---------- */
  function fly(o: Critter | Thing, half: number, tall: number, dt: number): "landed" | "bounced" | null {
    const before = o.y, W = document.documentElement.clientWidth, past = ("past" in o && o.past) || 0;
    o.vy = Math.min(1500, o.vy + FALL * dt);
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < half || o.x > W - half) { o.x = Math.max(half, Math.min(W - half, o.x)); o.vx *= -0.6; }
    if (o.y - tall < scrollY && o.vy < 0) o.vy = 0;
    if (o.vy <= 0) return null;
    const last = w.floors[w.floors.length - 1], f = w.floors.find((x) => x.y >= past && before <= x.y + 1 && o.y >= x.y && o.x > x.left - half && o.x < x.right + half) ?? (last && o.y > Math.max(last.y, scrollY + innerHeight + 160) ? last : undefined);
    if (!f) return null;
    if ("past" in o) o.past = 0;
    o.floor = f.key;
    o.y = f.y;
    o.x = Math.max(f.left + half, Math.min(f.right - half, o.x));
    return "landed";
  }
  function float(o: Critter | Thing, half: number, tall: number, dt: number) {
    const W = document.documentElement.clientWidth, top = scrollY + 130, end = scrollY + innerHeight - 10;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < half) { o.x = half; o.vx = Math.abs(o.vx); } else if (o.x > W - half) { o.x = W - half; o.vx = -Math.abs(o.vx); }
    if (o.y - tall < top) { o.y = top + tall; o.vy = Math.abs(o.vy); } else if (o.y > end) { o.y = end; o.vy = -Math.abs(o.vy); }
    const speed = Math.hypot(o.vx, o.vy);
    if (speed > 60) { o.vx *= 1 - 0.7 * dt; o.vy *= 1 - 0.7 * dt; }
  }
  const lift = (c: Critter) => { quit(c); c.state = "drift"; c.vx += some(-60, 60); c.vy -= some(20, 90); c.spin = some(-50, 50); c.sunk = 0; c.high = 0; };

  /* ---------- every frame ---------- */
  let last = performance.now(), looked = -1000;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), time = now / 1000;
    last = now;
    // Nobody moves behind an open book.
    if (document.querySelector("[role=dialog]")) { if (sparks.busy) { sparks.clear(); sparks.draw(0); } return; }
    if (now - looked > 350) { looked = now; look(); }
    w.pointer.fast *= 1 - Math.min(1, dt * 4);
    step(dt);
    for (const c of [...w.critters]) {
      c.going -= dt;
      c.busy -= dt;
      if (c.bubble && (c.bubbleLeft -= dt) <= 0) { c.bubble.remove(); c.bubble = null; }
      if (c.state === "drift") { float(c, c.w / 2, c.h, dt); c.turn += c.spin * dt; }
      else if (c.state === "air") {
        c.turn += c.spin * dt;
        // Wings are for this.
        if (c.who.flies && c.vy > 120) c.vy -= FALL * 0.8 * dt;
        const hard = c.vy;
        if (fly(c, c.w / 2, c.h, dt)) {
          if (hard > 180) playHit("soft", { size: heft(c), hard: Math.min(1, hard / 1300) });
          if (hard > 760 && !calm) { c.vy = -hard * 0.3; c.vx *= 0.5; c.spin *= 0.4; if (c.is.weightKg > 150) w.thump(c); }
          else { const thrown = Math.abs(c.spin) > 30 || hard > 560; Object.assign(c, { state: "own", vx: 0, vy: 0, spin: 0, turn: 0 }); if (!calm) begin(comeRound(w, c, thrown), c); }
        }
      } else if (c.state === "own") {
        c.high += (c.aim - c.high) * Math.min(1, dt * 3);
        const f = w.floorOf(c);
        if (!c.act && f && !homing.has(c)) {
          if (Math.abs(f.y - c.y) > 3) { c.state = "air"; c.vx = 0; c.vy = 0; }
          else {
            c.y = f.y;
            c.x = Math.max(f.left + c.w / 2, Math.min(f.right - c.w / 2, c.x));
            // A hand that comes near: the bold come to look, the shy back off.
            const off = w.pointer.x - c.x, close = w.pointer.near && Math.hypot(off, w.pointer.y - (c.y - c.h / 2)) < 150;
            if (close && !calm) {
              c.dir = off > 0 ? 1 : -1;
              if (isLike(c, "shy") && c.fond < 3 && w.pointer.fast > 500) { w.feel(c, "surprise", 0.7); c.follows = 0; c.x -= Math.sign(off); begin((function* (): Script { const x = c.x - Math.sign(off) * 150; for (let t = 0; t < 0.7;) { const d = yield; t += d; c.dir = off > 0 ? -1 : 1; c.x += Math.sign(x - c.x) * 210 * d; c.gone += 210 * d; c.going = 0.1; } })(), c); }
            }
            if (c.busy <= 0 && !calm && !c.act && c.el.isConnected) next(c);
          }
        }
      }
      drawCritter(c, time);
    }
    for (const t of [...w.things]) {
      t.age += dt;
      if (t.state === "drift") { float(t, t.size / 2, t.size, dt); t.turn += t.vx * dt; }
      else if (t.state === "air") {
        const hard = t.vy;
        t.turn += t.vx * dt * 1.6;
        if (fly(t, t.size / 2, t.size, dt)) {
          if (hard > (t.kind === "toy" ? 150 : 420)) { t.vy = -hard * (t.kind === "toy" ? 0.62 : 0.3); t.vx *= 0.8; if (hard > 330) { if (t.kind === "toy") playBook("boing"); else playHit("soft", { size: 0.05, hard: Math.min(0.6, hard / 1500) }); } }
          else if (Math.abs(t.vx) > 24) { t.vy = 0; t.vx *= 1 - 2.4 * dt; }
          else { t.state = "rest"; t.vx = t.vy = 0; }
        }
      }
      // What nobody wants is cleared away in the end.
      if (t.age > 90 && t.state === "rest") { w.remove(t); continue; }
      t.el.style.transform = `translate(${t.x - t.size / 2}px, ${t.y - t.size}px) rotate(${t.turn}deg) scale(${1 - Math.min(3, t.bites) * 0.22})`;
    }
    const any = w.critters.length > homing.size;
    if (any !== anybody) { anybody = any; crowd(any); }
    sparks.draw(dt);
  }
  frame = requestAnimationFrame(tick);

  /* ---------- your hand ---------- */
  let held: { what: Critter | Thing; id: number; x: number; y: number; moved: boolean; vx: number; vy: number; at: number; on: number } | null = null;
  const isCritter = (o: Critter | Thing): o is Critter => "who" in o;
  const under = (e: Event) => { const el = (e.target as Element).closest(`.${styles.critter}, .${styles.thing}`); return el ? w.critters.find((c) => c.el === el) ?? w.things.find((t) => t.el === el) : undefined; };
  const down = (e: PointerEvent) => {
    const what = under(e);
    if (!what || held || e.button !== 0 || (isCritter(what) && homing.has(what))) return;
    e.preventDefault();
    held = { what, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, vx: 0, vy: 0, at: e.timeStamp, on: scrollY };
    what.el.setPointerCapture(e.pointerId);
  };
  // It stays in your hand while the page goes by.
  const scroll = () => { if (held?.moved) held.what.y += scrollY - held.on; if (held) held.on = scrollY; if (w.pointer.near) w.pointer.near = false; };
  addEventListener("scroll", scroll, { passive: true });
  function carry(e: PointerEvent) {
    if (!held || held.id !== e.pointerId) return;
    const { what } = held;
    if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) {
      held.moved = true;
      if (isCritter(what)) { quit(what); Object.assign(what, { turn: 0, spin: 0, high: 0, follows: 0 }); w.feel(what, abit(what, "playful") ? "star" : isLike(what, "fierce", "proud") ? "anger" : "surprise"); }
      what.state = "held";
      what.el.dataset.held = "";
      playBook("lift");
    }
    if (!held.moved) return;
    const dt = Math.max(8, e.timeStamp - held.at) / 1000, tall = isCritter(what) ? what.h * 0.45 : what.size / 2, x = e.clientX, y = e.clientY + scrollY + tall;
    held.vx = held.vx * 0.55 + ((x - what.x) / dt) * 0.45;
    held.vy = held.vy * 0.55 + ((y - what.y) / dt) * 0.45;
    held.at = e.timeStamp;
    what.x = x;
    what.y = y;
    what.vx = held.vx;
  }
  const drop = (e: PointerEvent) => {
    if (!held || held.id !== e.pointerId) return;
    const { what, moved, vx, vy, at } = held, resting = e.timeStamp - at > 90, most = (n: number, m: number) => Math.max(-m, Math.min(m, n));
    held = null;
    delete what.el.dataset.held;
    if (moved) {
      const heavy = isCritter(what) ? Math.max(0.55, Math.min(1, 1.25 - what.is.weightKg / 500)) : 1;
      what.vx = resting ? 0 : most(vx * heavy, 1300);
      what.vy = resting ? 0 : most(vy * heavy, 1250);
      if (isCritter(what)) what.spin = Math.abs(what.vx) > 260 ? what.vx * 0.55 : 0; else what.age = 0;
      what.state = drifting ? "drift" : "air";
      // Never let go below the last shelf.
      const end = w.floors[w.floors.length - 1];
      if (end && what.y > end.y) what.y = end.y - 1;
      if (!resting && Math.hypot(vx, vy) > 500) playBook("slide");
      return;
    }
    if (!isCritter(what)) { if (what.state === "rest") { what.state = "air"; what.vy = -420; what.vx = some(-160, 160); playBook("boing"); } return; }
    // Petted.
    const c = what, slept = c.asleep;
    w.pointer.x = e.clientX;
    c.pokes = Math.max(0, c.pokes) + 1;
    if (!slept) c.fond++;
    careFor(c.el?.dataset.key ?? c.key, "pet");
    tell({ line: lineFor(c.who.name, c.is.natures[0], c.fond, slept, c.pokes), key: c.key, out: true });
    w.cry(c);
    if (c.state === "drift") { c.spin = some(-260, 260); w.feel(c, "star"); return; }
    if (calm) { w.feel(c, "heart"); return; }
    if (c.state !== "own") return;
    if (c.fond >= 5 && c.fond % 5 === 0) c.follows = 14;
    // In the middle of a jump it comes down first.
    if (c.act) { quit(c); const f = w.floorOf(c); if (f && Math.abs(f.y - c.y) > 50) { c.state = "air"; c.vy = 0; w.feel(c, "surprise"); return; } if (f) c.y = f.y; }
    if (slept) c.asleep = true;
    begin(petted(w, c), c);
  };
  let seen = 0;
  const watch = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && !held) { w.pointer.near = false; return; }
    const x = e.clientX, y = e.clientY + scrollY, dt = Math.max(8, e.timeStamp - seen) / 1000;
    if (dt < 0.2) w.pointer.fast = w.pointer.fast * 0.7 + (Math.hypot(x - w.pointer.x, y - w.pointer.y) / dt) * 0.3;
    seen = e.timeStamp;
    Object.assign(w.pointer, { x, y, near: true });
  };
  const gone = () => { w.pointer.near = false; };
  layer.addEventListener("pointerdown", down);
  layer.addEventListener("pointermove", carry);
  layer.addEventListener("pointerup", drop);
  layer.addEventListener("pointercancel", drop);
  addEventListener("pointermove", watch, { passive: true });
  document.documentElement.addEventListener("pointerleave", gone);

  function stop() {
    if (over) return;
    over = true;
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", watch);
    room.removeEventListener("click", call, true);
    removeEventListener("scroll", scroll);
    document.documentElement.removeEventListener("pointerleave", gone);
    layer.remove();
    air.remove();
    room.querySelectorAll("[data-out]").forEach((el) => el.removeAttribute("data-out"));
  }
  const inView = () => w.critters.filter((c) => c.state !== "held" && !homing.has(c));

  /** Back into its picture. However that goes, it is gone in the end. */
  function sendHome(c: Critter, wait: number, then: () => void) {
    if (homing.has(c)) return;
    homing.add(c);
    if (held?.what === c) held = null;
    delete c.el.dataset.held;
    const gone = () => {
      if (!homing.delete(c)) return;
      clearTimeout(late);
      w.critters = w.critters.filter((o) => o !== c);
      placeOf(c.key)?.removeAttribute("data-out");
      c.el.remove();
      then();
    }, late = setTimeout(() => { quit(c); gone(); }, 3000);
    if (calm || !c.el.isConnected) { quit(c); gone(); return; }
    const at = pictureOf(c.key), y = at && Math.max(scrollY - 160, Math.min(scrollY + innerHeight + 160, at.y));
    quit(c);
    Object.assign(c, { state: "own", turn: 0, spin: 0, aim: 0, follows: 0, vx: 0, vy: 0 });
    begin((function* (): Script {
      for (let t = 0; t < wait;) t += yield;
      yield* home(w, c, at && { x: at.x, y: y! });
      if (at) {
        // White and small again, and it is a picture.
        if (y === at.y) stir(c.key, c.who, 0);
        void c.img.animate([{ scale: "1", filter: "brightness(1)" }, { scale: "0.8", filter: "brightness(0) invert(1)", offset: 0.4 }, { scale: "0", filter: "brightness(0) invert(1)" }], { duration: 260, easing: "ease-in", fill: "forwards" });
        for (let t = 0; t < 0.26;) t += yield;
      }
      gone();
    })(), c);
  }

  return {
    drop(what, at) {
      const old = w.things.filter((t) => (what === "toy") === (t.kind === "toy"));
      if (old.length >= (what === "toy" ? 1 : 6)) w.remove(old[0]);
      const el = document.createElement("div"), img = new Image(), size = what === "toy" ? 46 : 40, f = w.floors[Math.floor(w.floors.length / 2)];
      el.className = styles.thing;
      img.src = itemIconUrl(what === "toy" ? "poke-toy" : `${what}-berry`);
      img.alt = "";
      img.draggable = false;
      el.append(img);
      layer.append(el);
      const x = at?.x ?? some(f ? f.left + 80 : 80, Math.max(f ? f.right - 80 : 200, 81)), y = at ? at.y + scrollY : scrollY + 190;
      w.things.push({ kind: what === "toy" ? "toy" : "berry", berry: what === "toy" ? undefined : what, el, x, y, vx: some(-90, 90), vy: 0, turn: 0, size, state: drifting ? "drift" : "air", floor: null, bites: 0, age: 0 });
      playBook("drop");
      // It doesn't go unnoticed.
      for (const c of w.critters) if (c.state === "own" && !homing.has(c) && !c.asleep && Math.abs(c.x - x) < 520) { if (!c.act || c.act.cast.length === 1) { quit(c); c.busy = some(0.7, 1.6); if (!calm) c.dir = x > c.x ? 1 : -1; if (abit(c, what === "toy" ? "playful" : "hungry")) w.feel(c, "surprise", 0.8); } }
    },
    play(what, who) {
      const lead = who ? w.critters.find((c) => c.key === who) : undefined, say = (line: string) => { toldAt = performance.now(); tell({ line }); };
      if (leaving) return;
      if (calm) return say("Your device asks for less movement, so there are no games.");
      if (drifting) return say("They need their feet on the ground for that.");
      if (playing) quit(playing);
      const inside = (y: number) => y > scrollY + 150 && y < scrollY + innerHeight - 90, clear = w.floors.some((f) => inside(f.y));
      const all = clear ? { ...w, floors: w.floors.filter((f) => inside(f.y)) } : w, on = game(all, what, (c) => c.el.isConnected && !homing.has(c) && c.y > scrollY + 60 && c.y < scrollY + innerHeight + 200, (f) => ({ left: Math.max(0, f.left), right: Math.min(document.documentElement.clientWidth, f.right) }), lead);
      if (!on) return say(lead ? "It needs somebody to play with, and its feet on the ground." : "At least two of them have to be out for that.");
      // Played in the whole of it, not in the part that is in sight now.
      playing = on.cast[0];
      begin(on.run, ...on.cast);
    },
    ask(who, what) {
      const c = w.critters.find((x) => x.key === who);
      if (!c || homing.has(c)) return;
      const says = (line: string) => { tell({ line, key: c.key, out: true }); };
      if (calm || c.state !== "own") return says(calm ? "Your device asks for less movement." : `${c.who.name} has to stand on its feet for that.`);
      quit(c);
      const f = w.floorOf(c);
      if (f) c.y = f.y;
      const { run, line, did } = obey(w, c, what);
      if (did) { c.fond += 0.5; careFor(c.el?.dataset.key ?? c.key, "played"); }
      says(line);
      begin(run, c);
    },
    about(who) { const c = w.critters.find((x) => x.key === who); return c && !homing.has(c) ? about(c, (id) => find(String(id))?.name) : null; },
    flute() {
      playBook("flute");
      let woke = 0;
      for (const c of inView()) {
        if (c.asleep) woke++;
        if (c.state !== "own") continue;
        const f = w.floorOf(c);
        quit(c);
        if (f) c.y = f.y;
        if (calm) { w.feel(c, "note"); continue; }
        // Everybody up, and everybody dances. The sleepy only nod.
        begin((function* (): Script {
          for (let t = 0, wait = some(0, 0.25); t < wait;) t += yield;
          w.feel(c, "note", 1.8);
          const high = isLike(c, "sleepy", "calm", "proud") ? 6 : isLike(c, "playful") ? 22 : 14;
          for (let t = 0; t < 2.7;) { const dt = yield; t += dt; const p = t * Math.PI * 2.4; c.y = (f?.y ?? c.y) - Math.abs(Math.sin(p)) * high; c.lean = Math.sin(p) * 9; if (Math.sin(p / 2) * c.dir < -0.98) c.dir = c.dir === 1 ? -1 : 1; }
          c.y = f?.y ?? c.y;
          c.lean = 0;
          if (isLike(c, "sleepy") && Math.random() < 0.6) yield* nap(w, c);
        })(), c);
      }
      toldAt = performance.now();
      tell({ line: woke ? `The flute woke ${woke === 1 ? "one of them" : `${woke} of them`} up!` : "Everyone dances to the flute!" });
    },
    shake() {
      playBook("slide");
      toldAt = performance.now();
      if (calm) { inView().forEach((c) => w.feel(c, "surprise")); return; }
      room.querySelector("main")?.animate([{ translate: "0 0" }, { translate: "-9px 4px" }, { translate: "8px -4px" }, { translate: "-5px 2px" }, { translate: "0 0" }], { duration: 380 });
      for (const o of [...inView(), ...w.things.filter((t) => t.state !== "held")]) {
        if (isCritter(o)) { quit(o); o.high = 0; o.spin = some(-420, 420); w.feel(o, "surprise", 0.9); }
        o.vx += some(-330, 330);
        o.vy = -some(380, 820);
        if (drifting) o.vy *= 0.5;
        o.state = drifting ? "drift" : "air";
      }
      tell({ line: "The shelves are shaking!" });
    },
    float(on) {
      drifting = on;
      playBook(on ? "on" : "off");
      toldAt = performance.now();
      for (const c of inView()) { if (on) { lift(c); w.feel(c, isLike(c, "playful", "calm") ? "star" : "surprise"); } else { c.state = "air"; c.spin *= 2; } }
      for (const t of w.things) if (t.state !== "held") { t.state = on ? "drift" : "air"; if (on) { t.vx += some(-50, 50); t.vy = -some(20, 80); } }
      tell({ line: on ? "Everyone is floating!" : "Back on their feet." });
    },
    home(who) {
      const c = w.critters.find((x) => x.key === who);
      if (!c || homing.has(c)) return;
      sent.set(c.key, c.floor);
      playBook("slide");
      toldAt = performance.now();
      tell({ line: `${c.who.name} goes back into its book.`, face: { key: c.key, icon: c.who.icon, mood: "Happy" } });
      sendHome(c, 0, () => playBook("land"));
    },
    back(close) {
      if (leaving || over) return;
      leaving = !!close;
      quiet = true;
      drifting = false;
      sent.clear();
      [...w.things].forEach(w.remove);
      const all = w.critters.filter((c) => !homing.has(c)), done = () => {
        if (over || w.critters.length) return;
        if (all.length) playBook("land");
        if (leaving) { stop(); ended(); }
      };
      if (all.length) playBook("slide");
      all.forEach((c) => sendHome(c, some(0, 0.4), done));
      // Closed while they were already on their way, or when nobody was out.
      const wait = () => { if (over || !leaving) return; if (w.critters.length) setTimeout(wait, 100); else { stop(); ended(); } };
      if (leaving) wait();
    },
    out() { quiet = false; sent.clear(); bornAt = 0; look(); },
    stop,
  };
}
