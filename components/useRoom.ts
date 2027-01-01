"use client";
import { useSyncExternalStore } from "react";

const listen = (on: () => void) => { addEventListener("resize", on); return () => removeEventListener("resize", on); };
/** How many things of about that width fit beside each other in the market, and how many on a phone. */
export const useRoom = (width: number, phone: number) => useSyncExternalStore(listen, () => (innerWidth <= 760 ? phone : Math.max(2, Math.floor((Math.min(1560, innerWidth) - 48 + 14) / (width + 14)))), () => phone);
