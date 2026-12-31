"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Music as Note } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { COMPOSER, music, type Tune } from "@/lib/music";
import shelf from "./Shelf.module.css";

const never = () => false, none = () => null;
export const useMusic = () => ({ on: useSyncExternalStore(music.subscribe, music.on, never), now: useSyncExternalStore<Tune | null>(music.subscribe, music.now, none) });
const turn = (on: boolean) => { playBook(on ? "on" : "off"); if (on) music.wake(); else music.set(false); };

/** Goes along from page to page. */
export function Band() {
  const path = usePathname();
  useEffect(() => music.listen(), []);
  useEffect(() => { music.go(path); }, [path]);
  return null;
}
/** The note at the top of a page. With `named` it says what is playing. */
export function MusicButton({ className = shelf.sound, named }: { className?: string; named?: boolean }) {
  const { on: wanted, now } = useMusic(), on = wanted && !!now;
  return (
    <button className={className} aria-pressed={on} aria-label="Music" title={on && now ? `${now.name} by ${COMPOSER}. Turn music off` : "Turn music on"} onClick={() => turn(!on)}>
      <Note size={21} aria-hidden />{named && on && now && <span>{now.name}</span>}
    </button>
  );
}
/** One of the switches in the Options menu. */
export function MusicSwitch() {
  const { on: wanted, now } = useMusic(), on = wanted && !!now;
  return <button role="switch" aria-checked={on} aria-label="Music" title={now ? `${now.name} by ${COMPOSER}` : undefined} onClick={() => turn(!on)}><i />Music</button>;
}
