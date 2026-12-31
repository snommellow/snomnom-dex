import list from "./models.json";

// Models of Pokémon that can be turned around, as kept at github.com/Pokemon-3D-api/assets. Made by scripts/generate-models.ts.
/** Where it is, and how many bytes. */
export type ModelFile = [path: string, bytes: number];
export interface Model { is: ModelFile; shiny?: ModelFile; female?: ModelFile }

const ROOT = "https://raw.githubusercontent.com/Pokemon-3D-api/assets/main/models/opt/";
export const modelUrl = ([path]: ModelFile) => `${ROOT}${path}.glb`;

/** Folders of one kind of form: what comes after the Pokémon's own name, the first that it has. A folder of shiny ones goes with it. */
const FOLDERS: Record<string, { ends: string[]; shiny?: string }> = {
  alolan: { ends: ["-alola"] }, galar: { ends: ["-galar", "-galar-zen"] }, hisuian: { ends: ["-hisui"] }, paldean: { ends: ["-paldea"] },
  gmax: { ends: ["-gmax", "-mega"] }, mega: { ends: ["-mega"], shiny: "megaShiny" }, x: { ends: ["-mega-x"], shiny: "sx" }, y: { ends: ["-mega-y", "-mega"], shiny: "sy" },
  za: { ends: ["-mega-z", "-mega"], shiny: "sza" }, primal: { ends: ["-primal"] }, origin: { ends: ["-origin"] },
};
/** Files whose names don't say it: which Pokémon or form, and the shiny one. "" is a file for nobody here. */
const NAMED: Record<string, [who: string, shiny?: string]> = {
  "multiform/718_2": ["718", "multiShinyForm/718_2"], "multiform/718_1": ["zygarde-10", "multiShinyForm/718_1"], "multiform/718_3": ["zygarde-complete", "multiShinyForm/718_3"], "regular/718": [""],
  "multiform/128-1": ["tauros-paldea-combat-breed"], "multiform/128-2": ["tauros-paldea-blaze-breed"], "multiform/128-3": ["tauros-paldea-aqua-breed"],
  "multiform/386-1": ["deoxys-attack", "multiShinyForm/Deoxys_Attack_Form"], "multiform/386-2": ["deoxys-defense", "multiShinyForm/Deoxys_Defense_Form"], "multiform/386-3": ["deoxys-speed", "multiShinyForm/Deoxys_Speed_Form"],
  "multiform/875": ["eiscue-noice", "multiShinyForm/875"], "multiform/999": ["gimmighoul-roaming", "multiShinyForm/999"], "multiform/WishiwashiSchool": ["wishiwashi-school", "multiShinyForm/746_school"],
  "multiform/BasculinBlueStripe": ["basculin-blue-striped"], "multiform/LycanrocDuskForm": ["lycanroc-dusk"], "multiform/LycanrocMidnightForm": ["lycanroc-midnight", "shiny/745"],
  "fusion/Dawn_Wings": ["necrozma-dawn", "fusionShiny/Dawn_Wings"], "fusion/Dusk_Mane": ["necrozma-dusk", "fusionShiny/Dusk_Mane"], "fusion/Ice_Rider": ["calyrex-ice", "fusionShiny/Ice_Rider"], "fusion/Shadow_Rider": ["calyrex-shadow", "fusionShiny/Shadow_Rider"],
  "fusion/Black_Kyurem": ["kyurem-black", "fusionShiny/Black_Kyurem"], "fusion/White_Kyurem": ["kyurem-white", "fusionShiny/White_Kyurem"],
  "unique/658": ["greninja-ash"], "unique/800": ["necrozma-ultra"], "unique/890": ["eternatus-eternamax"], "galar/109": ["weezing-galar"],
};
interface Named { id: number; name: string; altForms: { slug: string }[] }

/** Whose each file is: by number, or by the form's name. Files are paths without ".glb"; leave the broken ones out. */
export function matchModels(files: Map<string, number>, pokemon: Named[]): Record<string, Model> {
  const byId = new Map(pokemon.map((p) => [String(p.id), p])), slugs = new Set(pokemon.flatMap((p) => p.altForms.map((f) => f.slug)));
  const said = new Map([...slugs].map((s) => [s.replace(/-/g, ""), s]));
  const has = (path?: string): ModelFile | undefined => (path !== undefined && files.has(path) ? [path, files.get(path)!] : undefined);
  const found: Record<string, Model> = {};
  const put = (who: string, path: string, shiny?: string, female?: string) => {
    const is = has(path);
    if (is && !found[who]) found[who] = { is, ...(has(shiny) ? { shiny: has(shiny) } : {}), ...(has(female) ? { female: has(female) } : {}) };
  };
  for (const [path, [who, shiny]] of Object.entries(NAMED)) if (who && (byId.has(who) || slugs.has(who))) put(who, path, shiny);
  for (const path of [...files.keys()].sort()) {
    if (NAMED[path]) continue;
    const [folder, file] = path.split("/"), id = file.match(/^(\d+)(?:-M)?$/)?.[1];
    if (id && folder === "regular" && byId.has(id)) put(id, path, `shiny/${id}`, file.endsWith("-M") ? `regular/${id}-F` : undefined);
    else if (id && FOLDERS[folder]) {
      const p = byId.get(id), { ends, shiny } = FOLDERS[folder];
      // Raichu, Meowth and the like are listed by their own name first.
      const slug = p && ends.map((e) => p.altForms.find((f) => f.slug === p.name + e || (f.slug.startsWith(`${p.name.split("-")[0]}-`) && f.slug.endsWith(e)))?.slug).find((s) => s && !found[s]);
      if (slug) put(slug, path, shiny && `${shiny}/${id}`);
    } else if (!id) {
      // RotomHeat, ShayminSky, EnamorusTherian, Hoopa_Unbound: the form's name without its dashes.
      const slug = said.get(file.toLowerCase().replace(/[^a-z0-9]|form$/g, ""));
      if (slug && !/shiny/i.test(folder)) put(slug, path, `multiShinyForm/${file}`);
    }
  }
  return found;
}

const MODELS = list as unknown as Record<string, Model>;
/** By form ("" is the Pokémon itself). */
export const modelsOf = (p: Named): Record<string, Model> =>
  Object.fromEntries([["", MODELS[p.id]] as const, ...p.altForms.map((f) => [f.slug, MODELS[f.slug]] as const)].filter(([, m]) => m)) as Record<string, Model>;
