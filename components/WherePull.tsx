"use client";

import { useEffect, useState } from "react";
import type { SetFace, SetRow, ShownCard } from "@/lib/tcgSets";
import { packName, whereFrom, type WhereFrom } from "@/lib/whereFrom";
import { load, onePack, Pack } from "./TcgParts";
import styles from "./WherePull.module.css";

/** Which pack a card comes out of, and how often. */
export default function WherePull({ card }: { card: ShownCard }) {
  const { set } = card, main: SetFace = set.with ?? set, [where, setWhere] = useState<WhereFrom | null>(null);
  useEffect(() => {
    let on = true;
    const along = set.with ? set : undefined, plus = along?.id ?? main.plus;
    Promise.all([load<SetRow[]>(main.id), plus ? load<SetRow[]>(plus) : undefined]).then(
      ([rows, more]) => { if (on) setWhere(whereFrom(card, main, rows, more && { set: along ?? { ...main, id: plus! }, rows: more })); },
      () => { if (on) setWhere({ packs: main.packs.map((_, i) => i) }); },
    );
    return () => { on = false; };
  }, [card, set, main]);
  const packs = where?.packs.filter((i) => main.packs[i]) ?? [], one = packs.length === 1 && main.packs.length > 1 ? packName(main.packs[packs[0]]) : undefined;
  return (
    <section className={styles.where} data-ready={!!where || undefined} aria-label="Where to pull it">
      {packs.length > 0 && <span className={styles.packs} data-count={packs.length} aria-hidden>{packs.slice(0, 3).map((i) => <Pack key={i} set={onePack(main, i)} />)}</span>}
      <div>
        <h3>Where to pull it</h3>
        {where && <>
          <b>{!packs.length ? main.name : one ? `${main.name}, ${one} pack` : packs.length > 1 ? `Any ${main.name} pack` : /pack|kit/i.test(main.name) ? main.name : `${main.name} pack`}</b>
          <p>{where.oneIn === 1 ? "In every pack" : where.oneIn ? `${where.sure ? "" : "About "}1 in ${where.oneIn.toLocaleString("en-US")} packs` : !packs.length ? /promo/i.test(main.name) ? "A promo card, not from a booster pack" : "No booster pack is known for this one" : "The odds aren’t known"}</p>
        </>}
      </div>
    </section>
  );
}
