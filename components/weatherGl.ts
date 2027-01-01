import { shaders } from "./weatherShaders";
import type { Sky } from "@/lib/weather";

type Rgb = [number, number, number];
/** What flies about: which kind (see weatherShaders), how many, and its two colours. */
interface Bits { p: number; many: number; form?: number; a: Rgb; b: Rgb; amount?: number }
interface Look { air: number; a: Rgb; b: Rgb; /** What a card of it throws into the air. */ glow: Rgb; wind: number; gust: number; bits: Bits[] }
const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as Rgb;
const WET = { p: 7, many: 220, a: hex("#dfeaf6"), b: hex("#b4c6da"), amount: .8 };
const LOOKS: Record<Sky, Look> = {
  rain: { air: 0, a: hex("#d4e2f0"), b: hex("#7f93ab"), glow: hex("#6fb4ff"), wind: -.1, gust: .08, bits: [{ p: 0, many: 3400, a: hex("#d4e2f0"), b: hex("#7f93ab") }, WET] },
  storm: { air: 1, a: hex("#cfdcf2"), b: hex("#6d7fa3"), glow: hex("#ffe27a"), wind: -.3, gust: .2, bits: [{ p: 0, many: 4200, a: hex("#cfdcf2"), b: hex("#6d7fa3") }, WET] },
  snow: { air: 2, a: hex("#ffffff"), b: hex("#b9cbe6"), glow: hex("#bfe6ff"), wind: -.12, gust: .22, bits: [{ p: 1, many: 2800, a: hex("#ffffff"), b: hex("#b9cbe6") }] },
  leaves: { air: 3, a: hex("#f4e9a6"), b: hex("#1d3a1c"), glow: hex("#a6e85c"), wind: .22, gust: .3, bits: [{ p: 5, many: 70, a: hex("#fff3b8"), b: hex("#fff3b8"), amount: .55 }, { p: 2, many: 130, form: 0, a: hex("#4f9a32"), b: hex("#c2cf3c") }] },
  petals: { air: 3, a: hex("#ffe2dd"), b: hex("#40263a"), glow: hex("#ffa8d0"), wind: .2, gust: .28, bits: [{ p: 5, many: 60, a: hex("#ffe9ee"), b: hex("#ffe9ee"), amount: .5 }, { p: 2, many: 300, form: 1, a: hex("#ffd9e6"), b: hex("#f293b8") }] },
  sun: { air: 3, a: hex("#ffe6a8"), b: hex("#3a2c14"), glow: hex("#ffe9a0"), wind: .08, gust: .08, bits: [{ p: 5, many: 190, a: hex("#fff0c2"), b: hex("#fff0c2"), amount: .8 }] },
  sand: { air: 4, a: hex("#e9c88e"), b: hex("#8a6236"), glow: hex("#ffc56a"), wind: .5, gust: .3, bits: [{ p: 4, many: 3000, a: hex("#ffe4b0"), b: hex("#c9975a") }] },
  embers: { air: 5, a: hex("#ff8a2a"), b: hex("#b31c06"), glow: hex("#ff7a2a"), wind: .1, gust: .16, bits: [{ p: 3, many: 620, a: hex("#ff9a30"), b: hex("#d42a08") }] },
  mist: { air: 6, a: hex("#b48cff"), b: hex("#6a5a92"), glow: hex("#a56bff"), wind: .08, gust: .1, bits: [{ p: 5, many: 46, form: 1, a: hex("#f0e2ff"), b: hex("#8a4dff") }] },
  aurora: { air: 7, a: hex("#3df0b0"), b: hex("#9a5cff"), glow: hex("#b58cff"), wind: 0, gust: .03, bits: [{ p: 5, many: 420, form: 2, a: hex("#eaf2ff"), b: hex("#ffd9f6") }] },
  bubbles: { air: 8, a: hex("#c8f2ff"), b: hex("#4aa8d8"), glow: hex("#6fd8ff"), wind: 0, gust: .03, bits: [{ p: 5, many: 60, a: hex("#bff4ff"), b: hex("#bff4ff"), amount: .4 }, { p: 6, many: 190, a: hex("#d8f6ff"), b: hex("#7fd0ee") }] },
};
/** On a board that stands in it drops burst, and snow stays. In the page it is an element with data-ledge: so many pixels above its edge. */
const LEDGES = "[data-ledge]";
const TAU = { rate: .16, amount: .75 };

export interface Weather { show(sky: Sky): void; /** Time nearly stands still. */ hush(on: boolean): void; /** A card was turned over: a wave goes out from there. */ burst(power: number, at?: { x: number; y: number }): void; /** To be ready when they are wanted. */ warm(skies: Sky[]): void; stop(): void }

/** Draws the weather into `host`. `dots` is how large a dot of an old game is, and `mono` its four greens. */
export function startWeather(host: HTMLElement, { dots = 0, mono = false }: { dots?: number; mono?: boolean } = {}): Weather | undefined {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return;
  host.append(canvas);
  type Made = { it: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
  const made = new Map<string, Made | null>();
  const build = (key: string, [vs, fs]: [string, string]): Made | null => {
    const had = made.get(key);
    if (had !== undefined) return had;
    const it = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("weather", key, gl.getShaderInfoLog(s)); gl.attachShader(it, s); gl.deleteShader(s); }
    gl.linkProgram(it);
    const places = new Map<string, WebGLUniformLocation | null>(), out = gl.getProgramParameter(it, gl.LINK_STATUS) || void (gl.isContextLost() || console.warn("weather", key, gl.getProgramInfoLog(it))) ? { it, at: (n: string) => { if (!places.has(n)) places.set(n, gl.getUniformLocation(it, n)); return places.get(n)!; } } : null;
    made.set(key, out);
    return out;
  };
  const airOf = (n: number) => build(`air${n}`, shaders.air(n)), bitsOf = (p: number) => build(`bits${p}`, shaders.bits(p));
  const small = gl.createTexture(), frame = gl.createFramebuffer();
  gl.bindVertexArray(gl.createVertexArray());
  let W = 0, H = 0, aw = 0, ah = 0, scale = dots ? 1 / dots : Math.min(devicePixelRatio || 1, 1.5);
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight, most = dots ? 1 : Math.min(1, Math.sqrt(2.6e6 / Math.max(1, w * h * scale * scale)));
    W = Math.max(1, Math.round(w * scale * most)); H = Math.max(1, Math.round(h * scale * most));
    canvas.width = W; canvas.height = H;
    aw = dots ? W : Math.max(1, Math.ceil(W / 2)); ah = dots ? H : Math.max(1, Math.ceil(H / 2));
    gl.bindTexture(gl.TEXTURE_2D, small);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, aw, ah, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const size = new ResizeObserver(fit);
  size.observe(host);

  const on = new Map<Sky, { amount: number; goal: number; grow: number }>();
  let now = performance.now(), T = 40 + Math.random() * 400, rate = 1, goal = 1, kick = 0, blown = 0, glow = 0, wave = 9, power = 0, center = [0, 0], glowOf: Rgb = [1, 1, 1], gone = false, ask = 0;
  let strike = 0, next = 2.4, boltX = 0, boltK = 1, ledges = new Float32Array(9), many = 0, looked = 0, slow = 0, counted = 0;
  const lightning = (x?: number) => { strike = 1e-4; boltK = Math.random() * 90 + 1; const asp = W / H, side = Math.random() < .5 ? -1 : 1; boltX = x ?? side * asp * (.35 + Math.random() * .5); next = 7 + Math.random() * 9; };
  const seek = () => {
    const box = host.getBoundingClientRect(), y1 = 2 / Math.max(1, box.height); many = 0; ledges = new Float32Array(9);
    for (const el of host.closest("dialog")?.querySelectorAll<HTMLElement>(LEDGES) ?? []) {
      const b = el.getBoundingClientRect();
      if (many > 2 || !b.width || b.top > box.bottom) continue;
      ledges.set([(b.left - box.left - box.width / 2) * y1, (b.right - box.left - box.width / 2) * y1, 1 - (b.top - box.top - Number(el.dataset.ledge)) * y1], many++ * 3);
    }
  };
  const draw = (time: number) => {
    ask = requestAnimationFrame(draw);
    // A book that comes out of the bag has the computer to itself; nobody sees the weather behind it.
    if (document.querySelector("dialog[data-inside][open]")) { now = time; return; }
    const real = (time - now) / 1000;
    // The old games moved twenty times a second.
    if (dots && real < .046) return;
    now = time;
    const dt = Math.min(.05, Math.max(0, real));
    // Too slow for this computer: fewer dots, drawn a little softer.
    if (!dots && ++counted > 30) { slow += (real - slow) * .05; if (slow > .027 && scale > .6 && real < .2) { scale *= .8; counted = 0; slow = 0; fit(); } }
    if (time - looked > 400) { looked = time; seek(); }
    rate += (goal + kick * 1.9 - rate) * (1 - Math.exp(-dt / TAU.rate)); kick *= Math.exp(-dt / .7);
    const step = dt * rate; T += step; wave += dt * (2.5 - Math.min(1.6, wave * .55)); glow *= Math.exp(-dt / 1.5); power *= Math.exp(-dt / .55);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const gusty = .55 * Math.sin(T * .37) + .3 * Math.sin(T * .83 + 1.7) + .15 * Math.sin(T * 1.9 + .4);
    for (const [sky, s] of on) {
      const look = LOOKS[sky], wind = look.wind + look.gust * gusty;
      s.amount += Math.sign(s.goal - s.amount) * Math.min(Math.abs(s.goal - s.amount), dt / TAU.amount);
      if (s.goal) { blown += wind * step; s.grow = Math.min(1, s.grow + step / 45); }
      if (!s.amount && !s.goal) { on.delete(sky); continue; }
      const amount = s.amount * s.amount * (3 - 2 * s.amount);
      if (sky === "storm" && s.goal) { if (strike) strike += dt; if (strike > 1.1) strike = 0; if (goal === 1 && !strike && (next -= dt) < 0) lightning(); }
      // Two strokes and then dark again: never a flicker.
      const flash = strike ? Math.exp(-strike * 9) * .8 + (strike > .17 ? Math.exp(-(strike - .17) * 5) * .6 : 0) : 0;
      const all = (m: Made, w: number, h: number, a: Rgb, b: Rgb, much: number) => {
        gl.useProgram(m.it);
        gl.uniform2f(m.at("uRes"), w, h); gl.uniform1f(m.at("uT"), T); gl.uniform1f(m.at("uRate"), rate); gl.uniform1f(m.at("uAmt"), much); gl.uniform1f(m.at("uDots"), dots ? 1 : 0); gl.uniform1f(m.at("uMono"), mono ? 1 : 0); gl.uniform1f(m.at("uGrow"), Math.sqrt(s.grow));
        gl.uniform2f(m.at("uWind"), wind, blown); gl.uniform4f(m.at("uPush"), center[0], center[1], wave, power); gl.uniform3fv(m.at("uA"), a); gl.uniform3fv(m.at("uB"), b); gl.uniform1i(m.at("uEdges"), many); gl.uniform3fv(m.at("uEdge[0]"), ledges);
      };
      const air = airOf(look.air), copy = dots ? null : build("copy", shaders.copy);
      if (air && (dots || copy)) {
        if (!dots) { gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, aw, ah); gl.disable(gl.BLEND); }
        all(air, aw, ah, look.a, look.b, amount);
        gl.uniform4f(air.at("uBolt"), boltX, boltK, Math.min(1, strike / .07), flash); gl.uniform2f(air.at("uFlash"), flash, 0); gl.uniform4f(air.at("uGlow"), ...glowOf, s.goal ? glow : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (copy) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.useProgram(copy.it); gl.bindTexture(gl.TEXTURE_2D, small); gl.uniform1i(copy.at("uAir"), 0); gl.uniform2f(copy.at("uRes"), W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      }
      // A narrow window needs fewer of them.
      const room = Math.min(1.25, Math.max(.45, W / H / 1.6)) * (dots ? .45 : 1);
      for (const b of look.bits) {
        const m = bitsOf(b.p);
        if (!m || (b.p === 7 && !many)) continue;
        all(m, W, H, b.a, b.b, amount * (b.amount ?? 1)); gl.uniform1i(m.at("uForm"), b.form ?? 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(b.many * room * (.4 + .6 * amount)));
      }
    }
  };
  const look = () => { cancelAnimationFrame(ask); if (!document.hidden && !gone) { now = performance.now(); ask = requestAnimationFrame(draw); } };
  document.addEventListener("visibilitychange", look);
  canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(ask); canvas.remove(); });
  fit(); look();
  let idle: ReturnType<typeof setTimeout>;
  return {
    show(sky) { for (const [k, s] of on) if (k !== sky) s.goal = 0; const had = on.get(sky); if (had) had.goal = 1; else on.set(sky, { amount: 0, goal: 1, grow: 0 }); glowOf = LOOKS[sky].glow; if (sky !== "storm") strike = 0; },
    hush(still) { goal = still ? .035 : 1; if (still) { strike = 0; next = Math.max(next, 2.5); } },
    burst(much, at) {
      const box = host.getBoundingClientRect(), y1 = 2 / Math.max(1, box.height);
      center = at ? [(at.x - box.left - box.width / 2) * y1, 1 - (at.y - box.top) * y1] : [0, 0];
      goal = 1; kick = much; glow = much; power = much; wave = 0;
      if (on.get("storm")?.goal) lightning((Math.random() < .5 ? -1 : 1) * Math.min(W / H * .7, .75));
    },
    // One after the other, when there is nothing else to do: making one takes a moment.
    warm(skies) {
      const jobs = [...new Set(skies)].flatMap((s) => [() => airOf(LOOKS[s].air), ...LOOKS[s].bits.map((b) => () => bitsOf(b.p))]);
      clearTimeout(idle);
      const one = () => { if (gone) return; jobs.shift()?.(); if (jobs.length) idle = setTimeout(one, 90); };
      idle = setTimeout(one, 300);
    },
    stop() { gone = true; clearTimeout(idle); cancelAnimationFrame(ask); size.disconnect(); document.removeEventListener("visibilitychange", look); canvas.remove(); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
