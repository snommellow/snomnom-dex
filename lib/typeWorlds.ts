// The world a book opens into: the colours of its pages and what drifts through the air, by type.
export type Shape =
  | "flame" | "bubble" | "leaf" | "bolt" | "flake" | "sparkle" | "impact" | "drop" | "rock" | "feather" | "ring" | "firefly" | "wisp" | "scale" | "slash" | "heart"
  | "petal" | "note" | "paw" | "gear" | "coin" | "bone" | "moon" | "star" | "seed" | "spore" | "crystal" | "apple" | "ball" | "puff";

export interface TypeWorld {
  // Dark enough for white lettering.
  deep: string;
  bright: string;
  // The colours of the drifting shapes.
  air: string[];
  shape: Shape;
}

export const TYPE_WORLD: Record<string, TypeWorld> = {
  normal:   { deep: "#6b5d52", bright: "#d9c3a5", air: ["#fff3dc", "#e8d2b0"], shape: "sparkle" },
  fire:     { deep: "#c22d12", bright: "#ff9a1f", air: ["#ffd23f", "#ff8a1f", "#ff5126"], shape: "flame" },
  water:    { deep: "#1558c0", bright: "#2cc3f5", air: ["#d6f6ff", "#8fe3ff"], shape: "bubble" },
  electric: { deep: "#38323f", bright: "#ffd91a", air: ["#fff27a", "#ffffff", "#ffc400"], shape: "bolt" },
  grass:    { deep: "#1b7a34", bright: "#8fdc3c", air: ["#c8f56a", "#6fd04a", "#ffe27a"], shape: "leaf" },
  ice:      { deep: "#13758c", bright: "#7deaf0", air: ["#ffffff", "#d3fbff"], shape: "flake" },
  fighting: { deep: "#b0410a", bright: "#ffab2e", air: ["#fff0c9", "#ffcf6b"], shape: "impact" },
  poison:   { deep: "#7429b8", bright: "#d76cf2", air: ["#eeb4ff", "#b6f04a"], shape: "drop" },
  ground:   { deep: "#8a4b17", bright: "#eeb054", air: ["#ffe0a6", "#d89a4c"], shape: "rock" },
  flying:   { deep: "#2f6bb5", bright: "#a5dcff", air: ["#ffffff", "#dff3ff"], shape: "feather" },
  psychic:  { deep: "#c42567", bright: "#ff9bbd", air: ["#ffd3e4", "#ffe98f", "#c9a6ff"], shape: "ring" },
  bug:      { deep: "#5d7000", bright: "#cfe02c", air: ["#f4ff8a", "#d5f542"], shape: "firefly" },
  rock:     { deep: "#75652f", bright: "#dccb86", air: ["#f3e6b4", "#bda968"], shape: "rock" },
  ghost:    { deep: "#55308a", bright: "#b27cf0", air: ["#cda6ff", "#8ee7ff"], shape: "wisp" },
  dragon:   { deep: "#3546c4", bright: "#8c7bff", air: ["#9fe8ff", "#c3a6ff", "#ffb45e"], shape: "scale" },
  dark:     { deep: "#33304f", bright: "#8068a8", air: ["#ff6f91", "#a08fd6"], shape: "slash" },
  steel:    { deep: "#3b6680", bright: "#b7dcea", air: ["#ffffff", "#cfeaf5"], shape: "sparkle" },
  fairy:    { deep: "#b8368f", bright: "#ffb3e2", air: ["#ffe0f3", "#fff3a8", "#ff8fcf"], shape: "heart" },
};

export const worldOf = (type: string): TypeWorld => TYPE_WORLD[type] ?? TYPE_WORLD.normal;

// A Pokémon's in-game cry. `artworkUrl` carries the number of the exact form.
export function cryUrl(artworkUrl: string | null, id: number): string {
  const exact = artworkUrl?.match(/\/(\d+)\.png$/)?.[1] ?? id;
  return `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${exact}.ogg`;
}
