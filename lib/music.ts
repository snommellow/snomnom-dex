// Music in the background, for whoever turns it on. Every tune is by Juhani Junkala (SubspaceAudio), who gave them away for
// anything (CC0). They come from the Internet Archive, which lets a page listen in, so that the Jukebox can move with them.
const KEY = "snomnom-music", OWN = "snomnom-jukebox", ROOT = "https://archive.org/download/";
export const COMPOSER = "Juhani Junkala", NONE = "none", EVERY = "*";
/** One of his packs on the Internet Archive, by what it is for. `before` is what its files start with. */
export interface Pack { name: string; at: string; before: string }
export interface Tune { name: string; file: string; pack: Pack; /** Where in the games it could be heard: that place is its cover. */ place: string; /** Who plays it there. */ band: number[] }
const pack = (name: string, at: string, before: string, list: [file: string, place: string, band: number[], name?: string][]): Tune[] => {
  const own: Pack = { name, at: `JuhaniJunkala${at}`, before };
  return list.map(([file, place, band, called]) => ({ name: called ?? file.replace(/^\S*\d+\S* - /, ""), file: `${own.at}/${before}${file}`, pack: own, place, band }));
};
export const TUNES: Tune[] = [
  ...pack("Towns", "-JRPGpack2Town", "Town", [["1 - Home Town", "Pallet Town, Kanto", [39, 25, 16]], ["2 - Where Time Stands Still", "Azalea Town, Johto", [251, 79, 213]], ["3 - Sunshine Coast", "Seaside Cave, Unova", [272, 278, 580]], ["4 - Bazaar", "Castelia City, Unova", [441, 52, 572]]]),
  ...pack("Exploring", "-JRPGpack1-Exploration", "Exploration", [["1 - Grasslands", "Route 1, Galar", [813, 831, 821]], ["2 - Military Base", "Fuego Ironworks, Sinnoh", [448, 82, 624]], ["3 - Tha'el Mines", "Mt. Moon, Kanto", [35, 95, 74]], ["4 - Prairie Nights", "Newmoon Island, Sinnoh", [402, 197, 164]], ["5 - Sneaking Around", "Glimwood Tangle, Galar", [302, 859, 877]], ["6 - Tropical Island", "Exeggutor Island, Alola", [741, 763, 182]]]),
  ...pack("Calm", "-JRPGpack4calm", "Calm", [["1 - A Place I Call Home", "New Bark Town, Johto", [175, 162, 183]], ["2 - Childhood Friends", "Iki Town, Alola", [722, 725, 728]], ["3 - Peaceful Days", "Lake Verity, Sinnoh", [481, 399, 393]], ["4 - Sand Castles", "Isle of Armor, Galar", [98, 769, 120]], ["5 - Summer Memories", "Heahea Beach, Alola", [743, 731, 771]], ["6 - Innocence", "Trophy Garden, Sinnoh", [492, 311, 312]]]),
  ...pack("Dark", "-JRPGpack3Evil", "Evil", [["1 - Ancient Evil Awakens", "Distortion World, Sinnoh", [487, 442, 477]], ["2 - Catacombs", "Relic Castle, Unova", [563, 562, 607]], ["3 - Apocalypse", "Stark Mountain, Sinnoh", [383, 485, 323]], ["4 - Witch's Lair", "Old Chateau, Sinnoh", [429, 858, 198]], ["5 - Whispers From Beyond", "Pokémon Tower, Kanto", [93, 105, 92]]]),
  ...pack("Battle", "-JRPGpack5action", "Action", [["1 - Encounter With The Witches", "Slumbering Weald, Galar", [655, 856, 561]], ["2 - Army Approaching", "Dragonspiral Tower, Unova", [865, 870, 863]], ["3 - Preparing For Battle", "Victory Road, Kanto", [257, 68, 106]]]),
  ...pack("Battle", "-EpicBossBattleSeamlesslyLooping", "Juhani Junkala - ", [["Epic Boss Battle [Seamlessly Looping]", "Sky Pillar, Hoenn", [384, 373, 376], "Epic Boss Battle"]]),
  ...pack("Retro", "fiveactionchiptunes", "Juhani Junkala [Retro Game Music Pack] ", [["Level 1", "Goldenrod City, Johto", [137, 100, 239]], ["Level 2", "Power Plant, Kanto", [125, 81, 101]], ["Level 3", "Mossdeep City, Hoenn", [386, 344, 337]], ["Ending", "Bell Tower, Johto", [250, 179, 163]]]),
  ...pack("Retro", "-ChiptuneAdventures", "Juhani Junkala [Chiptune Adventures] ", [["1. Stage 1", "Saffron City, Kanto", [474, 122, 56], "Stage 1"], ["2. Stage2", "Sunyshore City, Sinnoh", [405, 479, 417], "Stage 2"], ["3. Boss Fight", "Spear Pillar, Sinnoh", [483, 484, 474], "Boss Fight"]]),
];
/** Every app has a tune of its own, as every town and route in the games, while there are enough of them. */
const AT: Record<string, string> = { "": "Home Town", pokedex: "Grasslands", settings: "Where Time Stands Still", trainers: "Bazaar", journey: "Childhood Friends", tcg: "Sand Castles", binder: "Peaceful Days", "my-pokemon": "Prairie Nights", "day-care": "A Place I Call Home", "who-is-that": "Tropical Island", simulation: "Sunshine Coast", themes: "Summer Memories", jukebox: "Level 1" };
/** What somebody chose: a tune's name or `NONE`, by app, and under `EVERY` for all of them. */
export type Choices = Readonly<Record<string, string>>;
export const appOf = (path: string) => path.split("/").filter(Boolean)[0] ?? "";
const named = (name?: string) => TUNES.find((t) => t.name === name);
/** `path` as in the address. An app nobody picked a tune for still always has the same one. */
export function tuneFor(path: string, chosen: Choices = {}): Tune | null {
  const at = appOf(path), wish = Object.hasOwn(chosen, at) ? chosen[at] : chosen[EVERY];
  if (wish === NONE) return null;
  return named(wish) ?? named(AT[at]) ?? TUNES[[...at].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7) % TUNES.length];
}
interface Kept { chosen: Choices; /** From 0 to 1. */ loud: number; again: boolean }
const NEW: Kept = { chosen: {}, loud: 0.4, again: false };
/** What was saved, without whatever makes no sense. */
export function readKept(saved: string | null): Kept {
  try {
    const v = JSON.parse(saved ?? "null") as Partial<Kept> | null;
    if (!v || typeof v !== "object") return NEW;
    return {
      chosen: Object.fromEntries(Object.entries(v.chosen ?? {}).filter(([, name]) => name === NONE || named(name))),
      loud: typeof v.loud === "number" && v.loud >= 0 && v.loud <= 1 ? v.loud : NEW.loud, again: v.again === true,
    };
  } catch { return NEW; }
}

let kept: Kept | undefined, at = "", left: { file: string; time: number } | null = null;
const mine = () => (kept ??= typeof localStorage === "undefined" ? NEW : (() => { try { return readKept(localStorage.getItem(OWN)); } catch { return NEW; } })());
function keep(next: Partial<Kept>) { kept = { ...mine(), ...next }; try { localStorage.setItem(OWN, JSON.stringify(kept)); } catch { /* private browsing: just this once */ } }
/** Even at its loudest it stays behind the cries. */
const level = () => mine().loud * 0.55;
let on: boolean | undefined, now: Tune | null = null, player: HTMLAudioElement | null = null, stuck = false;
const listeners = new Set<() => void>(), tell = () => listeners.forEach((l) => l());
/** Quieter or louder over half a second, then `then`. */
function fade(audio: HTMLAudioElement, to: number, then?: () => void) {
  const from = audio.volume, began = performance.now();
  const timer = setInterval(() => {
    const p = Math.min(1, (performance.now() - began) / 600);
    // Another one has taken it over.
    if (audio.dataset.to !== String(to)) return clearInterval(timer);
    audio.volume = from + (to - from) * p;
    if (p === 1) { clearInterval(timer); then?.(); }
  }, 30);
}
function hush() {
  const old = player;
  player = null;
  if (!old) return;
  left = { file: old.dataset.file!, time: old.currentTime };
  old.dataset.to = "0";
  fade(old, 0, () => { old.pause(); old.removeAttribute("src"); });
}
function start() {
  if (!music.on() || !now || document.hidden) return;
  const { file } = now;
  if (player?.dataset.file !== file) {
    hush();
    player = new Audio();
    // So that the Jukebox may listen in.
    player.crossOrigin = "anonymous";
    // Not every browser knows the first kind.
    player.src = ROOT + `${file}.${player.canPlayType('audio/ogg; codecs="vorbis"') ? "ogg" : "mp3"}`.split("/").map(encodeURIComponent).join("/");
    player.dataset.file = file;
    player.volume = 0;
    // It goes on where it stopped.
    if (left?.file === file) player.currentTime = left.time;
    player.addEventListener("ended", () => music.skip(1));
  }
  const it = player, loud = level();
  // In the Jukebox the next one follows. Anywhere else a place keeps its tune.
  it.loop = at !== "jukebox" || mine().again;
  it.dataset.to = String(loud);
  it.play().then(() => { stuck = false; if (player === it) fade(it, loud); }, () => { stuck = true; });
}
let hall: AudioContext | undefined;
const ears = new WeakMap<HTMLAudioElement, { ear: AnalyserNode; heard: Uint8Array<ArrayBuffer> } | null>();
/** Leads the sound past an ear on its way out. Not before there is a room that lets it through, or it would go silent. */
function listenIn(audio: HTMLAudioElement) {
  const known = ears.get(audio);
  if (known !== undefined) return known;
  try {
    hall ??= new AudioContext();
    if (hall.state !== "running") { void hall.resume().catch(() => {}); return null; }
    const ear = hall.createAnalyser();
    ear.fftSize = 2048; ear.smoothingTimeConstant = 0.72; ear.minDecibels = -78; ear.maxDecibels = -22;
    hall.createMediaElementSource(audio).connect(ear).connect(hall.destination);
    const own = { ear, heard: new Uint8Array(ear.frequencyBinCount) };
    ears.set(audio, own);
    return own;
  } catch { ears.set(audio, null); return null; }
}
export const music = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  /** Off, until somebody asks for it. */
  on: () => { if (on === undefined) try { on = localStorage.getItem(KEY) === "on"; } catch { on = false; } return on; },
  set(next: boolean) {
    on = next;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* private browsing: just this once */ }
    if (next) start(); else hush();
    tell();
  },
  now: () => now,
  /** Somewhere else, with another tune. Into the Jukebox it comes along. */
  go(path: string) {
    at = appOf(path);
    const next = (at === "jukebox" && now) || tuneFor(path, mine().chosen);
    if (next === now) return start();
    now = next;
    if (now) start(); else hush();
    tell();
  },
  play(next: Tune) { now = next; music.set(true); },
  skip(by: number) { if (now) music.play(TUNES[(TUNES.indexOf(now) + by + TUNES.length) % TUNES.length]); },
  chosen: () => mine().chosen,
  /** A tune's name or `NONE` for an app, or for `EVERY` one. Without a name everything is as it was. */
  choose(app: string, name?: string) {
    const rest = app === EVERY ? {} : Object.fromEntries(Object.entries(mine().chosen).filter(([k]) => k !== app));
    keep({ chosen: name ? { ...rest, [app]: name } : rest });
    if (at !== "jukebox") music.go(at);
    tell();
  },
  /** Turned on in an app that was to be silent. */
  wake() { if (!now) { const own = tuneFor(at)!; music.choose(at, own.name); } music.set(true); },
  again: () => mine().again,
  repeat(next: boolean) { keep({ again: next }); if (player) player.loop = next; tell(); },
  loud: () => mine().loud,
  volume(loud: number) { keep({ loud }); if (player) { player.dataset.to = String(level()); player.volume = level(); } tell(); },
  /** How much there is of each pitch right now, low to high, from 0 to 1. Nothing without sound, or where that can't be heard. Only after
   * a press, as browsers want it. */
  bars(many: number): number[] | undefined {
    if (!player || player.paused || !on) return;
    const own = listenIn(player);
    if (!own) return;
    own.ear.getByteFrequencyData(own.heard);
    // Every bar covers as many notes as the next: 60 to 9000 hertz.
    const step = own.ear.context.sampleRate / own.ear.fftSize;
    return Array.from({ length: many }, (_, i) => {
      const from = Math.floor((60 * 150 ** (i / many)) / step), to = Math.max(from + 1, Math.floor((60 * 150 ** ((i + 1) / many)) / step));
      let most = 0;
      for (let k = from; k < to; k++) most = Math.max(most, own.heard[k] ?? 0);
      return most / 255;
    });
  },
  time: () => ({ at: player?.currentTime ?? (left && left.file === now?.file ? left.time : 0), long: player && Number.isFinite(player.duration) ? player.duration : 0 }),
  seek(time: number) { if (player) player.currentTime = time; },
  /** Browsers allow no sound before the first press, so it begins with that one. It is quiet while you are in another tab. */
  listen() {
    const press = () => { if (hall?.state === "suspended") void hall.resume().catch(() => {}); if (stuck) { stuck = false; start(); } }, seen = () => { if (document.hidden) player?.pause(); else { if (hall?.state === "suspended") void hall.resume().catch(() => {}); if (player || music.on()) start(); } };
    addEventListener("pointerup", press);
    addEventListener("keyup", press);
    document.addEventListener("visibilitychange", seen);
    return () => { removeEventListener("pointerup", press); removeEventListener("keyup", press); document.removeEventListener("visibilitychange", seen); hush(); };
  },
};
