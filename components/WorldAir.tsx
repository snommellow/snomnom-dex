"use client";

import { useEffect, useRef } from "react";
import { pictureColors } from "@/lib/pictureColors";
import type { Shape } from "@/lib/typeWorlds";

// How a shape travels. `orbit` circles the book, passing behind it; `strike` flashes and is gone.
type Way = "rise" | "fall" | "blow" | "orbit" | "strike";
interface Look {
  way: Way;
  size: [number, number];
  // Outline in a box from -1 to 1, and lines drawn on it.
  body: string;
  lines?: string;
  // Tumbles like paper.
  flips?: boolean;
  spin?: number;
  sway?: number;
  open?: boolean;
  glow?: boolean;
}

const LOOK: Record<Shape, Look> = {
  flame:   { way: "rise", size: [9, 26], sway: 26, glow: true, body: "M.05-1C.15-.5.7-.25.62.35.56.8.3 1 0 1S-.6.78-.62.3C-.63-.05-.4-.2-.36-.5-.15-.4-.05-.2-.08 0 .1-.25.15-.6.05-1Z", lines: "M0 .8C-.25.6-.2.35 0 .15.2.35.25.6 0 .8Z" },
  bubble:  { way: "rise", size: [6, 24], sway: 22, open: true, body: "M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0Z", lines: "M-.66-.2A.7.7 0 0 1-.2-.66M.5.52A.72.72 0 0 1 .3.65" },
  leaf:    { way: "fall", size: [11, 24], flips: true, spin: 1, sway: 46, body: "M-1 .1C-.7-.55.1-.75 1-.2.55.6-.3.75-.85.3L-1.15.42Z", lines: "M-.95.2C-.4.1.2 0 .8-.17M-.35.09-.15-.3M.1.02.3-.33M-.2.07 0 .4M.25 0 .45.24" },
  bolt:    { way: "strike", size: [22, 60], glow: true, body: "M.2-1-.5.15-.06.15-.25 1 .52-.25.08-.25.42-1Z" },
  flake:   { way: "fall", size: [8, 20], spin: 0.6, sway: 24, open: true, body: "M0-1V1M-.87-.5.87.5M-.87.5.87-.5M-.22-.82 0-.58.22-.82M-.22.82 0 .58.22.82M-.82-.22-.5-.29-.6-.6M.82.22.5.29.6.6M-.82.22-.5.29-.6.6M.82-.22.5-.29.6-.6" },
  sparkle: { way: "strike", size: [8, 24], body: "M0-1C.1-.2.2-.1 1 0 .2.1.1.2 0 1-.1.2-.2.1-1 0-.2-.1-.1-.2 0-1Z" },
  impact:  { way: "strike", size: [16, 38], body: "M0-1 .22-.48.7-.75.55-.22 1 0 .55.24.7.75.2.5 0 1-.2.5-.72.72-.52.22-1 0-.55-.25-.7-.72-.2-.48Z", lines: "M0-.35.12-.12.35 0 .12.12 0 .35-.12.12-.35 0-.12-.12Z" },
  drop:    { way: "fall", size: [7, 18], body: "M0-1C.35-.45.65-.1.65.35A.65.65 0 0 1-.65.35C-.65-.1-.35-.45 0-1Z", lines: "M-.36.35A.36.36 0 0 0-.05.7" },
  rock:    { way: "blow", size: [5, 20], spin: 1.6, body: "M-.85-.2-.35-.85.4-.8.95-.15.7.6-.1.9-.8.5Z", lines: "M-.35-.85-.15-.15-.85-.2M-.15-.15.95-.15M-.15-.15-.1.9" },
  feather: { way: "fall", size: [20, 42], flips: true, spin: 0.7, sway: 70, body: "M-1.15.34-.8.2C-.55-.12-.2-.36.25-.44.62-.5.95-.42 1.1-.3 1-.12.8.02.55.1L.42.02.4.15.05.24-.05.14-.08.26C-.35.32-.6.32-.78.27L-1.12.42Z", lines: "M-.95.29C-.4.1.2-.15.95-.29" },
  ring:    { way: "orbit", size: [10, 34], open: true, body: "M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0ZM.5 0A.5.5 0 1 1-.5 0 .5.5 0 1 1 .5 0Z" },
  firefly: { way: "orbit", size: [3, 6], glow: true, body: "M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0Z" },
  wisp:    { way: "orbit", size: [18, 38], glow: true, body: "M-.1.95C-.65.95-.85.55-.72.15-.66-.05-.55-.15-.58-.42-.35-.32-.25-.2-.2-.08-.12-.4.1-.72.62-1 .45-.62.5-.4.62-.15.78.2.75.95-.1.95Z", lines: "M-.36.24-.12.36M.4.24.16.36M-.28.62C-.1.72.12.72.3.6" },
  scale:   { way: "orbit", size: [8, 20], flips: true, spin: 0.8, body: "M0-1C.5-.75.85-.45.8.05.7.55.35.85 0 1-.35.85-.7.55-.8.05-.85-.45-.5-.75 0-1Z", lines: "M0-.6V.65M-.45-.2C-.4.2-.25.45 0 .65.25.45.4.2.45-.2" },
  slash:   { way: "strike", size: [26, 66], body: "M-1 .55C-.4.2.4-.3 1-1 .65-.1 0 .5-1 .55Z", lines: "" },
  heart:   { way: "rise", size: [8, 20], sway: 26, body: "M0 .9C-1.5-.1-.95-1.05-.4-.85-.15-.75 0-.5 0-.4 0-.5.15-.75.4-.85.95-1.05 1.5-.1 0 .9Z", lines: "M-.62-.3A.3.3 0 0 1-.38-.56" },
  petal:   { way: "fall", size: [9, 20], flips: true, spin: 1.2, sway: 56, body: "M-.9.5C-1-.3-.3-.9.95-.75L.72-.45 1-.3C.75.6-.1 1-.9.5Z", lines: "M-.7.42C-.2.25.2 0 .5-.32" },
  note:    { way: "rise", size: [14, 28], sway: 34, body: "M-.35-1 .85-.75V.45A.36.29-15 1 1 .6.15V-.4L-.1-.55V.7A.36.29-15 1 1-.35.4Z" },
  paw:     { way: "rise", size: [10, 20], sway: 8, body: "M0-.05C.45-.05.75.45.7.7.6 1 .25.8 0 .8S-.6 1-.7.7C-.75.45-.45-.05 0-.05ZM-.55-.3A.2.27-20 1 1-.92-.17.2.27-20 1 1-.55-.3ZM.92-.17A.2.27 20 1 1 .55-.3.2.27 20 1 1 .92-.17ZM-.08-.65A.2.28 0 1 1-.48-.65.2.28 0 1 1-.08-.65ZM.48-.65A.2.28 0 1 1 .08-.65.2.28 0 1 1 .48-.65Z" },
  gear:    { way: "orbit", size: [11, 28], spin: 1.4, body: "M-.18-1H.18L.24-.72.5-.6.75-.78.98-.5.78-.26.84 0 .78.26.98.5.75.78.5.6.24.72.18 1H-.18L-.24.72-.5.6-.75.78-.98.5-.78.26-.84 0-.78-.26-.98-.5-.75-.78-.5-.6-.24-.72ZM.32 0A.32.32 0 1 0-.32 0 .32.32 0 1 0 .32 0Z" },
  coin:    { way: "fall", size: [9, 18], flips: true, body: "M.8 0A.8 1 0 1 1-.8 0 .8 1 0 1 1 .8 0Z", lines: "M.52 0A.52.7 0 1 1-.52 0 .52.7 0 1 1 .52 0ZM0-.35V.35" },
  bone:    { way: "fall", size: [13, 24], spin: 2.2, body: "M-.55-.2H.55C.5-.6 1-.65 1-.3 1-.15.9-.05.85 0 .9.05 1 .15 1 .3 1 .65.5.6.55.2H-.55C-.5.6-1 .65-1 .3-1 .15-.9.05-.85 0-.9-.05-1-.15-1-.3-1-.65-.5-.6-.55-.2Z" },
  moon:    { way: "orbit", size: [10, 24], body: "M.35-.95A1 1 0 1 0 .95.4 .85.85 0 0 1 .35-.95Z" },
  star:    { way: "orbit", size: [8, 20], spin: 0.8, body: "M0-1 .27-.36.96-.31.43.14.59.81 0 .45-.59.81-.43.14-.96-.31-.27-.36Z" },
  seed:    { way: "fall", size: [6, 13], spin: 1.6, sway: 14, body: "M0-1C.6-.5.75.2.5.65.3 1-.3 1-.5.65-.75.2-.6-.5 0-1Z", lines: "M-.05-.55C.15-.1.15.3 0 .7" },
  spore:   { way: "blow", size: [2, 6], sway: 40, glow: true, body: "M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0Z" },
  crystal: { way: "orbit", size: [10, 26], spin: 0.5, body: "M0-1 .55-.45.4.65 0 1-.4.65-.55-.45Z", lines: "M-.55-.45-.1-.25.55-.45M-.1-.25 0 1M-.1-.25 0-1" },
  apple:   { way: "fall", size: [10, 19], spin: 1.4, body: "M0-.45C.3-.7.95-.6.9.05.85.6.45 1 0 .85-.45 1-.85.6-.9.05-.95-.6-.3-.7 0-.45Z", lines: "M0-.45C0-.7.05-.85.2-1M-.6-.02A.32.32 0 0 1-.35-.3" },
  ball:    { way: "fall", size: [10, 20], spin: 3, body: "M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0Z", lines: "M0-.4.38-.12.23.32H-.23L-.38-.12ZM0-.4V-.98M.38-.12.93-.3M.23.32.58.8M-.23.32-.58.8M-.38-.12-.93-.3" },
  puff:    { way: "blow", size: [10, 30], sway: 20, body: "M-.6.5C-1.05.5-1.1-.1-.68-.15-.7-.65-.1-.8.1-.45.45-.75.9-.4.72 0 1.1.1 1 .5.65.5Z" },
};

const paths = new Map<string, Path2D>();
const path = (d: string) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };

export interface Bit { x: number; y: number; vx: number; vy: number; size: number; near: number; turn: number; spin: number; age: number; life: number; phase: number; color: string; shape: Shape; burst?: boolean; angle: number; reach: number }

export function drawBit(c: CanvasRenderingContext2D, b: Bit, alpha: number) {
  const look = LOOK[b.shape];
  c.save();
  c.translate(b.x, b.y);
  if (look.glow) {
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, b.size * 2.4);
    glow.addColorStop(0, b.color); glow.addColorStop(1, "transparent");
    c.globalAlpha = alpha * 0.32; c.fillStyle = glow;
    c.fillRect(-b.size * 2.4, -b.size * 2.4, b.size * 4.8, b.size * 4.8);
  }
  c.globalAlpha = alpha;
  c.rotate(b.turn);
  c.scale(b.size * (look.flips ? Math.cos(b.age * 2.1 + b.phase) || 0.01 : 1), b.size);
  c.lineCap = c.lineJoin = "round";
  if (look.open) {
    c.strokeStyle = b.color; c.lineWidth = 0.13;
    c.stroke(path(look.body));
  } else {
    c.fillStyle = b.color;
    c.fill(path(look.body), "evenodd");
  }
  if (look.lines) {
    c.strokeStyle = look.open ? "#fff" : "rgb(20 12 40 / .42)"; c.lineWidth = 0.12;
    c.stroke(path(look.lines));
  }
  c.restore();
}

interface Props {
  // What drifts, most of its own first.
  shapes: Shape[];
  // Until its picture is read.
  colors: string[];
  picture: string | null;
  // Quick Pokémon stir the air up more, and tall ones throw larger things about.
  speed?: number;
  height?: number;
  // Turning to another page sends a gust the same way.
  page: number;
  // A new number throws a handful from `at`.
  burst: number;
  at: () => { x: number; y: number };
}

export default function WorldAir({ shapes, colors, picture, speed = 70, height = 1, page, burst, at }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bits = useRef<Bit[]>([]);
  const paint = useRef(colors);
  const wind = useRef(0);
  const shock = useRef<{ x: number; y: number; age: number } | null>(null);
  const key = shapes.join();
  const pace = Math.min(1.7, Math.max(0.6, 0.45 + speed / 125));
  const scale = Math.min(1.4, Math.max(0.8, 1 + Math.log10(Math.max(0.1, height)) * 0.32));

  useEffect(() => {
    let gone = false;
    if (picture) pictureColors(picture).then((found) => {
      if (gone || !found.length) return;
      paint.current = found;
      for (const b of bits.current) b.color = found[Math.floor(Math.random() * found.length)];
    });
    return () => { gone = true; };
  }, [picture]);

  useEffect(() => {
    const canvas = ref.current, c = canvas?.getContext("2d");
    if (!canvas || !c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = key.split(",") as Shape[];
    let frame = 0, last = 0, w = 0, h = 0;
    const hand = { x: -999, y: -999, vx: 0, vy: 0 };
    const pick = <T,>(from: T[]) => from[Math.floor(Math.random() * from.length)];
    const measure = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (first: boolean): Bit => {
      const shape = pick(list), { way, size, spin = 0 } = LOOK[shape];
      // A few pass close by, large and quick; most stay far off.
      const near = Math.random() ** 2.4;
      const b: Bit = {
        x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, near, size: (size[0] + near * (size[1] - size[0])) * scale,
        turn: ["fall", "orbit", "blow"].includes(way) && spin ? Math.random() * 7 : (Math.random() - 0.5) * 0.6, spin: spin * (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random()),
        age: 0, life: way === "strike" ? 0.5 + Math.random() * 0.9 : 14 + Math.random() * 10, phase: Math.random() * 7, color: pick(paint.current), shape,
        angle: Math.random() * 7, reach: 0.82 + Math.random() * 0.55,
      };
      if (first) b.age = Math.random() * b.life * 0.6;
      else if (way === "rise") b.y = h + 40;
      else if (way === "fall") b.y = -40;
      else if (way === "blow") b.x = -50;
      // Flashes keep to the sides, where the book doesn't hide them, and wait their turn.
      if (way === "strike") { b.x = Math.random() < 0.5 ? Math.random() * w * 0.2 : w - Math.random() * w * 0.2; b.age = -Math.random() * 4 / pace; }
      return b;
    };
    measure();
    bits.current = Array.from({ length: Math.round(Math.min(64, 16 + w / 30)) }, () => spawn(true));

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0), t = now / 1000;
      last = now;
      c.clearRect(0, 0, w, h);
      wind.current *= 1 - 1.5 * dt;
      // The breeze comes and goes on its own.
      const breeze = (18 + 26 * Math.max(0, Math.sin(t * 0.5) * Math.sin(t * 0.17 + 1))) * pace + wind.current;
      const wave = shock.current;
      if (wave && (wave.age += dt) > 0.7) shock.current = null;
      const front = wave ? wave.age * 1500 : 0;
      bits.current = bits.current.flatMap((b) => {
        b.age += dt;
        if (b.age < 0) return [b];
        const { way, sway = 0 } = LOOK[b.shape], go = pace * (0.6 + b.near * 1.1);
        if (b.age > b.life || (!b.burst && (b.y < -70 || b.y > h + 70 || b.x > w + 90 || b.x < -90) && way !== "orbit")) return b.burst ? [] : [spawn(false)];
        let tx = 0, ty = 0;
        if (b.burst) ty = way === "rise" ? -60 : 260;
        else if (way === "orbit") {
          b.angle += dt * go * 0.3;
          tx = (w / 2 + Math.cos(b.angle) * w * 0.5 * b.reach - b.x) * 1.6 + wind.current;
          ty = (h / 2 + Math.sin(b.angle) * h * 0.46 * b.reach + Math.sin(t * 1.3 + b.phase) * 18 - b.y) * 1.6;
        } else if (way !== "strike") {
          tx = (way === "blow" ? 90 * go : 0) + breeze * (0.4 + b.near) + sway * Math.cos(b.age * 1.5 + b.phase);
          ty = way === "rise" ? -58 * go : way === "fall" ? 44 * go : 14 * Math.sin(b.age + b.phase);
        }
        // Everything eases back to its own way after being pushed.
        const ease = Math.min(1, (b.burst ? 1.8 : 2.2) * dt);
        b.vx += (tx - b.vx) * ease; b.vy += (ty - b.vy) * ease;
        const dx = b.x - hand.x, dy = b.y - hand.y, far = Math.hypot(dx, dy) || 1;
        if (far < 130 && way !== "strike") {
          const push = (1 - far / 130) * dt;
          b.vx += (dx / far * 900 + hand.vx * 5) * push; b.vy += (dy / far * 900 + hand.vy * 5) * push;
          b.spin += (dx > 0 ? 4 : -4) * push;
        }
        if (wave && !b.burst) {
          const wx = b.x - wave.x, wy = b.y - wave.y, d = Math.hypot(wx, wy) || 1;
          if (Math.abs(d - front) < 70) { b.vx += wx / d * 1900 * dt; b.vy += wy / d * 1900 * dt; }
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
        const done = b.age / b.life;
        const alpha = way === "strike" && !b.burst ? Math.min(1, done * 9) * (1 - done) ** 0.7 : Math.min(1, b.age * 2.5, (1 - done) * 4);
        const twinkle = b.shape === "firefly" || b.shape === "spore" ? 0.55 + 0.45 * Math.sin(b.age * 4 + b.phase) : 1;
        drawBit(c, b, Math.max(0, alpha) * twinkle * (0.55 + 0.4 * Math.min(1, b.near * 1.6)));
        return [b];
      });
      hand.vx *= 1 - 6 * dt; hand.vy *= 1 - 6 * dt;
      frame = requestAnimationFrame(tick);
    };
    const feel = (e: PointerEvent) => {
      hand.vx = Math.max(-60, Math.min(60, e.clientX - hand.x)); hand.vy = Math.max(-60, Math.min(60, e.clientY - hand.y));
      hand.x = e.clientX; hand.y = e.clientY;
    };
    frame = requestAnimationFrame(tick);
    addEventListener("resize", measure);
    addEventListener("pointermove", feel);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", measure); removeEventListener("pointermove", feel); };
  }, [key, pace, scale]);

  const before = useRef(page);
  useEffect(() => {
    if (page !== before.current) wind.current = page > before.current ? -620 : 620;
    before.current = page;
  }, [page]);

  useEffect(() => {
    if (!burst || !bits.current.length) return;
    const from = at();
    shock.current = { ...from, age: 0 };
    for (let i = 0; i < 40; i++) {
      const shape = shapes[i % shapes.length], { size, spin = 1 } = LOOK[shape];
      const angle = Math.random() * 7, force = 260 + Math.random() * 760, near = Math.random();
      bits.current.push({
        ...from, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 160, near, size: (size[0] + near * (size[1] - size[0])) * scale * 0.9,
        turn: shape === "bolt" || shape === "slash" ? angle + 1.57 : Math.random() * 7, spin: (Math.random() - 0.5) * 6 * (spin || 1), age: 0.1, life: 1.2 + Math.random() * 1.2,
        phase: Math.random() * 7, color: paint.current[i % paint.current.length], shape, burst: true, angle, reach: 1,
      });
    }
    // Only a new burst throws again; the rest is read as it is at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burst]);

  return <canvas ref={ref} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
