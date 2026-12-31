"use client";

import { Fragment, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Model } from "@/lib/models";
import { turnable } from "@/lib/turnable";
import Model3D from "./Model3D";
import { BACK, FEMALE, hasIcon, hasView, iconUrl, SHINY, SPRITE_SETS, spriteUrl, type Sprites, type SpriteSet } from "@/lib/sprites";
import styles from "./SpritesPage.module.css";

/** The set last picked, as long as the book is still open at that game, and which side of whom. */
export interface SpritePick { set?: string; game?: string; view: number }
export const FIRST_SPRITE: SpritePick = { view: 0 };

interface Props {
  sprites: Sprites;
  /** To turn around, if there is one. */
  models?: Model;
  game?: string;
  name: string;
  ground: ReactNode;
  pick: SpritePick;
  onPick: (pick: SpritePick) => void;
  twoPages: boolean;
}

/** The view asked for, without what this set doesn't have. */
const closest = (bits: number, view: number) =>
  [view, view & ~FEMALE, view & ~BACK, view & ~SHINY, view & SHINY, view & BACK, 0].find((v) => hasView(bits, v)) ?? 0;

/** The one picked on a screen on the left; every game's on the right. */
export function spritePages(props: Props): [ReactNode, ReactNode] {
  const { sprites, game, pick, twoPages } = props;
  const sets = SPRITE_SETS.filter((s) => sprites.sets[s.key]);
  const set = sets.find((s) => s.key === pick.set && pick.game === game) ?? sets.findLast((s) => game && s.codes?.includes(game)) ?? sets[sets.length - 1];
  const left = <Screen key="screen" {...props} set={set} />, right = <Album key="album" {...props} sets={sets} set={set} />;
  return twoPages ? [left, right] : [null, <div key="both" className={styles.both}>{left}{right}</div>];
}

function Screen({ sprites, models, name, ground, pick, onPick, set }: Props & { set: SpriteSet }) {
  const solid = useSyncExternalStore(turnable.subscribe, turnable.on, turnable.first) && !!models;
  const [by, setBy] = useState<{ path: string; name?: string }>();
  const bits = sprites.sets[set.key], view = solid ? pick.view & (BACK | (models.shiny ? SHINY : 0) | (models.female ? FEMALE : 0)) : closest(bits, pick.view), url = spriteUrl(set, bits, view, sprites.who);
  const [loaded, setLoaded] = useState("");
  const flip = (bit: number, on: boolean) => onPick({ ...pick, view: on ? view | bit : view & ~bit });
  const can = (bit: number) => (solid ? bit === BACK || !!(bit === SHINY ? models.shiny : models.female) : hasView(bits, view ^ bit));
  const file = solid ? (view & SHINY && models.shiny) || (view & FEMALE && models.female) || models.is : null;
  const label = [name, view & FEMALE && "female", view & SHINY && "shiny", view & BACK && "from the back"].filter(Boolean).join(", ");
  return (
    <section className={styles.screen}>
      <div className={styles.stage}>
        <div className={styles.ground}>{ground}</div>
        <i className={styles.foot} aria-hidden />
        {file ? <Model3D key={file[0]} file={file} name={label} back={!!(view & BACK)} onBy={(name) => setBy({ path: file[0], name })} /> : <>
        {loaded !== url && <span className={styles.wait} role="status" aria-label="Loading" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={url} src={url} alt={label} className={styles.sprite} data-pixels={set.pixels} data-here={loaded === url || undefined} style={set.zoom ? { scale: set.pixels && view & BACK ? 1.4 : set.zoom } : undefined} data-empty={(set.zoom && set.pixels) || undefined} onLoad={() => setLoaded(url)} onError={() => setLoaded(url)} />
        </>}
        {models && <button className={styles.solid} role="switch" aria-checked={solid} onClick={() => turnable.set(!solid)}>3D<i aria-hidden /></button>}
      </div>
      <p className={styles.caption}>{file ? <><b>3D</b>{by?.path === file[0] && by.name ? `Model by ${by.name}` : "Fan-made model"}</> : <><b>Gen {set.gen}</b>{set.name}</>}</p>
      <div className={styles.views}>
        <div role="group" aria-label="Side">
          <button aria-pressed={!(view & BACK)} disabled={!!(view & BACK) && !can(BACK)} onClick={() => flip(BACK, false)}>Front</button>
          <button aria-pressed={!!(view & BACK)} disabled={!(view & BACK) && !can(BACK)} onClick={() => flip(BACK, true)}>Back</button>
        </div>
        {(!!(view & FEMALE) || can(FEMALE)) && (
          <div role="group" aria-label="Gender">
            <button aria-pressed={!(view & FEMALE)} aria-label="Male" title="Male" onClick={() => flip(FEMALE, false)}>♂</button>
            <button aria-pressed={!!(view & FEMALE)} aria-label="Female" title="Female" onClick={() => flip(FEMALE, true)}>♀</button>
          </div>
        )}
        <div>
          <button aria-pressed={!!(view & SHINY)} disabled={!(view & SHINY) && !can(SHINY)} onClick={() => flip(SHINY, !(view & SHINY))}>Shiny</button>
        </div>
      </div>
    </section>
  );
}

// In so few generations that there is room under them for a big picture of every side.
const FEW = 4;

function Sides({ sprites, set, view, wide, onPick }: { sprites: Sprites; set: SpriteSet; view: number | null; wide: boolean; onPick: (view: number) => void }) {
  const bits = sprites.sets[set.key], pair = hasView(bits, FEMALE);
  const sides = [0, BACK, SHINY, SHINY | BACK, ...(pair ? [FEMALE, FEMALE | BACK, FEMALE | SHINY, FEMALE | SHINY | BACK] : [])].filter((v) => hasView(bits, v));
  if (sides.length < 2) return null;
  const nameOf = (v: number) => { const words = [pair && (v & FEMALE ? "Female" : "Male"), v & SHINY && "shiny", (v & BACK || !(v & SHINY)) && (v & BACK ? "back" : "front")].filter(Boolean).join(" "); return words[0].toUpperCase() + words.slice(1); };
  return (
    <ul className={styles.sides} aria-label={`Every side in ${set.name}`} data-wide={wide || sides.length > 4 || undefined}>
      {sides.map((v) => (
        <li key={`${set.key} ${v}`}>
          <button aria-pressed={v === view} onClick={() => onPick(v)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span><img src={spriteUrl(set, bits, v, sprites.who)} alt="" loading="lazy" data-pixels={set.pixels} style={set.zoom ? { scale: set.zoom } : undefined} /></span>{nameOf(v)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Album({ sprites, models, game, pick, onPick, sets, set }: Props & { sets: SpriteSet[]; set: SpriteSet }) {
  const solid = useSyncExternalStore(turnable.subscribe, turnable.on, turnable.first) && !!models;
  const gens = [...new Set(sets.map((s) => s.gen))];
  return (
    <section className={styles.album} data-few={gens.length <= FEW || undefined}>
      {gens.map((gen) => (
        <div key={gen} role="group" aria-label={`Generation ${gen}`}>
          <b><small>Gen</small>{gen}</b>
          {sets.filter((s) => s.gen === gen).map((s) => {
            const bits = sprites.sets[s.key], small = s.icon && hasIcon(bits);
            return (
              <button key={s.key} aria-pressed={!solid && s === set} title={s.name} onClick={() => { if (solid) turnable.set(false); onPick({ ...pick, set: s.key, game }); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(small || !s.icon) && <b><img src={small ? iconUrl(s, sprites.who) : spriteUrl(s, bits, closest(bits, pick.view), sprites.who)} alt="" data-pixels={s.pixels} style={(small ? s.iconZoom : s.zoom) ? { scale: small ? s.iconZoom : s.zoom } : undefined} /></b>}
                <em>{s.short.split(" & ").map((part, i, all) => <Fragment key={part}><span>{part}{i < all.length - 1 && <i> &amp;</i>}</span> </Fragment>)}</em>
              </button>
            );
          })}
        </div>
      ))}
      {gens.length <= FEW && <Sides sprites={sprites} set={set} view={solid ? null : closest(sprites.sets[set.key], pick.view)} wide={gens.length > 2} onPick={(view) => { if (solid) turnable.set(false); onPick({ ...pick, view }); }} />}
    </section>
  );
}
