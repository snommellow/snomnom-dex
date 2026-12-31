export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** What comes within `ms`, or nothing. */
export const within = <T,>(what: Promise<T>, ms: number): Promise<T | undefined> => Promise.race([what, new Promise<undefined>((r) => setTimeout(r, ms))]);
