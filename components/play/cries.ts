// Their own cries while one plays with them: whole when picked up, a short soft one when they are thrown or bump into something.
import { soundSwitch } from "@/lib/bookSounds";

let whole: HTMLAudioElement | null = null, quietUntil = 0;
/** `short` ones keep their distance, so that a whole pile never cries at once. */
export function playCry(url: string | undefined, short = false) {
  const now = performance.now();
  if (!url || !soundSwitch.on() || (short && now < quietUntil)) return;
  quietUntil = now + (short ? 850 : 650);
  const cry = new Audio(url);
  cry.volume = short ? 0.08 : 0.16;
  if (short) {
    cry.playbackRate = 1.18;
    cry.addEventListener("playing", () => { let left = 10; const fade = setInterval(() => { if (--left <= 0) { clearInterval(fade); cry.pause(); } else if (left < 5) cry.volume = 0.016 * left; }, 50); }, { once: true });
  } else { whole?.pause(); whole = cry; }
  cry.play().catch(() => {});
}
