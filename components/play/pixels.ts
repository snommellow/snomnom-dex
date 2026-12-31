// Those who walk about in dots: which of their small pictures is to be seen, and where on the ground they stand. Their steps are drawn, so nothing has to be made up for them.
import { drawnHeight } from "@/lib/stature";
import { dotFor, pictureAt, ROWS, sheetUrl, walkerOf, type Pose, type Walker, type Walkers } from "@/lib/walkers";
import type { Critter } from "./world";

export interface Pixels {
  it: Walker; by: string[]; /** Far larger than it usually is. */ giant: boolean;
  /** So many points wide is one dot. */ dot: number;
  /** What is here already. */ sheets: Partial<Record<Pose, HTMLImageElement>>;
  /** What it does now, and for how long; `once` until it is over. */ pose: Pose; t: number; once: Pose | null;
  /** When it was drawn last, how far it had gone and how it leaned then. */ at: number; gone: number; lean: number;
  /** What is on the page now. */ shown: string;
}

const NOTHING = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
let list: Promise<Walkers> | undefined;
/** Only fetched when somebody is to walk. */
export const walkers = () => (list ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/walkers.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Walkers>; }).catch((e) => { list = undefined; throw e; }));

const here = (url: string) => new Promise<HTMLImageElement>((done, no) => { const i = new Image(); i.onload = () => i.decode().then(() => done(i), () => done(i)); i.onerror = no; i.src = url; });
/** Its pictures; nothing when there are none of it. It can go as soon as its steps are here, the rest comes after. */
export async function pixelsOf(look: string, id: number): Promise<Pixels | undefined> {
  const found = walkerOf(await walkers(), look, id);
  if (!found?.it.poses.Walk) return;
  const { it } = found, p: Pixels = { ...found, dot: 3, sheets: {}, pose: "Idle", t: Math.random() * 60, once: null, at: 0, gone: 0, lean: 0, shown: "" };
  p.sheets.Walk = await here(sheetUrl(it, it.poses.Walk!)).catch(() => here(sheetUrl(it, it.poses.Walk!)));
  for (const pose of ["Idle", "Sleep", "Attack", "Hurt", "Eat"] as const) { const sheet = it.poses[pose]; if (sheet) here(sheetUrl(it, sheet)).then((i) => { p.sheets[pose] = i; }, () => {}); }
  return p;
}
export function dressPixels(c: Critter, p: Pixels) {
  c.pixels = p; c.box = null; c.still = false;
  c.img.onload = c.img.onerror = null;
  c.img.src = NOTHING;
  c.img.dataset.sharp = c.img.dataset.dots = "";
}
/** Grown into somebody who has none, it has to do with another picture. */
export function undress(c: Critter) {
  if (!c.pixels) return;
  c.pixels = null;
  delete c.img.dataset.dots;
  Object.assign(c.img.style, { backgroundImage: "", backgroundSize: "", backgroundPosition: "" });
}
/** As large next to the others as the Pokédex says, like everybody else who is drawn (lib/stature.ts). Its dots are always whole points of the screen, so they stay sharp. */
export function measurePixels(c: Critter, p: Pixels, scale: number) {
  const { w, h } = p.it, usual = drawnHeight(c.is.heightM, { w, h }), tall = drawnHeight(c.who.heightM ?? c.is.heightM, { w, h });
  p.dot = dotFor((p.giant ? Math.min(300, Math.max(tall, usual * 1.7)) : tall) * scale * c.size, h, devicePixelRatio);
  p.shown = "";
  c.w = p.it.w * p.dot; c.h = p.it.h * p.dot;
  Object.assign(c.el.style, { width: `${c.w}px`, height: `${c.h}px` });
}
/** What it does, by what it is in the middle of. */
function poseOf(c: Critter, p: Pixels, going: boolean): Pose {
  if (c.asleep && c.state === "own") return "Sleep";
  if (c.state === "held" || ((c.state === "air" || c.state === "drift") && (Math.abs(c.spin) > 40 || Math.abs(c.turn) > 35) && !c.who.flies)) return "Hurt";
  if (p.once) return p.once;
  return going || c.state === "air" || (c.who.flies && (c.high > 4 || c.state !== "own")) ? "Walk" : "Idle";
}
export function drawPixels(c: Critter, p: Pixels, time: number, near: number) {
  const dt = Math.min(.1, Math.max(0, time - p.at)), going = c.going > 0 && c.sunk === 0, far = c.gone - p.gone;
  p.at = time; p.gone = c.gone;
  // A push forward is a blow, a flinch is a hit, and a bow over a berry is a bite: each has a picture of its own.
  if (c.state === "own" && !c.asleep) {
    const starts = c.lean >= 13 && p.lean < 13 ? "Attack" : c.lean <= -10 && p.lean > -10 ? "Hurt" : c.lean === 12 && p.lean !== 12 ? "Eat" : null;
    if (starts && p.sheets[starts]) { p.once = starts; p.t = 0; p.pose = starts; }
  } else p.once = null;
  p.lean = c.lean;
  let want = poseOf(c, p, going);
  if (!p.sheets[want]) want = want === "Sleep" && p.sheets.Idle ? "Idle" : p.sheets.Idle && want !== "Walk" ? "Idle" : "Walk";
  if (want !== p.pose) { p.pose = want; p.t = 0; }
  // Its feet keep up with the ground: so many dots to a sixtieth of a second, as these were drawn for.
  const speed = want === "Walk" && going && dt > 0 ? Math.max(.55, Math.min(2.6, far / dt / (p.dot * 26))) : 1;
  p.t += dt * 60 * speed;
  const [, w, h, times] = p.it.poses[want]!, all = times.reduce((a, b) => a + b, 0), sheet = p.sheets[want]!;
  if (p.once && p.t >= all) { p.once = null; }
  const ways = Math.round(sheet.naturalHeight / h), right = c.dir === 1;
  // With somebody it looks at them; by itself it stands so that one sees its face.
  const faces = want === "Walk" || want === "Attack" || want === "Hurt" || (!!c.act && !c.act.idle) || (going && !c.asleep), row = ways < 8 ? 0 : faces ? (right ? ROWS.right : ROWS.left) : right ? ROWS.downRight : ROWS.downLeft, col = pictureAt(times, p.t, !!p.once), d = p.dot;
  const now = `${want} ${row} ${col}`;
  if (now !== p.shown) {
    p.shown = now;
    Object.assign(c.img.style, { width: `${w * d}px`, height: `${h * d}px`, left: `${(c.w - w * d) / 2}px`, top: `${c.h - (h / 2 + p.it.foot) * d}px`, transformOrigin: `50% ${(h / 2 + p.it.foot) * d}px`, backgroundImage: `url("${sheet.src}")`, backgroundSize: `${sheet.naturalWidth * d}px ${sheet.naturalHeight * d}px`, backgroundPosition: `${-col * w * d}px ${-row * h * d}px` });
  }
  let up = c.high, tall = c.asleep ? 1 : c.tall, turn = 0;
  if (c.high > 1 || (c.who.flies && c.state === "own" && !c.asleep)) up += Math.sin((time + c.phase) * 2.2) * Math.min(7, c.high * .2);
  // Without a picture of its own for that, it lies low and breathes.
  if (c.asleep && !p.sheets.Sleep) tall = c.tall;
  if (c.state === "held") turn = Math.sin(time * 13) * 6 + Math.max(-24, Math.min(24, c.vx * .03));
  // Dots don't tilt: what leans a little goes a dot to the side instead.
  const aside = p.once || c.state === "held" ? 0 : Math.round(Math.max(-14, Math.min(14, c.lean)) * .14) * d * c.dir;
  c.el.style.transform = `translate(${Math.round(c.x - c.w / 2 + aside)}px, ${Math.round(c.y - c.h - up + c.sunk * c.h + near)}px)${c.turn ? ` rotate(${c.turn}deg)` : ""}`;
  c.el.style.clipPath = c.sunk > 0 ? `inset(-60px -60px ${c.sunk * 100}% -60px)` : "";
  c.el.style.opacity = c.clear < 1 ? String(c.clear) : "";
  c.img.style.transform = `${turn ? `rotate(${turn}deg) ` : ""}scale(${(ways < 8 && !right ? -1 : 1) * (2 - tall)}, ${tall})`;
}
