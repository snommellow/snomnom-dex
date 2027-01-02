"use client";

// How an opening went, on one page: all cards are spread out in a ribbon, the best five come up out of it, the best of all last, and a
// ball holds and says how good it was. From there they are put away, on the same page: into the binder of the set, one's own, and the box.
// What moves is in packShow.ts.
import { FastForward, History, Layers } from "lucide-react";
import { memo, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type Ref } from "react";
import { arranged, laidOut } from "@/lib/arranged";
import { binder } from "@/lib/binder";
import { playBook } from "@/lib/bookSounds";
import { smallCardUrl } from "@/lib/cardImages";
import { cardKey } from "@/lib/fullArtCards";
import { grainStyle } from "@/lib/grain";
import { tierOf } from "@/lib/openPack";
import GameText from "./GameText";
import { ballOf, type Ball, type Verdict } from "@/lib/packVerdict";
import { pulls } from "@/lib/pulls";
import type { SetBook } from "@/lib/setShelf";
import { sortAway, type Home } from "@/lib/sortAway";
import { useMoney } from "./useWallet";
import { costs, dollars, rarePlace, type ShownCard } from "@/lib/tcgSets";
import { useEveryCard } from "./BinderCard";
import BinderCover, { madeOf } from "./BinderCover";
import { Plastic } from "./CardSleeve";
import { BACK } from "./flyCard";
import { shutOf } from "./MyBinders";
import { OwnedMark, useBinder } from "./Owned";
import { startShow, type Phase, type Show, type ShowCard } from "./packShow";
import { TcgCover } from "./TcgCover";
import { AllSets, ownedOf, Small, Worth } from "./TcgParts";
import Tilt from "./Tilt";
import styles from "./PackResult.module.css";

export interface Result { /** Hurries what is going on. False when nothing is. */ skip: () => boolean }
/** Side by side by their colours, as they are in the games; trainers and the like after them. */
const TYPES = ["fire", "fighting", "ground", "rock", "electric", "dragon", "grass", "bug", "water", "ice", "psychic", "fairy", "ghost", "poison", "dark", "steel", "normal", "flying"];
/** Beyond that, doubles lie on top of each other. */
const APART = 120;

/** The cards of an opening in the order of the ribbon. The best five are those one would show first; a much dearer one beats a rarer one. */
function sorted(cards: ShownCard[], star: ShownCard, fresh: (key: string) => boolean, types: (c: ShownCard) => string[]): ShowCard[] {
  const keys = cards.map((c) => cardKey(c.url)), times = new Map<string, number>(), first = new Map<string, ShownCard>();
  cards.forEach((c, i) => { times.set(keys[i], (times.get(keys[i]) ?? 0) + 1); if (!first.has(keys[i])) first.set(keys[i], c); });
  const best = cardKey(star.url), top = [best, ...[...first].filter(([k]) => k !== best).sort(([, a], [, b]) => tierOf(b.rare) - tierOf(a.rare) || (b.price ?? 0) - (a.price ?? 0) || rarePlace(a.rare) - rarePlace(b.rare)).map(([k]) => k)].slice(0, 5);
  const color = (c: ShownCard) => { const i = TYPES.indexOf(types(c)[0]?.toLowerCase()); return i < 0 ? 99 : i; }, met = new Set<string>();
  return cards.map((card, i) => ({ card, key: keys[i], c: color(card) })).sort((a, b) => a.c - b.c || a.card.number.localeCompare(b.card.number, "en", { numeric: true }) || a.key.localeCompare(b.key)).map(({ card, key }) => {
    const one = !met.has(key); met.add(key);
    return { key, card, tier: tierOf(card.rare), first: one, fresh: one && fresh(key), place: one ? top.indexOf(key) : -1, ...(!one && cards.length > APART ? { under: true } : {}) };
  });
}

const Item = memo(function Item({ it, kept, times, late, elRef, onTap, onHold, onName }: { /** What it is called, above it; null when nobody points at it. */ onName: (c: ShowCard, of: Element | null) => void; it: ShowCard; kept: boolean; times: number; /** When its sleeve goes on, after the first one. */ late: number; elRef: (el: HTMLButtonElement | null) => void; onTap: (c: ShowCard) => void; onHold: (key: string, on: boolean) => void }) {
  const { card, place, fresh } = it, best = place === 0, [was, setWas] = useState(kept);
  if (kept && !was) setWas(true);
  const face = <Small card={card} sharp={place >= 0} eager now />;
  const off = () => { onHold(it.key, false); onName(it, null); };
  // What lies on it: its sleeve, and beside each other the mark and what it goes for.
  const over = it.first && <>
    {was && <span className={styles.sleeve} style={{ "--i": late } as CSSProperties}><Plastic on={kept} /></span>}
    {(place >= 0 || was) && <span className={styles.corner} data-tagged={place >= 0 || undefined} style={{ "--i": late } as CSSProperties}><OwnedMark url={card.url} show />{place >= 0 && <Worth card={card} marks silent />}</span>}
    {place >= 0 && (fresh || times > 1) && <span className={styles.chips}>{fresh && <b>New</b>}{times > 1 && <b>×{times}</b>}</span>}
  </>;
  // The best five are held as every card here: they tip under the hand and shine as their kind does.
  return (
    <button ref={elRef} type="button" tabIndex={-1} className={styles.card} data-review-card={it.key} data-good={place >= 0 || undefined} data-best={best || undefined} data-tier={it.tier || undefined} aria-pressed={kept} aria-hidden={!it.first || undefined} aria-label={`${card.name}, ${card.number}${times > 1 ? `, ${times} times` : ""}, in my binder`} onClick={(e) => { e.stopPropagation(); onTap(it); }}
      {...(place >= 0 && { onPointerEnter: (e: PointerEvent) => { onHold(it.key, true); if (e.pointerType !== "touch") onName(it, e.currentTarget); }, onPointerLeave: off, onPointerCancel: off, onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(":focus-visible")) { onHold(it.key, true); onName(it, e.currentTarget); } }, onBlur: off })}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {best ? <span className={styles.flip} data-flip><span><Tilt className={styles.held} over={over}>{face}</Tilt></span><img className={styles.rear} src={BACK} alt="" decoding="sync" referrerPolicy="no-referrer" /><span className={styles.foil} data-foil="round"><i /></span><span className={styles.foil} data-foil="who"><i /></span></span>
        : place > 0 ? <Tilt className={styles.held} over={over}>{face}</Tilt> : <>{face}{over}</>}
    </button>
  );
});

export default function PackResult({ resultRef, packs, verdict, ball, price, sells, item, cards: pool, types, onInfo, onAgain, another, onPulls, onVisit, cameFrom, onMain, onBag, onShop, bag }: {
  /** It was opened at the till, and there are so many more in the bag; of this set, so many come next. */ bag?: { left: number; next: number; onNext: () => void };
  /** All there is to know about a card. */ onInfo: (card: ShownCard, from: HTMLElement) => void;
  resultRef: Ref<Result>; packs: ShownCard[][]; verdict: Verdict; ball: Ball; /** What one pack was. */ price?: number; /** The prices are what the cards can be sold for. */ sells?: boolean;
  /** The binder of the set, and all there are in the packs. */ item: SetBook; cards: ShownCard[]; types: (c: ShownCard) => string[];
  /** The checkout over the shelves or over another view of that page, the bag, a daily gift, or the packs in the book of a set: the way back there is the big key. */ cameFrom: "shop" | "page" | "bag" | "gift" | "book"; /** To the page with every set, and there to the top or where one was. */ onMain: (stay?: boolean) => void; onBag: () => void; /** To the packs of this set. */ onShop: () => void; /** One more of the same pack, and what that is, where it costs anything. */ onAgain: () => void; another?: number; onPulls: () => void; /** One of the three places is opened. */ onVisit: (home: Home) => void;
}) {
  const money = useMoney(), short = money !== undefined && (another ?? 0) > money, next = bag?.next, more = { name: next ? (next > 1 ? `Open the next ${next}` : "Open the next one") : `Open another${money !== undefined && another ? ` ${costs({}, another)}` : ""}`, go: next ? bag.onNext : onAgain, off: !next && short };
  // The big key goes back to where one came from, another one to another place. A gift came from none of the shops.
  const main = { name: "Main page", go: () => onMain() }, toBag = (name: string) => ({ name: bag?.left ? `${name} (${bag.left.toLocaleString("en-US")})` : name, go: onBag });
  const [back, other] = {
    shop: [{ name: "Back to the shop", go: () => onMain(true) }, toBag("Your bag")],
    page: [main, toBag("Your bag")],
    bag: [toBag("Back to your bag"), main],
    gift: [main, { name: "Buy packs", go: onShop }],
    book: [{ name: "Back to buy packs", go: onShop }, main],
  }[cameFrom];
  const mine = useBinder(), [phase, setPhase] = useState<Phase>("deal"), [late, setLate] = useState<ReadonlyMap<string, number>>(new Map()), [over, setOver] = useState<{ c: ShowCard; x: number; y: number; on: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null), table = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), band = useRef<HTMLDivElement>(null), touch = useRef<HTMLDivElement>(null), ballRef = useRef<HTMLImageElement>(null), sumRef = useRef<HTMLSpanElement>(null), plateRef = useRef<HTMLElement>(null), besideRef = useRef<HTMLSpanElement>(null), coinsRef = useRef<HTMLSpanElement>(null), rear = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), setCover = useRef<HTMLDivElement>(null), myCover = useRef<HTMLDivElement>(null), inBox = useRef<HTMLParagraphElement>(null), inMine = useRef<HTMLParagraphElement>(null), nameRef = useRef<HTMLParagraphElement>(null);
  const els = useRef<(HTMLButtonElement | null)[]>([]), show = useRef<Show>(null), { worth, star } = verdict;
  // As it was when it was opened: what comes later changes nothing about that.
  const [{ list, had, own }] = useState(() => {
    const all = packs.flat(), keys = all.map((c) => cardKey(c.url)), { seen } = pulls.get(), before = binder.get(), now = new Map<string, number>();
    for (const k of keys) now.set(k, (now.get(k) ?? 0) + 1);
    // The first of every new one goes into the binder of the set.
    const homes = sortAway(all, {}, seen), news = new Set(keys.filter((_, i) => homes[i] === "set"));
    return { list: sorted(all, star, (k) => news.has(k), types), own: shutOf(before, [])[0], had: new Set(pool.map((c) => cardKey(c.url)).filter((k) => (seen[k] ?? 0) > (now.get(k) ?? 0) || (before[k] && !now.has(k)))) };
  });
  const times = useMemo(() => { const n = new Map<string, number>(); for (const c of list) n.set(c.key, (n.get(c.key) ?? 0) + 1); return n; }, [list]);
  const once = list.filter((c) => c.first), left = once.filter((c) => !mine[c.key]), news = list.filter((c) => c.fresh).length, kept = once.length - left.length, loose = list.filter((c) => !c.fresh && !(c.first && mine[c.key])).length;
  const guess = list.some((c) => c.card.guess) || undefined, visit = useRef(onVisit), look = useRef<(key: string, of: HTMLElement) => void>(undefined);
  // For those of one's own that are from other sets.
  const every = useEveryCard(useContext(AllSets), phase === "done");
  useEffect(() => {
    visit.current = onVisit;
    look.current = (key, of) => {
      const own = mine[key], it = pool.find((c) => cardKey(c.url) === key) ?? (every && every !== "failed" ? every.get(key) : undefined);
      if (it) onInfo(it, of); else if (own) onInfo({ url: own.url, thumb: smallCardUrl(own.url), name: own.name, number: "", set: { id: "", name: own.set, series: "" } as ShownCard["set"] }, of);
    };
  });

  useImperativeHandle(resultRef, () => ({ skip: () => show.current?.skip() ?? false }), []);
  useLayoutEffect(() => {
    const whole = list.reduce((n, c) => n + (c.card.price ?? 0), 0), dollars = worth ? list.reduce((n, c) => n + (c.card.real?.price ?? c.card.price ?? 0), 0) : 0;
    const it = (show.current = startShow({
      root: root.current!, table: table.current!, stage: stage.current!, band: band.current!, touch: touch.current!, ball: ballRef.current!, sum: { el: sumRef.current!, plate: plateRef.current!, beside: besideRef.current!, coins: coinsRef.current! }, els: els.current as HTMLElement[],
      box: [rear.current!, front.current!], covers: { set: setCover.current!, mine: myCover.current! }, labels: { box: inBox.current!, mine: inMine.current! },
    }, {
      cards: list, pool, had, kept: (k) => !!binder.get()[k], own: () => laidOut(binder.get(), arranged.get().all), keyOf: cardKey, small: smallCardUrl,
      whole: worth || list.length, dollars, write: (n) => (worth ? costs({ guess }, n) : `${Math.round(n)} ${list.length === 1 ? "card" : "cards"}`), part: (c) => (worth ? (c.card.price ?? 0) / Math.max(whole, .01) : 1 / list.length),
      over: (c, x, y) => setOver((p) => (c ? { c, x, y, on: true } : p && { ...p, on: false })), phase: setPhase, visit: (home) => { playBook("open"); visit.current(home); }, look: (key, of) => look.current?.(key, of),
    }, styles));
    let soon: ReturnType<typeof setTimeout>;
    const fit = () => { clearTimeout(soon); soon = setTimeout(it.resize, 120); };
    addEventListener("resize", fit);
    root.current!.focus({ preventScroll: true });
    return () => { removeEventListener("resize", fit); clearTimeout(soon); it.end(); };
  }, [list, pool, had, worth, guess]);
  useEffect(() => { show.current?.lay(); }, [mine]);
  // Never over the edge.
  useLayoutEffect(() => { const el = nameRef.current; if (!el || !over) return; const half = el.offsetWidth / 2, x = Math.min(Math.max(over.x, half + 10), el.parentElement!.clientWidth - half - 10); el.style.transform = `translate(${x - half}px, ${over.y}px)`; }, [over]);

  // The best five say what they are as those in the ribbon do: above them, with room for how much they grow, and never off the screen.
  // What lies on them clears away meanwhile, so that one sees the whole card.
  const onName = useCallback((c: ShowCard, of: Element | null) => {
    if (!of) return setOver((p) => (p?.on && p.c.key === c.key ? { ...p, on: false } : p));
    const b = of.getBoundingClientRect(), t = table.current!.getBoundingClientRect();
    setOver({ c, x: b.left + b.width / 2 - t.left, y: Math.max(b.top - b.height * (c.place ? .055 : .035) - nameRef.current!.offsetHeight - 7, 6) - t.top, on: true });
  }, []);
  const tap = useCallback((c: ShowCard) => { setLate(new Map()); playBook(binder.toggle(ownedOf(c.card)) ? "pocket" : "unpocket"); }, []);
  const hold = useCallback((key: string, on: boolean) => show.current?.hold(key, on), []);
  const keepAll = () => { setLate(new Map(left.map((c, i) => [c.key, Math.min(i, 60) * .3]))); binder.set({ ...binder.get(), ...Object.fromEntries(left.map((c) => [c.key, ownedOf(c.card)])) }); playBook("riffle"); playBook("pocket", 420); };
  const refs = useMemo(() => list.map((_, i) => (el: HTMLButtonElement | null) => { els.current[i] = el; }), [list]);
  const fact = (label: string) => verdict.facts.find((f) => f.label === label), found = fact("Best find"), fresh = fact("New for you"), hits = fact("Special cards"), many = packs.length === 1 ? "1 pack" : `${packs.length} packs`, cost = worth && price ? dollars(price * packs.length) : null;
  const busy = phase === "deal" || phase === "away", pullsKey = <button type="button" onClick={onPulls}><History size={20} strokeWidth={2.6} aria-hidden />Your pulls</button>;
  return (
    <div ref={root} data-stage tabIndex={-1} className={styles.result} data-phase={phase} onClick={() => { if (busy) show.current?.skip(); }} onKeyDown={(e) => { if (busy && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show.current?.skip(); } if (phase === "done" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) show.current?.leaf(e.key === "ArrowRight" ? 1 : -1); }}>
      <div className={styles.page}>
        <section className={styles.words}>
          <div data-on={phase === "deal" || phase === "shown" || undefined} inert={phase !== "shown"}>
            <header className={styles.head}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={ballRef} src={ballOf(ball).src} alt={ballOf(ball).name} title={ballOf(ball).name} referrerPolicy="no-referrer" />
              <div aria-live="polite"><h2>{verdict.title}</h2><p><GameText text={verdict.line} /></p></div>
            </header>
            <p className={styles.sum}><span ref={coinsRef} className={styles.coins} aria-hidden /><strong ref={plateRef} role="img" aria-label={worth ? costs({ guess }, worth) : `${list.length} ${list.length === 1 ? "card" : "cards"}`}><span ref={sumRef} aria-hidden /></strong><span ref={besideRef}>from {many}{cost && <><br />{" "}for {cost}</>}{sells && !!worth && <><br />{" "}if you sell them all</>}</span></p>
            <dl className={`${styles.facts} ${styles.late}`}>
              {fresh && <div><dt>New for you</dt><dd>{fresh.value} of {once.length}</dd></div>}
              {found ? <div><dt>Best find</dt><dd>{found.value} packs</dd></div> : hits && <div><dt>Special cards</dt><dd>{hits.value}</dd></div>}
            </dl>
            <div className={`${styles.go} ${styles.late}`}>
              <button type="button" data-main onClick={() => show.current?.putAway()}>Put them away</button>
              <button type="button" onClick={keepAll} disabled={!left.length}><Layers size={20} strokeWidth={2.6} aria-hidden />{left.length ? "Keep all" : "All kept"}</button>
              {pullsKey}
            </div>
          </div>
          <div data-on={phase === "done" || undefined} inert={phase !== "done"}>
            <h2>{news ? `${news} new for the set` : "All put away"}</h2>
            <p className={styles.where}>{[...(kept ? [`${kept} ${kept === 1 ? "is" : "are"} in your own binder`] : []), ...(loose ? [`${loose} ${loose === 1 ? "is" : "are"} in your pull box`] : [])].join(", and ")}{kept || loose ? "." : ""}</p>
            <div className={styles.go}>
              <button type="button" data-main onClick={back.go}>{back.name}</button>
              <button type="button" data-more onClick={more.go} disabled={more.off} title={more.off ? "Not enough Pokédollars" : undefined}>{more.name}</button>
              {pullsKey}
              <button type="button" onClick={() => onVisit("set")}>Go to the binder</button>
              <button type="button" onClick={other.go}>{other.name}</button>
            </div>
          </div>
        </section>
        <div ref={stage} className={styles.stage} aria-hidden><i /><i /><i /><i /><i /></div>
        <div ref={band} className={styles.band} />
      </div>
      <button type="button" className={styles.hurry} data-on={busy || undefined} inert={!busy} onClick={(e) => { e.stopPropagation(); show.current?.skip(); root.current?.focus({ preventScroll: true }); }} aria-label="Skip" title="Skip"><FastForward size={22} strokeWidth={2.4} fill="currentColor" aria-hidden /></button>
      <div ref={table} className={styles.table} inert={phase !== "shown" && phase !== "done"}>
        <div ref={rear} className={styles.back} aria-hidden><Rear /></div>
        <div ref={front} className={styles.front}><Front /></div>
        {list.map((c, i) => <Item key={i} it={c} kept={!!mine[c.key] && c.first} times={times.get(c.key)!} late={late.get(c.key) ?? 0} elRef={refs[i]} onTap={tap} onHold={hold} onName={onName} />)}
        <div ref={touch} className={styles.touch} aria-hidden onPointerMove={(e) => show.current?.hover(e.clientX, e.clientY)} onPointerDown={(e) => show.current?.hover(e.clientX, e.clientY)} onPointerLeave={() => show.current?.leave()} onClick={(e) => { e.stopPropagation(); const c = show.current?.at(); if (c) tap(list.find((x) => x.first && x.key === c.key)!); }} />
        <p ref={nameRef} className={styles.name} data-on={over?.on && (over.c.place < 0 || phase === "shown") ? "" : undefined} aria-hidden>{over && <>{over.c.card.name}{over.c.fresh && ", new"}{times.get(over.c.key)! > 1 && ` ×${times.get(over.c.key)}`}<Worth card={over.c.card} marks whole /></>}</p>
        <p ref={inBox} className={styles.label}><b>0</b> <span>in the pull box</span></p>
        <p ref={inMine} className={styles.label} data-right><b>0</b> <span>in my binder</span></p>
      </div>
      {/* The fronts of the two binders, for when they come up. */}
      <div hidden inert><div ref={setCover} data-color={item.color} style={grainStyle(item.set.grain, item.set.id) as CSSProperties}><TcgCover item={item} /></div><div ref={myCover} data-color={own.color} style={madeOf(own) as CSSProperties}><BinderCover it={own} /></div></div>
    </div>
  );
}
/** The pull box: a deck box with its lid open, seen a little from above. The cards stand between its two halves. */
const Rear = () => (
  <svg viewBox="0 0 200 196" aria-hidden><g stroke="#1a1630" strokeWidth="3" strokeLinejoin="round">
    <ellipse cx="100" cy="191" rx="104" ry="8" fill="#08050f" stroke="none" opacity=".5" />
    <path d="M24 66 L17 18 Q16 10 25 10 L175 10 Q184 10 183 18 L176 66 Z" fill="#a8232b" /><path d="M33 60 L28 24 Q27 19 33 19 L167 19 Q173 19 172 24 L167 60 Z" fill="#7d1720" stroke="none" />
    <path d="M24 66 L176 66 L176 150 L24 150 Z" fill="#4a1018" /><path d="M6 96 L24 66 L24 150 L6 184 Z" fill="#6b141d" /><path d="M194 96 L176 66 L176 150 L194 184 Z" fill="#5c1019" />
  </g></svg>
);
const SHAPE = "M6 95 L68 95 Q73 95 75 100 Q82 117 100 117 Q118 117 125 100 Q127 95 132 95 L194 95 L194 181 Q194 190 185 190 L15 190 Q6 190 6 181 Z";
const Front = () => (
  <svg viewBox="0 0 200 196" aria-hidden><defs><clipPath id="pull-box"><path d={SHAPE} /></clipPath></defs>
    <g clipPath="url(#pull-box)"><rect x="6" y="90" width="188" height="102" fill="#e0353b" /><path d="M22 90 L60 90 L6 176 L6 116 Z" fill="#ef5a5c" /><rect x="6" y="150" width="188" height="42" fill="#f4f1ea" /><path d="M6 180 H194 V192 H6 Z" fill="#d9d3c7" /><rect x="6" y="143" width="188" height="10" fill="#1a1630" /></g>
    <circle cx="100" cy="148" r="19" fill="#1a1630" /><circle cx="100" cy="148" r="12.5" fill="#fff" /><circle cx="100" cy="148" r="7" fill="#fff" stroke="#1a1630" strokeWidth="2.5" />
    <path d={SHAPE} fill="none" stroke="#1a1630" strokeWidth="3.5" strokeLinejoin="round" /><path d="M9 98 L67 98 M133 98 L191 98" stroke="#ffb3ae" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);
