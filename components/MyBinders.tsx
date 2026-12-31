"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { inOrder, type Binder, type OwnedCard } from "@/lib/binder";
import { backOf, cardBack, placeBack, placesByRegion } from "@/lib/binderBack";
import { binders, COLORS, withCard, type MadeBinder } from "@/lib/binders";
import { usePrices } from "./usePrices";
import { playBook } from "@/lib/bookSounds";
import { cardKey } from "@/lib/fullArtCards";
import { placePicture, regionOf, smallPlace, type World } from "@/lib/shopPlace";
import BinderCover, { placeOf, type Shut } from "./BinderCover";
import { shelved } from "./bookMoves";
import CardImage from "./CardImage";
import { leave } from "./leave";
import { load } from "./TcgParts";
import { shift } from "./shift";
import shelf from "./Shelf.module.css";
import bookStyles from "./BinderBook.module.css";
import own from "./Collect.module.css";

export const useBinders = () => useSyncExternalStore(binders.subscribe, binders.get, binders.none);
const ALL = { id: "all", name: "All my cards", color: "#c9322f" };

/** What is behind the cards on its cover. */
export function behind(back: string | undefined, cards: Binder): Pick<Shut, "view" | "blur"> {
  const b = backOf(back);
  return !b ? {} : "place" in b ? { view: b.place } : { blur: cards[b.card]?.url };
}
/** Every binder as it stands on the shelf, the one with all the cards first. */
export function shutOf(cards: Binder, made: MadeBinder[]): Shut[] {
  const face = (list: OwnedCard[], cover?: string) => { const front = (cover && cards[cover]) || list.at(-1); return { front, more: list.filter((c) => c !== front).slice(-2), count: list.length }; };
  return [{ ...ALL, ...face(Object.values(cards)) }, ...made.map((b) => { const on = face(b.cards.flatMap((k) => (cards[k] ? [cards[k]] : [])), b.cover); return { id: b.id, name: b.name || "Binder", color: b.color, ...on, ...behind(b.back, cards) }; })];
}

/** The workshop: every binder on the shelf, and a place for a new one. */
export default function MyBinders({ shut, made, world, onOpen }: { shut: Shut[]; world: World; made: MadeBinder[]; onOpen: (id: string, book?: HTMLElement) => void }) {
  const [making, setMaking] = useState(false), { coins } = usePrices().mode;
  return (
    <>
      <div className={shelf.shelf}>
        {shut.map((it) => <div key={it.id} className={shelf.place} data-shelf={placeOf(it.id)}><BinderCover it={it} onOpen={(book) => onOpen(it.id, book)} /></div>)}
        <div className={shelf.place}><button className={bookStyles.fresh} onClick={() => { playBook("tap"); setMaking(true); }}><Plus size={42} strokeWidth={2.8} aria-hidden />New binder</button></div>
      </div>
      {!shut[0].count && <p className={own.tip}>{coins ? <>Open some packs in the <Link href="/tcg">TCG Dex</Link>, or buy a card there. What you put in your binder</> : <>Open any card in the <Link href="/tcg">TCG Dex</Link> or a book of the <Link href="/pokedex">Pokédex</Link> and press “I have this card”. It</>} goes into “All my cards”, and from there into any binder you make.</p>}
      {making && <Edit world={world} onClose={() => setMaking(false)} onDone={(b) => { const id = `b${Date.now().toString(36)}`; flushSync(() => { binders.set([...made, { id, cards: [], ...b }]); setMaking(false); }); onOpen(id, shelved(placeOf(id))); }} />}
    </>
  );
}

/** Its name, its colour and what is behind its cards, with the cover to look at. */
export function Edit({ was, front, more = [], cards = NO_CARDS, world, onClose, onDone, onDelete }: { was?: MadeBinder; front?: OwnedCard; more?: OwnedCard[]; /** Those in it. */ cards?: Binder; world: World; onClose: () => void; onDone: (b: Pick<MadeBinder, "name" | "color" | "back">) => void; onDelete?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [name, setName] = useState(was?.name ?? ""), [color, setColor] = useState(was?.color ?? COLORS[5]), [back, setBack] = useState(was?.back), [sure, setSure] = useState(false);
  const regions = useMemo(() => placesByRegion(world.places), [world]), on = backOf(back), [kind, setKind] = useState<"plain" | "card" | "place">(!on ? "plain" : "place" in on ? "place" : "card"), place = on && "place" in on ? on.place : undefined;
  // Those of the region its cards are from come first.
  const [region, setRegion] = useState(() => { const of = place ? regions.find(([, all]) => all.includes(place))?.[0] : front && regionOf([front]); return regions.some(([r]) => r === of) ? of! : regions[0]?.[0]; }), there = regions.find(([r]) => r === region)?.[1] ?? [];
  // What was picked last of each comes back when one looks at the others in between.
  const last = useRef<{ card?: string; place?: string }>({});
  // Only what is drawn from edge to edge makes a background; the one on the cover first, if it is one.
  const [edge, setEdge] = useState<Set<string> | "failed" | null>(null), first = front && cardKey(front.url), full = edge instanceof Set ? Object.entries(cards).filter(([k]) => edge.has(k)).sort((a, b) => Number(b[0] === first) - Number(a[0] === first)) : [];
  useEffect(() => { let here = true; load<string[]>("scenery").then((all) => { if (here) setEdge(new Set(all)); }, () => { if (here) setEdge("failed"); }); return () => { here = false; }; }, []);
  const turnTo = (k: "plain" | "card" | "place") => { if (k === kind) return; if (kind !== "plain") last.current[kind] = back; playBook("tap"); shift(() => { setKind(k); setBack(k === "plain" ? undefined : last.current[k] ?? (k === "card" ? full[0] && cardBack(full[0][0]) : there[0] && placeBack(there[0]))); }); };
  const picked = on && "card" in on ? on.card : undefined;
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const away = (then = onClose) => leave(ref.current, then);
  return (
    <dialog ref={ref} className={own.edit} aria-label={was ? "Change this binder" : "New binder"} onCancel={(e) => { e.preventDefault(); away(); }} onClick={(e) => { if (e.target === e.currentTarget) away(); }}>
      <form onSubmit={(e) => { e.preventDefault(); playBook("land"); away(() => onDone({ name: name.trim() || "My binder", color, back })); }}>
        <div className={own.sample}><BinderCover it={{ id: "sample", name: name || "My binder", color, front, more, ...behind(back, cards), count: was?.cards.length ?? 0 }} /></div>
        <div>
          <label>Name<input type="text" value={name} maxLength={40} autoFocus placeholder="My binder" onChange={(e) => setName(e.target.value)} /></label>
          <fieldset><legend>Color</legend>{COLORS.map((c) => <button key={c} type="button" aria-pressed={c === color} aria-label={`Color ${COLORS.indexOf(c) + 1}`} style={{ background: c }} onClick={() => { playBook("tap"); setColor(c); }}>{c === color && <Check size={22} strokeWidth={4} aria-hidden />}</button>)}</fieldset>
          <fieldset className={own.behind}><legend>Background</legend>
            <div className={own.kindsOf}>{([["plain", "Color"], ["card", "Full art card"], ["place", "Location"]] as const).map(([k, word]) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => turnTo(k)}>{word}</button>)}</div>
            {kind === "card" && (full.length ? <div className={own.strip} data-holds>{full.map(([key, c]) => <button key={key} type="button" title={c.name} aria-label={c.name} aria-pressed={key === picked} onClick={() => { playBook("tap"); setBack(cardBack(key)); }}><CardImage url={c.url} loading="lazy" /></button>)}</div> : <p role="status">{edge === null ? "Looking through your cards…" : edge === "failed" ? "The list of full art cards didn’t load." : "No full art cards in this binder yet. Put one in, and you can pick it here."}</p>)}
            {kind === "place" && <>
              <select value={region} aria-label="Region" onChange={(e) => { const next = e.target.value; shift(() => setRegion(next)); }}>{regions.map(([r]) => <option key={r}>{r}</option>)}</select>
              <div key={region} className={own.strip} data-wide>{there.map((path, i) => <button key={path} type="button" aria-label={`${region}, picture ${i + 1}`} aria-pressed={path === place} onClick={() => { playBook("tap"); setBack(placeBack(path)); }}><Thumb path={path} /></button>)}</div>
            </>}
          </fieldset>
          <div className={own.keys}>
            <button data-main>{was ? "Done" : "Make it"}</button>
            <button type="button" onClick={() => away()}>Cancel</button>
            {onDelete && (sure ? <button type="button" data-bad onClick={() => away(onDelete)}>Yes, delete the binder</button> : <button type="button" onClick={() => setSure(true)}>Delete…</button>)}
          </div>
          {sure && <p>Your cards stay in “All my cards”.</p>}
        </div>
      </form>
    </dialog>
  );
}
const NO_CARDS: Binder = {};
/** Not every picture is there in a smaller size as well. */
function Thumb({ path }: { path: string }) {
  const [whole, setWhole] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={whole ? placePicture(path) : smallPlace(path)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setWhole(true)} />;
}

/** All one's cards, to put into a binder with a tap each. */
export function Add({ all, to, made, onClose }: { all: Binder; to: MadeBinder; made: MadeBinder[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [query, setQuery] = useState(""), list = useMemo(() => inOrder(all, "newest"), [all]), words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const away = () => leave(ref.current, onClose);
  return (
    <dialog ref={ref} className={own.add} aria-label={`Add cards to ${to.name}`} onCancel={(e) => { e.preventDefault(); away(); }} onClick={(e) => { if (e.target === e.currentTarget) away(); }}>
      <div>
        <header><h2>Add to {to.name || "this binder"}</h2><input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or set" aria-label="Search your cards" /><button data-main onClick={away}>Done</button></header>
        <ul>{list.filter((c) => words.every((w) => `${c.name} ${c.set}`.toLowerCase().includes(w))).map((c) => { const key = cardKey(c.url), on = to.cards.includes(key); return <li key={key}><button aria-pressed={on} title={c.name} aria-label={[c.name, c.set].filter(Boolean).join(", ")} onClick={() => { binders.set(withCard(made, to.id, key)); playBook(on ? "unpocket" : "pocket"); }}><CardImage url={c.url} loading="lazy" />{on && <i><Check size={22} strokeWidth={4} aria-hidden /></i>}</button></li>; })}</ul>
      </div>
    </dialog>
  );
}
