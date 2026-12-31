"use client";

// How a card worth turning over turns up: every rarity in its own way (components/cardSigns.ts), all of it done with the card's own
// picture and foil in a moving light (components/glass.ts). A tap, or any key, goes straight to the end.
import { useEffect, useEffectEvent, useRef } from "react";
import { playBook } from "@/lib/bookSounds";
import { TOUCH } from "@/lib/cardSounds";
import { lookOf, SMALL, type Look, type ShowKind, type Shows } from "@/lib/cardShow";
import { signOf, type Sign } from "@/lib/cardSigns";
import { plainName } from "@/lib/mascot";
import type { ShownCard } from "@/lib/tcgSets";
import { cryUrl } from "@/lib/typeWorlds";
import { litOf } from "./holo";
import { PAPER, type Lit } from "./sheen";
import { calm, within } from "./ready";
import { holoOf, SIGN, TRACKS, wayOf, type Way } from "./cardSigns";
import { FOIL, picture, REVEAL, show as glass, warm, type Look3D } from "./glass";
import { playCry } from "./play/cries";
import { load } from "./TcgParts";
import { LANDS, leanOf, useLent, whenItFlows } from "./lend";
import type { Place } from "./movies/engine";
import { placeOf, shadowOf, twin } from "./twin";
import styles from "./CardShow.module.css";

export type Color = [number, number, number];
export interface Show { /** The light on it, by its kind. */ lit: Lit; sign: Sign; /** Its place among the best five of its set. */ nth?: number; img: HTMLImageElement; /** Whose cry is heard. */ who: [id: number, look: number][]; tones: [light: Color, full: Color] }

export const hex = (c: string): Color => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as Color;
const hsl = (h: number, s: number, l: number): Color => [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }) as Color;
/** The colour a card is made of: that of its strongest dots, or silver when it has none. */
export function tonesIn(img: HTMLImageElement, rare = ""): { tones: Show["tones"]; look: Look } | undefined {
  try {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true })!, hues = Array.from({ length: 24 }, () => 0);
    c.width = 40; c.height = 56; x.drawImage(img, 0, 0, 40, 56);
    const { data } = x.getImageData(4, 12, 32, 36);
    let dark = 0, colored = 0, dots = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]], most = Math.max(r, g, b), far = most - Math.min(r, g, b);
      dots++;
      if (most < 70) dark++;
      if (far < 40) continue;
      colored++;
      const h = most === r ? ((g - b) / far + 6) % 6 : most === g ? (b - r) / far + 2 : (r - g) / far + 4;
      hues[Math.floor(h * 4) % 24] += far;
    }
    const top = hues.indexOf(Math.max(...hues)), h = top * 15 + 7;
    return { tones: hues[top] < dots * 6 ? [hex("#f4f8ff"), hex("#8e9cba")] : [hsl(h, .9, .87), hsl(h, .75, .5)], look: lookOf(rare, { hues, dark: dark / dots, colored: colored / dots }) };
  } catch { return undefined; }
}
type Found = { kind: ShowKind; nth?: number; sign?: Sign; rare?: string; who?: [number, number][] };
/** From the list of the special ones, or for any other card by what is printed on it. */
export async function find(card: ShownCard): Promise<Found> {
  const it = (await load<Shows>("shows"))[card.set.id]?.[card.number], rare = it?.rare ?? card.rare, sign = signOf({ name: card.name, rare, day: card.set.day, best: it?.kind === SMALL });
  if (it && it.kind !== SMALL) return { ...it, rare, sign: it.kind === 1 ? "shiny" : it.kind === 2 ? "shinier" : it.kind === 3 ? "crown" : /^(ultra|super)/i.test(rare ?? "") ? "secret" : sign === "beyond" ? undefined : sign };
  // An ordinary one catches the light, no more.
  return { ...it, kind: SMALL, rare, sign: sign ?? "best" };
}
export const kindOf = async (card: ShownCard) => (await find(card))?.kind;
/** The show of a card, with its pictures there. Nothing for a card without one, without motion, or when too little comes within `ms`. */
export async function readyShow(card: ShownCard, ms: number): Promise<Show | undefined> {
  if (calm()) return;
  const end = performance.now() + ms, left = () => Math.max(0, end - performance.now()), it = await within(find(card).catch(() => undefined), ms);
  if (!it || !(card.url || card.thumb)) return;
  const who = it.who ?? (card.id ? [[card.id, (await within(load<Record<string, number>>("looks").catch(() => ({}) as Record<string, number>), left()))?.[plainName(card.name)] ?? card.id] as [number, number]] : []);
  const [able, img] = await Promise.all([within(warm(), left() + 60), within(picture(card.url || card.thumb), left() + 60)]);
  if (!able || !img) return;
  const lit = (await within(litOf(card.url || card.thumb).catch(() => undefined), left() + 60)) ?? { sheen: PAPER };
  const made = tonesIn(img, it.rare), sign = it.sign ?? made?.look ?? "gold", own = SIGN[sign].tones;
  return { lit, sign, nth: it.nth, img, who, tones: own ? [hex(own[0]), hex(own[1])] : made?.tones ?? [hex("#fff6dd"), hex("#d9941e")] };
}

export const smooth = (p: number) => p * p * (3 - 2 * p), RAD = Math.PI / 180;
function along(track: [number, number][], t: number) {
  if (t <= track[0][0]) return track[0][1];
  const i = track.findIndex(([at]) => at > t);
  if (i < 0) return track.at(-1)![1];
  const [a, x] = track[i - 1], [b, y] = track[i];
  return x + (y - x) * smooth((t - a) / (b - a));
}
/** When it is last seen from the side, before its face comes up: that is when a turn is heard. */
export function edgeOf(way: Way, open: boolean): number {
  const all = way.moves[way.moves.rx?.[0][1] === 180 ? "rx" : "ry"]?.[0][1] ?? 0, more = open && all ? 1 + 180 / all : 1;
  const face = (t: number) => (["rx", "ry"] as const).reduce((s, n) => { const track = way.moves[n]; return s * (track ? Math.cos(along(track, t) * (track[0][1] === all ? more : 1) * RAD) : 1); }, 1);
  for (let t = way.land; t > 0; t -= 8) if (face(t) < 0) return t;
  return way.land * .5;
}
const BASE = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, a: 1, f: 0, b: 0, d: 0, l: -1 }, COME = 520;
/** How everything is at `t`. `box` is where the card lies, and `open` that its face is up already: then it goes all the way round. */
function stateAt(way: Way, t: number, box: Place | undefined, lean: number, open: boolean, day: string, sign: Sign, tones: Show["tones"]): Look3D {
  const W = innerWidth, H = innerHeight, tall = Math.min(H * .66, W * 1.1), k = { ...BASE };
  for (const n of TRACKS) { const track = way.moves[n]; if (track) k[n] = along(track, t); }
  if (open && t < way.land) { const over = way.moves.rx?.[0][1] === 180 ? "rx" : "ry", all = way.moves[over]![0][1]; k[over] *= 1 + 180 / all; }
  // All of it is to be seen at any time, also while it lies on its side.
  const c = Math.abs(Math.cos(k.rz * RAD)), q = Math.abs(Math.sin(k.rz * RAD)), most = Math.min(H * .95 / (c + .716 * q), W * .94 / (.716 * c + q));
  let h = Math.min(tall * k.s, most), w = h * .716, x = W / 2 + k.x * tall, y = H / 2 + k.y * tall;
  const p = 1 - (1 - Math.min(1, t / COME)) ** 3, holo = sign === "holo" ? holoOf(day) : way;
  if (p < 1 && box) { x = box.x + (x - box.x) * p; y = box.y + (y - box.y) * p; w = box.w + (w - box.w) * p; h = box.h + (h - box.h) * p; }
  // Its face was there to be seen: it only gets dark with its back.
  const a = open && t < way.land * .5 ? 1 : k.a;
  return { x, y, w, h, rx: k.rx * RAD, ry: k.ry * RAD, rz: k.rz * RAD + lean * (1 - p), over: (way.moves.rx?.[0][1] ?? 0) >= 180, reveal: REVEAL[way.reveal], a, foil: FOIL[holo.foil], f: k.f, window: holo.window ? 1 : 0, b: k.b, d: k.d, l: k.l, shade: smooth(Math.min(1, t / 460)), on: box ? 1 : smooth(Math.min(1, t / 220)), light: tones[0], full: tones[1], t: t / 1000 };
}

export default function CardShow({ card, show, open = false, place, from, onEnd, onDone }: { card: ShownCard; show: Show; /** Its face is up already. */ open?: boolean; /** What stands there meanwhile. */ place?: () => HTMLElement | null | undefined; /** Where the card is on the screen. */ from: () => DOMRect | undefined; /** It is about to land where the card is, which is to lie there face up by then (`LANDS`). */ onEnd?: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null), leaving = useRef<{ at: number; box?: Place; flat?: boolean; real?: ReturnType<typeof twin> } | null>(null), clock = useRef<Animation | null>(null), { sign, who } = show, way = wayOf(sign, show.nth), { day } = card.set;
  const now = () => Number(clock.current?.currentTime ?? 0);
  const lent = useLent(place);
  const shown = () => (open && place?.()?.querySelector("img")?.currentSrc) || card.url || card.thumb || show.img.src;
  const end = () => {
    const it = ref.current;
    if (leaving.current || !it) return;
    const at = now(), box = placeOf(from());
    leaving.current = { at, box, real: box && twin(shown(), box, shadowOf(place?.())) };
    const all = { fill: "forwards" as const };
    // It goes where the card is, also when it is broken off: what is left of its turn it makes on the way. Only without a place it fades.
    if (!box || !clock.current) { lent.current(0); it.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, ...all }).finished.then(onDone, onDone); return; }
    clock.current.play(); stage.current!.append(leaving.current.real!.img);
    onEnd?.();
    lent.current(LANDS);
    playBook("cardLand", 620);
    it.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay: 700, ...all }).finished.then(onDone, onDone);
  };
  const ended = useEffectEvent(() => end()), origin = useEffectEvent(() => placeOf(from())), lying = useEffectEvent(() => (open ? 0 : leanOf(place?.())));
  useEffect(() => { const d = ref.current!; d.showModal(); d.focus({ preventScroll: true }); return () => d.close(); }, []);
  useEffect(() => {
    const it = ref.current!, soon: ReturnType<typeof setTimeout>[] = [], box = origin(), lean = lying(), later = (ms: number, what: () => void) => { soon.push(setTimeout(() => { if (!leaving.current) what(); }, ms)); };
    const drawn = glass(stage.current!, show.img, show.lit);
    if (!drawn) { ended(); return; }
    // Everything goes by one clock, so that what is drawn and what is moved stay together.
    const time = clock.current = it.animate([{ opacity: 1 }, { opacity: 1 }], { duration: way.ms + 4000 });
    let frame = 0;
    const paint = () => {
      const t = Number(time.currentTime ?? 0), off = leaving.current;
      let k = stateAt(way, off ? Math.min(t, off.at) : t, box, lean, open, day, sign, show.tones);
      if (off?.box) {
        const wait = off.at < way.ms - 350 ? 30 : 240, p = smooth(Math.min(1, Math.max(0, (t - off.at - wait) / (680 - wait)))), b = off.box, to = (a: number, z: number) => a + (z - a) * p, whole = (a: number) => to(a, Math.round(a / (2 * Math.PI)) * 2 * Math.PI);
        k = { ...k, t: t / 1000, x: to(k.x, b.x), y: to(k.y, b.y), w: to(k.w, b.w), h: to(k.h, b.h), rx: whole(k.rx), ry: whole(k.ry), rz: whole(k.rz), f: k.f * (1 - p), b: k.b * (1 - p), d: (k.d ?? 0) * (1 - p), shade: k.shade * (1 - p), l: to(k.l, k.l < 0 ? -1.6 : 1.6), a: Math.min(1, k.a + p * 1.6) };
        // On its way it becomes the page's own card, which is sharper: over there nothing is left to change. Still turning, it does so at the very end.
        const level = Math.abs(Math.sin(k.rx)) + Math.abs(Math.sin(k.ry)) + Math.abs(Math.sin(k.rz)) < .03 && Math.cos(k.rx) * Math.cos(k.ry) > 0;
        off.flat ??= level && k.a >= 1; off.real?.put(k, off.flat ? smooth(Math.min(1, Math.max(0, (t - off.at - 60) / 480))) : level ? smooth(Math.min(1, Math.max(0, (p - .9) / .1))) : 0);
      }
      drawn.draw(k);
      frame = requestAnimationFrame(paint);
    };
    paint();
    const still = whenItFlows(time, () => {
    later(0, () => playBook("cardUp"));
    later(Math.max(0, edgeOf(way, open) - TOUCH.cardTurn * 1000), () => playBook("cardTurn"));
    for (const [at, sound] of way.sounds) later(at, () => playBook(sound));
    who.forEach(([id, look], n) => later(way.land + 260 + n * 420, () => playCry(cryUrl(`/${look}.png`, id))));
    soon.push(setTimeout(ended, way.ms));
    });
    return () => { still(); cancelAnimationFrame(frame); time.cancel(); drawn.done(); soon.forEach(clearTimeout); };
  }, [show, way, sign, who, open, day]);

  return (
    <dialog ref={ref} className={styles.show} data-sign={sign} aria-label={`${card.name}, ${card.rare ?? "a card worth a look"}`} tabIndex={-1}
      onCancel={(e) => { e.preventDefault(); end(); }} onClose={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); end(); }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key !== "Tab" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) { e.preventDefault(); end(); } }}
    >
      <div ref={stage} className={styles.stage} aria-hidden />
    </dialog>
  );
}
