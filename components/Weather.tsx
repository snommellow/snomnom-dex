"use client";

import { useEffect, useRef } from "react";
import type { Sky } from "@/lib/weather";
import type { Era } from "@/lib/shopGame";
import { startWeatherSound, type WeatherSound } from "@/lib/weatherSounds";
import { startWeather, type Weather as Running } from "./weatherGl";
import styles from "./TcgPack.module.css";

/** The weather in the room where packs are sold and opened. It holds its breath while `hush`, and with every new `burst` a wave goes out from the card on top. */
export default function Weather({ sky, hush, burst, power = 1, soon, era }: { sky: Sky; hush: boolean; burst?: string; power?: number; /** Those that may come. */ soon: Sky[]; era: Era }) {
  const host = useRef<HTMLDivElement>(null), it = useRef<Running>(undefined), heard = useRef<WeatherSound>(undefined), old = era !== "now", list = [...new Set(soon)].sort().join();
  useEffect(() => {
    // Whoever wants nothing to move has a clear day.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const made = startWeather(host.current!, old ? { dots: 3, mono: era === "gb" } : {});
    it.current = made;
    return () => { made?.stop(); it.current = undefined; };
  }, [old, era]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const made = startWeatherSound();
    heard.current = made;
    return () => { made.stop(); heard.current = undefined; };
  }, []);
  useEffect(() => { it.current?.show(sky); heard.current?.show(sky); }, [sky, old, era]);
  useEffect(() => { it.current?.hush(hush); heard.current?.hush(hush); }, [hush]);
  useEffect(() => { if (list) { it.current?.warm(list.split(",") as Sky[]); heard.current?.warm(list.split(",") as Sky[]); } }, [list]);
  useEffect(() => {
    if (!burst) return;
    heard.current?.thunder();
    // A moment later, when all is laid out anyway: nobody waits for it.
    const later = setTimeout(() => {
      const box = host.current?.closest("dialog")?.querySelector("[data-pile], [data-stage]")?.getBoundingClientRect();
      it.current?.burst(power, box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined);
    }, 30);
    return () => clearTimeout(later);
  }, [burst, power]);
  return <div ref={host} className={styles.weather} data-old={old || undefined} />;
}
