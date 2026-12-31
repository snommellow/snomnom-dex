// Who plays which scene, and when: for alive mode and the simulation. The scenes themselves are in acts.ts.
import { alone, goEat, kick, scene, squeezed, tag, wander } from "./acts";
import { composed } from "./critters";
import { abit, isLike, type Act, type Critter, type Script, type Thing, type World } from "./world";

export function director(w: World) {
  let acts: Act[] = [];
  function finish(act: Act) {
    acts = acts.filter((a) => a !== act);
    for (const c of act.cast) if (c.act === act) composed(c);
  }
  /** Whatever it was doing is over, for everybody in it. */
  const quit = (c: Critter) => { if (c.act) finish(c.act); };
  function begin(run: Script, ...cast: Critter[]) {
    cast.forEach(quit);
    const act: Act = { run, cast };
    cast.forEach((c) => { c.act = act; });
    acts.push(act);
    return act;
  }
  /** Nothing to do: a berry, the toy, somebody close by, or whatever it feels like. `starving` is nobody's nature. */
  function next(c: Critter, starving = false) {
    if (c.follows > 0) return begin(tag(w, c), c);
    const close = (t: Thing) => { const f = w.floors.find((x) => x.key === t.floor); return t.state === "rest" && f && Math.abs(f.y - c.y) < 420 && Math.abs(t.x - c.x) < 700; };
    const berry = w.things.find((t) => t.kind === "berry" && !t.bites && close(t)), toy = w.things.find((t) => t.kind === "toy" && close(t));
    if (berry && c.pokes >= 0 && Math.random() < (starving || abit(c, "hungry") ? 0.95 : isLike(c, "shy", "proud") ? 0.35 : 0.6)) return begin(goEat(w, c, berry), c);
    if (toy && Math.random() < (abit(c, "playful") ? 0.75 : abit(c, "naughty", "fierce") ? 0.35 : 0.1)) return begin(kick(w, c, toy), c);
    // Out of each other's way first.
    if (squeezed(w, c) && Math.random() < 0.7) { begin(wander(w, c), c).idle = true; return; }
    if (c.pokes >= 0 && Math.random() < 0.5) { const two = scene(w, c); if (two) return begin(two.run, ...two.cast); }
    begin(alone(w, c), c).idle = true;
  }
  return {
    begin, quit, next,
    step(dt: number) { for (const act of [...acts]) if (acts.includes(act) && act.run.next(dt).done) finish(act); },
  };
}
