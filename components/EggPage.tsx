import { useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { canHaveEgg, isDitto } from "@/lib/eggs";
import { formatEggGroup } from "@/lib/pokemonNames";
import { bitOf } from "@/lib/games";
import type { DexEntry } from "@/lib/pokedexDetails";
import DexPicker from "./DexPicker";
import { useDexIndex } from "./useDexIndex";
import styles from "./BookPages.module.css";

// The Egg from Pokémon HOME.
const EGG = "https://www.pokepedia.fr/images/d/d9/Sprite_%C5%92uf_HOME.png";

function Gender({ females }: { females: number }) {
  if (females < 0) return <p className={styles.gender}>No gender</p>;
  return (
    <p className={styles.gender} style={{ "--male": `${100 - females * 12.5}%` } as CSSProperties}>
      <span className={styles.genderBar} aria-hidden />
      {females < 8 && <b>♂ {100 - females * 12.5}%<span className="sr-only"> male</span></b>}
      {females > 0 && <b>♀ {females * 12.5}%<span className="sr-only"> female</span></b>}
    </p>
  );
}

export default function EggPage({ game, id, name, family, onGoTo, ground, outdoors, leftPage }: {
  // Only those in the same game can meet.
  game?: string;
  id: number;
  name: string;
  family: number[];
  onGoTo: (id: number) => void;
  // A picture of where it lives, and a page of it for when there is nobody to list.
  ground: ReactNode;
  outdoors: ReactNode;
  // In an open book the Egg has the left page to itself.
  leftPage: HTMLElement | null;
}) {
  const [index, retry] = useDexIndex();
  const [picked, setPicked] = useState<string | null>(null);
  if (index === null) return <p className={styles.wait} role="status">Loading…</p>;
  const me = index === "failed" ? undefined : index.find((p) => p.id === id);
  if (index === "failed" || !me) return <p className={styles.wait} role="alert">This page couldn&apos;t be loaded. <button onClick={retry}>Try again</button></p>;

  const here = game ? index.filter((p) => p.games & bitOf(game)) : index;
  const partners = here.filter((p) => canHaveEgg(me, p));
  const none = partners.length === 0, ditto = isDitto(me);
  // A baby has no Eggs itself, but comes out of the ones its evolutions have.
  const parents = none && family[0] === id ? here.filter((p) => family.includes(p.id) && !p.eggs.includes("no-eggs")) : [];
  const onlyDitto = !none && !ditto && partners.every(isDitto);
  const groups = ditto || onlyDitto || none ? [] : me.eggs;
  const group = groups.includes(picked ?? "") ? picked! : groups[0];
  // Ditto goes with everyone, so it leads every group.
  const inGroup = (g: string): DexEntry[] => [...partners.filter(isDitto), ...partners.filter((p) => p.eggs.includes(g))];
  const shown = group ? inGroup(group) : partners;

  const egg = (
    <>
      <div className={styles.nest} data-none={(none && !parents.length) || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={EGG} alt="" referrerPolicy="no-referrer" />
        <div>
          <p>
            {parents.length ? `${name} can't have Eggs, but hatches from the Eggs of these Pokémon.`
              : none ? `${name} can't have Eggs.`
              : ditto ? "Ditto can have an Egg with almost any Pokémon."
              : onlyDitto ? `${name} can only have an Egg with Ditto.`
              : `${name} can have an Egg with ${partners.length} Pokémon.`}
          </p>
          <Gender females={me.females} />
        </div>
      </div>
      {groups.length > 0 && (
        <div className={styles.groups} role="group" aria-label="Egg groups">
          {groups.map((g) => (
            <button key={g} aria-pressed={g === group} onClick={() => setPicked(g)}>
              {formatEggGroup(g)}<small>{inGroup(g).length}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );

  return (
    <div className={styles.eggPage}>
      {leftPage ? createPortal(<div className={styles.nestPage}>{ground}{egg}</div>, leftPage) : egg}
      {leftPage && none && !parents.length && outdoors}
      {(!none || parents.length > 0) && <DexPicker key={group} entries={none ? parents : shown} onPick={(p) => onGoTo(p.id)} />}
    </div>
  );
}
