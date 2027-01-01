import { itemIconUrl } from "@/lib/itemIcons";

/** Which item from the bag stands for what: the same thing has the same one everywhere. */
export const ITEMS = {
  all: "poke-ball", mine: "explorer-kit", rest: "dowsing-machine", number: "journal", worth: "nugget", rare: "star-piece", best: "scope-lens", newest: "mystery-egg",
  movie: "teachy-tv", packs: "parcel", app: "vs-recorder", sets: "seal-case", play: "poke-doll", type: "fire-gem", forms: "key-stone", sound: "gb-sounds", people: "fame-checker", place: "town-map", save: "pokemon-box-link",
} as const;
export type Item = keyof typeof ITEMS;

/** A little picture beside a word, as in the menus of the games. Without it the word is enough. */
export default function ItemPic({ of, size = 30 }: { of: Item; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={itemIconUrl(ITEMS[of])} alt="" width={size} height={size} draggable={false} data-item="" onError={(e) => { e.currentTarget.hidden = true; }} />;
}
