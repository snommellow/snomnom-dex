"use client";

import { useSyncExternalStore } from "react";
import { playBook, soundSwitch } from "@/lib/bookSounds";

/** One of the switches in the Options menu. */
export default function SoundSwitch() {
  const on = useSyncExternalStore(soundSwitch.subscribe, soundSwitch.on, () => true);
  return <button role="switch" aria-checked={on} onClick={() => { soundSwitch.set(!on); playBook("on"); }}><i />Sounds</button>;
}
