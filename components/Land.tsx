import type { ComponentProps } from "react";
import { MAPS } from "@/lib/regionMaps";

/** The illustrated map of a region. Nothing for a new one that has none yet: the colour behind it shows. */
export function Land({ region, ...rest }: { region: string } & Omit<ComponentProps<"img">, "src">) {
  const map = MAPS[region];
  // eslint-disable-next-line @next/next/no-img-element
  return map ? <img {...rest} src={map.url} alt="" referrerPolicy="no-referrer" /> : null;
}
