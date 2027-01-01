"use client";

// The boxes and the kits in the shop view: on the same shelves as the packs, era by era, and they go into the same bag.
import { useMemo, useState, type CSSProperties } from "react";
import { cart, putIn } from "@/lib/bag";
import { playBook } from "@/lib/bookSounds";
import { insideOf, shortName, type BoxFace, type BoxKind } from "@/lib/bundles";
import { kitsOf, type Kit } from "@/lib/kits";
import type { SetBook } from "@/lib/setShelf";
import { showCard, type SetFace, type TcgSeries } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import { lookOfMost, Mall, Ware } from "./PackMall";
import { Logo, Small } from "./TcgParts";
import styles from "./PackMall.module.css";
import own from "./Bundles.module.css";

/** Two rows of them on a wide screen; the rest is there when it is asked for. */
const FIRST = 12;
/** The same kind side by side, the big ones first. */
const ORDER: BoxKind[] = ["etb", "center", "display", "bundle", "more", "build", "tin", "mini", "kit"];
const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
interface Era { id: string; names: { name: string; /** The set that is called like the era has its logo. */ set?: SetFace }[]; sets: SetFace[]; look?: string }

/** The eras, the newest first. Those of the same game stand on one shelf, or some would have only one box on it. */
function erasOf(sets: SetFace[], series: TcgSeries[]): Era[] {
  const out: Era[] = [];
  for (const s of series) {
    const of = sets.filter((x) => x.series === s.id && x.boxes?.length), look = lookOfMost(of)?.look, name = { name: s.name, set: of.find((x) => x.logo && plain(x.name) === plain(s.name)) }, last = out.at(-1);
    if (!of.length) continue;
    if (last && last.look === look && last.sets.length + of.length < 9) { last.names.push(name); last.sets.push(...of); } else out.push({ id: s.id, names: [name], sets: of, look });
  }
  return out;
}

export function BoxMall({ sets, series, onSee }: { sets: SetFace[]; series: TcgSeries[]; onSee: (id: string) => void }) {
  const eras = useMemo(() => erasOf(sets, series), [sets, series]);
  return <div className={own.eras}>{eras.map((era) => <EraShelf key={era.id} era={era} onSee={onSee} />)}</div>;
}
function EraShelf({ era, onSee }: { era: Era; onSee: (id: string) => void }) {
  const [every, setEvery] = useState(false), all = useMemo(() => era.sets.flatMap((set) => set.boxes!.map((box) => ({ set, box }))).sort((a, b) => ORDER.indexOf(a.box.kind) - ORDER.indexOf(b.box.kind) || b.set.day.localeCompare(a.set.day)), [era]);
  const shown = every || all.length <= FIRST + 2 ? all : all.slice(0, FIRST), title = era.names.map((n) => n.name).join(", ");
  return (
    <section aria-label={title}>
      <h3 className={own.era}>{era.names.map((n) => <span key={n.name} title={n.name}>{n.set ? <Logo set={n.set}>{n.name}</Logo> : n.name}</span>)}</h3>
      <Mall sets={era.sets} big cut={shown.length < all.length}>{shown.map(({ set, box }) => <li key={`${set.id} ${box.id}`}><BoxGoods set={set} box={box} onSee={onSee} /></li>)}</Mall>
      {shown.length < all.length || every ? <button className={own.more} data-near onClick={() => { playBook("tick"); setEvery(!every); }}>{every ? "Show fewer boxes" : `Show all ${all.length} boxes`}</button> : null}
    </section>
  );
}
function BoxGoods({ set, box, onSee }: { set: SetFace; box: BoxFace; onSee: (id: string) => void }) {
  const name = `${set.name} ${shortName(box)}`;
  return (
    <Ware set={set} color={set.looks?.[0]?.color} price={box} title={`${name}: ${insideOf(box)}`} note={`${box.packs} packs`} unit="box" onAdd={(n) => cart.set(putIn(cart.get(), set.id, box.id, n))} onSee={onSee}>
      <button className={styles.see} data-press="go" data-one title={`${name}, add one`} aria-label={`Add one to the checkout: ${name}, ${insideOf(box)}`}><span data-ware><Box box={box} kind={box.kind} /></span></button>
    </Ware>
  );
}
const Box = ({ box, kind }: { box: Pick<BoxFace, "picture" | "look">; kind: BoxKind }) => <span className={styles.box} data-kind={kind} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties}><BoxPhoto box={box} /></span>;

export function KitMall({ kits, onSee }: { kits: SetBook[]; onSee: (id: string) => void }) {
  const all = useMemo(() => kitsOf(kits.map((b) => b.set)), [kits]);
  return <Mall sets={all.map((k) => k.decks[0].set)} big>{all.map((kit) => <li key={kit.decks[0].set.id}><KitGoods kit={kit} onSee={onSee} /></li>)}</Mall>;
}
function KitGoods({ kit, onSee }: { kit: Kit; onSee: (id: string) => void }) {
  // Only one half of a kit may have its price.
  const set = (kit.decks.find((d) => d.set.packs.length && d.set.price) ?? kit.decks[0]).set, photo = set.packs[0] ? { picture: set.packs[0], look: set.looks?.[0] ?? null } : set.box ? { picture: set.box.photo, look: set.box.look } : undefined;
  const two = kit.decks.length > 1 && kit.decks[1].set !== kit.decks[0].set, buy = set.packs.length > 0, it = photo && <span data-ware><Box box={photo} kind="kit" /></span>;
  return (
    <Ware set={set} color={set.looks?.[0]?.color} price={kit.price} title={kit.name} note={two ? kit.decks.map((d) => d.name).join(" and ") : `${set.count} cards`} unit="box" onAdd={buy ? (n) => cart.set(putIn(cart.get(), set.id, 0, n)) : undefined} onSee={onSee}>
      <div className={styles.kit}>
        {kit.decks.map(({ set: deck, star, name }, i) => star && <button key={`${deck.id} ${i}`} className={styles.star} data-side={i ? "right" : "left"} onClick={() => onSee(deck.id)} title={two ? `The deck with ${name}` : name} aria-label={two ? `The deck with ${name}` : name}><Small card={showCard(deck, star)} /></button>)}
        {photo && <button className={styles.see} data-press="go" data-one={buy || undefined} onClick={buy ? undefined : () => onSee(set.id)} title={buy ? `${kit.name}, add one` : kit.name} aria-label={buy ? `Add one to the checkout: ${kit.name}` : kit.name}>{it}</button>}
      </div>
    </Ware>
  );
}
