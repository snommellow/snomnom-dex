// What moves on the result of an opening (PackResult.tsx). Each card is there once, from its first move to its last: spread out in a
// ribbon, up beside the best one, and in the end into its binder or into the box. All positions are middles, measured from the table.
import type { OwnedCard } from "@/lib/binder";
import { hushLater, OPENS_AT, playBook } from "@/lib/bookSounds";
import { TOUCH, type Boxed, type Flick } from "@/lib/cardSounds";
import { startSum } from "./sumCount";
import { sides } from "./pop";
import type { Home } from "@/lib/sortAway";
import type { ShownCard } from "@/lib/tcgSets";

/** Speeds, in thousandths of a second. */
const SPEED = { spread: 560, each: 6, rise: 430, after: 150, home: 520, gather: 460, drop: 420, open: 1050, pocket: 560, turn: 360 };
/** The best one's arrival, by how rare it is: how long it waits face down, how long it is shown, and how large (1 is its size on the page). */
const ARRIVAL = [{ wait: 90, show: 300, size: 1.12 }, { wait: 220, show: 480, size: 1.24 }, { wait: 300, show: 600, size: 1.3 }, { wait: 520, show: 1050, size: 1.4 }];
/** What is sped up is over in so long. */
const FAST = 820;
/** What a binder takes at most, and the pockets on two pages of it. */
const MOST = 5500, WIDE = 1.46, PAGE = 9, SPREAD = PAGE * 2;
/** The pull box: how wide and how tall it is drawn, and how much of that its front covers. */
const BOX = { wide: 200, tall: 196, front: .515 };

export type Phase = "deal" | "shown" | "away" | "done";
interface Spot { x: number; y: number; w: number; r?: number; z?: number }
export interface ShowCard {
  key: string; card: ShownCard; tier: 0 | 1 | 2 | 3;
  /** Among the best five, the very best is 0; all others have -1. */ place: number;
  /** The first of its kind in this opening: the others are doubles. */ first: boolean;
  /** It never came before. */ fresh: boolean;
  /** Too many to lie side by side: this double waits under the first of its kind. */ under?: boolean;
}
export interface Shown {
  root: HTMLElement; table: HTMLElement; stage: HTMLElement; band: HTMLElement; touch: HTMLElement; ball: HTMLElement;
  /** The sum, what it stands on, the words beside it, and where coins fly. */ sum: Record<"el" | "plate" | "beside" | "coins", HTMLElement>;
  /** One for each card, in the same order. */ els: HTMLElement[];
  /** The two halves of the box, the fronts of the two binders, and what is counted below them. */
  box: [HTMLElement, HTMLElement]; covers: Record<"set" | "mine", HTMLElement>; labels: Record<"box" | "mine", HTMLElement>;
}
export interface Told {
  cards: ShowCard[];
  /** Whether it is in one's own binder now. */ kept: (key: string) => boolean;
  /** Every card of the set in its pocket, and one's own in theirs. */ pool: ShownCard[]; own: () => (OwnedCard | null)[];
  /** What was in the binder of the set before. */ had: ReadonlySet<string>;
  keyOf: (url: string) => string; small: (url: string) => string;
  /** What all of it is, how much of that in dollars, and how a part of it is written. */ whole: number; dollars: number; write: (n: number) => string;
  /** How much of the sum one card is. */ part: (c: ShowCard) => number;
  /** Which card of the ribbon is under the hand, and where its name goes. */ over: (c: ShowCard | null, x: number, y: number) => void;
  phase: (p: Phase) => void; visit: (home: Home) => void;
  /** A card in a binder that lies open is wanted large. */ look: (key: string, of: HTMLElement) => void;
}
export interface Show {
  /** They lie as they should, now that one more or one fewer is kept. */ lay: () => void;
  putAway: () => void;
  /** One of the best five is taken in the hand, or let go of. */ hold: (key: string, on: boolean) => void;
  /** All that is going on runs on to its end in about a second. False when nothing is. */ skip: () => boolean;
  hover: (x: number, y: number) => void; leave: () => void; /** The one under the hand. */ at: () => ShowCard | undefined;
  /** The large binder is leafed through. */ leaf: (way: 1 | -1) => void;
  resize: () => void; end: () => void;
}
interface Going extends ShowCard { el: HTMLElement; role: "rest" | "good" | "under"; base: number; at?: Spot; going?: Animation | null; pocket?: number; /** It has arrived where it goes. */ home?: Promise<unknown> }

const css = ({ x, y, w, r = 0 }: Spot, b: number) => `translate(${x - b / 2}px, ${y - b / .716 / 2}px) rotate(${r}deg) scale(${w / b})`;
const make = (cls: string, html = "") => { const el = document.createElement("div"); el.className = cls; el.innerHTML = html; return el; };

export function startShow(it: Shown, told: Told, styles: Record<string, string>): Show {
  const { table, stage, band, touch, ball, root } = it, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let over = false, hurry = false, phase: Phase = "deal", under = -1;
  const waiting = new Map<() => void, () => void>(), extra: HTMLElement[] = [];
  const cards: Going[] = told.cards.map((c, i) => ({ ...c, el: it.els[i], role: c.under ? "under" : "rest", base: 1 }));
  const top = cards.filter((c) => c.place >= 0).sort((a, b) => a.place - b.place);
  /** How many times as fast as usual it goes, and when it would be over at the usual speed. */
  let rate = 1, due = 0, pump = 0;
  const expect = (ms: number) => { due = performance.now() + ms; };
  /** Waits, or not at all once it has to be over at once. */
  const sleep = (ms: number) => new Promise<void>((done) => {
    if (hurry || calm || over) return done();
    const until = performance.now() + ms, f = () => { clearTimeout(t); waiting.delete(f); done(); };
    let t = setTimeout(f, ms / rate);
    waiting.set(f, () => { clearTimeout(t); t = setTimeout(f, Math.max(0, until - performance.now()) / rate); });
  });
  const stop = () => { hurry = true; [...waiting.keys()].forEach((f) => f()); };
  /** Nothing is left out: it only goes as much faster as it takes for the rest to be over in a second, however much that is. */
  const speedUp = () => {
    if (rate > 1 || hurry || calm) return;
    const began = performance.now();
    rate = Math.max(2.5, Math.min(26, (due - began) / FAST)); hushLater();
    waiting.forEach((again) => again());
    const each = (now: number) => {
      if (over || rate === 1) return;
      // More to do than was thought: a little faster still.
      if (now - began > FAST) rate = Math.min(60, rate * 1.04);
      for (const a of root.getAnimations({ subtree: true })) if (a.playState !== "finished" && a.effect?.getComputedTiming().iterations !== Infinity && a.playbackRate !== rate) a.updatePlaybackRate(rate);
      pump = requestAnimationFrame(each);
    };
    each(began);
  };
  /** From here on one can do something again, and it all goes as usual. */
  const settle = () => { hurry = false; rate = 1; cancelAnimationFrame(pump); };
  const say = (p: Phase) => { phase = p; told.phase(p); };
  /** Never the same sound twice at once. */
  let heard = -1000;
  const hear = (name: Parameters<typeof playBook>[0], gap = 60) => { if (rate > 1) gap = Math.max(gap, 110); const t = performance.now(); if (over || t - heard < gap) return; heard = t; playBook(name); };
  const finished = (a: Animation) => a.finished.then(() => {}, () => {});

  /** To where its middle is x, y and it is w wide. `lift`: how far it goes up on its way. */
  function move(c: Going, to: Spot, ms = 400, { delay = 0, lift = 0, ease = "cubic-bezier(.3, 0, .15, 1)" } = {}): Promise<void> {
    const { el, base } = c;
    let from = c.at ?? to;
    // Only one that is still on its way has to be asked where it is: asking all hundred of them holds up the picture.
    if (c.going) { const m = new DOMMatrix(getComputedStyle(el).transform); from = { x: m.e + base / 2, y: m.f + base / .716 / 2, w: Math.hypot(m.a, m.b) * base, r: (Math.atan2(m.b, m.a) * 180) / Math.PI }; c.going.cancel(); c.going = null; }
    c.at = to;
    el.style.transform = css(to, base);
    if (to.z !== undefined) el.style.zIndex = String(to.z);
    if (calm || over || !ms) return Promise.resolve();
    if (hurry) { ms = Math.min(ms, 260); delay = 0; }
    const half = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - lift, w: ((from.w + to.w) / 2) * (lift ? 1.05 : 1), r: ((from.r ?? 0) + (to.r ?? 0)) / 2 + (lift ? 3 : 0) };
    const frames = lift ? [{ transform: css(from, base), easing: "cubic-bezier(.4, 0, .7, .75)" }, { transform: css(half, base), offset: .45, easing: "cubic-bezier(.25, .3, .2, 1)" }, { transform: css(to, base) }] : [{ transform: css(from, base) }, { transform: css(to, base) }];
    const going = (c.going = el.animate(frames, { duration: ms, delay, easing: lift ? "linear" : ease, fill: "backwards" }));
    if (rate > 1) going.playbackRate = rate;
    return finished(going).then(() => { if (c.going === going) c.going = null; });
  }

  /* Where everything lies. */
  const boxOf = (el: Element) => { const a = el.getBoundingClientRect(), o = table.getBoundingClientRect(); return { x: a.left - o.left, y: a.top - o.top, w: a.width, h: a.height }; };
  const spots = (): Spot[] => [...stage.querySelectorAll("i")].map((el) => { const b = boxOf(el); return { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w }; });
  /** The ribbon: as wide as there is room for, each card a little over the one before. */
  function ribbon(n: number) {
    const b = boxOf(band), tall = Math.max(40, b.h - parseFloat(getComputedStyle(band).paddingTop) - 24), w = tall * .716, s = boxOf(stage), room = 1 + Math.floor((b.y + b.h - 24 - tall - s.y - s.h - 8) / (tall * .74)), rows = b.w < 500 ? Math.max(1, Math.min(3, room, Math.ceil(n / 32))) : 1, per = Math.max(1, Math.ceil(n / rows)), up = tall * .74, step = per > 1 ? Math.min(w + 10, (b.w - w) / (per - 1)) : 0, left = b.x + (b.w - w - step * (per - 1)) / 2, y = b.y + b.h - 24 - tall / 2;
    return { b, w, step, left, y, tall, rows, per, up, at: (i: number): Spot => ({ x: left + w / 2 + step * (i % per), y: y - (rows - 1 - Math.floor(i / per)) * up, w, r: 0, z: 100 + i }) };
  }
  const lying = () => cards.filter((c) => c.role === "rest");
  /** They close up, open where the hand is, and those one keeps stand out a little. */
  function lay(ms = 170) {
    const row = lying(), r = ribbon(row.length), open = under >= 0 ? Math.max(0, r.w - r.step + 6) : 0;
    row.forEach((c, i) => {
      const to = r.at(i);
      if (under >= 0 && Math.floor(i / r.per) === Math.floor(under / r.per)) to.x += i > under ? open / 2 : -open / 2;
      if (i === under) to.y -= 20; else if (c.first && told.kept(c.key)) to.y -= 12;
      if (!c.at || !ms || Math.abs(c.at.x - to.x) + Math.abs(c.at.y - to.y) + Math.abs(c.at.w - to.w) > .3 || c.at.z !== to.z) void move(c, to, ms, { ease: "cubic-bezier(.2, .8, .3, 1)" });
    });
    const c = row[under];
    for (const x of cards) if (x.el.dataset.over !== undefined && x !== c) delete x.el.dataset.over;
    if (c) c.el.dataset.over = "";
    told.over(c ?? null, c?.at?.x ?? 0, c ? r.at(under).y - r.tall / 2 - 54 : 0);
    Object.assign(touch.style, { left: `${r.left - 6}px`, top: `${r.y - r.tall / 2 - 8 - (r.rows - 1) * r.up}px`, width: row.length ? `${r.w + r.step * (Math.min(r.per, row.length) - 1) + 12}px` : "0", height: `${r.tall + 16 + (r.rows - 1) * r.up}px` });
  }
  /** One of the best five in the hand: it comes up, and the others move a little out of its way, the nearest the most. */
  let held: Going | undefined;
  function letGo() {
    const c = held; if (!c) return;
    held = undefined; delete c.el.dataset.held;
    // Still above the others until it has settled.
    setTimeout(() => { if (!over && held !== c && phase === "shown") c.el.style.zIndex = String(210 - c.place); }, 260);
    for (const o of top) { delete o.el.dataset.near; o.el.style.translate = ""; }
  }
  function take(key: string, on: boolean) {
    const c = top.find((x) => x.key === key);
    if (!on) { if (held === c) letGo(); return; }
    if (!c?.at || phase !== "shown" || held === c) return;
    letGo(); held = c; hear(`flick${3 + (c.place % 3)}` as Flick, 28); c.el.dataset.held = ""; c.el.style.zIndex = "240";
    if (!calm) for (const o of top) if (o !== c && o.at) { const dx = o.at.x - c.at.x, dy = o.at.y - c.at.y, far = Math.hypot(dx, dy) || 1, by = 9 * Math.min(1, (c.base * 1.2) / far); o.el.dataset.near = ""; o.el.style.translate = `${(dx / far) * by}px ${(dy / far) * by}px`; }
  }
  const size = (c: Going, w: number) => { c.base = w; c.el.style.width = `${w}px`; c.el.style.height = `${w / .716}px`; };

  /* The ball: it drops in with the cards, shakes while the good ones come, and holds when the best one is there. */
  const drop = () => {
    ball.style.opacity = "1";
    if (calm) return;
    // It is heard as it touches down, however long the speakers take.
    playBook("ballFall"); playBook("ballLand", 500 - TOUCH.ballLand * 1000);
    void finished(ball.animate([{ transform: "translateY(-80dvh) rotate(-300deg)" }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.5, 0, .9, .6)" })).then(() => { if (over) return; ball.animate([{ transform: "scale(1.1, .88)" }, { transform: "scale(.97, 1.04)", offset: .6 }, { transform: "none" }], { duration: 240, easing: "ease-out" }); });
  };
  const shake = (way = 1) => { if (calm || hurry || over) return; playBook("ballRock"); ball.animate([{ transform: "none" }, { transform: `rotate(${-19 * way}deg) translateX(${-4 * way}%)`, offset: .25 }, { transform: `rotate(${13 * way}deg) translateX(${3 * way}%)`, offset: .7 }, { transform: "none" }], { duration: 420, easing: "ease-in-out" }); };
  const hold = () => { playBook("ballShut", calm ? 0 : 180); if (!calm) ball.animate([{ filter: "brightness(.45)", transform: "scale(.95)" }, { filter: "brightness(1.35)", transform: "scale(1.08)", offset: .45 }, { filter: "none", transform: "none" }], { duration: 460, easing: "cubic-bezier(.2, .9, .3, 1)" }); };

  /** The best one's own moment: all goes quiet, it comes up face down, waits, turns over, and its picture sweeps across behind it. */
  const show = (el: Element, frames: Keyframe[], ms: number, more: KeyframeAnimationOptions = {}) => el.animate(frames, { duration: hurry ? Math.min(ms, 180) : ms, fill: "forwards", easing: "ease-in-out", ...more });
  async function arrive(c: Going, close: () => void) {
    const { wait, show: stay, size } = ARRIVAL[c.tier], flip = c.el.querySelector("[data-flip]")!, W = table.clientWidth, H = table.clientHeight, mid = { x: W / 2, y: H / 2, w: Math.min(c.base * size, H * .86 * .716, W * .8), r: 0, z: 320 };
    // Its outline parts the light that goes over it later. Without one all of it is foil.
    let parted = false;
    if (!calm) void sides(c.card.url || c.card.thumb).then((two) => { if (!two || over) return; for (const [side, mask] of Object.entries(two)) { const el = c.el.querySelector<HTMLElement>(`[data-foil="${side}"]`); if (el) el.style.mask = `url("${mask}") 0 0 / 100% 100% no-repeat`; } parted = true; });
    const veil = make(styles.veil), flood = make(styles.flood), art = document.createElement("img");
    art.alt = ""; art.referrerPolicy = "no-referrer"; art.src = c.card.thumb || c.card.url;
    flood.append(art); table.append(veil, flood); extra.push(veil, flood);
    show(veil, [{ opacity: 0 }, { opacity: .78 }], 420);
    show(flip, [{ transform: "rotateY(0)" }, { transform: "rotateY(-180deg)" }], 540, { easing: "cubic-bezier(.45, 0, .25, 1)" });
    void move(c, mid, 640, { lift: 40 }); close();
    await sleep(640); if (over) return;
    // It waits there, and leans in a little.
    show(flip, [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(-194deg) rotateX(3deg) scale(.97)" }], wait, { easing: "cubic-bezier(.3, 0, .4, 1)" });
    await sleep(wait); if (over) return;
    { const turns = (hurry ? 72 : 240) / rate; playBook("cardTurn", turns - Math.min(turns, TOUCH.cardTurn * 1000)); }
    show(flip, [{ transform: "rotateY(-194deg) rotateX(3deg) scale(.97)", easing: "cubic-bezier(.5, 0, .75, .5)" }, { transform: "rotateY(-270deg) scale(1.05)", offset: .4, easing: "cubic-bezier(.2, .6, .25, 1)" }, { transform: "rotateY(-366deg) scale(1.03)", offset: .8 }, { transform: "rotateY(-360deg) scale(1)" }], 600, { easing: "linear" });
    await sleep(240); if (over) return;
    const full = c.tier > 0 ? 1 : .6;
    flood.style.opacity = String(full);
    show(flood, [{ clipPath: "polygon(62% 0, 62% 0, 38% 100%, 38% 100%)" }, { clipPath: "polygon(-30% 0, 130% 0, 130% 100%, -30% 100%)" }], 620, { easing: "cubic-bezier(.2, .7, .2, 1)" });
    playBook(c.tier > 2 ? "reveal3" : c.tier > 1 ? "reveal2" : "reveal1");
    await sleep(260); if (over) return;
    // Round whoever is on it the light goes as over foil, and on them in their own way.
    const pass = (side: string) => { const foil = c.el.querySelector(`[data-foil="${side}"] > i`); if (foil) show(foil, [{ opacity: 1, transform: "translateX(-55%)" }, { opacity: 1, transform: "translateX(55%)" }], 760, { fill: "none" }); };
    pass("round"); if (parted) pass("who");
    await sleep(stay); if (over) return;
    // Home: the page comes back while it is on its way.
    show(flood, [{ opacity: full }, { opacity: 0 }], 460);
    void finished(show(veil, [{ opacity: .78 }, { opacity: 0 }], 540)).then(() => { veil.remove(); flood.remove(); });
  }
  /** The four beside it feel it land. */
  const nudge = () => { if (!calm && !hurry) for (const c of top.slice(1)) c.el.animate([{ translate: "0 0" }, { translate: `${c.place % 2 ? 7 : 11}px ${c.place > 2 ? 5 : -5}px`, offset: .28, easing: "cubic-bezier(.3, 0, .3, 1)" }, { translate: "0 0" }], { duration: 460, easing: "ease-out" }); };

  const sum = startSum({ ...it.sum, root, whole: told.whole, dollars: told.dollars, write: told.write, wheel: styles.wheel, calm, hurried: () => hurry, speed: () => rate });
  /** How long a move takes that is asked for now, and a card that touches down at its end, heard just then. */
  const lasts = (ms: number) => (calm ? 0 : hurry ? Math.min(ms, 260) : ms / rate);
  const touches = (ms: number) => playBook("cardLand", Math.max(0, lasts(ms) - TOUCH.cardLand * 1000));


  async function deal() {
    const at = spots(), row = lying(), r = ribbon(row.length), mid = table.clientWidth / 2, n = row.length;
    for (const c of cards) { size(c, c.place >= 0 ? at[c.place].w : r.w); if (c.role === "under") c.el.style.visibility = "hidden"; }
    row.forEach((c, i) => { c.at = { x: mid + (i % 5) - 2, y: table.clientHeight + r.tall, w: r.w, r: 0, z: 100 + i }; c.el.style.transform = css(c.at, c.base); c.el.style.zIndex = String(100 + i); });
    // Nothing sets off before the cards can be seen.
    await Promise.race([Promise.all(row.flatMap((c) => [...c.el.querySelectorAll("img")].map((img) => img.decode().catch(() => {})))), new Promise((f) => setTimeout(f, 2500))]);
    if (over) return;
    root.dataset.ready = "";
    const best = ARRIVAL[top[0].tier];
    expect(430 + SPEED.spread + Math.min(700, n * SPEED.each) + 4 * SPEED.after + SPEED.rise + 1140 + best.wait + best.show + SPEED.home + 400);
    // The whole pile comes up, and is spread out in one sweep.
    playBook("pile");
    row.forEach((c, i) => void move(c, { ...c.at!, y: r.y - Math.min(i * .12, 16) }, 380, { ease: "cubic-bezier(.2, .8, .3, 1)" }));
    await sleep(430); if (over) return;
    playBook("riffle"); drop();
    const long = Math.min(700, n * SPEED.each), goods = top.reduce((n, c) => n + told.part(c), 0);
    let part = Math.max(0, 1 - goods);
    sum.to(part, SPEED.spread + long);
    row.forEach((c, i) => void move(c, r.at(i), SPEED.spread, { delay: (i / n) * long, ease: "cubic-bezier(.25, .7, .2, 1)" }));
    await sleep(SPEED.spread + long); if (over) return;
    // Four good ones come up out of it, close after each other, and then the best one.
    const landed = (c: Going) => {
      if (over) return;
      Object.assign(c.el.dataset, { up: "" }); c.el.tabIndex = 0; c.el.style.zIndex = String(210 - c.place); part += told.part(c);
      if (!c.place) nudge(); else { if (c.tier) playBook(c.tier > 1 ? "star2" : "star1"); sum.to(part, 220); }
    };
    const four = top.slice(1).reverse(), first = top[0], coming: Promise<void>[] = [];
    shake();
    four.forEach((c) => { c.role = "good"; }); lay(380);
    for (const c of four) { hear("cardUp"); touches(SPEED.rise); coming.push(move(c, { ...at[c.place], r: 0, z: 300 }, SPEED.rise, { lift: 30 }).then(() => landed(c))); await sleep(SPEED.after); if (over) return; }
    shake(-1);
    await Promise.all(coming); if (over) return;
    shake();
    first.role = "good"; hear("cardUp");
    if (calm || hurry) lay(300); else { await arrive(first, () => lay(420)); if (over) return; }
    touches(SPEED.home);
    await move(first, { ...at[0], r: 0, z: 320 }, SPEED.home, { ease: "cubic-bezier(.45, 0, .2, 1)" }); if (over) return;
    landed(first); hold(); root.dataset.told = "";
    // The ball has clicked: now the money, and the more it is the longer it climbs.
    await sleep(280); if (over) return;
    sum.finish();
    await sleep(120); if (over) return;
    settle(); say("shown"); lay(200);
  }

  let pocketed = 0;
  /** A hundred cards fall faster than one can hear apart: a tap for every one that comes long enough after the last, each just as its card touches down, a little higher as the box fills, and a firm one for the very last. */
  function taps(first: Animation, many: number, gap: number) {
    const { delay = 0, duration = 0 } = first.effect!.getTiming(), until = (i: number) => (Number(first.startTime) + i * gap + delay + Number(duration) - Number(document.timeline.currentTime)) / rate - TOUCH.boxed * 1000, end = many - 1;
    for (let i = 0, last = -1e3; i < end; i++) { const at = until(i); if (at - last < 58 || until(end) - at < 50) continue; last = at; playBook(`boxed${1 + Math.floor((4 * i) / many)}` as Boxed, Math.max(0, at)); }
    playBook("boxedLast", Math.max(0, until(end)));
  }

  /* Putting them away, on the same page. */
  /** Where the box and one's own binder stand. */
  function places() {
    const r = ribbon(10), { b } = r, s = boxOf(stage), foot = b.y + b.h - 24, narrow = b.w < 500, bw = r.w * 1.5, bt = (bw * BOX.tall) / BOX.wide, bx = b.x + bw / 2 + 6, oh = Math.max(60, Math.min(r.tall * 1.35, foot - s.y - s.h - 12, narrow ? (b.w * .5) / 1.46 : 999)), ow = oh * 1.46;
    return { r, b, s, foot, narrow, bw, bt, bx, oh, ow };
  }
  const put = (el: HTMLElement, x: number, y: number, w: number, h: number) => Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  const rise = (el: HTMLElement, from: number) => { el.dataset.on = ""; if (!calm) el.animate([{ translate: `0 ${from}px` }, { translate: "0 0" }], { duration: hurry ? 200 : 420, easing: "cubic-bezier(.2, .8, .3, 1)" }); };
  /** A picture that tries its other addresses. */
  const picture = (...srcs: string[]) => { const img = document.createElement("img"), list = srcs.filter(Boolean); img.alt = ""; img.decoding = "sync"; img.referrerPolicy = "no-referrer"; img.onerror = () => { const next = list.shift(); if (next) img.src = next; else img.onerror = null; }; img.src = list.shift() ?? ""; return img; };

  /** An open binder. `fill` says what is in a pocket, and whether one has it. */
  function binder(side: "set" | "mine", start: number, many: number, fill: (i: number) => { key: string; name: string; img: HTMLImageElement; there: boolean } | null) {
    const last = Math.max(0, Math.ceil(many / SPREAD) - 1), rings = make(styles.rings, "<i></i><i></i><i></i>"), board = () => make(styles.board), hold = (of: HTMLElement) => of.querySelector(`:scope > .${styles.leaf}`)!;
    const el = make(`${styles.binder} ${side === "mine" ? styles.own : ""}`), right = make(styles.half), left = make(styles.half), cover = make(styles.cover);
    const page = (from: number) => { const leaf = make(styles.leaf); for (let i = from; i < from + PAGE; i++) { const p = document.createElement("span"), has = fill(i); p.className = styles.pocket; p.dataset.i = String(i); if (has) { p.append(has.img); p.dataset.key = has.key; p.title = has.name; } if (side === "mine" || has?.there) p.dataset.there = ""; leaf.append(p); } const no = document.createElement("p"); no.textContent = from < many ? String(from / PAGE + 1) : ""; leaf.dataset.side = (from / PAGE) % 2 ? "r" : "l"; leaf.append(no); return leaf; };
    /** How thick the pages lie on either side. */
    const thick = () => { el.style.setProperty("--l", String(last ? now / last : .5)); el.style.setProperty("--r", String(last ? 1 - now / last : .5)); };
    let now = start; const soon: Record<number, HTMLElement[]> = {}, made = new Map<number, HTMLElement>();
    /** A page that was made ahead, or a new one. */
    const leafAt = (from: number) => { const has = made.get(from); made.delete(from); return has ?? page(from); };
    el.dataset.side = side; right.dataset.half = "r"; left.dataset.half = "l";
    cover.append(...[...it.covers[side].children].map((c) => c.cloneNode(true)));
    right.append(board(), page(now * SPREAD + PAGE)); left.append(board(), page(now * SPREAD), cover); el.append(right, left, rings); thick();
    for (const name of ["--grain", "--grain-page"]) el.style.setProperty(name, it.covers[side].style.getPropertyValue(name) || null);
    el.style.setProperty("--cover", it.covers[side].dataset.color!);
    table.append(el); extra.push(el);
    return {
      el, last, now: () => now,
      pocket: (i: number) => el.querySelector<HTMLElement>(`:scope > [data-half] [data-i="${i}"]`),
      /** It comes up shut, moves over and opens. */
      open: async (below: number) => {
        el.dataset.on = "";
        if (calm) { el.dataset.flat = ""; return; }
        const ms = hurry ? 440 : SPEED.open;
        el.animate([{ translate: `-25% ${below}px` }, { translate: "-25% 0", offset: .5, easing: "cubic-bezier(.4, 0, .2, 1)" }, { translate: "0 0" }], { duration: ms, easing: "cubic-bezier(.2, .8, .3, 1)" });
        await finished(left.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(180deg)", offset: .5, easing: "cubic-bezier(.4, 0, .2, 1)" }, { transform: "rotateY(0)" }], { duration: ms }));
        el.dataset.flat = "";
      },
      /** The pages next to these: their pictures are there by the time one turns to them. */
      ready: () => { for (const to of [now - 1, now + 1]) if (to >= 0 && to <= last) soon[to] ??= [page(to * SPREAD), page(to * SPREAD + PAGE)]; },
      /** The next one they go to: made now, and its pictures unpacked, so that nothing has to wait for it while it turns. */
      ahead: (to: number) => { if (to === now || calm) return; for (const from of [to * SPREAD, to * SPREAD + PAGE]) if (!made.has(from)) { const leaf = page(from); made.set(from, leaf); leaf.querySelectorAll("img").forEach((img) => { img.decode().catch(() => {}); }); } },
      /** Through many pages at once, to `to`, in `ms` as one sees them: empty leaves fly over, one after the other, and the last one brings the real pages. */
      riffle: async (to: number, leaves: number, ms: number) => {
        const on = to > now, from = on ? right : left, other = on ? left : right, long = Math.min(ms, 240), blank = () => { const leaf = make(styles.leaf); for (let i = 0; i < PAGE; i++) { const p = document.createElement("span"); p.className = styles.pocket; leaf.append(p); } return leaf; };
        now = to; made.clear(); hear("leaf", 90); thick();
        hold(from).replaceWith(page(to * SPREAD + (on ? PAGE : 0)));
        await Promise.all(Array.from({ length: leaves }, (_, i) => {
          const leaf = make(styles.turning), front = blank(), back = blank();
          leaf.dataset.way = on ? "on" : "back"; front.dataset.side = on ? "r" : "l"; back.dataset.side = on ? "l" : "r"; leaf.append(front, back); leaf.style.zIndex = String(5 + leaves - i); el.append(leaf);
          // Those to come lie on top of each other; those that are over, the last one on top.
          const delay = leaves > 1 ? ((ms - long) * i) / (leaves - 1) : 0, a = leaf.animate([{ transform: "rotateY(0)", zIndex: 5 + leaves - i }, { transform: `rotateY(${on ? -180 : 180}deg)`, zIndex: 6 + i }], { duration: long * rate, delay: delay * rate, easing: "cubic-bezier(.4, 0, .3, 1)", fill: "both" });
          a.playbackRate = rate;
          return finished(a).then(() => { if (i === leaves - 1) hold(other).replaceWith(page(to * SPREAD + (on ? 0 : PAGE))); });
        }));
        el.querySelectorAll(`:scope > .${styles.turning}`).forEach((x) => x.remove());
      },
      /** The leaf goes over with what is on it: forwards, or back. */
      turn: async (to: number, ms: number) => {
        const on = to > now, from = on ? right : left, other = on ? left : right, was = hold(from), lying = hold(other), next = leafAt(to * SPREAD + (on ? 0 : PAGE)), leaf = make(styles.turning);
        now = to; thick();
        leaf.dataset.way = on ? "on" : "back";
        was.replaceWith(leafAt(to * SPREAD + (on ? PAGE : 0))); leaf.append(was, next); el.append(leaf); hear("leaf", 90);
        if (!calm) await finished(leaf.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${on ? -180 : 180}deg)` }], { duration: hurry ? 160 : ms, easing: "cubic-bezier(.4, 0, .3, 1)", fill: "forwards" }));
        lying.replaceWith(next); leaf.remove();
      },
    };
  }
  type Book = ReturnType<typeof binder>;
  /** Nothing lies over its pocket, as it went into one's own binder: its colour is drawn up over the gray, behind a line of light. */
  async function appear(p: HTMLElement) {
    const img = p.querySelector("img"); if (!img || "there" in p.dataset) return;
    const tint = img.cloneNode() as HTMLElement, edge = document.createElement("i"), ms = hurry ? 200 : SPEED.pocket, how = { duration: ms, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "both" as const };
    tint.className = styles.tint; edge.className = styles.edge; p.append(tint);
    if (calm) await finished(tint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }));
    else {
      p.append(edge); p.style.zIndex = "2";
      void finished(p.animate([{ transform: "none" }, { transform: "scale(1.09)", offset: .55 }, { transform: "none" }], { duration: ms + 120, easing: "ease-in-out" })).then(() => { p.style.zIndex = ""; });
      edge.animate([{ transform: "none" }, { transform: `translateY(${-p.clientHeight}px)` }], how);
      await finished(tint.animate([{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }], how));
    }
    p.dataset.there = ""; tint.remove(); edge.remove();
  }
  const count = (home: "box" | "mine") => { const b = it.labels[home].querySelector("b")!; b.textContent = String(Number(b.textContent) + 1); };

  let loose: Going[] = [], books: Partial<Record<"set" | "mine", Book>> = {};
  /** In the box: the first at the back, each a little lower, larger and nearer than the one behind. */
  const standing = (i: number): Spot => { const { bx, foot, r } = places(), near = loose.length > 1 ? i / (loose.length - 1) : 1; return { x: bx + (((i * 53) % 11) - 5) * r.w * .006, y: foot - r.tall * (.75 - .17 * near), w: r.w * (.93 + .1 * near), r: (((i * 37) % 7) - 3) * .5, z: 31 + Math.floor(near * 20) }; };
  /** The box, the binders and their labels, where there is room for them now. */
  function furnish() {
    const { b, s, foot, bw, bt, bx, oh, ow } = places();
    for (const el of it.box) put(el, bx - bw / 2, foot - bt, bw, bt);
    // One lies large where the best ones were, the other small beside the box.
    const h = Math.min(s.h, s.w / WIDE), w = h * WIDE;
    for (const [side, book] of Object.entries(books)) { const large = side === front; if (large) put(book.el, s.x + (s.w - w) / 2, s.y + (s.h - h) / 2, w, h); else put(book.el, b.x + b.w - ow, foot - oh, ow, oh); book.el.style.setProperty("--u", `${(large ? h : oh) / 700}px`); }
    Object.assign(it.labels.box.style, { left: `${bx - bw / 2}px`, top: `${foot + 1}px` }); Object.assign(it.labels.mine.style, { left: `${b.x + b.w}px`, top: `${foot + 1}px` });
  }
  let front: "set" | "mine" = "set", turning = false;
  /** They can be leafed through right here, and the small one comes to the front. */
  const leafOn = (way: 1 | -1) => {
    const book = books[front], to = (book?.now() ?? 0) + way;
    if (!book || phase !== "done" || turning || to < 0 || to > book.last) return;
    turning = true;
    void book.turn(to, 300).then(() => { turning = false; if (!over) keys(); });
  };
  /** What one can do with each of them now. */
  function keys() {
    for (const [side, { el, now, last }] of Object.entries(books)) {
      const large = side === front; if (large) books[front]!.ready(); el.dataset.live = large ? "large" : "small";
      el.querySelectorAll<HTMLButtonElement>(`:scope > .${styles.turn}`).forEach((b) => { const way = Number(b.dataset.way); b.disabled = !large || now() + way < 0 || now() + way > last; });
      const door = el.querySelector<HTMLButtonElement>(`:scope > .${styles.door}`); if (door) door.hidden = large;
    }
  }
  function swap() {
    const was = Object.values(books).map(({ el }) => [el, el.getBoundingClientRect()] as const);
    front = front === "set" ? "mine" : "set"; furnish(); keys(); hear("open");
    const el = books[front]!.el, label = it.labels.mine;
    // Small pictures were enough while it was small.
    el.querySelectorAll<HTMLElement>("[data-key]").forEach((p) => { const url = large.get(p.dataset.key!), img = p.querySelector("img"); if (url && img) { const fine = new Image(); fine.referrerPolicy = "no-referrer"; fine.onload = () => { if (img.isConnected) img.src = url; }; fine.src = url; } });
    label.style.visibility = front === "mine" ? "hidden" : "";
    for (const [b, a] of was) { b.style.zIndex = b === el ? "26" : "25"; const to = b.getBoundingClientRect(); if (!calm) void finished(b.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - to.left}px, ${a.top - to.top}px) scale(${a.width / to.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 340, easing: "cubic-bezier(.3, 0, .1, 1)" })).then(() => { b.style.zIndex = ""; }); else b.style.zIndex = ""; }
  }
  const large = new Map<string, string>();
  function openUp() {
    for (const [side, { el }] of Object.entries(books) as ["set" | "mine", Book][]) {
      for (const way of [-1, 1] as const) { const b = document.createElement("button"); b.type = "button"; b.className = styles.turn; b.dataset.way = String(way); b.setAttribute("aria-label", way < 0 ? "Previous page" : "Next page"); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way < 0 ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"}"/></svg>`; b.onclick = () => leafOn(way); el.append(b); }
      const door = document.createElement("button"), name = side === "set" ? "Look at the binder of the set" : "Look at my binder"; door.type = "button"; door.className = styles.door; door.title = name; door.setAttribute("aria-label", name); door.onclick = swap; el.append(door);
      let from: { x: number; y: number } | null = null, slid = false;
      el.onpointerdown = (e) => { from = { x: e.clientX, y: e.clientY }; slid = false; };
      el.onpointermove = (e) => { if (!from || side !== front) return; const x = e.clientX - from.x; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(e.clientY - from.y) * 1.3) { from = null; slid = true; leafOn(x < 0 ? 1 : -1); } };
      el.onpointerup = el.onpointercancel = () => { from = null; };
      el.onclick = (e) => { const p = (e.target as Element).closest<HTMLElement>(`.${styles.pocket}[data-key]`); if (p && side === front && !slid && !turning) told.look(p.dataset.key!, p); };
      el.ondragstart = () => false;
    }
    keys();
  }
  async function putAway() {
    if (phase !== "shown") return;
    sum.end(); letGo(); under = -1; for (const c of cards) delete c.el.dataset.over; told.over(null, 0, 0); touch.style.width = "0"; root.dataset.put = ""; say("away");
    const mine = cards.filter((c) => c.first && told.kept(c.key)), fresh = cards.filter((c) => c.fresh && !mine.includes(c)), news = cards.filter((c) => c.fresh), own = told.own(), pockets = new Map(own.flatMap((c, i) => (c ? [[told.keyOf(c.url), i] as const] : []))), inSet = new Map(told.pool.map((c, i) => [told.keyOf(c.url), i]));
    own.forEach((c) => { if (c) large.set(told.keyOf(c.url), c.url); });
    loose = cards.filter((c) => !mine.includes(c) && !c.fresh);
    // Doubles that waited under the first of their kind come out from there.
    for (const c of cards) { delete c.el.dataset.up; c.el.tabIndex = -1; if (c.role === "under") { const twin = cards.find((x) => x.first && x.key === c.key)!; c.at = { ...twin.at!, z: (twin.at!.z ?? 100) - 1 }; c.el.style.transform = css(c.at, c.base); c.el.style.zIndex = String(c.at.z); c.el.style.visibility = ""; } }
    for (const c of loose) c.el.dataset.piled = "";
    const setPlace = (c: Going) => inSet.get(c.key) ?? 0, ownPlace = (c: Going) => pockets.get(c.key) ?? 0, by = (place: (c: Going) => number) => (a: Going, b: Going) => place(a) - place(b);
    news.sort(by(setPlace)); mine.sort(by(ownPlace)); fresh.sort(by(setPlace));
    const coming = new Set(mine.map((c) => c.key)), newOnes = new Set(news.map((c) => c.key)), landed = new Set<string>();
    const { r, b, s, foot, narrow, bw, bt, bx, oh, ow } = places();
    books.set = binder("set", Math.floor(setPlace(news[0] ?? top[0]) / SPREAD), told.pool.length, (i) => { const c = told.pool[i], key = c && told.keyOf(c.url); return c ? { key: key!, name: c.name, img: picture(c.thumb, c.url), there: landed.has(key!) || (told.had.has(key!) && !newOnes.has(key!)) } : null; });
    if (mine.length) books.mine = binder("mine", Math.floor(ownPlace(mine[0]) / SPREAD), own.length, (i) => { const c = own[i]; return c && !coming.has(told.keyOf(c.url)) ? { key: told.keyOf(c.url), name: c.name, img: picture(told.small(c.url), c.url), there: true } : null; });
    furnish();
    if (loose.length) { it.box.forEach((el) => rise(el, bt + 90)); it.labels.box.dataset.on = ""; }
    if (mine.length) it.labels.mine.dataset.on = "";
    playBook("pile");
    // The new and the kept ones wait in a row; all the others are gathered over the box.
    const wait = [...fresh, ...mine], left = b.x + (loose.length ? bw * 1.15 : 0), room = b.x + b.w - left - (mine.length && !narrow ? ow + 18 : 0), step = Math.min(r.w + 12, (room - r.w) / Math.max(1, wait.length - 1)), first = left + (room - r.w - step * (wait.length - 1)) / 2 + r.w / 2, waitY = narrow && mine.length ? foot - oh - 12 - r.tall / 2 : r.y;
    wait.forEach((c, i) => void move(c, { x: first + i * step, y: waitY, w: r.w, r: 0, z: 70 + i }, SPEED.pocket, { delay: Math.min(i * 25, 600), lift: c.place >= 0 ? 24 : 0 }));
    loose.forEach((c, i) => void move(c, { x: bx + ((i * 37) % 9) - 4, y: foot - bt * BOX.front - r.tall * .5 - Math.min(i * .15, 24), w: r.w, r: ((i * 53) % 7) - 3, z: 40 }, SPEED.gather, { delay: (i / loose.length) * 160 }));
    { const long = (list: Going[], place: (c: Going) => number) => Math.min(MOST, list.length * (list.length > 25 ? 48 : list.length > 10 ? 90 : 190)) + new Set(list.map((c) => Math.floor(place(c) / SPREAD))).size * (SPEED.turn + SPEED.pocket); expect(SPEED.gather + 340 + 1300 + Math.max(long(news, setPlace), long(mine, ownPlace)) + SPEED.pocket); }
    await sleep(SPEED.gather + 220); if (over) return;
    const gap = Math.min(45, 900 / Math.max(1, loose.length)), falls = loose.map((c, i) => move(c, standing(i), SPEED.drop, { delay: i * gap, ease: "cubic-bezier(.5, 0, .6, 1)" }).then(() => { if (over) return; count("box"); }));
    const fall = loose[0]?.going; if (fall) void fall.ready.then((a) => { if (!over) taps(a, loose.length, hurry ? 0 : gap); }, () => {});
    await sleep(120); if (over) return;
    // The cover is heard as it comes down, not while the binder is still on its way up.
    playBook("open", Math.max(0, lasts(SPEED.open) * 1.7 - OPENS_AT - 90));
    await Promise.all([books.set.open(table.clientHeight - s.y), books.mine?.open(oh + 60), ...falls]); if (over) return;

    /** One after another into the pages where they belong. */
    const fill = async (book: Book, list: Going[], place: (c: Going) => number, each: (c: Going, pocket: HTMLElement | null, rush?: { to: Spot; ms: number; delay: number }) => Promise<unknown>) => {
      const turns = new Set(list.map((c) => Math.floor(place(c) / SPREAD))).size - 1, usual = list.length > 25 ? 48 : list.length > 10 ? 90 : 190, whole = list.length * usual + turns * (SPEED.turn + SPEED.pocket), pace = Math.min(1, MOST / Math.max(1, whole));
      let flying: Promise<unknown>[] = [];
      for (const [n, c] of list.entries()) {
        const spread = Math.floor(place(c) / SPREAD), later = list.slice(n), pages = new Set(later.map((x) => Math.floor(place(x) / SPREAD)));
        // Sped up, and there are pages to go: through all of them in one go, and each card to where its pocket is on the page.
        if (rate > 1 && !hurry && !calm && pages.size > 1) {
          const end = Math.floor(place(list.at(-1)!) / SPREAD), long = Math.min(560, 240 + pages.size * 60), spot = Array.from({ length: SPREAD }, (_, i) => { const b = boxOf(book.pocket(book.now() * SPREAD + i)!); return { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, r: 0, z: 330 }; });
          await Promise.all([...flying, book.now() === end ? undefined : book.riffle(end, Math.min(9, pages.size), long), ...later.map((x, i) => each(x, null, { to: spot[place(x) % SPREAD], ms: 230, delay: ((long - 200) * i) / later.length }))]);
          return;
        }
        const ahead = list.slice(n).find((x) => Math.floor(place(x) / SPREAD) !== spread); if (ahead) book.ahead(Math.floor(place(ahead) / SPREAD));
        if (spread !== book.now()) { await Promise.all(flying); if (over) return; flying = []; await book.turn(spread, SPEED.turn * Math.max(.6, pace)); if (over) return; }
        const p = book.pocket(place(c)); if (p) flying.push(each(c, p));
        await sleep(usual * pace); if (over) return;
      }
      await Promise.all(flying);
    };
    const quick = Math.max(.6, Math.min(1, 40 / wait.length));
    const fly = async (c: Going, p: HTMLElement | null, land: () => void, rush?: { to: Spot; ms: number; delay: number }) => {
      hear("cardUp", 95);
      if (!p) { if (rush) await move(c, rush.to, rush.ms * rate, { delay: rush.delay * rate, lift: 24 }); if (over) return; hear("pocket", 110); land(); c.el.style.visibility = "hidden"; return; }
      const to = boxOf(p);
      const arrives = performance.now() + lasts(SPEED.pocket * quick);
      if (arrives - pocketed > 95) { pocketed = arrives; playBook("pocket", Math.max(0, arrives - performance.now() - TOUCH.pocket * 1000)); }
      await move(c, { x: to.x + to.w / 2, y: to.y + to.h / 2, w: to.w, r: 0, z: 330 }, SPEED.pocket * quick, { lift: 30 }); if (over) return;
      land();
      // From here on it is part of the page, and turns with it.
      c.el.style.visibility = "hidden";
    };
    // One that goes into one's own has to be there before it counts for the set.
    const arrived = new Map(mine.map((c) => { let done = () => {}; const there = new Promise<void>((f) => { done = f; }); return [c.key, { there, done }] as const; }));
    await Promise.all([
      books.mine && fill(books.mine, mine, ownPlace, async (c, p, rush) => {
        // The pocket is its sleeve: the one it came in slips off as it goes in.
        void sleep(SPEED.pocket * .6).then(() => { c.el.dataset.bare = ""; });
        await fly(c, p, () => { coming.delete(c.key); count("mine"); p ??= books.mine!.pocket(ownPlace(c)); if (!p) return; const img = picture(c.card.thumb, c.card.url); img.className = styles.here; p.replaceChildren(img); p.dataset.key = c.key; p.title = c.card.name; }, rush);
        arrived.get(c.key)!.done();
      }),
      fill(books.set, news, setPlace, async (c, p, rush) => {
        const own = arrived.get(c.key);
        if (own) { await own.there; if (over) return; p ??= books.set!.pocket(setPlace(c)); if (p && !rush) await appear(p); else if (p) p.dataset.there = ""; } else await fly(c, p, () => { p ??= books.set!.pocket(setPlace(c)); if (p) p.dataset.there = ""; }, rush);
        landed.add(c.key);
      }),
    ]);
    if (over) return;
    // The binders can be leafed through now, and the box opened.
    const doors: [Home, HTMLElement | undefined, string][] = [["box", loose.length ? it.box[1] : undefined, "Open the pull box"]];
    for (const [home, el, name] of doors) if (el) { const door = document.createElement("button"); door.className = styles.door; door.title = name; door.setAttribute("aria-label", name); door.onclick = () => told.visit(home); el.append(door); extra.push(door); }
    settle(); playBook("star1"); say("done"); openUp();
  }

  void deal();
  const resize = () => {
    if (over) return;
    // What is on its way gets there first.
    if (phase === "deal" || phase === "away") { stop(); return; }
    const at = spots(), r = ribbon(lying().length);
    if (phase === "shown") { letGo(); for (const c of cards) { size(c, c.place >= 0 ? at[c.place].w : r.w); if (c.place >= 0) void move(c, { ...at[c.place], r: 0, z: 210 - c.place }, 0); } under = -1; lay(0); } else { furnish(); loose.forEach((c, i) => void move(c, standing(i), 0)); }
  };
  return {
    lay: () => { if (phase === "shown") lay(200); },
    hold: take,
    putAway: () => void putAway().then(() => { if (!over && phase === "done") resize(); }),
    skip: () => { if (phase !== "deal" && phase !== "away") return false; speedUp(); return true; },
    hover: (x, y) => {
      if (phase !== "shown") return;
      const row = lying(); if (!row.length) return;
      const r = ribbon(row.length), o = table.getBoundingClientRect(), line = Math.max(0, Math.min(r.rows - 1, Math.floor((y - o.top - (r.at(0).y - r.tall / 2)) / r.up))), along = Math.max(0, Math.min(r.per - 1, Math.floor((x - o.left - r.left) / Math.max(1, r.step)))), i = Math.min(row.length - 1, line * r.per + along);
      if (i !== under) { under = i; hear(`flick${1 + Math.min(4, Math.floor((5 * (i % r.per)) / r.per))}` as Flick, 34); lay(); }
    },
    leave: () => { if (under >= 0) { under = -1; if (phase === "shown") lay(240); } },
    at: () => (phase === "shown" ? lying()[under] : undefined),
    leaf: leafOn,
    resize,
    end: () => {
      over = true; settle(); sum.end(); hushLater(); [...waiting.keys()].forEach((f) => f());
      for (const c of cards) { c.going?.cancel(); c.el.removeAttribute("style"); for (const k of ["up", "held", "near", "piled", "bare", "over"]) delete c.el.dataset[k]; c.el.querySelector("[data-flip]")?.getAnimations().forEach((a) => a.cancel()); }
      extra.forEach((el) => el.remove()); books = {};
      it.box.forEach((el) => delete el.dataset.on); for (const el of Object.values(it.labels)) { delete el.dataset.on; el.querySelector("b")!.textContent = "0"; }
      ball.getAnimations().forEach((a) => a.cancel()); ball.removeAttribute("style"); delete root.dataset.told; delete root.dataset.ready;
    },
  };
}
