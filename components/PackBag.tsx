"use client";

// The till of the shop: what is in the bag, how many of each, what it comes to, and paying. It stands where most of those packs are from, and one of their Pokémon minds it.
// What is paid for waits on the other side until it is opened.
import { Fragment, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Trash2, Undo2, X } from "lucide-react";
import { AT_ONCE, bag, bySet, cart, inBag, inWords, isBox, putIn, takeOut, together, type Bag } from "@/lib/bag";
import { playBook } from "@/lib/bookSounds";
import { insideOf, shortName } from "@/lib/bundles";
import { mascotsOf } from "@/lib/mascot";
import { bagOf, gameShop, genOf, lookOf, oldSprite } from "@/lib/shopGame";
import { feeOf, someFees } from "@/lib/shopFees";
import { CLEARED, type Till } from "@/lib/shopLines";
import { shopScene, type World } from "@/lib/shopPlace";
import { handover, talkOf, tillLine } from "@/lib/shopTalk";
import { costs, dollars, everyPack, money as tellsIn, RATE, showCard, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { cryUrl } from "@/lib/typeWorlds";
import type { Inside } from "./BagInside";
import BagRoom, { useBagRoom, withThings } from "./BagRoom";
import BagSort, { useBagOrder } from "./BagSort";
import BagStyle, { useBagStyle } from "./BagStyle";
import Counter from "./Counter";
import KeeperStyle, { useDrawn, useOwnKeeper } from "./KeeperStyle";
import GameBag from "./GameBag";
import PackPicture, { type Line } from "./PackPicture";
import { dots } from "./dots";
import { leave } from "./leave";
import Money from "./Money";
import { useBag, useCart } from "./PackMall";
import { atWork, shiftOf, type Shift } from "./PackShop";
import ShopDecor, { useDecor } from "./ShopDecor";
import Shopkeeper from "./Shopkeeper";
import OpenPacks, { isKit, readyToOpen } from "./OpenPacks";
import { playCry } from "./play/cries";
import { tcgView } from "./shelfMoves";
import { shopPress } from "./shopPress";
import type { SetBook } from "@/lib/setShelf";
import { skyOfSet } from "@/lib/weather";
import type { PickCard } from "./TcgParts";
import Weather from "./Weather";
import { pay, useMoney } from "./useWallet";
import looks from "./GameLook.module.css";
import shop from "./PackShop.module.css";
import pack from "./TcgPack.module.css";
import tools from "./BagStyle.module.css";
import styles from "./PackBag.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A set that is no longer there can't be had, but what was paid for stays where it is. In the app each pack has cards of its own, so each has its own line in the shop. */
const linesOf = (all: Bag, sets: SetFace[], apart: boolean): Line[] => bySet(all).flatMap(({ set: id, packs }) => {
  const set = sets.find((s) => s.id === id), every = set && everyPack(set), there = packs.filter((p) => p < (every?.packs.length ?? 0));
  if (!set || !every) return [];
  const boxes = [...new Set(packs.filter(isBox))].flatMap((nr): Line[] => { const b = set.boxes?.find((x) => x.id === nr); return b ? [{ key: `${id} ${nr}`, set, all: every, packs: packs.filter((p) => p === nr), name: set.name, what: `${shortName(b)}, ${insideOf(b)}`, box: b, price: b }] : []; });
  if (!there.length) return boxes;
  if (isKit(set)) return [{ key: id, set, all: every, packs: there, name: set.name.replace(/ \(.*/, "").replace("trainer", "Trainer"), what: "Two decks", kit: true, box: { picture: set.packs[0], look: set.looks?.[0] ?? null }, price: set }];
  const own = { name: set.name, price: set };
  return [...(apart && set.series === "tcgp" ? [...new Set(there)].map((k) => ({ key: `${id} ${k}`, set, all: every, packs: there.filter((p) => p === k), ...own })) : [{ key: id, set, all: every, packs: there, ...own }]), ...boxes];
});

/** What just happened at the till. Every time it does, `n` is another. */
interface Word { of: keyof Till; n: number }

/** What is said whatever one does: until the next thing happens (`n`), or as long as it takes. */
interface Said { line: string; n?: number }

/** Somebody from the set most of the packs are of: it talks about what one does. */
const plain = (_: number, auto?: string) => auto;
function Clerk({ drawn, set, world, shift, word, said, many, sum, missing }: { /** Its picture, given the one it has by itself. */ drawn: (look: number, auto?: string) => string | undefined; /** So many lie there, and what they come to. */ many: number; sum: number; set: SetFace; world: World; shift?: Shift; word: Word; said?: Said; /** So much is not there to pay with. */ missing?: string }) {
  const [tap, setTap] = useState({ at: -1, n: word.n }), tip = tap.n === word.n ? tap.at : -1;
  const tips = useMemo(() => {
    if (!shift) return [];
    const best = showCard(set, set.best[0]);
    let n = shift.seed;
    return talkOf({ id: shift.who.id, name: shift.who.name, type: world.types[shift.who.id]?.[0], mood: shift.mood, self: shift.self, ties: shift.ties, facts: { best: best.name, price: best.price ? costs(best) : undefined, set: { id: set.id, name: set.name, year: set.day.slice(0, 4), count: set.count } }, random: () => (n = (n * 7.13 + .37) % 1) }).tips;
  }, [shift, set, world]);
  if (!shift) return null;
  const of = missing && !["out", "empty"].includes(word.of) ? "short" : word.of, own = tips.filter((_, i) => i % 4 === 0);
  return <Shopkeeper who={shift.who} flies={!!world.fliers?.includes(shift.who.id)} mood={shift.mood} sprite={drawn(shift.who.look, oldSprite(gameShop(set.day), shift.who.look))} line={said && said.n === undefined ? said.line : tip >= 0 ? tips[tip % tips.length] : said?.n === word.n ? said.line : tillLine(shift.mood, of, word.n, { set: set.name, n: many > 1 ? many.toLocaleString("en-US") : undefined, sum: sum ? dollars(sum) : undefined, who: showCard(set, set.best[0]).name, x: missing }, own)} onTap={() => setTap({ at: tip + 1, n: word.n })} />;
}

export default function PackBag({ first: begin, sets, books, world, forms, every, onInfo, onInside, begun, onBook, onClose }: { /** The sets one has cards of. */ begun: SetBook[]; /** A binder, the sets, or the whole pull box. */ onInside: (of: Inside, book?: HTMLElement) => void; /** Every card there is, by its key. */ every: Map<string, ShownCard> | "failed" | null; /** To pay, or to open what is paid for: each has its own button. */ first: "pay" | "open"; sets: SetFace[]; books: SetBook[]; world: World; forms: Record<string, number>; onInfo: PickCard; /** The book of a set is wanted. */ onBook: (item: SetBook) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null), wanted = useCart(), owned = useBag(), money = useMoney();
  const lines = useMemo(() => linesOf(wanted, sets, true), [wanted, sets]), mine = useMemo(() => linesOf(owned, sets, false).reverse(), [owned, sets]);
  const many = lines.reduce((n, l) => n + l.packs.length, 0), sum = lines.reduce((n, l) => n + (l.price?.price ?? 0) * l.packs.length, 0), short = money === undefined ? 0 : Math.max(0, sum - money), ready = mine.reduce((n, l) => n + l.packs.length, 0);
  // Whoever pays and opens them at once is on the way through: afterwards it goes on where the checkout was opened.
  const [till, setTill] = useState<"shop" | "page" | undefined>(() => (begin !== "pay" ? undefined : tcgView.get() === "shop" ? "shop" : "page"));
  const [side, setSide] = useState(begin), [thanks, setThanks] = useState<string>();
  const [word, setWord] = useState<Word>(() => ({ of: begin === "pay" && inBag(cart.get()) ? "till" : begin === "open" && inBag(bag.get()) ? "ready" : "empty", n: Math.floor(Math.random() * 99) })), tell = (of: keyof Till) => setWord((w) => ({ of, n: w.n + 1 }));
  // Where it is: with the set most of them are of. It stays there until another has more, in the bag until the last of them is gone, and where nothing is left.
  const count = new Map<string, number>();
  for (const l of side === "pay" ? lines : mine) count.set(l.set.id, (count.get(l.set.id) ?? 0) + l.packs.length);
  const [whose, setWhose] = useState<string>(), most = [...count].reduce<[string, number] | undefined>((a, b) => (a && a[1] >= b[1] ? a : b), undefined), at = most && (side === "pay" ? (count.get(whose ?? "") ?? 0) < most[1] : !count.get(whose ?? "")) ? most[0] : whose;
  if (at !== whose) setWhose(at);
  const due = useMemo(() => sets.find((s) => s.id === at) ?? sets.filter((s) => s.opens && s.packs.length).reduce((a, b) => (b.day > a.day ? b : a)), [sets, at]);
  // That one is due; until it has been told and the place has changed, the one before is still there.
  const [duty, setDuty] = useState<{ id: string; shift?: Shift }>({ id: due.id }), [said, setSaid] = useState<Said>(), set = useMemo(() => sets.find((s) => s.id === duty.id) ?? due, [sets, duty.id, due]);
  // Who was picked is only for the bag: at the checkout there is always somebody from the packs, drawn as in the game of their time.
  const ownKeeper = useOwnKeeper(world.names), ownDrawing = useDrawn(), chosen = side === "open" ? ownKeeper : undefined, drawn = side === "open" ? ownDrawing : plain, order = useBagOrder();
  const sceneOf = useCallback((of: SetFace) => { const cards = of.best.map((r) => showCard(of, r)), keepers = mascotsOf(cards, 0, forms); return { cards, keepers: chosen ? [chosen] : keepers, keeper: keepers[0], view: shopScene(world, of, cards, keepers[0]) }; }, [world, forms, chosen]);
  const { view: usual, keeper } = useMemo(() => sceneOf(set), [sceneOf, set]), ownRoom = useBagRoom(world), room = side === "open" ? ownRoom : undefined, view = room?.place ?? usual, sky = room?.sky ?? skyOfSet(set.name, keeper && world.types[keeper.id]);
  // The place before stays under the new one until that is there.
  const [views, setViews] = useState([view]);
  if (view?.src !== views[views.length - 1]?.src) setViews([views[views.length - 1], view]);
  // The bag keeps the look it was opened with, whoever comes to mind it, unless another is picked.
  const game = gameShop(set.day), own = lookOf(set.day, set.series), picked = useBagStyle(), [kept, setKept] = useState(own), style = side === "pay" ? own : picked ?? bagOf(kept), decor = useDecor(genOf(set.day, set.best.flatMap((r) => (typeof r[3] === "number" ? r[3] : []))));
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const passing = useRef(false), turns = useRef(word.n), first = useRef(due);
  const shut = () => leave(ref.current, onClose), rows = () => [...list.current?.querySelectorAll<HTMLElement>("[data-line]") ?? []];
  // They are opened right here, over the till, and after that one is back at it.
  const [opened, setOpened] = useState<{ item: SetBook; packs: number[]; from: DOMRect[] }>();
  const open = (line: Line, n: number, el: HTMLElement) => { const packs = [...el.querySelectorAll<HTMLElement>("[data-at]:not([data-gone])")].sort((a, b) => Number(a.dataset.at) - Number(b.dataset.at)), item = books.find((b) => b.set.id === line.set.id); if (item) { setThanks(undefined); playBook("packUp"); setOpened({ item, packs: line.packs.slice(0, n), from: packs.map((p) => p.getBoundingClientRect()) }); /* They are on their way, and no longer lie in here as well. */ if (!still()) for (const p of packs.slice(0, n)) if (n >= line.packs.length || packs.length > 1) { p.style.opacity = "0"; away.current.push(p); } } };
  useEffect(() => {
    let gone = false;
    const { keepers, cards } = sceneOf(first.current);
    void shiftOf(keepers, cards).then((shift) => { if (gone || !shift) return; atWork(shift); setDuty((d) => (d.shift || d.id !== first.current.id ? d : { ...d, shift })); });
    return () => { gone = true; };
  }, [sceneOf]);
  /** The one that leaves walks off, and the place of the next opens up from where it stood. */
  const swap = useEffectEvent(async (next: SetFace, shift: Shift | undefined, off: () => boolean) => {
    const d = ref.current, here = d?.querySelector("button[aria-label$='minds the shop']"), was = duty.shift, calm = still() || !d, stays = !!was && was.who.look === shift?.who.look;
    if (!calm && !stays) await here?.parentElement?.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0, transform: `translateX(${-here.getBoundingClientRect().right - 40}px)` }], { duration: 340, easing: "cubic-bezier(.5, 0, .8, .5)", fill: "forwards" }).finished.catch(() => {});
    if (off()) return here?.parentElement?.getAnimations().forEach((a) => a.cancel());
    const change = () => flushSync(() => {
      if (shift) atWork(shift);
      passing.current = false;
      setDuty({ id: next.id, shift });
      setSaid(stays || !shift || !was ? undefined : { n: word.n, line: handover("come", shift.mood, turns.current++, { me: shift.who.name, was: was.who.name, set: next.name }, [was.who.id, shift.who.id]) });
    });
    const cry = () => { if (shift && was && !stays) playCry(cryUrl(`/${shift.who.look}.png`, shift.who.id)); };
    if (calm || !document.startViewTransition) { change(); return cry(); }
    const root = document.documentElement, b = here?.getBoundingClientRect();
    root.dataset.shift = "";
    root.style.setProperty("--shift-at", b ? `${b.left + b.width / 2}px ${b.top + b.height / 2}px` : "50% 50%");
    playBook("slide");
    const roll = document.startViewTransition(change);
    roll.ready.then(() => setTimeout(cry, 260), () => {});
    await roll.finished.catch(() => {});
    delete root.dataset.shift;
    root.style.removeProperty("--shift-at");
  });
  const tellNext = useEffectEvent((next: SetFace, shift?: Shift) => {
    const now = duty.shift;
    if (!now || !shift || now.who.look === shift.who.look) return false;
    passing.current = true;
    setSaid({ line: handover("go", now.mood, turns.current++, { me: now.who.name, next: shift.who.name, set: next.name }, [now.who.id, shift.who.id]) });
    return true;
  });
  /** Before it came to that, the one that was there had the most again. */
  const stays = useEffectEvent(() => { if (!passing.current) return; passing.current = false; if (duty.shift) setSaid({ n: word.n, line: handover("stay", duty.shift.mood, turns.current++, { me: duty.shift.who.name, set: set.name }) }); });
  const thanked = useEffectEvent(() => word.of === "paid");
  const busy = !!opened;
  useEffect(() => {
    if (busy) return;
    if (due.id === duty.id) return stays();
    let gone = false, timer: ReturnType<typeof setTimeout>;
    const off = () => gone, wait = (ms: number) => new Promise<void>((done) => { timer = setTimeout(done, ms); }), { keepers, cards, view: next } = sceneOf(due);
    // Who comes and where that is are there before anybody is told. A word of thanks is heard out first.
    const place = new Promise<void>((done) => { if (!next) return done(); const img = new Image(); img.referrerPolicy = "no-referrer"; img.onload = img.onerror = () => done(); img.src = next.src; setTimeout(done, 2500); });
    void (async () => {
      const [shift] = await Promise.all([shiftOf(keepers, cards).catch(() => undefined), place, wait(thanked() ? 1900 : 420)]);
      if (gone) return;
      if (tellNext(due, shift)) await wait(1700);
      if (!gone) await swap(due, shift, off);
    })();
    return () => { gone = true; clearTimeout(timer); };
  }, [due, duty.id, busy, sceneOf]);
  // Another was picked, or none any more: this one leaves, and that one comes.
  const wasChosen = useRef(chosen);
  useEffect(() => {
    if (wasChosen.current === chosen) return;
    wasChosen.current = chosen;
    let gone = false;
    const { keepers, cards } = sceneOf(set);
    void shiftOf(keepers, cards).then((shift) => { if (!gone && shift) void swap(set, shift, () => gone); });
    return () => { gone = true; };
  }, [chosen, sceneOf, set]);
  const ownSets = mine.map((l) => l.set.id).join();
  useEffect(() => { if (side === "open") for (const id of ownSets.split(",").slice(0, 8)) { const item = books.find((b) => b.set.id === id); if (item) readyToOpen(item); } }, [side, ownSets, books]);
  const away = useRef<HTMLElement[]>([]), home = useCallback(() => { away.current.forEach((p) => { p.style.opacity = ""; }); away.current = []; }, []);
  const failed = useCallback(() => { home(); setOpened(undefined); setWord((w) => ({ of: "stuck", n: w.n + 1 })); }, [home]);
  /** Its window grows or shrinks to what is in it after `change`. */
  const fit = (change: () => void) => {
    const box = ref.current?.querySelector<HTMLElement>("[data-window]"), was = box?.offsetHeight ?? 0;
    flushSync(change);
    const now = box?.offsetHeight ?? 0;
    if (box && !still() && Math.abs(now - was) > 2) box.animate([{ height: `${was}px` }, { height: `${now}px` }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" });
  };
  /** The packs in the picture of a line fly to whoever minds the shop. */
  const giveBack = (row: HTMLElement, delay = 0) => {
    const art = (row.querySelector<HTMLElement>("[data-packs-of] > span") ?? (delay ? null : ref.current!.querySelector<HTMLElement>("[data-show] [data-packs-of] > span"))), goal = ref.current!.querySelector("button[aria-label$='minds the shop']")?.getBoundingClientRect();
    if (art && goal) {
      const b = art.getBoundingClientRect(), fly = art.parentElement!.cloneNode(true) as HTMLElement;
      fly.dataset.fly = "";
      fly.dataset.bare = "";
      fly.style.cssText += `;position:fixed;z-index:20;inset:auto;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height + 7}px;pointer-events:none;background:none`;
      ref.current!.append(fly);
      art.style.visibility = "hidden";
      const x = goal.left + goal.width / 2 - b.left - b.width / 2, y = goal.top + goal.height * .55 - b.top - b.height / 2;
      void fly.animate([{ transform: "none", easing: "cubic-bezier(.3, 0, .6, 1)" }, { transform: `translate(${x * .45}px, ${Math.min(y * .3, 0) - 46}px) rotate(-7deg)`, offset: .45, easing: "cubic-bezier(.4, 0, .7, 1)" }, { transform: `translate(${x}px, ${y}px) rotate(-16deg) scale(.34)` }], { duration: 460, delay, fill: "both" }).finished.catch(() => {}).then(() => fly.remove());
    }
  };
  /** All that was put back at once, for whoever did not mean it. */
  const [cleared, setCleared] = useState<{ bag: Bag; from: typeof cart }>();
  const clear = async (from: typeof cart) => {
    const all = rows();
    if (all.some((r) => r.inert)) return;
    playBook("packDown");
    const gone = () => { setCleared({ bag: from.get(), from }); from.set({}); setWord({ of: "empty", n: word.n + 1 }); if (duty.shift) setSaid({ n: word.n + 1, line: CLEARED[duty.shift.mood][word.n % 2] }); };
    if (still()) return flushSync(gone);
    await Promise.all(all.map((r, i) => { const delay = Math.min(i, 7) * 60; r.inert = true; if (i < 8) giveBack(r, delay); return r.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-24px)" }], { duration: 240, delay: delay + 60, easing: "ease-in", fill: "forwards" }).finished.catch(() => {}); }));
    fit(gone);
  };
  const undo = () => { if (!cleared) return; playBook("packUp"); fit(() => { cleared.from.set(together(cleared.from.get(), cleared.bag)); setCleared(undefined); tell(side === "pay" ? "till" : "ready"); }); };
  /** Its packs go back to whoever minds the shop, and the line closes up behind them. */
  const drop = async (line: Line, from: typeof cart) => {
    const off = rows().find((r) => r.dataset.line === line.key), last = rows().length < 2, gone = () => { from.set(takeOut(from.get(), line.set.id, line.packs)); tell(last ? "empty" : "out"); };
    if (off?.inert) return;
    playBook("packDown");
    if (still() || !off) return flushSync(gone);
    off.inert = true;
    giveBack(off);
    if (last) { await off.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in", fill: "forwards" }).finished.catch(() => {}); return fit(gone); }
    off.style.overflow = "hidden";
    const s = getComputedStyle(off);
    await off.animate([{ height: `${off.offsetHeight}px`, paddingBlock: s.paddingTop, opacity: 1 }, { opacity: 0, offset: .5 }, { height: "0px", paddingBlock: "0px", opacity: 0 }], { duration: 340, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).finished.catch(() => {});
    flushSync(gone);
  };
  const less = (line: Line, n = 1) => { playBook("packDown"); cart.set(takeOut(cart.get(), line.set.id, line.packs.slice(-n))); tell("less"); };
  const more = (line: Line, n = 1) => {
    playBook("packUp");
    let b = cart.get(), last = line.packs[line.packs.length - 1];
    // Of a set with several designs one of each in turn.
    for (let i = 0; i < n; i++) { if (!line.box && line.set.series !== "tcgp") last = (last + 1) % line.all.packs.length; b = putIn(b, line.set.id, last); }
    cart.set(b);
    tell("more");
  };
  const setTo = (line: Line, n: number) => (n > line.packs.length ? more(line, n - line.packs.length) : less(line, line.packs.length - n));
  const kitAt = (id: string) => sets.some((s) => s.id === id && isKit(s));
  const paying = useRef(false), [fees] = useState(() => someFees(3));
  const buy = () => {
    if (!many || short || paying.current) return;
    paying.current = true;
    const these = lines.reduce<Bag>((b, l) => l.packs.reduce((x, p) => putIn(x, l.set.id, p), b), {});
    if (money !== undefined) pay(sum);
    bag.set(together(bag.get(), these));
    playBook("pocket");
    // The window turns into the bag, and each of them goes to where it lies in there.
    const fly = still() ? [] : rows().slice(0, 8).flatMap((li) => {
      const line = lines.find((l) => l.key === li.dataset.line), art = li.querySelector<HTMLElement>("[data-packs-of] > span"), front = art?.querySelector("[data-at='0']")?.getBoundingClientRect();
      if (!line || !art || !front) return [];
      const r = art.getBoundingClientRect(), copy = art.parentElement!.cloneNode(true) as HTMLElement;
      copy.dataset.fly = copy.dataset.bare = "";
      copy.style.cssText += `;position:fixed;z-index:20;inset:auto;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height + 7}px;pointer-events:none;background:none;transform-origin:${front.left - r.left + front.width / 2}px ${front.top - r.top + front.height / 2}px`;
      ref.current!.append(copy);
      return [{ copy, front, key: line.box ? line.key : line.set.id }];
    });
    paying.current = false;
    fit(() => {
      cart.set(lines.reduce((b, l) => takeOut(b, l.set.id, l.packs), cart.get()));
      setThanks(`${money !== undefined ? `You paid ${dollars(sum)} and put` : "You put"} ${inWords(these, kitAt)} into your bag.`);
      setKept(own);
      setSide("open");
      tell("paid");
    });
    if (!fly.length) return;
    // Where they lie once everything has settled: the window still grows, and the list still comes in.
    const box = ref.current!.querySelector<HTMLElement>("[data-window]")!, moves = box.getAnimations({ subtree: true }).flatMap((m) => { const end = Number(m.effect?.getComputedTiming().endTime); return Number.isFinite(end) ? [{ m, was: m.currentTime, end }] : []; });
    for (const { m, end } of moves) m.currentTime = end;
    const big = box.querySelector<HTMLElement>("[data-show] [data-packs-of]"), frame = list.current?.getBoundingClientRect(), to = fly.map(({ key }) => {
      const li = rows().find((r) => r.dataset.line === key), art = li?.querySelector("[aria-current]") ? big : li?.querySelector<HTMLElement>("[data-packs-of]"), pack = art?.querySelector("[data-at='0']"), at = (pack ?? li)?.getBoundingClientRect();
      const seen = !!at && !!frame && (art === big || (at.top >= frame.top - 4 && at.bottom <= frame.bottom + 4));
      return at && { art: pack && seen ? art : undefined, x: pack ? at.left + at.width / 2 : at.left + 40, y: seen || !frame ? at.top + at.height / 2 : frame.bottom - 20, wide: pack && seen ? at.width : 16 };
    });
    for (const { m, was } of moves) m.currentTime = was;
    fly.forEach(({ copy, front }, i) => {
      const goal = to[i];
      if (!goal) return copy.remove();
      const { art, x, y, wide } = goal, there = `translate(${x - front.left - front.width / 2}px, ${y - front.top - front.height / 2}px) scale(${wide / front.width})`;
      if (art) art.style.opacity = "0";
      // What lands in its place is there before the one that flew is gone; where there is no picture it goes in and is seen no more.
      void copy.animate([{ transform: "none" }, { transform: there, opacity: art ? 1 : 0 }], { duration: 480, delay: i * 40, easing: "cubic-bezier(.45, .05, .15, 1)", fill: "both" }).finished.catch(() => {}).then(() => {
        if (art) art.style.opacity = "";
        return copy.animate([{ opacity: art ? 1 : 0 }, { opacity: 0 }], { duration: 110, fill: "both" }).finished.catch(() => {});
      }).then(() => copy.remove());
    });
  };
  /** What changes opens up in a circle from there. */
  const reveal = (from: HTMLElement, change: () => void) => {
    if (still() || !document.startViewTransition) return change();
    const root = document.documentElement, b = from.getBoundingClientRect();
    root.dataset.shift = "";
    root.style.setProperty("--shift-at", `${b.left + b.width / 2}px ${b.top + b.height / 2}px`);
    void document.startViewTransition(() => flushSync(change)).finished.catch(() => {}).then(() => { delete root.dataset.shift; root.style.removeProperty("--shift-at"); });
  };
  const head = (from: typeof cart, name: string, of: number) => of > 1 && <div className={styles.head}><span>{name}</span><button data-press="back" onClick={() => void clear(from)}><Trash2 size={17} strokeWidth={2.6} aria-hidden />Clear all</button></div>;
  const none = (from: typeof cart, text: string) => <div className={styles.none}>{cleared?.from === from ? <><p>All back on the shelves.</p><button data-press="go" onClick={undo}><Undo2 size={18} strokeWidth={2.6} aria-hidden />Undo</button></> : <p>{text}</p>}</div>;
  const row = (name: string, is: ReactNode, what?: string) => <div data-row={what}><dt>{name}</dt><dd><span key={many}>{is}</span></dd></div>;
  /** With nothing to pay it is struck out. */
  const rate = tellsIn.told === "game" ? RATE : 1;
  const off = (n: number) => (money === undefined ? <s>{dollars(n)}</s> : dollars(n));
  return (<>
    <dialog ref={ref} className={`${pack.desk} ${looks.look} ${dots.variable} ${styles.desk}`} data-for={side} data-at="shop" data-look={style.look} data-dots={style.era === "now" ? undefined : style.era} aria-label={side === "pay" ? "Checkout" : "Bag"} onClickCapture={(e) => shopPress(e.target, set, { go: shop.go })} onCancel={(e) => { e.preventDefault(); shut(); }}>
      <div className={pack.scene} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {views.map((v) => v && <img key={v.src} src={v.src} data-map={v.map && ""} style={v.map && ({ "--w": v.map.w, "--h": v.map.h } as CSSProperties)} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} alt="" referrerPolicy="no-referrer" />)}
        {view?.map?.tint && <em style={{ backgroundColor: view.map.tint }} />}
        {!opened && sky !== "none" && <Weather key={set.id} sky={sky} era={style.era} hush={false} soon={[]} />}
      </div>
      <div className={shop.shop} data-era={game.era} data-game={game.code || undefined}>
        <header className={shop.sign}>
          <h2>{side === "pay" ? "Checkout" : "Bag"}</h2>
          {money !== undefined && <p className={shop.purse} aria-label="Your money"><Money of={money} short /></p>}
          {side === "open" && <div className={tools.tools}><KeeperStyle names={world.names ?? []} here={duty.shift?.who} auto={duty.shift && oldSprite(game, duty.shift.who.look)} /><BagStyle look={style.look} reveal={reveal} /><BagRoom world={world} decor={decor} /></div>}
          <button data-press="back" onClick={shut} aria-label="Close"><X size={24} aria-hidden /></button>
        </header>
        <i className={shop.plank} data-ledge="0" aria-hidden /><ShopDecor decor={withThings(decor, room?.things)} at="ground" />
        <div className={`${shop.floor} ${styles.floor}`}>
          <div data-window data-side={side} className={styles.window}>
            <div key={side} className={styles.side}>
              {side === "pay" ? (lines.length ? <>
                {head(cart, "To pay for", lines.length)}
                <ul ref={list} className={styles.lines}>{lines.map((l) => (
                  <li key={l.key} data-line={l.key}>
                    <PackPicture line={l} />
                    <div className={styles.what}><h3>{l.name}</h3>{l.what && <p>{l.what}</p>}{!!l.price?.price && <p>{costs(l.price)} each</p>}</div>
                    <div className={styles.count} role="group" aria-label={`How many of ${l.name}${l.what ? `, ${l.what}` : ""}`}>
                      <Counter value={l.packs.length} onChange={(n) => setTo(l, n)} drop={() => void drop(l, cart)} />
                    </div>
                    <b><span key={l.packs.length}>{l.price?.price ? dollars(l.price.price * l.packs.length) : ""}</span></b>
                    <button className={styles.out} data-press="back" onClick={() => void drop(l, cart)} aria-label={`Take ${l.name} out`} title="Take it out"><Trash2 size={20} strokeWidth={2.5} aria-hidden /></button>
                  </li>
                ))}</ul>
                <dl className={styles.order} aria-label="Your order">
                  {row(inWords(wanted, kitAt), off(sum))}
                  {money === undefined ? fees.map((f) => <Fragment key={f.name}>{row(f.name, off(feeOf(f, sum, rate)))}</Fragment>) : row("Delivery by Delibird", "Free")}
                  {row("Total", money === undefined ? <>{off(fees.reduce((n, f) => n + feeOf(f, sum, rate), sum))} Free</> : dollars(sum), "total")}
                  {money !== undefined && (short ? row("You need", `${dollars(short)} more`, "short") : row("You keep", dollars(money - sum)))}
                </dl>
              </> : none(cart, "Nothing to pay for yet. Add packs and boxes from the shelves, and check out with all of them here."))
                : <GameBag lines={mine} list={list} look={style.look} order={order} every={every} onCard={onInfo} onInside={onInside} begun={begun} news={thanks ?? (cleared?.from === bag ? "Everything went back to the shop." : undefined)} onNews={() => setThanks(undefined)} undo={cleared?.from === bag && !mine.length ? undo : undefined}
                  most={AT_ONCE} onOpen={open} onToss={money === undefined ? (l) => void drop(l, bag) : undefined} onClose={shut} />}
            </div>
          </div>
        </div>
        <Clerk key={duty.shift?.who.look ?? set.id} drawn={drawn} set={set} world={world} shift={duty.shift} word={word} said={said} many={side === "pay" ? many : ready} sum={side === "pay" ? sum : 0} missing={side === "pay" && short ? dollars(short) : undefined} />
        <footer className={shop.counter}>
          <button className={`${shop.info} ${styles.back}`} data-press="back" onClick={shut}><ArrowLeft size={21} aria-hidden /><span>{begin === "pay" ? "Keep shopping" : "Back to the cards"}</span><span>{begin === "pay" ? "Shop" : "Back"}</span></button>
          {side === "open" && <BagSort className={shop.info} />}
          {side === "open" && money === undefined && <button disabled={!mine.length} className={`${shop.info} ${styles.all}`} data-press="back" onClick={() => void clear(bag)} aria-label="Clear all"><Trash2 size={19} strokeWidth={2.5} aria-hidden /><span>Clear all</span></button>}
          {side === "pay" && many > 0 && <button className={shop.go} disabled={short > 0} onClick={buy}>{short ? "Not enough money" : money === undefined ? "Check out for free" : `Pay ${dollars(sum)}`}</button>}
        </footer>
      </div>
    </dialog>
    {opened && <OpenPacks item={opened.item} packs={opened.packs} world={world} forms={forms} onTorn={(packs) => bag.set(takeOut(bag.get(), opened.item.set.id, packs))} onInfo={(c, from) => onInfo([{ ...c, opening: true }], 0, from)} onFail={failed}
      bag={{ next: mine.find((l) => l.set.id === opened.item.set.id && !l.box)?.packs ?? [], left: ready, from: opened.from, place: room?.place, sky: room?.sky, till }} onBook={() => { onClose(); onBook(opened.item); }} onClose={() => { home(); setOpened(undefined); setTill(undefined); tell(inBag(bag.get()) < opened.packs.length + ready || !ready ? "back" : "ready"); }} />}
  </>);
}
