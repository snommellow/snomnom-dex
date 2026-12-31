// A model that can be turned around, on a see-through canvas. Only loaded when somebody asks for one (components/Model3D.tsx).
import {
  AnimationMixer, Box3, Color, DirectionalLight, MathUtils, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, Spherical, Vector3, WebGLRenderer,
  type AnimationClip, type Material, type Mesh, type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

const QUIET = /wait|idle|stand/i;
/** Of the moves it can make, standing around, if that keeps it where it is. Gives the room it needs, too. */
function standing(model: Object3D, clips: AnimationClip[]): { mixer: AnimationMixer; box: Box3 } | null {
  // Any other would have it attack, sleep or faint over and over.
  const quiet = clips.filter((c) => c.duration > 0.2 && QUIET.test(c.name)), calmest = (c: AnimationClip) => (/battle|fight/i.test(c.name) ? 1 : 0);
  for (const clip of quiet.sort((a, b) => calmest(a) - calmest(b)).slice(0, 4)) {
    const mixer = new AnimationMixer(model), all = new Box3(), first = new Vector3(), at = new Vector3();
    mixer.clipAction(clip).play();
    let still = true, big = 0;
    for (let i = 0; i < 6 && still; i++) {
      mixer.setTime(clip.duration * i / 6 + 0.01);
      model.updateMatrixWorld(true);
      const box = new Box3().setFromObject(model, true), size = box.getSize(at), longest = Math.max(size.x, size.y, size.z);
      if (i) still = longest < big * 1.6 && longest > big / 1.6 && box.getCenter(at).distanceTo(first) < big * 0.3; else { big = longest; box.getCenter(first); }
      all.union(box);
    }
    if (still && big > 0) return { mixer, box: all };
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
  }
  return null;
}

/** Which part of an arm a bone moves, in the names the different games and makers use: LArm, L_UpperArm, left_arm_01, Left_elbow. */
export function armBone(name: string): { side: "L" | "R"; part: "arm" | "fore" | "hand" } | null {
  const m = name.match(/(?:^|[_\d])([LR])(Arm|ForeArm|Hand)(?![A-Za-z])/) ?? name.match(/(?:^|_)([LR])_(UpperArm|Forearm|Hand)(?![a-z])/i)
    ?? name.match(/^(left|right)_(arm_01|arm_02|hand)(?!.*(?:roll|sub|end))/) ?? name.match(/^(Left|Right)_(arm|elbow)/);
  if (!m) return null;
  const what = m[2].toLowerCase();
  return { side: m[1][0].toUpperCase() as "L" | "R", part: what === "hand" ? "hand" : /fore|elbow|02/.test(what) ? "fore" : "arm" };
}

/** Models come out of the games with their arms straight out to the sides. Lets them hang. */
export function lowerArms(model: Object3D): void {
  model.updateMatrixWorld(true);
  const bones = new Map<string, Object3D>();
  model.traverse((o) => { const b = armBone(o.name); if (b && !bones.has(b.side + b.part)) bones.set(b.side + b.part, o); });
  for (const side of ["L", "R"]) {
    const arm = bones.get(`${side}arm`), next = bones.get(`${side}fore`) ?? bones.get(`${side}hand`);
    if (!arm?.parent || !next) continue;
    const out = next.getWorldPosition(new Vector3()).sub(arm.getWorldPosition(new Vector3())).normalize();
    if (Math.abs(out.x) < 0.8 || Math.abs(out.y) > 0.45) continue;
    const down = new Quaternion().setFromUnitVectors(out, new Vector3(Math.sign(out.x) * 0.55, -0.83, 0.12).normalize());
    const above = arm.parent.getWorldQuaternion(new Quaternion());
    arm.quaternion.premultiply(above.clone().invert().multiply(down).multiply(above));
  }
  model.updateMatrixWorld(true);
}

/** Some were saved see-through all over, which only ghosts are. */
function makeSolid(model: Object3D): void {
  const all = new Set<Material>();
  model.traverse((o) => { for (const m of [(o as Mesh).material ?? []].flat()) all.add(m); });
  if (![...all].every((m) => m.transparent)) return;
  for (const m of all) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0; }
}

/** Stands it the way it will be looked at. Gives what moves it, if it can move, and the box it fits in. */
export function pose({ scene: model, animations }: GLTF): { mixer: AnimationMixer | null; box: Box3 } {
  makeSolid(model);
  // Parts moved by bones aren't where three.js thinks: without this they vanish at the edge of the picture.
  model.traverse((o) => { o.frustumCulled = false; });
  const moves = standing(model, animations);
  if (moves) return moves;
  // The others are held at how they begin: at rest, some of them lie on their face.
  const [clip] = [...animations].sort((a, b) => Number(QUIET.test(b.name)) - Number(QUIET.test(a.name)));
  if (clip) { const held = new AnimationMixer(model); held.clipAction(clip).play(); held.setTime(0.01); }
  lowerArms(model);
  model.updateMatrixWorld(true);
  return { mixer: null, box: new Box3().setFromObject(model, true) };
}

export function light(scene: Scene, renderer: WebGLRenderer): void {
  const maker = new PMREMGenerator(renderer);
  scene.environment = maker.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  maker.dispose();
  const sun = new DirectionalLight(new Color("#fff6e4"), 1.5);
  sun.position.set(2, 4, 5);
  scene.add(sun);
}

export function loader(decoder: string): GLTFLoader {
  return new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(decoder));
}

export interface Stage {
  /** Swings round to this side: 0 is the front. */
  face: (angle: number) => void;
  turn: (by: number) => void;
  dispose: () => void;
}

interface Options {
  url: string;
  decoder: string;
  angle: number;
  calm: boolean;
  /** In bytes: the server doesn't say. */
  weight: number;
  onProgress: (share: number) => void;
  onReady: (by: string | undefined) => void;
  onError: () => void;
  onTurned: () => void;
}

const FIRST = 0.42, TILT = 1.42;

export function stageModel(host: HTMLElement, o: Options): Stage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.01, 100), controls = new OrbitControls(camera, canvas);
  light(scene, renderer);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 1.9;
  // The page still scrolls under a finger that goes up or down.
  canvas.style.touchAction = "pan-y";
  // Dragging it doesn't turn the page of the book.
  for (const kind of ["pointerdown", "mousedown", "touchstart"]) canvas.addEventListener(kind, (e) => e.stopPropagation(), { passive: true });
  let gone = false, mixer: AnimationMixer | null = null, size = new Vector3(1, 1, 1), swing: number | null = null, last = 0, far = 1, sink = 0;
  const round = new Spherical();

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const t = Math.tan(MathUtils.degToRad(camera.fov / 2)), across = Math.hypot(size.x, size.z);
    far = Math.max(size.y / 2 / t, Math.max(size.x, across * 0.86) / 2 / t / camera.aspect) * 1.24 + size.z / 2;
    // Its feet stand in the shadow, an eighth of the way up.
    sink = Math.max(0, 0.375 - size.y / 2 / (2 * far * t)) * h;
    controls.minDistance = far * 0.45;
    controls.maxDistance = far * 1.5;
    camera.near = far / 50;
    camera.far = far * 6;
    camera.updateProjectionMatrix();
    camera.position.sub(controls.target).setLength(far).add(controls.target);
  };
  const azimuth = () => round.setFromVector3(new Vector3().subVectors(camera.position, controls.target)).theta;
  const look = (angle: number) => {
    round.setFromVector3(camera.position.sub(controls.target));
    round.theta = angle;
    camera.position.setFromSpherical(round).add(controls.target);
  };
  const draw = (now: number) => {
    const step = Math.min((now - last) / 1000, 0.1);
    last = now;
    mixer?.update(step);
    if (swing !== null) {
      const left = MathUtils.euclideanModulo(swing - azimuth() + Math.PI, Math.PI * 2) - Math.PI;
      if (Math.abs(left) < 0.01) { look(swing); swing = null; } else look(azimuth() + left * (1 - Math.exp(-step * 7)));
    }
    controls.update();
    // Up close it is in the middle.
    const near = MathUtils.clamp(camera.position.distanceTo(controls.target) / far * 2 - 1, 0, 1);
    camera.setViewOffset(host.clientWidth, host.clientHeight, 0, -sink * near, host.clientWidth, host.clientHeight);
    renderer.render(scene, camera);
  };
  controls.addEventListener("start", () => { swing = null; o.onTurned(); });
  const watch = new ResizeObserver(fit);

  loader(o.decoder).loadAsync(o.url, (e) => { if (!gone) o.onProgress(Math.min(e.loaded / o.weight, 1)); }).then((gltf) => {
    if (gone) return;
    const posed = pose(gltf);
    mixer = posed.mixer;
    size = posed.box.getSize(new Vector3());
    // Everybody the same size on the stage, from Joltik to Wailord.
    const scale = 1 / Math.max(size.x, size.y, size.z);
    gltf.scene.scale.multiplyScalar(scale);
    gltf.scene.position.multiplyScalar(scale);
    size.multiplyScalar(scale);
    controls.target.copy(posed.box.getCenter(new Vector3())).multiplyScalar(scale);
    scene.add(gltf.scene);
    camera.position.setFromSphericalCoords(1, TILT, o.angle + FIRST - (o.calm ? 0 : 0.9)).add(controls.target);
    fit();
    watch.observe(host);
    if (!o.calm) swing = o.angle + FIRST;
    renderer.setAnimationLoop(draw);
    o.onReady((gltf.asset as { extras?: { author?: string } }).extras?.author?.replace(/\s*\(http.*/, ""));
  }).catch(() => { if (!gone) o.onError(); });

  return {
    face(angle) { if (o.calm) look(angle + FIRST); else swing = angle + FIRST; },
    turn(by) { swing = (swing ?? azimuth()) + by; },
    dispose() {
      gone = true;
      watch.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((part) => {
        const { geometry, material } = part as { geometry?: { dispose(): void }; material?: object | object[] };
        geometry?.dispose();
        for (const m of [material ?? []].flat() as Record<string, unknown>[]) {
          for (const value of Object.values(m)) if ((value as { isTexture?: boolean } | null)?.isTexture) (value as { dispose(): void }).dispose();
          (m as { dispose?(): void }).dispose?.();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
