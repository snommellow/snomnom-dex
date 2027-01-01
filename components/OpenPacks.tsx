"use client";

// Packs of a set opened right where one is, without its book: its cards are fetched, and then they are in the hand.
import { useEffect, useMemo, useState } from "react";
import { isBox } from "@/lib/bag";
import type { BoxFace } from "@/lib/bundles";
import { ruleOf } from "@/lib/openPack";
import { rowsAt } from "@/lib/priceMode";
import type { SetBook } from "@/lib/setShelf";
import type { World } from "@/lib/shopPlace";
import { showCard, type SetRow, type ShownCard } from "@/lib/tcgSets";
import { KitOpen } from "./BoxOpen";
import { load, readyPacks } from "./TcgParts";
import TcgPack, { type FromBag } from "./TcgPack";
import { usePrices } from "./usePrices";

const rowsOf = ({ set, plus }: SetBook) => Promise.all([load<SetRow[]>(set.id), plus ? load<SetRow[]>(plus.id).catch(() => []) : []]);
/** A trainer kit is a box with two decks, and no luck in it. */
export const isKit = (set: { series: string }) => set.series === "tk";
/** On its way before it is wanted. */
export function readyToOpen(item: SetBook) { void rowsOf(item).catch(() => {}); readyPacks(item.set); }

export default function OpenPacks({ item, packs, bag, world, forms, onTorn, onInfo, onBook, onFail, onClose }: {
  item: SetBook; packs: number[]; bag: FromBag; world: World; forms: Record<string, number>; /** From then on they are no longer in the bag. */ onTorn: (packs: number[]) => void;
  onInfo: (card: ShownCard, from: HTMLElement) => void; /** Its book is wanted after all. */ onBook: () => void; /** Its cards can't be had right now. */ onFail: () => void; onClose: () => void;
}) {
  const { set, plus } = item, { shown: money } = usePrices(), box = isBox(packs[0]) ? set.boxes?.find((b) => b.id === packs[0]) : undefined, [rows, setRows] = useState<SetRow[][]>();
  useEffect(() => {
    let on = true;
    rowsOf(item).then((r) => { if (on) setRows(r); }, () => { if (on) onFail(); });
    return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- it is mounted anew for every opening
  const inside = useMemo(() => {
    if (!rows) return;
    const cards = [item.set, item.plus].flatMap((s, i) => (s ? rowsAt(rows[i], s.id, money).map((r) => showCard(s, r)) : []));
    return { cards, rule: ruleOf(cards) };
  }, [rows, item, money]), { cards, rule } = inside ?? {};
  const kit = isKit(set);
  useEffect(() => { if (cards && !rule && !kit) onFail(); }, [cards, rule, kit, onFail]);
  const decks = useMemo(() => [set, plus].flatMap((s) => (s ? [{ name: `${/\(([^)]+)\)/.exec(s.name)?.[1] ?? s.name} deck`, cards: cards?.filter((c) => c.set.id === s.id) ?? [] }] : [])), [set, plus, cards]);
  if (!cards) return null;
  if (kit) { const box: BoxFace = { id: 0, name: set.name, kind: "kit", packs: 0, picture: set.packs[0], look: set.looks?.[0] ?? null, ...(set.price ? { price: set.price } : {}) }; return <KitOpen place={bag.place} box={box} decks={decks} set={set} world={world} onTorn={() => onTorn([0])} onInfo={(all, at, from) => onInfo(all[at], from)} onClose={onClose} />; }
  if (!rule) return null;
  return <TcgPack gift={onTorn} sealed={box ? undefined : packs} box={box} bag={bag} item={item} set={set} pack={box ? 0 : packs[0]} cards={cards} rule={rule} forms={forms} world={world} home={() => []} more={plus?.name.replace(`${set.name} `, "")} onInfo={onInfo} onFind={onBook} onClose={onClose} />;
}
