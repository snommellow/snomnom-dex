"use client";

// The till of the shop: what is in the bag, how many of each, what it comes to, and paying. It stands where most of those packs are from, and one of their Pokémon minds it.
// What is paid for waits on the other side until it is opened.
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Check, Minus, Plus, Trash2, X } from "lucide-react";
import { AT_ONCE, bag, bySet, cart, inBag, putIn, takeOut, together, type Bag } from "@/lib/bag";
import { playBook } from "@/lib/bookSounds";
import { mascotsOf } from "@/lib/mascot";
import { gameShop, genOf, lookOf, oldSprite } from "@/lib/shopGame";
import { feeOf, someFees } from "@/lib/shopFees";
import { TILL, type Till } from "@/lib/shopLines";
import { shopScene, type World } from "@/lib/shopPlace";
import { talkOf } from "@/lib/shopTalk";
import { costs, dollars, everyPack, showCard, type SetFace } from "@/lib/tcgSets";
import { dots } from "./dots";
import { leave } from "./leave";
import Money from "./Money";
import { useBag, useCart } from "./PackMall";
import { atWork, shiftOf, type Shift } from "./PackShop";
import ShopDecor, { useDecor } from "./ShopDecor";
import Shopkeeper from "./Shopkeeper";
import { shopPress } from "./shopPress";
import { Place } from "./TcgCover";
import { onePack, Pack } from "./TcgParts";
import { pay, useMoney } from "./useWallet";
import looks from "./GameLook.module.css";
import shop from "./PackShop.module.css";
import pack from "./TcgPack.module.css";
import styles from "./PackBag.module.css";

/** So many of one line. */
const MOST = 99;
interface Line { key: string; set: SetFace; all: SetFace; packs: number[] }
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A set that is no longer there can't be had, but what was paid for stays where it is. In the app each pack has cards of its own, so each has its own line in the shop. */
const linesOf = (all: Bag, sets: SetFace[], apart: boolean): Line[] => bySet(all).flatMap(({ set: id, packs }) => {
  const set = sets.find((s) => s.id === id), every = set && everyPack(set), there = packs.filter((p) => p < (every?.packs.length ?? 0));
  if (!set || !every || !there.length) return [];
  return apart && set.series === "tcgp" ? [...new Set(there)].map((k) => ({ key: `${id} ${k}`, set, all: every, packs: there.filter((p) => p === k) })) : [{ key: id, set, all: every, packs: there }];
});

/** One of the packs in a picture: in front, or to its right or left. */
interface Seen { id: number; k: number; at: number; gone?: boolean }
/** Which are seen of these, up to three, every design before a second of the same. Those that stay keep their place, and one that is gone is kept to go back behind the front one. */
function seenOf(was: Seen[], packs: number[]): Seen[] {
  const left = [...packs], all = was.map((s) => { const n = s.gone ? -1 : left.indexOf(s.k); if (n >= 0) left.splice(n, 1); return n >= 0 ? s : { ...s, gone: true }; });
  let id = Math.max(0, ...was.map((s) => s.id));
  for (let at = 0; at < 3 && left.length; at++) {
    if (all.some((s) => s.at === at && !s.gone)) continue;
    const other = left.findIndex((k) => !all.some((s) => !s.gone && s.k === k)), [k] = left.splice(Math.max(0, other), 1);
    all.push({ id: ++id, k, at });
  }
  return all.filter((s) => !s.gone || !all.some((o) => o.gone && o.at === s.at && o.id > s.id));
}
/** Its packs, in front of the place they are about. */
function Picture({ line }: { line: Line }) {
  const now = line.packs.join(), [seen, setSeen] = useState(() => ({ of: now, all: seenOf([], line.packs) }));
  if (seen.of !== now) setSeen({ of: now, all: seenOf(seen.all, line.packs) });
  return <span data-packs-of className={styles.picture} style={{ background: line.all.looks?.[line.packs[0]]?.color ?? "#2b62c9" }} aria-hidden><i><Place view={line.set.view} /></i><span>{seen.all.map((s) => <span key={s.id} data-at={s.at} data-gone={s.gone}><Pack set={onePack(line.all, s.k)} eager /></span>)}</span></span>;
}

/** What just happened at the till. Every time it does, `n` is another. */
interface Word { of: keyof Till; n: number }

/** Somebody from the set most of the packs are of: it comes in as soon as it is known who, and talks about what one does. */
function Clerk({ set, world, forms, word, missing }: { set: SetFace; world: World; forms: Record<string, number>; word: Word; /** So much is not there to pay with. */ missing?: string }) {
  const [shift, setShift] = useState<Shift>(), [tap, setTap] = useState({ at: -1, n: word.n }), tip = tap.n === word.n ? tap.at : -1, first = useRef({ set, forms });
  useEffect(() => {
    let gone = false;
    const { set: of, forms: looksOf } = first.current, cards = of.best.map((r) => showCard(of, r));
    void shiftOf(mascotsOf(cards, 0, looksOf), cards).then((s) => { if (gone || !s) return; atWork(s); setShift(s); });
    return () => { gone = true; };
  }, []);
  const tips = useMemo(() => {
    if (!shift) return [];
    const best = showCard(set, set.best[0]);
    let n = shift.seed;
    return talkOf({ id: shift.who.id, name: shift.who.name, type: world.types[shift.who.id]?.[0], mood: shift.mood, self: shift.self, ties: shift.ties, facts: { best: best.name, price: best.price ? costs(best) : undefined, set: { id: set.id, name: set.name, year: set.day.slice(0, 4), count: set.count } }, random: () => (n = (n * 7.13 + .37) % 1) }).tips;
  }, [shift, set, world]);
  if (!shift) return null;
  const say = TILL[shift.mood][missing && word.of !== "out" && word.of !== "empty" ? "short" : word.of];
  return <Shopkeeper who={shift.who} flies={!!world.fliers?.includes(shift.who.id)} mood={shift.mood} sprite={oldSprite(gameShop(set.day), shift.who.look)} line={tip >= 0 ? tips[tip % tips.length] : say[word.n % say.length].replace("{x}", missing ?? "")} onTap={() => setTap({ at: tip + 1, n: word.n })} />;
}

/** `onOpen` lays those packs in one's hand; they are gone from here once they are torn. */
export default function PackBag({ sets, world, forms, onOpen, onClose }: { sets: SetFace[]; world: World; forms: Record<string, number>; onOpen: (set: SetFace, packs: number[], onTorn: () => void) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null), wanted = useCart(), owned = useBag(), money = useMoney();
  const lines = useMemo(() => linesOf(wanted, sets, true), [wanted, sets]), mine = useMemo(() => linesOf(owned, sets, false).reverse(), [owned, sets]);
  const many = lines.reduce((n, l) => n + l.packs.length, 0), sum = lines.reduce((n, l) => n + (l.set.price ?? 0) * l.packs.length, 0), short = money === undefined ? 0 : Math.max(0, sum - money), ready = mine.reduce((n, l) => n + l.packs.length, 0);
  const [side, setSide] = useState<"pay" | "open">(() => (!inBag(cart.get()) && inBag(bag.get()) ? "open" : "pay")), [thanks, setThanks] = useState<string>();
  const [word, setWord] = useState<Word>(() => ({ of: inBag(cart.get()) ? "till" : inBag(bag.get()) ? "ready" : "empty", n: Math.floor(Math.random() * 9) })), tell = (of: keyof Till) => setWord((w) => ({ of, n: w.n + 1 }));
  // Where it is: with the set most of them are of. It stays there until another has more, and where nothing is left.
  const count = new Map<string, number>();
  for (const l of side === "pay" ? lines : mine) count.set(l.set.id, (count.get(l.set.id) ?? 0) + l.packs.length);
  const [whose, setWhose] = useState<string>(), most = [...count].reduce<[string, number] | undefined>((a, b) => (a && a[1] >= b[1] ? a : b), undefined), at = most && (count.get(whose ?? "") ?? 0) < most[1] ? most[0] : whose;
  if (at !== whose) setWhose(at);
  const set = useMemo(() => sets.find((s) => s.id === at) ?? sets.filter((s) => s.opens && s.packs.length).reduce((a, b) => (b.day > a.day ? b : a)), [sets, at]);
  const view = useMemo(() => { const cards = set.best.map((r) => showCard(set, r)); return shopScene(world, set, cards, mascotsOf(cards, 0, forms)[0]); }, [set, world, forms]);
  // The place before stays under the new one until that is there.
  const [views, setViews] = useState([view]);
  if (view?.src !== views[views.length - 1]?.src) setViews([views[views.length - 1], view]);
  const game = gameShop(set.day), style = lookOf(set.day, set.series), decor = useDecor(genOf(set.day, set.best.flatMap((r) => (typeof r[3] === "number" ? r[3] : []))));
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const shut = () => leave(ref.current, onClose), rows = () => [...list.current?.children ?? []] as HTMLElement[];
  const open = (of: SetFace, packs: number[]) => leave(ref.current, () => { onClose(); onOpen(of, packs, () => bag.set(takeOut(bag.get(), of.id, packs))); });
  const turn = (to: "pay" | "open") => { if (to === side) return; setThanks(undefined); setSide(to); tell(to === "pay" ? (many ? "till" : "empty") : ready ? "ready" : "empty"); };
  /** It goes, and the others close up to where it was. */
  const drop = async (line: Line, from: typeof cart) => {
    playBook("packDown");
    const off = rows().find((r) => r.dataset.line === line.key), last = rows().length < 2, gone = () => flushSync(() => { from.set(takeOut(from.get(), line.set.id, line.packs)); tell(last ? "empty" : "out"); });
    if (still() || !off) return gone();
    off.inert = true;
    await off.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-28px)" }], { duration: 150, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    const was = new Map(rows().map((r) => [r.dataset.line, r.getBoundingClientRect().top]));
    gone();
    for (const r of rows()) { const y = (was.get(r.dataset.line) ?? 0) - r.getBoundingClientRect().top; if (y) r.animate([{ transform: `translateY(${y}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(.2, .8, .3, 1)" }); }
  };
  const less = (line: Line) => { if (line.packs.length < 2) return void drop(line, cart); playBook("packDown"); cart.set(takeOut(cart.get(), line.set.id, line.packs.slice(-1))); tell("less"); };
  const more = (line: Line) => { playBook("packUp"); const last = line.packs[line.packs.length - 1]; cart.set(putIn(cart.get(), line.set.id, line.set.series === "tcgp" ? last : (last + 1) % line.all.packs.length)); tell("more"); };
  const paying = useRef(false), [fees] = useState(() => someFees(3));
  const buy = async () => {
    if (!many || short || paying.current) return;
    paying.current = true;
    const these = lines.reduce<Bag>((b, l) => l.packs.reduce((x, p) => putIn(x, l.set.id, p), b), {});
    if (money !== undefined) pay(sum);
    bag.set(together(bag.get(), these));
    playBook("pocket");
    // The packs go over to the other side, and then so does one.
    const goal = ref.current?.querySelector<HTMLElement>("[data-to='open']")?.getBoundingClientRect();
    if (goal && !still()) await Promise.all([...ref.current!.querySelectorAll<HTMLElement>("[data-line] [data-packs-of]")].slice(0, 8).map((el, i) => {
      const from = el.getBoundingClientRect(), fly = el.cloneNode(true) as HTMLElement;
      fly.dataset.fly = "";
      fly.style.cssText = `position:fixed;z-index:20;inset:auto;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;pointer-events:none`;
      ref.current!.append(fly);
      el.style.visibility = "hidden";
      return fly.animate([{ transform: "none" }, { transform: `translate(${goal.left + goal.width / 2 - from.left - from.width / 2}px, ${goal.top + goal.height / 2 - from.top - from.height / 2}px) scale(.3)`, opacity: .9, offset: .94 }, { opacity: 0 }], { duration: 400, delay: i * 40, easing: "cubic-bezier(.5, 0, .3, 1)", fill: "forwards" }).finished.catch(() => {}).then(() => fly.remove());
    }));
    paying.current = false;
    flushSync(() => {
      cart.set(lines.reduce((b, l) => takeOut(b, l.set.id, l.packs), cart.get()));
      setThanks(`${many} ${many === 1 ? "pack" : "packs"}${money !== undefined ? ` for ${dollars(sum)}` : ""}`);
      setSide("open");
      tell("paid");
    });
  };
  const tab = (to: "pay" | "open", name: string, n: number) => <button data-press="swap" data-to={to} aria-pressed={side === to} onClick={() => turn(to)}>{name}{n > 0 && ` (${n.toLocaleString("en-US")})`}</button>;
  const row = (name: string, is: ReactNode, what?: string) => <div data-row={what}><dt>{name}</dt><dd>{is}</dd></div>;
  /** With nothing to pay it is struck out. */
  const off = (n: number) => (money === undefined ? <s>{dollars(n)}</s> : dollars(n));
  return (
    <dialog ref={ref} className={`${pack.desk} ${looks.look} ${dots.variable} ${styles.desk}`} data-at="shop" data-look={style.look} data-dots={style.era === "now" ? undefined : style.era} aria-label="Your bag" onClickCapture={(e) => shopPress(e.target, set, { go: shop.go })} onCancel={(e) => { e.preventDefault(); shut(); }}>
      <div className={pack.scene} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {views.map((v) => v && <img key={v.src} src={v.src} data-map={v.map && ""} style={v.map && ({ "--w": v.map.w, "--h": v.map.h } as CSSProperties)} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} alt="" referrerPolicy="no-referrer" />)}
      </div>
      <div className={shop.shop} data-era={game.era} data-game={game.code || undefined}>
        <header className={shop.sign}>
          <h2>{side === "pay" ? "Checkout" : "Your packs"}</h2>
          {money !== undefined && <p className={shop.purse} aria-label="Your money"><Money of={money} short /></p>}
          <button data-press="back" onClick={shut} aria-label="Close"><X size={24} aria-hidden /></button>
        </header>
        <i className={shop.plank} data-ledge="0" aria-hidden /><ShopDecor decor={decor} at="ground" />
        <div className={`${shop.floor} ${styles.floor}`}>
          <div className={styles.window}>
            <div key={side} className={styles.side}>
              {side === "open" && thanks && <p className={styles.thanks} role="status"><Check size={20} strokeWidth={3.4} aria-hidden />{thanks}, paid</p>}
              {side === "pay" ? (lines.length ? <>
                <ul ref={list} className={styles.lines}>{lines.map((l) => (
                  <li key={l.key} data-line={l.key}>
                    <Picture line={l} />
                    <div className={styles.what}><h3>{l.set.name}</h3>{!!l.set.price && <p>{costs(l.set)} each</p>}</div>
                    <div className={styles.count} role="group" aria-label={`How many of ${l.set.name}`}>
                      <button data-press="less" onClick={() => less(l)} aria-label={l.packs.length > 1 ? "One less" : "Take it out"}><Minus size={18} strokeWidth={3} aria-hidden /></button>
                      <output>{l.packs.length}</output>
                      <button data-press="tick" onClick={() => more(l)} disabled={l.packs.length >= MOST} aria-label="One more"><Plus size={18} strokeWidth={3} aria-hidden /></button>
                    </div>
                    <b>{l.set.price ? dollars(l.set.price * l.packs.length) : ""}</b>
                    <button className={styles.out} data-press="back" onClick={() => void drop(l, cart)} aria-label={`Take ${l.set.name} out`} title="Take it out"><Trash2 size={20} strokeWidth={2.5} aria-hidden /></button>
                  </li>
                ))}</ul>
                <dl className={styles.order} aria-label="Your order">
                  {row(`${many} ${many === 1 ? "pack" : "packs"}`, off(sum))}
                  {money === undefined ? fees.map((f) => <Fragment key={f.name}>{row(f.name, off(feeOf(f, sum)))}</Fragment>) : row("Delivery by Delibird", "Free")}
                  {row("Total", money === undefined ? <>{off(fees.reduce((n, f) => n + feeOf(f, sum), sum))} Free</> : dollars(sum), "total")}
                  {money !== undefined && (short ? row("You need", `${dollars(short)} more`, "short") : row("You keep", dollars(money - sum)))}
                </dl>
              </> : <p className={styles.none}>Your bag is empty. Add packs from the shelves, and pay for all of them here.</p>)
                : mine.length ? <ul ref={list} className={styles.lines} data-ready>{mine.map((l) => { const all = Math.min(AT_ONCE, l.packs.length); return (
                  <li key={l.key} data-line={l.key}>
                    <Picture line={l} />
                    <div className={styles.what}><h3>{l.set.name}</h3><p>{l.packs.length} {l.packs.length === 1 ? "pack" : "packs"}</p></div>
                    <div className={styles.tear}>
                      {/* What cost nothing can go back; what was paid for is one's own. */}
                      {money === undefined && <button className={styles.out} data-press="back" onClick={() => void drop(l, bag)} aria-label={`Take ${l.set.name} out`} title="Take it out"><Trash2 size={20} strokeWidth={2.5} aria-hidden /></button>}
                      {all > 1 && <button data-press="go" onClick={() => open(l.set, l.packs.slice(0, 1))}>Open 1</button>}<button data-main data-press="go" onClick={() => open(l.set, l.packs.slice(0, all))}>{all < l.packs.length ? `Open ${all}` : all > 1 ? `Open all ${all}` : "Open"}</button></div>
                  </li>
                ); })}</ul> : <p className={styles.none}>No packs to open yet. What you pay for waits here.</p>}
            </div>
          </div>
        </div>
        <Clerk key={set.id} set={set} world={world} forms={forms} word={word} missing={side === "pay" && short ? dollars(short) : undefined} />
        <footer className={shop.counter}>
          <button className={`${shop.info} ${styles.back}`} data-press="back" onClick={shut}><ArrowLeft size={21} aria-hidden /><span>Keep shopping</span><span>Shop</span></button>
          <div className={`${shop.many} ${shop.which}`} data-side={side === "open" ? "boxes" : "packs"} role="group" aria-label="Your bag">{tab("pay", "Bag", many)}{tab("open", "To open", ready)}</div>
          {side === "pay" && many > 0 && <button className={shop.go} disabled={short > 0} onClick={() => void buy()}>{short ? "Not enough money" : money === undefined ? "Check out for free" : `Pay ${dollars(sum)}`}</button>}
        </footer>
      </div>
    </dialog>
  );
}
