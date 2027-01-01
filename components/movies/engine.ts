// What every movie made out of a card's own picture has in common: one shot, no cuts, drawn with WebGL. All of it follows from the time alone, so any moment can be looked at by itself.
// Places are in dots of the card's scan. What happens in it is told by the card's own file beside this one (charizard.ts, magikarp.ts), and components/CardMovie.tsx plays it.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, p: number) => a + (b - a) * p, ease = (t: number, a: number, b: number) => { const p = clamp((t - a) / (b - a)); return p * p * (3 - 2 * p); };
/** Up to 1 and down again. */
export const bump = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Through all the points, softly, and without ever going past one. The first number of each is when. */
export function path(keys: number[][]): (t: number) => number[] {
  const n = keys[0].length - 1, slope = keys.map((k, i) => Array.from({ length: n }, (_, c) => { const a = keys[i - 1], b = keys[i + 1]; if (!a || !b) return 0; const l = (k[c + 1] - a[c + 1]) / (k[0] - a[0]), r = (b[c + 1] - k[c + 1]) / (b[0] - k[0]); return l * r <= 0 ? 0 : (2 * l * r) / (l + r); }));
  return (t) => {
    if (t <= keys[0][0]) return keys[0].slice(1);
    const last = keys.length - 1; if (t >= keys[last][0]) return keys[last].slice(1);
    const i = keys.findIndex((k) => k[0] > t) - 1, a = keys[i], b = keys[i + 1], h = b[0] - a[0], p = (t - a[0]) / h, p2 = p * p, p3 = p2 * p;
    return Array.from({ length: n }, (_, c) => (2 * p3 - 3 * p2 + 1) * a[c + 1] + (p3 - 2 * p2 + p) * h * slope[i][c] + (-2 * p3 + 3 * p2) * b[c + 1] + (p3 - p2) * h * slope[i + 1][c]);
  };
}

export type Shader = [vertex: string, fragment: string];
export interface Program { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }
type Values = Record<string, number | number[]>;
/** Where a card is on the screen, in px. */
export interface Place { x: number; y: number; w: number; h: number }
/** What a movie draws with. */
export interface Kit {
  gl: WebGL2RenderingContext; programs: Record<string, Program>;
  set: (it: Program, all: Values) => void;
  /** All over the screen, or over what its shader makes of that. */ quad: (it: Program, all: Values) => void;
  /** Whoever it is about: a net of points. */ net: (it: Program, all: Values) => void;
  /** So many squares, each of which knows its number. */ many: (it: Program, all: Values, n: number) => void;
  /** What flies about: collected, and then drawn at once. */
  clear: () => void; bit: (x: number, y: number, size: number, turn: number, r: number, g: number, b: number, a: number, kind: number, soft: number) => void; bits: (it: Program, more?: Record<string, number | number[]>) => void;
  /** Without what shakes it. */ shot: (t: number) => number[]; cam: number[]; res: number[];
}
export interface Sounds {
  wind: (at: number, long: number, how: { deep?: boolean; kind?: BiquadFilterType; tone: [number, number][]; loud: [number, number][]; q?: number; pan?: [number, number] }) => void;
  thud: (at: number, from: number, to: number, long: number, how: number) => void;
  /** A sound worked out dot by dot; `rate` is how many of them there are in a second. */ make: (at: number, dots: (rate: number) => Float32Array, how: number, pan?: number) => void;
  /** Somebody's own cry. */ say: (who: number, at: number, how: number, rate: number) => void;
}
export interface Movie {
  /** In seconds. */ end: number;
  card: { w: number; h: number };
  /** The picture on it. */ art: { x0: number; y0: number; x1: number; y1: number };
  /** Nothing over this is shown from close by: the name was there. */ top: number;
  /** The camera: when, what it looks at, and how much of the card is across the screen, which is `wide` times as wide as high. From the last of them on it goes back, in one go, until the card lies in its place. */ shots: (wide: number) => number[][];
  quake: (t: number) => number;
  /** The files, and which unit each goes to. */ files: Record<string, number>;
  /** Whose cries are in it. */ voices: number[];
  net: [number, number]; programs: Record<string, Shader>;
  paint: (k: Kit, t: number) => void;
  score: (s: Sounds) => void;
}
export const NOISE = `float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
uniform sampler2D N; float ns(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return textureLod(N,(i+q+.5)/256.,0.).r; }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.03+7.1)*.3+ns(p*4.1+3.7)*.2; }`;
/** One of many small ones: across the vertices of a square, turned, as large as it says. */
export const BIT = `#version 300 es
in vec2 a; in vec4 i0, i1; in vec2 i2; uniform vec2 res; uniform vec3 cam; out vec2 q, w; out vec4 c; out vec2 k;
void main(){ q=a; float r=i0.w; vec2 p=vec2(a.x*cos(r)-a.y*sin(r),a.x*sin(r)+a.y*cos(r))*i0.z+i0.xy; w=p; c=i1; k=i2; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`;

const MOST = 1200, SIZE = 10, NOISE_AT = 4, UNITS = "LMCHFOWB";
export interface Stage { canvas: HTMLCanvasElement; /** Puts it in there, over what is drawn already. */ into: (there: HTMLElement) => void; out: () => void; /** How much of it is seen. */ show: (on: number) => void; /** As large as the screen is now, from `from` on, and in the end to `home`. */ fit: (from: Place, home?: Place) => void; /** Since when it has been on its way back. */ away: () => number; /** Where the card is then. */ place: (t: number) => Place; /** Fewer dots, for a screen that is slow with them. */ slower: () => void; /** The card as it lies in the middle at the end. */ middle: () => Place; /** `at`: there it is, whatever the camera does. `veil`: how much of what is round the card. */ draw: (t: number, how: { at?: Place; veil: number }) => void; lost: () => boolean; done: () => void }
/** Everything it needs, on a canvas of its own. Nothing without WebGL. */
export function stage(movie: Movie, images: Record<string, HTMLImageElement>): Stage | undefined {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
  if (!gl) return;
  const program = ([v, f]: Shader): Program => {
    const p = gl.createProgram();
    for (const [kind, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(kind)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x) ?? "shader"); gl.attachShader(p, x); }
    ["a", "i0", "i1", "i2"].forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p);
    const at: Program["at"] = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i)!; at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  };
  const programs = Object.fromEntries(Object.entries(movie.programs).map(([k, s]) => [k, program(s)]));
  const buffer = (data: BufferSource | number, kind: number = gl.ARRAY_BUFFER, use: number = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); if (typeof data === "number") gl.bufferData(kind, data, use); else gl.bufferData(kind, data, use); return b; };
  const corners = () => { gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const square = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); corners();
  // From below upwards, so that what comes down is in front.
  const [NX, NY] = movie.net, net = gl.createVertexArray(); gl.bindVertexArray(net);
  { const v: number[] = [], n: number[] = []; for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) v.push(x / NX, y / NY); for (let y = NY - 1; y >= 0; y--) for (let x = 0; x < NX; x++) { const i = y * (NX + 1) + x; n.push(i, i + 1, i + NX + 1, i + 1, i + NX + 2, i + NX + 1); } buffer(new Float32Array(v)); corners(); buffer(new Uint16Array(n), gl.ELEMENT_ARRAY_BUFFER); }
  const list = new Float32Array(MOST * SIZE), many = gl.createVertexArray(); gl.bindVertexArray(many); gl.bindBuffer(gl.ARRAY_BUFFER, square); corners();
  const flying = buffer(list.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([at, n, from]) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 40, from); gl.vertexAttribDivisor(at, 1); });
  const texture = (unit: number, fill: () => void, smallest: number, wrap: number) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); fill(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smallest); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); };
  for (const [name, unit] of Object.entries(movie.files)) texture(unit, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[name]); gl.generateMipmap(gl.TEXTURE_2D); }, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
  texture(NOISE_AT, () => { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(65536).map(() => Math.random() * 256)); }, gl.LINEAR, gl.REPEAT);

  const { card, art, top } = movie;
  let count = 0, part = 1, W = 1, H = 1, veil = 1, shot = path([[0, 0, 0, 1], [1, 0, 0, 1]]);
  const middle = (): Place => { const h = H * (W < H ? .62 : .76), w = Math.min(h * card.w / card.h, W / 1.12), y = H * (W < H ? .47 : .465); return { x: W / 2, y, w, h: w * card.h / card.w }; };
  /** Where the camera is when the card is there. */
  const seen = ({ x, y, w }: Place) => { const dots = card.w / w; return [card.w / 2 - (x - W / 2) * dots, card.h / 2 - (y - H / 2) * dots, W * dots]; };
  /** The other way round: where the card is, when the camera is there. */
  const lies = ([x, y, w]: number[]): Place => { const k = W / w; return { x: W / 2 + (card.w / 2 - x) * k, y: H / 2 + (card.h / 2 - y) * k, w: card.w * k, h: card.h * k }; };
  let left = 0;
  const kit: Kit = {
    gl, programs, cam: [], res: [], shot: (t) => shot(t),
    set: ({ p, at }, all) => { gl.useProgram(p); for (const [k, v] of Object.entries<number | number[]>({ N: NOISE_AT, veil, ...all })) { const u = at[k]; if (!u) continue; if (typeof v !== "number") gl[v.length === 2 ? "uniform2fv" : v.length === 3 ? "uniform3fv" : "uniform4fv"](u, v); else if (k === "N" || UNITS.includes(k)) gl.uniform1i(u, v); else gl.uniform1f(u, v); } },
    quad: (it, all) => { gl.bindVertexArray(quad); kit.set(it, all); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
    net: (it, all) => { gl.bindVertexArray(net); kit.set(it, all); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0); },
    many: (it, all, n) => { gl.bindVertexArray(quad); kit.set(it, all); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); },
    clear: () => { count = 0; },
    bit: (...one) => { if (count < MOST && one[7] > .003 && one[2] > .05) list.set(one, count++ * SIZE); },
    bits: (it, more) => { if (!count) return; gl.bindVertexArray(many); gl.bindBuffer(gl.ARRAY_BUFFER, flying); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, count * SIZE); kit.set(it, { cam: kit.cam, res: kit.res, ...more }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); },
  };
  const size = () => { const by = Math.min(1.6, devicePixelRatio || 1) * part, w = Math.round(W * by), h = Math.round(H * by); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } };
  return {
    canvas, middle, into: (there) => { canvas.style.zIndex = "2"; there.append(canvas); }, out: () => canvas.remove(), show: (on) => { canvas.style.visibility = on ? "" : "hidden"; canvas.style.opacity = String(on); },
    away: () => left, place: (t) => lies(shot(t)),
    fit: (from, home = middle()) => {
      W = innerWidth; H = innerHeight; size();
      const wide = W / H, most = Math.min(art.x1 - art.x0 - 16, (art.y1 - top - 8) * wide), start = seen(from);
      // Never past the edge of the picture.
      const inside = ([t, x, y, w]: number[]) => { const v = Math.min(w, most), h = v / wide; return [t, clamp(x, art.x0 + 8 + v / 2, art.x1 - 8 - v / 2), clamp(y, top + h / 2, art.y1 - 8 - h / 2), v]; };
      const keys = movie.shots(wide).map(inside), last = keys[keys.length - 1], a = lies(last.slice(1)), way = path([[0, ...start], [.12, ...start], ...keys]);
      left = last[0];
      // It grows smaller at an even pace and straight toward one point: there is no place where it seems to stop and set out again.
      shot = (t) => { if (t <= left) return way(t); const p = clamp((t - left) / (movie.end - left)), w = a.w * (home.w / a.w) ** (p * p * p * (10 + p * (6 * p - 15))), f = Math.abs(home.w - a.w) < 1 ? p : (w - a.w) / (home.w - a.w); return seen({ x: mix(a.x, home.x, f), y: mix(a.y, home.y, f), w, h: mix(a.h, home.h, f) }); };
    },
    slower: () => { if (part > .6) { part *= .8; size(); } },
    draw: (t, how) => {
      t = clamp(t, 0, movie.end); veil = how.veil;
      const [x, y, w] = how.at ? seen(how.at) : shot(t), q = how.at ? 0 : movie.quake(t) * 5;
      kit.res = [canvas.width, canvas.height]; kit.cam = [x + q * (Math.sin(t * 71) + Math.sin(t * 43 + 1)) * .5, y + q * (Math.sin(t * 83 + 2) + Math.sin(t * 37)) * .5, w];
      movie.paint(kit, t);
    },
    lost: () => gl.isContextLost(),
    done: () => { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
