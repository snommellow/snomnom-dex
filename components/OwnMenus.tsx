"use client";

// The words that come up over a thing, and what drops out of a list to choose from, in the Pokédex's own look instead of the
// computer's. It listens to the whole page: a `title` or a `<select>` anywhere, also one that is yet to be written, gets them by itself.
import { useEffect } from "react";
import { besideBox } from "@/lib/besideBox";
import { playBook } from "@/lib/bookSounds";
import styles from "./OwnMenus.module.css";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const screen = () => ({ width: document.documentElement.clientWidth, height: innerHeight });
/** Over everything else, a dialog too, which leaves nothing outside of it usable. */
const hostOf = (el: Element) => el.closest("dialog[open]") ?? document.body;

function tips() {
  const tip = document.createElement("div");
  tip.className = styles.tip;
  tip.popover = "manual";
  tip.setAttribute("aria-hidden", "true");
  let on: HTMLElement | null = null, words = "", soon: ReturnType<typeof setTimeout> | undefined, last = 0;

  // Its own title is out of the way as long as ours is there, or the computer would show it as well.
  const watch = new MutationObserver(() => { const next = on?.getAttribute("title"); if (!on || !next) return; words = next; on.removeAttribute("title"); if (tip.isConnected) place(); });
  const place = () => {
    if (!on?.isConnected) return off();
    tip.textContent = words;
    const { up, left, top } = besideBox(on.getBoundingClientRect(), { width: tip.offsetWidth, height: tip.offsetHeight }, screen(), { over: true, middle: true, gap: 9 });
    const box = on.getBoundingClientRect();
    tip.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
    tip.style.setProperty("--at", `${Math.max(12, Math.min(tip.offsetWidth - 12, box.left + box.width / 2 - left))}px`);
    tip.toggleAttribute("data-under", !up);
  };
  const off = () => {
    clearTimeout(soon);
    watch.disconnect();
    if (on && !on.hasAttribute("title")) on.setAttribute("title", words);
    if (tip.isConnected) { last = performance.now(); tip.remove(); }
    on = null;
  };
  const show = (el: HTMLElement, wait: number) => {
    off();
    const said = el.getAttribute("title")!.trim();
    // It says so itself already.
    if (!said || (el.innerText?.trim() === said && el.scrollWidth <= el.clientWidth + 1)) return;
    on = el; words = said;
    el.removeAttribute("title");
    watch.observe(el, { attributes: true, attributeFilter: ["title"] });
    soon = setTimeout(() => { if (!on?.isConnected) return off(); hostOf(on).append(tip); tip.showPopover(); place(); }, performance.now() - last < 250 ? 0 : wait);
  };
  const titled = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>("[title]") ?? null;
  // Only what somebody does brings one up. A window that opens gives its first button the focus by itself, and may come up under a pointer that lies still: neither asks for words.
  let stepped = -1e4, x = -1, y = -1, under: HTMLElement | null = null;
  const over = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const el = titled(e);
    under = null;
    if (el && el !== on && e.clientX === x && e.clientY === y) { if (on && !on.contains(e.target as Node)) off(); under = el; return; }
    if (el instanceof HTMLElement) { if (!on?.contains(e.target as Node) || on.contains(el)) show(el, 350); } else if (on && !on.contains(e.target as Node)) off();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch" || (e.clientX === x && e.clientY === y)) return;
    x = e.clientX; y = e.clientY;
    if (under) { const el = under; under = null; if (!on && el.title && el.contains(e.target as Node)) show(el, 350); }
  };
  const leftIt = (e: PointerEvent) => { if (on && !on.contains(e.relatedTarget as Node | null)) off(); };
  const focus = (e: FocusEvent) => { const el = e.target as HTMLElement; if (el instanceof HTMLElement && el.title && performance.now() - stepped < 120 && el.matches(":focus-visible")) show(el, 350); };
  const key = (e: KeyboardEvent) => { if (/^(Tab|Arrow|Home|End)/.test(e.key)) stepped = performance.now(); if (e.key !== "Tab" && e.key !== "Shift") off(); };
  document.addEventListener("pointerover", over);
  document.addEventListener("pointermove", move, { capture: true, passive: true });
  document.addEventListener("pointerout", leftIt);
  document.addEventListener("focusin", focus);
  document.addEventListener("focusout", off);
  document.addEventListener("pointerdown", off, true);
  document.addEventListener("keydown", key, true);
  document.addEventListener("scroll", off, true);
  return () => {
    off();
    document.removeEventListener("pointerover", over);
    document.removeEventListener("pointermove", move, true);
    document.removeEventListener("pointerout", leftIt);
    document.removeEventListener("focusin", focus);
    document.removeEventListener("focusout", off);
    document.removeEventListener("pointerdown", off, true);
    document.removeEventListener("keydown", key, true);
    document.removeEventListener("scroll", off, true);
  };
}

function lists() {
  let shut: ((back?: boolean) => void) | undefined, count = 0;

  const open = (select: HTMLSelectElement) => {
    shut?.();
    const list = document.createElement("div"), rows: { el: HTMLElement; at: number }[] = [], name = `own-list-${++count}`;
    list.className = styles.list;
    list.popover = "manual";
    list.tabIndex = -1;
    list.id = name;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", select.getAttribute("aria-label") ?? select.labels?.[0]?.textContent?.slice(0, 60) ?? "Choose");
    for (const o of select.options) {
      const group = o.parentElement instanceof HTMLOptGroupElement ? o.parentElement : null;
      if (group && group.firstElementChild === o) { const head = document.createElement("b"); head.textContent = group.label; list.append(head); }
      if (o.hidden) continue;
      const el = document.createElement("div");
      el.id = `${name}-${o.index}`;
      el.setAttribute("role", "option");
      el.setAttribute("aria-selected", String(o.selected));
      if (o.disabled || group?.disabled) el.setAttribute("aria-disabled", "true"); else rows.push({ el, at: o.index });
      el.textContent = o.label;
      list.append(el);
    }
    let now = Math.max(0, rows.findIndex((r) => r.at === select.selectedIndex));
    const mark = (to: number, scroll = true) => {
      rows[now]?.el.removeAttribute("data-now");
      now = Math.max(0, Math.min(rows.length - 1, to));
      const el = rows[now]?.el;
      if (!el) return;
      el.setAttribute("data-now", "");
      list.setAttribute("aria-activedescendant", el.id);
      if (scroll) el.scrollIntoView({ block: "nearest" });
    };
    hostOf(select).append(list);
    list.showPopover();
    const box = select.getBoundingClientRect();
    list.style.minWidth = `${box.width}px`;
    const { up, room, left, top } = besideBox(box, { width: list.offsetWidth, height: list.offsetHeight }, screen());
    Object.assign(list.style, { left: `${left}px`, top: `${top}px`, maxHeight: `${room}px` });
    select.setAttribute("aria-expanded", "true");
    rows[now]?.el.scrollIntoView({ block: "center" });
    mark(now, false);
    list.focus({ preventScroll: true });
    if (!calm()) list.animate([{ opacity: 0, transform: `translateY(${up ? 10 : -10}px) scaleY(.9)`, transformOrigin: up ? "bottom" : "top" }, { opacity: 1, transform: "none", transformOrigin: up ? "bottom" : "top" }], { duration: 150, easing: "cubic-bezier(.2, .8, .3, 1)" });

    const close = shut = (back = true) => {
      if (shut === close) shut = undefined;
      removeEventListener("pointerdown", outside, true);
      removeEventListener("scroll", away, true);
      removeEventListener("resize", away);
      watch.disconnect();
      select.removeAttribute("aria-expanded");
      if (back && select.isConnected) select.focus({ preventScroll: true });
      list.inert = true;
      const gone = () => list.remove();
      if (calm()) gone(); else list.animate([{}, { opacity: 0, transform: `translateY(${up ? 6 : -6}px)` }], { duration: 110, easing: "ease-in", fill: "forwards" }).finished.then(gone, gone);
    };
    const pick = (at: number) => {
      close();
      if (at === select.selectedIndex) return;
      select.selectedIndex = at;
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    };
    // A press beside it only puts it away.
    const outside = (e: PointerEvent) => {
      if (list.contains(e.target as Node)) return;
      const again = e.target === select;
      close(false);
      if (again) return;
      const hush = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener("click", hush, { capture: true, once: true });
      addEventListener("pointerup", () => setTimeout(() => removeEventListener("click", hush, true), 60), { once: true });
      e.stopPropagation();
    };
    const away = (e: Event) => { if (!(e.target instanceof Node && list.contains(e.target))) close(false); };
    const watch = new MutationObserver(() => { if (!select.isConnected) close(false); });
    watch.observe(document.body, { childList: true, subtree: true });
    addEventListener("pointerdown", outside, true);
    addEventListener("scroll", away, true);
    addEventListener("resize", away);

    list.addEventListener("pointermove", (e) => { const i = rows.findIndex((r) => r.el === e.target); if (i >= 0 && i !== now) mark(i, false); });
    list.addEventListener("click", (e) => { e.stopPropagation(); const row = rows.find((r) => r.el === e.target); if (row) pick(row.at); });
    let typed = "", clear: ReturnType<typeof setTimeout> | undefined;
    list.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Tab" || e.key === "Escape") { e.preventDefault(); return close(); }
      const page = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: rows.length - 1, PageDown: now + 8, PageUp: now - 8 }[e.key];
      if (page !== undefined) { e.preventDefault(); return mark(page); }
      if (e.key === "Enter" || (e.key === " " && !typed)) { e.preventDefault(); if (rows[now]) pick(rows[now].at); return; }
      if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      typed += e.key.toLowerCase();
      clearTimeout(clear);
      clear = setTimeout(() => { typed = ""; }, 700);
      const found = rows.findIndex((r) => r.el.textContent!.toLowerCase().startsWith(typed));
      if (found >= 0) mark(found);
    });
  };

  const selectOf = (e: Event) => { const el = e.target; return el instanceof HTMLSelectElement && !el.multiple && el.size < 2 && !el.disabled ? el : null; };
  let wasOpen: HTMLSelectElement | null = null, finger: { x: number; y: number } | null = null;
  const before = (e: PointerEvent) => { const el = selectOf(e); wasOpen = el?.hasAttribute("aria-expanded") ? el : null; };
  const toggle = (el: HTMLSelectElement) => { if (wasOpen === el) { wasOpen = null; el.focus({ preventScroll: true }); } else { open(el); playBook("tap"); } };
  const press = (e: MouseEvent) => { const el = selectOf(e); if (!el || e.button) return; e.preventDefault(); toggle(el); };
  const down = (e: TouchEvent) => { finger = selectOf(e) && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; };
  // A finger that slid over it was scrolling.
  const lifted = (e: TouchEvent) => { const el = selectOf(e), t = e.changedTouches[0]; if (!el || !finger || Math.hypot(t.clientX - finger.x, t.clientY - finger.y) > 10) return; e.preventDefault(); toggle(el); };
  const key = (e: KeyboardEvent) => { const el = selectOf(e); if (!el || e.metaKey || e.ctrlKey || !["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); open(el); };
  // Ahead of the one that puts an open list away.
  addEventListener("pointerdown", before, true);
  document.addEventListener("mousedown", press, true);
  document.addEventListener("touchstart", down, { capture: true, passive: true });
  document.addEventListener("touchend", lifted, { capture: true, passive: false });
  document.addEventListener("keydown", key, true);
  return () => {
    shut?.(false);
    removeEventListener("pointerdown", before, true);
    document.removeEventListener("mousedown", press, true);
    document.removeEventListener("touchstart", down, true);
    document.removeEventListener("touchend", lifted, true);
    document.removeEventListener("keydown", key, true);
  };
}

export default function OwnMenus() {
  useEffect(() => { const a = tips(), b = lists(); return () => { a(); b(); }; }, []);
  return null;
}
