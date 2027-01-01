"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, Clapperboard, Smartphone, Crown, Gem, Sparkles, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { cardFacts, energyType, inPieces, type CardFacts } from "@/lib/cardFacts";
import { pointsOf, type SetHistory } from "@/lib/tcgHistory";
import { rareMarks } from "@/lib/rareMarks";
import { dayOfPrice } from "@/lib/priceMode";
import { usePrices } from "./usePrices";
import { costs, usd, type ShownCard } from "@/lib/tcgSets";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { homePicture, iconOfLook } from "@/lib/menuIcons";
import { plainName } from "@/lib/mascot";
import { cryUrl } from "@/lib/typeWorlds";
import { CROWN, SECRET, SMALL, type ShowKind } from "@/lib/cardShow";
import CardPlay, { hasPlay, readyPlay, type Play } from "./CardPlay";
import CardImage from "./CardImage";
import { BACK, putBack, useAway } from "./flyCard";
import { OwnButton, SleeveIcon } from "./Owned";
import { playCry } from "./play/cries";
import PriceChart from "./PriceChart";
import { tonesOf } from "./TcgCover";
import { dateOf, loadHistory, ownedOf } from "./TcgParts";
import RareMarks from "./RareMarks";
import { Plastic } from "./CardSleeve";
import Tilt, { type Pass } from "./Tilt";
import { askSway, canSway, keepSway, wantsSway } from "./phoneTilt";
import { useHold } from "./useHold";
import WherePull from "./WherePull";
import Trade, { Course, usualFor } from "./Trade";
import styles from "./TcgCard.module.css";

/** An energy, as the type of the games it goes by. */
function Energy({ name }: { name: string }) {
  const type = energyType(name);
  // eslint-disable-next-line @next/next/no-img-element
  return type ? <i className={styles.energy} style={{ background: TYPE_COLOR[type] }} title={name}><img src={typeIconUrl(type)} alt={name} /></i> : <>{name}</>;
}
const Words = ({ text }: { text: string }) => <p>{inPieces(text).map((p, i) => (typeof p === "string" ? p : <Energy key={i} name={p.energy} />))}</p>;
const monthOf = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });

/** Alone, the light goes over it once: there is more to see when it is tipped. */
const SHINE: Pass = { after: 420, ms: 1300, bright: .8 };

/** One card held up: beside it what it says and what it goes for. A tap on the card leaves only the card. */
export default function TcgCard({ cards, at, day, forms, finding, more, footer, onMove, onClose }: { cards: ShownCard[]; at: number; /** The numbers of the Pokémon that look different. */ forms: Record<string, number>; /** A page of one's own beside the card and its price. */ more?: { title: string; page: ReactNode }; /** Its set is still being looked up. */ finding?: boolean; /** What can be done with it, instead of putting it into the binder. */ footer?: ReactNode; /** When the prices are from. */ day: string; onMove: (at: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), big = useRef<HTMLButtonElement>(null), grip = useRef<number | null>(null), swiped = useRef(false), [alone, setAlone] = useState(false), [tab, setTab] = useState<Tab>("card"), [slipped, setSlipped] = useState(false), card = cards[at];
  /** With the phone in the hand, the card turns as that does. */
  const [sways, setSways] = useState(false);
  const swayNow = (on: boolean) => { if (!on) { keepSway(false); setSways(false); return; } void askSway().then((ok) => { keepSway(ok); setSways(ok); }); };
  const hold = useHold(card, big, () => { grip.current = null; });
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  useAway(card.url);
  const away = () => putBack(ref.current!, card.url, onClose);
  /** From the floor into a sleeve: that slides on, and the card goes onto the pile of those instead of back down. */
  const slip = () => {
    if (slipped) return;
    playBook("pocket");
    setSlipped(true);
    setTimeout(() => { if (!ref.current || ref.current.dataset.leaving !== undefined) return; flushSync(() => card.onSleeve!()); away(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 430);
  };
  // Its neighbours are there by the time one turns to them.
  useEffect(() => {
    for (const c of [cards[at - 1], cards[at + 1]]) if (c) { if (c.url) { const img = new Image(); img.referrerPolicy = "no-referrer"; img.src = c.url; } if (c.set.id) cardFacts(c.set.id, c.number, c.set.series === "tcgp").catch(() => {}); }
  }, [cards, at]);
  /** As a stack in the hand: the top one is taken off to the left and the next lies under it; and back, it is laid on top again. */
  const go = (to: number) => {
    const it = big.current, box = ref.current;
    if (!cards[to] || !it || !box || box.dataset.leaving !== undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onMove(to);
    // One that is still on its way is there at once.
    box.querySelectorAll("[data-turned]").forEach((el) => el.remove());
    it.getAnimations().forEach((a) => a.cancel());
    const next = to > at, info = box.querySelector<HTMLElement>("[data-info]"), old = it.getBoundingClientRect(), beside = info?.getBoundingClientRect();
    const copy = (el: HTMLElement, r: DOMRect, z: number) => {
      const c = el.cloneNode(true) as HTMLElement, held = el.querySelector("[data-holds]")?.scrollTop;
      c.querySelectorAll("canvas, i:not([data-plastic])").forEach((x) => { if (el === it) x.remove(); });
      for (const a of ["data-big", "data-info"]) c.removeAttribute(a);
      c.dataset.turned = "";
      c.inert = true;
      c.ariaHidden = "true";
      Object.assign(c.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", animation: "none", pointerEvents: "none", zIndex: String(z) });
      c.querySelectorAll<HTMLElement>("*").forEach((x) => { x.style.animation = "none"; });
      box.append(c);
      if (held) { const h = c.querySelector("[data-holds]"); if (h) h.scrollTop = held; }
      return c;
    };
    const was = copy(it, old, next ? 3 : 0), said = info && beside && copy(info, beside, 1), away = `translate(${-old.right - 80}px, 18px) rotate(-9deg)`;
    const run = (el: HTMLElement, frames: Keyframe[], duration: number, easing: string) => el.animate(frames, { duration, easing, fill: "both" });
    const gone = (el: HTMLElement, a: Animation) => { const off = () => el.remove(); a.finished.then(off, off); };
    flushSync(() => onMove(to));
    it.style.zIndex = "2";
    const mine = next ? run(it, [{ transform: "scale(.94)" }, { transform: "none" }], 340, "cubic-bezier(.2, .7, .3, 1)") : run(it, [{ transform: away }, { transform: "none" }], 420, "cubic-bezier(.2, .75, .25, 1)");
    mine.finished.then(() => { it.style.zIndex = ""; mine.cancel(); }, () => {});
    gone(was, next ? run(was, [{ transform: "none" }, { transform: away }], 400, "cubic-bezier(.45, .05, .75, .6)") : run(was, [{ transform: "none" }, { transform: "scale(.94)" }], 420, "cubic-bezier(.3, 0, .3, 1)"));
    // What is said stays where it is, and only its words change: the old ones go off the new, and nothing dims.
    if (said) gone(said, run(said, [{ opacity: 1 }, { opacity: 0 }], 200, "ease-out"));
  };
  /** The card grows into its new place. */
  const turn = async () => {
    if (swiped.current || hold.held()) return;
    // An iPhone only lets it be asked for in the tap itself.
    if (!alone && canSway() && wantsSway()) swayNow(true);
    const info = ref.current!.querySelector("[data-info]");
    if (info && !matchMedia("(prefers-reduced-motion: reduce)").matches) await info.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }).finished.catch(() => {});
    if (!big.current) return;
    const was = big.current!.getBoundingClientRect();
    playBook("cardUp");
    flushSync(() => setAlone(!alone));
    const now = big.current!.getBoundingClientRect();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    big.current!.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.width / now.width})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: 380, easing: "cubic-bezier(.3, 0, .15, 1)" });
  };
  return (
    <dialog
      ref={ref} className={styles.held} data-alone={alone || undefined} data-slips={slipped || undefined} aria-label={card.name}
      onCancel={(e) => { e.preventDefault(); away(); }} onClick={(e) => { if (e.target === e.currentTarget || e.target === e.currentTarget.firstElementChild) away(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); }}
      onPointerDown={(e) => { swiped.current = false; grip.current = e.pointerType === "mouse" || (e.target as Element).closest(alone ? "[data-holds], [data-big]" : "[data-holds]") ? null : e.clientX; }}
      onPointerUp={(e) => { const moved = grip.current === null ? 0 : e.clientX - grip.current; grip.current = null; if (Math.abs(moved) > 60) { swiped.current = true; go(at + (moved < 0 ? 1 : -1)); } }}
    >
      <div className={styles.both}>
        <button ref={big} data-big data-holdable={hold.can || undefined} className={styles.big} {...hold.on} onClick={turn} aria-label={alone ? `${card.name}: show what there is to know` : `${card.name}: show only the card`}>
          <Tilt finger={alone} phone={alone && sways} pass={alone ? SHINE : undefined} over={(card.sleeved || slipped) && <Plastic />}><CardImage key={card.url || card.number} url={card.url || BACK} loading="eager" draggable={false} style={{ background: `url("${card.thumb || BACK}") 0 0 / 100% 100%` }} /></Tilt>
        </button>
        {!alone && <div className={styles.info} data-info><Info key={card.url || `${card.set.id} ${card.number}`} card={card} day={day} forms={forms} finding={finding} more={more} footer={footer} onSleeve={card.onSleeve && slip} wanted={tab} onTab={setTab} /></div>}
      </div>
      {cards.length > 1 && <>
        <button className={styles.prev} disabled={!at} onClick={() => go(at - 1)} aria-label="Previous card"><ChevronLeft size={30} strokeWidth={3} aria-hidden /></button>
        <button className={styles.next} disabled={at === cards.length - 1} onClick={() => go(at + 1)} aria-label="Next card"><ChevronRight size={30} strokeWidth={3} aria-hidden /></button>
      </>}
      <button className={styles.close} onClick={away} aria-label="Close"><X size={24} aria-hidden /></button>
      {alone && canSway() && <button className={styles.sway} aria-pressed={sways} onClick={() => { playBook("tap"); swayNow(!sways); }}><Smartphone size={20} strokeWidth={2.6} aria-hidden />Tilt phone</button>}
      {hold.film}
    </dialog>
  );
}

/** Every card can be brought to life: the best of a set with their film, the others with what they do when they are pulled. Always in the same place. */
function FilmButton({ card, waits }: { card: ShownCard; /** Its set is still being looked up. */ waits: boolean }) {
  const [has, setHas] = useState<"film" | ShowKind | undefined>(), [busy, setBusy] = useState(false), [film, setFilm] = useState<Play | null>(null), kind = has === "film" ? undefined : has, Icon = kind === CROWN ? Crown : kind === SECRET ? Gem : has === "film" ? Clapperboard : Sparkles, it = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let on = true;
    if (!waits) hasPlay(card).then((f) => { if (on && f) { setHas(f); void readyPlay(card, 20000); } }, () => {});
    return () => { on = false; };
  }, [card, waits]);
  const play = () => { if (busy || waits) return; setBusy(true); readyPlay(card, 8000).then((f) => { setBusy(false); if (!it.current) return; if (f) setFilm(f); else setHas(undefined); }, () => setBusy(false)); };
  const place = () => it.current?.closest("dialog")?.querySelector<HTMLElement>("[data-big]");
  return <>
    <button ref={it} className={styles.film} onClick={play} aria-busy={busy || undefined}><Icon size={20} strokeWidth={2.6} aria-hidden />{busy ? "Getting it ready…" : kind === CROWN ? "See it crowned" : kind === SECRET ? "Reveal its secret" : kind && kind !== SMALL ? "See it shine" : has === "film" ? <>Watch its movie<small>or hold the card</small></> : "Bring it to life"}</button>
    {film && <CardPlay open card={card} play={film} place={place} from={() => place()?.getBoundingClientRect()} onDone={() => { setFilm(null); it.current?.focus({ preventScroll: true }); }} />}
  </>;
}

type Tab = "card" | "price" | "more";
function Info({ card, day, forms, finding, more, footer, onSleeve, wanted, onTab }: { onSleeve?: () => void; card: ShownCard; day: string; forms: Record<string, number>; finding?: boolean; more?: { title: string; page: ReactNode }; footer?: ReactNode; wanted: Tab; onTab: (tab: Tab) => void }) {
  const { set, number } = card, real = card.real ?? card, sold = !!real.price && !real.guess, { shown } = usePrices(), was = dayOfPrice(shown, set.id, number), coins = !!shown?.coins && !card.opening && (usualFor(shown, set.id, number) ?? 0) >= 500, [facts, setFacts] = useState<CardFacts | "failed" | "none" | null>(null), [history, setHistory] = useState<SetHistory | "failed" | null>(null), [span, setSpan] = useState<"year" | "all">("all"), it = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!set.id) return;
    let on = true;
    cardFacts(set.id, number, set.series === "tcgp").then((f) => { if (on) setFacts(f ?? "none"); }, () => { if (on) setFacts("failed"); });
    if (sold || coins) loadHistory(set.id).then((h) => { if (on) setHistory(h); }, () => { if (on) setHistory("failed"); });
    return () => { on = false; };
  }, [set.id, set.series, number, sold, coins]);
  const f = facts && facts !== "failed" && facts !== "none" ? facts : undefined;
  const all = useMemo(() => (history && history !== "failed" ? pointsOf(history, number, real.price, day) : []), [history, number, real.price, day]);
  const yearAgo = `${Number(day.slice(0, 4)) - 1}${day.slice(4)}`, year = all.filter((p) => p.day >= yearAgo), points = span === "year" ? year : all;
  const change = points.length > 1 ? (points.at(-1)!.price / points[0].price - 1) * 100 : 0;
  const peak = points.length ? points.reduce((a, b) => (b.price > a.price ? b : a)) : undefined, dip = points.length ? points.reduce((a, b) => (b.price < a.price ? b : a)) : undefined;
  const book = card.id ? `/pokedex#${encodeURIComponent(`${card.id}  card`)}` : card.who ? `/trainers#${encodeURIComponent(`${card.who}|cards`)}` : null;
  const fact = (name: string, value: ReactNode) => value && <div><dt>{name}</dt><dd>{value}</dd></div>;
  const powers = (list?: { type: string; value?: string }[]) => (list?.length ? list.map((w) => <span key={w.type}><Energy name={w.type} />{w.value}</span>) : "None");
  const rarity = card.rare ?? (f?.rarity && f.rarity !== "None" ? f.rarity : undefined);
  const type = f?.types?.[0] && energyType(f.types[0]), color = (type && TYPE_COLOR[type]) || (f && !type ? "#6a5acd" : "#4a5578");
  const name = plainName(card.name), who = card.id ? { id: card.id, look: forms[name] ?? card.id } : null;
  const tabs = [["card", "Card"], ...(sold || coins ? [["price", "Price"]] : []), ...(more ? [["more", more.title]] : [])] as [Tab, string][], tab = tabs.some(([t]) => t === wanted) ? wanted : "card";
  const hello = () => {
    playCry(cryUrl(`/${who!.look}.png`, who!.id));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) it.current?.animate([{ transform: "scale(1.05, .94)" }, { transform: "translateY(-14px) scale(.98, 1.03)" }, { transform: "scale(1.05, .94)" }, { transform: "none" }], { duration: 380, easing: "ease-in-out" });
  };
  return (
    <div className={styles.inside} style={{ "--c": color, "--deep": type === "electric" ? "#b97a10" : tonesOf(color).deep } as CSSProperties}>
      <header data-solo={!who || undefined}>
        {/* The card's own picture, close up and out of focus. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className={styles.art} aria-hidden>{card.url && <img src={card.thumb || card.url} alt="" />}</span>
        <div>
          <h2 data-long={card.name.length > 17 || undefined}>{card.name}</h2>
          <p>{[set.name, number].filter(Boolean).join(", ")}</p>
          <p className={styles.hp}>{f?.hp ? <><small>HP</small>{f.hp}{f.types?.map((t) => <Energy key={t} name={t} />)}</> : f?.trainerType}</p>
        </div>
        {who && <button className={styles.who} onClick={hello} aria-label={`Hear ${name}`}>{/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={it} src={iconOfLook(who)} alt="" draggable={false} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} onError={(e) => { const home = homePicture(who.look); if (e.currentTarget.src !== home) e.currentTarget.src = home; }} /></button>}
      </header>
      {tabs.length > 1 && <div className={styles.tabs} role="tablist" style={{ "--n": tabs.length, "--at": tabs.findIndex(([t]) => t === tab) } as CSSProperties}>
        {tabs.map(([t, title]) => <button key={t} role="tab" aria-selected={t === tab} onClick={() => { if (t === tab) return; playBook("tap"); onTab(t); }}>{title}</button>)}
      </div>}
      <div className={styles.rest} key={tab} role={tabs.length > 1 ? "tabpanel" : undefined}>
        {tab === "more" ? more!.page : tab === "price" ? <>
          {coins && <Course card={card} moves={history && history !== "failed" ? history.moves?.cards[number] : undefined} />}
          {sold && <>
          <div className={styles.price}>
            <p><b>{usd(real.price!)}</b>{Math.abs(change) >= 1 ? <span data-up={change > 0 || undefined}><i aria-hidden />{change > 0 ? "Up" : "Down"} {Math.abs(change) >= 1000 ? `${Math.round(change / 100 + 1)} times` : `${Math.round(Math.abs(change))}%`} since {monthOf(points[0].day)}</span> : <span>Market price</span>}</p>
            {year.length > 1 && year.length < all.length && <div role="group" aria-label="Time shown"><button aria-pressed={span === "year"} onClick={() => setSpan("year")}>1 year</button><button aria-pressed={span === "all"} onClick={() => setSpan("all")}>All</button></div>}
          </div>
          {points.length > 1 ? <PriceChart key={span} points={points} name={card.name} tall={156} /> : <p className={styles.none} role="status">{history === null ? "Looking up older prices…" : history === "failed" ? "The older prices didn’t load." : "No older prices yet: this card is too new."}</p>}
          {peak && dip && peak.price > dip.price && <dl className={styles.ends}>{fact("Highest", <>{usd(peak.price)}<small>{monthOf(peak.day)}</small></>)}{fact("Lowest", <>{usd(dip.price)}<small>{monthOf(dip.day)}</small></>)}</dl>}
          </>}
        </> : <>
          {rarity && <div className={styles.rarity}><RareMarks marks={rareMarks({ rare: rarity, set })} /><b>{rarity}</b>{(card.guess || card.real) && !!card.price && <strong>{costs(card)}{was && <small>{dateOf(was)}</small>}</strong>}</div>}
          {set.id && <WherePull card={card} />}
          {facts === "none" || facts === null && !set.id && !finding ? <p className={styles.none}>There is no more to tell about this one yet.</p> : facts === null ? <p className={styles.none} role="status">Reading the card…</p> : f && <>
            {(!!f.attacks?.length || !!f.abilities?.length || f.effect) && (
              <ul className={styles.moves}>
                {f.abilities?.map((a) => <li key={a.name} data-ability><div><em>{a.type ?? "Ability"}</em><b>{a.name}</b></div>{a.effect && <Words text={a.effect} />}</li>)}
                {f.attacks?.map((a, i) => <li key={i}><div>{!!a.cost?.length && <span>{a.cost.map((c, n) => <Energy key={n} name={c} />)}</span>}<b>{a.name}</b><strong>{a.damage}</strong></div>{a.effect && <Words text={a.effect} />}</li>)}
                {f.effect && <li><Words text={f.effect} /></li>}
              </ul>
            )}
            {f.category === "Pokemon" && <dl className={styles.three}>
              {fact("Weakness", powers(f.weaknesses))}
              {fact("Resistance", powers(f.resistances))}
              {fact("Retreat", f.retreat ? <span>{Array.from({ length: f.retreat }, (_, i) => <Energy key={i} name="Colorless" />)}</span> : "Free")}
            </dl>}
            <p className={styles.facts}>{[f.evolveFrom && `evolves from ${f.evolveFrom}`, f.illustrator && `drawn by ${f.illustrator}`].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())}</p>
          </>}
          {facts === "failed" && <p className={styles.none}>What is on the card didn’t load.</p>}
        </>}
      </div>
      {!finding && <div className={styles.shop}><Trade key={card.url} card={card} /></div>}
      {(set.id || finding) && <div className={styles.live}><FilmButton card={card} waits={!set.id} /></div>}
      <footer>{footer ?? <>
        {book && <Link href={book}><BookOpen size={18} aria-hidden />Open {card.id ? "its" : "their"} book</Link>}
        {onSleeve ? <button onClick={(e) => { e.stopPropagation(); onSleeve(); }}><SleeveIcon size={25} />Put in a sleeve</button> : card.url ? <OwnButton card={ownedOf(card)} /> : <span>No picture of this one yet</span>}
      </>}</footer>
    </div>
  );
}
