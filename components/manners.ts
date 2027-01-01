// How a Pokémon moves by its nature. It stands on its feet all the while: everything turns about the ground under it.
import { calm } from "./ready";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const t = (transform: string, offset?: number): Keyframe => ({ transform, ...(offset !== undefined && { offset }) }), HOME = t("none");
const hops = (times: number, high: number) => [...Array.from({ length: times }, () => [t("scale(1.06, .92)"), t(`translateY(${-high}%) scale(.97, 1.04)`), t("scale(1.06, .92)")]).flat(), HOME];
const shakes = (times: number, far: number, at = "") => Array.from({ length: times }, (_, i) => t(`${at} translateX(${i % 2 ? far : -far}%)`));
/** It turns round in the air, in one go, as their sprites do. */
const turns = (at: number, from: string, to: string) => [t(`${from} translateY(0%)`, at), t(`${from} translateY(-7%)`, at + .05), t(`${to} translateY(-7%)`, at + .051), t(`${to} translateY(0%)`, at + .1)];
const MOVES: Record<string, [frames: Keyframe[], ms: number]> = {
  hardy: [[HOME, t("scale(1.07, .9)", .2), t("translateY(-6%) scale(1.02, 1.05)", .4), t("scale(1.08, .9)", .55), t("scale(1.03)", .7), HOME], 1100],
  lonely: [[HOME, ...turns(.1, "", "scaleX(-1)"), t("scaleX(-1)", .44), ...turns(.46, "scaleX(-1)", ""), t("scale(1)", .76), t("scale(1.03, .94)", .88), HOME], 2600],
  brave: [[HOME, t("translateY(1%) scale(1.1) rotate(-2deg)", .2), t("translateY(3%) scale(1.2) rotate(2deg)", .4), t("translateY(4%) scale(1.28)", .6), t("translateY(4%) scale(1.28)", .82), HOME], 1900],
  adamant: [[HOME, t("scale(1.1, .9)", .2), ...[1, -1, 1, -1].map((s, i) => t(`scale(1.1, .9) translateX(${s}%)`, .3 + i * .1)), t("scale(1.1, .9)", .8), HOME], 1500],
  naughty: [[HOME, t("translateX(-26%) scale(.94, .9)", .3), t("translateX(-26%) scale(.94, .9)", .5), t("translateX(-26%) translateY(-5%)", .58), t("translateX(-26%)", .66), t("translateX(-26%) translateY(-5%)", .74), t("translateX(-26%)", .8), HOME], 2200],
  bold: [[HOME, t("scale(1.16)", .35), t("scale(1.16) rotate(-2deg)", .5), t("scale(1.16) rotate(2deg)", .65), HOME], 1500],
  docile: [[HOME, t("rotate(-7deg) scale(1.02, .95)", .4), t("rotate(-7deg) scale(1.02, .95)", .6), HOME], 1100],
  relaxed: [[HOME, t("rotate(3deg) scale(1.03, .96)", .25), t("rotate(-3deg) scale(.99, 1.01)", .5), t("rotate(3deg) scale(1.03, .96)", .75), HOME], 3200],
  impish: [[HOME, t("translateY(6%) scale(.72, .66)", .3), t("translateY(6%) scale(.72, .66)", .5), t("translateY(-8%) scale(1.26)", .62), t("scale(1.2, 1.14)", .72), HOME], 1700],
  lax: [[HOME, t("scale(1.08, .84)", .4), t("scale(1.1, .82)", .75), HOME], 2800],
  timid: [[HOME, t("translate(26%, -5%) scale(.84)", .3), ...shakes(8, 1.4, "translate(26%, -5%) scale(.84)").map((k, i) => ({ ...k, offset: .36 + i * .055 })), t("translate(26%, -5%) scale(.84)", .82), HOME], 2200],
  hasty: [[HOME, t("translateX(-44%)", .14), t("translateX(-44%) scaleX(-1)", .16), t("translateX(42%) scaleX(-1)", .44), t("translateX(42%)", .46), t("translateX(-34%)", .7), t("translateX(-34%) scaleX(-1)", .72), t("scaleX(-1)", .94), t("scaleX(1)", .941), HOME], 1900],
  serious: [[HOME, t("rotate(-4deg) scale(1.01, .97)", .3), HOME], 900],
  jolly: [hops(4, 17), 1500],
  naive: [[HOME, t("rotate(-11deg)", .2), t("rotate(-11deg)", .42), t("rotate(9deg)", .58), t("rotate(9deg)", .8), HOME], 1900],
  modest: [[HOME, t("translateX(5%) rotate(-10deg) scale(.96, .92)", .4), t("translateX(5%) rotate(-10deg) scale(.96, .92)", .62), HOME], 1500],
  mild: [[HOME, t("rotate(4deg)", .25), t("rotate(-4deg)", .5), t("rotate(3deg)", .75), HOME], 2600],
  quiet: [[HOME, t("scale(.985, 1.02)", .5), HOME], 2800],
  bashful: [[HOME, ...turns(.1, "", "scaleX(-1)"), t("scaleX(-1) translateX(-10%) scale(.92)", .3), t("scaleX(-1) translateX(-10%) scale(.92) rotate(3deg)", .5), t("scaleX(-1) translateX(-10%) scale(.92)", .7), ...turns(.82, "scaleX(-1)", ""), HOME], 2200],
  rash: [[HOME, t("translateX(12%) scale(.97)", .14), t("translateX(-40%) scale(1.06)", .36), t("translateX(-46%) translateY(4%) rotate(-38deg) scale(1, .92)", .46), t("translateX(-46%) translateY(4%) rotate(-34deg) scale(1, .92)", .7), t("translateX(-40%)", .82), HOME], 2000],
  calm: [[HOME, t("scale(1.05, 1.06)", .4), t("scale(1.01, .97)", .8), HOME], 3200],
  gentle: [[HOME, t("translateY(3%) scale(1.13) rotate(-5deg)", .35), t("translateY(3%) scale(1.13) rotate(-3deg)", .55), t("translateY(3%) scale(1.13) rotate(-5deg)", .72), HOME], 2400],
  sassy: [[HOME, ...turns(.1, "", "scaleX(-1)"), t("scaleX(-1) rotate(6deg)", .28), t("scaleX(-1) rotate(6deg)", .74), ...turns(.84, "scaleX(-1)", ""), HOME], 2400],
  careful: [[HOME, t("translateX(-7%) rotate(-2deg)", .14), t("translateX(-7%)", .26), t("translateX(-14%) rotate(-2deg)", .4), t("translateX(-14%)", .52), t("translateX(-21%) rotate(-2deg)", .64), t("translateX(-21%)", .8), HOME], 2800],
  quirky: [[HOME, ...turns(.1, "", "scaleX(-1)"), ...turns(.28, "scaleX(-1)", ""), ...turns(.46, "", "scaleX(-1)"), ...turns(.64, "scaleX(-1)", ""), t("rotate(8deg)", .84), HOME], 1700],
  // What it can’t stand.
  yuck: [[HOME, t("translateX(5%) rotate(6deg) scale(.95)", .18), ...shakes(7, 3, "scale(.96)").map((k, i) => ({ ...k, offset: .26 + i * .09 })), HOME], 1100],
};
export const MANNERED = Object.keys(MOVES);
/** Each new one takes over from what it was doing. */
export async function behave(el: HTMLElement, how: string) {
  const move = MOVES[how];
  if (!move || calm()) return;
  el.style.transformOrigin = "50% 100%";
  for (const a of el.getAnimations()) a.cancel();
  await el.animate(move[0], { duration: move[1], easing: "ease-in-out" }).finished.catch(() => {});
}
/** The berry flies over from its button, and is gone in three bites. */
export async function chew(stage: HTMLElement, el: HTMLElement, berry: HTMLImageElement, bite: () => void) {
  if (calm()) return bite();
  const a = berry.getBoundingClientRect(), b = el.getBoundingClientRect(), box = stage.getBoundingClientRect(), img = berry.cloneNode() as HTMLImageElement;
  const size = box.height * .2, x = a.left + a.width / 2 - size / 2, y = a.top + a.height / 2 - size / 2, dx = b.left + b.width / 2 - size / 2 - x, dy = b.top + b.height * .52 - size / 2 - y;
  for (const going of el.getAnimations()) going.cancel();
  el.style.transformOrigin = "50% 100%";
  // Over the page, as it starts from outside the field.
  img.style.cssText = `position:absolute;z-index:30;left:${x + scrollX}px;top:${y + scrollY}px;width:${size}px;height:${size}px;object-fit:contain;pointer-events:none`;
  document.body.append(img);
  const at = `translate(${dx}px, ${dy}px)`;
  await img.animate([t(`scale(${a.width / size})`), t(`translate(${dx * .55}px, ${dy - box.height * .22}px) rotate(200deg) scale(1.1)`, .6), t(`${at} rotate(360deg)`)], { duration: 560, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
  for (const left of [.72, .42, 0]) {
    bite();
    el.animate([HOME, t("scale(1.05, .93)"), HOME], { duration: 230, easing: "ease-in-out" });
    void img.animate([t(`${at} scale(${left})`)], { duration: 120, fill: "forwards" });
    await wait(250);
  }
  img.remove();
}
