// Which thing out of the games stands for each pocket: something wrapped up to be opened, a book, another for the sets, and a box. Each look has those of its own time.
import type { Pocket } from "./bagArt";
import { cardSign, type CardSign } from "./gameSigns";
import { itemIconUrl } from "./itemIcons";

type Items = Record<Pocket | "bag", string>;
// Every one of these is in the bag of that very game, by the lists of what each of them has (PKHeX). Only the ones marked have none that fit, or no pictures of their own.
const SINNOH: Items = { packs: "parcel", binder: "journal", sets: "seal-case", box: "poffin-case", bag: "explorer-kit" };
const KANTO: Items = { packs: "oaks-parcel", binder: "fame-checker", sets: "tm-case", box: "pokeblock-case", bag: "berry-pouch" };
const PALDEA: Items = { packs: "delibird-parcel", binder: "scarlet-book", sets: "violet-book", box: "picnic-set", bag: "delibird-parcel" };
const ball = (bag: string): Items => ({ ...PALDEA, bag });
const OF: Record<string, Items> = {
  RB: { ...KANTO, bag: "oaks-parcel" }, GS: KANTO, RS: KANTO, FRLG: KANTO, DP: SINNOH, Pt: SINNOH,
  HGSS: { packs: "mystery-egg", binder: "photo-album", sets: "seal-case", box: "apricorn-box", bag: "apricorn-box" },
  BW: { ...SINNOH, bag: "prop-case" }, B2W2: { ...SINNOH, bag: "medal-box" },
  XY: { packs: "profs-letter", binder: "adventure-rules", sets: "lens-case", box: "looker-ticket", bag: "roller-skates" },
  SM: { packs: "forage-bag", binder: "enigmatic-card", sets: "lens-case", box: "zygarde-cube", bag: "makeup-bag" },
  SWSH: { packs: "packaged-curry", binder: "sonias-book", sets: "rotom-catalog", box: "pokemon-box-link", bag: "camping-gear" },
  BDSP: { ...SINNOH, sets: "rotom-catalog" }, SV: PALDEA, LGPE: ball("catching-pocket"), PLA: ball("lapoke-ball"), GO: ball("poke-ball"), TCGP: ball("poke-ball"),
  // No pictures of their own: those of the game of its time.
  ZA: PALDEA, COLO: KANTO, PMD: SINNOH,
  // As on the page of the binders.
  SITE: { packs: "mystery-egg", binder: "explorer-kit", sets: "seal-case", box: "parcel", bag: "explorer-kit" },
};
/** A look that is still to come has those of the last one. */
const pocketItems = (look: string): Items => OF[look] ?? PALDEA;
/** These games have their own pictures: the signs of its cards, and the things one finds and builds with. */
const CARDS: Record<Pocket | "bag", CardSign> = { packs: "pack", binder: "cards", sets: "deck", box: "spread", bag: "deck" };
const POKOPIA: Items = { packs: "presents", binder: "openbook", sets: "bookstack", box: "storagebox", bag: "familiarbackpack" };
export const pocketPicture = (look: string, of: Pocket | "bag"): string => look === "TCGB" ? cardSign(CARDS[of]) : look === "POKO" ? `https://www.serebii.net/pokemonpokopia/items/${POKOPIA[of]}.png` : itemIconUrl(pocketItems(look)[of]);
