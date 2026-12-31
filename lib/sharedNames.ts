// Nicknames from other players, kept by the names service (community/). Without its address there is no sharing at all.
const SERVICE = process.env.NEXT_PUBLIC_NAMES_URL?.replace(/\/$/, "");
export const SHARING = !!SERVICE;

export interface SharedName { id: number; pokemon: number; name: string; givers: number }
/** Why it wasn't shared. "offline" is anything that may work another time. */
export type Trouble = "word" | "contact" | "letters" | "offline";

const KEY = "snomnom-names-id";
let hand: string | undefined;
/** A random number, made up when it is first needed: it lets a name be taken back, and says nothing about anyone. */
function who(): string {
  if (!hand) {
    try { hand = localStorage.getItem(KEY) ?? undefined; } catch { /* private browsing: just this once */ }
    if (!hand) {
      hand = crypto.randomUUID();
      try { localStorage.setItem(KEY, hand); } catch { /* the same */ }
    }
  }
  return hand;
}

async function send(path: string, body: object): Promise<Trouble | null> {
  try {
    const res = await fetch(`${SERVICE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, who: who() }), signal: AbortSignal.timeout(8000) });
    if (res.ok) return null;
    const why = ((await res.json().catch(() => null)) as { why?: string } | null)?.why;
    return why === "word" || why === "contact" || why === "letters" ? why : "offline";
  } catch { return "offline"; }
}
export const shareName = (pokemon: number, name: string) => send("/share", { pokemon, name });
export const takeBack = (pokemon: number, name: string) => send("/take-back", { pokemon, name });
export const reportName = (id: number) => send("/report", { id });

export async function loadShared(ids: number[]): Promise<SharedName[]> {
  const res = await fetch(`${SERVICE}/names?of=${ids.join()}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}
