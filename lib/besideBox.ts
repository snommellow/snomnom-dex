// Where something small goes beside what it belongs to: under it or over it, wherever there is room, and never off the screen.
export interface Box { left: number; top: number; width: number; height: number }

export function besideBox(of: Box, size: { width: number; height: number }, screen: { width: number; height: number }, { over = false, middle = false, gap = 6, edge = 8 } = {}) {
  const above = of.top - gap - edge, below = screen.height - (of.top + of.height) - gap - edge;
  const up = over ? above >= size.height || above >= below : below < size.height && above > below;
  const room = Math.max(0, up ? above : below), height = Math.min(size.height, room);
  const left = middle ? of.left + of.width / 2 - size.width / 2 : of.left;
  return { up, room, left: Math.max(edge, Math.min(left, screen.width - size.width - edge)), top: up ? of.top - gap - height : of.top + of.height + gap };
}
