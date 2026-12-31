// The round being played, kept while the reader looks into a book, and what they chose and their best score, kept in this browser.
import { scoreOf, type Answer, type Clue, type Round, type Way } from "./whosThat";

type Settings = Pick<Round, "from" | "clue" | "way">;
interface Game { round: Round | null; settings: Settings; best: number }
interface Saved { settings?: Partial<Settings>; best?: Record<string, number> }

const KEY = "snomnom-whos-that";
const FIRST: Game = { round: null, settings: { from: "", clue: "shape" as Clue, way: "pick" as Way }, best: 0 };
// A best score for every kind of round.
const kind = (s: Settings) => `${s.from} ${s.clue} ${s.way}`;

let now: Game | undefined, bests: Record<string, number> = {};
const listeners = new Set<() => void>();
function load(): Game {
  let saved: Saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { /* nothing saved */ }
  const { from, clue, way } = saved.settings ?? {};
  const settings: Settings = { from: typeof from === "string" ? from : "", clue: clue === "cry" ? "cry" : "shape", way: way === "type" ? "type" : "pick" };
  bests = saved.best && typeof saved.best === "object" ? saved.best : {};
  return { round: null, settings, best: Number(bests[kind(settings)]) || 0 };
}
function set(next: Game) {
  now = next;
  try { localStorage.setItem(KEY, JSON.stringify({ settings: next.settings, best: bests })); } catch { /* private browsing: just this once */ }
  listeners.forEach((l) => l());
}

export const game = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  get: () => (now ??= load()),
  none: () => FIRST,
  start({ from, clue, way, ...round }: Round) {
    game.get();
    const settings = { from, clue, way };
    set({ round: { ...round, ...settings }, settings, best: Number(bests[kind(settings)]) || 0 });
  },
  answer(answer: Answer) {
    const { round, ...rest } = game.get();
    if (!round || round.answers.length >= round.questions.length) return;
    const next = { ...round, answers: [...round.answers, answer] };
    // It counts once the round is over.
    const best = next.answers.length === next.questions.length ? Math.max(rest.best, scoreOf(next)) : rest.best;
    bests = { ...bests, [kind(rest.settings)]: best };
    set({ ...rest, round: next, best });
  },
};
