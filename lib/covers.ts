// How a Pokémon gets its cover picture without anyone choosing it: the rules scripts/generate-covers.ts goes by.
export interface Found { file: string; url: string; width: number; height: number; about: string[] }

const wide = (f: Found, width: number) => f.width >= width && f.width / f.height > 1.2 && f.width / f.height < 2.5;
const bare = (file: string) => file.replaceAll("_", " ").replace(/\.\w+$/, "");

// "Pokédex 0037 Alola EVdi.png": the same for a form, with what it is called in French.
export interface FormPhoto { id: number; called: string; url: string }
export function formPhotosIn(files: Found[]): FormPhoto[] {
  return files.flatMap((f) => {
    const [, id, called] = bare(f.file).match(/^Pokédex (\d{4}) (.+) [A-Z]{2,5}(?:mt|di)?$/) ?? [];
    return id && wide(f, 800) ? [{ id: Number(id), called, url: f.url }] : [];
  });
}

// "Pokédex 0906 EVmt.png": its official photo in the Pokédex of a game, by number. EV is Scarlet & Violet, with mt and di
// for the two parts of its DLC. Another game has letters of its own, and forms have their name in between.
export function photoIn(files: Found[]): Record<number, string> {
  const best: Record<number, { rank: number; url: string }> = {};
  for (const f of files) {
    const [, id, game] = bare(f.file).match(/^Pokédex (\d{4}) ([A-Z]{2,5})(?:mt|di)?$/) ?? [];
    if (!id || !wide(f, 800)) continue;
    // The one everybody has first, so all covers match; then the biggest.
    const rank = (game === "EV" ? 1e5 : 0) + f.width;
    if (!(best[Number(id)]?.rank >= rank)) best[Number(id)] = { rank, url: f.url };
  }
  return Object.fromEntries(Object.entries(best).map(([id, { url }]) => [id, url]));
}

const SHOWS = "Image de dessin animé représentant ";
/** Where the anime stills of a Pokémon are listed, by its French name. */
export const stillsOf = (french: string) => `Catégorie:${SHOWS}${french}`;
// Someone without a page of their own, who is only tagged like this.
const EXTRA = /personnage mineur|chromatique/i;
// Also the quiz in the middle of an episode, a page on somebody's screen, title pictures, and the films and Generations, whose
// crowds are hardly ever tagged in full.
const NOT_IT = /Eyecatch|Statue|Costume|Déguis|Ballon|Peluche|Robot|Carte|Affiche|Écran|Œuf|Logo|Dessin|Hologramme|Jouet|Masque|Livre|Photo|Fresque|Gâteau|Mécha|Qui est|Quel est|Silhouette|Ombre|Gigamax|Dynamax|Méga|Transform|Rêve|Imagin|Évolution|Attaque|Pokédex|QECP|Erreur|(?<![a-zé])coque(?![a-z])|^Épisode [A-Z]+\d+$|(?<!Mini-)Film |^PG\d/i;

// What a form is called apart from its Pokémon: "Forme Nocturne", "Motisma Lavage".
const PLAIN = new Set(["forme", "style", "mode", "taille", "race", "motif", "aspect", "de", "du", "la", "le", "d", "l"]);
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean);
export const ownWords = (form: string, french: string) => wordsOf(form).filter((w) => !PLAIN.has(w) && !wordsOf(french).includes(w));

// "LH039 - …": what series a still is from, by the letters in front, oldest first. Letters that aren't here belong to a series
// that is newer than this list. One without any is somewhere in between.
const OLD_SERIES = ["EP", "AG", "DP", "NB", "XY", "SL", "LV", "LH"];
const newness = (name: string) => {
  const [, series] = name.match(/^([A-Z]{2})\d{2,4}(?!\d)/) ?? [];
  if (!series) return 0.5;
  const at = OLD_SERIES.indexOf(series);
  return (at < 0 ? OLD_SERIES.length : at) / OLD_SERIES.length;
};
/** How good a still looks across two pages: sharp first, then filling the page, then from a newer series. */
const looks = (f: Found) => Math.min(f.width, 1280) / 640 + (f.width / f.height > 1.5 ? 1 : 0) + newness(bare(f.file));

/** The best still of a form alone. Where the site has no list of the form, by its name in the file's. */
export function formStill(files: Found[], tag: string, words: string[] | null, skip: string[] = []): string | null {
  const mine = files.flatMap((f) => {
    const name = bare(f.file), seen = f.about.filter((c) => c.includes("représentant "));
    // Its own name isn't what makes a picture wrong here.
    const wrong = NOT_IT.test(name.replace(/Méga-(?!Évolution)|Gigamax|^Pokémon Méga-Évolution/g, ""));
    if (!wide(f, 640) || skip.includes(f.url) || wrong || f.about.some((c) => EXTRA.test(c)) || !seen.includes(`${SHOWS}${tag}`)) return [];
    if (seen.length > 1 || (words && (!words.length || !words.every((w) => wordsOf(name).includes(w))))) return [];
    return [f];
  });
  return mine.sort((a, b) => looks(b) - looks(a) || a.file.localeCompare(b.file))[0]?.url ?? null;
}

// Drawn on stickers, a player's outfit, or a list of prizes.
const NOT_ART = /sticker|avatar|passe go|fond |posture|tenue|t-shirt|casquette/i;
export const GO_ART = "Catégorie:Image promotionnelle de Pokémon GO";
/** Official art of an event in Pokémon GO that is about one Pokémon or form, for who has no still. The biggest one. */
export function goArt(files: Found[], french: string, skip: string[] = []): string | null {
  const mine = files.filter((f) => {
    const seen = f.about.filter((c) => c.includes("représentant "));
    return f.width >= 1000 && f.width / f.height > 1.6 && f.width / f.height < 2.1 && !skip.includes(f.url) && !NOT_ART.test(bare(f.file)) && seen.length === 1 && seen[0].endsWith(`représentant ${french}`);
  });
  return mine.sort((a, b) => b.width - a.width || a.file.localeCompare(b.file))[0]?.url ?? null;
}

/** The best still that shows this Pokémon and nobody else, going by everyone the site has tagged in it. */
export function soloStill(files: Found[], french: string, skip: string[] = []): string | null {
  const mine = files.filter((f) => {
    const seen = f.about.filter((c) => c.includes("représentant "));
    return wide(f, 640) && !skip.includes(f.url) && !NOT_IT.test(bare(f.file)) && !f.about.some((c) => EXTRA.test(c)) && seen.length === 1 && seen[0] === `${SHOWS}${french}`;
  });
  // One that looks good first, and rather one that is simply of it ("LH106 - Dogrino"), not of its move or its owner.
  const score = (f: Found) => looks(f) + (bare(f.file).endsWith(` - ${french}`) || /sauvages?$/.test(bare(f.file)) ? 1 : 0);
  return mine.sort((a, b) => score(b) - score(a) || a.file.localeCompare(b.file))[0]?.url ?? null;
}
