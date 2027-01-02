"use client";

import { useContext, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { bag as myBag, putIn, takeOut } from "@/lib/bag";
import { asReal } from "@/lib/priceMode";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { ArrowLeft, FastForward, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { TOUCH } from "@/lib/cardSounds";
import { chanceOf, hopeOf, openPack, tierOf, turnsOver, type PackRule } from "@/lib/openPack";
import { worldOf } from "@/lib/typeWorlds";
import { signsOf, type Sign } from "@/lib/packSign";
import { pulls, withPack } from "@/lib/pulls";
import { costs, dollars, everyPack, showCard, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { binder, type Binder } from "@/lib/binder";
import { putGoodOnesIn } from "@/lib/autoBinder";
import { goInside } from "./BagInside";
import { restPage } from "./restPage";
import { stayPut } from "./stayPut";
import type { Facts } from "@/lib/shopTalk";
import { mascotsOf } from "@/lib/mascot";
import { lookOf } from "@/lib/shopGame";
import { shopScene, type ShopScene, type World } from "@/lib/shopPlace";
import CardFloor, { type Floor, type Thrown } from "./CardFloor";
import CardSleeve, { pileUp, SleeveTray, type Sleeve, type Sleeved } from "./CardSleeve";
import CardPlay, { readyPlay, type Play } from "./CardPlay";
import { BACK } from "./flyCard";
import { fetchPassing, passing, rush } from "./cardRush";
import { SILENT } from "@/lib/packQuotes";
import { ballOf, LATELY, pickBall, verdictOf, type Ball, type Verdict } from "@/lib/packVerdict";
import { cardKey } from "@/lib/fullArtCards";
import type { SetBook } from "@/lib/setShelf";
import { sortAway, type Home } from "@/lib/sortAway";
import { goOff, leave } from "./leave";
import { PackPile, PackSpread, still, type Choice, type ShowFilm } from "./PackCards";
import PackFoil, { PackBehind, PackTorn, tearGap, tearHold, tearRest } from "./PackFoil";
import PackInfo from "./PackInfo";
import PackResult, { type Result } from "./PackResult";
import Room from "./Room";
import PackShop from "./PackShop";
import Weather from "./Weather";
import { gustOf, skyOfCard, skyOfSet, type Sky } from "@/lib/weather";
import BoxOpen from "./BoxOpen";
import { FULL } from "@/lib/sellBack";
import { gain, pay, wareOf } from "./useWallet";
import { usePrices } from "./usePrices";
import { shopPress } from "./shopPress";
import { AllSets } from "./TcgParts";
import type { BoxFace } from "@/lib/bundles";
import { dots } from "./dots";
import { ownedOf, onePack, Pack, Small } from "./TcgParts";
import TcgPulls from "./TcgPulls";
import looks from "./GameLook.module.css";
import styles from "./TcgPack.module.css";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

interface Spot { /** The middle of its foot. */ x: number; foot: number; width: number; turn: number }
/** Where a pack stands in the book, and how it leans. */
function spotOf(el: HTMLElement): Spot {
  const { left, top, width, height } = el.getBoundingClientRect(), { a, b } = new DOMMatrix(getComputedStyle(el).transform), rad = Math.atan2(b, a), size = Math.hypot(a, b), w = el.offsetWidth, h = el.offsetHeight;
  // What is around it can be scaled too.
  const by = width ? width / ((w * Math.abs(Math.cos(rad)) + h * Math.abs(Math.sin(rad))) * size) : 0, tall = (h * size * by) / 2;
  return { x: left + width / 2 - Math.sin(rad) * tall, foot: top + height / 2 + Math.cos(rad) * tall, width: w * size * by, turn: (rad * 180) / Math.PI };
}
/** What came up the last times, newest first. */
function latelyOf(key: string): string[] {
  try { const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]"); if (Array.isArray(saved)) return saved.filter((b) => typeof b === "string"); } catch { /* none yet */ }
  return [];
}
const remember = (key: string, it: string, before: string[], most: number) => { try { localStorage.setItem(key, JSON.stringify([it, ...before].slice(0, most))); } catch { /* just this once */ } };
const QUOTES = "snomnom-quotes", LAST_BALLS = "snomnom-balls";
/** How long the cards take to come out of a pack, and a pack to come out of the row. */
const BARE = "snomnom-only-cards";
const PULL = 440, NEXT = 400, COME = 210;
/** The cards slide out fastest so far into their way (`pulled` in the styles), and that is when it is heard. */
const slips = (long: number) => long * .36 - TOUCH.unpocket * 1000;
/** The pile is seen from the side so long after it starts to turn. */
const EDGE = 150;
/** Opening packs: taken off the rack in the shop, torn open, their cards turned over, and all of it laid out in the end. */
/** Opened at the till, out of the bag there. */
export interface FromBag { /** Of this set there are still these in it, and so many in all. */ next: number[]; left: number; /** Where they were seen in it. */ from: DOMRect[]; /** The place and the weather that were picked for it. */ place?: ShopScene; sky?: Sky | "none"; /** They were just paid for at the checkout, and one has not been back in the bag since: what one was looking at there. */ till?: "shop" | "page" }
export default function TcgPack({ gift, sealed, bag, item, set, pack, box: first, cards, rule, forms, world, home, more, onInfo, onClose, onFind }: { /** This one pack is free, and in the hand at once: called when it is torn. */ gift?: (packs: number[]) => void; bag?: FromBag; /** With that: all of these, paid for before. */ sealed?: number[]; /** It starts with this one on the table. */ box?: BoxFace; /** Its binder is wanted, open where this card is. */ onFind: (card: ShownCard) => void; /** Its binder on the shelf. */ item: SetBook; /** All there is to know about a card. */ onInfo: (card: ShownCard, from: HTMLElement) => void; /** The numbers of those that look different, by name. */ forms: Record<string, number>; world: World; /** Its packs in the binder. */ home: () => HTMLElement[]; set: SetFace; /** Which of its packs was tapped. */ pack: number; cards: ShownCard[]; rule: PackRule; /** The set that comes in the same packs. */ more?: string; onClose: () => void }) {
  const router = useRouter(), ref = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null), pull = useRef<(() => void) | null>(null);
  const [at, setAt] = useState<"shop" | "box" | "tear" | "cards" | "all">(first ? "box" : gift ? "tear" : "shop"), [free, setFree] = useState(!!gift && !first), [box, setBox] = useState(first), [kinds, setKinds] = useState<number[]>(sealed ?? [pack]), [packs, setPacks] = useState<ShownCard[][]>(() => (gift && !first ? (sealed ?? [pack]).map((k) => openPack(cards, rule, k)) : [])), [turn, setTurn] = useState(0), [torn, setTorn] = useState(false);
  // The cards of the promo sets that come along in boxes.
  const sets = useContext(AllSets), promos = useMemo(() => box?.promo?.flatMap((p) => { const s = sets.find((x) => x.id === p.set); return s ? [showCard(s, p.row)] : []; }) ?? [], [box, sets]);
  // Out of a box each pack costs its part of that.
  const paid = box?.price ? { ...set, price: box.price / box.packs } : set, really = box ? asReal(box).price : undefined;
  // On the shelf are all its looks there is a picture of.
  const shelf = useMemo(() => everyPack(set), [set]);
  const signsIn = (list: ShownCard[][]) => signsOf({ bests: list.map((p) => Math.max(...p.map((c) => tierOf(c.rare)))), hope: hopeOf(cards, rule), hopeTop: hopeOf(cards, rule, 3), was: pulls.get() });
  const [signs, setSigns] = useState<(Sign | undefined)[]>(() => (gift && !first ? signsIn(packs) : []));
  const [verdict, setVerdict] = useState<Verdict | null>(null), [ball, setBall] = useState<Ball>("poke");
  /** Those that never came before, as "pack card": of several alike the first one, as in the results. */
  const [news, setNews] = useState<ReadonlySet<string>>(new Set()), isNew = (i: number) => news.has(`${turn} ${i}`);
  // Skipped: this pack lies on the table, with so many of its cards seen before.
  const [laid, setLaid] = useState<number | null>(null);
  // The next pack is in the hand, torn already, and its cards are on their way out of it.
  const [pulling, setPulling] = useState(false);
  /** Nothing but the cards, as large as they go. It is remembered. */
  const [bare, setBare] = useState(() => { try { return localStorage.getItem(BARE) === "on"; } catch { return false; } }), turning = useRef(false);
  const toggleBare = async () => {
    const desk = ref.current!, on = !bare, moved = () => [desk.querySelector<HTMLElement>("[data-pile]"), desk.querySelector<HTMLElement>("[data-says]"), desk.querySelector<HTMLElement>("[data-only]")], others = () => [...desk.querySelectorAll<HTMLElement>("[data-walk], [data-skips] > :not([data-only])")];
    if (turning.current) return;
    playBook("tap");
    try { localStorage.setItem(BARE, on ? "on" : "off"); } catch { /* just this once */ }
    if (still()) { setBare(on); return; }
    turning.current = true;
    if (on) { const fades = others().map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" })); await Promise.all(fades.map((a) => a.finished.catch(() => {}))); fades.forEach((a) => a.cancel()); }
    turning.current = false;
    if (!desk.open) return;
    const was = moved().map((el) => el?.getBoundingClientRect());
    flushSync(() => setBare(on));
    // The card grows out of the place it had, and all that stays goes along.
    moved().forEach((el, i) => { const a = was[i], b = el?.getBoundingClientRect(); if (el && a?.width && b?.width) el.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${i ? 1 : a.width / b.width})` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.3, .05, .15, 1)" }); });
    if (!on) others().forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 140, fill: "backwards" }));
    desk.querySelector<HTMLElement>("[data-pile]")?.focus({ preventScroll: true });
  };
  const [sheet, setSheet] = useState<"info" | "pulls" | "sleeves" | null>(null), [room, setRoom] = useState<string>(), [mood, setMood] = useState<{ tier: number; up: boolean; art?: string; /** A good card brings its own weather, and lets it loose. */ sky?: Sky; burst?: string }>({ tier: 0, up: true });
  const place = bag?.place;
  const { keepers, view } = useMemo(() => { const who = mascotsOf(cards, pack, forms); return { keepers: who, view: place ?? shopScene(world, set, cards, who[0]) }; }, [cards, pack, forms, world, set, place]);
  // What the one in the shop has to tell: the best there is to find, and what is likely.
  const facts = useMemo((): Facts => {
    const best = showCard(set, set.best[0]), there = cards.find((c) => c.url === best.url), odds = there ? chanceOf(there, cards, rule) : 0, hope = hopeOf(cards, rule), dear = cards.reduce((n, c) => n + (c.price ? c.price * chanceOf(c, cards, rule) : 0), 0);
    return { best: best.name, price: best.price ? costs(best) : undefined, odds: odds > 0 ? Math.max(1, Math.round(1 / odds)).toLocaleString("en-US") : undefined, special: hope > 0 && hope < 1 ? Math.max(2, Math.round(1 / hope)) : undefined, average: dear > 0 ? dollars(dear) : undefined, set: { id: set.id, name: set.name, year: set.day.slice(0, 4), count: set.count } };
  }, [set, cards, rule]);
  // The pack that was tapped comes along, and there is a whole shelf of them; and they all go back into it.
  // They stand on their feet: that is the point that stays when they grow.
  const between = (box: DOMRect, to: Spot) => `translate(${to.x - box.left - box.width / 2}px, ${to.foot - box.bottom}px) rotate(${to.turn}deg) scale(${to.width / box.width})`;
  /** Where each would stand, also those that are lifted up. */
  const standing = (shelf: HTMLElement[]) => {
    shelf.forEach((el) => Object.assign(el.style, { transition: "none", transform: "none" }));
    const all = shelf.map((el) => el.getBoundingClientRect());
    shelf.forEach((el) => { el.style.transform = ""; });
    void shelf[0]?.offsetWidth;
    shelf.forEach((el) => { el.style.transition = ""; });
    return all;
  };
  // Everything that was thrown aside lies on the floor. The arrows at the bottom look down on it, and back up.
  const floor = useRef<Floor>(null), sleeve = useRef<Sleeve>(null);
  const look = (down: boolean) => { if (!down || ref.current?.querySelector("[data-floor] li")) ref.current?.toggleAttribute("data-down", down); };
  const lookAt = useEffectEvent(look);
  // What one said about a card, "pack card" by "pack card": in a sleeve, or not. The pile holds those in one that aren't in the hand.
  const [said, setSaid] = useState<ReadonlyMap<string, boolean>>(new Map()), saidRef = useRef(said), [pile, setPile] = useState<string[]>([]), [tray, setTray] = useState<Sleeved[]>([]);
  const say = (id: string, on: boolean) => { saidRef.current = new Map(saidRef.current).set(id, on); setSaid(saidRef.current); };
  const sleeved = (id: string): Sleeved => { const [t, i] = id.split(" ").map(Number); return { id, card: packs[t][i] }; };
  const choice: Choice = { of: (i) => said.get(`${turn} ${i}`), set: (i, on) => say(`${turn} ${i}`, on), id: (i) => `${turn} ${i}` };
  const keep = (all: Thrown[]) => { sleeve.current?.keep(all); setPile((p) => [...p, ...all.flatMap((t) => (t.id && !p.includes(t.id) ? [t.id] : []))]); };
  const openTray = () => { playBook("deal"); setTray(pile.map(sleeved)); setSheet("sleeves"); };
  /** Those that were taken out come down with the others. */
  const shutTray = () => pileUp(ref.current!.querySelector<HTMLElement>("[data-sheet]")!, (out) => {
    floor.current?.drop(out.map((li, i) => ({ id: li.dataset.id!, card: sleeved(li.dataset.id!).card, el: li.firstElementChild as HTMLElement, box: li.getBoundingClientRect(), dx: -.25, dy: 1, speed: 1, wait: i * 40 })));
    playBook("cardToss");
  }, () => {
    flushSync(() => { setSheet(null); setPile((p) => p.filter((id) => saidRef.current.get(id) !== false)); });
    ref.current?.querySelector<HTMLElement>("[data-pile]")?.focus({ preventScroll: true });
  });
  const homeRef = useRef(home);
  // Open first: before that nothing in it has a place.
  useLayoutEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  useLayoutEffect(() => {
    const from = homeRef.current(), boxes = from.map(spotOf), shelf = [...ref.current!.querySelectorAll<HTMLElement>("[data-pack]")];
    if (!boxes[0]?.width || still()) return;
    from.forEach((el) => { el.style.visibility = "hidden"; });
    const all = shelf.map((el) => el.getBoundingClientRect());
    const desk = ref.current!;
    desk.dataset.arriving = "";
    const way = shelf.map((el, i) => el.animate([{ transform: between(all[i], boxes[Number(el.dataset.pack)] ?? boxes[0]), zIndex: 30 - Number(el.dataset.pack) }, { zIndex: 30 - Number(el.dataset.pack), offset: .99 }, {}], { duration: 540, delay: 40 + (i % 10) * 16, easing: "cubic-bezier(.4, .05, .15, 1)", fill: "backwards" }));
    // Lying on one pile they throw no shade; on the shelf they do.
    way.at(-1)?.finished.then(() => { delete desk.dataset.arriving; }, () => {});
    return () => { way.forEach((a) => a.cancel()); delete desk.dataset.arriving; from.forEach((el) => { el.style.visibility = ""; }); };
  }, []);
  useEffect(() => stayPut(ref.current!), []);
  // From the first tear on there is nothing to be seen of the page.
  const awake = useRef<() => void>(undefined), covered = at === "tear" || at === "cards" || at === "all";
  useEffect(() => {
    if (!covered) return;
    const soon = setTimeout(() => { if (ref.current && ref.current.dataset.leaving === undefined) awake.current = restPage(ref.current); }, 700);
    return () => { clearTimeout(soon); awake.current?.(); awake.current = undefined; };
  }, [covered]);
  const result = useRef<Result>(null);
  /** From the results into one of the places the cards went to. */
  const visit = (home: Home) => {
    if (home !== "set") return goInside(home === "box" ? { box: true } : { binder: "all" }) ? undefined : router.push(home === "box" ? "/tcg#box" : "/tcg#all");
    // Where the best of the new ones is; those that come along from another set have no place in it.
    const own = packs.flat().filter((c) => c.set.id === set.id), { seen } = pulls.get(), once = own.filter((c) => (seen[cardKey(c.url)] ?? 0) <= own.filter((x) => x.url === c.url).length), best = (once.length ? once : own).toSorted((a, b) => tierOf(b.rare) - tierOf(a.rare))[0];
    if (best) onFind(best);
    close();
  };
  /** All the way out, past the bag or the book it was opened from: those are gone already as this fades, so only the page comes out from under it. */
  const toMain = (stay?: boolean) => {
    const desk = ref.current!, out = () => { if (goInside({ main: true, stay })) { router.push("/tcg"); } };
    if (desk.dataset.leaving !== undefined) return;
    desk.dataset.leaving = ""; awake.current?.();
    playBook("packDown");
    if (!stay && location.pathname.endsWith("/tcg")) scrollTo({ top: 0, behavior: "instant" });
    if (still()) return out();
    desk.style.pointerEvents = "none";
    document.querySelectorAll<HTMLElement>("dialog[open]").forEach((d) => { if (!d.contains(desk) && d !== desk) d.style.visibility = "hidden"; });
    desk.style.visibility = "visible";
    desk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in-out", fill: "forwards" }).finished.then(out, out);
  };
  const close = () => {
    awake.current?.();
    const desk = ref.current!, boxes = home().map(spotOf);
    if (desk.dataset.leaving !== undefined) return;
    if (still()) return onClose();
    const middle = boxes[0]?.width ? boxes[0] : undefined, hx = middle ? middle.x : innerWidth / 2, hy = middle ? middle.foot - middle.width * .8 : innerHeight / 2;
    desk.style.setProperty("--hx", `${hx}px`);
    desk.style.setProperty("--hy", `${hy}px`);
    desk.style.setProperty("--far", `${Math.hypot(Math.max(hx, innerWidth - hx), Math.max(hy, innerHeight - hy))}px`);
    desk.dataset.leaving = "";
    playBook("packDown");
    const shelf = [...desk.querySelectorAll<HTMLElement>("[data-pack]")], done = (last?: Animation) => (last?.finished ?? Promise.resolve()).then(onClose, onClose);
    if (shelf.length && boxes[0]?.width) {
      const all = standing(shelf);
      return void done(shelf.map((el, i) => el.animate([{ zIndex: 30 - Number(el.dataset.pack) }, { transform: between(all[i], boxes[Number(el.dataset.pack)] ?? boxes[0]), zIndex: 30 - Number(el.dataset.pack) }], { duration: 440, delay: Math.min(shelf.length - 1 - i, 14) * 7, easing: "cubic-bezier(.45, .05, .2, 1)", fill: "both" })).at(0));
    }
    const stage = desk.querySelector<HTMLElement>("[data-stage]");
    void done(stage?.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(5vh) scale(.94)", offset: .55 }, { opacity: 0, transform: "translateY(5vh) scale(.94)" }], { duration: 500, easing: "cubic-bezier(.5, 0, .5, 1)", fill: "forwards" }));
  };
  const shut = () => leave(ref.current!.querySelector<HTMLElement>("[data-sheet]"), () => setSheet(null));
  /** What is there goes, and then `change` brings the next. */
  const then = (change: () => void, to?: string) => goOff(ref.current?.querySelector<HTMLElement>("[data-stage]"), change, to);

  /** The very packs that were taken off the shelf come to the middle: the first in front, the others behind it. */
  const take = (list: number[], from: DOMRect[], of?: BoxFace) => {
    floor.current?.clear();
    saidRef.current = new Map();
    setSaid(saidRef.current);
    setPile([]);
    const inside = list.map((k) => openPack(cards, rule, k));
    setSigns(signsIn(inside));
    flushSync(() => { setBox(of); setKinds(list); setPacks(inside); setTurn(0); setLaid(null); setTorn(false); setAt("tear"); setRoom(undefined); setMood({ tier: 0, up: true }); });
    playBook("packDown");
    flyIn(from, list.length);
  };
  /** From there each of them comes to where it lies in the hand. */
  const flyIn = (from: DOMRect[], many: number) => {
    if (still()) return () => {};
    const flight = [...ref.current!.querySelectorAll<HTMLElement>("[data-nth]")].flatMap((el) => {
      const was = from[Number(el.dataset.nth)], rest = getComputedStyle(el).transform;
      // Where it is before it leans: those behind the first only turn to the side on their way, or they would jump there at the start.
      el.style.transform = "none";
      const box = el.getBoundingClientRect();
      el.style.transform = "";
      if (!was || !box.width) return [];
      const start = `translate(${was.left + was.width / 2 - box.left - box.width / 2}px, ${was.bottom - box.bottom}px) scale(${was.width / box.width})`;
      const way = el.animate([{ transformOrigin: "50% 100%", transform: start }, { transformOrigin: "50% 100%", transform: rest === "none" ? "translate(0px, 0px) scale(1)" : rest }], { duration: 500, delay: Math.min(Number(el.dataset.nth), 12) * 14, easing: "cubic-bezier(.4, .05, .15, 1)", fill: "backwards" });
      // One alone leans a little round its own middle on the way, on top of the flight, and is straight again as it arrives.
      const lean = many > 1 ? [] : [el.animate([0, -7, -12, -12, -8.5, -4, -1, 0].map((y) => ({ transform: `translateY(-50%) perspective(1600px) rotateY(${y}deg) translateY(50%)` })), { duration: 500, composite: "add" })];
      lean.forEach((a) => a.pause());
      way.pause();
      return [way, ...lean];
    }), off = () => flight.forEach((w) => w.cancel());
    // They only leave once all of them are drawn: many at once take a moment, and the start of the way would be lost in it.
    requestAnimationFrame(() => requestAnimationFrame(() => flight.forEach((w) => { if (w.playState === "paused") w.play(); })));
    return off;
  };
  const skyFor = (card: ShownCard) => (tierOf(card.rare) ? skyOfCard(card.id ? world.types[card.id] : undefined) : undefined);
  /** The colour a pack shines in: that of the best card in it. People have none, and are gold. */
  const litIn = (pack: ShownCard[] = []) => { const best = pack.reduce<ShownCard | undefined>((a, b) => (!a || tierOf(b.rare) > tierOf(a.rare) ? b : a), undefined), type = best?.id ? world.types[best.id]?.[0] : undefined; return type ? worldOf(type).bright : "#ffd766"; };
  const scene = (card: ShownCard, up: boolean) => {
    const tier = tierOf(card.rare);
    setMood({ tier, up, art: tier > 2 && up ? card.url || card.thumb : undefined, ...(up && tier ? { sky: skyFor(card), burst: card.url } : {}) });
    if (up) setRoom(card.thumb || card.url);
  };
  // The finest have a film or a show of their own (CardPlay). Its pictures are on their way as soon as the packs are in the hand.
  const [film, setFilm] = useState<{ card: ShownCard; play: Play; from: () => DOMRect | undefined; place: () => HTMLElement | null | undefined; turn: (lands?: boolean) => void } | null>(null);
  useEffect(() => { for (const c of packs.flat()) if (turnsOver(c)) void readyPlay(c, 20000); }, [packs]);
  useEffect(() => { if (packs.length > 1) fetchPassing(passing(packs)); }, [packs]);
  const showFilm: ShowFilm = (card, place, turn) => {
    if (still()) return turn();
    readyPlay(card, 1200).then((ready) => { if (!ready || !ref.current?.open) return turn(); let done = false; setFilm({ card, play: ready, place, from: () => place()?.getBoundingClientRect(), turn: (lands) => { if (!done) { done = true; turn(lands); } } }); }, () => turn());
  };
  /** Torn, those behind the first go up one after the other and are the row of packs from then on. */
  const rise = () => {
    const desk = ref.current!, row = [...desk.querySelectorAll<HTMLElement>("[data-queue] li")];
    if (!row.length || still()) return;
    row[0].animate([{ opacity: 0, scale: ".3" }, { opacity: 1, scale: "1" }], { duration: 260, delay: 160, easing: "cubic-bezier(.2, .9, .3, 1.2)", fill: "backwards" });
    const middle = (el: Element) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
    // All is measured first, and only then does anything move.
    const ways = [...desk.querySelectorAll<HTMLElement>("[data-rest]")].flatMap((el) => {
      const i = Number(el.parentElement!.dataset.nth), li = row[i], small = li?.firstElementChild;
      if (!small) return [];
      const lies = new DOMMatrix(getComputedStyle(el.parentElement!).transform), turn = Math.atan2(lies.b, lies.a), scale = small.getBoundingClientRect().width / el.offsetWidth;
      el.style.scale = String(scale);
      el.style.rotate = `${-turn}rad`;
      const from = middle(el), to = middle(small), x = to.x - from.x, y = to.y - from.y;
      el.style.scale = el.style.rotate = "";
      // It hangs in what is turned a little: the way there is turned back by as much.
      return [{ el, li, i, end: { translate: `${x * Math.cos(turn) + y * Math.sin(turn)}px ${y * Math.cos(turn) - x * Math.sin(turn)}px`, rotate: `${-turn}rad`, scale: String(scale) } }];
    });
    const gap = tearGap(packs.length);
    for (const { el, li, i, end } of ways) {
      const delay = 60 + i * gap, duration = 300;
      el.animate([{ translate: "0px 0px", rotate: "0rad", scale: "1" }, end], { duration, delay, easing: "cubic-bezier(.45, 0, .15, 1)", fill: "forwards" }).finished.then(() => { el.style.visibility = "hidden"; }, () => {});
      li.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + duration });
    }
  };
  /** The soft sound of a pack with something good in it; all there is of its sign when nothing may move. */
  const ring = (n: number, wait: number) => { const it = signs[n]; if (it && (it.sound || still())) playBook(it.tier === 3 ? "sign3" : "sign2", wait); };
  const open = () => {
    flushSync(() => setTorn(true));
    ring(0, 130);
    rise();
    write(packs);
    const hold = tearHold(packs.length);
    draw(packs[0], still() ? 0 : hold + PULL, hold + slips(PULL + 60), () => setAt("cards"));
    // Last, when all of that is worked out: only then the strips are seen to go.
    tearRest(packs.length);
  };
  /** The cards are pulled up out of the wrapper, and after that long they turn over and lie there as the pile. */
  const draw = (pack: ShownCard[], ms: number, heard: number, change: () => void) => {
    if (ms) setTimeout(() => playBook("unpocket"), heard);
    // The pile is new when it takes over, and the browser takes a frame or two to draw it: its dark foot would flash up. A back that has long been drawn lies over it for that long.
    const first = ms && !still() ? ref.current?.querySelector<HTMLElement>("[data-wad] > i") : null, cover = first ? new Image() : null;
    if (first && cover) {
      const at = first.getBoundingClientRect();
      cover.src = BACK; cover.alt = "";
      cover.style.cssText = `position: fixed; left: 0; top: 0; width: ${first.offsetWidth}px; height: ${first.offsetHeight}px; max-width: none; border-radius: 4.5% / 3.2%; transform-origin: 0 0; transform: translate(${at.left}px, ${at.top}px); z-index: 0; opacity: .01; pointer-events: none; will-change: transform, opacity;`;
      ref.current!.append(cover);
    }
    setTimeout(() => {
      const desk = ref.current;
      if (!desk?.open) { cover?.remove(); return; }
      const wad = desk.querySelector("[data-wad] > i")?.getBoundingClientRect(), row = desk.querySelector("[data-queue]"), high = row?.getBoundingClientRect().top;
      if (cover && wad?.width) { cover.style.transform = `translate(${wad.left}px, ${wad.top}px) scale(${wad.width / cover.offsetWidth})`; cover.style.zIndex = "6"; cover.style.opacity = ".999"; }
      flushSync(() => { change(); scene(pack[0], !turnsOver(pack[0])); });
      const pile = desk.querySelector<HTMLElement>("[data-pile]"), box = pile?.getBoundingClientRect();
      if (!pile || !box?.width || !wad?.width || still()) { cover?.remove(); playBook("cardTurn"); return; }
      const heard = () => playBook("cardTurn", EDGE - TOUCH.cardTurn * 1000);
      // The very cards that came out of the pack grow into the pile, and all of it is turned over on the way, as one block.
      const smooth = { duration: 360, easing: "cubic-bezier(.35, .05, .15, 1)", fill: "backwards" as const };
      pile.dataset.drawn = "";
      const ways = [pile.animate([{ transform: `translate(${wad.left + wad.width / 2 - box.left - box.width / 2}px, ${wad.top + wad.height / 2 - box.top - box.height / 2}px) scale(${wad.width / box.width})` }, { transform: "none" }], smooth)];
      if (row && high !== undefined) row.animate([{ transform: `translateY(${high - row.getBoundingClientRect().top}px)` }, { transform: "none" }], smooth);
      const leaf = pile.querySelector<HTMLElement>("[data-top] [data-up] > span");
      // What a card does by itself when it comes waits for that.
      for (const a of leaf?.getAnimations() ?? []) a.currentTime = -460;
      ways.push(pile.firstElementChild!.animate([{ rotate: "0 1 0 -180deg" }, { rotate: "0 1 0 0deg" }], { ...smooth, duration: 460 }));
      if (!cover) { heard(); return; }
      for (const w of ways) w.pause();
      let left = 4;
      const off = () => { if (--left) { requestAnimationFrame(off); return; } cover.remove(); heard(); for (const w of ways) if (w.playState === "paused") w.play(); };
      requestAnimationFrame(off);
    }, ms);
  };
  const rest = useRef<() => void>(undefined), { shown } = usePrices(), coins = !!shown?.coins;
  /** The packs of an open box. Until they are torn they are in the bag, and whatever happens to the page they stay there. */
  const loose = useRef<number[]>(undefined);
  const enter = (list: ShownCard[][], hope = hopeOf(cards, rule), hopeTop = hopeOf(cards, rule, 3)) => {
    const day = today();
    if (coins) gain(list.flat());
    pulls.set(list.reduce((book, pack) => withPack(book, { set: really ? { ...set, price: really / box!.packs } : asReal(set), hope, hopeTop, day, cards: pack.map((c) => (tierOf(c.rare) ? { ...asReal(c), chance: chanceOf(c, cards, rule) } : asReal(c))) }), pulls.get()));
  };
  /** Written down as soon as they are open, looked at or not. */
  const write = (list: ShownCard[][]) => {
    if (!list.length) return;
    const hope = hopeOf(cards, rule), hopeTop = hopeOf(cards, rule, 3), { seen } = pulls.get();
    const lately = latelyOf(QUOTES), how = verdictOf({ sells: coins, /* What came out is worth what a shop gives for it, not what it would ask. */ cards: list.flat().map((c) => { const it = wareOf(c, shown); return it ? { ...c, price: Math.max(1, Math.floor(it.price * FULL)) } : c; }), packs: list.length, price: paid.price, hope, chance: (c) => chanceOf(c, cards, rule), top: showCard(set, set.best[0]).url, name: set.name, fresh: (c) => !seen[cardKey(c.url)], types: (c) => (c.id ? world.types[c.id] ?? [] : []), lately }), balls = latelyOf(LAST_BALLS), next = pickBall(how.kind, how.type, balls);
    remember(QUOTES, how.title, lately, SILENT);
    remember(LAST_BALLS, next, balls, LATELY);
    setVerdict(how);
    setBall(next);
    new Image().src = ballOf(next).src;
    if (loose.current) { myBag.set(takeOut(myBag.get(), set.id, loose.current)); loose.current = undefined; }
    if (free) { gift?.(kinds); setFree(false); }
    else if (coins && !box) pay((shelf.price ?? 0) * list.length);
    enter(list, hope, hopeTop);
    const homes = sortAway(list.flat(), {}, pulls.get().seen), ids = list.flatMap((p, t) => p.map((_, i) => `${t} ${i}`));
    setNews(new Set(ids.filter((_, i) => homes[i] === "set")));
    // At the end all that are in sleeves go into the binder, and the good ones nobody looked at; those taken out stay out.
    rest.current = () => {
      rest.current = undefined;
      const cardsOf = (on: boolean) => [...saidRef.current].filter(([, x]) => x === on).map(([id]) => { const [t, i] = id.split(" ").map(Number); return list[t][i]; }), kept = cardsOf(true), not = new Set(cardsOf(false).map((c) => cardKey(c.url)));
      for (const c of kept) if (c.url && !binder.get()[cardKey(c.url)]) binder.toggle(ownedOf(c));
      putGoodOnesIn(list.flat().filter((c) => !not.has(cardKey(c.url))).map((c) => ({ owned: ownedOf(c), rare: c.rare })));
    };
  };
  const nextPack = () => {
    if (turn + 1 >= packs.length) return finish();
    const next = packs[turn + 1], small = ref.current?.querySelectorAll<HTMLElement>("[data-queue] li")[turn + 1]?.getBoundingClientRect();
    const row = ref.current?.querySelector("[data-queue]"), high = row?.getBoundingClientRect().top;
    flushSync(() => { setTurn(turn + 1); setLaid(null); setPulling(!still()); setMood({ tier: 0, up: true }); });
    ring(turn + 1, still() ? 0 : COME + 160);
    if (still()) { scene(next[0], !turnsOver(next[0])); return; }
    // It comes down out of the row, open as it is since all of them were torn.
    playBook("packUp");
    const bag = ref.current?.querySelector<HTMLElement>("[data-next-pack]"), box = bag?.getBoundingClientRect();
    if (bag && small?.width && box?.width) bag.animate([{ transform: `translate(${small.left + small.width / 2 - box.left - box.width / 2}px, ${small.top + small.height / 2 - box.top - box.height / 2}px) scale(${small.width / box.width})` }, { transform: "none" }], { duration: COME, easing: "cubic-bezier(.3, .05, .15, 1)", fill: "backwards" });
    if (row && high !== undefined) row.animate([{ transform: `translateY(${high - row.getBoundingClientRect().top}px)` }, { transform: "none" }], { duration: COME, easing: "cubic-bezier(.3, .05, .15, 1)", fill: "backwards" });
    draw(next, COME + NEXT, COME + slips(NEXT + 60), () => setPulling(false));
  };
  const finish = () => { rest.current?.(); look(false); then(() => { setAt("all"); setMood({ tier: 0, up: true, sky: verdict ? skyFor(verdict.star) : undefined }); if (verdict) setRoom(verdict.star.thumb || verdict.star.url); }); };
  /** All that is left goes by, super fast, and then comes the end. */
  const rushing = useRef(false);
  const hurry = () => {
    const desk = ref.current!, pile = desk.querySelector<HTMLElement>("[data-pile]"), stageNow = stage.current;
    if (rushing.current) return;
    if (still() || !stageNow) return finish();
    rushing.current = true;
    look(false);
    const h = Math.min(innerHeight * .5, 440), lies = pile?.getBoundingClientRect(), box = lies?.width ? lies : new DOMRect(innerWidth / 2 - h * .358, innerHeight / 2 - h / 2, h * .716, h);
    stageNow.dataset.rushing = "";
    playBook("riffle");
    const row = [...desk.querySelectorAll<HTMLElement>("[data-queue] li")];
    void rush(desk, box, passing(packs, turn), (n) => row.forEach((li, i) => { li.toggleAttribute("data-now", i === n); li.toggleAttribute("data-done", i < n); })).then((off) => { off(); rushing.current = false; if (ref.current?.open) finish(); });
  };
  const again = () => { loose.current = undefined; then(() => { setAt("shop"); setMood({ tier: 0, up: true }); setRoom(undefined); playBook("packDown"); }, "translateY(8vh)"); };
  /** Another one like the last, straight into the hand: it comes up from below. */
  const another = () => { loose.current = undefined; then(() => { const h = innerHeight * .5; take([kinds[kinds.length - 1]], [new DOMRect(innerWidth / 2 - h * .28, innerHeight + 30, h * .56, h)]); }, "translateY(-8vh)"); };
  // Out of the bag they come from where they were seen in it.
  useLayoutEffect(() => { if (bag && !first) return flyIn(Array.from({ length: kinds.length }, (_, i) => bag.from[i % bag.from.length]), kinds.length); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only as it opens
  /** The next of this set out of the bag, as many again. */
  const nextOut = bag?.next.slice(0, Math.max(1, kinds.length)) ?? [];
  const fromBag = () => then(() => { setFree(true); const h = innerHeight * .5; take(nextOut, nextOut.map(() => new DOMRect(innerWidth / 2 - h * .28, innerHeight + 30, h * .56, h))); }, "translateY(-8vh)");
  /** Where the box stood on the shelf that is on the table now. */
  const stood = useRef<DOMRect>(first && bag?.from[0]);
  const boxPaid = (list: number[]) => { loose.current = list; myBag.set(list.reduce((all, k) => putIn(all, set.id, k), myBag.get())); };
  // Also when the page itself is closed in the middle of it.
  useEffect(() => {
    const r = rest, end = () => r.current?.();
    let was: Binder | undefined;
    // A phone may never come back to a page that was left, and says nothing then. So all is put away as one leaves; whoever does come back goes on sorting where they were.
    const away = () => {
      if (document.hidden) { const all = r.current; if (!all) return; was = binder.get(); all(); r.current = all; }
      else if (was) { if (r.current) binder.set(was); was = undefined; }
    };
    addEventListener("pagehide", end);
    document.addEventListener("visibilitychange", away);
    return () => { removeEventListener("pagehide", end); document.removeEventListener("visibilitychange", away); end(); };
  }, []);
  // A box can go back. With packs in the hand there is no way out but through them: no button, and no Esc either.
  const fresh = at === "box", hands = at === "tear" || at === "cards";
  // Pressed twice, a browser shuts a window without asking, and a third time would reach the book behind it. What lies over this one still closes.
  useEffect(() => {
    if (!hands || sheet) return;
    const stay = (e: KeyboardEvent) => { if (e.key === "Escape" && [...document.querySelectorAll("dialog[open]")].every((d) => d === ref.current)) { e.preventDefault(); e.stopPropagation(); } };
    addEventListener("keydown", stay, true);
    return () => removeEventListener("keydown", stay, true);
  }, [hands, sheet]);
  // A swipe down looks at the pile, one up comes back: as the arrow does. On the card itself it is the pile of cards that sees to it (PackCards).
  useEffect(() => {
    if (at !== "cards" || sheet) return;
    const desk = ref.current!, stop = new AbortController();
    let from: { x: number; y: number; t: number } | undefined;
    const on = (e: TouchEvent) => { const f = e.touches[0], el = e.target as Element; from = e.touches.length > 1 || el.closest("dialog") !== desk || el.closest("[data-pile]") ? undefined : { x: f.clientX, y: f.clientY, t: e.timeStamp }; };
    const over = (e: TouchEvent) => { if (!from) return; const f = e.touches[0]; /* Else the browser would load the page anew. */ if (e.cancelable && Math.abs(f.clientY - from.y) > Math.abs(f.clientX - from.x)) e.preventDefault(); };
    const off = (e: TouchEvent) => {
      const f = e.changedTouches[0], was = from;
      from = undefined;
      if (!was || e.timeStamp - was.t > 800) return;
      const y = f.clientY - was.y, down = desk.hasAttribute("data-down");
      if (Math.abs(y) > 46 && Math.abs(y) > Math.abs(f.clientX - was.x) * 1.5 && y > 0 !== down) lookAt(!down);
    };
    desk.addEventListener("touchstart", on, { passive: true, signal: stop.signal }); desk.addEventListener("touchmove", over, { passive: false, signal: stop.signal }); desk.addEventListener("touchend", off, { signal: stop.signal }); desk.addEventListener("touchcancel", () => { from = undefined; }, { signal: stop.signal });
    return () => stop.abort();
  }, [at, sheet]);
  const fastKey = <button className={`${styles.skip} ${styles.fast}`} onClick={hurry} aria-label="Skip" title="Skip"><FastForward size={22} strokeWidth={2.4} fill="currentColor" aria-hidden /></button>;
  const many = packs.length > 1, bestOf = (p: ShownCard[]) => Math.max(...p.map((c) => tierOf(c.rare)));

  // A pack that gives itself away is opened with bated breath, the more so the better what is in it.
  const sign = (at === "tear" && torn) || pulling ? signs[turn]?.tier : undefined;
  const style = lookOf(set.day, set.series), sky = bag?.sky || skyOfSet(set.name, keepers[0] && world.types[keepers[0].id]);
  return (
    <dialog ref={ref} className={`${styles.desk} ${looks.look} ${dots.variable}`} data-at={at} data-bare={(bare && at === "cards" && laid === null) || undefined} data-over={bag && ""} data-rare={at === "cards" && mood.tier ? mood.tier : undefined} data-held={(at === "cards" && !mood.up && mood.tier > 0) || undefined} data-sign={sign} data-look={style.look} data-dots={style.era === "now" ? undefined : style.era} onClickCapture={(e) => { if (at !== "cards") shopPress(e.target, set, { go: styles.main, tick: styles.skip, back: styles.close }); }} aria-label={`Open packs of ${set.name}`} onCancel={(e) => { e.preventDefault(); if (sheet === "sleeves") shutTray(); else if (sheet) shut(); else if (hands) return; else if (at !== "all" || !result.current?.skip()) close(); }} onClose={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); }} onPointerDown={(e) => { e.stopPropagation(); }} onPointerMove={(e) => e.stopPropagation()}>
      {/* The room takes on the picture of the card on top; the very best fill it. */}
      <div className={styles.scene} aria-hidden data-tier={mood.tier} data-dark={(!mood.up && mood.tier > 0) || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {view && <img src={view.src} data-map={view.map && ""} style={view.map && ({ "--w": view.map.w, "--h": view.map.h } as CSSProperties)} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} alt="" referrerPolicy="no-referrer" />}
        {view?.map?.tint && <em style={{ backgroundColor: view.map.tint }} />}
        <Room src={room} art={mood.art} />
        {sky !== "none" && <Weather sky={mood.sky ?? sky} hush={(!mood.up && mood.tier > 0) || !!sign} burst={mood.burst} power={gustOf(mood.tier)} soon={packs.flat().flatMap((c) => skyFor(c) ?? [])} era={style.era} />}
      </div>
      {at === "shop" && <PackShop set={shelf} first={pack} keepers={keepers} facts={facts} cards={cards} types={world.types} fliers={world.fliers} onTake={(list, from) => take(list, from)} onBox={(b, from) => { stood.current = from; setBox(b); setAt("box"); }} side={box ? "boxes" : "packs"} onInfo={() => setSheet("info")} onClose={close} />}
      {at === "box" && box && <BoxOpen key={box.id} owned={!!(gift && first)} box={box} set={set} shelf={shelf} from={() => { const was = stood.current; stood.current = undefined; return was; }} promos={promos} extra={box.plus && cards.filter((c) => c.url && c.set.id === box.plus![0])} onPaid={(list) => { if (gift && first) gift([first.id]); if (coins) boxPaid(list); }} onPacks={(list, from) => take(list, from, box)} />}
      <CardSleeve spread={sheet === "sleeves"} sleeveRef={sleeve} pile={pile.map(sleeved)} gone={at !== "cards"} onOpen={openTray} />
      <CardFloor floorRef={floor} gone={at !== "cards"} onLook={() => { const down = !ref.current!.hasAttribute("data-down"); look(down); /* The cards get the keys back. */ if (!down) ref.current!.querySelector<HTMLElement>("[data-pile]")?.focus({ preventScroll: true }); }} onInfo={onInfo} onSleeve={(id) => { say(id, true); setPile((p) => (p.includes(id) ? p : [...p, id])); }} />
      {(at === "tear" || at === "cards") && (
        <div ref={stage} data-stage className={styles.stage} data-many={many || undefined}>
          {many && <ol data-queue aria-hidden={!torn || undefined} data-torn={torn || undefined} className={styles.queue} style={{ "--n": packs.length } as CSSProperties} aria-label={`Pack ${turn + 1} of ${packs.length}`}>{packs.map((p, i) => <li key={i} data-now={(torn && i === turn) || undefined} data-tier={i < turn ? bestOf(p) || undefined : undefined} data-done={i < turn || undefined}><Pack set={onePack(shelf, kinds[i])} /></li>)}</ol>}
          {at === "tear" ? (
            <>
              <div className={styles.spot} data-torn={torn || undefined} data-late={many ? "" : undefined} style={{ "--late": `${tearHold(packs.length)}ms`, "--pull": `${PULL + 60}ms` } as CSSProperties}>
                {kinds.slice(1).map((k, i) => <PackBehind key={i} nth={i + 1} of={kinds.length} set={onePack(shelf, k)} />).reverse()}
                <span className={styles.wad} data-wad aria-hidden>{[0, 1, 2].map((i) => <i key={i} style={{ backgroundImage: `url("${BACK}")` }} />)}</span>
                <PackFoil set={onePack(shelf, kinds[0])} torn={torn} sign={signs[0]} lit={litIn(packs[0])} onTear={open} pullRef={pull} />
              </div>
              <p className={styles.say} data-gone={torn || undefined}>{many ? `Swipe across to tear all ${packs.length}` : "Swipe across to tear it open"}</p>
              <button className={styles.main} data-quiet disabled={torn} onClick={() => pull.current?.()}>{many ? "Tear all" : "Tear"}</button>
            </>
          ) : pulling ? (
            <div key={`bag ${turn}`} className={styles.spot} data-torn data-late style={{ "--late": `${COME}ms`, "--pull": `${NEXT + 60}ms` } as CSSProperties}>
              <span className={styles.wad} data-wad aria-hidden>{[0, 1, 2].map((i) => <i key={i} style={{ backgroundImage: `url("${BACK}")` }} />)}</span>
              <PackTorn set={onePack(shelf, kinds[turn])} sign={signs[turn]} lit={litIn(packs[turn])} />
            </div>
          ) : laid === null
            ? <PackPile key={turn} bare={bare} onBare={toggleBare} choice={choice} isNew={isNew} cards={packs[turn]} onFilm={showFilm} onScene={scene} onDone={nextPack} onBack={(many, kept) => { floor.current?.lift(many); setPile((p) => p.filter((id) => !kept.some((i) => id === `${turn} ${i}`))); }} onInfo={(c, from) => { look(false); onInfo(c, from); }} onThrow={(all) => floor.current?.drop(all)} onKeep={keep} onLook={look} onLay={(seen, thrown) => { look(false); floor.current?.lift(thrown); setPile((p) => p.filter((id) => !id.startsWith(`${turn} `))); then(() => { setLaid(seen); setMood({ tier: 0, up: true }); playBook("deal"); }, "scale(.94)"); }}>{many && fastKey}</PackPile>
            : <><PackSpread key={turn} choice={choice} isNew={isNew} onThrow={(all) => floor.current?.drop(all)} onKeep={keep} cards={packs[turn]} seen={laid} last={turn === packs.length - 1} onFilm={showFilm} onScene={scene} onNext={nextPack} />{many && turn < packs.length - 1 && fastKey}</>}
          {/* On their way already, so that no card comes up empty. */}
          <div hidden>{packs.slice(turn, turn + 2).flat().map((c, i) => <span key={`${turn} ${i}`}><Small card={c} eager /><Small card={{ ...c, thumb: c.url }} eager /></span>)}</div>
        </div>
      )}
      {at === "all" && verdict && <PackResult resultRef={result} packs={packs} verdict={verdict} ball={ball} price={paid.price} sells={coins} item={item} cards={cards} types={(c) => (c.id ? world.types[c.id] ?? [] : [])} onInfo={onInfo} bag={bag && { left: bag.left, next: nextOut.length, onNext: fromBag }} cameFrom={bag ? bag.till ?? "bag" : gift ? "gift" : "book"} onMain={toMain} onBag={close} onShop={again} onAgain={another} another={shelf.price} onPulls={() => setSheet("pulls")} onVisit={visit} />}
      {film && <CardPlay card={film.card} play={film.play} place={film.place} from={film.from} onEnd={() => film.turn(true)} onDone={() => { film.turn(); /* Closed for good before the cards get the keys back, or they go nowhere. */ flushSync(() => setFilm(null)); setTimeout(() => ref.current?.querySelector<HTMLElement>("[data-pile]")?.focus({ preventScroll: true })); }} />}
      {sheet === "info" && <PackInfo set={set} cards={cards} rule={rule} more={more} onClose={shut} />}
      {sheet === "sleeves" && <SleeveTray cards={tray} isOn={(id) => said.get(id) !== false} onTurn={say} onInfo={onInfo} onClose={shutTray} />}
      {sheet === "pulls" && <TcgPulls inside onClose={shut} />}
      {/* Only as long as nothing is torn: from then on one sees all of it, and leaves from the results. */}
      {!sheet && (at === "box" || at === "tear") && <button className={styles.close} data-gone={!fresh || undefined} inert={!fresh} onClick={fresh && !gift ? again : close} aria-label={fresh && !gift ? "Back to the shop" : "Close"}>{fresh && !gift ? <ArrowLeft size={24} aria-hidden /> : <X size={24} aria-hidden />}</button>}
    </dialog>
  );
}
