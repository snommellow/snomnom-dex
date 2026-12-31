"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import { chanceOf, chancesOf, type PackRule } from "@/lib/openPack";
import { LAST_DOTS, type Decor } from "@/lib/shopDecor";
import { genOf } from "@/lib/shopGame";
import { costs, dollars, showCard, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { load, Logo, PackStack, Small } from "./TcgParts";
import Tilt from "./Tilt";
import game from "./GameSheet.module.css";
import styles from "./PackSheets.module.css";

/** Where the odds are from. */
function Source({ set, by }: { set: SetFace; by: PackRule["by"] }) {
  if (by === "app") return <>These are the app’s own “Offering rates”, by way of the <a href="https://github.com/flibustier/pokemon-tcg-pocket-database">Pokémon TCG Pocket database</a>.</>;
  if (by === "told") return <>That is what these packs are sold with. Which card it is, is an even chance.</>;
  if (/^P-/.test(set.id)) return <>A promo pack has a single card. The app shows no odds for these, so here every card has the same chance.</>;
  if (/^SP\d/.test(set.id)) return <>A special pack has a single card. The odds are from <a href="https://pokemongohub.net/post/tcg-pocket/pokemon-tcg-pocket-special-pack-first-partners-now-available/">Pokémon GO Hub</a>.</>;
  if (set.id === "dv1") return <>Every pack has five foil cards. How often the secret Kyurem was one of them isn’t known, so that is a guess.</>;
  if (by === "guess" && set.series === "pop") return <>Every pack has two cards. How often a rare one is in it was never counted well, so this is a guess from <a href="https://www.elitefourum.com/t/the-english-pokemon-card-rarity-guide/39762/53">Elite Fourum’s rarity guide</a>.</>;
  if (by === "guess") return <>Nobody has published a count for this set{set.series === "tcgp" ? ", so these are the rates of the latest set like it" : " yet, so this is a guess from the sets around it"}.</>;
  const [link, name] = set.day < "2017-01-01" ? ["https://www.elitefourum.com/t/the-english-pokemon-card-rarity-guide/39762", "Elite Fourum’s rarity guide"] : set.day < "2021-06-01" ? ["https://www.elitefourum.com/t/pull-rates-in-sun-moon-sword-shield-sets/25220", "Elite Fourum’s pull rates"] : set.id === "30th" ? ["https://www.tcgcardinvestor.com/articles/30th-celebration-pull-rates", "2,003 opened packs"] : set.series === "me" ? ["https://tcgvault.io/blog/pokemon-card-pull-rates/", "TCG Vault’s list of pull rates"] : ["https://infinite.tcgplayer.com/article/Pok%C3%A9mon-TCG-Scarlet-Violet%E2%80%94151-Pull-Rates/b237df74-fbb0-40d0-9e13-d69ee6e804d9/", "TCGplayer’s openings"];
  return <>Printed packs come without official odds. These are close to what people counted: <a href={link}>{name}</a>.</>;
}
const inWords = (share: number) => (share > 0.995 ? "every pack" : share > 0.5 ? `${Math.round(share * 100)} of 100 packs` : `1 in ${Math.round(1 / share).toLocaleString("en-US")} packs`);

/** What there is to know about a pack, in its own colours: all it can look like, its story, and what can be in it, the rarest first. */
export default function PackInfo({ set, cards, rule, more, onClose }: { set: SetFace; cards: ShownCard[]; rule: PackRule; more?: string; onClose: () => void }) {
  const [about, setAbout] = useState<string[] | null>(null);
  useEffect(() => { let on = true; load<Record<string, string[]>>("about").then((all) => { if (on) setAbout(all[set.id] ?? []); }, () => { if (on) setAbout([]); }); return () => { on = false; }; }, [set.id]);
  // Those of today are models; the ones before are the fans' drawings.
  const [artists, setArtists] = useState<string[]>([]), gen = genOf(set.day);
  useEffect(() => { if (gen > LAST_DOTS || gen < 3) return; let on = true; void import("@/lib/shop-decor.json").then(({ default: all }) => { if (on) setArtists([...new Set((all as unknown as Decor).walkers.filter((w) => !w.own && w.gen <= gen).flatMap((w) => w.by))]); }, () => {}); return () => { on = false; }; }, [gen]);
  const chances = useMemo(() => chancesOf(cards, rule, more).reverse(), [cards, rule, more]), sizes = [...new Set(rule.sorts.filter((s) => s.often > 1).map((s) => s.slots.length))].sort();
  const average = useMemo(() => cards.reduce((n, c) => n + (c.price ? c.price * chanceOf(c, cards, rule) : 0), 0), [cards, rule]);
  const top = set.best[0] && showCard(set, set.best[0]), its = top && cards.find((c) => c.url === top.url), chance = its && chanceOf(its, cards, rule);
  return (
    <section data-sheet className={`${styles.info} ${game.sheet}`} role="dialog" aria-label={`About the packs of ${set.name}`} style={{ "--c": set.looks?.[0]?.color ?? "#2b62c9" } as CSSProperties}>
      {top && <i className={styles.art} aria-hidden style={{ backgroundImage: `url("${top.url}")` }} />}
      <button className={`${styles.close} ${game.key}`} onClick={onClose} aria-label="Close" autoFocus><X size={24} aria-hidden /></button>
      <div className={styles.pages}>
        <div className={styles.told}>
          <div className={styles.fan}><PackStack set={set} /></div>
          <Logo set={set}><h2>{set.name}</h2></Logo>
          <dl className={game.window}>
            <div><dt>In a pack</dt><dd>{sizes[0]} {sizes[0] === 1 ? "card" : "cards"}</dd>{sizes.length > 1 && <small>now and then {sizes[1]}</small>}</div>
            {!!set.price && <><div><dt>Unopened</dt><dd>{costs(set)}</dd></div><div><dt>What’s in it</dt><dd>{dollars(average)}</dd><small>on average</small></div></>}
          </dl>
          <div className={styles.story} aria-busy={!about}>{about?.map((line) => <p key={line}>{line}</p>)}</div>
        </div>
        <div className={styles.kinds}>
          {top && its && !!chance && <figure className={styles.wanted}><Tilt><Small card={top} eager sharp /></Tilt><figcaption>The one everybody wants<b>{top.name}</b><strong className={game.label}>{inWords(chance)}</strong>{!!its.price && <span>goes for {costs(its)}</span>}</figcaption></figure>}
          <ul>
            {chances.map((c, i) => (
              <li key={c.kind} data-sure={c.share > .5 || undefined} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                <div aria-hidden>{c.best.toReversed().map((card) => <span key={card.url || card.number}><Small card={card} eager /></span>)}</div>
                <p>{c.kind}<b>{inWords(c.share)}</b><small>{c.cards === 1 ? "only one card" : `${c.cards} different cards`}</small></p>
              </li>
            ))}
          </ul>
          <p className={styles.from}><Source set={set} by={rule.by} /></p>
          {!!artists.length && <details className={styles.from}><summary>Who drew the small Pokémon on the shelf</summary>{artists.join(", ")} at <a href="https://sprites.pmdcollab.org/">PMD Sprite Collab</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC</a>)</details>}
        </div>
      </div>
    </section>
  );
}
