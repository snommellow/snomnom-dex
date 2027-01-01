"use client";

// The Types app: one type or two, what they do to each other, and who is of them. What is picked is fought out by two Pokémon.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Shuffle, X } from "lucide-react";
import { playHit } from "@/lib/bookSounds";
import { homePicture, iconOfLook, menuIcon } from "@/lib/menuIcons";
import { sceneUrl } from "@/lib/places";
import { formatTerm } from "@/lib/pokemonNames";
import { typesIn } from "@/lib/typeChart";
import { TYPE_COLOR } from "@/lib/typeColors";
import { allOf, dealt, faceOf, fieldOf, inOrder, leftOf, RULES, rulesFor, taken, teamOf, thrownUrl, timesText, verdict, type Fighter, type Hit } from "@/lib/typeMatch";
import { cryUrl, worldOf } from "@/lib/typeWorlds";
import Creature from "./Creature";
import GameText from "./GameText";
import { goodbye } from "./leave";
import { MusicButton } from "./Music";
import { playCry } from "./play/cries";
import { calm } from "./ready";
import { TypeBar, TypeBlock } from "./TypeBar";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./TypesClient.module.css";

const TYPES = inOrder(typesIn(RULES[0].gen));
// What is picked stands in the address, so coming back from a book finds it again.
const subscribe = (tell: () => void) => { addEventListener("hashchange", tell); return () => removeEventListener("hashchange", tell); };
const go = (types: string[]) => { history.replaceState(null, "", `#${types.join("+")}`); dispatchEvent(new HashChangeEvent("hashchange")); };
// Somebody else is there on every visit, but never while the page is being built.
let luck = 0;
const never = () => () => {}, roll = () => (luck ||= Math.random() || .5), none = () => 0;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const cryOf = (f: Fighter) => cryUrl(null, f.look);
/** The address of its picture on its book: a form has its own. */
const bookOf = (f: Fighter) => `/pokedex#${f.id}${f.slug ? ` ${f.slug}` : ""}`;

const GROUPS = { taken: [["Weak to", 4, 2], ["Resists", .5, .25], ["Not hurt by", 0], ["Normal damage from", 1]], dealt: [["Strong against", 4, 2], ["Weak against", .5, .25], ["Can’t hurt", 0], ["Normal damage to", 1]] } as const;
type Side = keyof typeof GROUPS;

/** Name, types and health, in the corners where the games have them. */
function Plate({ f, left, away }: { f: Fighter; left: number; away?: boolean }) {
  return (
    <div className={styles.plate} data-away={away || undefined}>
      <b style={{ "--len": Math.max(11, f.name.length) } as CSSProperties}>{f.name}</b>
      <span>{f.types.map((t) => <TypeBlock key={t} type={t} />)}</span>
      <i role="meter" aria-label={`Health of ${f.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(left * 100)}><u style={{ transform: `scaleX(${left})`, background: left > .5 ? "#35c46a" : left > .2 ? "#ffc21f" : "#ff4b3e" }} /></i>
    </div>
  );
}

/** Plays one attack from `from` to `to`, as far as it is still wanted. */
async function strike(stage: HTMLElement, from: HTMLElement, to: HTMLElement, hit: Hit, land: () => void) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), box = stage.getBoundingClientRect(), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  if (calm()) return land();
  from.animate([{ transform: "none" }, { transform: `translate(${dx * -.05}px, ${dy * -.05}px)`, offset: .35 }, { transform: `translate(${dx * .14}px, ${dy * .14}px)`, offset: .6 }, { transform: "none" }], { duration: 520, easing: "ease-in-out" });
  await wait(240);
  const size = box.width * .085;
  await Promise.all(Array.from({ length: 7 }, (_, i) => {
    const one = new Image();
    one.src = thrownUrl(hit.by); one.alt = ""; one.className = styles.thrown; one.ariaHidden = "true";
    const side = (i % 2 ? 1 : -1) * (i + 1) * size * .16, turn = (i % 2 ? 1 : -1) * 40 * (i % 3);
    Object.assign(one.style, { width: `${size}px`, height: `${size}px`, left: `${a.left + a.width / 2 - box.left - size / 2}px`, top: `${a.top + a.height / 2 - box.top - size / 2}px` });
    stage.append(one);
    return one.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, offset: .15 }, { transform: `translate(${dx * .5}px, ${dy * .5 - box.height * .12 + side}px) scale(1.05) rotate(${turn}deg)`, offset: .5 }, { opacity: 1, offset: .88 }, { opacity: 0, transform: `translate(${dx + side * .7}px, ${dy + side * .5}px) scale(1.25) rotate(${turn * 2}deg)` }], { duration: 460, delay: i * 55, easing: "cubic-bezier(.4, .1, .7, 1)", fill: "both" }).finished.catch(() => {}).then(() => { one.remove(); if (!i) { land(); recoil(to, hit.times, dx); } });
  }));
}
/** The harder it is hit the further it is thrown back. What doesn’t hurt it goes by. */
function recoil(el: HTMLElement, times: number, dx: number) {
  if (!times) return;
  const far = Math.sign(dx) * (4 + times * 7);
  playHit("soft", { size: .5, hard: Math.min(1, .3 + times * .2) });
  el.animate([{ transform: "none" }, { transform: `translateX(${far}px)`, offset: .18 }, { transform: `translateX(${-far * .45}px)`, offset: .42 }, { transform: `translateX(${far * .25}px)`, offset: .66 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  // The games blink who is hit.
  el.animate([1, .25, 1, .25, 1, .25, 1].map((opacity) => ({ opacity })), { duration: 420, easing: "steps(1)" });
}

interface Out { f: Fighter; key: string }
function Arena({ types, mine, all, hit, side }: { types: string[]; mine?: Fighter; all: Fighter[]; hit: (Hit & { n: number }) | null; side: Side }) {
  const stage = useRef<HTMLDivElement>(null), own = useRef<HTMLDivElement>(null), other = useRef<HTMLDivElement>(null), here = useRef<{ mine: string; foe: string; tell?: () => void }>({ mine: "", foe: "" });
  const [foe, setFoe] = useState<Out | null>(null), [left, setLeft] = useState<[number, number]>([1, 1]);
  const pair = types.map(formatTerm).join(" and "), rest = mine ? side === "taken" ? `What hurts ${mine.name}? Tap a type to see it attack.` : `What can ${mine.name} beat? Tap a type to see it fight.` : `No Pokémon is ${pair} yet.`;
  const [say, setSay] = useState<string | null>(null), who = mine ? `${mine.look}` : "", [about, setAbout] = useState(who + side);
  // Somebody else has come out: the last fight is over.
  if (about !== who + side) { setAbout(who + side); setSay(null); setLeft([1, 1]); setFoe(null); }

  useEffect(() => {
    if (!hit || !mine) return;
    let off = false;
    const arrived = (one: "mine" | "foe", key: string) => new Promise<void>((done) => { const look = () => { if (here.current[one] === key) done(); }; here.current.tell = look; look(); setTimeout(done, 2600); });
    (async () => {
      await wait(0);
      if (off) return;
      // Who stood there for another type makes way.
      const team = teamOf([hit.type], all), next = foe?.f.types.includes(hit.type) ? foe : { f: team[Math.floor(Math.random() * team.length)], key: `${hit.type}${hit.n}` };
      setLeft([1, 1]);
      if (next !== foe) { setSay(`Here comes ${next.f.name}!`); setFoe(next); await arrived("foe", next.key); if (off) return; await wait(calm() ? 0 : 520); }
      if (off) return;
      const [from, to, attacker, target] = side === "taken" ? [other.current, own.current, next.f, mine] : [own.current, other.current, mine, next.f];
      if (!stage.current || !from || !to) return;
      setSay(`${attacker.name} attacks with ${formatTerm(hit.by)}!`);
      playCry(cryOf(attacker), true);
      await wait(calm() ? 300 : 420);
      if (off) return;
      await strike(stage.current, from, to, hit, () => { if (off) return; setSay(verdict(hit.times, target.name)); setLeft(side === "taken" ? [leftOf(hit.times), 1] : [1, leftOf(hit.times)]); if (!hit.times) to.animate([{ transform: "none" }, { transform: "translateY(-5%)" }, { transform: "none" }], { duration: 380, easing: "ease-out" }); });
    })();
    return () => { off = true; };
    // Only another tap starts a fight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit]);

  const text = say ?? rest;
  return (
    <section className={styles.arena} aria-label="Battle">
      <div ref={stage} className={styles.stage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={types[0]} ref={goodbye} className={styles.field} src={sceneUrl(fieldOf(types[0]))} alt="" />
        {foe && <div key={foe.key} ref={goodbye} className={styles.foe}><div ref={other}><Creature who={{ id: foe.f.id, look: foe.f.look }} flies={!!foe.f.flies} onHere={() => { here.current.foe = foe.key; here.current.tell?.(); }} /></div></div>}
        {mine && <div key={who} ref={goodbye} className={styles.own}><div ref={own}><Creature who={{ id: mine.id, look: mine.look }} flies={!!mine.flies} /></div></div>}
        {foe && <Plate key={`p${foe.key}`} f={foe.f} left={left[1]} away />}
        {mine && <Plate key={`m${who}`} f={mine} left={left[0]} />}
      </div>
      <p className={styles.says} role="status"><GameText text={text} /></p>
    </section>
  );
}

function Hits({ hits, side, on, onHit }: { hits: Hit[]; side: Side; on?: string; onHit: (h: Hit) => void }) {
  return GROUPS[side].map(([name, ...times]) => {
    const them = hits.filter((h) => (times as readonly number[]).includes(h.times)).sort((a, b) => (times[0] === 4 ? b.times - a.times : a.times - b.times));
    return them.length > 0 && (
      <section key={name} className={styles.group} data-plain={times[0] === 1 || undefined}>
        <h3>{name}</h3>
        <ul>{them.map((h) => (
          <li key={h.type}><button aria-pressed={on === h.type} onClick={() => onHit(h)} aria-label={`${formatTerm(h.type)}, ${timesText(h.times)}`}>
            {h.times === 1 ? <TypeBlock type={h.type} /> : <TypeBar type={h.type} end={timesText(h.times)} />}
          </button></li>
        ))}</ul>
      </section>
    );
  });
}

/** Somewhere to choose from a few words, with the yellow sliding under what is on. */
function Choice<T extends string | number>({ label, list, now, onPick }: { label: string; list: { is: T; name: string; off?: boolean }[]; now: T; onPick: (is: T) => void }) {
  return (
    <div className={styles.choice} role="group" aria-label={label} style={{ "--n": list.length, "--at": list.findIndex((l) => l.is === now) } as CSSProperties}>
      {list.map((l) => <button key={l.is} aria-pressed={l.is === now} disabled={l.off} onClick={() => onPick(l.is)}>{l.name}</button>)}
    </div>
  );
}

/** Keeps the tab that is on in view, without moving the page. */
function useInView(rail: RefObject<HTMLElement | null>, on: string) {
  useEffect(() => {
    const el = rail.current, tab = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && tab) el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  }, [rail, on]);
}

export default function TypesClient({ all }: { all: Fighter[] }) {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => ""), picked = decodeURIComponent(hash.slice(1)).split("+").filter((t, i, l) => TYPES.includes(t) && l.indexOf(t) === i).slice(0, 2);
  const key = (picked.length ? picked : ["fire"]).join("+"), types = useMemo(() => key.split("+"), [key]), [first, second] = types;
  const seed = useSyncExternalStore(never, roll, none), [turn, setTurn] = useState(0), [adding, setAdding] = useState(false), [side, setSide] = useState<Side>("taken"), [wanted, setWanted] = useState(RULES[0].gen), [hit, setHit] = useState<(Hit & { n: number }) | null>(null);
  const gen = rulesFor(wanted, types), hits = useMemo(() => (side === "taken" ? taken : dealt)(types, gen), [side, types, gen]);
  const team = useMemo(() => teamOf(types, all), [types, all]), them = useMemo(() => allOf(types, all), [types, all]), mine = seed && team.length ? team[(Math.floor(seed * team.length) + turn) % team.length] : undefined;
  const rail = useRef<HTMLElement>(null);
  useInView(rail, first);
  const pick = (next: string[]) => { go(next); setAdding(false); setHit(null); };
  const on = hit && hits.some((h) => h.type === hit.type && h.times === hit.times) ? hit.type : undefined;
  const fight = (h: Hit) => { setHit({ ...h, n: (hit?.n ?? 0) + 1 }); const stage = document.querySelector(`.${styles.arena}`); if (stage && stage.getBoundingClientRect().top < 100) stage.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); };

  return (
    <div className={`${shelf.room} ${styles.room}`} style={{ "--type": TYPE_COLOR[first], "--deep": worldOf(first).deep } as CSSProperties}>
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={shelf.row}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Types</h1>
          <MusicButton />
        </div>
        <nav ref={rail} className={`${shelf.rail} ${styles.rail}`} aria-label="Types">
          {TYPES.map((t) => (
            <button key={t} style={{ "--r": TYPE_COLOR[t] } as CSSProperties} aria-current={t === first || undefined} onClick={() => pick([t])}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={menuIcon(faceOf(t, all))} alt="" />{formatTerm(t)}
            </button>
          ))}
        </nav>
      </header>
      <main className={styles.main}>
        <div className={styles.top}>
          <div className={styles.fight}>
            <Arena types={types} mine={mine} all={all} hit={hit} side={side} />
            <div className={styles.keys}>
              <span className={styles.one}><TypeBar type={first} /></span>
              {second
                ? <button className={styles.one} onClick={() => pick([first])} aria-label={`Take ${formatTerm(second)} away`}><TypeBar type={second} end={<X size={20} strokeWidth={3} aria-hidden />} /></button>
                : <button className={styles.key} aria-expanded={adding} onClick={() => setAdding(!adding)}><Plus size={20} strokeWidth={3} aria-hidden />Second type</button>}
              <button className={styles.key} disabled={team.length < 2} onClick={() => { setTurn(turn + 1); setHit(null); }} aria-label="Another Pokémon"><Shuffle size={19} strokeWidth={2.6} aria-hidden /><span>Another</span></button>
            </div>
            <div className={styles.tray} data-open={adding || undefined} inert={!adding}>
              <ul aria-label="Second type">{TYPES.filter((t) => t !== first).map((t) => <li key={t}><button onClick={() => pick([first, t])}><TypeBar type={t} /></button></li>)}</ul>
            </div>
          </div>
          <div className={styles.chart}>
            <Choice label="What to look at" now={side} onPick={(s) => { setSide(s); setHit(null); }} list={[{ is: "taken", name: "Defending" }, { is: "dealt", name: "Attacking" }]} />
            <div key={key + side + gen} className={styles.groups}><Hits hits={hits} side={side} on={on} onHit={fight} /></div>
            <div className={styles.rules}>
              <h3>Rules of</h3>
              <Choice label="Rules" now={gen} onPick={(g) => { setWanted(g); setHit(null); }} list={RULES.map((r) => ({ is: r.gen, name: r.name, off: rulesFor(r.gen, types) !== r.gen }))} />
            </div>
          </div>
        </div>
        {them.length > 0 && (
          <section className={styles.all}>
            <h2>{them.length} {types.map(formatTerm).join(" and ")} Pokémon</h2>
            <ul key={key}>
              {them.map((f) => (
                <li key={f.slug ?? f.id}><Link href={bookOf(f)} prefetch={false} style={{ "--a": TYPE_COLOR[f.types[0]], "--b": TYPE_COLOR[f.types[1] ?? f.types[0]] } as CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={homePicture(f.look)} alt="" loading="lazy" draggable={false} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} onError={(e) => { const img = e.currentTarget, next = iconOfLook(f); if (img.src !== next) img.src = next; }} />
                  <b>{f.name}</b>
                </Link></li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
