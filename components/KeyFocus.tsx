"use client";

import { useEffect } from "react";

/** Where the keys are is only shown to those who go from one thing to the next with Tab, and until they take the mouse again. A window that opens, or a key like Escape, is no reason for a yellow frame. */
export default function KeyFocus() {
  useEffect(() => {
    const root = document.documentElement, keys = (e: KeyboardEvent) => { if (e.key === "Tab") root.dataset.keys = ""; }, hand = () => { delete root.dataset.keys; };
    addEventListener("keydown", keys, true);
    addEventListener("pointerdown", hand, true);
    return () => { removeEventListener("keydown", keys, true); removeEventListener("pointerdown", hand, true); };
  }, []);
  return null;
}
