// The weather behind the shop and the packs, as light falls through it: every drop, flake and leaf is a thing of its own at its own depth, sharp where
// the eye rests and soft before and behind that. Heights go from -1 to 1, and nothing here knows of a picture or of a card.

const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform float uT, uRate, uAmt, uDots, uGrow; uniform vec2 uWind; uniform vec4 uPush; uniform vec3 uA, uB; uniform int uForm, uEdges; uniform vec3 uEdge[3];
`;
/** What every picture goes through at the end: in the old games whole dots, and on the first of them four greens. */
const END = `
out vec4 o;
uniform float uMono;
float bayer(vec2 f) { ivec2 i = ivec2(f) & 3; int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[i.y * 4 + i.x]) + .5) / 16.; }
/** add: 1 is pure light, 0 is something that stands before what is behind. */
void show(vec3 c, float a, float add) {
  a = clamp(a, 0., 1.);
  if (uDots > .5) { a = floor(a * 3. + bayer(gl_FragCoord.xy)) / 3.; c = floor(c * 7. + .5) / 7.; add = 0.; }
  if (uMono > .5) { float l = dot(c, vec3(.3, .59, .11)); c = l > .72 ? vec3(.88, .97, .82) : l > .42 ? vec3(.53, .75, .44) : l > .2 ? vec3(.2, .41, .34) : vec3(.03, .09, .13); }
  o = vec4(c * a, a * (1. - add));
}
`;

const DUST = `
uvec4 pcg(uvec4 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z; v ^= v >> 16u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z; return v; }
vec4 rnd(int i, int k) { return vec4(pcg(uvec4(uint(i), uint(k), 7u, 19u)) >> 8u) / 16777216.; }
`;
/** Where a small thing is, and how large, and which way it goes. */
const PLACE = `${HEAD}${DUST}
out vec2 q; flat out vec4 v; flat out vec4 w; flat out vec3 n;
void put(vec2 p, vec2 c, vec2 along, float len, float wide) {
  float asp = uRes.x / uRes.y;
  // The wave that goes out from a card takes it along.
  vec2 d = p - uPush.xy; float far = length(d) + 1e-4, hit = exp(-pow((far - uPush.z) / .22, 2.)) * uPush.w;
  p += d / far * hit * .2;
  vec2 side = vec2(along.y, -along.x);
  p += along * c.y * len + side * c.x * wide;
  gl_Position = vec4(p.x / asp, p.y, 0., 1.);
}
float loop(float x, float size) { return mod(x, size) - size * .5; }
void main() {
  int i = gl_InstanceID; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = c;
  vec4 r = rnd(i, 1), s = rnd(i, 2); float asp = uRes.x / uRes.y, px = 2. / uRes.y, wide = asp * 2. + 1.2; n = vec3(0., 0., 1.); w = s;
#if P == 0
  // Rain. The faster it goes, the longer the line it leaves; when time nearly stands still they are drops.
  float z = mix(1., 9., pow(r.x, .62)), sp = 5.6 / (.55 + .45 * z) * (.88 + .24 * r.y);
  vec2 dir = normalize(vec2(uWind.x, -1.));
  vec2 p = vec2(loop(r.w * wide + uWind.y * sp, wide), -loop(r.z * 2.8 + uT * sp, 2.8));
  float slow = 1. - smoothstep(.05, .5, uRate), near = smoothstep(2.1, 1., z), rad = .0042 / z * (.7 + .6 * s.x), th = max(rad * (1. + near * 2.4) * (1. + slow * 1.9), px * .62);
  float len = max(sp * uRate * .0135, th * (1. + slow * .25));
  v = vec4(len / th, min(1., rad / (px * .62)) * mix(1., .34, near) * mix(.5, 1., smoothstep(9., 2.5, z)), slow, near);
  put(p, c, dir, len + th, th);
#elif P == 1
  // Snow: it sways, and the closest are large and out of focus.
  float z = mix(1., 7., sqrt(r.x)), sp = .62 / pow(z, .72) * (.75 + .5 * r.y), t = uT;
  float x = loop(r.w * wide + uWind.y * sp * 1.5, wide), y = -loop(r.z * 2.6 + t * sp, 2.6);
  vec2 p = vec2(x + (sin(t * (.5 + r.y) + s.x * 40.) * .05 + sin(t * (1.3 + s.y) + y * 5.) * .022) / sqrt(z), y + sin(t * .9 + s.z * 30.) * .012);
  float rad = .0165 / pow(z, .9) * (.5 + .8 * s.w), coc = abs(1. / z - .3) * .021, big = max(rad + coc, px * .8);
  v = vec4(coc / big, min(1., pow((rad + px * .25) / big, 1.25) * 1.15) * min(1., rad / px * 1.3 + .25), s.x * 6.28 + t * (s.y - .5), 0.);
  put(p, c, vec2(0., 1.), big, big);
#elif P == 2
  // Leaves and petals: they turn in the air, and it shows.
  float z = mix(1., 5., sqrt(r.x)), sp = .36 / sqrt(z) * (.7 + .6 * r.y), t = uT, sway = t * (.8 + .5 * s.x) + s.y * 40.;
  vec2 p = vec2(loop(r.w * wide + uWind.y * sp * 2.2, wide) + sin(sway) * .11 / sqrt(z), -loop(r.z * 2.6 + t * sp, 2.6) + cos(sway * 2.) * .022);
  vec3 a = vec3(sin(sway) * .95 + s.z * 6.28, t * (.7 + s.w) + s.x * 6.28, cos(sway) * .8 + s.w * 6.28);
  vec3 si = sin(a), co = cos(a);
  mat3 m = mat3(co.z, si.z, 0., -si.z, co.z, 0., 0., 0., 1.) * mat3(co.y, 0., -si.y, 0., 1., 0., si.y, 0., co.y) * mat3(1., 0., 0., 0., co.x, si.x, 0., -si.x, co.x);
  float size = (uForm == 1 ? .046 : .074) / pow(z, .7) * (.7 + .6 * s.z), coc = abs(1. / z - .45) * .03;
  vec3 e = m * vec3(c.x * .78, c.y, (c.x * c.x) * .3); n = m * vec3(0., 0., 1.);
  v = vec4(clamp(coc / size, .03, .8), mix(.5, .96, smoothstep(5., 2., z)) * smoothstep(.9, 1.5, z + .35), s.x, s.y);
  put(p + e.xy * size * (1. + e.z * .2) * 1.12, vec2(0.), vec2(0., 1.), 0., 0.);
#elif P == 3
  // Embers go up with the heat, turn in it, and cool.
  float life = 3.2 + 4. * r.y, at = uT / life + r.x; int turn = int(floor(at)); float ph = fract(at); vec4 k = rnd(i, turn + 3);
  float z = mix(1., 4.5, sqrt(s.x)); vec2 e[2];
  for (int j = 0; j < 2; j++) { float h = ph - float(j) * .012 * max(uRate, .15), y = -1.12 + h * (1.1 + 1.7 * k.y) / pow(z, .25), u = y * 2.6 + k.z * 30.;
    e[j] = vec2((k.x - .5) * wide + uWind.x * h * .8 + sin(u + uT * .6) * .09 + sin(u * 2.7 - uT * 1.1) * .035 * h * 2., y + sin(u * 1.9) * .03); }
  vec2 way = e[0] - e[1]; float far = length(way) + 1e-5, rad = (.0021 + .004 * k.w * k.w) / pow(z, .6), coc = abs(1. / z - .5) * .012, core = max(rad + coc, px * .8);
  v = vec4((far * .5 + core) / core, (1. - ph) * smoothstep(0., .07, ph) * (.62 + .38 * sin(uT * (9. + 14. * s.y) + s.z * 40.)) * min(1., rad / core + .12), 1. - ph, core);
  put(e[0] - way * .5, c, way / far, far * .5 + core * 7., core * 7.); w = vec4(far * .5 + core * 7., core * 7., far * .5, core);
#elif P == 4
  // Sand flies by low and fast.
  float z = mix(1., 7., pow(r.x, .6)), sp = 3.3 / (.5 + .5 * z) * (.7 + .6 * r.y); vec2 p = vec2(loop(r.w * wide + uT * sp, wide), mix(-1.1, 1.1, pow(r.z, 1.5)));
  p.y += sin(p.x * 2.2 + uT * 1.3 + s.x * 6.) * .05 + sin(p.x * 6. + s.y * 20.) * .012;
  vec2 dir = normalize(vec2(1., cos(p.x * 2.2 + uT * 1.3 + s.x * 6.) * .11)); float near = smoothstep(1.9, 1., z), th = max(.0024 / z * (.6 + s.z), px * .6) * (1. + near * 3.);
  float len = max(sp * uRate * .0085, th); v = vec4(len / th, (.5 + .5 * s.w) * mix(1., .22, near) * mix(.35, 1., smoothstep(7., 2., z)), 0., near);
  put(p, c, dir, len + th, th);
#elif P == 5
  // What hangs in the air: dust in the light, fireflies, stars.
  float z = mix(1., 5., r.x), t = uT * .16; vec2 p = vec2(loop(r.w * wide + uWind.y * .05 / z + sin(t * (1. + s.x) + s.y * 40.) * .16, wide), -loop(r.z * 2.4 - t * (.1 + .12 * s.z) + sin(t * 1.7 + s.w * 40.) * .07, 2.4));
  if (uForm == 2) p = vec2((r.w - .5) * wide, 1.05 - 1.7 * r.z * r.z);
  float rad = (uForm == 2 ? .0016 + .0034 * pow(s.z, 4.) : .0042 / z * (.5 + s.z)), coc = uForm == 2 ? 0. : abs(1. / z - .42) * .027, big = max(rad + coc, px * .8), on = .5 + .5 * sin(uT * (.5 + 1.4 * s.x) + s.y * 40.);
  v = vec4(clamp(coc / big, .1, .9), (uForm == 1 ? pow(on, 3.) : uForm == 2 ? .35 + .65 * on : .4 + .6 * on) * min(1., (rad * 2.2 + .0006) / big), s.z, on);
  float span = uForm == 1 ? 6. : uForm == 2 ? 9. : 1.; w = vec4(span, s.xyz); put(p, c, vec2(0., 1.), big * span, big * span);
#elif P == 6
  // Bubbles wobble on their way up, the large ones more.
  float z = mix(1., 4., sqrt(r.x)), size = (.008 + .07 * pow(s.z, 3.)) / pow(z, .55), sp = (.2 + size * 7.) / sqrt(z), t = uT; vec2 p = vec2(loop(r.w * wide, wide) + sin(t * (1.6 + s.x) + s.y * 40.) * (.012 + size * .5), loop(r.z * 2.6 + t * sp, 2.6));
  float wob = sin(t * (5. + 3. * s.x) + s.w * 40.) * .05 * smoothstep(.01, .04, size); v = vec4(clamp(abs(1. / z - .5) * .016 / size, .02, .5), mix(.55, 1., smoothstep(4., 1.6, z)), size / px, s.y);
  put(p, c, vec2(0., 1.), size * (1. - wob), size * (1. + wob));
#else
  // Where rain meets wood it jumps up again in a few small drops.
  int g = i / 4, e = uEdges > 0 ? g % uEdges : 0; vec4 a = rnd(g, 5); float at = uT * (2.2 + a.y) + a.x; vec4 k = rnd(g, int(floor(at)) + 11); float t = fract(at) * .42; vec3 line = uEdge[e];
  vec2 p = vec2(mix(line.x, line.y, k.x), line.z) + vec2((r.x - .5) * .62 + uWind.x * .2, .3 + .5 * r.y * k.y) * t * vec2(1., 1.) - vec2(0., 2.5 * t * t);
  float rad = max(.0028 * (.5 + r.z), px * .7); v = vec4(1., (1. - t / .42) * (uEdges > 0 && p.y > line.z - .004 ? .8 : 0.), 1., 0.); put(p, c, vec2(0., 1.), rad, rad);
#endif
}`;

const LOOK = `${HEAD}in vec2 q; flat in vec4 v; flat in vec4 w; flat in vec3 n;${END}
void main() {
#if P == 0
  float y = q.y * (v.x + 1.), d = length(vec2(q.x, max(abs(y) - v.x, 0.)));
  // Lit from above: a clear edge, a darker middle, and the brightest at the front.
  float line = smoothstep(1., .15, d) * mix(.3, 1., smoothstep(-1., .9, q.y)) * smoothstep(-1., -.55, q.y) * (v.w > .5 ? .8 : 1.);
  vec2 ball = vec2(q.x, y / max(v.x, 1.)); float r = length(ball), in_ = smoothstep(1., .82, r);
  // A drop shows the world upside down: the sky below, and a dark rim.
  vec3 drop = mix(uB * .28, uA * 1.15, smoothstep(-.35, .95, ball.y * 1.1 + r * .25)) + vec3(1.) * smoothstep(.3, .05, length(ball - vec2(.34, -.42))) ;
  drop *= mix(1., .42, smoothstep(.62, 1., r));
  show(mix(uA, drop, v.z), mix(line * v.y * .62, in_ * v.y * .9, v.z) * uAmt * 1.25, mix(.45, .1, v.z));
#elif P == 1
  float d = length(q), a = atan(q.y, q.x) + v.z; d += (1. - smoothstep(.0, .5, v.x)) * .13 * sin(a * 5.) * sin(a * 3. + 1.);
  float s = clamp(v.x * .85 + .22, .22, 1.), f = smoothstep(1., 1. - s, d); f *= mix(1., .82 + .3 * smoothstep(.3, .9, d), smoothstep(.5, .8, v.x));
  show(mix(uB, uA, .55 + .45 * smoothstep(-.9, .7, q.y)), f * v.y * uAmt, .12);
#elif P == 2
  float y = q.y, x = q.x, wide, cut = 1.;
  if (uForm == 1) { wide = .86 * sqrt(max(0., 1. - y * y)) * mix(.42, 1., smoothstep(-1., .55, y)); cut = smoothstep(0., .1 + v.x * .4, length(vec2(x * 1.5, y - 1.05)) - .25); }
  else { float k = .5 + .5 * y; wide = .74 * pow(max(0., 1. - k), .62) * pow(k, .42) * 1.5; }
  float a = smoothstep(0., max(v.x, .05), wide - abs(x)) * cut, lit = dot(n, normalize(vec3(-.4, .75, .55))), back = step(0., -n.z);
  vec3 c = mix(uA, uB, clamp(v.z * .85 + y * .16, 0., 1.));
  float rib = uForm == 1 ? 0. : smoothstep(.05, .0, abs(x)) * .22 + .1 * smoothstep(.86, 1., sin((abs(x) * .9 - y) * 26.)) * smoothstep(.02, .2, abs(x));
  // Against the light it glows, with it there is a little gloss.
  c *= .5 + .5 * abs(lit) + .26 * back; c += uForm == 1 ? vec3(.1, .03, .05) * (1. - abs(x)) : c * rib; c += vec3(1., .97, .88) * pow(max(0., lit), 14.) * .3;
  if (uForm == 1) c = mix(c, uB * .86, smoothstep(-.35, -1., y) * .6);
  show(c, a * v.y * uAmt, 0.);
#elif P == 3
  vec2 p = q.yx * w.xy; float d = length(vec2(max(abs(p.x) - w.z, 0.), p.y)) / w.w, core = exp(-d * d * 1.3), halo = exp(-d * .95) * .34 * smoothstep(7., 4., d);
  vec3 hot = mix(uB, uA, smoothstep(.1, .75, v.z)); hot = mix(hot, vec3(1., .93, .74), core * smoothstep(.25, .9, v.z) * .85);
  show(hot * (1. + .35 * core), (core + halo) * v.y * uAmt, 1.);
#elif P == 4
  float y = q.y * (v.x + 1.), d = length(vec2(q.x, max(abs(y) - v.x, 0.)));
  show(mix(uB, uA, v.y), smoothstep(1., .1, d) * smoothstep(-1., .6, q.y) * v.y * .66 * uAmt, .15);
#elif P == 5
  float d = length(q) * w.x;
  if (uForm == 0) show(uA, smoothstep(1., 1. - v.x, d) * mix(1., .7 + .4 * smoothstep(.4, .9, d), v.x) * v.y * uAmt, .85);
  else if (uForm == 1) show(mix(uB, uA, exp(-d * 1.1)), (exp(-d * d * 1.4) + exp(-d * .8) * .3) * smoothstep(6., 3.5, d) * v.y * uAmt, 1.);
  else { vec2 p = abs(q) * w.x; float ray = (exp(-p.y * 3.2) * exp(-p.x * .62) + exp(-p.x * 3.2) * exp(-p.y * .62)) * smoothstep(.55, 1., v.z) * v.w; show(mix(uA, uB, v.z * .6), (exp(-d * d * 1.7) + ray * .8) * smoothstep(9., 6., d) * v.y * uAmt, 1.); }
#elif P == 6
  float d = length(q), in_ = smoothstep(1., 1. - max(v.x, 2.2 / max(v.z, 2.2) * .6), d), rim = pow(min(d, 1.), 6.); vec3 m = vec3(q, sqrt(max(0., 1. - d * d)));
  // Thin as a film of soap: colours along the rim, a window of light, and its echo on the other side.
  vec3 film = .62 + .38 * cos(6.28 * (vec3(.0, .33, .62) + m.z * 1.3 + q.y * .35 + v.w)); vec3 c = mix(uA, film, .36);
  float shine = smoothstep(.27, .1, length((q - vec2(-.38, .48)) * vec2(1., 1.35))) + .55 * smoothstep(.17, .05, length(q - vec2(.42, -.5))) , low = smoothstep(.55, .95, d) * smoothstep(.2, -1., q.y) * .4;
  show(mix(c, vec3(1.), shine * .9), in_ * (.045 + rim * .72 + low + shine * .9) * v.y * uAmt, .5);
#else
  show(uA, smoothstep(1., .2, length(q)) * v.y * uAmt, .3);
#endif
}`;

const FULL = `${HEAD}out vec2 p;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(c, 0., 1.); p = c * vec2(uRes.x / uRes.y, 1.); }`;
/** The air itself: haze, clouds, light that falls in, and what lies on the boards. */
const AIR = `${HEAD}in vec2 p; uniform vec4 uBolt; uniform vec4 uGlow; uniform vec2 uFlash;${END}
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 i) { vec3 a = fract(vec3(i.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
const mat2 TURN = mat2(.8, .6, -.6, .8) * 2.03;
float fbm(vec2 x) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(x); x = TURN * x; a *= .5; } return s; }
float line1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)) - .5; }
float crook(float y, float k) { return line1(y * 1.7 + k) * .5 + line1(y * 5.3 + k * 2.) * .17 + line1(y * 15. + k * 3.) * .06 + line1(y * 43. + k * 5.) * .022; }
/** A bolt with its branches: how far it has come is in uBolt.z. */
float bolt(vec2 p) {
  float k = uBolt.y, x0 = uBolt.x - crook(1.1, k), tip = mix(1.1, -.75, uBolt.z), y = p.y, lit = 0.;
  if (y > tip) { float d = abs(p.x - x0 - crook(y, k)) * .72; lit = exp(-d * d * 52000.) * 1.4 + .0042 / (d + .0042) * .42 + .03 / (d + .05) * .15; }
  for (int j = 0; j < 4; j++) {
    float f = float(j), from = .72 - f * .31 + h1(k + f) * .2, len = .32 + .45 * h1(k + f * 3.1), side = h1(k * 1.7 + f) > .5 ? 1. : -1.; if (y > from || y < from - len || y < tip) continue;
    float go = (from - y) / len, d = abs(p.x - x0 - crook(from, k) - side * (from - y) * (.45 + .6 * h1(k + f * 7.)) - crook(y * 1.9, k + f * 9.) * .5 + crook(from * 1.9, k + f * 9.) * .5) * .72;
    lit += (exp(-d * d * 120000.) * .8 + .0024 / (d + .0024) * .24) * (1. - go) * (1. - go * .4);
  }
  return lit;
}
void main() {
  vec3 dark = vec3(0.), add = vec3(0.); float a = 0., t = uT, asp = uRes.x / uRes.y; vec2 wind = vec2(uWind.y, 0.);
#if A == 0 || A == 1
  // Under rain: less light, veils that the wind drives by, and haze where it comes down.
  float veil = fbm(vec2(p.x * 1.1 - p.y * uWind.x * 1.1 + t * .28 + wind.x * .5, p.y * .34 + t * 1.1)), low = fbm(vec2(p.x * 1.3 + wind.x * .3 - t * .05, p.y * 2.4 - t * .03));
  float sky = smoothstep(-.1, 1.1, p.y); a = (A == 1 ? .46 : .38) + sky * .3; dark = mix(vec3(.1, .14, .2), vec3(.4, .45, .52) * (.72 + .5 * fbm(vec2(p.x * .9 + t * .03, p.y * 2.2))), sky);
  float haze = smoothstep(.42, .85, veil) * .26 + smoothstep(.3, .8, low) * smoothstep(.1, -1., p.y) * .4; dark = mix(dark, vec3(.62, .7, .78), haze); a = mix(a, 1., haze * .62);
  #if A == 1
  float cloud = fbm(vec2(p.x * .8 + wind.x * .18 + t * .03, p.y * 1.7) + fbm(p * 1.3 + t * .05) * .8), up = smoothstep(.05, 1., p.y + (cloud - .5) * .8); dark = mix(dark, mix(vec3(.06, .07, .11), vec3(.3, .33, .42), smoothstep(.3, .75, cloud)), up); a = mix(a, .88, up);
  float near = exp(-pow((p.x - uBolt.x) * 1.1, 2.)) ; add += vec3(.62, .7, 1.) * uFlash.x * (.1 + .5 * up * smoothstep(.25, .8, cloud) * near + .07 * near);
  if (uBolt.w > .004) { float b = bolt(p); add += (vec3(.5, .58, 1.) * min(b, .9) + vec3(1.) * smoothstep(.7, 1.5, b)) * uBolt.w; }
  #endif
#elif A == 2
  float low = fbm(vec2(p.x * 1. + wind.x * .35 - t * .06, p.y * 2.1 + t * .02)), far = fbm(vec2(p.x * 2.3 + wind.x * .6, p.y * 1.4 + t * .32) * 1.4); dark = mix(vec3(.42, .5, .64), vec3(.66, .73, .85), low); a = .3 + .3 * smoothstep(-.1, 1., p.y) + smoothstep(.35, .85, low) * .3 * smoothstep(.7, -1., p.y) + smoothstep(.5, .9, far) * .12;
  // It stays lying on the boards, and grows while one looks.
  for (int j = 0; j < 3; j++) { if (j >= uEdges) break; vec3 e = uEdge[j]; float in_ = smoothstep(e.x - .004, e.x + .05, p.x) * smoothstep(e.y + .004, e.y - .05, p.x), h = (.012 + .026 * noise(vec2(p.x * 7. + float(j) * 9., 1.)) + .008 * noise(vec2(p.x * 31., 3.))) * uGrow * sqrt(in_), y = p.y - e.z, one = 1.6 / uRes.y, on = smoothstep(h + one, h - one, y) * step(-.05, y) * step(.0005, h);
    dark = mix(dark, mix(vec3(.62, .71, .88), vec3(.98, .99, 1.), smoothstep(-.1, .75, y / max(h, .001))), on); a = mix(a, .98, on); }
#elif A == 3
  // Light from the upper left through something that moves in the wind.
  vec2 from = vec2(-asp * .62, 1.75), d = p - from; float ang = atan(d.x, -d.y), far = length(d), ray = smoothstep(.36, .8, noise(vec2(ang * 9. + t * .05, t * .07)) * .6 + noise(vec2(ang * 23. - t * .08, 4. + t * .1)) * .4), dust = .55 + .6 * fbm(p * 1.7 + vec2(t * .05 + wind.x * .1, -t * .03));
  add += uA * ray * dust * exp(-far * .62) * .78 * smoothstep(-1.4, -.2, ang) ; add += uA * exp(-far * 1.15) * .6; dark = uB * .2; a = .1;
#elif A == 4
  vec2 s = vec2(p.x * .9 - t * .85, p.y * 2.3 + sin(p.x * 1.2 - t * .6) * .25); float f = fbm(s + fbm(s * 1.7 - t * .2) * .9), fine = fbm(vec2(p.x * 2.1 - t * 2.3, p.y * 9. + f * 2.));
  float body = smoothstep(.25, .85, f) * .62 + smoothstep(.45, .85, fine) * .24; dark = mix(uB, uA, body * 1.1 + .2 + .12 * p.y); a = .34 + body * .62 * mix(1., .75, p.y * .5 + .5);
#elif A == 5
  // Heat from below, with smoke going up through it.
  vec2 s = vec2(p.x * 1.2 + wind.x * .1, p.y * .9 - t * .22); float smoke = fbm(s + fbm(s * 1.8 - vec2(0., t * .15)) * .9), low = smoothstep(.35, -1.15, p.y); dark = mix(vec3(.1, .045, .04), vec3(.24, .13, .11), smoke); a = .48 + .32 * smoothstep(.45, .8, smoke);
  float glow = low * low * (.55 + .8 * smoothstep(.3, .75, fbm(vec2(p.x * 1.6, p.y * 1.3 - t * .5)))) * (.92 + .08 * sin(t * 7.3) * sin(t * 4.1)); add += mix(uB, uA, glow * .7) * glow * .5;
#elif A == 6
  vec2 s = vec2(p.x * .8 + t * .07 + wind.x * .1, p.y * 1.7); float f = fbm(s + fbm(s * 1.6 - t * .06) * 1.1), g = fbm(vec2(p.x * 1.5 - t * .1, p.y * 2.6 + 7.)), low = smoothstep(.75, -1., p.y);
  float body = smoothstep(.22, .7, f) * mix(.34, 1., low) + smoothstep(.3, .7, g) * low * .5; dark = mix(vec3(.05, .03, .12), uB * 1.15, clamp(body, 0., 1.)); a = .5 + min(body, 1.) * .4; add += uA * body * body * .14;
#elif A == 7
  // Curtains of light in the north, over a night with stars.
  dark = mix(vec3(.05, .05, .16), vec3(.015, .02, .08), p.y * .5 + .5); a = .58;
  for (int j = 0; j < 3; j++) { float f = float(j), x = p.x * (.8 + f * .25) + f * 7., foot = .1 + f * .2 + (noise(vec2(x * .9 + t * .06, f)) - .5) * .75 + sin(x * 1.6 + t * .13 + f) * .1, h = p.y - foot; float fold = fbm(vec2(x * 3.2 + t * .1 + noise(vec2(x * 1.3, t * .08)) * 2., f * 5.)), ray = .35 + .9 * noise(vec2(x * 24. + fold * 9. + t * .25, f + t * .07));
    float l = smoothstep(-.05, .05, h) * exp(-max(h, 0.) * (2.1 + f * .5)) * smoothstep(.22, .75, fold) * ray; add += mix(uA, uB, smoothstep(.0, .75, h)) * l * (.72 - f * .14); }
#else
  // Under water: shafts of light that sway, and the net they draw.
  dark = mix(vec3(.01, .09, .2), vec3(.06, .34, .48), smoothstep(-1., 1.2, p.y)); a = .5; float x = p.x + (1.2 - p.y) * .28; float shaft = smoothstep(.38, .82, noise(vec2(x * 2.6 + t * .1, t * .12)) * .6 + noise(vec2(x * 7. - t * .17, 3. + t * .15)) * .4); add += vec3(.45, .85, .95) * shaft * smoothstep(-1.1, 1.2, p.y) * .3;
  vec2 u = p * vec2(2.4, 3.6) + vec2(t * .1, 0.), g = u; float net = 0.; for (int j = 0; j < 3; j++) { float f = t * .55 * (1. - .3 * float(j)); g = u + vec2(cos(f - g.x) + sin(f + g.y), sin(f - g.y) + cos(f + g.x)); net += 1. / length(vec2(u.x / (sin(g.x + f) / .012), u.y / (cos(g.y + f) / .012)) + 1e-4) * .004; } add += vec3(.5, .9, 1.) * clamp(pow(net, 1.5), 0., 1.) * .16;
#endif
  // What a card throws into the air as it is turned over, in its own colour.
  float r = length(p - uPush.xy); add += uGlow.rgb * (exp(-r * 1.9) * .5 * uGlow.w + exp(-pow((r - uPush.z) / .07, 2.)) * uPush.w * .24);
  dark += (h2(gl_FragCoord.xy + fract(t) * 61.) - .5) / 200.;
  if (uDots > .5) { float l = max(add.r, max(add.g, add.b)), k = clamp(a + l, 0., 1.); show((dark * a + add) / max(k, .001), k * uAmt * .8, 0.); }
  else o = vec4(dark * a + add, a) * uAmt;
}`;
/** The haze is worked out small and drawn large: it has no edges that would miss the rest. */
const COPY = `#version 300 es
precision highp float; in vec2 p; uniform sampler2D uAir; uniform vec2 uRes; out vec4 o;
void main() { o = texture(uAir, p * vec2(uRes.y / uRes.x, 1.) * .5 + .5); }`;

const cut = (text: string, name: string, n: number) => text.replace("precision highp float;", `\n#define ${name} ${n}\nprecision highp float;`);
export const shaders = {
  bits: (kind: number): [string, string] => [cut(PLACE, "P", kind), cut(LOOK, "P", kind)],
  air: (kind: number): [string, string] => [FULL, cut(AIR, "A", kind)],
  copy: [FULL, COPY] as [string, string],
};
