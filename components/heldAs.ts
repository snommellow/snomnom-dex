/** How a card is held that is about to leave the hand: the lean of the pile it lies on, and where it was dragged to. `flat` is the same lean at rest, so that one can change into the other. */
export function heldAs(el: HTMLElement) {
  const pile = el.closest<HTMLElement>("[data-tilts]"), lean = pile?.firstElementChild, m = lean ? new DOMMatrix(getComputedStyle(lean).transform) : new DOMMatrix(), was = new DOMMatrix(getComputedStyle(el).transform);
  const list = [m.m11, m.m12, m.m13, m.m14, m.m21, m.m22, m.m23, m.m24, m.m31, m.m32, m.m33, m.m34, m.m41, m.m42, m.m43, m.m44];
  return { leaning: `perspective(1200px) matrix3d(${list.map((x) => x.toFixed(6)).join(",")})`, flat: "perspective(1200px) matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)", x: was.e, y: was.f, turn: (Math.atan2(was.b, was.a) * 180) / Math.PI };
}
