"use client";

// Who stands beside the checkout and the bag, and how it is drawn: by itself somebody from the packs in there, drawn as in the game of their time.
// Or whoever one likes best, as it looks today or as it was in any of the games that had their own pictures of it.
import { useDeferredValue, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Search } from "lucide-react";
import type { Mascot } from "@/lib/mascot";
import { homePicture, iconOf } from "@/lib/menuIcons";
import { DRAWN_IN, oldSprite } from "@/lib/shopGame";
import { wordStore } from "./shelfMoves";
import styles from "./BagStyle.module.css";

// More numbers than there are Pokémon: those that are still to come can be picked as soon as they have a name.
const who = wordStore("snomnom-shop-pokemon", ["auto", ...Array.from({ length: 3000 }, (_, i) => String(i + 1))], "auto"), drawn = wordStore("snomnom-shop-drawn", ["auto", "now", ...DRAWN_IN.map((d) => d.code)], "auto");
const nameOf = (names: string[], id: number) => names[id]?.replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());
/** The one that was picked, if any. */
export function useOwnKeeper(names: string[] = []): Mascot | undefined {
  const id = Number(useSyncExternalStore(who.subscribe, who.get, who.first)), name = id ? nameOf(names, id) : undefined;
  return useMemo(() => (name ? { id, name, look: id } : undefined), [id, name]);
}
/** Its picture as it was picked: `auto` is the one it has by itself. */
export function useDrawn(): (look: number, auto?: string) => string | undefined {
  const now = useSyncExternalStore(drawn.subscribe, drawn.get, drawn.first), game = DRAWN_IN.find((d) => d.code === now);
  return (look, auto) => (game ? oldSprite(game.shop, look) : now === "now" ? undefined : auto);
}

export default function KeeperStyle({ names, here, auto }: { names: string[]; /** Who stands there now. */ here?: Mascot; /** Its picture, if nobody chose one. */ auto?: string }) {
  const id = useId(), menu = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), [query, setQuery] = useState(""), asked = useDeferredValue(query.trim().toLowerCase());
  const own = useOwnKeeper(names), style = useSyncExternalStore(drawn.subscribe, drawn.get, drawn.first), look = (own ?? here)?.look ?? 25;
  const all = useMemo(() => (open ? names.flatMap((name, n) => (name && (name.includes(asked.replaceAll(" ", "-")) || name.replaceAll("-", " ").includes(asked) || String(n) === asked) ? [n] : [])) : []), [open, names, asked]);
  const pick = (to: string) => { menu.current?.hidePopover(); who.set(to); };
  // eslint-disable-next-line @next/next/no-img-element
  const picture = (src?: string, old = false) => src && <img src={src} alt="" loading="lazy" draggable={false} data-old={old || undefined} />;
  const styleKey = (code: string, name: string, src: string | undefined, old: boolean) => <li key={code}><button data-press="swap" aria-pressed={style === code} disabled={!src} onClick={() => drawn.set(code)}><i>{picture(src, old)}</i><span>{name}</span></button></li>;
  return <>
    <button className={styles.key} data-press="swap" popoverTarget={id} title="Pokémon" aria-label={`Pokémon: ${own?.name ?? "Automatic"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={iconOf((own ?? here)?.id ?? 25)} alt="" draggable={false} /><span>Pokémon</span></button>
    <div ref={menu} id={id} popover="auto" className={styles.menu} role="group" aria-label="Pokémon" onToggle={(e) => setOpen((e.nativeEvent as ToggleEvent).newState === "open")}>
      <h3>How it is drawn</h3>
      <ul className={styles.styles}>{styleKey("auto", "Automatic", auto ?? homePicture(look), !!auto)}{styleKey("now", "Today", homePicture(look), false)}{DRAWN_IN.map((d) => styleKey(d.code, d.name, oldSprite(d.shop, look), true))}</ul>
      <h3>Who it is</h3>
      <button className={styles.auto} data-press="swap" aria-pressed={!own} onClick={() => pick("auto")}><span>Automatic<small>Somebody from the packs in there</small></span>{!own && <Check size={20} strokeWidth={3.4} aria-hidden />}</button>
      <label className={styles.find}><Search size={20} aria-hidden /><input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or number" aria-label="Find a Pokémon" /></label>
      <ul className={styles.them}>{all.map((n) => <li key={n}><button data-press="swap" aria-pressed={own?.id === n} title={nameOf(names, n)} aria-label={nameOf(names, n)} onClick={() => pick(String(n))}>{picture(iconOf(n))}</button></li>)}{open && !all.length && <li><p>No Pokémon is called that.</p></li>}</ul>
    </div>
  </>;
}
