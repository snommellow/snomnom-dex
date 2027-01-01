"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { playBook } from "@/lib/bookSounds";
import { bookSpin, bringUp, copyOf, coverOf, coverTurn, fly, glide, holdsStill, lidTurn, now, phone, playOpen, playShut, sendHome, sendOff, shelved, spineOnShelf, takeOff, useTwoPages, type Cover, type Hand, type Leaf } from "./bookMoves";
import { FOLDED, UNFOLDED, frameOf, refill } from "./unfold";
import styles from "./Book.module.css";

/** An open book: it comes off the shelf, its pages turn by tab, arrow or hand, and it goes back where it stood. */
export function useOpenBook<K extends string>({ name: slotName, book, spine, swap, again, tabs, tab, page, onTab, onClose }: {
  // What its place on the shelf is called.
  name: string;
  // The book there, unless this one was opened from another book; and its side, when that is what was tapped.
  book?: HTMLElement;
  spine?: HTMLElement;
  // Opened from another book: which way that one leaves, -1 for left.
  swap?: number;
  // That was the same book, with other cards in it: neither comes off the shelf.
  again?: boolean;
  tabs: K[];
  tab: K;
  // Changes with everything that turns a page.
  page: string;
  onTab: (tab: K) => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(!book);
  // Far enough open for things to come out of the pages; then closing.
  const [ready, setReady] = useState(false);
  const [shutting, setShutting] = useState(false);
  const [burst, setBurst] = useState(0);
  const deskRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLButtonElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const jacketRef = useRef<HTMLDivElement>(null);
  const looseRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const twoPages = useTwoPages();
  const leafsRef = useRef<HTMLDivElement>(null);
  const stopReading = useRef<(() => void) | null>(null);
  const closing = useRef(false);
  const mounted = useRef(false);
  // The pages being left, kept so they can be turned over the new ones.
  const oldPages = useRef<{ left: (face: HTMLElement) => void; right: (face: HTMLElement) => void; back: boolean; grip?: number } | null>(null);
  const hand = useRef<Hand | null>(null);
  const leafInHand = useRef<Leaf | null>(null);
  // A drag ends in a click, which is not meant for whatever is under it.
  const dragged = useRef(false);
  // Turned past its first or last page the book is shut, and shows that cover until it is opened again or put back.
  const [cover, setCover] = useState<Cover | null>(null);
  // Lying still, with only the cover to see.
  const [resting, setResting] = useState(false);
  const covering = useRef<ReturnType<typeof coverTurn> | null>(null);
  // Shut and spinning in the hand: how far round it is, in degrees.
  const spinning = useRef<{ turn: ReturnType<typeof bookSpin>; angle: number; from: number; stop?: () => void } | null>(null);
  const move = useCallback((away: boolean, wait = 0): Promise<unknown> => {
    const open = bookRef.current;
    return open ? fly(open, away, { book, spine, name: again && !away ? "" : slotName, swap: away ? undefined : swap, wait }) : Promise.resolve();
  }, [book, spine, swap, again, slotName]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    // Its place is empty until it is back, also if it was another book that came from the shelf.
    if (!spine) takeOff(shelved(slotName), true);
    if (swap) takeOff(spineOnShelf(spine, slotName) ?? undefined, true);
    stopReading.current?.();
    settle();
    setOpen(false);
    setShutting(true);
    // Another book may have replaced this one while it was closing; that one stays open.
    const back = move(true);
    if (covering.current) playBook("slide"); else if (!book && !spine && frameOf(slotName)) playBook("shut", FOLDED); else playShut(lidTurn(lidRef.current));
    back.then(async () => {
      if (!mounted.current) return;
      // The one on the shelf shows through as this one goes: text is drawn a little softer on something that moves.
      [book, shelved(slotName), spineOnShelf(spine, slotName) ?? undefined].forEach((el) => takeOff(el, false));
      await deskRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "forwards" }).finished.catch(() => {});
      if (mounted.current) onClose();
    });
  }

  // A cover still on its way is there at once.
  function settle() {
    if (spinning.current) { hand.current = null; layDown(); }
    if (!covering.current) return;
    leafInHand.current?.stop?.();
    leafInHand.current = null;
    hand.current = null;
    covering.current.at(1);
  }

  /** Takes hold of a cover: of the open book's, to shut it, or of the one that shows, to open it again. */
  function takeCover(side: Cover): Leaf {
    const opening = cover !== null, turn = covering.current ??= coverTurn(bookRef.current!, side);
    stopReading.current?.();
    if (opening) flushSync(() => setResting(false));
    else flushSync(() => setCover(side));
    const shut = () => { turn.at(1); leafInHand.current = null; setResting(true); };
    const lieOpen = () => {
      turn.cancel();
      covering.current = null;
      leafInHand.current = null;
      if (bookRef.current) bookRef.current.dataset.returned = "";
      setCover(null);
    };
    const leaf: Leaf = { at: (p) => turn.at(opening ? 1 - p : p), done: opening ? lieOpen : shut, back: opening ? shut : lieOpen, shuts: !opening };
    leaf.at(0);
    return leafInHand.current = leaf;
  }

  /** Picks up the shut book, to spin it round. */
  function pickUp() {
    const angle = cover === "back" ? -180 : 0, turn = bookSpin(bookRef.current!);
    flushSync(() => setResting(false));
    turn.at(angle);
    covering.current?.cancel();
    covering.current = null;
    return spinning.current = { turn, angle, from: angle };
  }
  /** Lays it down again on whichever cover is nearest. */
  function layDown() {
    const s = spinning.current, open = bookRef.current;
    if (!s || !open) return;
    s.stop?.();
    const side: Cover = Math.abs(Math.round(s.angle / 180)) % 2 ? "back" : "front";
    const lying = coverTurn(open, side);
    lying.at(1);
    covering.current = lying;
    s.turn.cancel();
    spinning.current = null;
    flushSync(() => { setCover(side); setResting(true); });
  }
  /** Lets it go: it spins on for as long as it was given a push, and comes to lie on a cover. */
  function spinTo(goal: number, whole = false) {
    const s = spinning.current!;
    s.stop = glide(s.angle, goal, (angle) => { s.angle = angle; s.turn.at(angle); }, () => { s.angle = goal; layDown(); playBook("land"); }, whole, Math.min(1100, 260 + 1.9 * Math.abs(goal - s.angle)));
  }
  /** Spins it to its other cover by itself. */
  function turnOver(way: 1 | -1) {
    if (leafInHand.current || spinning.current || !ready || closing.current) return;
    const s = pickUp();
    playBook("lift");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { s.angle += way * 180; return layDown(); }
    spinTo(s.angle + way * 180, true);
  }

  /** Turns the cover over by itself: to this side, or open again. */
  function turnCover(side: Cover) {
    if (leafInHand.current || spinning.current || !ready || closing.current) return;
    const leaf = takeCover(side);
    playBook(cover ? "open" : "shut", cover ? 0 : 240);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return leaf.done();
    leaf.stop = glide(0, 1, leaf.at, leaf.done, true);
  }

  useLayoutEffect(() => {
    const lid = lidRef.current, open = bookRef.current, jacket = jacketRef.current;
    mounted.current = true;
    // The book itself leaves the shelf: its cover comes along, and its place stays empty until it is back.
    // One without a book draws its own, as big as its place on the shelf.
    const place = document.querySelector<HTMLElement>(`div[data-shelf="${CSS.escape(slotName)}"]`), loose = looseRef.current;
    if (loose && place) {
      const { width, height } = getComputedStyle(place);
      Object.assign(loose.style, { width, height });
    }
    const source = book ?? looseRef.current?.querySelector<HTMLElement>(`.${styles.book}`);
    const cover = source && jacket ? coverOf(source, jacket) : null;
    takeOff(book, true);
    // One that came from another book has a place of its own to go back to: have it in view by then.
    const gliding = !!swap && !again && bringUp(slotName);
    if (swap) document.querySelectorAll(`[data-ghost="${CSS.escape(slotName)}"]`).forEach((el) => el.remove());
    sendHome();
    const side = spineOnShelf(spine, slotName) ?? undefined;
    const wait = swap && !again ? (gliding ? 340 : 240) : 0;
    const frame = book || side || swap ? null : frameOf(slotName);
    move(false, wait);
    if (book || side || swap || frame) playBook("slide");
    playOpen(lidTurn(lid));
    if (wait) lid?.animate([], { duration: wait }).finished.then(() => [shelved(slotName), side].forEach((el) => takeOff(el, true)), () => {});
    else takeOff(side, true);
    // Counted on the animations' own clock, so on a slow computer nothing pops out of a closed book.
    const early = lid?.animate([], { duration: again ? 900 : swap ? (side ? 860 : 780) + wait : side ? 740 : book ? 550 : frame ? UNFOLDED : 120 });
    early?.finished.then(() => { if (mounted.current && !closing.current) { setReady(true); setBurst((n) => n + 1); } }, () => {});
    return () => {
      mounted.current = false;
      early?.cancel();
      cover?.remove();
      takeOff(book, false);
      takeOff(shelved(slotName), false);
      takeOff(side, false);
      refill(slotName);
      [lid, open].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
    };
  }, [move, book, spine, swap, again, slotName]);

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 30);
    const before = document.activeElement as HTMLElement | null;
    bookRef.current?.focus({ preventScroll: true });
    // Keep the scrollbar's room, or the whole shelf would shift sideways.
    if (innerWidth > document.documentElement.clientWidth) document.documentElement.style.scrollbarGutter = "stable";
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
      document.documentElement.style.scrollbarGutter = "";
      stopReading.current?.();
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // Turn a real page when the bookmark changes. The leaf has a page on each side: going forward it carries the
  // old right page away and brings the new left one; going back, the other way round.
  useLayoutEffect(() => {
    const old = oldPages.current, host = leafsRef.current, open = bookRef.current, right = pageRef.current, left = leftRef.current;
    oldPages.current = null;
    if (!old || !host || !open || !right || !left) return;
    const div = (name: string, side?: string) => {
      const el = document.createElement("div");
      el.className = name;
      if (side) el.dataset.side = side;
      return el;
    };
    const faces = { right: div(styles.face, "right"), left: div(styles.face, "left") };
    const shades = [faces.right, faces.left].map((face) => { const shade = div(styles.shade); face.append(shade); return shade; });
    const leaf = div(styles.leaf);
    leaf.append(faces.right, faces.left);
    // What the leaf hasn't covered yet still shows the old page.
    const still = div(styles.still, old.back ? "right" : "left");
    const cast = div(styles.shade);
    still.append(cast);
    host.append(still, leaf);
    old[old.back ? "right" : "left"](still);
    old[old.back ? "left" : "right"](faces[old.back ? "left" : "right"]);
    open.dataset.turning = "";

    const byHand = old.grip !== undefined;
    // Taken by a corner, that corner leads.
    const bend = byHand ? (0.5 - old.grip!) * 7 : -3;
    const timing = { duration: phone() ? 520 : 760, easing: byHand ? "linear" : "cubic-bezier(.42, .02, .3, 1)", fill: "both", direction: old.back ? "reverse" : "normal" } as const;
    const turn = leaf.animate([
      { transform: "translateZ(1px) rotateY(0deg) skewY(0deg)" },
      // With one page on show it is out of sight from there on: most of the time goes to getting there.
      { transform: `translateZ(1px) rotateY(-90deg) skewY(${bend}deg)`, offset: phone() ? 0.9 : 0.5 },
      { transform: "translateZ(1px) rotateY(-180deg) skewY(0deg)" },
    ], timing);
    const shadows = shades.map((el) => el.animate([{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0 }], timing));
    const castShadow = cast.animate([{ opacity: 0 }, { opacity: 0.5 }, { opacity: 0 }], timing);
    // The new page goes on the leaf just before that side comes into view, so it has had time to load.
    const late = leaf.animate([], { duration: byHand || phone() ? 40 : timing.duration * 0.26 });
    late.finished.then(() => {
      const page = old.back ? right : left;
      const face = faces[old.back ? "right" : "left"];
      face.dataset.fresh = "";
      if (page.isConnected) copyOf(page, null, old.back ? "right" : "left")(face);
    }, () => {});
    const done = () => { host.replaceChildren(); delete open.dataset.turning; leafInHand.current = null; };
    turn.finished.then(done, () => {});
    if (byHand) {
      const all = [turn, ...shadows, castShadow];
      all.forEach((a) => a.pause());
      // Never quite to the end, where it would let go by itself.
      leafInHand.current = { at: (p) => all.forEach((a) => { a.currentTime = Math.min(0.999, Math.max(0.001, p)) * timing.duration; }), done };
    }
    return () => { leafInHand.current?.stop?.(); turn.cancel(); late.cancel(); done(); };
  }, [page]);

  // Keeps a copy of these pages, to be turned over the next ones.
  function leavePage(back: boolean, grip?: number) {
    playBook(grip === undefined ? "page" : "lift");
    delete bookRef.current?.dataset.returned;
    if (pageRef.current && leftRef.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      oldPages.current = { left: copyOf(leftRef.current, popupRef.current, "left"), right: copyOf(pageRef.current, popupRef.current, "right"), back, grip };
    }
  }

  function goToTab(next: K, grip?: number) {
    if (next === tab) return;
    leavePage(tabs.indexOf(next) < tabs.indexOf(tab), grip);
    onTab(next);
  }

  const pageNo = tabs.indexOf(tab);
  const before = tabs[pageNo - 1], after = tabs[pageNo + 1];
  // Where the arrows, the keys and a drag lead: another page, a cover, or back into the book.
  const steps = {
    left: cover === "front" ? { to: null, label: "Turn the book over", go: () => turnOver(1) } : cover === "back" ? { to: null, label: "Open the book again", go: () => turnCover("back") } : before ? { to: before, label: null, go: () => goToTab(before) } : { to: null, label: "Front cover", go: () => turnCover("front") },
    right: cover === "back" ? { to: null, label: "Turn the book over", go: () => turnOver(-1) } : cover === "front" ? { to: null, label: "Open the book again", go: () => turnCover("front") } : after ? { to: after, label: null, go: () => goToTab(after) } : { to: null, label: "Back cover", go: () => turnCover("back") },
  };

  function takeHold(e: React.PointerEvent<HTMLElement>) {
    dragged.current = false;
    if (hand.current || leafInHand.current || spinning.current || !ready || closing.current || e.button !== 0 || !e.isPrimary || holdsStill(e.target as Element, e.currentTarget)) return;
    hand.current = { id: e.pointerId, x: e.clientX, y: e.clientY, back: false, reach: 0, p: 0, speed: 0, lastX: e.clientX, lastT: now(), scrolls: [] };
  }

  function drag(e: React.PointerEvent<HTMLElement>) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id) return;
    // The button was let go outside the window.
    if (e.pointerType === "mouse" && !e.buttons) return letGo(e);
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (!h.from) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { hand.current = null; return; }
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
      if (cover) {
        // Shut, there are no pages to turn: the whole book spins with the hand.
        const s = pickUp();
        Object.assign(h, { from: tab, reach: jacketRef.current!.offsetWidth * 0.95, x: h.x + Math.sign(dx) * 8, speed: 0 });
        dragged.current = true;
        e.currentTarget.setPointerCapture(h.id);
        playBook("lift");
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) { hand.current = null; s.angle += Math.sign(dx) * 180; layDown(); setTimeout(() => { dragged.current = false; }, 400); return; }
      }
    }
    const spin = spinning.current;
    if (spin && h.from) {
      const t = now();
      spin.angle = spin.from + ((e.clientX - h.x) / h.reach) * 180;
      spin.turn.at(spin.angle);
      if (t > h.lastT) h.speed = h.speed * 0.6 + (0.4 * (e.clientX - h.lastX)) / (t - h.lastT);
      Object.assign(h, { lastX: e.clientX, lastT: t });
      return;
    }
    if (!h.from) {
      const next = dx > 0 ? before : after;
      const half = leafsRef.current!.offsetWidth, box = e.currentTarget.getBoundingClientRect();
      const single = phone(), hinge = single ? box.left : box.left + box.width / 2;
      // How far from the hinge it is held, so the paper stays under the hand all the way over.
      const held = dx > 0 ? hinge - h.x : h.x - hinge;
      Object.assign(h, { from: tab, back: dx > 0, reach: single ? half * 0.42 : Math.min(half, Math.max(half * 0.5, held)), x: h.x + Math.sign(dx) * 8 });
      h.scrolls = bodies().map((b) => b.scrollTop);
      dragged.current = true;
      e.currentTarget.setPointerCapture(h.id);
      if (next) flushSync(() => goToTab(next, Math.min(1, Math.max(0, (h.y - box.top) / box.height))));
      else {
        playBook("lift");
        const leaf = takeCover(dx > 0 ? "front" : "back");
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) leaf.done();
      }
      // With less motion asked for, the page has simply changed.
      if (!leafInHand.current) { hand.current = null; return; }
    }
    const along = Math.max(0, h.back ? e.clientX - h.x : h.x - e.clientX);
    h.p = Math.acos(Math.max(-1, 1 - along / h.reach)) / Math.PI;
    const t = now();
    if (t > h.lastT) h.speed = h.speed * 0.6 + 0.4 * ((e.clientX - h.lastX) * (h.back ? 1 : -1)) / (t - h.lastT);
    h.lastX = e.clientX;
    h.lastT = t;
    leafInHand.current?.at(h.p);
  }

  const bodies = () => [leftRef.current, pageRef.current].flatMap((page) => [...(page?.querySelectorAll<HTMLElement>(`.${styles.body}, [data-scrolls]`) ?? [])]);

  function letGo(e: React.PointerEvent<HTMLElement>) {
    const h = hand.current, leaf = leafInHand.current;
    if (!h || e.pointerId !== h.id) return;
    hand.current = null;
    // Only the click that comes with letting go is swallowed.
    setTimeout(() => { dragged.current = false; }, 0);
    if (h.from && spinning.current) {
      const s = spinning.current, push = now() - h.lastT > 90 ? 0 : h.speed;
      // A push carries it on, a hard one more than once round.
      return spinTo(Math.round((s.angle + Math.max(-620, Math.min(620, push * 230))) / 180) * 180);
    }
    if (!h.from || !leaf) return;
    // A flick is enough; held still, it falls to the nearer side.
    const speed = now() - h.lastT > 90 ? 0 : h.speed;
    const over = e.type !== "pointercancel" && (speed > 0.35 || (h.p > 0.5 && speed > -0.35));
    playBook(over && leaf.shuts ? "shut" : "land");
    leaf.stop = glide(h.p, over ? 1 : 0, leaf.at, over ? leaf.done : leaf.back ?? (() => {
      // It fell back: this page was never left, so it is put back as it was, without its entrance.
      if (bookRef.current) bookRef.current.dataset.returned = "";
      flushSync(() => onTab(h.from as K));
      bodies().forEach((b, i) => { b.scrollTop = h.scrolls[i] ?? 0; });
    }));
  }

  const popupCentre = useCallback(() => {
    const r = (popupRef.current ?? bookRef.current)!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, []);

  // Shutting the book takes away the bookmark or button that was used last, and the keys with it: the book listens itself then.
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => { if (document.activeElement === document.body) bookRef.current?.focus({ preventScroll: true }); });
    });
    return () => cancelAnimationFrame(frame);
  }, [cover, resting]);

  // Everything in the book leans a little towards the pointer, nearer things more.
  // Only the pop-up follows the pointer. The pages lie still, or every button would slide about under it.
  function lean(e: React.PointerEvent) {
    if (e.pointerType === "touch") return;
    popupRef.current?.style.setProperty("--mx", `${(e.clientX / innerWidth) * 2 - 1}`);
    popupRef.current?.style.setProperty("--my", `${(e.clientY / innerHeight) * 2 - 1}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if ((e.target as Element).closest("[popover]") || (e.key === "Escape" && document.querySelector(":popover-open"))) return;
    if (e.key === "Escape") close();
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) && e.key !== "Tab") return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      steps[e.key === "ArrowRight" ? "right" : "left"]?.go();
    }
    if (e.key === "Tab") {
      // Keep focus inside the open book.
      const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input, select")].filter((el) => !el.closest("[popover]") && el.checkVisibility({ visibilityProperty: true }));
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || document.activeElement === bookRef.current && e.shiftKey) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
    }
  }

  /** Hands its place over to another book, or to itself with other cards in it. False when it was closing already. */
  function leaveTo(towards: number, again = false): boolean {
    if (closing.current) return false;
    stopReading.current?.();
    settle();
    if (deskRef.current) sendOff(deskRef.current, towards, again ? "" : slotName);
    return true;
  }

  /** Something that goes on by itself, like a voice, until the book is closed or left. */
  const until = (stop: () => void) => { stopReading.current = stop; };
  const hush = () => stopReading.current?.();
  const still = () => mounted.current;
  /** Something else is in the hand now: no page follows it. */
  const letBe = () => { hand.current = null; };

  return {
    until, hush, still, letBe, ready, shutting, open, burst, setBurst, twoPages, deskRef, popupRef, bookRef, lidRef, jacketRef, looseRef, pageRef, leftRef, leafsRef,
    close, goToTab, leavePage, leaveTo, popupCentre, lean, onKeyDown, arrows: steps, pageNo, resting,
    /** A tap on the cover that shows, front or back, puts the book away. */
    tapCover: close, coverUp: cover,
    // Everything the book itself listens to.
    held: {
      "data-cover": cover ?? undefined, "data-resting": resting || undefined,
      onClickCapture: (e: React.MouseEvent) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); dragged.current = false; } },
      onPointerDown: takeHold, onPointerMove: drag, onPointerUp: letGo, onPointerCancel: letGo,
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
    },
  };
}
