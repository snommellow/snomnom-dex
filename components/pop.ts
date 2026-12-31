// Who is on a card, cut out of it (scripts/generate-pop.ts): white where they are, for the light on them and round them (sheen.ts).
import { cardKey } from "@/lib/fullArtCards";
import { goOn, POP, popAt, type PopAt, type Pops } from "@/lib/pop";

const BASE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pop`;
let index: Promise<Map<string, PopAt>> | undefined;
const sheets = new Map<string, Promise<HTMLImageElement>>();
const where = () => (index ??= fetch(`${BASE}/index.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Pops>; }).then(popAt).catch((e) => { index = undefined; throw e; }));
const sheet = (set: string) => { let s = sheets.get(set); if (!s) sheets.set(set, s = new Promise((done, no) => { const i = new Image(); i.onload = () => i.decode().then(() => done(i), () => done(i)); i.onerror = () => { sheets.delete(set); no(); }; i.src = `${BASE}/${set}.webp`; })); return s; };
/** Nothing for a card nobody was cut out of, or when it didn't come. `whole`: the foil is all over, also below where they were cut off. */
export async function outline(url: string, whole?: Promise<boolean>): Promise<HTMLCanvasElement | undefined> {
  try {
    const it = (await where()).get(cardKey(url)), all = it && await sheet(it.sheet);
    if (!all) return;
    const cut = document.createElement("canvas"); cut.width = POP.w; cut.height = POP.h;
    const on = cut.getContext("2d", { willReadFrequently: true })!; on.drawImage(all, it.x, it.y, POP.w, POP.h, 0, 0, POP.w, POP.h);
    if (await whole) { const dots = on.getImageData(0, 0, POP.w, POP.h); if (goOn(dots.data, POP.w, POP.h, 4)) on.putImageData(dots, 0, 0); }
    return cut;
  } catch { return; }
}
/** The same as two masks for what lies over a card on the page: whoever is on it, and all that is round them. */
export async function sides(url: string): Promise<{ who: string; round: string } | undefined> {
  const cut = await outline(url), on = cut?.getContext("2d");
  if (!cut || !on) return;
  const dots = on.getImageData(0, 0, cut.width, cut.height), { data } = dots, as = (away: boolean) => { for (let i = 0; i < data.length; i += 4) data[i + 3] = away ? 255 - data[i] : data[i]; on.putImageData(dots, 0, 0); return cut.toDataURL(); };
  return { who: as(false), round: as(true) };
}
