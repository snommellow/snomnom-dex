"use client";

// The Abilities app: a Pokémon comes out, its ability shows itself the way it does in the games, and the battle feels it.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, Search, Shuffle, X } from "lucide-react";
import { illLine, MOVES, regionOfGen, sceneOf, SKIES, statLine, teamFor, type AbilityGame, type AbilityRow, type Holder, type Ill, type Sky } from "@/lib/abilityDex";
import { DEX_REGIONS } from "@/lib/dexRegions";
import { iconOfLook, menuIcon } from "@/lib/menuIcons";
import { clipUrl } from "@/lib/moveClips";
import { sceneUrl } from "@/lib/places";
import { weaknesses } from "@/lib/typeChart";
import { fieldOf, leftOf, teamOf, verdict, type Fighter } from "@/lib/typeMatch";
import { cryOf, Plate, recoil, strike, wait } from "./BattleParts";
import Creature from "./Creature";
import GameText from "./GameText";
import { goodbye } from "./leave";
import { Tile } from "./MovesClient";
import { MusicButton } from "./Music";
import { playCry } from "./play/cries";
import { calm } from "./ready";
import { Choice, goHash, Rail, useHash } from "./TypeParts";
import { startWeather, type Weather } from "./weatherGl";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import fight from "./BattleParts.module.css";
import page from "./MovesClient.module.css";
import styles from "./AbilitiesClient.module.css";

interface Details { games: AbilityGame[]; pics: [from: string, path: string][] }
const loaded = new Map<string, Promise<Details>>();
function load(id: string): Promise<Details> {
  let request = loaded.get(id);
  if (!request) {
    request = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/ability-details/${id}.json`).then((res) => { if (!res.ok) throw new Error(`${id}: ${res.status}`); return res.json() as Promise<Details>; });
    loaded.set(id, request);
    // Not remembered when it fails, so the next tap tries again.
    request.catch(() => loaded.delete(id));
  }
  return request;
}
const FROM: Record<string, string> = { RS: "Ruby & Sapphire", FRLG: "FireRed & LeafGreen", DP: "Diamond & Pearl", Pt: "Platinum", HGSS: "HeartGold & SoulSilver", BW: "Black & White", B2W2: "Black 2 & White 2", XY: "X & Y", ORAS: "Omega Ruby & Alpha Sapphire", SM: "Sun & Moon", USUM: "Ultra Sun & Ultra Moon", SwSh: "Sword & Shield", BDSP: "Brilliant Diamond & Shining Pearl", SV: "Scarlet & Violet", Champions: "Pokémon Champions", old: "An older game", anime: "The anime" };

/** The weather of the site, over the field only. */
function Skies({ sky }: { sky?: "rain" | "sun" | "sand" | "snow" }) {
  const host = useRef<HTMLDivElement>(null);
  // It clears up slowly, so the last of it is still there for a moment.
  useEffect(() => { if (!sky || calm()) return; const made: Weather | undefined = startWeather(host.current!); made?.show(sky); return () => { setTimeout(() => made?.stop(), 380); }; }, [sky]);
  return <div ref={host} className={styles.sky} data-on={sky ? "" : undefined} />;
}

interface Now { line?: string; banner?: true; sky?: Sky; ill?: Ill; up?: string; down?: string; own: number; foe: number }
const QUIET: Now = { own: 1, foe: 1 };

/** Shows an ability, and once more with every other `run`. Who is already there stays. */
function Stage({ row, mine, foe, run }: { row: AbilityRow; mine: Fighter; foe: Fighter; run: string }) {
  const stage = useRef<HTMLDivElement>(null), own = useRef<HTMLDivElement>(null), other = useRef<HTMLDivElement>(null), here = useRef({ own: 0, foe: 0 }), [now, setNow] = useState<Now>(QUIET), [about, setAbout] = useState(run);
  if (about !== run) { setAbout(run); setNow(QUIET); }
  const scene = useMemo(() => { const bare = new Map(weaknesses(mine.types, 9).map((w) => [w.type, w.times])); return sceneOf(row.id, weaknesses(mine.types, 9, row.id).filter((w) => w.times < bare.get(w.type)!)); }, [row, mine]);
  useEffect(() => {
    let off = false;
    const still = calm(), then = (more: Partial<Now>) => { if (!off) setNow((n) => ({ ...n, ...more })); }, rest = (ms: number) => wait(still ? 0 : ms);
    /** The other one runs into it. */
    const ram = async () => {
      const el = other.current, to = own.current;
      if (!el || !to || still) return;
      const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(), dx = (b.left + b.width / 2 - a.left - a.width / 2) * .55, dy = (b.top + b.height / 2 - a.top - a.height / 2) * .55;
      el.animate([{ transform: "none" }, { transform: `translate(${dx * -.1}px, ${dy * -.1}px)`, offset: .35 }, { transform: `translate(${dx}px, ${dy}px)`, offset: .58 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
      await wait(360);
      if (!off) recoil(to, 1, -1);
    };
    const hop = (el: HTMLElement | null, down?: boolean) => { if (!still) el?.animate(down ? [{ transform: "none" }, { transform: "scale(1.04, .88)" }, { transform: "none" }] : [{ transform: "none" }, { transform: "translateY(-9%)" }, { transform: "none" }, { transform: "translateY(-5%)" }, { transform: "none" }], { duration: down ? 520 : 560, easing: "ease-in-out" }); };
    if (own.current) own.current.style.transformOrigin = "50% 100%";
    if (other.current) other.current.style.transformOrigin = "50% 100%";
    (async () => {
      await wait(0);
      for (let n = 0; n < 26 && !(here.current.own === mine.look && here.current.foe === foe.look); n++) { await wait(100); if (off) return; }
      await rest(420);
      if (off) return;
      // What sets it off, if it waits for something.
      if (scene.kind === "guard") {
        if (scene.then === "heal") then({ own: .5 });
        then({ line: `${foe.name} attacks!` });
        await rest(560);
        if (off || !stage.current || !own.current || !other.current) return;
        await strike(stage.current, other.current, own.current, { by: scene.type, times: scene.times }, () => { if (scene.times) then({ own: leftOf(scene.times) }); });
      } else if (scene.kind === "ill" || ("hit" in scene && scene.hit)) { then({ line: `${foe.name} attacks!` }); await rest(480); if (off) return; await ram(); then({ own: .74 }); await rest(380); }
      else if (scene.kind === "heal") { then({ own: .45 }); await rest(700); }
      if (off) return;
      then({ banner: true });
      playCry(cryOf(mine), true);
      hop(own.current);
      await rest(820);
      if (off) return;
      if (scene.kind === "sky") then({ sky: scene.sky, line: scene.line });
      if (scene.kind === "stat") { const down = scene.whose === "foe"; hop(down ? other.current : own.current, down); then({ [down ? "down" : "up"]: scene.stat, line: statLine((down ? foe : mine).name, scene.stat, scene.by, down) }); }
      if (scene.kind === "ill") { hop(other.current, true); then({ ill: scene.what, line: illLine(foe.name, scene.what) }); }
      if (scene.kind === "heal") then({ own: .86, line: `${mine.name}’s HP was restored.` });
      if (scene.kind === "hurt") { if (other.current && !still) recoil(other.current, 1, 1); then({ foe: .7, line: `${foe.name} was hurt!` }); }
      if (scene.kind === "guard") {
        const gain = scene.then;
        then(gain === "heal" ? { own: .8, line: `${mine.name}’s HP was restored.` } : gain === "fire" ? { line: `The power of ${mine.name}’s Fire-type moves rose!` } : gain ? { up: gain[0], line: statLine(mine.name, ...gain) } : { line: verdict(scene.times, mine.name) });
        if (gain) hop(own.current);
      }
      if (scene.kind === "tell") then({ line: scene.line?.replaceAll("X", mine.name) ?? `${mine.name}’s ${row.name} is at work!` });
    })();
    return () => { off = true; };
    // It is played once for each run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const field = fieldOf(mine.types[0]), moving = now.sky && MOVES[now.sky];
  return (
    <>
      <div ref={stage} className={`${fight.stage} ${styles.stage}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={field} ref={goodbye} className={fight.field} src={sceneUrl(field)} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {now.sky && !moving && <img key={now.sky} ref={goodbye} className={styles.ground} src={`https://play.pokemonshowdown.com/fx/${SKIES[now.sky]}`} alt="" />}
        <div key={`f${foe.look}`} ref={goodbye} className={fight.foe}><div ref={other}><Creature who={foe} flies={!!foe.flies} onHere={() => { here.current.foe = foe.look; }} /></div></div>
        <div key={`m${mine.look}`} ref={goodbye} className={fight.own}><div ref={own}><Creature who={mine} flies={!!mine.flies} onHere={() => { here.current.own = mine.look; }} /></div></div>
        <Skies sky={moving} />
        <Plate key={`pf${foe.look}`} f={foe} left={now.foe} away ill={now.ill} stat={now.down ? { name: now.down, down: true } : undefined} />
        <Plate key={`pm${mine.look}`} f={mine} left={now.own} stat={now.up ? { name: now.up } : undefined} />
        {now.banner && <p className={styles.banner}><span>{mine.name}’s</span><b>{row.name}</b></p>}
      </div>
      <p className={fight.says} role="status"><GameText text={now.line ?? `Here comes ${mine.name}!`} /></p>
    </>
  );
}

/** One picture of it in a game. Poképédia sometimes fails the first time it is asked. */
function Shot({ from, path, name }: { from: string; path: string; name: string }) {
  const [tries, setTries] = useState(0), src = clipUrl(path) + (tries > 1 ? `?${tries}` : ""), again = () => { if (tries < 3) setTimeout(() => setTries(tries + 1), 500 + tries * 700); }, alt = `${name}: ${FROM[from] ?? from}`;
  return (
    <figure className={styles.shot}>
      {path.endsWith(".mp4")
        ? <video key={src} src={src} muted loop playsInline controls={calm()} autoPlay={!calm()} aria-label={alt} onLoadedData={(e) => { e.currentTarget.dataset.here = ""; }} onError={again} />
        // eslint-disable-next-line @next/next/no-img-element
        : <img key={src} src={src} alt={alt} loading="lazy" onLoad={(e) => { const img = e.currentTarget; img.dataset.here = ""; if (img.naturalWidth <= 256) img.dataset.dots = ""; }} onError={again} />}
      <figcaption>{FROM[from] ?? from}</figcaption>
    </figure>
  );
}

function Who({ game, who }: { game: AbilityGame; who: Record<number, Fighter> }) {
  const them = (hidden: boolean): Holder[] => game.who.filter(([look, h]) => !!h === hidden && who[look]), list = [["Can have it", them(false)], ["As its hidden ability", them(true)]] as const;
  return list.map(([label, all]) => all.length > 0 && <section key={label} className={page.group}><h3>{label} <small>{all.length}</small></h3><ul className={page.them}>{all.map(([look]) => <Tile key={look} look={look} p={who[look]} />)}</ul></section>);
}

export default function AbilitiesClient({ rows, who }: { rows: AbilityRow[]; who: Record<number, Fighter> }) {
  const hash = useHash(), row = rows.find((r) => r.id === hash) ?? rows.find((r) => r.id === "intimidate") ?? rows[0];
  const tabs = useMemo(() => [...new Set(rows.map((r) => r.gen))].sort((a, b) => a - b).map((gen) => { const name = regionOfGen(gen), region = DEX_REGIONS.find((r) => r.name === name); return { is: String(gen), name, color: region?.color ?? "#3d4454", face: region?.hosts[0] ?? 132 }; }), [rows]);
  const [query, setQuery] = useState(""), [side, setSide] = useState<"list" | "who" | "pics">("list"), [wanted, setWanted] = useState<string | null>(null), [turn, setTurn] = useState({ id: "", n: 0, again: 0 });
  const [found, setFound] = useState<{ id: string; it: Details | null } | null>(null), [retry, setRetry] = useState(0);
  useEffect(() => {
    let off = false;
    load(row.id).then((it) => { if (!off) setFound({ id: row.id, it }); }, () => { if (!off) setFound({ id: row.id, it: null }); });
    return () => { off = true; };
  }, [row.id, retry]);
  const details = found?.id === row.id ? found.it : undefined, game = details?.games.find((g) => g.code === wanted) ?? details?.games[0], pics = details?.pics ?? [];
  const team = useMemo(() => { const all = details?.games.flatMap((g) => g.who) ?? []; return teamFor(row.id, all.filter(([look], i) => who[look] && all.findIndex((x) => x[0] === look) === i), (look) => who[look].might); }, [details, row.id, who]);
  const { n, again } = turn.id === row.id ? turn : { n: 0, again: 0 }, mine = who[(n && team.length ? team[n % team.length] : undefined) ?? row.host];
  const foe = useMemo(() => {
    const bare = new Map(weaknesses(mine.types, 9).map((w) => [w.type, w.times])), scene = sceneOf(row.id, weaknesses(mine.types, 9, row.id).filter((w) => w.times < bare.get(w.type)!)), all = Object.values(who);
    const them = teamOf([scene.kind === "guard" ? scene.type : "normal"], all).filter((f) => f.id !== mine.id && !f.slug && f.might < 546);
    return them[([...row.id].reduce((a, c) => a + c.charCodeAt(0), 0) + n) % them.length] ?? all[0];
  }, [row.id, mine, who, n]);

  const words = query.toLowerCase().split(/[\s-]+/).filter(Boolean), called = words.length ? rows.filter((r) => words.every((w) => r.name.toLowerCase().includes(w))) : null, does = words.length ? rows.filter((r) => !called!.includes(r) && words.every((w) => r.says.toLowerCase().includes(w))) : [];
  const own = useMemo(() => rows.filter((r) => r.gen === row.gen), [rows, row.gen]), panel = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), watch = useRef<HTMLDivElement>(null), region = regionOfGen(row.gen), world = DEX_REGIONS.find((r) => r.name === region)?.color ?? "#3d4454";
  const behavior = () => (calm() ? "auto" : "smooth") as ScrollBehavior;
  const pick = (to: string) => { goHash(to); const top = watch.current?.getBoundingClientRect().top ?? 200; if (top < 170 || top > innerHeight * .5) watch.current?.scrollIntoView({ block: "start", behavior: behavior() }); };
  const search = (text: string) => { setQuery(text); setSide("list"); if (text && matchMedia("(max-width: 900px)").matches) panel.current?.scrollIntoView({ block: "start" }); };
  useEffect(() => {
    const el = strip.current, on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: behavior() });
  }, [game?.code, row.id]);

  const key = (r: AbilityRow) => (
    <li key={r.id}><button className={styles.key} aria-pressed={r === row} onClick={() => pick(r.id)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={iconOfLook(who[r.host])} alt="" loading="lazy" onError={(e) => { const img = e.currentTarget, next = menuIcon(who[r.host].id); if (img.src !== next) img.src = next; }} /><b>{r.name}</b>
    </button></li>
  );
  const group = (name: string, list: AbilityRow[]) => list.length > 0 && <section className={page.group}><h3>{name} <small>{list.length}</small></h3><ul className={page.list}>{list.map(key)}</ul></section>;
  return (
    <div className={`${shelf.room} ${page.room}`} style={{ "--type": world, "--deep": world } as CSSProperties}>
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${page.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Abilities</h1>
          <div className={shelf.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => search(e.target.value)} placeholder="Find an ability" aria-label="Find an ability, by its name or what it does" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <MusicButton />
        </div>
        <Rail label="Regions" tabs={tabs} now={String(row.gen)} onPick={(gen) => { setQuery(""); setSide("list"); const first = rows.filter((r) => r.gen === Number(gen)); pick((first.find((r) => STARS.has(r.id)) ?? first[0]).id); }} />
      </header>
      <main className={page.main}>
        <div ref={watch} className={page.watch}>
          <section className={page.tv} aria-label={row.name}>
            <header className={styles.head}>
              <h2 style={{ "--len": Math.max(10, row.name.length) } as CSSProperties}>{row.name}</h2>
              <button onClick={() => setTurn({ id: row.id, n, again: again + 1 })} aria-label="Show it again" title="Show it again"><RotateCcw size={21} strokeWidth={2.8} aria-hidden /></button>
              <button disabled={team.length < 2} onClick={() => setTurn({ id: row.id, n: n + 1, again })} aria-label="Another Pokémon" title="Another Pokémon"><Shuffle size={21} strokeWidth={2.8} aria-hidden /></button>
            </header>
            <Stage run={`${row.id} ${mine.look} ${n} ${again}`} row={row} mine={mine} foe={foe} />
            <div ref={strip} className={page.games} role="group" aria-label="Game">{details?.games.map((g) => <button key={g.code} aria-pressed={g === game} onClick={() => setWanted(g.code)}>{g.name}</button>)}</div>
            <p className={page.says}>{details === null ? <span>This ability didn’t load. <button onClick={() => setRetry(retry + 1)}>Try again</button></span> : <GameText text={game?.says ?? row.says} />}</p>
          </section>
        </div>
        <div ref={panel} className={page.side}>
          <Choice label="What to look at" now={side} onPick={setSide} list={[{ is: "list", name: called ? `${called.length + does.length} found` : region }, { is: "who", name: "Who has it" }, { is: "pics", name: "Pictures" }]} />
          <div key={side === "list" ? (called ? "?" : region) : side + row.id + (side === "who" ? game?.code : "")} className={page.scroll}>
            {side === "who" ? game && <Who game={game} who={who} />
              : side === "pics" ? (pics.length ? <div className={styles.shots}>{pics.map(([from, path]) => <Shot key={path} from={from} path={path} name={row.name} />)}</div> : details && <p className={page.nobody}>No picture of this one yet.</p>)
              : called ? (called.length + does.length ? <>{group("Called that", called)}{group("Does that", does)}</> : <p className={page.nobody}>No ability is called that or does that.</p>)
              : <section className={page.group}><h3>New in {region} <small>{own.length}</small></h3><ul className={page.list}>{own.map(key)}</ul></section>}
          </div>
        </div>
      </main>
    </div>
  );
}
/** What a region opens with. */
const STARS = new Set(["intimidate", "snow-warning", "sand-rush", "protean", "disguise", "intrepid-sword", "good-as-gold"]);
