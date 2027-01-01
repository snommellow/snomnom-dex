// Dusknoir, Shrouded Fable 70. This family goes through any wall, and what Dusknoir's mouth has taken in, it keeps. So its mouth opens, as jagged as it is painted, and takes in the one who looks: inside it is the street of Duskull (68).
// In the dark one sees no more of Duskull than its eyes; in the light of the lamp all of it is there. It goes into the tree, and out of the garden on the other side there looks Dusclops (69); that goes into the house, past its window panes; and in the room behind that wall, Dusknoir rises before the window. Then the mouth opens once more, and everything that lies about goes in.
// The three places, all three ghosts, the leaves and the flowers are cut out of the three cards. The street, the garden and the room lie side by side: what is between them are the walls they go through.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, quicker, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.9, W = 674;
/* ---------- When ---------- */
const OPEN = 1.05, IN = 2.1, LIT = 2.75, BOO = 3.05, TREE = 3.95, PEEP = 4.45, HOUSE = 6.0, RISE = 6.8, THERE = 7.4, GLOOM = 7.86, GAPE = 9.0, SHUT = 11.05, STILL = END - 1.9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [OPEN + .4, 390, 470, 384], [IN, 300, 440, 384], [LIT, 400, 440, 384], [3.5, 430, 440, 384], [4.3, 300, 440, 384], [5.1, 285, 440, 384], [5.9, 440, 440, 384], [RISE, 400, 451, 384], [THERE, 430, 451, 386], [GAPE - .1, 450, 451, 376], [GAPE + .35, 450, 451, 386], [SHUT, 440, 451, 386], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [OPEN + .35, 400, 455, 630], [IN - .1, 367, 420, 640], [LIT, 367, 385, 640], [BOO + .2, 380, 380, 625], [TREE, 367, 380, 640], [PEEP + .3, 340, 345, 630], [HOUSE, 367, 345, 640], [RISE, 367, 400, 660], [THERE, 367, 400, 660], [GLOOM + .1, 367, 400, 660], [GAPE - .15, 385, 440, 640], [GAPE + .3, 378, 462, 660], [SHUT - .1, 378, 460, 660], [STILL, 367, 400, 660]], .35));
/** How far along they are pushed: 0 is the street, one `W` further the garden, two the room. */
const pushed = path(soften([[.8, 0], [3.55, 0], [4.35, W], [5.3, W], [5.75, W + 70], [6.2, W + 150], [6.75, 2 * W], [END, 2 * W]], .3)), along = (t: number) => (t < IN + .3 ? 0 : pushed(t)[0]);
/** The mouth takes in who looks: how much larger the room round it has become, and how far it is open. */
const DIVE = 2.2, larger = (t: number) => (t < DIVE ? Math.exp(3.3 * ease(t, OPEN + .3, DIVE + .02) ** 1.6) : 0), gape = (t: number) => (t < DIVE ? 118 * ease(t, OPEN + .12, OPEN + .62) : (128 + 20 * ease(t, GAPE + .8, SHUT - .3)) * (ease(t, GAPE, GAPE + .3) * (1 + .05 * Math.sin((Math.min(t, SHUT) - GAPE) * 21)) - ease(t, SHUT - .1, SHUT) * (1 + .05 * Math.sin((SHUT - GAPE) * 21))));

/* ---------- Who, in places of their own cards ---------- */
const N: Cell = { part: [0, 0, 1124, 1418], at: [238.5, 196.9], s: 2.6 }, C: Cell = { part: [1140, 0, 787, 647], at: [112.3, 218.8], s: 2.6 }, D: Cell = { part: [1140, 680, 618, 721], at: [360, 235], s: 2.6 }, SHEET: [number, number] = [1960, 1420];
/** The mouth. Its painted zigzag is the line between the two jaws; `gape_` is how far they are apart, a third of it upwards. Over 0 is inside of it. */
/** It grows dark in the room, until only what is red and gold in Dusknoir can be seen; then it opens its mouth, and the first thing it takes in is the dark itself. `gloom_`: how dark, and how far out from the mouth that reaches. */
const gloom = (t: number) => [ease(t, GLOOM, GLOOM + .62) * (t < GAPE + 1.25 ? 1 : 0), mix(1150, 0, ease(t, GAPE + .12, GAPE + 1.2) ** .8)];
const MOUTH = `uniform vec4 gape_, gloom_; float murk(vec2 w){ if(gloom_.x<=0.) return 0.; vec2 d=w-vec2(476.,552.); float a=atan(d.y,d.x), r=length(d*vec2(1.,1.12)), e=gloom_.y*(1.+.1*sin(a*7.+gloom_.y*.02)+.06*sin(a*13.-gloom_.y*.03)); return gloom_.x*smoothstep(e+1.5,e-1.5,r); } const vec2 J[9]=vec2[9](vec2(326.,509.),vec2(351.,497.),vec2(380.,553.),vec2(418.,514.),vec2(475.,568.),vec2(530.,514.),vec2(572.,553.),vec2(603.,497.),vec2(626.,509.));
float jaw(float x){ float y=509.; for(int i=0;i<8;i++) if(x>=J[i].x) y=mix(J[i].y,J[i+1].y,clamp((x-J[i].x)/(J[i+1].x-J[i].x),0.,1.)); return y; }
float wide(float x){ float v=(x-476.)/149.; return gape_.x*sqrt(max(0.,1.-v*v)); }
float edge(vec2 q, float part_){ float d=999.; for(int i=0;i<8;i++){ vec2 a=J[i], b=J[i+1]; a.y+=wide(a.x)*part_; b.y+=wide(b.x)*part_; b-=a; d=min(d,length(q-a-b*clamp(dot(q-a,b)/dot(b,b),0.,1.))); } return d; }
/* How far a place is inside the mouth. */
float maw(vec2 q){ if(gape_.x<.5||abs(q.x-476.)>150.) return -99.; float g=wide(q.x), z=jaw(q.x), d=min(edge(q,-.34),edge(q,.66)); return q.y>z-.34*g&&q.y<z+.66*g?d:-d; }`;
/** What stands in front, in all three places: in the room what is this side of the glass, in the garden all but the sky (the panes of the house are a half), in the street the bin. */
const FRONT = `uniform sampler2D M, O; uniform float scroll;
float front(vec2 w){ float X=w.x+scroll-30.; float y=(w.y-30.)/842.; if(X>${2 * W}.) return texture(M,vec2((X-${2 * W}.)/674.,y)).g; return max(0.,texture(O,vec2(clamp(X/${2 * W}.,.0004,.9996),y)).a*2.-1.); }`;
/** `mode_`: 1 stands behind what is in front, 2 is seen only in the panes of the house, 3 only in the mouth, 0 is everywhere. */
const HIDE = `uniform vec4 mode_, zoom_; ${FRONT} ${MOUTH}
vec4 kept(vec4 c, vec2 w){ if(mode_.y>.5) c.a*=smoothstep(mode_.y+1.,mode_.y-1.,w.x+scroll); if(mode_.x>.5&&mode_.x<1.5) c.a*=1.-smoothstep(.12,.4,front(w)); if(mode_.x>1.5&&mode_.x<2.5){ float f=front(w); c.a*=smoothstep(.26,.4,f)*smoothstep(.74,.6,f); } if(mode_.x>2.5) c.a*=smoothstep(2.,5.,maw((w-zoom_.xy)/zoom_.z+zoom_.xy)); return c; }`;
const NOIR = posesOf([rigOf(N, [
  [[476, 560, 105], [476, 490, 130], [476, 400, 112]], // the round body
  [[476, 370, 60], [476, 300, 62], [476, 210, 60]], // head
  [[400, 350, 40], [360, 325, 34], [325, 315, 26]], [[555, 350, 40], [595, 325, 34], [628, 315, 26]], // collar
  [[330, 420, 30], [282, 510, 38], [298, 640, 80]], // the arm that hangs
  [[622, 440, 24], [648, 420, 30], [642, 360, 26]], // and the one at the curtain
  [[476, 625, 80], [470, 680, 60], [512, 735, 40]]])], [[1, 1], [2, 1.2], [2, 1.05, 1], [2, 1.05, 1], [1, 1.15], [1, 1.1], [0, 1.1]], SHEET, `vec2 q=(w-zoom_.xy)/zoom_.z+zoom_.xy; q.x+=scroll*step(1.,scroll)-${2 * W}.*step(1.,scroll); vec2 gx=dFdx(u), gy=dFdy(u); c=texture(F,u); if(gape_.x>.5&&abs(q.x-476.)<150.){ float g=wide(q.x), z=jaw(q.x), dy=0.; if(q.y<z) dy=.34*g*smoothstep(120.,0.,z-.34*g-q.y); else dy=-.66*g*(1.-clamp((q.y-z-.66*g)/190.,0.,1.)); vec2 own=u*vec2(${SHEET[0]}.,${SHEET[1]}.)/2.6+vec2(238.5,196.9); float on=c.a>.3&&own.x<368.&&length((own-vec2(476.,497.))/vec2(153.,130.))>1.?0.:1., m=maw(q); if(on>.5) c=textureGrad(F,u+vec2(0.,dy*2.6/${SHEET[1]}.),gx,gy);
  /* Both jaws have the painted line round them; and it is dark inside. */
  float line=smoothstep(6.6,5.4,abs(m)); c.rgb=mix(c.rgb,vec3(.115,.082,.17),line*on); if(m>0.) c=vec4(mix(vec3(.085,.055,.125),c.rgb,line),max(line,gape_.y)); c.a*=smoothstep(.02,.2,c.a); }
float m_=murk(w); if(m_>0.){ float warm=step(.16,c.r-c.b)*step(.42,c.r); c.rgb=mix(c.rgb,mix(c.rgb*vec3(.1,.08,.16)+vec3(.006,.004,.012),c.rgb,warm),m_); }
  c=kept(c,w);`, HIDE);
const CLOPS = posesOf([rigOf(C, [
  [[260, 450, 150], [260, 400, 120], [260, 330, 90]],
  [[260, 285, 40], [290, 250, 32], [330, 246, 28], [365, 230, 22]], // the flame on its head
  [[180, 410, 24], [145, 430, 34], [120, 455, 24]], [[345, 410, 24], [375, 425, 34], [402, 458, 24]]])], [[1, 1], [2, 1.1], [1, 1.05], [1, 1.05]], SHEET, `if(mode_.w>.5) c.a*=smoothstep(35.,33.,length(u*vec2(${SHEET[0]}.,${SHEET[1]}.)/2.6-vec2(${(1140 / 2.6).toFixed(2)},0.)+vec2(112.3,218.8)-vec2(258.5,349.5))); c=kept(c,w);`, HIDE);
const SKULL = posesOf([rigOf(D, [
  [[480, 480, 80], [478, 420, 100], [478, 350, 100]],
  [[478, 300, 40], [476, 270, 34], [492, 240, 26]], // the point of its hood
  [[395, 420, 22], [380, 436, 26], [368, 440, 20]], [[565, 420, 22], [580, 430, 26], [590, 440, 20]]])], [[1, 1], [2, 1.1], [1, 1.05], [1, 1.05]], SHEET, `
  /* Outside the light there is nothing of it but its eyes. */
  float lit=smoothstep(-1.6,1.6,w.x+scroll-377.+(w.y-30.)*.2983), eye=smoothstep(.62,.74,c.r); c.a*=max(eye,mode_.w>.5?0.:lit); c=kept(c,w);`, HIDE);

const LANDS = landOf(CARD, 30, `uniform sampler2D O; uniform float scroll, rush; uniform vec4 zoom_, pull_; ${MOUTH}
/* The outline a wall has where one goes through it: thick, black, and broken off here and there, as every line on these cards. */
float cut_(vec2 q, float at){ float wob=2.6*sin(q.y*.021+at)+1.6*sin(q.y*.05), gap=abs(mod(q.y+at,236.)-118.)-7.; return smoothstep(6.4,5.,length(vec2(abs(q.x-at-wob),max(0.,6.-gap)*step(gap,6.)))); }
vec3 one(vec2 q){ float X=q.x+scroll-30.; vec3 c; if(X<${2 * W}.) c=texture(O,vec2(clamp(X/${2 * W}.,.0004,.9996),clamp((q.y-30.)/842.,.0015,.9985))).rgb; else c=texture(L,inLand(vec2(X-${2 * W}.+30.,q.y))).rgb; vec2 v=vec2(X,q.y); return c*(1.-max(cut_(v,${W}.),cut_(v,${2 * W}.))); }
vec3 row(vec2 q){ if(abs(rush)<2.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=one(q+vec2(rush,0.)*((float(i)+.5+j*.8)/9.-.5)); return c/9.; }`, `
  float deep=1.; vec2 v=p; if(zoom_.z>0.){ deep=mix(.62,1.,smoothstep(1.,12.,zoom_.z)); v=(p-zoom_.xy)/deep+zoom_.xy; }
  /* The curtain is drawn towards the mouth. */
  v.x+=pull_.x*smoothstep(560.,700.,p.x)*smoothstep(120.,520.,p.y)*(13.+3.*sin(p.y*.03-T*13.));
  vec3 c=row(v);
  if(zoom_.z>0.){ vec2 q=(p-zoom_.xy)/zoom_.z+zoom_.xy; float m=maw(q)*zoom_.z; c=mix(texture(L,inLand(q)).rgb,c,smoothstep(-1.2,1.2,m)); }
  float m_=murk(p); return mix(c,c*vec3(.1,.08,.16)+vec3(.006,.004,.012),m_);`, "vec3(.07,.05,.12)");
const BITS = piecesOf(256, 4, [1024, 1024], "a=smoothstep(1.,.2,r)*.5;", true, "uniform sampler2D O; uniform float scroll;"), PIECES: typeof BITS = [BITS[0], BITS[1].replace("hid=texture(M,(w-30.)/vec2(674.,842.)).g;", `{ float X=w.x+scroll-30., y=(w.y-30.)/842.; hid=1.-smoothstep(.12,.4,X>${2 * W}.?texture(M,vec2((X-${2 * W}.)/674.,y)).g:max(0.,texture(O,vec2(clamp(X/${2 * W}.,.0004,.9996),y)).a*2.-1.)); }`)];

/** Duskull, in the street: out of the dark on the left into the light, up to the one who looks, and off into the tree. */
const skull = path(soften([[1.9, 118, 372, .78], [2.2, 150, 392, .84], [2.5, 262, 366, .9], [LIT + .05, 420, 402, 1], [BOO, 458, 414, 1.02], [BOO + .24, 452, 446, 1.42], [BOO + .48, 440, 440, 1.36], [3.62, 420, 420, 1.06], [TREE - .1, 640, 408, 1], [TREE + .25, 760, 420, .95], [5, 760, 420, .95]], .1));
/** Dusclops, behind the hedge: how far it is from where it is painted. */
const clops = path(soften([[PEEP - .4, -52, 260], [PEEP - .05, -52, 250], [PEEP + .3, -34, 11], [PEEP + .5, -26, 20], [5.05, -8, 14], [5.25, -16, 15], [HOUSE, 372, 12], [HOUSE + .16, 402, 12], [HOUSE + .4, 408, 12], [HOUSE + .7, 560, 12], [7.2, 600, 12]], .08));

/** Nothing flies over its eyes, neither the red one nor the two below. */
const clear = (x: number, y: number) => [[476, 305, 62], [398, 452, 46], [552, 452, 46]].reduce((m, [a, b, r]) => m * ease(Math.hypot(x - a, y - b), r, r * 1.45), 1);
function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, big = larger(t), first = t < DIVE, scroll = first ? 0 : along(t), rush = first ? 0 : (along(t + .012) - along(t - .012)) * .5, G = gape(t), dark = gloom(t), suck = first ? 0 : ease(t, GAPE + .5, GAPE + 1) * (1 - ease(t, SHUT - .12, SHUT + .25));
  const M_ = [476, 586], zoom_ = [M_[0], M_[1], first ? big : 1, 0], off = 2 * W - scroll;
  gl.disable(gl.BLEND);
  // Before the mouth opens the room is all there is: it lies over the street, with a hole in it.
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, zoom_: first ? zoom_ : [0, 0, 0, 0], gape_: [G, 0, 0, 0], gloom_: [...dark, 0, 0], pull_: [suck, 0, 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const more = { M: 1, O: 6, scroll, T: t, face: 1, alpha: gone, zoom_, gape_: [0, 0, 0, 0], gloom_: [...dark, 0, 0], mode_: [1, 0, 0, 0] };
  const flush = () => { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); const at = programs.bits.at as Record<string, WebGLUniformLocation | null>; if (at.F) gl.uniform1i(at.F, 3); if (at.O) gl.uniform1i(at.O, 6); if (at.M) gl.uniform1i(at.M, 1); if (at.scroll) gl.uniform1f(at.scroll, scroll); k.bits(programs.bits); k.clear(); usual(); };
  k.clear();

  /* The leaves of the garden: they hang in the air there, until somebody goes by */
  if (t > 3.5 && t < 6.6) {
    const stir = ease(t, TREE + .1, TREE + .6);
    [[435, 157, 48, 0], [335, 167, 42, 1], [217, 203, 40, 2], [141, 335, 34, 3], [300, 90, 40, 1], [480, 250, 34, 2], [250, 400, 32, 3], [390, 330, 38, 0]].forEach(([x, y, s, kind], i) => { const a = t * (.9 + .3 * rnd(i)) + i * 2, go = stir * (30 + 90 * ease(t, TREE, 6.2)); piece(k, x + W - scroll + go * (.6 + rnd(i + 3)) + 13 * Math.sin(a), y + 16 * Math.cos(a * 1.3) - 40 * bump(t, PEEP - .1, PEEP + .25, PEEP + .3, PEEP + 1.2) * rnd(i + 5), s / 1.86, .5 * Math.sin(a) + stir * 2.2 * (t - TREE) * (i % 2 ? 1 : -1), .35 * Math.sin(a * 1.4), 20 + kind, 1); });
    flush();
  }

  /* Duskull */
  if (t > 1.85 && t < TREE + .3) {
    const [x, y, s] = skull(t), [xa, ya] = skull(t - .05), [xb, yb] = skull(t + .05), vx = (xb - xa) / .1, vy = (yb - ya) / .1, boo = bump(t, BOO + .02, BOO + .2, BOO + .4, BOO + .62), hover = 6 * Math.sin(t * 3.4), lean = clamp(vx / 1500, -.42, .42);
    const how: Sway = (l, j) => [0, -.9 * lean + .22 * Math.sin(t * 6 - j) + .3 * clamp(vy / 700, -1, 1) * (j - 1), .55 * boo + .16 * Math.sin(t * 5), -.55 * boo - .16 * Math.sin(t * 5 + .6)][l];
    SKULL.draw(k, programs.skull, 0, 0, 0, { pose: [x - scroll, y + hover, s / D.s, lean * .75 + .05 * boo * Math.sin(t * 38)], ...more, mode_: [t > 3.45 ? 1 : 0, W + 72, 0, 0] }, how);
  }
  /* Dusclops: behind the hedge, and then in the house */
  if (t > PEEP - .3 && t < 7) {
    const [dx, dy] = clops(t), v = (clops(t + .05)[0] - clops(t - .05)[0]) / .1, lean = clamp(v / 2600, -.2, .2), up = bump(t, PEEP + .1, PEEP + .34, PEEP + .36, PEEP + .7);
    const how: Sway = (l, j) => [0, (.13 * Math.sin(t * 5.2 - j * 1.1) - 1.6 * lean) * (j > 1 ? 1 : .5) - .3 * up, .2 * up + .06 * Math.sin(t * 3), -.2 * up - .06 * Math.sin(t * 3 + 1)][l], place = { pose: [260 + dx + W - scroll, 400 + dy + 3 * Math.sin(t * 2.6), 1 / C.s, lean] };
    CLOPS.draw(k, programs.clops, 0, 0, 0, { ...place, ...more, mode_: [1, W + 560, 0, 0] }, how);
    if (dx > 200) CLOPS.draw(k, programs.clops, 0, 0, 0, { pose: [260 + dx + W - scroll, 372 + dy, 1.15 / C.s, lean], ...more, mode_: [2, 2 * W + 28, 0, 0] }, how);
  }

  /* Dusknoir: on its card, then the one whose mouth one goes into, and at the end before the window */
  if (first || t > RISE - .05) {
    const rise = first ? 1 : 1 - Math.exp(-5.4 * Math.max(0, t - RISE)) * Math.cos(Math.max(0, t - RISE) * 5.6), v = first ? 0 : (1 - rise), wake = bump(t, .98, OPEN + .3, OPEN + .5, DIVE), near = first ? 0 : bump(t, GAPE - .2, GAPE + .35, SHUT - .1, SHUT + .4), lurk = first ? 0 : bump(t, GLOOM + .1, GLOOM + .7, GAPE - .15, GAPE + .1), snap = bump(t, SHUT - .04, SHUT + .05, SHUT + .08, SHUT + .5), knock = first ? 0 : bump(t, THERE + .05, THERE + .2, THERE + .22, THERE + .36), drift = env * (first ? 0 : ease(t, THERE, THERE + .4)), size = (1 + .055 * near - .03 * snap) * (first ? big : 1), hold = first ? 0 : 1;
    const how: Sway = (l, j) => [0, -.03 * wake - .07 * lurk * (l === 1 ? 1 : 0) + .05 * near * Math.sin(t * 9) * .4 + .09 * snap + .03 * drift * Math.sin(t * 1.7), .17 * wake + .30 * v + .22 * near + .05 * drift * Math.sin(t * 2) - .16 * snap, -.17 * wake - .30 * v - .22 * near - .05 * drift * Math.sin(t * 2) + .16 * snap, .08 * wake - .24 * v + (.15 + .03 * Math.sin(t * 9)) * near + .09 * knock + .05 * drift * Math.sin(t * 1.5) - .07 * snap, .04 * near, (.42 * v + .15 * Math.sin(t * 3.2 - j)) * hold * (1 - ease(t, SHUT, STILL)) + .1 * wake][l] * (l === 6 && first ? .5 : 1);
    const at = [476, 490], y = at[1] + 500 * v + 5 * drift * Math.sin(t * 1.9) + 8 * near + 16 * lurk - 7 * snap;
    NOIR.draw(k, programs.noir, 0, 0, 0, { pose: [M_[0] + (at[0] - M_[0]) * (first ? big : 1) + off * hold, first ? M_[1] + (y - M_[1]) * big : y, size / N.s, 0], ...more, gape_: [G, first ? 0 : 1, 0, 0], mode_: [first ? (big > 1.04 ? 0 : 1) : 1, 0, 0, 0] }, how);
  }
  /* Everything that lies about goes in there; when it shuts, some of it comes out again */
  if (t > GAPE && t < SHUT + .1) for (let i = 0; i < 96; i++) { const long = .5 + .35 * rnd(i + 2), born = mix(GAPE + .7, SHUT - .6, (i / 96) ** .8), p = (t - born) / long; if (p < 0 || p > 1) continue; const a = rnd(i) * 6.283, far = 520 * (1 - p) ** 1.35, turn = a + 1.9 * p * p; const X = 476 + Math.cos(turn) * far * .9, Y = 552 + Math.sin(turn) * far * .8; piece(k, X, Y, (16 + 15 * rnd(i + 4)) * bump(p, 0, .12, .72, 1) * clear(X, Y), a + p * 9, .3 * Math.sin(p * 9 + i), 20 + [0, 6, 1, 4, 2, 7, 3, 5][i % 8], gone); }
  { const age = t - SHUT; if (age > 0 && age < 1.3) for (let i = 0; i < 26; i++) { const life = .55 + .7 * rnd(i + 70), a = rnd(i + 71) * 6.283, d = 60 + (340 + 520 * rnd(i + 72)) * (1 - Math.exp(-age * 3.4)) / 3.4; if (age > life) continue; const X = 476 + Math.cos(a) * d * 1.25, Y = 535 + Math.sin(a) * d * .8 + 170 * age * age; piece(k, X, Y, clear(X, Y) * (15 + 14 * rnd(i + 73)) * ease(age, 0, .06) * (1 - ease(age, life * .6, life)), a + age * 5, .3, 20 + [6, 0, 4, 1, 7, 5][i % 6], gone); } }
  flush();
  /* The other two are in there, and look out */
  if (!first && G > 20) {
    const look = 5 * Math.sin(t * 2.4), wink = 1 - .94 * bump(t, GAPE + 1.3, GAPE + 1.36, GAPE + 1.37, GAPE + 1.44), in_ = { ...more, gape_: [G, 0, 0, 0], mode_: [3, 0, 0, 1] };
    SKULL.draw(k, programs.skull, 0, 0, 0, { pose: [430 + look, 596, .56 / D.s, -.06], ...in_, alpha: ease(t, GAPE + .8, GAPE + .95) * wink * gone }); CLOPS.draw(k, programs.clops, 0, 0, 0, { pose: [524 - look, 600, .62 / C.s, .05], ...in_, alpha: ease(t, GAPE + .95, GAPE + 1.1) * gone });
  }
  // Out of the hedge, where Dusclops comes up, and out of the tree.
  const puff = (at: number, X: number, y: number, n: number, seed: number, kinds: number[], hidden: number) => { const age = t - at; if (age < 0 || age > 1.5) return; for (let i = 0; i < n; i++) { const life = .7 + .7 * rnd(i + seed), a = -Math.PI / 2 + (rnd(i + seed + 1) - .5) * 2.5, d = (230 + 330 * rnd(i + seed + 2)) * (1 - Math.exp(-age * 2.8)) / 2.8; if (age > life) continue; piece(k, X - scroll + (rnd(i + seed + 3) - .5) * 160 + Math.cos(a) * d, y + Math.sin(a) * d + 190 * age * age, (13 + 11 * rnd(i + seed + 4)) * ease(age, 0, .08) * (1 - ease(age, life * .65, life)), a + age * 5 * (i % 2 ? 1 : -1), .3 * Math.sin(age * 6 + i), hidden + kinds[i % kinds.length], 1); } };
  puff(PEEP + .02, 216 + W, 462, 26, 20, [1, 4, 2, 5, 3], 0); puff(TREE, W + 60, 250, 16, 90, [0, 3, 1, 2], 0); puff(HOUSE - .28, W + 500, 455, 16, 130, [2, 3, 4], 0);
  flush();
  layHome(k, t, END, ink, CARD.w);
}

/** Where the jaw goes down there was nothing of it before, so there it must not stop too early. */
const JAWS: typeof NOIR.shader = [NOIR.shader[0], NOIR.shader[1].replace("if(c.a<.004||", "if((c.a<.004&&gape_.x<.5)||")];

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const breath = (at: number, long: number, how: number, up: boolean, from = 0, to = 0) => { wind(at, long, { kind: "bandpass", tone: up ? [[0, 240], [.8, 900], [1, 620]] : [[0, 520], [.4, 760], [1, 420]], loud: up ? [[.75, .42 * how], [.95, .2 * how]] : [[.3, .34 * how], [.7, .14 * how]], q: 1.1, pan: [from, to] }); wind(at, long, { deep: true, kind: "lowpass", tone: [[0, 160], [.7, 520], [1, 260]], loud: [[.6, .42 * how], [.9, .18 * how]] }); };
  say(477, OPEN, .6, .96); breath(OPEN + .1, 1.35, 1, true);
  breath(2.15, .9, .5, false, -.5, 0); say(355, BOO + .04, .8, 1); breath(3.5, .8, .9, false, 0, .6); thud(TREE, 140, 74, .2, .28);
  wind(TREE + .02, .9, { kind: "highpass", tone: [[0, 3000], [.3, 4400], [1, 3200]], loud: [[.12, .14], [.5, .06]], pan: [-.4, 0] });
  wind(PEEP, .7, { kind: "highpass", tone: [[0, 2600], [.3, 4000], [1, 2800]], loud: [[.12, .2], [.5, .08]], pan: [-.2, -.1] }); say(356, PEEP + .2, .8, 1); breath(5.25, .95, .8, false, -.1, .6); thud(HOUSE - .1, 120, 62, .24, .34);
  breath(RISE - .05, .95, 1, false); thud(THERE + .17, 105, 58, .14, .3); say(477, THERE + .1, .85, 1);
  wind(GLOOM, 1.3, { deep: true, kind: "lowpass", tone: [[0, 420], [.5, 130], [1, 90]], loud: [[.3, .5], [.8, .4]] }); say(477, GAPE - .42, .45, .8);
  breath(GAPE + .02, SHUT - GAPE, 1.5, true); wind(GAPE + .2, SHUT - GAPE - .2, { kind: "highpass", tone: [[0, 2600], [1, 4200]], loud: [[.7, .16], [.95, .08]] });
  thud(SHUT, 96, 40, .5, .8); thud(SHUT + .03, 210, 90, .1, .3); breath(SHUT + .08, 1.1, .5, false);
}

/** Duskull and Dusclops have cards of their own, so here they are quicker. */
export const dusknoir: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [355, 356, 477], net: [56, 64], programs: { home: REST, land: LANDS, noir: JAWS, clops: CLOPS.shader, skull: SKULL.shader, bits: PIECES }, paint, score }, 2.35, 6.9, 1.1);
