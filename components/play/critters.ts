// A Pokémon out on its feet: how big it is, how it moves, and the sparks around it. For alive mode and the simulation.
import { drawBit, type Bit } from "@/components/WorldAir";
import type { Character } from "@/lib/characters";
import { elsewhere } from "@/lib/moving";
import { drawnHeight } from "@/lib/stature";
import type { Shape } from "@/lib/typeWorlds";
import { dressPixels, drawPixels, measurePixels, pixelsOf, undress } from "./pixels";
import styles from "./Play.module.css";
import { oneOf, some, type Box, type Critter, type Feeling, type Lively } from "./world";

export function newCritter(key: string, who: Lively, is: Character, floor: string, x: number, y: number): Critter {
  const el = document.createElement("div"), img = new Image();
  el.className = styles.critter;
  img.alt = "";
  img.draggable = false;
  img.crossOrigin = "anonymous";
  el.append(img);
  return {
    key, who, is, el, img, bubble: null, bubbleLeft: 0, floor, x, y, w: 70, h: 70, dir: Math.random() < 0.5 ? 1 : -1,
    state: "own", vx: 0, vy: 0, turn: 0, spin: 0, act: null, gone: 0, going: 0, high: 0, aim: who.flies ? some(20, 62) : 0, lean: 0, tall: 1, sunk: 0, clear: 1,
    phase: some(0, 9), asleep: false, fond: 0, pokes: 0, follows: 0, busy: some(0.3, 2), still: false, box: null, size: 1,
  };
}
// The pictures come with a lot of empty room around them. Knowing where the Pokémon itself is, its height is right and its feet are on the ground.
const boxes = new Map<string, Promise<Box>>();
const boxOf = (url: string) => {
  const known = boxes.get(url);
  if (known) return known;
  const made = (async () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, page = document.createElement("canvas"), ink = page.getContext("2d", { willReadFrequently: true })!;
    page.width = W; page.height = H;
    ink.drawImage(img, 0, 0);
    const { data } = ink.getImageData(0, 0, W, H);
    let left = W, right = -1, top = H, bottom = -1, full = 0;
    for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i] > 24) { full++; const x = n % W, y = (n - x) / W; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
    if (right < left) throw new Error("nothing on it");
    return { x: left, y: top, w: right - left + 1, h: bottom - top + 1, W, H, full };
  })();
  boxes.set(url, made);
  made.catch(() => boxes.delete(url));
  return made;
};
// The large ones come a few at a time, so that the small ones of everybody else are not kept waiting.
let coming = 0;
const waiting: (() => void)[] = [];
const inTurn = async <T,>(what: () => Promise<T>): Promise<T> => {
  if (coming >= 6) await new Promise<void>((go) => waiting.push(go));
  coming++;
  try { return await what(); } finally { coming--; waiting.shift()?.(); }
};
/** Not for somebody who is counting their data, or on a slow line. */
const plenty = () => { const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !line?.saveData && !/2g|3g/.test(line?.effectiveType ?? ""); };

export function measure(c: Critter, scale: number) {
  if (c.pixels) { measurePixels(c, c.pixels, scale); return; }
  const { img, who, is, box } = c, wide = box?.w ?? img.naturalWidth, high = box?.h ?? img.naturalHeight;
  c.h = drawnHeight(who.heightM ?? is.heightM, { w: wide, h: high, full: box?.full }) * scale * c.size;
  c.w = (c.h * wide) / high;
  Object.assign(c.el.style, { width: `${c.w}px`, height: `${c.h}px` });
  const part = (n: number, of: number) => `${(n / of) * 100}%`;
  // Moving, it may reach outside of where it stood at first; that is drawn all the same.
  Object.assign(img.style, box ? { width: part(box.W, box.w), height: part(box.H, box.h), left: part(-box.x, box.w), top: part(-box.y, box.h), transformOrigin: `${part(box.x + box.w / 2, box.W)} ${part(box.y + box.h, box.H)}` } : { width: "", height: "", left: "", top: "", transformOrigin: "" });
}
/** The moving pictures are small, with edges like stairs. Drawn larger, this rounds those off and leaves the rest as it is. */
function smoother() {
  if (document.getElementById("rounded-off")) return;
  const box = document.createElement("div");
  box.ariaHidden = "true";
  box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  box.innerHTML = `<svg width="0" height="0"><filter id="rounded-off" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.1" result="soft"/><feComponentTransfer in="soft" result="shape"><feFuncA type="linear" slope="4" intercept="-1.6"/></feComponentTransfer><feMerge result="both"><feMergeNode in="shape"/><feMergeNode in="SourceGraphic"/></feMerge><feComposite in="both" in2="shape" operator="in"/></filter></svg>`;
  document.body.append(box);
}
/** Has its picture shown: the small moving one at once, the newest game's as soon as it is here. `ready` is called each time it has changed. */
export function dress(c: Critter, ready: () => void) {
  const { who, img } = c;
  if (who.dots) {
    // Of somebody quite new there may be none yet: then the picture from the menu does, which is as small.
    const without = () => { undress(c); dress(Object.assign(c, { who: { ...who, dots: undefined, model: undefined, moving: who.icon } }), ready); };
    pixelsOf(who.dots, who.id).then((p) => { if (c.who !== who) return; if (p) { dressPixels(c, p); ready(); } else without(); }, () => { if (c.who === who) without(); });
    return;
  }
  let fine = false, asked = false;
  // Once it is out and seen, the newest.
  const better = () => {
    const { model } = who;
    if (!model || asked || !plenty()) return;
    asked = true;
    let from = model;
    // What doesn't come is asked for again, somewhere else and then a little later.
    const fetch = async () => { for (const [url, after] of [[model, 0], [elsewhere(model), 0], [model, 4000], [elsewhere(model), 15000]] as const) { if (after) await new Promise((go) => setTimeout(go, after)); if (c.who !== who || !c.el.isConnected) return null; try { const box = await boxOf(url); from = url; return box; } catch { /* the next one */ } } return null; };
    inTurn(async () => (c.who === who && c.el.isConnected ? fetch() : null)).then((box) => {
      if (!box || c.who !== who) return;
      fine = true;
      img.onerror = null;
      img.dataset.sharp = "";
      show(from, box, false);
    }, () => {});
  };
  const show = (url: string, box: Box | null, still: boolean) => { img.onload = () => { if (c.who === who) { c.box = box; c.still = still; ready(); better(); } }; img.src = url; };
  // Without a small moving one: a large still one, or the one from the menu.
  const rest = [who.picture, who.icon];
  const next = () => { const url = rest.shift(); if (url && c.who === who && !fine) boxOf(url).then((box) => { if (c.who === who && !fine) { img.dataset.sharp = ""; show(url, box, true); } }, next); };
  smoother();
  delete img.dataset.sharp;
  img.onerror = () => { img.onerror = null; next(); };
  // How much of it there is decides its size. Where that can't be told, its picture is shown all the same.
  boxOf(who.moving).then((box) => { if (c.who === who && !fine) show(who.moving, box, false); }, () => { if (c.who === who && !fine) show(who.moving, null, false); });
}
export function feel(c: Critter, what: Feeling, seconds = 1.2) {
  c.bubble?.remove();
  c.bubble = document.createElement("i");
  c.bubble.dataset.is = what;
  c.bubbleLeft = seconds;
  c.el.append(c.bubble);
}
/** The bar over its head: green, yellow, red, as in the games. */
export function health(c: Critter, left: number | null) {
  if (left === null) { c.bar?.remove(); c.bar = null; return; }
  if (!c.bar) { c.bar = document.createElement("b"); c.el.append(c.bar); }
  c.bar.style.setProperty("--left", `${left * 100}%`);
  c.bar.dataset.is = left > 0.5 ? "well" : left > 0.2 ? "hurt" : "low";
}
/** What it was in the middle of is over. */
export const composed = (c: Critter) => {
  if (c.bar) health(c, null);
  Object.assign(c, { act: null, doing: undefined, why: undefined, lean: 0, tall: 1, sunk: 0, clear: 1, asleep: false, aim: c.who.flies ? some(20, 62) : 0, busy: some(0.2, 1.6) });
  if (c.bubble?.dataset.is === "sleep") c.bubbleLeft = 0;
};

/** `near` is how far it stands towards you. */
export function drawCritter(c: Critter, time: number, near = 0) {
  if (c.pixels) { drawPixels(c, c.pixels, time, near); return; }
  const t = time + c.phase, going = c.going > 0 && c.state === "own" && c.sunk === 0, step = c.gone / (c.h * 0.42);
  let up = c.high, lean = c.lean, wide = 2 - c.tall, tall = c.tall;
  if (c.high > 1 || (c.who.flies && c.state === "own" && !c.asleep)) { up += Math.sin(t * 2.2) * Math.min(7, c.high * 0.2); if (going) lean += 7; }
  else if (going) switch (c.is.gait) {
    case "hop": { const p = Math.abs(Math.sin(step * 1.1)); up += p * 17; tall *= 0.88 + p * 0.18; wide *= 1.1 - p * 0.14; break; }
    case "slither": tall *= 1 + Math.sin(step * 2.4) * 0.07; wide *= 1 - Math.sin(step * 2.4) * 0.09; break;
    case "flop": up += Math.abs(Math.sin(step * 1.4)) * 11; lean += Math.sin(step * 1.4) * 15; break;
    case "trot": up += Math.abs(Math.sin(step * 2.2)) * 5; lean += Math.sin(step * 2.2) * 2.5; break;
    case "float": up += 6 + Math.sin(t * 3) * 3; break;
    default: up += Math.abs(Math.sin(step * 1.7)) * 4; lean += Math.sin(step * 1.7) * 4;
  } else if (c.still && c.state === "own" && !c.asleep) { const breath = Math.sin(t * 2.6) * 0.02; tall *= 1 + breath; wide *= 1 - breath * 0.6; }
  if (c.state === "held") lean = Math.sin(t * 13) * 8 + Math.max(-28, Math.min(28, c.vx * 0.03));
  c.el.style.transform = `translate(${c.x - c.w / 2}px, ${c.y - c.h - up + c.sunk * c.h + near}px)${c.turn ? ` rotate(${c.turn}deg)` : ""}`;
  c.el.style.clipPath = c.sunk > 0 ? `inset(-60px -60px ${c.sunk * 100}% -60px)` : "";
  c.el.style.opacity = c.clear < 1 ? String(c.clear) : "";
  c.img.style.transform = `rotate(${lean * c.dir}deg) scale(${(c.dir === 1 ? -1 : 1) * wide}, ${tall})`;
}

/** Shapes thrown up around them, drawn over the window. */
export function sparksOn(air: HTMLCanvasElement) {
  const ink = air.getContext("2d")!;
  let bits: Bit[] = [], drawn = false;
  return {
    /** At a point of the window, all round or to one side. */
    add(x: number, y: number, count: number, shapes: Shape[], colors: string[], towards: 0 | 1 | -1, scale: number) {
      if (bits.length > 260) return;
      for (let i = 0; i < count; i++) {
        const angle = towards ? (towards === 1 ? 0 : Math.PI) + some(-0.5, 0.35) * towards : some(0, Math.PI * 2), speed = some(60, towards ? 260 : 170);
        bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, size: some(6, 13) * scale, near: 1, turn: some(0, 6), spin: some(-3, 3), age: 0, life: some(0.6, 1.2), phase: 0, color: oneOf(colors), shape: oneOf(shapes), angle: 0, reach: 0 });
      }
    },
    draw(dt: number, also?: (ink: CanvasRenderingContext2D, W: number, H: number) => boolean) {
      if (!bits.length && !drawn && !also) return;
      const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio);
      if (air.width !== Math.round(W * d) || air.height !== Math.round(H * d)) { air.width = Math.round(W * d); air.height = Math.round(H * d); }
      ink.setTransform(d, 0, 0, d, 0, 0);
      ink.clearRect(0, 0, W, H);
      const more = also?.(ink, W, H) ?? false;
      bits = bits.filter((b) => (b.age += dt) < b.life);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 1.6 * dt; b.turn += b.spin * dt; drawBit(ink, b, Math.min(1, (1 - b.age / b.life) * 2.2)); }
      drawn = bits.length > 0 || more;
    },
    clear() { bits = []; },
    get busy() { return drawn; },
  };
}
