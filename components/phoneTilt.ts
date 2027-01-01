// Turning the phone turns the card, as in TCG Pocket. An iPhone asks first, and only right after a tap.
const KEY = "snomnom-phone-tilt";
type Asks = { requestPermission?: () => Promise<"granted" | "denied" | "default"> };
/** It is a phone or a tablet that knows how it is held. */
export const canSway = () => "DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wantsSway = () => { try { return localStorage.getItem(KEY) === "on"; } catch { return false; } };
export const keepSway = (on: boolean) => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* just this once */ } };
/** To be called in the very tap. */
export function askSway(): Promise<boolean> {
  const ask = (window.DeviceOrientationEvent as unknown as Asks | undefined)?.requestPermission;
  return ask ? ask.call(window.DeviceOrientationEvent).then((a) => a === "granted", () => false) : Promise.resolve(true);
}
/** How far the phone has been turned from how it is mostly held, in degrees: that follows slowly, so the card comes to rest however one sits. */
export function sway(tell: (rx: number, ry: number) => void): () => void {
  let baseB = 0, baseG = 0, last = 0;
  const turn = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return;
    const side = screen.orientation?.angle ?? 0, b = side === 90 ? -e.gamma : side === 270 ? e.gamma : e.beta, g = side === 90 ? e.beta : side === 270 ? -e.beta : e.gamma, now = performance.now();
    // Held upright these leap: that is no turn of the hand.
    if (!last || Math.abs(b - baseB) > 70 || Math.abs(g - baseG) > 70) { baseB = b; baseG = g; }
    const by = last ? 1 - Math.exp(-(now - last) / 2600) : 0;
    last = now;
    baseB += (b - baseB) * by; baseG += (g - baseG) * by;
    tell(-(b - baseB), g - baseG);
  };
  addEventListener("deviceorientation", turn);
  return () => removeEventListener("deviceorientation", turn);
}
