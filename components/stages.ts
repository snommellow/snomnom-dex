// A few canvases that are used in turn: a browser only has so many of them. Whoever comes when all are taken gets the one that was taken first.
export interface Desk<S> { take: (who: object, make: () => S | null) => S | undefined; has: (who: object) => boolean; /** Tells whether it still was theirs. */ leave: (who: object) => boolean }
export function deskOf<S extends { gl: { isContextLost: () => boolean }; canvas: { remove: () => void } }>(most: number): Desk<S> {
  const all: { stage: S; who?: object; since: number }[] = [];
  let n = 0;
  return {
    take(who, make) {
      for (let i = all.length - 1; i >= 0; i--) if (all[i].stage.gl.isContextLost()) all.splice(i, 1);
      let it = all.find((x) => !x.who);
      if (!it && all.length < most) { const stage = make(); if (stage) all.push(it = { stage, since: 0 }); }
      it ??= all.toSorted((a, b) => a.since - b.since)[0];
      if (!it) return undefined;
      if (it.who) it.stage.canvas.remove();
      it.who = who; it.since = ++n;
      return it.stage;
    },
    has: (who) => all.some((x) => x.who === who),
    leave(who) { const it = all.find((x) => x.who === who); if (it) it.who = undefined; return !!it; },
  };
}
