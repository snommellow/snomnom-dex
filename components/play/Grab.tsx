"use client";

import styles from "./Play.module.css";

interface Props { onDrop: (at?: { x: number; y: number }) => void; title?: string; className?: string; label?: string; /** With a finger it is only tapped, so that the list it is in can be scrolled. */ mouseOnly?: boolean; children: React.ReactNode }
/** Tapped it drops in from above; dragged off it goes where you let go. The picture in it is what one drags. */
export default function Grab({ onDrop, title, className = styles.item, label, mouseOnly, children }: Props) {
  function grab(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || (mouseOnly && e.pointerType !== "mouse")) return;
    const button = e.currentTarget, x = e.clientX, y = e.clientY, img = button.querySelector<HTMLElement | SVGElement>("img, svg")!, at = img.getBoundingClientRect();
    // A copy over everything, or the panel would cut it off.
    let ghost: HTMLElement | null = null;
    const move = (m: PointerEvent) => {
      if (!ghost && Math.hypot(m.clientX - x, m.clientY - y) > 10) {
        ghost = img.cloneNode(true) as HTMLElement;
        ghost.classList.add(styles.ghost);
        Object.assign(ghost.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
        (button.closest("dialog") ?? document.body).append(ghost);
        img.style.visibility = "hidden";
        button.dataset.dragged = "yes";
      }
      if (ghost) ghost.style.transform = `translate(${m.clientX - x}px, ${m.clientY - y}px)`;
    };
    const up = (u: PointerEvent) => {
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", up);
      button.removeEventListener("pointercancel", up);
      ghost?.remove();
      img.style.visibility = "";
      // Let go over where it came from it stays there. The click that follows is not another one.
      if (ghost && u.type === "pointerup" && !document.elementFromPoint(u.clientX, u.clientY)?.closest("[data-source]")) onDrop({ x: u.clientX, y: u.clientY + 20 });
      setTimeout(() => { button.dataset.dragged = ""; });
    };
    button.setPointerCapture(e.pointerId);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
  }
  return <button className={className} title={title} aria-label={label} onPointerDown={grab} onClick={(e) => { if (!e.currentTarget.dataset.dragged) onDrop(); }}>{children}</button>;
}
