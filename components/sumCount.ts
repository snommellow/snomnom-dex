// The sum of an opening as a counter: every digit is a wheel, and one is turned on by the one to its right. The more it is, the longer it climbs,
// the larger its plate gets and the more happens when all of it is there.
import { hush, playBook, ready } from "@/lib/bookSounds";
import { dearOf, RUNS, type Dear } from "@/lib/cardSounds";

/** How much larger the plate gets on the way up, and how many coins fly out at the end: up to 5 dollars, from 5, 20, 100 and 500 on. */
const SWELL: Record<Dear, number> = { 0: 0, 1: .02, 2: .06, 3: .11, 4: .18 }, COINS: Record<Dear, number> = { 0: 0, 1: 0, 2: 0, 3: 9, 4: 26 };
/** Gimmighoul's coin, as it is pictured in the game. */
const COIN = "https://www.serebii.net/itemdex/sprites/za/gimmighoulcoin.png";
const DIGITS = [..."01234567890"].join("<br>");

export interface SumCount {
  /** Up to `part` of it, in so many milliseconds. */ to: (part: number, ms: number) => void;
  /** All of it, as much as it deserves. */ finish: () => void;
  /** All that is still going on ends. */ end: () => void;
}
/** `plate` is what it stands on and `beside` the words next to it, which make room. `write` says a part of it, `dollars` is what it is worth. `coins` is where they fly, down to the foot of `root`. */
export function startSum({ el, plate, beside, coins, root, whole, dollars, write, wheel, calm, hurried, speed }: {
  el: HTMLElement; plate: HTMLElement; beside: HTMLElement; coins: HTMLElement; root: HTMLElement; whole: number; dollars: number; write: (n: number) => string; wheel: string; calm: boolean; hurried: () => boolean; /** How many times as fast as usual it all goes now. */ speed: () => number;
}): SumCount {
  const wheels = new Map<string, HTMLElement>(), dear = dearOf(dollars), climb = dear > 1 ? (`climb${dear}` as "climb2") : undefined;
  let part = 0, run = 0, first = true, climbs = false;
  if (dear) ready(`priced${dear}` as "priced1");
  if (COINS[dear] && !calm) { const i = new Image(); i.referrerPolicy = "no-referrer"; i.src = COIN; }
  const figure = (n: number, rolls: boolean) => {
    const text = write(n), dot = /\.\d+\D*$/.test(text) ? text.lastIndexOf(".") : -1, digits = [...text].filter((c) => /\d/.test(c)).length, small = dot < 0 ? 0 : [...text.slice(dot)].filter((c) => /\d/.test(c)).length;
    // Named from the point on, so that a wheel stays the same one when others come in before it.
    let place = digits - small, sign = 0, before: HTMLElement | null = null;
    const now = new Set<string>();
    for (const c of text) {
      const digit = /\d/.test(c), key = digit ? `d${--place}` : `${c}${c === "," ? place : sign++ && c}`;
      now.add(key);
      let w = wheels.get(key);
      if (!w) {
        w = document.createElement("i"); wheels.set(key, w);
        if (digit) { w.className = wheel; w.innerHTML = `<b>${DIGITS}</b>`; } else w.textContent = c;
        if (before) before.after(w); else el.prepend(w);
        if (!first && !calm) w.animate([{ width: 0, opacity: 0 }, { width: getComputedStyle(w).width, opacity: 1 }], { duration: 160, easing: "ease-out" });
      }
      if (digit) {
        // The last one turns all the time, any other only while the one to its right goes from nine to nought. Standing still, it is what is written.
        const x = (n + 1e-7) / 10 ** place, rest = x % 1, at = rolls ? (Math.floor(x) % 10) + (place === -small ? rest : Math.max(0, (rest - .9) * 10)) : Number(c);
        (w.firstElementChild as HTMLElement).style.transform = `translateY(${((-at * 100) / 11).toFixed(3)}%)`;
      }
      before = w;
    }
    for (const [key, w] of wheels) if (!now.has(key)) { wheels.delete(key); if (calm) w.remove(); else void w.animate([{ width: getComputedStyle(w).width, opacity: 1 }, { width: 0, opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" }).finished.then(() => w.remove(), () => w.remove()); }
    first = false;
  };
  const swell = (by: number) => { plate.style.transform = by ? `scale(${1 + by})` : ""; beside.style.transform = by ? `translateX(${plate.offsetWidth * by}px)` : ""; };
  const go = (to: number, ms: number, big: Dear | null) => {
    const mine = ++run, from = part, long = calm ? 0 : hurried() ? Math.min(ms, 200) : ms, slow = !!big && big > 1 && long > 200;
    // Once it is sped up it stays so to its end.
    let fast = speed(), gone = 0, last = performance.now();
    if (slow && climb && fast === 1) { climbs = true; playBook(climb); }
    const step = (t: number) => {
      if (mine !== run) return;
      if (fast < speed()) { fast = speed(); if (climbs && climb) { hush(climb); climbs = false; } }
      gone += Math.max(0, t - last) * fast; last = Math.max(last, t);
      const p = long ? Math.min(1, gone / long) : 1;
      // A small sum is there soon. A large one starts slowly and gets away from one.
      part = p === 1 ? to : from + (to - from) * (slow ? p ** 1.8 : 1 - (1 - p) ** 3);
      figure(part * whole, p < 1);
      if (slow && big) swell(SWELL[big] * p ** 1.6);
      if (p < 1) requestAnimationFrame(step); else if (big) { climbs = false; blow(big, slow || big === 1); }
    };
    step(last);
  };
  /** All of it is there: the plate gives a jolt, and a great deal of money lets coins fly out from behind it. */
  const blow = (big: Dear, all: boolean) => {
    playBook(`priced${big}` as "priced1");
    if (calm || !all) return;
    const by = SWELL[big], wide = plate.offsetWidth, how = { duration: 380 + big * 70, easing: "cubic-bezier(.3, 0, .2, 1)" }, over = by * 1.6 + .02;
    swell(0);
    plate.animate([{ transform: `scale(${1 + by})` }, { transform: `scale(${1 + over})`, offset: .2, easing: "cubic-bezier(.5, 0, .2, 1)" }, { transform: "none" }], how);
    beside.animate([{ transform: `translateX(${wide * by}px)` }, { transform: `translateX(${wide * over}px)`, offset: .2, easing: "cubic-bezier(.5, 0, .2, 1)" }, { transform: "none" }], how);
    const fall = root.getBoundingClientRect().bottom - plate.getBoundingClientRect().top + 60;
    for (let i = 0; i < COINS[big]; i++) {
      const c = document.createElement("img"), side = Math.random() * 2 - 1, up = (90 + Math.random() * 130) * (big > 3 ? 1.15 : .85), out = side * (90 + Math.random() * 150), size = 26 + Math.random() * 20, turn = (Math.random() < .5 ? -1 : 1) * (200 + Math.random() * 420);
      c.src = COIN; c.alt = ""; c.referrerPolicy = "no-referrer"; Object.assign(c.style, { width: `${size}px`, height: `${size}px`, left: `${wide * (.5 + side * .36) - size / 2}px` }); coins.append(c);
      // Up and down again, as a thing does that has weight.
      const top = Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(up + fall)), at = (t: number) => (t < top ? -up * (1 - (1 - t / top) ** 2) : -up + (up + fall) * ((t - top) / (1 - top)) ** 2);
      void c.animate(Array.from({ length: 13 }, (_, k) => ({ transform: `translate(${(out * k) / 12}px, ${at(k / 12)}px) rotate(${(turn * k) / 12}deg)` })), { duration: 1250 + Math.random() * 450, delay: i * (big > 3 ? 22 : 12), fill: "both" }).finished.then(() => c.remove(), () => c.remove());
    }
  };
  el.replaceChildren(); figure(0, false);
  return {
    to: (to, ms) => go(to, ms, null),
    finish: () => go(1, RUNS[dear], dear || null),
    end: () => {
      run++; if (climbs && climb) hush(climb); climbs = false;
      for (const x of [plate, beside]) x.getAnimations().forEach((a) => a.cancel());
      swell(0); coins.replaceChildren();
    },
  };
}
