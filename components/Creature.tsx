"use client";

import { useState, type Ref } from "react";
import { homePicture, movingPicture } from "@/lib/menuIcons";
import { setDown } from "./feet";
import type { Mascot } from "@/lib/mascot";
import { elsewhere, newestModel } from "@/lib/moving";

/** A Pokémon that moves: its newest model, or else the next best there is of it. */
export default function Creature({ who, onHere, flies, ref }: { /** Given, it stands on the ground it is put on, unless it flies. */ flies?: boolean; who: Pick<Mascot, "id" | "look">; onHere?: () => void; ref?: Ref<HTMLImageElement> }) {
  const [bad, setBad] = useState(0), model = newestModel(String(who.look)), pictures = [model, model && elsewhere(model), movingPicture(`${who.look}.ogg`), homePicture(who.look), homePicture(who.id)].filter((x): x is string => !!x);
  const src = pictures[Math.min(bad, pictures.length - 1)];
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} key={src} src={src} alt="" draggable={false} {...(flies === undefined ? {} : { crossOrigin: "anonymous" as const })} onLoad={(e) => { if (flies !== undefined) setDown(e.currentTarget, flies); e.currentTarget.dataset.here = ""; onHere?.(); }} onError={() => setBad((b) => Math.min(pictures.length - 1, b + 1))} />;
}
