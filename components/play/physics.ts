// Physics mode: everything on the shelves comes loose. Pick it up, throw it, pile it up. Loaded only when it is wanted.
import { Bodies, Body, Composite, Constraint, Engine, Events, Sleeping, Vector } from "matter-js";
import { playBook, playHit } from "@/lib/bookSounds";
import { playCry } from "./cries";
import styles from "./Play.module.css";

const STEP = 1000 / 60, FASTEST = 42, WALL = 400;
interface Thing { el: HTMLElement; source: HTMLElement; from: HTMLElement; body: Body; w: number; h: number; /** How much smaller it has got so far, and its body with it. */ now: number; solid: number; /** On its way up from behind the pile, touching nobody. */ rising: boolean; what: "book" | "soft"; big: number }
interface Spot { source: HTMLElement; from: HTMLElement; r: DOMRect; round: boolean; row: boolean }
// As many as a computer can still push about, in number and in pictures to keep ready.
const MOST = 900, PIXELS = 17e6, SMALLEST = 0.2;
export interface Physics { shake: () => void; float: (on: boolean) => void; back: () => void; /** At once, without a sight of it. */ stop: () => void }

/** `bar` is where the buttons are: things land on that too. `cryOf` is for the Pokémon that come loose by themselves, `onOpen` for one that is tapped. `ended` is called once everything is in its place again. */
export function startPhysics(room: HTMLElement, bar: HTMLElement | null, cryOf: (key: string) => string | undefined, onOpen: (key: string) => void, ended: () => void): Physics {
  const top = room.querySelector("header")?.getBoundingClientRect().bottom ?? 0, W = document.documentElement.clientWidth;
  let H = innerHeight, over = false;
  const layer = document.createElement("div");
  layer.className = styles.loose;
  layer.ariaHidden = "true";
  const engine = Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6 });
  const how = { friction: 0.5, frictionAir: 0.008, restitution: 0.28, density: 0.001, slop: 0.4 };

  /** What stands on the shelves in view and hasn't come loose yet. */
  function inView(): Spot[] {
    const spots: Spot[] = [];
    for (const source of room.querySelectorAll<HTMLElement>("main [data-shelf]:not([data-gone])")) {
      const place = source.getBoundingClientRect();
      if (place.bottom < top + 20 || place.top > H - 10 || !place.width) continue;
      // Among the icons it is the Pokémon itself that comes loose, not the square it is in.
      const small = source.querySelector<HTMLElement>("[data-spot]"), icon = small && source.offsetWidth < 200 ? small.querySelector("img") : null;
      const from = icon ?? source, r = from.getBoundingClientRect();
      if (r.width) spots.push({ source, from, r, round: !!icon, row: !!small && !icon });
    }
    return spots;
  }
  const things: Thing[] = [];
  let count = 0;
  const first = inView();
  // A full shelf leaves no room to throw anything: as they come loose the books get smaller, the fuller it was the more.
  let weight = 0, pixels = 0, size = 1;
  const fits = (share: number) => Math.min(1, Math.max(SMALLEST, Math.sqrt((share * W * (H - top)) / Math.max(1, weight))));
  const note = ({ r, round }: Spot) => { weight += r.width * r.height * (round ? 0.45 : 1); pixels += r.width * r.height; };
  first.forEach(note);
  size = Math.max(0.42, fits(0.36));
  function comeLoose({ source, from, r, round, row }: Spot): Thing {
    const el = from.cloneNode(true) as HTMLElement;
    for (const name of ["data-shelf", "data-book", "data-spot", "data-caught"]) { el.removeAttribute(name); el.querySelectorAll(`[${name}]`).forEach((x) => x.removeAttribute(name)); }
    el.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.decoding = "sync"; });
    el.dataset.thing = String(count++);
    Object.assign(el.style, { width: `${r.width}px`, height: `${r.height}px` });
    const x = r.left + r.width / 2, y = Math.max(top + (r.height * size) / 2 + 2, r.top + r.height / 2);
    const body = round ? Bodies.circle(x, y, r.width * 0.37 * size, { ...how, restitution: 0.36 }) : Bodies.rectangle(x, y, r.width * size, r.height * size, how);
    // A nudge, or a row of books would come down as straight as it stood.
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.04);
    source.dataset.gone = row ? "whole" : "";
    // A list's row is only a card; a spine is thinner than a cover, but as thick a book.
    const t: Thing = { el, source, from, body, w: r.width, h: r.height, now: 1, solid: size, rising: false, what: round ? "soft" : "book", big: round ? 0.3 : row ? 0.12 : r.width < 80 ? 0.6 : 0.85 };
    things.push(t);
    lay(t);
    layer.append(el);
    return t;
  }
  const still = { isStatic: true, friction: 0.7 };
  const floor = Bodies.rectangle(W / 2, H + WALL / 2, W + WALL * 2, WALL, still);
  const walls = [
    floor, Bodies.rectangle(W / 2, top - WALL / 2, W + WALL * 2, WALL, still),
    Bodies.rectangle(-WALL / 2, H / 2, WALL, H * 3, still), Bodies.rectangle(W + WALL / 2, H / 2, WALL, H * 3, still),
  ];
  const at = bar?.getBoundingClientRect(), rest = at && Bodies.rectangle(at.left + at.width / 2, at.top + at.height / 2, at.width, at.height, { ...still, chamfer: { radius: 10 } });
  if (rest) walls.push(rest);

  function lay({ el, body, w, h, now }: Thing) { el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad) scale(${now})`; }
  first.forEach(comeLoose);
  Composite.add(engine.world, [...walls, ...things.map((t) => t.body)]);
  room.append(layer);
  const wake = () => things.forEach((t) => { if (t.body.isSleeping) Sleeping.set(t.body, false); });
  const kick = (most: number) => { wake(); things.forEach((t) => { Body.setVelocity(t.body, { x: (Math.random() - 0.5) * most * 2, y: (Math.random() - 0.75) * most * 1.6 }); Body.setAngularVelocity(t.body, (Math.random() - 0.5) * 0.3); }); };

  // Every blow is heard as heavy and as hard as it is, from where it falls.
  const byBody = new Map(things.map((t) => [t.body.id, t]));
  Events.on(engine, "collisionStart", ({ pairs }) => {
    for (const { bodyA, bodyB, collision } of pairs) {
      const a = byBody.get(bodyA.id), b = byBody.get(bodyB.id), one = a ?? b;
      if (!one) continue;
      // Only how fast they meet counts, not how fast one slides along the other.
      const meets = Math.abs(Vector.dot(Vector.sub(bodyA.velocity, bodyB.velocity), collision.normal));
      if (meets < 3) continue;
      if (meets > 13 && one.what === "soft") playCry(cryOf(one.source.dataset.shelf!), true);
      const other = a && b ? b : null;
      playHit(one.what === "soft" && (!other || other.what === "soft") ? "soft" : "book", { size: other ? (one.big + other.big) / 2 : one.big, hard: Math.min(1, (meets - 2) / 22) });
    }
  });

  // Scrolling goes on: the pile stays with you, and grows with whatever the next shelves let go of. Nothing goes home before you
  // say so; the fuller it gets, the smaller everything becomes.
  let look = 0, slow = 0;
  let scrolled = scrollY;
  // On a long way to another region only the end of it counts.
  const scroll = () => { const far = Math.abs(scrollY - scrolled) > 170; scrolled = scrollY; if (far || !look) look = far ? 4 : 2; };
  const bump = (a: Thing, b: Thing) => a.body.bounds.min.x < b.body.bounds.max.x && a.body.bounds.max.x > b.body.bounds.min.x && a.body.bounds.min.y < b.body.bounds.max.y && a.body.bounds.max.y > b.body.bounds.min.y;
  const free = (t: Thing) => !things.some((o) => o !== t && !o.rising && bump(t, o));
  function more() {
    const spots = inView().filter(({ r }) => r.top + r.height / 2 > top + 10 && r.top + r.height / 2 < H - 10);
    if (!spots.length) return;
    // A computer that can't keep up gets a moment to catch its breath first.
    if (slow > 13) { look = 20; return; }
    const ready = spots.slice(0, 40);
    if (spots.length > 40) look = 6;
    for (const spot of ready) {
      if (things.length >= MOST || pixels + spot.r.width * spot.r.height > PIXELS) break;
      note(spot);
      const t = comeLoose(spot);
      byBody.set(t.body.id, t);
      Composite.add(engine.world, t.body);
      // From behind the pile it comes up over the top of it, and falls onto it from there.
      if (!free(t)) { t.rising = true; t.body.collisionFilter.mask = 0; }
    }
    const next = Math.min(size, fits(0.46));
    if (next < size) { size = next; wake(); }
    engine.positionIterations = things.length > 350 ? 5 : 8;
    engine.velocityIterations = things.length > 350 ? 4 : 6;
  }
  function rise(t: Thing) {
    const { body } = t, half = (t.h * t.solid) / 2;
    if (body.position.y - half < top + 8 || free(t)) { t.rising = false; body.collisionFilter.mask = -1; Body.setVelocity(body, { x: (Math.random() - 0.5) * 5, y: -3 }); return; }
    Body.setVelocity(body, { x: body.velocity.x, y: -15 });
  }

  // A tapped one opens. Its place on the shelf goes to where it lies for as long as that takes, so the book comes out of there
  // and goes back there.
  let opened: { t: Thing; seen: boolean; since: number } | null = null;
  function open(t: Thing) {
    const { source, body } = t, at = source.getBoundingClientRect();
    opened = { t, seen: false, since: performance.now() };
    delete source.dataset.gone;
    source.style.translate = `${body.position.x - at.left - at.width / 2}px ${body.position.y - at.top - at.height / 2}px`;
    if (t.what === "book") source.style.scale = String(t.now);
    t.el.style.visibility = "hidden";
    onOpen(source.dataset.shelf!);
  }
  function closed() {
    if (!opened) return;
    const { source, el, what, h } = opened.t;
    source.style.translate = source.style.scale = el.style.visibility = "";
    source.dataset.gone = what === "book" && source.tagName === "BUTTON" && h < 200 && source.querySelector("[data-spot]") ? "whole" : "";
    opened = null;
  }

  let held: { id: number; grip: Constraint; thing: Thing; body: Body; cry?: string; x: number; y: number; since: number; moved: boolean; way: number } | null = null;
  const down = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-thing]");
    if (!el || held || e.button !== 0) return;
    e.preventDefault();
    const thing = things.find((t) => t.el === el);
    if (!thing) return;
    const { body } = thing, cry = thing.what === "soft" ? cryOf(thing.source.dataset.shelf!) : undefined;
    if (thing.rising) { thing.rising = false; body.collisionFilter.mask = -1; }
    wake();
    const grip = Constraint.create({ pointA: { x: e.clientX, y: e.clientY }, bodyB: body, pointB: Vector.sub({ x: e.clientX, y: e.clientY }, body.position), length: 0, stiffness: 0.16, damping: 0.08 });
    held = { id: e.pointerId, grip, thing, body, cry, x: e.clientX, y: e.clientY, since: performance.now(), moved: false, way: 0 };
    Composite.add(engine.world, grip);
    layer.append(el);
    layer.setPointerCapture(e.pointerId);
    layer.dataset.holding = "";
    if (cry) playCry(cry); else playBook("lift");
  };
  const move = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    held.moved ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6;
    // Swung about, it lets you know.
    held.way += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (held.way > 1500) { held.way = 0; playCry(held.cry, true); }
    held.grip.pointA = { x: Math.max(4, Math.min(W - 4, e.clientX)), y: Math.max(top + 4, Math.min(H - 4, e.clientY)) };
  };
  const up = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const { grip, thing, body, cry, since, moved } = held;
    held = null;
    delete layer.dataset.holding;
    Composite.remove(engine.world, grip);
    if (moved && Body.getSpeed(body) > 14) playCry(cry, true);
    // Only tapped: its book opens.
    if (!moved && e.type === "pointerup" && performance.now() - since < 400) open(thing);
  };
  layer.addEventListener("pointerdown", down);
  layer.addEventListener("pointermove", move);
  layer.addEventListener("pointerup", up);
  layer.addEventListener("pointercancel", up);

  let last = performance.now(), owed = 0, frame = requestAnimationFrame(function tick(time) {
    // Everything lies still behind an open book.
    const reading = !!document.querySelector("[role=dialog]");
    if (reading || opened) {
      if (opened) { opened.seen ||= reading; if (!reading && (opened.seen || time - opened.since > 1500)) closed(); }
      last = time;
      frame = requestAnimationFrame(tick);
      return;
    }
    slow += (Math.min(60, time - last) - 16 - slow) * 0.1;
    owed = Math.min(owed + time - last, STEP * (things.length > 350 ? 2 : 4));
    last = time;
    if (look && !--look) more();
    for (; owed >= STEP; owed -= STEP) {
      // Never so fast that it would be through the floor before anyone notices.
      for (const t of things) if (t.rising) rise(t);
      for (const { body } of things) if (Body.getSpeed(body) > FASTEST) Body.setSpeed(body, FASTEST);
      if (held?.body.isSleeping) Sleeping.set(held.body, false);
      Engine.update(engine, STEP);
    }
    for (const t of things) {
      const shrinks = t.now > size;
      if (shrinks) t.now = Math.max(size, t.now - 0.03);
      if (t.solid > size + 0.004) { const by = Math.max(size / t.solid, 0.97); Body.scale(t.body, by, by); t.solid *= by; }
      if (shrinks || !t.body.isSleeping) lay(t);
    }
    frame = requestAnimationFrame(tick);
  });

  /** With `falls` the pile drops out of sight, as when the shelves behind it have changed. */
  function clear(falls = false) {
    if (!layer.isConnected) return;
    closed();
    things.forEach((t) => { delete t.source.dataset.gone; });
    layer.dataset.over = "";
    if (falls) layer.animate([{ transform: "none" }, { transform: "translateY(100vh)" }], { duration: 420, easing: "cubic-bezier(.5, 0, .9, .5)", fill: "forwards" }).finished.then(() => layer.remove(), () => layer.remove());
    else layer.remove();
    Engine.clear(engine);
  }
  function stop() {
    const was = over;
    over = true;
    cancelAnimationFrame(frame);
    removeEventListener("resize", resize);
    removeEventListener("scroll", scroll);
    clear(!was && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function back() {
    if (over) return;
    closed();
    over = true;
    cancelAnimationFrame(frame);
    removeEventListener("resize", resize);
    removeEventListener("scroll", scroll);
    layer.dataset.over = "";
    playBook("slide");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const home = things.map((t, i) => {
      // The short way round.
      const place = t.from.getBoundingClientRect(), angle = Math.atan2(Math.sin(t.body.angle), Math.cos(t.body.angle));
      return t.el.animate([
        { transform: `translate(${t.body.position.x - t.w / 2}px, ${t.body.position.y - t.h / 2}px) rotate(${angle}rad) scale(${t.now})` },
        { transform: `translate(${place.left}px, ${place.top}px) rotate(0rad) scale(1)` },
      ], { duration: calm ? 1 : 620, delay: calm ? 0 : (i / things.length) * 260, easing: "cubic-bezier(.3, .8, .25, 1.04)", fill: "both" }).finished;
    });
    void Promise.allSettled(home).then(() => {
      if (!layer.isConnected) return;
      clear();
      playBook("land");
      ended();
    });
  }
  // A phone's own bars come and go while scrolling: the floor moves along with the bottom of the screen.
  function resize() {
    if (document.documentElement.clientWidth !== W) return back();
    const by = innerHeight - H;
    H = innerHeight;
    for (const wall of [floor, rest]) if (wall) Body.translate(wall, { x: 0, y: by });
    wake();
  }
  addEventListener("resize", resize);
  addEventListener("scroll", scroll, { passive: true });

  return {
    shake: () => { kick(24); playBook("slide"); },
    float(on) {
      engine.gravity.scale = on ? 0 : 0.001;
      engine.enableSleeping = !on;
      things.forEach(({ body }) => { body.frictionAir = on ? 0.002 : 0.008; body.restitution = on ? 0.9 : 0.28; });
      wake();
      if (on) kick(3);
    },
    back, stop,
  };
}
