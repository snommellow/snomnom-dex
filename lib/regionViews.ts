// Which of the pictures on the pages about a region's places are whole landscapes out of the anime. scripts/generate-region-views.ts
// asks for them, so a place that is seen in a new episode, and a new region, comes along by itself.
const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\(.*?\)|[^a-z0-9]+/g, " ").trim();
/** Looked at: somebody stands before it, it is only a room, or too dark to see. */
const NOT = new Set(["PE08 Laboratoire Pokémon du Professeur Chen", "LV038 Musée des Sciences d'Argenta", "LH001 Route 22", "PE05 Colonnes Lances", "LV074 Île Nouvellune", "PE05 Lac Vérité", "LV074 Île Pleine Lune", "PE05 Lac Savoir", "PE05 Tour de Combat", "PE04 Arabelle", "Autel Abondance animé", "Music-Hall Spectacle Animé", "PE04 Tour Dragospire", "LH115 Zone Savane", "Hôtel Désolation animé", "LH113 Agence Beladonis", "PG17 Agence Beladonis", "PE03 Repaire Team Flare", "Colline Dicarat animé", "Désert Haina animé", "Parc Volcanique animé", "LV042 Forêt de Sleepwood", "LH022 Intérieur de la Mine de Galar", "LH022 Mine de Galar", "LV042 Salle du réacteur", "LV099 Smashings", "LV045 Sommet de la tour", "AC02 Terres Sauvages", "VP04 Cuchalaga", "VP04 Alforneira", "VP04 Désert Rôtissable", "LH018 Porto Marinada", "LH061 Arène de Frigao", "LH079 Ligue Pokémon", "VP04 Ligue Pokémon", "VP03 Repaire du Groupe Caph", "LH054 Chercheurs d'Exlor", "LH047 Sevaro", "VP01 Zone Sud n° 1", "LH013 Zone Est n° 2", "LH014 Tour d'Observation", "LH069 Septemplion", "LH151 Sentier de la Liesse", "PG17 Agence Beladonis (extérieur)", "Ruines du Conflit animé", "Chemin Ardent animé", "PE04 Palais de N", "LH116 Caverne Électrolithe", "Ruines de l'Éveil animé", "PG15 Grotte Cyclopéenne", "PE05 Charbourg", "Grotte Granite animé", "VP04 Cascade Asrol", "VP04 Cascade Furie"].map(bare));
/** Whether a picture, by its path, is one of those. */
export const isPoor = (path: string) => NOT.has(bare(decodeURIComponent(path.split("/").at(-1)!).replace(/\.\w+$/, "").replace(/_/g, " ")));
/** Named after an episode and the place whose page it is on. */
export function isView(file: string, page: string): boolean {
  const name = file.replace(/\.\w+$/, "");
  return (/^[A-Z]{1,3}\d{1,4}\b/.test(name) || / anim[ée]/i.test(name)) && bare(name).includes(bare(page)) && !NOT.has(bare(name));
}
export const isWide = (w: number, h: number) => w >= 900 && w / h > 1.5 && w / h < 2.1;
/** Two of a place at most, the newest first. */
export function pickViews(all: { page: string; path: string }[], each = 2): string[] {
  const by = new Map<string, string[]>();
  for (const { page, path } of all) by.set(page, [...(by.get(page) ?? []), path]);
  return [0, 1].slice(0, each).flatMap((i) => [...by.values()].flatMap((p) => p[i] ?? []));
}
