// Which sound a press makes, by what was pressed. Everything new gets one without being told.
import type { Sound } from "./bookSounds";

/** What there is to know of the thing pressed, before anything changed. */
export interface Pressed { tag: string; role?: string | null; href?: string | null; checked?: string | null; pressed?: string | null; expanded?: string | null; popup?: boolean; label?: string | null; disabled?: boolean }

export function soundOf(p: Pressed): Sound | null {
  if (p.disabled) return null;
  if (p.role === "switch") return p.checked === "true" ? "off" : "on";
  if (p.tag === "a") {
    if (!p.href?.startsWith("/")) return "tap";
    return p.href === "/" ? "back" : "app";
  }
  if (p.tag === "select" || p.expanded === "false") return "menu";
  if (p.expanded === "true" || /^(Close|Clear)/.test(p.label ?? "")) return "tap";
  // One of several: a type, a view, a side.
  if (p.role === "radio" || p.role === "option" || p.pressed) return "pick";
  return p.tag === "button" ? "tap" : null;
}
