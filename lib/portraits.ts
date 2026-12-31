import list from "./portraits.json";

// Faces of Pokémon in the style of Mystery Dungeon, one for each mood, from the fans' collection at
// sprites.pmdcollab.org (CC BY-NC 4.0: not for money, and with the artists named). Made by scripts/generate-portraits.ts.
export const MOODS = ["Normal", "Happy", "Pain", "Angry", "Worried", "Sad", "Crying", "Shouting", "Teary-Eyed", "Determined", "Joyous", "Inspired", "Surprised", "Dizzy", "Sigh", "Stunned"] as const;
export type Mood = (typeof MOODS)[number];
const ROOT = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait/";
/** What comes closest, for those who don't have a face for everything. */
const NEXT: Partial<Record<Mood, Mood[]>> = {
  Joyous: ["Happy", "Inspired"], Inspired: ["Joyous", "Happy"], Happy: ["Joyous"], Angry: ["Determined", "Shouting"], Determined: ["Angry"], Shouting: ["Angry", "Determined"], Worried: ["Sad", "Surprised"], Sad: ["Worried", "Teary-Eyed"],
  Crying: ["Teary-Eyed", "Sad"], "Teary-Eyed": ["Crying", "Sad"], Surprised: ["Stunned", "Worried"], Stunned: ["Surprised", "Dizzy"], Dizzy: ["Stunned", "Pain"], Pain: ["Dizzy", "Worried"], Sigh: ["Worried"],
};
interface List { artists: string[]; faces: Record<string, [path: string, moods: number, by: number[]]> }
const { artists, faces } = list as unknown as List;
/** `key` is its number or the slug of its form, as on the shelves. */
export function portraitOf(key: string, mood: Mood = "Normal"): { src: string; by: string[] } | undefined {
  const it = faces[key];
  if (!it) return undefined;
  const has = (m: Mood) => (it[1] >> MOODS.indexOf(m)) & 1, m = [mood, ...(NEXT[mood] ?? [])].find(has) ?? "Normal";
  return { src: `${ROOT}${it[0]}/${m}.png`, by: it[2].map((n) => artists[n]) };
}

/* ---------- putting the list together ---------- */
export interface Entry { name: string; portrait_files?: Record<string, boolean>; portrait_credit?: { primary: string; secondary: string[] }; subgroups?: Record<string, Entry> }
interface Known { id: number; name: string; altForms: { slug: string; artworkUrl: string | null }[] }
/** Not another form, but another way to draw the same one, or one that never came out. */
const NOT_ONE = /^(alternate|altcolor|beta|shiny|male|female)/i;
const words = (s: string) => s.toLowerCase().replace(/gigantamax/g, "gmax").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((w) => w && !["form", "forme", "mode", "style", "face", "breed", "cloak", "pattern", "striped", "size", "plumage", "rider", "of", "family", "mask", "strike"].includes(w));
/** Which of its forms in the collection somebody's form is: the one whose words are all in its slug, or the other way round. */
export function formIn(own: string[], groups: Record<string, Entry>): string | undefined {
  const all = Object.entries(groups).filter(([n, g]) => n !== "0000" && g.name && !NOT_ONE.test(g.name)).map(([n, g]) => ({ n, has: words(g.name) }));
  const same = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));
  const kind = (l: string[]) => ["mega", "gmax"].filter((k) => l.includes(k)).join();
  const within = (a: string[], b: string[]) => a.every((x) => b.some((y) => same(x, y)));
  const fit = all.filter(({ has }) => kind(has) === kind(own));
  return (fit.find(({ has }) => has.join("") === own.join("")) ?? fit.find(({ has }) => within(has, own) && within(own, has)) ?? fit.find(({ has }) => within(own, has)) ?? fit.find(({ has }) => within(has, own)))?.n;
}
export function matchPortraits(pokemon: Known[], tracker: Record<string, Entry>, names: Map<string, string>): List & { missing: string[] } {
  const out: List & { missing: string[] } = { artists: [], faces: {}, missing: [] }, number = new Map<string, number>();
  const by = (e: Entry) => [...new Set([e.portrait_credit?.primary, ...(e.portrait_credit?.secondary ?? [])].filter(Boolean).map((a) => (a === "CHUNSOFT" ? "Chunsoft" : names.get(a!) ?? "")).filter(Boolean))].slice(0, 6).map((a) => { if (!number.has(a)) { number.set(a, out.artists.length); out.artists.push(a); } return number.get(a)!; });
  const put = (key: string, path: string, e: Entry | undefined) => {
    if (!e?.portrait_files || !("Normal" in e.portrait_files)) { out.missing.push(key); return; }
    out.faces[key] = [path, MOODS.reduce((bits, m, i) => bits | (m in e.portrait_files! ? 1 << i : 0), 0), by(e)];
  };
  for (const p of pokemon) {
    const no = String(p.id).padStart(4, "0"), it = tracker[no];
    put(String(p.id), no, it);
    const stem = words(p.name);
    for (const f of p.altForms) {
      const own = words(f.slug).filter((w) => !stem.includes(w) || /mega|gmax/.test(w)), n = it && formIn(own, it.subgroups ?? {});
      const she = it?.subgroups?.["0000"]?.subgroups?.["0000"]?.subgroups?.["0002"];
      if (own.join() === "female" && she?.portrait_files && "Normal" in she.portrait_files) put(f.slug, `${no}/0000/0000/0002`, she);
      // Only larger or smaller: it has the same face.
      else if (own.length === 1 && /^(small|large|super)$/.test(own[0])) put(f.slug, no, it);
      else if (n) put(f.slug, `${no}/${n}`, it.subgroups![n]); else out.missing.push(f.slug);
      // Its standard book shows this form, and the form's book the standard one: Zacian and Zamazenta.
      if (f.artworkUrl?.endsWith(`/${p.id}.png`) && n) [out.faces[p.id], out.faces[f.slug]] = [out.faces[f.slug], out.faces[p.id]];
    }
  }
  return out;
}
