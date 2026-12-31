import { useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Pencil, Search } from "lucide-react";
import { artwork } from "@/lib/menuIcons";
import type { DexEntry } from "@/lib/pokedexDetails";
import { formatName } from "@/lib/pokemonNames";
import { flight, kg, metres, PLAYER_SIZE, playersOf, tip, trainersIn, verdict, type Side } from "@/lib/sizeCheck";
import type { Standin } from "@/lib/trainerFigures";
import DexPicker from "./DexPicker";
import { useDexIndex, useStandins } from "./useDexIndex";
import { useTrimmed, type Trim } from "./useTrimmed";
import styles from "./BookPages.module.css";


export interface Sized { name: string; image: string; trim?: Trim; heightM?: number; weightKg?: number; flies?: boolean }
type Rival = "you" | "pokemon";
// Your own size only once you have filled it in.
interface Saved { rival: Rival; cm?: number; kg?: number; pokemon?: Sized }

// Stays in this browser, so the scale remembers you in the next book.
const KEY = "weigh-in";
const FRESH: Saved = { rival: "you" };
// Who you picked to be, by the book you did it in. In every other book its region's boy or girl steps on, by chance.
const picked = new Map<string, Side | Standin>();
function remembered(): Saved {
  try { return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return FRESH; }
}

function Figure({ of, trim }: { of: Sized; trim: Trim }) {
  return (
    <span className={styles.figure} style={{ aspectRatio: trim.aspect }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={of.image} alt="" referrerPolicy="no-referrer"
        style={{ imageRendering: of.trim && "pixelated", width: `${100 / trim.w}%`, height: `${100 / trim.h}%`, left: `${(-trim.x / trim.w) * 100}%`, top: `${(-trim.y / trim.h) * 100}%` }} />
    </span>
  );
}

// The game sprites come with their edges measured, everything else is measured here.
function useTrims(left: Sized, right: Sized): [Trim | null, Trim | null] {
  const a = useTrimmed(left.trim ? null : left.image), b = useTrimmed(right.trim ? null : right.image);
  return [left.trim ?? a, right.trim ?? b];
}
function trimOf({ box }: Standin): Trim | undefined {
  if (!box) return undefined;
  const [x, y, w, h, W, H] = box;
  return { x: x / W, y: y / H, w: w / W, h: h / H, aspect: w / h };
}

type Order = "number" | "most" | "least";
const ORDERS: Record<"weight" | "height", Record<Order, string>> = {
  weight: { number: "Number", most: "Heaviest", least: "Lightest" },
  height: { number: "Number", most: "Tallest", least: "Shortest" },
};

// Sizes on the stage are in hundredths of its width (--u in the styles).
const FIGURE = { tall: 30, wide: 34 };
const ROOM = { tall: 47, wide: 76 };

// The Poké Ball the plank balances on. It rolls along a little as the plank tips.
function Ball() {
  return (
    <svg className={styles.ball} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="47" fill="#f4f4fa" />
      <path d="M3 50a47 47 0 0 1 94 0z" fill="#e8353d" />
      <path d="M50 97A47 47 0 0 0 97 50 47 47 0 0 0 78 12 52 52 0 0 1 20 86a47 47 0 0 0 30 11z" fill="#1a1630" opacity=".17" />
      <path d="M16 38a37 37 0 0 1 20-21" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".85" />
      <path d="M3 50h94" stroke="#1a1630" strokeWidth="10" />
      <circle cx="50" cy="50" r="47" fill="none" stroke="#1a1630" strokeWidth="6" />
      <circle cx="50" cy="50" r="15" fill="#fff" stroke="#1a1630" strokeWidth="6.5" />
      <circle cx="50" cy="50" r="6" fill="#fff" stroke="#1a1630" strokeWidth="2.5" />
    </svg>
  );
}

function Scale({ left, right, ground }: { left: Sized; right: Sized; ground: ReactNode }) {
  const [a, b] = useTrims(left, right);
  const { angle, toss } = left.weightKg && right.weightKg ? tip(left.weightKg, right.weightKg) : { angle: 0, toss: 0 };
  const tall = (t: Trim) => Math.min(FIGURE.tall, FIGURE.wide / t.aspect);
  const thrown = (side: "left" | "right") => (toss && (angle > 0 ? "left" : "right") === side && toss) || undefined;
  // The view follows whoever is thrown up through the sky and back down.
  return (
    <div className={styles.air} data-flight={(a && b && toss) || undefined}>
      <div className={styles.sky} />
      <div className={styles.ground}>{ground}</div>
      {a && b && (
        <div className={styles.scale} data-toss={toss || undefined} style={{ "--to": `${angle}deg`, "--toss": toss } as CSSProperties}>
          <Ball />
          <div className={styles.plank}><i /><i /></div>
          <div className={styles.left} data-thrown={thrown("left")} data-flies={left.flies || undefined} style={{ height: `calc(${tall(a)} * var(--u))` }}><Figure of={left} trim={a} /></div>
          <div className={styles.right} data-thrown={thrown("right")} data-flies={right.flies || undefined} style={{ height: `calc(${tall(b)} * var(--u))` }}><Figure of={right} trim={b} /></div>
        </div>
      )}
    </div>
  );
}

// Marks on the ruler: a round number of metres apart, no more than twelve of them.
const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];

function Heights({ left, right, ground, tall }: { left: Sized; right: Sized; ground: ReactNode; tall: boolean }) {
  const [a, b] = useTrims(left, right);
  const ready = a && b && left.heightM && right.heightM;
  if (!ready) return <div className={styles.ground}>{ground}</div>;
  const top = Math.max(left.heightM!, right.heightM!);
  const perMetre = Math.min((tall ? 100 : ROOM.tall - 5) / top, ROOM.wide / (left.heightM! * a.aspect + right.heightM! * b.aspect));
  const [wa, wb] = [left.heightM! * a.aspect * perMetre, right.heightM! * b.aspect * perMetre];
  const gap = (87 - wa - wb) / 3;
  const pair = [
    { of: left, trim: a, x: 11 + gap + wa / 2, w: wa }, { of: right, trim: b, x: 11 + gap * 2 + wa + wb / 2, w: wb },
  ];
  // It opens close up on the smaller one, then draws back until the bigger one fits.
  const small = left.heightM! <= right.heightM! ? pair[0] : pair[1];
  const near = Math.min(24, top / small.of.heightM!);
  const seen = (tall ? 128 : 46) / perMetre;
  const step = STEPS.find((n) => seen / n <= 12) ?? 100;
  const marks = Array.from({ length: Math.floor(seen / step) + 1 }, (_, i) => Number((i * step).toFixed(1)));
  return (
    <div className={styles.heights} style={{ "--near": near, "--at": small.x, "--lasts": `${near > 1.4 ? 1.1 + Math.min(1.3, near * 0.13) : 0.1}s` } as CSSProperties}>
      <div className={styles.ground}>{ground}</div>
      <ol className={styles.ruler}>
        {marks.map((m) => <li key={m} style={{ bottom: `calc(${m * perMetre} * var(--u))` }}>{m}</li>)}
        <li className={styles.unit}>m</li>
      </ol>
      <div className={styles.pair}>
        {pair.map(({ of, trim, x }, i) => (
          <div key={i} style={{ left: `calc(${x} * var(--u))`, height: `calc(${of.heightM! * perMetre} * var(--u))` }}><Figure of={of} trim={trim} /></div>
        ))}
      </div>
      {pair.map(({ of, x }, i) => (
        <p key={i} className={styles.tag} style={{ bottom: `calc(${of.heightM! * perMetre} * var(--u))`, "--x": x } as CSSProperties}><b>{metres(of.heightM!)}</b></p>
      ))}
    </div>
  );
}

function Amount({ label, unit, value, max, onChange }: { label: string; unit: string; value: number; max: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  return (
    <label>
      {label}
      <span>
        <input
          inputMode="decimal" value={text} maxLength={5}
          onChange={(e) => {
            const typed = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
            setText(typed);
            if (Number(typed) > 0 && Number(typed) <= max) onChange(Number(typed));
          }}
          onBlur={() => setText(String(value))}
        />
        {unit}
      </span>
    </label>
  );
}

export default function SizePage({ pokemon, place, game, ground, leftPage }: {
  pokemon: Sized;
  place?: string;
  // Set when one game is open: then its players and trainers come first.
  game?: string;
  // A picture of where it lives, to stand on.
  ground: ReactNode;
  // In an open book the scale has the left page to itself.
  leftPage: HTMLElement | null;
}) {
  const [kind, setKind] = useState<"weight" | "height">("weight");
  const [saved, setSaved] = useState(remembered);
  const [choosing, setChoosing] = useState<"you" | "pokemon" | null>(null);
  const [look, setLook] = useState<Side | Standin>(() => (picked.get(`${pokemon.name} ${game}`) ?? (Math.random() < 0.5 ? "boy" : "girl")));
  const [order, setOrder] = useState<Order>("number");
  const [query, setQuery] = useState("");
  const [weighings, setWeighings] = useState(0);
  const [index, retry] = useDexIndex();
  const [trainers, retryTrainers] = useStandins();

  function save(change: Partial<Saved>) {
    const next = { ...saved, ...change };
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private browsing: just this once */ }
  }

  const players = playersOf(place, game), locals = trainersIn(game);
  const side = typeof look === "string" ? look : "boy";
  const me = typeof look === "string" ? players[look] : look;
  const mine = { kg: saved.kg ?? PLAYER_SIZE[side].kg, cm: saved.cm ?? PLAYER_SIZE[side].cm };
  const other = saved.rival === "pokemon" && saved.pokemon;
  const rival: Sized = other || { name: "You", image: me.image, trim: typeof look === "string" ? undefined : trimOf(look), heightM: mine.cm / 100, weightKg: mine.kg };
  const key = `${weighings} ${kind} ${rival.name} ${rival.image} ${pokemon.image}`;
  const [result, times] = kind === "weight"
    ? verdict(kind, { name: rival.name, size: rival.weightKg }, { name: pokemon.name, size: pokemon.weightKg })
    : verdict(kind, { name: rival.name, size: rival.heightM }, { name: pokemon.name, size: pokemon.heightM });
  const amount = (of: Sized) => kind === "weight" ? (of.weightKg ? kg(of.weightKg) : "??? kg") : (of.heightM ? metres(of.heightM) : "??? m");

  const wanted = query.trim().toLowerCase();
  const found = Array.isArray(index) ? index.filter((p) => !wanted || formatName(p.name).toLowerCase().includes(wanted) || String(p.id) === wanted) : [];
  const measure = kind === "weight" ? "weightKg" : "heightM";
  if (order !== "number") found.sort((a, b) => (a[measure] && b[measure] ? (order === "most" ? b[measure] - a[measure] : a[measure] - b[measure]) : Number(!a[measure]) - Number(!b[measure])) || a.id - b.id);
  const people = Array.isArray(trainers) ? trainers.filter((t) => !wanted ? !locals || locals.includes(t.region) : t.name.toLowerCase().includes(wanted) || t.region.toLowerCase() === wanted) : [];
  function become(as: Side | Standin) {
    picked.set(`${pokemon.name} ${game}`, as);
    setLook(as);
  }
  function pick(p: DexEntry) {
    save({ rival: "pokemon", pokemon: { name: formatName(p.name), image: artwork(p.id), heightM: p.heightM, weightKg: p.weightKg, flies: p.flies } });
    setChoosing(null);
    setQuery("");
  }

  const flies = kind === "weight" && rival.weightKg && pokemon.weightKg ? tip(rival.weightKg, pokemon.weightKg) : null;
  const flown = flies ? flight(flies.angle > 0 ? rival.name : pokemon.name, flies.toss) : undefined;
  const panel = choosing ?? (leftPage ? saved.rival : null);

  const stage = (
    <div className={styles.stage} aria-hidden>
      {kind === "weight"
        ? <Scale key={key} left={rival} right={pokemon} ground={ground} />
        : <Heights key={key} left={rival} right={pokemon} ground={ground} tall={!!leftPage} />}
    </div>
  );

  const find = (label: string) => (
    <label className={styles.find}>
      <Search size={18} aria-hidden />
      <span className="sr-only">{label}</span>
      <input value={query} placeholder={label} onChange={(e) => setQuery(e.target.value)} />
    </label>
  );

  return (
    <div className={styles.sizePage} data-spread={!!leftPage || undefined}>
      {leftPage && createPortal(stage, leftPage)}
      <div className={styles.kinds} role="group" aria-label="Compare">
        <button aria-pressed={kind === "weight"} onClick={() => setKind("weight")}>Weight Check</button>
        <button aria-pressed={kind === "height"} onClick={() => setKind("height")}>Height Check</button>
      </div>

      <div className={styles.rivals} role="group" aria-label="Who to compare with">
        <button aria-pressed={(choosing ?? saved.rival) === "you"} onClick={() => { save({ rival: "you" }); setChoosing(null); setQuery(""); }}>You</button>
        <button
          aria-pressed={(choosing ?? saved.rival) === "pokemon"}
          onClick={() => {
            setQuery("");
            if (saved.rival === "you" && saved.pokemon) { save({ rival: "pokemon" }); setChoosing(null); } else setChoosing("pokemon");
          }}
        >
          Another Pokémon
        </button>
      </div>

      {(leftPage || !choosing) && (
        <>
          {!leftPage && stage}
          <div className={styles.names}>
            {leftPage ? <p><span>{rival.name}</span><b>{amount(rival)}</b></p> : (
              <button onClick={() => setChoosing(other ? "pokemon" : "you")} aria-label={other ? `${rival.name}, choose another Pokémon` : "Change your size and look"}>
                <span>{rival.name}<Pencil size={14} aria-hidden /></span><b>{amount(rival)}</b>
              </button>
            )}
            <p><span>{pokemon.name}</span><b>{amount(pokemon)}</b></p>
          </div>
          <div className={styles.result}>
            <p role="status"><b>{result}</b>{times && <span>{times}. </span>}{flown && <span>{flown}</span>}</p>
            <button onClick={() => setWeighings((n) => n + 1)}>Again</button>
          </div>
        </>
      )}

      {panel === "you" && (
        <div className={styles.you}>
          <div className={styles.amounts}>
            {(kind === "weight" || !leftPage) && <Amount key={`kg ${side}`} label="Your weight" unit="kg" value={mine.kg} max={999} onChange={(n) => save({ kg: n })} />}
            {(kind === "height" || !leftPage) && <Amount key={`cm ${side}`} label="Your height" unit="cm" value={mine.cm} max={300} onChange={(n) => save({ cm: n })} />}
          </div>
          {find("Find a trainer")}
          {!wanted && (
            <ul className={styles.looks}>
              {(["boy", "girl"] as const).map((s) => (
                <li key={s}>
                  <button aria-pressed={look === s} onClick={() => become(s)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={players[s].image} alt="" referrerPolicy="no-referrer" />
                    {players[s].name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {trainers === "failed" && <p className={styles.wait} role="alert">The trainers couldn&apos;t be loaded. <button onClick={retryTrainers}>Try again</button></p>}
          {Array.isArray(trainers) && !people.length && <p className={styles.wait}>No trainer called “{query.trim()}”.</p>}
          <ul className={`${styles.dex} ${styles.people}`}>
            {people.map((t) => (
              <li key={t.name}>
                <button aria-pressed={me.name === t.name} title={t.artist && `Sprite by ${t.artist}`} onClick={() => become(t.name === players.boy.name ? "boy" : t.name === players.girl.name ? "girl" : t)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.image} alt="" width={80} height={80} loading="lazy" referrerPolicy="no-referrer" data-sprite={!!t.box || undefined} />
                  <span>{t.name}</span>
                  {t.artist && <small>by {t.artist}</small>}
                </button>
              </li>
            ))}
          </ul>
          {!leftPage && <button className={styles.done} onClick={() => setChoosing(null)}>{kind === "weight" ? "Step on the scale" : "Stand next to it"}</button>}
        </div>
      )}

      {panel === "pokemon" && (
        <div className={styles.choose}>
          {find("Find a Pokémon")}
          <div className={styles.orders} role="group" aria-label="Sort by">
            {(["number", "most", "least"] as const).map((o) => <button key={o} aria-pressed={order === o} onClick={() => setOrder(o)}>{ORDERS[kind][o]}</button>)}
          </div>
          {index === "failed" && <p className={styles.wait} role="alert">The list couldn&apos;t be loaded. <button onClick={retry}>Try again</button></p>}
          {Array.isArray(index) && !found.length && <p className={styles.wait}>No Pokémon called “{query.trim()}”.</p>}
          <DexPicker entries={found} note={(p) => (kind === "weight" ? p.weightKg && kg(p.weightKg) : p.heightM && metres(p.heightM)) || "???"} onPick={pick} />
        </div>
      )}
    </div>
  );
}
