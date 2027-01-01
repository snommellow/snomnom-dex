"use client";

// How a book leaves the shelf, opens, has its pages turned and goes back. Shared by the Pokémon and the trainers.
import { useSyncExternalStore } from "react";
import { OPENS_AT, SHUTS_AT, playBook } from "@/lib/bookSounds";
import styles from "./Book.module.css";
import { depthOf, thicken } from "./RearCover";
import { frameOf, unfold } from "./unfold";

// Where a book belongs on the shelf, if that is in view.
export function spotOnShelf(book: HTMLElement | undefined, name: string): DOMRect | null {
  const slot = book?.isConnected ? book.parentElement : document.querySelector(`[data-book="${CSS.escape(name)}"]:not([data-loose] *)`);
  let r = slot?.getBoundingClientRect();
  if (!r) {
    // In the list and among the icons it comes out of the picture there.
    const small = document.querySelector(`[data-spot="${CSS.escape(name)}"]`)?.getBoundingClientRect();
    if (small) r = new DOMRect(small.x + small.width / 2 - small.height * 0.35, small.y, small.height * 0.7, small.height);
  }
  return r && r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null;
}

// The cover standing there, for a book that was opened from another one.
export const shelved = (name: string) => document.querySelector<HTMLElement>(`article[data-book="${CSS.escape(name)}"]:not([data-loose] *) > .${styles.book}`) ?? undefined;

export function takeOff(book: HTMLElement | undefined, taken: boolean) {
  if (book) book.style.visibility = taken ? "hidden" : "";
}

// The side book on the shelf, if the shelf shows them that way.
export function spineOnShelf(spine: HTMLElement | undefined, name: string): HTMLElement | null {
  const button = spine?.isConnected ? spine : document.querySelector<HTMLElement>(`button[data-book="${CSS.escape(name)}"]`);
  return button?.firstElementChild as HTMLElement | null ?? null;
}

// How the book was being held under the pointer when it was tapped.
export const tiltOf = (book?: HTMLElement) => book?.style.transform.replace(/perspective\([^)]*\)/, "") ?? "";

// A copy of the shelf book's cover, drawn at its own size and enlarged to fit the open book.
export function coverOf(book: HTMLElement, jacket: HTMLElement): HTMLElement {
  const copy = book.cloneNode(false) as HTMLElement;
  copy.append(book.querySelector(`.${styles.front}`)!.cloneNode(true));
  copy.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; img.loading = "eager"; });
  copy.querySelectorAll("[style*=sparkle]").forEach((el) => el.remove());
  // Exactly as on the shelf, to the half pixel and in the shelf's own typeface, so nothing changes when it is back.
  const { width, height, fontFamily } = getComputedStyle(book), w = parseFloat(width), h = parseFloat(height);
  Object.assign(copy.style, { fontFamily, position: "absolute", left: "0", top: "0", width: `${w}px`, height: `${h}px`, transformOrigin: "0 0", transition: "none", visibility: "", transform: `scale(${jacket.offsetWidth / w}, ${jacket.offsetHeight / h})` });
  jacket.append(copy);
  // The name and badges were hidden while the pointer was on it. Fade them back in, as on the shelf.
  requestAnimationFrame(() => {
    copy.removeAttribute("data-live");
    copy.querySelectorAll<HTMLElement>("[style*=opacity]").forEach((el) => {
      if (el.style.transition) el.style.opacity = el.style.mixBlendMode ? "0" : "1";
    });
  });
  return copy;
}

// The tabs are tucked in before the cover they hang from starts to move.
export const TUCK = 130, WAIT = 90;
// Closing: the cover picks up speed and falls shut, and is down just before its turn is over. That is when it is heard.
export const FALL = { delay: WAIT, duration: 380, easing: "cubic-bezier(.5, 0, .75, .8)", fill: "both" } as const;
export const THUD = WAIT + FALL.duration * 0.96;

export const phone = () => matchMedia("(max-width: 1040px)").matches;

// An open book shows two pages; a narrow screen has room for one.
export const TWO_PAGES = "(min-width: 1041px)";
export function useTwoPages(): boolean {
  return useSyncExternalStore((changed) => {
    const query = matchMedia(TWO_PAGES);
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, () => matchMedia(TWO_PAGES).matches, () => true);
}

// A still copy of a page, scrolled to where it was.
export function copyOf(page: HTMLElement, popup: HTMLElement | null, side: "left" | "right") {
  const node = page.cloneNode(true) as HTMLElement;
  const at = [...page.querySelectorAll(`.${styles.body}, [data-scrolls]`)].map((b) => b.scrollTop);
  node.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; img.loading = "eager"; });
  const up = popup?.cloneNode(true) as HTMLElement | undefined;
  if (up) up.dataset.on = side;
  return (face: HTMLElement) => {
    face.prepend(node, ...(up ? [up] : []));
    face.querySelectorAll(`.${styles.body}, [data-scrolls]`).forEach((b, i) => { b.scrollTop = at[i]; });
  };
}

// Opening: as quick as closing. The cover is as good as flat a little before its turn is over.
export const SWING = { duration: 500, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "both" } as const;
export const FLAT = SWING.duration * 0.85;
export const lidTurn = (lid?: HTMLElement | null) => lid?.getAnimations().find((a) => !(a instanceof CSSTransition));

// Counted from when the cover really sets off, which on a slow computer is later than the tap.
export const playShut = (turn?: Animation) => (turn?.ready ?? Promise.resolve()).then(() => playBook("shut", turn ? THUD - SHUTS_AT : 0), () => {});

export const playOpen = (turn?: Animation) => (turn?.ready ?? Promise.resolve()).then(() => playBook("open", turn ? Math.max(0, Number(turn.effect!.getTiming().delay) + FLAT - OPENS_AT) : 0), () => {});

// Lifts a book off the shelf and opens it on the way, or shuts it and puts it back.
export interface Flight {
  book?: HTMLElement; spine?: HTMLElement; name: string;
  // Trading places with another book: which way the old one goes when its place is out of sight, and how long the new one waits.
  swap?: number; wait?: number;
  from?: { pose: string; slide: string; angle: number };
}
export const poseOf = (open: HTMLElement) => {
  // On its back, a shut book is the same book turned round: from there it can turn its front to us on the way home.
  if (open.dataset.cover === "back") return { pose: "translate(0px, 0px) scale(1, 1) rotateY(-180deg)", slide: phone() ? "0px" : `${open.offsetWidth / 4}px`, angle: 0 };
  const { transform: pose, translate: slide } = getComputedStyle(open), lid = getComputedStyle(open.querySelector(`.${styles.lid}`)!);
  return { pose, slide, angle: (-Math.acos(Math.max(-1, Math.min(1, new DOMMatrix(lid.transform).m11))) * 180) / Math.PI };
};

export function fly(open: HTMLElement, away: boolean, { book, spine, name, swap, from: held, wait = 0 }: Flight): Promise<unknown> {
  const lid = open.querySelector<HTMLElement>(`.${styles.lid}`), jacket = open.querySelector<HTMLElement>(`.${styles.jacket}`);
  if (!lid || !jacket || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  // From wherever it is right now, so closing it halfway through opening doesn't jump.
  const { pose, slide, angle } = held ?? poseOf(open);
  // Already shut, showing one of its covers: it needn't wait for the lid to fall.
  const isShut = away && angle > -4, set = isShut ? 30 : 0;
  // Where its pack and its cards lie in a frame there is no book to come out.
  const frame = book || spine ? null : frameOf(name);
  if (frame && !swap && !isShut) return unfold(open, away, frame);
  [open, lid, open.querySelector<HTMLElement>(`.${styles.half}`)!].forEach((el) => el.getAnimations().filter((a) => !(a instanceof CSSTransition)).forEach((a) => a.cancel()));

  // Trading places, the two swing out to opposite sides on the way, so they never meet in the middle.
  const swing = swap ? (away ? swap : -swap) : 0, out = swing * innerWidth * (phone() ? 0.62 : 0.33);
  const GO = "cubic-bezier(.4, 0, .75, .7)", ARRIVE = "cubic-bezier(.25, .35, .25, 1)";
  const side = spineOnShelf(spine, name);
  const from = side?.getBoundingClientRect();
  if (side && from && from.bottom > 0 && from.top < innerHeight && from.right > 0 && from.left < innerWidth) {
    // The side of the book faces out on the shelf. It comes out, turns to show its cover, and opens.
    const s = from.height / (lid.offsetHeight + 18), hinge = lid.offsetLeft - open.offsetWidth / 2;
    const shut = phone() ? 0 : -open.offsetWidth / 4;
    const face = side.parentElement!.cloneNode(true) as HTMLElement;
    face.removeAttribute("data-book"); face.removeAttribute("data-shelf");
    Object.assign((face.firstElementChild as HTMLElement).style, { visibility: "visible", translate: "none", transition: "none" });
    face.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.decoding = "sync"; });
    Object.assign(face.style, {
      position: "absolute", margin: "0", width: `${from.width}px`, height: `${from.height}px`, maxWidth: "none", left: `${lid.offsetLeft - from.width}px`, top: `${(open.offsetHeight - from.height) / 2}px`,
      transformOrigin: "100% 50%", transform: `rotateY(-90deg) scale(${1 / s})`, backfaceVisibility: "hidden", pointerEvents: "none",
    });
    face.setAttribute("aria-hidden", "true"); face.tabIndex = -1;
    open.append(face);
    const x = from.right - (open.offsetLeft + open.offsetWidth / 2) - shut, y = from.top + from.height / 2 - (open.offsetTop + open.offsetHeight / 2);
    // Away from the middle of the screen its cover would peek out beside it. Turned to the eye, it doesn't.
    const aside = Math.max(0, Math.atan((innerWidth / 2 - from.right) / 2400) * 57.3) + 0.4;
    const held = (lift: number, extra = 0) => `translate(${x}px, ${y - lift}px) scale3d(${s}, ${s}, ${s}) rotateY(${90 + extra}deg) translateX(${-hinge}px)`;
    const whole = "translate(0px, 0px) scale3d(1, 1, 1) rotateY(0deg) translateX(0px)";
    const lift = from.height * 0.16, aloft = `translate(${out}px, ${y * 0.2}px) scale3d(.72, .72, .72) rotateY(${swing > 0 ? 24 : 40}deg) translateX(${-hinge * 0.4}px)`;
    const turn = away ? { ...FALL, delay: set || WAIT } : { ...SWING, delay: (swing ? 420 : 360) + wait };
    const all = [
      ...(wait ? [open.animate([{ opacity: 0 }, { opacity: 1 }], { delay: wait - 130, duration: 130, fill: "both" })] : []),
      open.animate(away
        ? [{ transform: pose === "none" ? whole : pose, easing: swing ? GO : "cubic-bezier(.45, 0, .2, 1)" }, ...(swing ? [{ transform: aloft, offset: 0.4, easing: ARRIVE }] : []), { transform: held(lift), offset: 0.8, easing: "cubic-bezier(.4, 0, .5, 1)" }, { transform: held(0, aside) }]
        : [{ transform: held(0, aside), easing: "cubic-bezier(.3, 0, .5, 1)" }, { transform: held(lift), offset: 0.2, easing: swing ? GO : "cubic-bezier(.4, 0, .1, 1)" }, ...(swing ? [{ transform: aloft, offset: 0.6, easing: ARRIVE }] : []), { transform: whole }],
        away ? { delay: set || 210 + WAIT, duration: swing ? 680 : 600, fill: "both" } : { delay: wait, duration: swing ? 720 : 640, fill: "both" }),
      open.animate(away ? [{ translate: slide === "none" ? "0px" : slide }, { translate: `${shut}px` }] : [{ translate: `${shut}px` }, { translate: "0px" }], { ...turn, fill: "both" }),
      lid.animate(away ? [{ transform: `rotateY(${angle}deg)` }, { transform: "rotateY(0deg)" }] : [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], { ...turn, fill: "both" }),
    ];
    const clear = () => face.remove();
    return Promise.all(all.map((a) => a.finished)).then(() => { if (!away) { all.forEach((a) => a.cancel()); clear(); } }, clear);
  }

  const spot = frame ? null : spotOnShelf(book, name);
  if (!spot && !away && swap) {
    // The next book comes in from the other side, shut, and opens as it arrives.
    const shut = phone() ? 0 : -open.offsetWidth / 4;
    const turn = { ...SWING, delay: 360 + WAIT };
    const all = [
      open.animate([
        { transform: `translateX(${-swap * (innerWidth / 2 + open.offsetWidth * 0.6)}px) rotateY(${-swap * 38}deg) scale(.82)` }, { transform: "none" },
      ], { delay: 190 + WAIT, duration: 460, easing: "cubic-bezier(.15, .6, .2, 1)", fill: "both" }),
      open.animate([{ translate: `${shut}px` }, { translate: "0px" }], turn),
      lid.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], turn),
    ];
    return Promise.all(all.map((a) => a.finished)).then(() => all.forEach((a) => a.cancel()), () => {});
  }

  if (!spot && away && swap) {
    // Its place is out of sight: it slides off to one side.
    return Promise.all([
      lid.animate([{ transform: `rotateY(${angle}deg)` }, { transform: "rotateY(0deg)" }], FALL),
      open.animate([{ translate: slide === "none" ? "0px" : slide }, { translate: `${phone() ? 0 : -open.offsetWidth / 4}px` }], FALL),
      open.animate([
        { transform: pose, easing: "cubic-bezier(.4, 0, .9, .6)" },
        { transform: `translateX(${swap * (innerWidth / 2 + open.offsetWidth * 0.6)}px) rotateY(${swap * 38}deg) scale(.82)` },
      ], { delay: WAIT + 170, duration: 430, fill: "both" }),
    ].map((a) => a.finished));
  }
  const half = open.querySelector<HTMLElement>(`.${styles.half}`)!, onBack = isShut && pose.includes("-180deg");
  if (!spot && isShut) {
    // Its place is out of sight: picked up, turned to its front, and off it goes.
    const timing = { duration: 620, fill: "both" } as const, shut = `${phone() ? 0 : -open.offsetWidth / 4}px`;
    return Promise.all([
      open.animate([
        { transform: `translate(0px, 0px) scale(1, 1) rotateY(${onBack ? -180 : 0}deg)`, easing: "cubic-bezier(.3, 0, .4, 1)" },
        { transform: `translate(0px, -26px) scale(1.04, 1.04) rotateY(${onBack ? -120 : -30}deg)`, offset: 0.38, easing: "cubic-bezier(.5, 0, .9, .6)" },
        { transform: `translate(0px, ${innerHeight}px) scale(.8, .8) rotateY(0deg)` },
      ], timing),
      open.animate([{ translate: slide === "none" ? "0px" : slide }, { translate: shut }], timing), lid.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(0deg)" }], timing), ...thicken(half, timing),
    ].map((a) => a.finished));
  }
  if (!spot) {
    // Nowhere to fly to: another book opened from this one, or its place has scrolled away.
    return open.animate(away ? [{ transform: pose, opacity: 1 }, { transform: "translateY(5%) scale(.92)", opacity: 0 }] : [{ transform: "scale(.955)" }, { transform: "none" }],
      { duration: away ? 260 : 380, easing: away ? "cubic-bezier(.4, 0, .8, .4)" : "cubic-bezier(.2, .9, .3, 1.2)", fill: "both" }).finished.then((a) => { if (!away) a.cancel(); }, () => {});
  }
  // Lay the cover exactly over its place on the shelf. It is the right half of the open book.
  const w = jacket.offsetWidth, h = jacket.offsetHeight;
  const shut = phone() ? 0 : -open.offsetWidth / 4;
  const sx = spot.width / w, sy = spot.height / h;
  const middle = lid.offsetLeft + w / 2 - open.offsetWidth / 2;
  const x = spot.left + spot.width / 2 - (open.offsetLeft + open.offsetWidth / 2) - shut - middle * sx;
  const y = spot.top + spot.height / 2 - (open.offsetTop + open.offsetHeight / 2);
  const shelf = `translate(${x}px, ${y}px) scale(${sx}, ${sy}) ${away ? "" : tiltOf(book)}`;

  if (isShut && !swing) {
    // Shut already, so all there is to see is the book itself: picked up, turned in the hand, and stood back in its place.
    const timing = { duration: onBack ? 760 : 680, fill: "both" } as const, turnTo = onBack ? -118 : -34;
    const all = [
      open.animate([
        { transform: `translate(0px, 0px) scale(1, 1) rotateY(${onBack ? -180 : 0}deg)`, easing: "cubic-bezier(.35, 0, .45, 1)" },
        { transform: `translate(${x * 0.06}px, ${y * 0.06 - 30}px) scale(1.05, 1.05) rotateY(${turnTo}deg)`, offset: 0.34, easing: "cubic-bezier(.5, 0, .35, 1)" },
        { transform: `translate(${x}px, ${y - spot.height * 0.1}px) scale(${sx * 1.07}, ${sy * 1.07}) rotateY(0deg)`, offset: 0.86, easing: "cubic-bezier(.4, 0, .7, 1)" },
        { transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy}) rotateY(0deg)` },
      ], timing),
      open.animate([{ translate: slide === "none" ? "0px" : slide }, { translate: `${shut}px`, offset: 0.86 }, { translate: `${shut}px` }], timing), lid.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(0deg)" }], timing), ...thicken(half, timing),
    ];
    void all[0].ready.then(() => playBook("land", timing.duration * 0.88), () => {});
    return Promise.all(all.map((a) => a.finished)).catch(() => {});
  }

  // The flight and the opening overlap. While it opens, the book slides over to make room for the left page.
  const [flight, turn] = away
    ? [swing ? { delay: set || 110 + WAIT, duration: 600 } : { delay: set || 170 + WAIT, duration: 420, easing: "cubic-bezier(.45, 0, .15, 1)" }, { ...FALL, delay: set || WAIT }]
    : [swing ? { delay: wait, duration: 600 } : { delay: wait, duration: 450, easing: "cubic-bezier(.3, .05, .1, 1)" }, { ...SWING, delay: (swing ? 340 : 170) + wait }];
  const round = (from: string, to: string) => swing
    ? [{ transform: from, easing: GO }, { transform: `translate(${out}px, ${y * 0.25}px) scale(.68, .68) rotateY(${swing * 30}deg)`, offset: 0.48, easing: ARRIVE }, { transform: to }]
    : [{ transform: from }, { transform: to }];
  const all = [
    ...(wait ? [open.animate([{ opacity: 0 }, { opacity: 1 }], { delay: wait - 130, duration: 130, fill: "both" })] : []),
    open.animate(away ? round(pose, shelf) : round(shelf, "none"), { ...flight, fill: "both" }),
    open.animate(away ? [{ translate: slide === "none" ? "0px" : slide }, { translate: `${shut}px` }] : [{ translate: `${shut}px` }, { translate: "0px" }], { ...turn, fill: "both" }),
    lid.animate(away ? [{ transform: `rotateY(${angle}deg)` }, { transform: "rotateY(0deg)" }] : [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], { ...turn, fill: "both" }),
  ];
  return Promise.all(all.map((a) => a.finished)).then(() => { if (!away) all.forEach((a) => a.cancel()); }, () => {});
}

// The book being swapped for another: a copy of it shuts and goes home. It sets off once the shelf is where it will be.
let homeward: (() => void) | undefined;
/** Sets the book that was just swapped out on its way home. */
export const sendHome = () => homeward?.();
export function sendOff(desk: HTMLElement, towards: number, name: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const old = desk.querySelector<HTMLElement>("[role=dialog]")!;
  const ghost = desk.cloneNode(false) as HTMLElement, open = old.cloneNode(true) as HTMLElement;
  const scrolls = [...old.querySelectorAll(`.${styles.body}, [data-scrolls]`)].map((b) => b.scrollTop);
  // From however far it had come, for someone leafing quickly through the books.
  const from = poseOf(old);
  ghost.classList.add(styles.ghost);
  ghost.dataset.ghost = name;
  ghost.inert = true;
  open.removeAttribute("role");
  open.removeAttribute("aria-modal");
  open.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  open.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; img.loading = "eager"; });
  ghost.append(open);
  // Its colours stay until the next one's are there.
  const air = desk.cloneNode(false) as HTMLElement, world = desk.querySelector(`.${styles.world}`)!.cloneNode(true) as HTMLElement;
  air.classList.add(styles.ghost, styles.leaving);
  air.inert = true;
  world.style.opacity = getComputedStyle(desk.querySelector(`.${styles.world}`)!).opacity;
  air.append(world);
  desk.after(ghost, air);
  air.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 440, duration: 420, fill: "both" }).finished.then(() => air.remove(), () => air.remove());
  // Out at the sides, nothing of the two overlaps: from there on the next one is in front.
  ghost.animate([{ zIndex: 51 }, { zIndex: 49 }], { delay: 440, duration: 1, fill: "both" });
  open.querySelectorAll(`.${styles.turn}`).forEach((el) => el.animate([{}, { opacity: 0 }], { duration: TUCK, fill: "both" }));
  open.querySelectorAll(`.${styles.body}, [data-scrolls]`).forEach((b, i) => { b.scrollTop = scrolls[i]; });
  // Its tabs slip back in behind the cover first.
  const away = (selector: string, to: string) => open.querySelectorAll(selector).forEach((el) => el.animate([{}, { transform: to }], { duration: TUCK, easing: "cubic-bezier(.4, 0, .8, .6)", fill: "both" }));
  if (phone()) away(`.${styles.marks} button`, "translateY(110%)");
  else open.querySelectorAll(`.${styles.marks} button`).forEach((el) => el.animate([
    { transform: "translateZ(var(--z))", clipPath: "inset(-6px -12px -6px -6px)" }, { transform: "translateZ(var(--z)) translateX(-100%)", clipPath: "inset(-6px -12px -6px 100%)" },
  ], { duration: TUCK, easing: "cubic-bezier(.4, 0, .8, .6)", fill: "both" }));
  away(`.${styles.versions} button`, "translateY(-110%)");
  away("[popovertarget]", "translateY(110%)");
  homeward = () => {
    homeward = undefined;
    const home = () => [shelved(name), spineOnShelf(undefined, name) ?? undefined];
    const back = fly(open, true, { name, swap: towards, from });
    home().forEach((el) => takeOff(el, true));
    playShut(lidTurn(open.querySelector<HTMLElement>(`.${styles.lid}`)));
    back.then(async () => {
      // Opened again in the meantime: then its place stays empty.
      if (!ghost.isConnected) return;
      home().forEach((el) => takeOff(el, false));
      await ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "forwards" }).finished.catch(() => {});
      ghost.remove();
    }, () => ghost.remove());
  };
}

// Brings a book's place into view. The shelf glides there, but where everything ends up is known at once.
export function bringUp(name: string): boolean {
  const place = document.querySelector(`[data-shelf="${CSS.escape(name)}"]`), before = scrollY;
  if (!place || spotOnShelf(undefined, name)) return false;
  place.scrollIntoView({ block: "center" });
  const moved = scrollY - before, far = innerHeight * 0.7;
  if (!moved || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  requestAnimationFrame(() => place.closest("main")?.animate(
    [{ transform: `translateY(${Math.max(-far, Math.min(far, moved))}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2, .7, .2, 1)" },
  ));
  return true;
}

// A page being turned by hand: where it was taken hold of, and how far over it is.
export interface Hand {
  id: number; x: number; y: number;
  // Which page it is turning away from, once it is moving.
  from?: string; back: boolean; reach: number; p: number; speed: number; lastX: number; lastT: number;
  scrolls: number[];
}
// The leaf in that hand. `at` lays it anywhere from 0 (as it was) to 1 (turned).
export interface Leaf { at: (p: number) => void; done: () => void; stop?: () => void; back?: () => void; shuts?: boolean }

export type Cover = "front" | "back";
// The whole cover turning, from the first page to the front of the book or from the last page to its back.
// `at` lays it anywhere from 0 (open) to 1 (shut). Laid at 1 it stays there.
export function coverTurn(open: HTMLElement, side: Cover) {
  const single = phone(), lid = open.querySelector<HTMLElement>(`.${styles.lid}`)!, right = open.querySelector<HTMLElement>(`.${styles.half}`)!;
  const timing = { duration: 1000, easing: "linear", fill: "both" } as const, front = side === "front";
  const all = [
    // Lifted a little on the way, so the two halves never cut through each other.
    front ? lid.animate([{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }], timing)
      : right.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], timing),
    ...(single ? [] : [open.animate([{ translate: "0px" }, { translate: `${(front ? -1 : 1) * open.offsetWidth / 4}px` }], timing)]),
  ];
  all.forEach((a) => a.pause());
  return { side, at: (p: number) => all.forEach((a) => { a.currentTime = p * 1000; }), cancel: () => all.forEach((a) => a.cancel()) };
}

/** A shut book in the hand, spinning about its own middle. At 0 degrees its front shows, half a turn on its back. */
export function bookSpin(open: HTMLElement) {
  const lid = open.querySelector<HTMLElement>(`.${styles.lid}`)!, half = open.querySelector<HTMLElement>(`.${styles.half}`)!;
  const flat = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(0deg)" }], timing = { duration: 1000, easing: "linear", fill: "both" } as const;
  // Shut, it is the right half of the open book.
  const middle = phone() ? 0 : open.offsetWidth / 4, deep = depthOf(half) / 2, body = thicken(half, timing);
  const held = [lid.animate(flat, timing), half.animate(flat, timing), ...body];
  held.forEach((a) => { a.pause(); a.currentTime = 500; });
  let pose: Animation | undefined;
  return {
    at(angle: number) {
      const turn = (angle * Math.PI) / 180, side = Math.abs(Math.sin(turn)), last = pose;
      // Round the middle of the block, so that either cover comes to lie just where the other one was.
      const transform = `translate3d(0, ${-side * 10}px, ${-deep - side * 60}px) rotateY(${angle}deg) translate3d(${-middle}px, 0, ${deep}px)`;
      pose = open.animate([{ transform, translate: "0px" }, { transform, translate: "0px" }], timing);
      pose.pause();
      last?.cancel();
    },
    cancel() { pose?.cancel(); held.forEach((a) => a.cancel()); },
  };
}

// These have their own use for being dragged.
export function holdsStill(target: Element, book: HTMLElement) {
  if (target.closest("input, select, textarea, [data-holds]")) return true;
  for (let el: Element | null = target; el && el !== book; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.classList.contains(styles.body)) return true;
  }
  return false;
}

// Lets go of the leaf: it falls the rest of the way, quickly at first, then settles.
export function glide(from: number, to: number, at: (p: number) => void, end: () => void, whole = false, length = whole ? 620 : 160 + 300 * Math.abs(to - from)) {
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, (now - start) / length));
    // Turned by a button it sets off gently too.
    at(from + (to - from) * (whole ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3));
    if (t < 1) frame = requestAnimationFrame(step); else end();
  });
  return () => cancelAnimationFrame(frame);
}

export const now = () => performance.now();
