import { useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ZoomOut } from "lucide-react";
import { formatName } from "@/lib/pokemonNames";
import { MAPS, type Region } from "@/lib/regionMaps";
import styles from "./LocationPage.module.css";

export default function LocationPage({ regions, game, latest, pokemon, leftPage }: {
  regions: Region[];
  // The game they are all from, if it is one.
  game?: string;
  // The region to open at.
  latest?: string;
  pokemon: { name: string; image: string };
  // In an open book the map runs across both pages.
  leftPage: HTMLElement | null;
}) {
  const [chosen, setChosen] = useState<string>();
  const region = regions.find((r) => r.region === (chosen ?? latest)) ?? regions.find((r) => r.home) ?? regions.find((r) => !r.as) ?? regions[0];
  // The place picked from the list or the map.
  const [picked, setPicked] = useState<string | null>(null);
  const { pins, spots, home } = region;
  // A new region has no map for a while: its places are still listed.
  const map = MAPS[region.region] ?? { url: "", w: 14, h: 10 };
  const tall = map.h > map.w * 1.2;
  const pinOf = (name: string | null | undefined) => pins.find((p) => name && p.names.includes(name));
  const near = pinOf(picked);
  // Where the Pokémon itself stands.
  const stand = near ?? pinOf(home) ?? pins[0];

  const drawing = (part: "left" | "right" | "one", close = !!near) => {
    const [x, y] = (close && stand?.at) || [50, 50];
    return (
    <div className={styles.window} data-part={part}>
      <div className={styles.spread} style={{ "--ratio": map.w / map.h, "--x": x / 100, "--y": y / 100, "--to": part === "one" ? 0.5 : 0.25, "--zoom": close ? 2.3 : 1 } as CSSProperties}>
        <div className={styles.map} key={region.region}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {map.url && <img src={map.url} alt={part === "right" ? "" : `Map of ${region.region}`} referrerPolicy="no-referrer" />}
          {pins.map((pin, i) => (
            <button
              key={pin.names[0]} className={styles.pin} data-on={pin === stand || undefined} data-below={pin.at[1] < 22 || undefined}
              style={{ left: `${pin.at[0]}%`, top: `${pin.at[1]}%`, "--i": i } as CSSProperties} tabIndex={-1} aria-hidden
              onClick={() => setPicked(pin === near ? null : pin.names[0])}
            >
              <i />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pin === stand && <b><img src={pokemon.image} alt="" /></b>}
              <span>{pin.names.length > 3 ? "Lumiose City" : pin.names.join(", ")}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
    );
  };

  const switcher = regions.length > 1 && (
    <div className={styles.regions} role="group" aria-label="Region">
      {regions.map((r) => (
        <button key={r.region} aria-pressed={r === region} onClick={() => { setChosen(r.region); setPicked(null); }}>{r.region}</button>
      ))}
    </div>
  );

  const list = (
    <div className={styles.plate}>
      <header>
        <h3>{region.region}</h3>
        {region.as && <p>as {formatName(region.as)}</p>}
        {near && !(tall && leftPage) && <button onClick={() => setPicked(null)}><ZoomOut size={20} aria-hidden />Whole map</button>}
      </header>
      {spots.length > 0 ? (
        <ul key={region.region}>
          {[...spots.filter(pinOf), ...spots.filter((s) => !pinOf(s))].map((name) => (
            <li key={name}>
              {pinOf(name)
                ? <button aria-pressed={name === picked} data-home={name === home || undefined} onClick={() => setPicked(name === picked ? null : name)}>{name}</button>
                : <span data-home={name === home || undefined}>{name}</span>}
            </li>
          ))}
        </ul>
      ) : <p>{game && !home ? `${pokemon.name} doesn't live anywhere in ${game}.` : `${pokemon.name} comes from here.`}</p>}
    </div>
  );

  if (!leftPage) return <div className={styles.stack}>{switcher}{drawing("one")}{list}</div>;
  // A tall map fits on one page, so the other is a closer look.
  if (tall) return (
    <>
      {createPortal(<div className={styles.half}>{drawing("one", false)}</div>, leftPage)}
      <div className={styles.half} data-side="right">{drawing("one", pins.length > 0)}{switcher}{list}</div>
    </>
  );
  return (
    <>
      {createPortal(<div className={styles.half}>{drawing("left")}{switcher}</div>, leftPage)}
      <div className={styles.half} data-side="right">{drawing("right")}{list}</div>
    </>
  );
}
