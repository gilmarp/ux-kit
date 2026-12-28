// The email of now in 3D, as water.
// Each app is a small glass tank: its water is the email waiting there. From each tank a white pipe with a white valve goes to the
// batch header, and a low pipe with a red valve goes to the red urgent pipe. Both pipes go into the mail provider, the big glass tank: its water is
// the email of the last 24 hours, and the red line on it is where batch is held. The governor is the white box in front: it carries no
// water, it only sets the white valves, over thin cables, at each reading (a light runs along each cable and the valve turns). A valve
// open wider lets more through (the stem rises), and the clear parts of the pipes show the water going. Batch held: the white valves close,
// the header stops, and only the red pipe keeps going. An app that starts sending comes up out of the floor; one that stops goes down.
// A click on a tank, on the mail provider or on the governor opens its detail in front of the scene.
// Browser only: it is loaded by LiveScene after the page is up.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { nearDailyLimit, perSecond, whole, type MailApp, type MailDetail, type MailHour, type MailPick, type MailRefusals, type MailState } from "./mail"
import { tr as say } from "../lang";

export interface WaterOptions {
  /** An empty element over the canvas, as big as it, for the chips and the lens. */
  labels: HTMLElement;
  /** The last hours of what was clicked, for its detail. Null opens no detail. */
  detail: (pick: MailPick) => MailDetail | null;
  onPick?: (pick: MailPick) => void;
  /** A detail opened (true) or closed (false): the page hides what it puts over the corner where the button to go back is. */
  onFocus?: (open: boolean) => void;
  /** The small scene of a card: no chips, no lens and no details. A click anywhere on it calls onOpen. */
  mini?: boolean;
  onOpen?: () => void;
  /** Parts of the height (top, bottom) and of the width (left) that the drawing leaves free for what the page puts over it. */
  room?: { top: number; bottom: number; left?: number };
  /** No sky and no floor: the page shows through around the scene, and the shadows fall on it. */
  clear?: boolean;
  /** Starts at night. */
  night?: boolean;
}

export interface WaterScene {
  update(state: MailState): void;
  /** Night (true) or day (false), at once. */
  night(on: boolean): void;
  stop(): void;
}

const COLORS = { batch: "#1399e8", urgent: "#e4664b", held: "#d9583e", ink: "var(--bz-ink)", sub: "var(--bz-ink-2)", idle: "#c3c9d4" };
const HUES = ["#c68658", "#5f9e74", "#7b6cc6", "#c25f82", "#d4923e", "#3f9ea6", "#8f9a45", "#a8669e", "#6d86a8", "#b96f4a"];
const MAXB = 10;
const TR = 0.6, TH = 1.05, SP = 1.55; // a small tank: radius, height; the step from one tank to the next
const YB = 0.34, YU = 0.13, ZH = 1.75, ZR = 2.5, XU = 0.52; // batch pipes height, urgent pipes height, the header, the red pipe, the urgent branch beside its tank
const RB = 0.082, RH = 0.11, RU = 0.062, RR = 0.1; // radii: batch branch, header, urgent branch, red pipe
const ZV = 0.9, ZVU = 1.2; // where the valves are on the branches
const BIG_TANK = { w: 2.7, h: 3.7, d: 3.4, z: 1.0 }, FACE = -BIG_TANK.w / 2, XLAST = FACE - 1.3, ZBOX = 4.0;
const FULL = 0.92; // the daily limit fills this part of the big tank
// the light plate under the scene when there is no sky: how far it goes past the last tank, past the provider, behind the provider and in front of the
// governor boxes; the round of its corners; its thickness. The card of a page is small: there the plate stays close to the parts
const PLATE = { left: 1.6, right: 0.9, back: 0.75, front: 0.8, r: 0.9, h: 0.14 };
const PLATE_MINI = { ...PLATE, left: 1.15, right: 0.35, back: 0.35, front: 0.35, r: 0.55 };
const plateBox = (x0: number, mini: boolean) => {
  const m = mini ? PLATE_MINI : PLATE;
  return { xa: x0 - m.left, xb: BIG_TANK.w / 2 + m.right, za: BIG_TANK.z - BIG_TANK.d / 2 - m.back, zb: ZBOX + 0.49 + m.front, r: m.r };
};
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => {
  const t = c01(x);
  return t * t * (3 - 2 * t);
};
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v: string | number) => String(v).replace(/[&<>"']/g, (c) => ESC[c]);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const raw = (hex: string) => new THREE.Color().setHex(parseInt(hex.slice(1), 16), THREE.LinearSRGBColorSpace); // for the shaders: the numbers as written
const LDIR = V(-0.45, 0.85, 0.35).normalize();
const SVGNS = "http://www.w3.org/2000/svg";

type V3 = THREE.Vector3;
type LabelKind = "node" | "item" | "note" | "card" | "tick";
type Align = "center" | "left" | "right";
type VAlign = "center" | "top" | "bottom";
type Trouble = Omit<MailRefusals, "groupId" | "appId">;
const TROUBLE_KEYS = ["triedNow", "lostNow", "lost24", "overNow", "over24", "otherNow", "other24"] as const;
type BasicMesh<G extends THREE.BufferGeometry = THREE.BufferGeometry> = THREE.Mesh<G, THREE.MeshBasicMaterial>;
type ShaderMesh = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

interface Label {
  el: HTMLDivElement;
  kind: LabelKind;
  align: Align;
  vy: VAlign;
  /** Where the chip is in the world, when it has no anchor with an offset. */
  p: V3;
  /** A point on the object (or a list of them), tied to the chip by a thin line. */
  anchor: V3 | V3[] | null;
  /** The step from the anchor to the chip, in em. */
  off: [number, number] | null;
  on: boolean;
  html: string;
  /** A chip of the detail. */
  detail: boolean;
  /** It does not push the other chips away. */
  free: boolean;
  w: number;
  h: number;
  /** The font size w and h were measured at: the chips grow with the drawing, so a new size measures again. */
  fs?: number;
  /** For a chip of the detail: its point, and the point of its anchor, in the detail. */
  local: V3 | null;
  aLocal: V3 | null;
}
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Valve {
  g: THREE.Group;
  wheel: THREE.Group;
  stem: THREE.Mesh;
  collar: BasicMesh;
  open: number;
  from: number;
  to: number;
}
interface Sight {
  mat: THREE.ShaderMaterial;
  phase: number;
  on: number;
  /** the provider refused over the rate: for a moment the water runs back and turns coral. */
  kick: number;
  /** The coral of it, with no motion. */
  calm: number;
  set(a: V3, b: V3): void;
  add(parent: THREE.Object3D): void;
}
interface Gov {
  isGov: true;
  g: THREE.Group;
  lamp: BasicMesh;
  lab: Label;
  hit: THREE.Mesh;
  x: number;
  glands: THREE.Mesh[];
  front: V3;
}
interface Row {
  isGov: false;
  key: string;
  b: MailApp;
  g: THREE.Group;
  hue: string;
  wall: ShaderMesh;
  foot: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  water: THREE.Mesh;
  top: THREE.Mesh;
  topMat: THREE.ShaderMaterial;
  men: THREE.Mesh;
  vb: Valve;
  vu: Valve;
  sb: Sight;
  su: Sight;
  cable: THREE.Mesh;
  spark: BasicMesh;
  curve: THREE.CatmullRomCurve3 | null;
  cableAt: string;
  hit: THREE.Mesh;
  kickAt: number;
  kickThen: number;
  kickNext: Sight | null;
  kickEvery: number;
  lab: Label;
  joinLab: Label;
  /** NaN until it gets its place. */
  x: number;
  xTo: number;
  life: number;
  dir: number;
  born: number;
  hello: boolean;
  level: number;
  levelTo: number;
  rate: { b: number; u: number };
  answerAt: number;
  gov: number;
}
type Hover = Row | Gov | "provider";
interface Fit {
  target: V3;
  dist: number;
  el: number;
  az: number;
}
interface HourTube {
  glass: ShaderMesh;
  wb: THREE.Mesh;
  wo: THREE.Mesh;
  wl: THREE.Mesh;
  wf: THREE.Mesh;
  ring: THREE.Mesh;
  cap: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  hit: THREE.Mesh;
  x: number;
  z: number;
  hb: number;
  ho: number;
  hl: number;
  hf: number;
  tried: number;
  lost: number;
  failed: number;
  h: MailHour;
}
interface RateTube {
  glass: ShaderMesh;
  w: THREE.Mesh;
  wu: THREE.Mesh;
  cap: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  hit: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  spark: THREE.Mesh;
  val: Label;
  x: number;
  z: number;
  key: string;
  row: Row;
  live: boolean;
  tb: number;
  tu: number;
  cb: number;
  cu: number;
  hb: number;
  hu: number;
}
interface TankTwin {
  wU: ShaderMesh;
  wB: THREE.Mesh;
  top: THREE.Mesh;
  topMat: THREE.ShaderMaterial;
  men: THREE.Mesh;
  vb: Valve;
  sb: Sight;
  vu: Valve;
  su: Sight;
}
interface Layer {
  application: string;
  value: number;
  hue: string;
  m: THREE.ShaderMaterial;
  top: THREE.Color;
  deep: THREE.Color;
  y0: number;
  h: number;
}
interface Focus {
  id: string;
  what: "tank" | "provider" | "gov";
  /** For a governor: its place in govs. */
  gi: number;
  key: string | null;
  row: Row | null;
  d: MailDetail | null;
  chartTitle: string;
  /** The detail: its twin and its rack, on the floor in front of the scene. */
  det: THREE.Group;
  t: THREE.Group;
  labs: Label[];
  title: Label;
  tip: Label;
  dir: number;
  k: number;
  e: number;
  hoverTube: number | null;
  cam: Fit | null;
  top: number;
  x0: number;
  x1: number;
  z1: number;
  rack0: number;
  barH: number;
  tube: number;
  hourTubes: HourTube[];
  rateTubes: RateTube[];
  tank?: TankTwin;
  provTop?: THREE.ShaderMaterial;
  layers?: Layer[];
  lamp?: BasicMesh;
  S: number;
  uLab?: Label;
  bLab?: Label;
  wLab?: Label;
  rLab?: Label;
  gU?: Label;
  gL?: Label;
  card?: Label;
  /** The rack of the governor and its words, made again when a new app asks it. */
  rack?: THREE.Group;
  rackLabs?: Label[];
}

/* ---------- glass and water: small shaders, clear in the middle and seen at the edges ---------- */
const VERT = `#include <fog_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vY;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vY = position.y;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
// the shaders go into the haze far away like the rest of the scene (the haze closes in behind a detail when it is open)
const fogged = (u: Record<string, THREE.IUniform>) => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u });
const FRAG = (pars: string, body: string) => `#include <fog_pars_fragment>\n${pars}\nvoid main() {\n${body}\n#include <fog_fragment>\n}`;
function glassMat(o: { tint?: string; edgeC?: string; base?: number; edge?: number } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: fogged({ tint: { value: raw(o.tint || "#e9f1f6") }, edgeC: { value: raw(o.edgeC || "#6a8ba4") }, base: { value: o.base ?? 0.05 }, edge: { value: o.edge ?? 0.8 }, ldir: { value: LDIR } }),
    vertexShader: VERT,
    fragmentShader: FRAG(
      `uniform vec3 tint; uniform vec3 edgeC; uniform float base; uniform float edge; uniform vec3 ldir; varying vec3 vN; varying vec3 vW;`,
      `vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
        float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6), s = pow(max(dot(reflect(-v, n), ldir), 0.0), 90.0);
        vec3 c = mix(tint, edgeC, f) + s; gl_FragColor = vec4(c, clamp(base + edge * f + s * 0.7, 0.0, 1.0));`
    ),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
}
function waterMat(o: { top?: string; deep?: string; edgeC?: string; alpha?: number } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: fogged({ top: { value: raw(o.top || "#7dbbe8") }, deep: { value: raw(o.deep || "#3f8cd0") }, edgeC: { value: raw(o.edgeC || "#2468a8") }, alpha: { value: o.alpha ?? 0.88 }, ldir: { value: LDIR } }),
    vertexShader: VERT,
    fragmentShader: FRAG(
      `uniform vec3 top; uniform vec3 deep; uniform vec3 edgeC; uniform float alpha; uniform vec3 ldir; varying vec3 vN; varying vec3 vW; varying float vY;`,
      `vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); float f = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 2.0);
        vec3 c = mix(deep, top, smoothstep(0.15, 1.0, vY)); c = mix(c, edgeC, f * 0.45); c = mix(c, top * 1.08, smoothstep(0.9, 1.0, vY) * 0.6);
        float s = pow(max(dot(reflect(-v, n), ldir), 0.0), 60.0) * 0.5; gl_FragColor = vec4(c + s, alpha + f * 0.12);`
    ),
    transparent: true,
    depthWrite: false,
    fog: true,
  });
}
// the top of the water: light, with small rings when it is moving
function surfaceMat() {
  return new THREE.ShaderMaterial({
    uniforms: fogged({ c0: { value: raw("#a9d6f3") }, c1: { value: raw("#86c1ea") }, t: { value: 0 }, stir: { value: 0 } }),
    vertexShader: VERT,
    fragmentShader: FRAG(
      `uniform vec3 c0; uniform vec3 c1; uniform float t; uniform float stir; varying vec2 vUv;`,
      `float d = length(vUv - 0.5) * 2.0; vec3 c = mix(c0, c1, smoothstep(0.2, 1.0, d) * 0.55);
        c *= 1.0 + 0.025 * stir * sin(t * 1.7 + d * 3.0); gl_FragColor = vec4(c, 0.92);`
    ),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
}
// the water seen in a clear part of a pipe: bands that run when it flows, still when it does not; coral for a moment when the provider refuses
function flowMat() {
  return new THREE.ShaderMaterial({
    uniforms: fogged({ phase: { value: 0 }, on: { value: 0 }, len: { value: 1 }, hot: { value: 0 }, deep: { value: raw("#3f8fcf") }, light: { value: raw("#aee0fb") }, hotDeep: { value: raw("#c9533b") }, hotLight: { value: raw("#f7b9a8") } }),
    vertexShader: VERT,
    fragmentShader: FRAG(
      `uniform float phase; uniform float on; uniform float len; uniform float hot; uniform vec3 deep; uniform vec3 light; uniform vec3 hotDeep; uniform vec3 hotLight; varying vec2 vUv;`,
      `float y = vUv.y * len * 4.0 - phase; float s = 0.55 * (0.5 + 0.5 * sin(y * 6.2832)) + 0.45 * (0.5 + 0.5 * sin(y * 15.7 + 1.3));
        float k = 0.18 + on * (0.25 + 0.55 * s); float side = 0.8 + 0.2 * sin(vUv.x * 6.2832); gl_FragColor = vec4(mix(mix(deep, hotDeep, hot), mix(light, hotLight, hot), k) * side, 1.0);`
    ),
    fog: true,
  });
}
// a soft round texture: a puddle, the blue shadow of a tank
function radial(stops: [number, string][], from = 6) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, from, 64, 64, 64);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mountWater(canvas: HTMLCanvasElement, opts: WaterOptions): WaterScene {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listen = new AbortController();
  const mini = opts.mini === true;
  // a card is low: there the tank of the provider is lower too, its level is a part of the daily limit, so it reads the same
  const BIG = mini ? { ...BIG_TANK, h: BIG_TANK.h * 0.55 } : BIG_TANK;

  /* ---------- renderer, the studio, the light ---------- */
  const clear = opts.clear === true;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: clear });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(), GROUND = "#e2e5e9";
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
  const sky = (() => {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 256;
    const g = c.getContext("2d")!, gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#d3d7dd");
    gr.addColorStop(0.55, "#dcdfe3");
    gr.addColorStop(1, "#e2e4e8");
    g.fillStyle = gr;
    g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const fog = new THREE.Fog(GROUND, 45, 120);
  scene.background = clear ? null : sky;
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 1200);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xaeb6c2, 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-14, 22, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 10;
  sun.shadow.blurSamples = 20;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  scene.add(sun);

  const plastic = (color: string, r = 0.42) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0, envMapIntensity: 0.32 });
  const glow = (color: string, k = 1.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
  const PIPE = plastic("#f4f5f7", 0.38), FIT = plastic("#e6e8ec", 0.45), RED = plastic("#e2735b", 0.45), DARK = plastic("#2a3247", 0.5), STEEL = plastic("#c9ced6", 0.3), CABLE = plastic("#a9afb9", 0.6);
  const shadowed = <T extends THREE.Mesh>(m: T): T => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const rbox = (w: number, h: number, d: number, r: number, material: THREE.Material) => shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, Math.min(w, h, d) / 2.2)), material));
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 28), HEX = new THREE.CylinderGeometry(1, 1, 1, 6), Y = V(0, 1, 0), tmp = V(0, 0, 0);
  // a cylinder from a to b: pipes, fittings, glass; it can be placed again later (the header grows and shrinks)
  function setRod<T extends THREE.Object3D>(m: T, a: V3, b: V3, r: number): T {
    tmp.subVectors(b, a);
    const len = tmp.length() || 1e-4;
    m.position.copy(a).addScaledVector(tmp, 0.5);
    m.quaternion.setFromUnitVectors(Y, tmp.normalize());
    m.scale.set(r, len, r);
    return m;
  }
  const rod = (a: V3, b: V3, r: number, mat: THREE.Material, geo: THREE.BufferGeometry = CYL) => setRod(shadowed(new THREE.Mesh(geo, mat)), a, b, r);
  const sleeve = (p: V3, axis: V3, r: number, len: number, mat: THREE.Material = FIT) => rod(p.clone().addScaledVector(axis, -len / 2), p.clone().addScaledVector(axis, len / 2), r, mat);
  const AX = V(1, 0, 0), AZ = V(0, 0, 1);

  // with no sky: a light plate under the scene, so the shadows show on a dark page too. Around it the floor shows only the shadows, and under
  // both a floor that is not seen still hides what comes up out of it
  const floorMat = () => new THREE.MeshStandardMaterial({ color: GROUND, roughness: 0.8, metalness: 0, envMapIntensity: 0.1 });
  const floorGeo = new THREE.CircleGeometry(700, 128);
  const floor = new THREE.Mesh(floorGeo, clear ? new THREE.ShadowMaterial({ opacity: 0.12 }) : floorMat());
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const plateTop = floorMat(), plateSide = new THREE.MeshStandardMaterial({ color: "#cfd4db", roughness: 0.8, metalness: 0, envMapIntensity: 0.1 });
  const plate = new THREE.Mesh(new THREE.BufferGeometry(), [plateTop, plateSide]);
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = -PLATE.h;
  plate.castShadow = plate.receiveShadow = true;
  if (clear) {
    floor.position.y = -PLATE.h;
    const hides = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial({ colorWrite: false }));
    hides.rotation.x = -Math.PI / 2;
    hides.position.y = -PLATE.h;
    hides.renderOrder = -1;
    scene.add(hides, plate);
  }
  // the plate follows the row of tanks: from past the ends of the pipes at the left to past the provider at the right, from behind the tanks to in
  // front of the governor boxes. Its shape is drawn in x and -z and stands up in y
  let plateAt = NaN;
  function placePlate(x0: number) {
    if (!clear || Math.abs(x0 - plateAt) < 0.01) return;
    plateAt = x0;
    const { xa, xb, za, zb, r } = plateBox(x0, mini), s = new THREE.Shape();
    s.moveTo(xa + r, -zb);
    s.lineTo(xb - r, -zb);
    s.quadraticCurveTo(xb, -zb, xb, -zb + r);
    s.lineTo(xb, -za - r);
    s.quadraticCurveTo(xb, -za, xb - r, -za);
    s.lineTo(xa + r, -za);
    s.quadraticCurveTo(xa, -za, xa, -za - r);
    s.lineTo(xa, -zb + r);
    s.quadraticCurveTo(xa, -zb, xa + r, -zb);
    plate.geometry.dispose();
    plate.geometry = new THREE.ExtrudeGeometry(s, { depth: PLATE.h, bevelEnabled: false, curveSegments: 12 });
  }

  /* ---------- labels: chips over the canvas. A chip sits in free space near its object, and a thin line with a dot on the end ties it to
     the object, so no chip covers the drawing ---------- */
  const labRoot = opts.labels;
  Object.assign(labRoot.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
  const svg = document.createElementNS(SVGNS, "svg");
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" });
  labRoot.prepend(svg);
  const labs: Label[] = [], wires: { ln: SVGLineElement; c: SVGCircleElement }[] = [];
  let focus: Focus | null = null, focusK = 0, focusE = 0, pendingOpen: Hover | null = null; // the detail that is open, see below
  // kind: 'node' (dark chip: the provider, the governor, the title of a detail), 'item' (white card with a color bar: a tank), 'note' (small white chip),
  // and in the detail 'card' (the totals of 24 hours) and 'tick' (plain small text under the tubes)
  function label(kind: LabelKind, align: Align = "center", vy: VAlign = "center"): Label {
    const el = document.createElement("div");
    Object.assign(el.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", opacity: "0", transition: "opacity .3s" });
    if (kind === "node") Object.assign(el.style, { background: "var(--bz-digit)", color: "#fff", borderRadius: "999px", padding: ".42em .95em .42em .8em", boxShadow: "0 10px 26px rgba(8,12,24,.22)" });
    if (kind === "item") Object.assign(el.style, { background: "var(--bz-paper)", color: COLORS.ink, borderRadius: ".75em", padding: ".42em .75em .42em .6em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.09)" });
    if (kind === "note") Object.assign(el.style, { background: "var(--bz-paper)", color: COLORS.ink, borderRadius: "1em", padding: ".3em .8em", border: "1px solid var(--bz-line)", fontWeight: "600" });
    if (kind === "card") Object.assign(el.style, { background: "var(--bz-paper)", color: COLORS.ink, borderRadius: ".9em", padding: ".65em .95em .7em", border: "1px solid var(--bz-line)", boxShadow: "0 10px 26px rgba(28,36,61,.1)" });
    if (kind === "tick") Object.assign(el.style, { color: COLORS.sub, fontSize: ".86em", fontWeight: "500" });
    labRoot.appendChild(el);
    const l: Label = { el, kind, align, vy, p: V(0, 0, 0), anchor: null, off: null, on: false, html: "", detail: false, free: false, w: 0, h: 0, local: null, aLocal: null };
    labs.push(l);
    return l;
  }
  function dropLabel(l: Label) {
    l.el.remove();
    const i = labs.indexOf(l);
    if (i >= 0) labs.splice(i, 1);
  }
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = say("← All the email", "← Todo o e-mail");
  Object.assign(closeBtn.style, { position: "absolute", top: "12px", left: "12px", pointerEvents: "auto", display: "none", fontFamily: "inherit", fontSize: "1em", fontWeight: "600", color: COLORS.ink, background: "var(--bz-paper)", border: "1px solid var(--bz-line)", borderRadius: "999px", padding: ".5em 1.05em", cursor: "pointer", boxShadow: "0 6px 18px rgba(28,36,61,.1)", transition: "opacity .3s", opacity: "0" });
  closeBtn.addEventListener("click", () => closeFocus());
  labRoot.appendChild(closeBtn);
  const setHtml = (l: Label, html: string) => {
    if (l.html !== html) {
      l.html = html;
      l.el.innerHTML = html;
      l.w = l.h = 0;
    }
  };
  const dot = (c: string, square = false) => `<i style="display:inline-block;width:.62em;height:.62em;border-radius:${square ? ".18em" : "50%"};background:${c};margin-right:.5em;vertical-align:.04em"></i>`;
  const sub = (t: string) => `<span style="color:${COLORS.sub};font-weight:500">${t}</span>`;
  function wire(i: number) {
    while (wires.length <= i) {
      const ln = document.createElementNS(SVGNS, "line"), c = document.createElementNS(SVGNS, "circle");
      ln.style.stroke = COLORS.ink;
      ln.setAttribute("stroke-width", "1");
      ln.setAttribute("stroke-opacity", ".42");
      c.setAttribute("r", "3.2");
      c.style.fill = COLORS.ink;
      c.style.stroke = "var(--bz-paper)";
      c.setAttribute("stroke-width", "1.6");
      svg.append(ln, c);
      wires.push({ ln, c });
    }
    return wires[i];
  }
  const proj = V(0, 0, 0);
  const toScreen = (p: V3, w: number, h: number): [number, number] | null => {
    proj.copy(p).project(camera);
    return proj.z < 1 ? [(proj.x * 0.5 + 0.5) * w, (-proj.y * 0.5 + 0.5) * h] : null;
  };
  function placeLabels(w: number, h: number) {
    const fs = Math.max(10, Math.min(14, w / 92));
    labRoot.style.fontSize = `${fs}px`;
    // the lens and its words stay while there is something refused to show: the chips are put around them
    const lensRects: Rect[] = lens.on ? lens.rects.map((p) => ({ ...p })) : [];
    const placed: Rect[] = [...lensRects];
    let nw = 0;
    for (const l of labs) {
      // the labels of the whole scene go away while a detail is open; the labels of the detail come once it is up
      const show = l.on && (l.detail ? focusE > 0.35 : focusK < 0.02);
      if (!show) {
        l.el.style.opacity = "0";
        continue;
      }
      if (l.fs !== fs) {
        l.fs = fs;
        l.w = l.h = 0;
      }
      const lw = l.w || (l.w = l.el.offsetWidth), lh = l.h || (l.h = l.el.offsetHeight);
      const anchors = !l.anchor ? [] : Array.isArray(l.anchor) ? l.anchor : [l.anchor];
      const dots = anchors.map((a) => toScreen(a, w, h)).filter((q): q is [number, number] => q !== null);
      let [x, y] = l.off && dots.length ? [dots[0][0] + l.off[0] * fs, dots[0][1] + l.off[1] * fs] : toScreen(l.p, w, h) || [-999, -999];
      if (l.align === "right") x -= lw / 2;
      else if (l.align === "left") x += lw / 2;
      if (l.vy === "bottom") y -= lh / 2;
      else if (l.vy === "top") y += lh / 2;
      // a chip on another goes up; a chip on the lens or its words goes up or down, the nearer way that stays in the frame
      if (!l.free)
        for (let n = 0; n < 3; n++)
          for (const p of placed) {
            if (Math.abs(x - p.x) >= (lw + p.w) / 2 + 4 || Math.abs(y - p.y) >= (lh + p.h) / 2 + 3) continue;
            const up = p.y - (lh + p.h) / 2 - 4, down = p.y + (lh + p.h) / 2 + 4;
            y = lensRects.includes(p) && down - y < y - up && down + lh / 2 <= h - 6 ? down : up;
          }
      // always all in the frame
      x = Math.max(lw / 2 + 6, Math.min(w - lw / 2 - 6, x));
      y = Math.max(lh / 2 + 6, Math.min(h - lh / 2 - 6, y));
      if (!l.free) placed.push({ x, y, w: lw, h: lh });
      // a chip that is still under the lens or its words goes away
      const underLens = lens.on && lens.rects.some((p) => Math.abs(x - p.x) < (lw + p.w) / 2 && Math.abs(y - p.y) < (lh + p.h) / 2);
      const o = underLens ? "0" : String(l.detail ? c01((focusE - 0.35) / 0.35) : 1);
      l.el.style.opacity = o;
      l.el.style.transform = `translate(${(x - lw / 2).toFixed(1)}px, ${(y - lh / 2).toFixed(1)}px)`;
      // the line goes from the dot on the object into the middle of the side of the chip it faces: beside the chip, the middle of
      // its height; above or below it, the top or the bottom away from the round ends
      for (const [ax, ay] of dots) {
        const beside = ax < x - lw / 2 || ax > x + lw / 2, r = Math.min(lh / 2, lw / 2);
        const ex = beside ? (ax < x ? x - lw / 2 : x + lw / 2) : Math.max(x - lw / 2 + r, Math.min(x + lw / 2 - r, ax));
        const ey = beside ? y : ay < y ? y - lh / 2 : y + lh / 2;
        const W = wire(nw++);
        W.ln.setAttribute("x1", ax.toFixed(1));
        W.ln.setAttribute("y1", ay.toFixed(1));
        W.ln.setAttribute("x2", ex.toFixed(1));
        W.ln.setAttribute("y2", ey.toFixed(1));
        W.c.setAttribute("cx", ax.toFixed(1));
        W.c.setAttribute("cy", ay.toFixed(1));
        W.ln.style.display = W.c.style.display = "";
        W.ln.style.opacity = W.c.style.opacity = o;
      }
    }
    for (let i = nw; i < wires.length; i++) wires[i].ln.style.display = wires[i].c.style.display = "none";
  }

  /* ---------- pieces: a valve with a handwheel, a clear part of a pipe ---------- */
  const GRAYBOX = plastic("#9aa1ab", 0.55);
  function makeValve(red: boolean, withActuator: boolean): Valve {
    const g = new THREE.Group(), body = red ? RED : FIT, trim = red ? plastic("#c95a44", 0.5) : FIT;
    g.add(rod(V(0, 0, -0.15), V(0, 0, 0.15), 0.092, body));
    g.add(shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), body)));
    for (const z of [-0.16, 0.16]) g.add(rod(V(0, 0, z - 0.045), V(0, 0, z + 0.045), 0.122, trim, HEX));
    g.add(rod(V(0, 0.05, 0), V(0, 0.16, 0), 0.068, body), rod(V(0, 0.16, 0), V(0, 0.19, 0), 0.085, trim), rod(V(0, 0.19, 0), V(0, 0.25, 0), 0.05, body), rod(V(0, 0.25, 0), V(0, 0.28, 0), 0.036, FIT, HEX));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 10, 40), glow("#c3c9d4", 1));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.175;
    g.add(collar);
    const stem = rod(V(0, 0.28, 0), V(0, 0.36, 0), 0.016, STEEL);
    g.add(stem);
    const wheel = new THREE.Group();
    g.add(wheel);
    const wm = red ? RED : plastic("#f4f5f7", 0.4);
    const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 12, 40), wm));
    rim.rotation.x = Math.PI / 2;
    wheel.add(rim);
    for (let k = 0; k < 3; k++) {
      const spoke = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.018, 0.022), wm)), a = (k * Math.PI * 2) / 3;
      spoke.position.set(Math.cos(a) * 0.0625, 0, Math.sin(a) * 0.0625);
      spoke.rotation.y = -a;
      wheel.add(spoke);
    }
    wheel.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16), wm)));
    if (withActuator) {
      const a = rbox(0.1, 0.13, 0.12, 0.018, GRAYBOX);
      a.position.set(-0.115, 0.2, 0);
      g.add(a, rod(V(-0.165, 0.17, 0), V(-0.19, 0.17, 0), 0.016, plastic("#7d848f")));
    }
    return { g, wheel, stem, collar, open: 0, from: 0, to: 0 };
  }
  // the wheel goes up with the stem as the valve opens: all the way down is closed, all the way up is the whole rate
  function setValve(v: Valve, open: number) {
    v.open = open;
    v.wheel.position.y = 0.36 + 0.18 * open;
    setRod(v.stem, V(0, 0.27, 0), V(0, v.wheel.position.y + 0.02, 0), 0.016);
  }
  function makeSight(r: number): Sight {
    const glass = new THREE.Mesh(CYL, glassMat({ base: 0.08, edge: 0.7 }));
    glass.renderOrder = 3;
    const mat = flowMat(), water = new THREE.Mesh(CYL, mat), c0 = shadowed(new THREE.Mesh(CYL, FIT)), c1 = shadowed(new THREE.Mesh(CYL, FIT));
    return {
      mat,
      phase: 0,
      on: 0,
      kick: 0,
      calm: 0,
      set(a, b) {
        setRod(glass, a, b, r * 1.12);
        setRod(water, a, b, r * 0.86);
        tmp.subVectors(b, a);
        const len = tmp.length(), d = tmp.normalize().clone();
        setRod(c0, a.clone().addScaledVector(d, -0.05), a.clone().addScaledVector(d, 0.04), r * 1.32);
        setRod(c1, b.clone().addScaledVector(d, -0.04), b.clone().addScaledVector(d, 0.05), r * 1.32);
        mat.uniforms.len.value = len;
      },
      add(parent) {
        parent.add(glass, water, c0, c1);
      },
    };
  }
  function runSight(s: Sight, dt: number, rate: number) {
    const on = rate > 0 ? 1 : 0;
    s.on += (on - s.on) * Math.min(1, dt * 2.5);
    s.kick = Math.max(0, s.kick - dt / 0.9);
    const back = s.kick > 0 ? Math.sin(Math.PI * (1 - s.kick)) : 0;
    if (!still) s.phase += dt * (0.5 + 0.32 * rate) * s.on * (1 - 2.6 * back);
    s.mat.uniforms.on.value = s.on;
    s.mat.uniforms.phase.value = s.phase;
    s.mat.uniforms.hot.value = Math.max(back, s.calm);
  }

  /* ---------- the mail provider: the big glass tank, the email of the last 24 hours as water, the red line where batch is held ---------- */
  const big = new THREE.Group();
  big.position.set(0, 0, BIG.z);
  scene.add(big);
  const bigGlass = new THREE.Mesh(new THREE.BoxGeometry(BIG.w, BIG.h, BIG.d), glassMat({ base: 0.05, edge: 0.4 }));
  bigGlass.position.y = BIG.h / 2;
  bigGlass.renderOrder = 3;
  big.add(bigGlass);
  const provHit = new THREE.Mesh(new THREE.BoxGeometry(BIG.w + 0.2, BIG.h + 0.3, BIG.d + 0.2), new THREE.MeshBasicMaterial({ visible: false }));
  provHit.position.y = BIG.h / 2;
  big.add(provHit);
  const NONE = new THREE.MeshBasicMaterial({ visible: false }), baseGlass = glassMat({ base: 0.32, edge: 0.4, tint: "#d3e5f0" });
  // no top and bottom faces: the flat fans of two clear faces on top of each other draw streaks
  const bigBase = new THREE.Mesh(new THREE.BoxGeometry(BIG.w, 0.1, BIG.d), [baseGlass, baseGlass, NONE, NONE, baseGlass, baseGlass]);
  bigBase.position.y = 0.05;
  bigBase.renderOrder = 3;
  big.add(bigBase);
  const edgeMat = new THREE.MeshStandardMaterial({ color: "#41708f", roughness: 0.35, metalness: 0, transparent: true, opacity: 0.88, envMapIntensity: 0.5 }), E = 0.03;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(E, BIG.h, E), edgeMat);
      m.position.set((sx * BIG.w) / 2, BIG.h / 2, (sz * BIG.d) / 2);
      big.add(m);
    }
  for (const y of [0.002, 0.1, BIG.h])
    for (const s of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(BIG.w, E, E), edgeMat);
      a.position.set(0, y, (s * BIG.d) / 2);
      const b = new THREE.Mesh(new THREE.BoxGeometry(E, E, BIG.d), edgeMat);
      b.position.set((s * BIG.w) / 2, y, 0);
      big.add(a, b);
    }
  const IN = 0.04, bigWM = waterMat({ alpha: 0.78 });
  const bigWater = new THREE.Mesh(new THREE.BoxGeometry(BIG.w - 2 * IN, 1, BIG.d - 2 * IN).translate(0, 0.5, 0), [bigWM, bigWM, NONE, NONE, bigWM, bigWM]);
  bigWater.position.y = 0.1;
  bigWater.renderOrder = 1;
  bigWater.castShadow = true;
  big.add(bigWater);
  const bigFloor = new THREE.Mesh(new THREE.PlaneGeometry(BIG.w - 2 * IN, BIG.d - 2 * IN), new THREE.MeshBasicMaterial({ color: "#4f97d2", transparent: true, opacity: 0.55, depthWrite: false }));
  bigFloor.rotation.x = -Math.PI / 2;
  bigFloor.position.y = 0.1;
  bigFloor.renderOrder = 0;
  big.add(bigFloor);
  const bigTopMat = surfaceMat(), bigTop = new THREE.Mesh(new THREE.PlaneGeometry(BIG.w - 2 * IN, BIG.d - 2 * IN), bigTopMat);
  bigTop.rotation.x = -Math.PI / 2;
  bigTop.renderOrder = 2;
  big.add(bigTop);
  const lineMat = glow(COLORS.urgent, 1.0), redLine = new THREE.Group();
  big.add(redLine);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(BIG.w + 0.03, 0.045, 0.02), lineMat);
    a.position.z = (s * (BIG.d + 0.03)) / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, BIG.d + 0.03), lineMat);
    b.position.x = (s * (BIG.w + 0.03)) / 2;
    redLine.add(a, b);
  }
  const INNER = BIG.h - 0.2, levelY = (used: number, lim: number) => 0.1 + INNER * FULL * c01(used / lim);
  // where the two pipes go in: a flange outside, a short nozzle inside
  for (const [y, z, r] of [[YB, ZH, RH], [YU, ZR, RR]]) scene.add(sleeve(V(FACE - 0.03, y, z), AX, r * 1.55, 0.07), rod(V(FACE, y, z), V(FACE + 0.2, y, z), r * 0.95, FIT));

  /* ---------- the header and the red pipe: they grow to the left as tanks are added ---------- */
  const header = shadowed(new THREE.Mesh(CYL, PIPE)), headerCap = shadowed(new THREE.Mesh(CYL, FIT)), headerEnd = shadowed(new THREE.Mesh(CYL, PIPE));
  const redPipe = shadowed(new THREE.Mesh(CYL, RED)), redCap = shadowed(new THREE.Mesh(CYL, plastic("#c95a44"))), redEnd = shadowed(new THREE.Mesh(CYL, RED));
  scene.add(header, headerCap, headerEnd, redPipe, redCap, redEnd);
  const headSight = makeSight(RH), redSight = makeSight(RR);
  headSight.add(scene);
  redSight.add(scene);
  headSight.set(V(FACE - 0.62, YB, ZH), V(FACE - 0.18, YB, ZH));
  redSight.set(V(FACE - 0.62, YU, ZR), V(FACE - 0.18, YU, ZR));
  setRod(headerEnd, V(FACE - 0.18, YB, ZH), V(FACE, YB, ZH), RH);
  setRod(redEnd, V(FACE - 0.18, YU, ZR), V(FACE, YU, ZR), RR);
  let xHead = XLAST;
  function placeMains(x0: number) {
    xHead = x0;
    setRod(header, V(x0 - 0.3, YB, ZH), V(FACE - 0.62, YB, ZH), RH);
    setRod(headerCap, V(x0 - 0.36, YB, ZH), V(x0 - 0.26, YB, ZH), RH * 1.3);
    setRod(redPipe, V(x0 - 0.9, YU, ZR), V(FACE - 0.62, YU, ZR), RR);
    setRod(redCap, V(x0 - 0.96, YU, ZR), V(x0 - 0.86, YU, ZR), RR * 1.3);
  }
  placeMains(XLAST);
  placePlate(XLAST);

  /* ---------- what the provider refused. Over the rate: each refusal is tried again (the water runs back for a moment in the clear parts), and an
     email refused in every try goes out by a drain on the side of the header, into a coral puddle. Over the daily quota: the provider takes no
     more, the water goes out by the overflow of the big tank, at the line of the daily limit, into a tray. Drawn only when there is
     something to show ---------- */
  const LOSTC = "#e4664b", TRIM = plastic("#c95a44", 0.5);
  const puddleTex = radial([[0, "rgba(214,92,64,0.78)"], [0.6, "rgba(226,110,82,0.52)"], [0.85, "rgba(232,130,104,0.2)"], [1, "rgba(232,130,104,0)"]]);
  const DX = FACE - 0.12, DZ = ZR + 0.42, DY = YB - 0.09, drain = new THREE.Group();
  drain.visible = false;
  scene.add(drain);
  const drainPath = new THREE.CurvePath<V3>();
  drainPath.add(new THREE.LineCurve3(V(DX, YB, ZH + RH - 0.01), V(DX, YB, DZ - 0.09)));
  drainPath.add(new THREE.QuadraticBezierCurve3(V(DX, YB, DZ - 0.09), V(DX, YB, DZ), V(DX, DY, DZ)));
  drain.add(sleeve(V(DX, YB, ZH), AX, RH * 1.32, 0.1), shadowed(new THREE.Mesh(new THREE.TubeGeometry(drainPath, 40, 0.03, 12, false), PIPE)), rod(V(DX, DY - 0.02, DZ), V(DX, DY + 0.01, DZ), 0.04, TRIM));
  const grate = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), plastic("#6b7280", 0.6));
  grate.rotation.x = -Math.PI / 2;
  grate.position.set(DX, 0.007, DZ);
  drain.add(grate);
  for (const dz of [-0.05, 0, 0.05]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.004, 0.018), DARK);
    slot.position.set(DX, 0.01, DZ + dz);
    drain.add(slot);
  }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ map: puddleTex, transparent: true, depthWrite: false, toneMapped: false }));
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(DX, 0.004, DZ);
  puddle.renderOrder = 0;
  drain.add(puddle);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(LOSTC).multiplyScalar(1.1), toneMapped: false }));
  drip.scale.y = 1.35;
  drip.visible = false;
  drain.add(drip);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: LOSTC, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(DX, 0.012, DZ);
  drain.add(ripple);
  let dripAt = -9;
  const OY = levelY(1, 1), OX = BIG.w / 2 - 0.55, OZ = BIG.z + BIG.d / 2, overflow = new THREE.Group();
  overflow.visible = false;
  scene.add(overflow);
  const spoutPath = new THREE.CurvePath<V3>();
  spoutPath.add(new THREE.LineCurve3(V(OX, OY, OZ), V(OX, OY, OZ + 0.2)));
  spoutPath.add(new THREE.QuadraticBezierCurve3(V(OX, OY, OZ + 0.2), V(OX, OY, OZ + 0.32), V(OX, OY - 0.12, OZ + 0.32)));
  overflow.add(sleeve(V(OX, OY, OZ + 0.02), AZ, 0.1, 0.05), shadowed(new THREE.Mesh(new THREE.TubeGeometry(spoutPath, 30, 0.055, 14, false), PIPE)), rod(V(OX, OY - 0.15, OZ + 0.32), V(OX, OY - 0.11, OZ + 0.32), 0.068, TRIM));
  const streamMat = flowMat();
  streamMat.uniforms.on.value = 1;
  streamMat.uniforms.hot.value = 0.85;
  const stream = new THREE.Mesh(CYL, streamMat);
  setRod(stream, V(OX, 0.06, OZ + 0.32), V(OX, OY - 0.14, OZ + 0.32), 0.026);
  streamMat.uniforms.len.value = OY - 0.2;
  overflow.add(stream);
  const tray = new THREE.Group();
  tray.position.set(OX, 0, OZ + 0.32);
  overflow.add(tray);
  const trayFloor = rbox(0.7, 0.03, 0.5, 0.012, FIT);
  trayFloor.position.y = 0.015;
  tray.add(trayFloor);
  for (const [w, d, x, z] of [[0.7, 0.03, 0, 0.235], [0.7, 0.03, 0, -0.235], [0.03, 0.5, 0.335, 0], [0.03, 0.5, -0.335, 0]]) {
    const m = rbox(w, 0.1, d, 0.01, FIT);
    m.position.set(x, 0.05, z);
    tray.add(m);
  }
  const trayWater = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.44), new THREE.MeshBasicMaterial({ color: "#e98a71", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  trayWater.rotation.x = -Math.PI / 2;
  tray.add(trayWater);
  /* ---------- what the provider refused for another reason (a bad address, a message it does not take, a failed connection): not about the quota. A filter
     on the header, just before the provider, with a clear bowl under it at an angle: the email of the last 24 hours stays in the bowl as grey dirt, more of
     it for more email. Drawn only when there is something to show ---------- */
  const SX = (XLAST + FACE - 0.62) / 2 + 0.05, SD = V(0, -0.55, 0.835).normalize(), S0 = V(SX, YB, ZH), S1 = S0.clone().addScaledVector(SD, 0.2), S2 = S1.clone().addScaledVector(SD, 0.25), SBOWL = 0.25;
  const strainer = new THREE.Group();
  strainer.visible = false;
  scene.add(strainer);
  strainer.add(
    sleeve(S0, AX, RH * 1.38, 0.3),
    rod(S0, S1, 0.062, FIT),
    rod(S1.clone().addScaledVector(SD, -0.025), S1.clone().addScaledVector(SD, 0.02), 0.1, FIT, HEX),
    rod(S2.clone().addScaledVector(SD, -0.01), S2.clone().addScaledVector(SD, 0.035), 0.098, FIT),
    rod(S2.clone().addScaledVector(SD, 0.035), S2.clone().addScaledVector(SD, 0.07), 0.05, FIT, HEX)
  );
  const bowl = new THREE.Mesh(CYL, glassMat({ base: 0.12, edge: 0.75 }));
  setRod(bowl, S1, S2, 0.086);
  bowl.renderOrder = 3;
  strainer.add(bowl);
  const dirt = new THREE.Mesh(CYL, waterMat({ top: "#c2c6cd", deep: "#7f858f", edgeC: "#5f6570", alpha: 0.94 }));
  dirt.renderOrder = 1;
  strainer.add(dirt);
  const speck = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), plastic("#7f858f", 0.7));
  speck.visible = false;
  strainer.add(speck);
  let speckAt = -9, dirtLen = 0.05;

  /* ---------- the bubbles in the big tank: the email that comes in ---------- */
  const MAXBUB = 200;
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), MAXBUB);
  bubbles.renderOrder = 2;
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const bub: { x: number; y: number; z: number; vx: number; vy: number; r: number; w: number }[] = [];
  const bubAcc = [0, 0];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1), P = V(0, 0, 0);

  /* ---------- the governor: a white box in front, it sets the white valves over cables ---------- */
  const govs: Gov[] = [];
  function govBox(g: THREE.Group) {
    const plinth = rbox(0.98, 0.1, 0.98, 0.025, plastic("#eef0f2", 0.6));
    plinth.position.y = 0.05;
    const body = rbox(0.74, 0.7, 0.74, 0.03, plastic("#f5f6f8", 0.55));
    body.position.y = 0.45;
    const lid = rbox(0.8, 0.07, 0.8, 0.02, plastic("#f8f9fa", 0.5));
    lid.position.y = 0.83;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.62, 0.01), plastic("#d3d8de"));
    seam.position.set(0.25, 0.44, 0.372);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24), DARK);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.3, 0.64, 0.372);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24), glow(COLORS.batch, 1.2));
    lamp.position.set(0.3, 0.64, 0.383);
    g.add(plinth, body, lid, seam, ring, lamp);
    return lamp;
  }
  function makeGov(): Gov {
    const g = new THREE.Group();
    scene.add(g);
    const lamp = govBox(g);
    const lab = callout("node", [3, 1.4], "left"); // to the right of its box, a line to the lid
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1, 0.95, 1), new THREE.MeshBasicMaterial({ visible: false })); // a click on it opens its detail
    hit.position.y = 0.47;
    g.add(hit);
    return { isGov: true, g, lamp, lab, hit, x: 0, glands: [], front: V(0, 0, 0) };
  }
  const shared = label("note");
  function setGovs(n: number) {
    while (govs.length < n) govs.push(makeGov());
    while (govs.length > n) {
      const G = govs.pop()!;
      scene.remove(G.g);
      dropLabel(G.lab);
    }
  }

  /* ---------- the apps: a small tank each, with its two pipes and valves ---------- */
  const hues = new Map<string, string>(), byKey = new Map<string, Row>();
  const hueOf = (key: string) => {
    if (!hues.has(key)) hues.set(key, HUES[hues.size % HUES.length]);
    return hues.get(key)!;
  };
  const keyOf = (b: MailApp) => `${b.groupId}/${b.appId}/${b.instance}`;
  const appOf = (b: { groupId: string; appId: string }) => `${b.groupId}/${b.appId}`;
  const wallG = new THREE.CylinderGeometry(TR, TR, TH, 72, 1, true), baseG = new THREE.CylinderGeometry(TR + 0.012, TR + 0.012, 0.1, 72, 1, true), baseTopG = new THREE.CircleGeometry(TR + 0.012, 72);
  const rimG = new THREE.TorusGeometry(TR, 0.016, 10, 72), footG = new THREE.TorusGeometry(TR + 0.03, 0.012, 8, 72);
  const tankWaterG = new THREE.CylinderGeometry(TR - 0.03, TR - 0.03, 1, 64, 1, true).translate(0, 0.5, 0), tankTopG = new THREE.CircleGeometry(TR - 0.03, 64), menG = new THREE.TorusGeometry(TR - 0.032, 0.01, 6, 64);
  const urgentPath = (() => {
    const p = new THREE.CurvePath<V3>(), a = 0.78;
    const s0 = V(Math.sin(a) * (TR - 0.03), YU, Math.cos(a) * (TR - 0.03)), s1 = V(Math.sin(a) * (TR + 0.08), YU, Math.cos(a) * (TR + 0.08));
    p.add(new THREE.LineCurve3(s0, s1));
    p.add(new THREE.QuadraticBezierCurve3(s1, V(XU, YU, s1.z + (XU - s1.x)), V(XU, YU, s1.z + (XU - s1.x) + 0.2)));
    p.add(new THREE.LineCurve3(V(XU, YU, s1.z + (XU - s1.x) + 0.2), V(XU, YU, ZR - 0.55)));
    return p;
  })();
  const urgentG = new THREE.TubeGeometry(urgentPath, 90, RU, 16, false), rimMat = new THREE.MeshBasicMaterial({ color: "#8aa3b8", transparent: true, opacity: 0.9, depthWrite: false });
  const blotG = new THREE.CircleGeometry(TR * 1.45, 48);
  const blotMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: radial([[0, "rgba(70,110,150,0.30)"], [0.55, "rgba(80,120,160,0.16)"], [1, "rgba(90,130,170,0)"]], 8) });
  // a tank of glass, its two rims, its foot in the color of its app and its soft blue shadow; the twin of a detail is the same tank
  function tankGlass(g: THREE.Group, hue: string, edgeC?: string) {
    const wall = new THREE.Mesh(wallG, glassMat(edgeC ? { edgeC } : {}));
    wall.position.y = TH / 2;
    wall.renderOrder = 3;
    const base = new THREE.Mesh(baseG, glassMat({ base: 0.45, edge: 0.5, tint: "#bfe0f4", edgeC: "#7fb6dc" }));
    base.position.y = 0.05;
    base.renderOrder = 3;
    const baseTop = new THREE.Mesh(baseTopG, new THREE.MeshBasicMaterial({ color: "#cfe6f5", transparent: true, opacity: 0.35, depthWrite: false }));
    baseTop.rotation.x = -Math.PI / 2;
    baseTop.position.y = 0.1;
    baseTop.renderOrder = 0;
    g.add(wall, base, baseTop);
    for (const y of [TH, 0.1]) {
      const m = new THREE.Mesh(rimG, rimMat);
      m.rotation.x = Math.PI / 2;
      m.position.y = y;
      m.renderOrder = 3;
      g.add(m);
    }
    const foot = new THREE.Mesh(footG, plastic(hue, 0.5));
    foot.scale.z = 0.7;
    foot.rotation.x = Math.PI / 2;
    foot.position.y = 0.016;
    const blot = new THREE.Mesh(blotG, blotMat);
    blot.rotation.x = -Math.PI / 2;
    blot.position.set(0.32, 0.004, -0.2);
    blot.renderOrder = 0;
    g.add(foot, blot);
    return { wall, foot };
  }
  // the top of the water and the light ring on it
  function waterTop(g: THREE.Group) {
    const topMat = surfaceMat(), top = new THREE.Mesh(tankTopG, topMat);
    top.rotation.x = -Math.PI / 2;
    top.renderOrder = 2;
    const men = new THREE.Mesh(menG, new THREE.MeshBasicMaterial({ color: "#d8effc", transparent: true, opacity: 0.8, depthWrite: false }));
    men.rotation.x = Math.PI / 2;
    men.renderOrder = 2;
    g.add(top, men);
    return { top, topMat, men };
  }
  function makeTank(key: string, b: MailApp): Row {
    const g = new THREE.Group(), hue = hueOf(key);
    scene.add(g);
    const { wall, foot } = tankGlass(g, hue);
    const water = new THREE.Mesh(tankWaterG, waterMat());
    water.position.y = 0.1;
    water.renderOrder = 1;
    g.add(water);
    const { top, topMat, men } = waterTop(g);
    // the batch branch: out of the front of the tank, a white valve, a clear part, into the header
    g.add(sleeve(V(0, YB, TR + 0.01), AZ, RB * 1.75, 0.05), sleeve(V(0, YB, TR + 0.09), AZ, RB * 1.32, 0.12));
    g.add(rod(V(0, YB, TR), V(0, YB, 1.12), RB, PIPE), rod(V(0, YB, 1.45), V(0, YB, ZH), RB, PIPE));
    const vb = makeValve(false, true);
    vb.g.position.set(0, YB, ZV);
    g.add(vb.g);
    const sb = makeSight(RB);
    sb.set(V(0, YB, 1.12), V(0, YB, 1.45));
    sb.add(g);
    g.add(sleeve(V(0, YB, ZH), AX, RH * 1.3, 0.3), rod(V(0, YB, ZH - 0.22), V(0, YB, ZH - 0.05), RB * 1.32, FIT));
    // the urgent branch: low, out of the side of the tank, round the corner, under the header, a red valve, into the red pipe
    g.add(sleeve(V(Math.sin(0.78) * (TR + 0.005), YU, Math.cos(0.78) * (TR + 0.005)), V(Math.sin(0.78), 0, Math.cos(0.78)), RU * 1.8, 0.05), shadowed(new THREE.Mesh(urgentG, PIPE)));
    const vu = makeValve(true, false);
    vu.g.position.set(XU, YU, ZVU);
    g.add(vu.g);
    const su = makeSight(RU);
    su.set(V(XU, YU, ZR - 0.55), V(XU, YU, ZR - 0.22));
    su.add(g);
    g.add(rod(V(XU, YU, ZR - 0.22), V(XU, YU, ZR), RU, PIPE), sleeve(V(XU, YU, ZR), AX, RR * 1.32, 0.26), rod(V(XU, YU, ZR - 0.2), V(XU, YU, ZR - 0.06), RU * 1.35, FIT));
    // the cable from the governor, and the light that runs on it
    const cable = shadowed(new THREE.Mesh(new THREE.BufferGeometry(), CABLE));
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), glow(COLORS.batch, 1.4));
    spark.visible = false;
    scene.add(cable, spark);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.1, TR + 0.1, TH + 0.4, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = TH / 2;
    g.add(hit);
    return {
      isGov: false, key, b, g, hue, wall, foot, water, top, topMat, men, vb, vu, sb, su, cable, spark, curve: null, cableAt: "", hit,
      kickAt: 0, kickThen: 0, kickNext: null, kickEvery: 9, lab: callout("item", [0, -3.2]), joinLab: callout("note", [0, -2.2]),
      x: NaN, xTo: XLAST, life: 1, dir: 1, born: -9, hello: false, level: 0, levelTo: 0, rate: { b: 0, u: 0 }, answerAt: -9, gov: 0,
    };
  }
  function callout(kind: LabelKind, off: [number, number], align: Align = "center") {
    const l = label(kind, align);
    l.anchor = V(0, 0, 0);
    l.off = off;
    return l;
  }
  function dropTank(r: Row) {
    scene.remove(r.g, r.cable, r.spark);
    r.cable.geometry.dispose();
    dropLabel(r.lab);
    dropLabel(r.joinLab);
  }
  // the cable: out of the back of its governor box, on the floor, over the red pipe and the header, to the side of the white valve
  function cablePoints(r: Row, G: Gov, k: number, m: number) {
    const px = G.x - 0.24 + (m > 1 ? (0.48 * k) / (m - 1) : 0.24), x = r.x - 0.3, lift = 0.025 + k * 0.008, lane = ZR + 0.5 + k * 0.045, bz = ZBOX - 0.4;
    return [
      V(px, 0.3, bz), V(px, 0.12, bz - 0.1), V(px, lift, bz - 0.28), V((px + x) / 2, lift, lane), V(x, lift, lane - 0.04), V(x, lift, ZR + 0.25),
      V(x, YU + RR + 0.04, ZR), V(x, lift, ZR - 0.25), V(x, lift, ZH + 0.3), V(x, YB + RH + 0.05, ZH), V(x, 0.3, ZH - 0.32), V(x + 0.03, YB + 0.17, 1.2), V(r.x - 0.19, YB + 0.17, ZV),
    ];
  }

  /* ---------- the state: read again every 5 seconds ---------- */
  let st: MailState | null = null, rows: Row[] = [], held = false, pulse = -9, clock = 0, seeded = false, hover: Hover | null = null;
  let bigLevel = 0, bigLevelTo = 0, holdY = 1, settleAt = 0;
  const leaving: Row[] = [];
  const trouble: Trouble = { triedNow: 0, lostNow: 0, lost24: 0, overNow: 0, over24: 0, otherNow: 0, other24: 0 };
  const byOrder = (p: Row, q: Row) => p.gov - q.gov || p.key.localeCompare(q.key);
  const ago = (h: number) => (h <= 0 ? say("this hour", "nesta hora") : say(`${h} ${h === 1 ? "hour" : "hours"} ago`, `há ${h} ${h === 1 ? "hora" : "horas"}`));
  const provLab = callout("node", [0, -2.7]), levelLab = callout("note", [2.4, 0.6], "left"), holdLab = callout("note", [2.4, -0.4], "left");
  const batchLab = callout("note", [-2, -1.7], "right"), urgentLab = callout("note", [-1.7, 1.5], "right");

  /* ---------- the lens: what the provider refused is small and near its door (the filter, the drain, the clear parts of the two pipes), so a lens in a
     free corner of the frame shows that place bigger, with the words beside it, while the pointer is at that door. One thin line goes from a
     small ring around the place to the lens. The lens is the same scene drawn again by a second camera, close to the place, in a round part
     of the frame ---------- */
  const LENS_AT = V(FACE - 0.5, 0.55, ZH + 0.58), LENS_R = 1.35, lensCam = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  // around the round part, the depth is set to the nearest, so the scene of the lens is drawn only in the round part
  const maskScene = new THREE.Scene();
  const lensMask = new THREE.Mesh(
    new THREE.RingGeometry(0.99, 1.6, 128),
    new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(position.xy, -1.0, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", colorWrite: false, depthWrite: true, depthTest: true, depthFunc: THREE.AlwaysDepth })
  );
  lensMask.frustumCulled = false;
  maskScene.add(lensMask);
  if (clear) {
    // with no sky, the round part is first made empty, so the page shows through where the lens has nothing
    const empty = new THREE.Mesh(
      new THREE.CircleGeometry(0.99, 128),
      new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", depthWrite: false, depthTest: false, blending: THREE.NoBlending }),
    );
    empty.frustumCulled = false;
    maskScene.add(empty);
  }
  const lensEl = document.createElement("div"), lensText = document.createElement("div");
  Object.assign(lensEl.style, { position: "absolute", left: "0", top: "0", borderRadius: "50%", border: "3px solid var(--bz-paper)", boxSizing: "border-box", boxShadow: "0 12px 30px rgba(28,36,61,.18), 0 0 0 1px rgba(28,36,61,.22)", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  Object.assign(lensText.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", background: "var(--bz-paper)", color: COLORS.ink, borderRadius: ".9em", padding: ".6em .9em .65em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.09)", lineHeight: "1.55", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  labRoot.append(lensEl, lensText);
  const lensRing = document.createElementNS(SVGNS, "circle"), lensLine = document.createElementNS(SVGNS, "line");
  for (const e of [lensRing, lensLine]) {
    e.style.stroke = COLORS.ink;
    e.setAttribute("stroke-width", "1");
    e.setAttribute("stroke-opacity", ".42");
    e.setAttribute("fill", "none");
    svg.append(e);
  }
  // the lens, its line, its ring and its words are there while the provider refused something, with the whole scene in view
  let lensOn = false, lensHtml = "";
  const lens = { on: false, x: 0, y: 0, r: 0, rects: [] as Rect[] };
  function placeLens(w: number, h: number) {
    const show = lensOn && focusK < 0.02;
    lensEl.style.opacity = lensText.style.opacity = show ? "1" : "0";
    lensRing.style.display = lensLine.style.display = show ? "" : "none"; // the ring is drawn only with the lens, where its line starts
    lens.on = show;
    lens.rects = [];
    if (!show) return;
    // the camera of the lens looks at the place from where the camera of the scene looks, closer
    lensCam.position.set(Math.sin(CAZ) * Math.cos(CEL), Math.sin(CEL), Math.cos(CAZ) * Math.cos(CEL)).multiplyScalar(LENS_R / Math.tan((14 * Math.PI) / 180)).add(LENS_AT);
    lensCam.lookAt(LENS_AT);
    camera.updateMatrixWorld();
    const fs = Math.max(10, Math.min(14, w / 92)), narrow = w < 620;
    // on a phone the words of the lens take the whole width at the bottom, and a smaller lens goes over them
    Object.assign(lensText.style, narrow ? { whiteSpace: "normal", boxSizing: "border-box", width: `${Math.round(w - 2 * fs)}px` } : { whiteSpace: "nowrap", boxSizing: "", width: "" });
    const tw = lensText.offsetWidth, th = lensText.offsetHeight, R = Math.round(narrow ? w * 0.18 : Math.max(56, Math.min(150, h * 0.18)));
    const x = w - R - fs * 1.5, y = h - R - fs * 1.5 - (narrow ? th + fs * 0.5 : 0);
    Object.assign(lens, { x, y, r: R });
    lensEl.style.width = lensEl.style.height = `${2 * R}px`;
    lensEl.style.transform = `translate(${x - R}px, ${y - R}px)`;
    const tx = narrow ? fs : x - R - fs * 0.9 - tw, ty = narrow ? h - th - fs : Math.min(h - th - fs, y - th / 2);
    lensText.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
    lens.rects = [{ x, y, w: 2 * R + 8, h: 2 * R + 8 }, { x: tx + tw / 2, y: ty + th / 2, w: tw + 8, h: th + 8 }];
    // the small ring around the place, as big as what the lens shows, and the line from it to the lens
    const c = toScreen(LENS_AT, w, h);
    if (!c) return;
    const [cx, cy] = c, side = V(Math.cos(CAZ), 0, -Math.sin(CAZ)), e = toScreen(LENS_AT.clone().addScaledVector(side, LENS_R * 0.62), w, h);
    const rs = e ? Math.hypot(e[0] - cx, e[1] - cy) : 20, dx = x - cx, dy = y - cy, dl = Math.hypot(dx, dy) || 1;
    lensRing.setAttribute("cx", cx.toFixed(1));
    lensRing.setAttribute("cy", cy.toFixed(1));
    lensRing.setAttribute("r", rs.toFixed(1));
    lensLine.setAttribute("x1", (cx + (dx / dl) * rs).toFixed(1));
    lensLine.setAttribute("y1", (cy + (dy / dl) * rs).toFixed(1));
    lensLine.setAttribute("x2", (x - (dx / dl) * R).toFixed(1));
    lensLine.setAttribute("y2", (y - (dy / dl) * R).toFixed(1));
  }
  function drawLens(h: number) {
    if (!lens.on) return;
    const s = lens.r * 2, x0 = lens.x - lens.r, y0 = h - lens.y - lens.r, bg = scene.background;
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setScissor(x0, y0, s, s);
    renderer.setViewport(x0, y0, s, s);
    renderer.clearDepth();
    renderer.render(maskScene, lensCam);
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, lensCam);
    scene.background = bg;
    renderer.shadowMap.autoUpdate = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, cw, ch);
    renderer.autoClear = true;
  }
  const levelOf = (n: number) => (n <= 0 ? 0 : Math.min(0.9, 0.18 + (0.72 * Math.log10(1 + n)) / Math.log10(1 + 4000)));
  function update(next: MailState) {
    st = next;
    held = next.dailyHold;
    pulse = clock;
    const nG = Math.max(1, Math.min(3, next.governors.length || 1));
    if (nG !== govs.length) setGovs(nG);
    // a backend that is not asking the governor now, but sent email in the last 48 hours, stays in the drawing: off or idle
    const asking = next.backends.slice(0, MAXB), appsNow = new Set(asking.map(appOf));
    const resting = next.known.filter((a) => !appsNow.has(appOf(a))).slice(0, MAXB - asking.length);
    const list: MailApp[] = [
      ...asking,
      ...resting.map((a) => ({ ...a, instance: "", batchPending: 0, urgentPending: 0, inBatchSplit: false, batchRatePerSecond: 0, urgentRatePerSecond: 0, governor: null, off: true })),
    ];
    // it goes on as the same one when its backend stops asking, and when it asks again
    for (const b of asking) {
      const k = keyOf(b);
      if (byKey.has(k)) continue;
      for (const [k0, r] of byKey)
        if (r.b.off && appOf(r.b) === appOf(b)) {
          byKey.delete(k0);
          byKey.set(k, r);
          r.key = k;
          hues.set(k, r.hue);
          if (focus && focus.key === k0) focus.key = k;
          break;
        }
    }
    const kOf = new Map(
      list.map((b): [MailApp, string] => {
        if (!b.off) return [b, keyOf(b)];
        for (const [k, r] of byKey) if (appOf(r.b) === appOf(b)) return [b, k];
        return [b, `${appOf(b)}/`];
      })
    );
    const keys = new Set(kOf.values());
    // one at a time: the tank that goes sinks first, then the others close the gap, then a new one comes up in its place
    let gone = 0;
    for (const [k, r] of byKey)
      if (!keys.has(k)) {
        byKey.delete(k);
        r.dir = -1;
        r.lab.on = r.joinLab.on = false;
        r.rate.b = r.rate.u = 0;
        leaving.push(r);
        gone++;
      }
    if (gone && seeded) settleAt = clock + 0.85;
    const riseAt = Math.max(clock, settleAt) + 0.55;
    rows = list
      .map((b) => {
        const k = kOf.get(b)!;
        let r = byKey.get(k);
        if (!r) {
          r = leaving.find((q) => q.key === k);
          if (r) {
            leaving.splice(leaving.indexOf(r), 1);
            r.dir = 1;
            r.born = clock - 0.45;
          } else {
            r = makeTank(k, b);
            if (seeded) {
              r.life = 0;
              r.born = riseAt;
              r.hello = !b.off;
              if (r.hello) setHtml(r.joinLab, `${dot(r.hue)}<b>${esc(b.application)}</b> ${say("joined", "entrou")}`);
            }
          }
          byKey.set(k, r);
        }
        r.b = b;
        r.gov = Math.min(nG - 1, b.governor ?? r.gov ?? 0);
        return r;
      })
      .sort(byOrder);
    // what the provider refused, by application: this hour and in the last 24 hours
    const tr = new Map(next.refusals.map((a) => [appOf(a), a]));
    for (const k of TROUBLE_KEYS) trouble[k] = 0;
    for (const a of tr.values()) for (const k of TROUBLE_KEYS) trouble[k] += a[k];
    const pool = Math.max(1, next.batchPoolPerSecond || 0); // a white valve is open as much as its part of the batch rate: half of it, half open
    rows.forEach((r, i) => {
      const b = r.b, active = b.inBatchSplit || b.urgentPending > 0;
      r.rate.b = b.inBatchSplit && !held ? b.batchRatePerSecond : 0;
      r.rate.u = b.urgentPending > 0 ? b.urgentRatePerSecond || 1 : 0;
      r.levelTo = levelOf(b.batchPending + b.urgentPending);
      r.xTo = XLAST - (rows.length - 1 - i) * SP;
      r.vb.from = r.vb.open;
      r.vb.to = r.rate.b > 0 ? Math.min(1, r.rate.b / pool) : 0;
      r.vu.from = r.vu.open;
      r.vu.to = r.rate.u > 0 ? 1 : 0;
      r.answerAt = clock + 0.9 + i * 0.1; // the light runs from the box along the cable; when it gets to the valve, the valve turns
      r.foot.material.color.set(active ? r.hue : COLORS.idle);
      r.vb.collar.material.color.set(new THREE.Color(r.vb.to > 0 ? COLORS.batch : b.inBatchSplit && held ? COLORS.held : "#c3c9d4").multiplyScalar(1.2));
      r.vu.collar.material.color.set(new THREE.Color(r.vu.to > 0 ? COLORS.urgent : "#c3c9d4").multiplyScalar(1.2));
      r.spark.material.color.set(new THREE.Color(held ? COLORS.held : COLORS.batch).multiplyScalar(1.4));
      const now = b.off ? say("off or idle", "fora ou parado") : b.inBatchSplit ? (held ? `<b style="color:${COLORS.held}">${say("batch held", "lote parado")}</b>` : `<b>${perSecond(b.batchRatePerSecond)}</b> ${say("batch", "em lote")}`) : b.urgentPending > 0 ? `<b style="color:${COLORS.urgent}">${say("urgent only", "só urgente")}</b>` : say("not sending", "sem enviar");
      const wait = b.off ? ` · ${say("last email", "último e-mail")} ${ago(b.lastHoursAgo ?? 0)}` : b.batchPending + b.urgentPending > 0 ? ` · ${whole(b.batchPending + b.urgentPending)} ${say("waiting", "na fila")}` : say(" · nothing waiting", " · nada na fila");
      const gov = nG > 1 && !b.off ? ` · ${say("asks Governor", "pede ao Regulador")} ${r.gov + 1}` : "";
      // what the provider refused of it, for its chip
      const q = tr.get(appOf(b)), lost = q ? q.lost24 + q.over24 : 0;
      if (q && q.triedNow > 0) {
        r.kickEvery = Math.max(4, Math.min(9, 9 / (1 + Math.log10(1 + q.triedNow))));
        if (!r.kickAt) r.kickAt = clock + 1 + Math.random() * 3;
      } else r.kickAt = 0;
      r.sb.calm = still && q && q.triedNow > 0 && r.rate.b > 0 ? 0.55 : 0;
      r.su.calm = still && q && q.triedNow > 0 && !r.sb.calm && r.rate.u > 0 ? 0.55 : 0;
      const bad = [lost > 0 ? `${whole(lost)} ${say("not sent in 24 hours", "não enviados em 24 horas")}` : "", q && q.triedNow > 0 ? `${whole(q.triedNow)} ${say("tried again this hour", "tentados de novo nesta hora")}` : ""].filter(Boolean).join(" · ");
      setHtml(
        r.lab,
        `<div style="display:flex;align-items:stretch;gap:.55em"><span style="width:.3em;border-radius:.2em;background:${active ? r.hue : COLORS.idle}"></span><span style="line-height:1.25"><b>${esc(b.application)}</b><br><span style="color:${COLORS.sub};font-size:.9em">${now}${wait}${gov}</span>${bad ? `<br><span style="color:${COLORS.held};font-size:.9em;font-weight:600">${bad}</span>` : ""}</span></div>`
      );
    });
    // the words
    govs.forEach((G, i) => {
      const n = rows.filter((r) => r.gov === i && !r.b.off).length;
      setHtml(G.lab, `<div style="line-height:1.2;text-align:center"><b>${nG > 1 ? `${say("Governor", "Regulador")} ${i + 1}` : say("Governor", "Regulador")}</b><br><span style="opacity:.72;font-size:.9em">${nG > 1 ? say(`${n} ${n === 1 ? "app asks" : "apps ask"} it`, `${n} ${n === 1 ? "app pede" : "apps pedem"} a ele`) : say("sets the rate of each app", "define o ritmo de cada app")}</span></div>`);
      G.lab.on = true;
      G.lamp.material.color.set(new THREE.Color(held ? COLORS.held : COLORS.batch).multiplyScalar(1.2));
    });
    setHtml(shared, say("One split, shared", "Uma divisão, para todos"));
    shared.on = nG > 1;
    setHtml(provLab, `<div style="line-height:1.2;text-align:center"><b>${say("Mail provider", "Provedor de e-mail")}</b><br><span style="opacity:.72;font-size:.9em">${whole(next.limits.ratePerSecond)} ${say("emails per second", "e-mails por segundo")}, ${whole(next.limits.dailyLimit)} ${say("a day", "por dia")}</span></div>`);
    provLab.on = true;
    setHtml(levelLab, `<div style="line-height:1.25;font-weight:500"><b>${whole(next.usedLastDay)}</b> ${say("in the last 24 hours", "nas últimas 24 horas")}</div>`);
    levelLab.on = true;
    setHtml(holdLab, held ? `${dot(COLORS.held, true)}<b style="color:${COLORS.held}">${say("Batch held", "Lote parado")}</b>${say(", only urgent goes in", ", só o urgente entra")}` : `${dot(COLORS.urgent, true)}${say("Batch held at", "Lote para em")} ${whole(next.holdAt)}`);
    holdLab.on = true;
    setHtml(urgentLab, `${dot(COLORS.urgent, true)}${say("Urgent", "Urgente")}, ${perSecond(next.limits.urgentReservePerSecond)} ${say("kept", "guardados")}`);
    urgentLab.on = true;
    setHtml(batchLab, held ? `${dot(COLORS.held, true)}${say("Batch held", "Lote parado")}` : `${dot(COLORS.batch, true)}${say("Batch", "Lote")}, ${perSecond(next.batchPoolPerSecond)} ${say("split by", "dividido por")} ${next.batchBackends}`);
    batchLab.on = true;
    headSight.calm = rows.some((r) => r.sb.calm) ? 0.55 : 0;
    redSight.calm = rows.some((r) => r.su.calm) ? 0.55 : 0;
    drain.visible = trouble.lost24 > 0;
    const pr = Math.min(0.55, 0.16 + 0.09 * Math.log2(1 + trouble.lost24));
    puddle.scale.set(pr, pr, 1);
    // the tank spills over only when it is near its limit: a refusal over the daily quota with a low tank is not the tank being
    // full, it is the quota of the provider not being the limit set here, and the lens and the warning of the page say that
    const near = nearDailyLimit(next);
    overflow.visible = near && trouble.over24 > 0;
    stream.visible = near && trouble.overNow > 0;
    trayWater.position.y = 0.025 + 0.065 * Math.min(1, 0.25 + 0.15 * Math.log2(1 + trouble.over24));
    strainer.visible = trouble.other24 > 0;
    dirtLen = SBOWL * Math.min(0.85, 0.18 + 0.12 * Math.log2(1 + trouble.other24));
    setRod(dirt, S2.clone().addScaledVector(SD, -dirtLen), S2, 0.07);
    // the words of the lens: what the provider refused at its door
    const said = [
      trouble.triedNow > 0 ? `${dot(COLORS.urgent, true)}<b>${whole(trouble.triedNow)}</b> ${say("tried again this hour", "tentados de novo nesta hora")} ${sub(say("· over the rate", "· acima do ritmo"))}` : "",
      trouble.lost24 > 0 ? `${dot(COLORS.held, true)}<b>${whole(trouble.lost24)}</b> ${say("not sent", "não enviados")} ${sub(say("· refused in every try, 24 hours", "· recusados em todas as tentativas, 24 horas"))}` : "",
      trouble.other24 > 0 ? `${dot("#7f858f", true)}<b>${whole(trouble.other24)}</b> ${say("not sent", "não enviados")} ${sub(say("· another reason, 24 hours", "· outro motivo, 24 horas"))}` : "",
      trouble.over24 > 0 && near ? `${dot(COLORS.held, true)}<b>${whole(trouble.over24)}</b> ${say("not sent", "não enviados")} ${sub(say("· over the daily quota, 24 hours", "· acima da cota do dia, 24 horas"))}` : "",
      trouble.over24 > 0 && !near
        ? `${dot(COLORS.held, true)}<b>${whole(trouble.over24)}</b> ${say("not sent", "não enviados")} ${sub(say("· over the daily quota of the provider, 24 hours", "· acima da cota do provedor, 24 horas"))}<br>${sub(`&nbsp;&nbsp;&nbsp;${say("but the governor counted only", "mas o regulador contou só")} ${whole(next.usedLastDay)} ${say("of", "de")} ${whole(next.limits.dailyLimit)}`)}`
        : "",
    ].filter(Boolean);
    lensOn = !mini && said.length > 0;
    const html = `<b style="font-size:1.04em">${say("What the provider refused", "O que o provedor recusou")}</b><br>${said.join("<br>")}`;
    if (lensHtml !== html) {
      lensHtml = html;
      lensText.innerHTML = html;
    }
    bigLevelTo = levelY(next.usedLastDay, next.limits.dailyLimit);
    holdY = levelY(next.holdAt, next.limits.dailyLimit);
    redLine.position.y = holdY;
    lineMat.color.set(new THREE.Color(COLORS.urgent).multiplyScalar(held ? 1.25 : 1.0));
    if (!seeded) {
      for (const r of rows) {
        r.level = r.levelTo;
        setValve(r.vb, r.vb.to);
        setValve(r.vu, r.vu.to);
        r.vb.from = r.vb.to;
        r.vu.from = r.vu.to;
      }
      bigLevel = bigLevelTo;
      stepRows(1);
      seeded = true;
      fitCamera(true);
    } else fitCamera(false);
    if (focus) refreshDetail();
  }

  /* ---------- each tank to its place; the boxes under the row; the cables ---------- */
  function stepRows(dt: number) {
    const ease = (sec: number) => (still ? 1 : Math.min(1, dt / sec)), glide = still || dt >= 1 ? 1 : Math.min(1, dt * 3);
    for (const r of rows) {
      if (r.dir > 0 && r.life < 1 && clock - r.born > 0.45) r.life = Math.min(1, r.life + ease(0.7));
      r.joinLab.on = clock - r.born < 5 && clock > r.born && r.life > 0.5 && r.hello && !r.b.off;
    }
    for (const r of [...leaving]) {
      r.life = Math.max(0, r.life - ease(0.8));
      if (r.life <= 0) {
        leaving.splice(leaving.indexOf(r), 1);
        dropTank(r);
      }
    }
    const all = [...rows, ...leaving];
    for (const r of all) {
      if (Number.isNaN(r.x) || (r.life <= 0 && r.dir > 0)) r.x = r.xTo;
      else if (clock >= settleAt) r.x += (r.xTo - r.x) * glide;
    }
    const xs = all.filter((r) => r.life > 0.02).map((r) => r.x), x0 = xs.length ? Math.min(...xs) : XLAST, x1 = xs.length ? Math.max(...xs) : XLAST;
    if (Math.abs(x0 - xHead) > 1e-3) placeMains(x0);
    placePlate(x0);
    // the boxes: spread in front of the row, a little to the right
    govs.forEach((G, i) => {
      const want = x0 + (x1 - x0) * (govs.length > 1 ? 0.22 + (0.56 * i) / (govs.length - 1) : 0.62);
      G.x = G.x ? G.x + (want - G.x) * glide : want;
      G.g.position.set(G.x, 0, ZBOX);
      (G.lab.anchor as V3).set(G.x + 0.22, 0.87, ZBOX + 0.22);
    });
    if (govs.length > 1) {
      shared.p.set((govs[0].x + govs[govs.length - 1].x) / 2, 0, ZBOX + 1.9);
      shared.anchor = govs.map((G) => G.front.set(G.x, 0.1, ZBOX + 0.5));
    }
    for (const r of all) {
      const e = sm(r.life);
      r.g.position.set(r.x, -1.5 * (1 - e), 0);
      r.g.visible = e > 0.002;
      (r.lab.anchor as V3).set(r.x, r.g.position.y + TH, -TR);
      (r.joinLab.anchor as V3).set(r.x, r.g.position.y + TH, -TR);
    }
    // the cables: one per tank, to the box of its governor, in the order of the tanks so they do not cross at the box
    govs.forEach((G, gi) => {
      const mine = rows.filter((r) => r.gov === gi).sort((p, q) => p.x - q.x);
      mine.forEach((r, k) => {
        const at = `${r.x.toFixed(3)}|${G.x.toFixed(3)}|${k}|${mine.length}`;
        if (r.cableAt !== at) {
          r.cableAt = at;
          r.curve = new THREE.CatmullRomCurve3(cablePoints(r, G, k, mine.length), false, "centripetal");
          r.cable.geometry.dispose();
          r.cable.geometry = new THREE.TubeGeometry(r.curve, 140, 0.021, 8, false);
        }
      });
      const m = mine.length;
      while (G.glands.length < m) {
        const gl = rod(V(0, 0, 0), V(0, 0, -0.06), 0.032, plastic("#8d949e"));
        G.g.add(gl);
        G.glands.push(gl);
      }
      G.glands.forEach((gl, k) => {
        const gx = -0.24 + (m > 1 ? (0.48 * k) / (m - 1) : 0.24);
        gl.visible = k < m;
        setRod(gl, V(gx, 0.3, -0.37), V(gx, 0.3, -0.43), 0.03);
      });
    });
    for (const r of all) r.cable.visible = !!r.curve && r.life > 0.97 && r.dir > 0;
  }

  /* ---------- the camera ---------- */
  let camFull: Fit | null = null, camNow: { target: V3; dist: number; el: number; az: number } | null = null;
  const HAZE = [1, 15], AHEAD = 13.5; // where the haze of an open detail starts and where it hides all, counted from the detail; how far in front of the scene the detail stands
  const CAZ = -0.5, CEL = 0.56;
  function fit(pts: V3[], az: number, el: number, mx: number, my: number, start: V3, cy = 0, cx = 0): Fit {
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), tgt = start.clone(), q = V(0, 0, 0), right = V(0, 0, 0), up = V(0, 0, 0);
    let d = 40;
    const hh = Math.tan((camera.fov * Math.PI) / 360);
    for (let it = 0; it < 8; it++) {
      camera.position.copy(tgt).addScaledVector(dir, d);
      camera.lookAt(tgt);
      camera.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) {
        q.copy(p).project(camera);
        x0 = Math.min(x0, q.x);
        x1 = Math.max(x1, q.x);
        y0 = Math.min(y0, q.y);
        y1 = Math.max(y1, q.y);
      }
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      tgt.addScaledVector(right, ((x0 + x1) / 2 - cx) * hh * camera.aspect * d).addScaledVector(up, ((y0 + y1) / 2 - cy) * hh * d);
      d *= Math.max((x1 - x0) / 2 / mx, (y1 - y0) / 2 / my);
    }
    return { target: tgt, dist: d, el, az };
  }
  function fitCamera(snap: boolean) {
    const n = Math.max(rows.length, 1), xf = XLAST - (n - 1) * SP;
    // the small scene has no chips, so it needs no room for them around the drawing. With no tank it also keeps no place for one:
    // the frame goes only to the ends of the two pipes, so the drawing sits in the middle of the card and not at one side
    const left = mini && rows.length === 0 ? [V(XLAST - 0.96, 0, ZR + 0.2), V(XLAST - 0.36, YB + RH, ZH)] : [V(xf - 1.1, 0, -TR - 0.2), V(xf - (mini ? 1.6 : 2.9), 0, ZR + 0.4), V(xf, TH + 0.9, 0)];
    const pts = [
      ...left, V(FACE, BIG.h + (mini ? 0.3 : 1.4), BIG.z - BIG.d / 2), V(BIG.w / 2 + (mini ? 0.4 : 3.4), BIG.h * 0.5, BIG.z + BIG.d / 2),
      V(BIG.w / 2, 0, BIG.z + BIG.d / 2), V(BIG.w / 2, 0, BIG.z - BIG.d / 2), V(xf + (XLAST - xf) * 0.62, 0, ZBOX + (govs.length > 1 ? 2.4 : 0.9)),
    ];
    if (overflow.visible) pts.push(V(OX + 0.4, 0, OZ + 0.65));
    // the plate is part of the drawing: all of it in the frame
    if (clear) {
      const p = plateBox(xf, mini);
      pts.push(V(p.xa, 0, p.za), V(p.xb, 0, p.za), V(p.xa, 0, p.zb), V(p.xb, 0, p.zb));
    }
    // the free band of the height, between what the page puts at the top and at the bottom: its center and its half, in the units of the frame
    const top = opts.room?.top ?? 0, bottom = opts.room?.bottom ?? 0, side = opts.room?.left ?? 0;
    const mx = 0.94 * (1 - side), my = 0.9 * (1 - top - bottom), start = V(xf / 2, 1, 1.5);
    camFull = fit(pts, CAZ, CEL, mx, my, start, bottom - top, side);
    // the small scene of the card turns to where the drawing is biggest in its frame: in a tall card with many apps it looks more along
    // the row of tanks and more from above, so the row is not a thin line across a tall empty card
    if (mini)
      for (const az of [-0.62, -0.75, -0.88])
        for (const el of [CEL, 0.7, 0.84]) {
          const f = fit(pts, az, el, mx, my, start, bottom - top, side);
          if (f.dist < camFull.dist * 0.97) camFull = f;
        }
    if (snap || !camNow) camNow = { target: camFull.target.clone(), dist: camFull.dist, el: camFull.el, az: camFull.az };
  }
  function placeCamera(t: number, dt: number) {
    if (!camFull || !camNow) return;
    const B = focus && focus.dir > 0 && focus.cam ? focus.cam : camFull, k = still ? 1 : Math.min(1, dt * (focus ? 2.2 : 1.5));
    camNow.target.lerp(B.target, k);
    camNow.dist += (B.dist - camNow.dist) * k;
    camNow.el += (B.el - camNow.el) * k;
    camNow.az += (B.az - camNow.az) * k;
    const drift = still ? 0 : 1, az = camNow.az + drift * Math.sin(t * 0.07) * 0.025, el = camNow.el + drift * Math.sin(t * 0.05 + 1) * 0.01, d = camNow.dist, T = camNow.target;
    camera.position.set(T.x + Math.sin(az) * Math.cos(el) * d, T.y + Math.sin(el) * d, T.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(T);
    // the haze comes closer behind a detail while it is open: the scene goes soft, it does not go away
    const a = focus ? sm(focus.k) : 0, D = focus && focus.cam ? focus.cam.dist : 40;
    fog.near = 45 + (D + HAZE[0] - 45) * a;
    fog.far = 120 + (D + HAZE[1] - 120) * a;
  }

  /* ---------- the detail: a click on a tank, on the mail provider or on the governor. A twin of it comes up out of the floor in front of the scene,
     the scene behind goes soft in the haze, and beside the twin a rack of glass tubes fills: one an hour for the last 24 hours, or one
     for each app with the rate the governor gives it now ---------- */
  const SC = 1.6, RACKW = 7.2, BARH = 4.2, GH = 2.8, TILT = 0.22, RACKY = 0.07, ZO = 0.22, XO = Math.sqrt(TR * TR - ZO * ZO);
  const tubeG = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), tubeRimG = new THREE.TorusGeometry(1, 0.12, 6, 20), unitBox = new THREE.BoxGeometry(1, 1, 1);
  const tubeGlass = glassMat({ base: 0.08, edge: 0.6 }), tubeGlassHi = glassMat({ base: 0.2, edge: 0.95, edgeC: "#1c243d" });
  const capG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), capMat = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.96, depthWrite: false });
  const capBatch = capMat("#7cb7ea"), capOther = capMat("#d3ecfc"), capLost = capMat("#f6c0b2"), capFail = capMat("#d5d8dd");
  const waterFail = waterMat({ top: "#c2c6cd", deep: "#868c96", edgeC: "#5f6570", alpha: 0.95 });
  const waterLost = waterMat({ top: "#f4ab99", deep: "#de6a50", edgeC: "#b8482f", alpha: 0.95 }), ringMat = glow(COLORS.urgent, 1.0);
  const waterBatch = waterMat({ top: "#4d9be0", deep: "#2670bb" }), waterOther = waterMat({ top: "#b5ddfa", deep: "#7dbcec", alpha: 0.92 }), hitMat = new THREE.MeshBasicMaterial({ visible: false });
  // what the detail borrows from the scene: it is not thrown away when the detail closes
  const SHARED = new Set<THREE.BufferGeometry | THREE.Material>([
    CYL, HEX, wallG, baseG, baseTopG, rimG, footG, tankWaterG, tankTopG, menG, blotG, blotMat, rimMat, edgeMat, NONE, lineMat, PIPE, FIT, RED, DARK, STEEL, CABLE, GRAYBOX,
    tubeG, tubeRimG, unitBox, tubeGlass, tubeGlassHi, waterBatch, waterOther, waterLost, waterFail, ringMat, capG, capBatch, capOther, capLost, capFail, hitMat,
  ]);
  const WT = raw("#7dbbe8"), WD = raw("#3f8cd0"), WE = raw("#2468a8"), UT = raw("#f4ab99"), UD = raw("#de6a50"), UE = raw("#b8482f"), IDLE = new THREE.Color("#c3c9d4");
  const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
  // a chip of the detail: at a point of the detail (at), or tied to a point of it by a line
  function dlab(list: Label[], kind: LabelKind, align: Align = "center", vy: VAlign = "center", at?: V3) {
    const l = label(kind, align, vy);
    l.detail = l.on = true;
    l.local = at ? at.clone() : null;
    list.push(l);
    return l;
  }
  const tie = (f: Focus, kind: LabelKind, align: Align, off: [number, number], at?: V3) => {
    const l = dlab(f.labs, kind, align);
    l.anchor = V(0, 0, 0);
    l.off = off;
    l.aLocal = at ?? null;
    return l;
  };

  // the twin of a tank, bigger. Its water is in two parts: urgent at the bottom (it turns coral as the detail opens), batch on top.
  // Its two ways out are to the left: batch higher and behind with the white valve, urgent low and in front with the red valve
  function buildTankTwin(f: Focus, r: Row) {
    const t = f.t;
    t.scale.setScalar(SC);
    tankGlass(t, r.hue, mix(r.hue, "#7f9fb6", 0.35));
    const wU = new THREE.Mesh(tankWaterG, waterMat()), wB = new THREE.Mesh(tankWaterG, waterMat());
    wU.position.y = 0.1;
    wU.renderOrder = wB.renderOrder = 1;
    t.add(wU, wB);
    const { top, topMat, men } = waterTop(t);
    const out = (y: number, z: number, rr: number, red: boolean, xv: number, s0: number, s1: number) => {
      const end = -XO - 0.9;
      t.add(sleeve(V(-XO, y, z), AX, rr * 1.75, 0.05), rod(V(-XO + 0.02, y, z), V(s0, y, z), rr, PIPE), rod(V(s1, y, z), V(end, y, z), rr, PIPE), sleeve(V(end, y, z), AX, rr * 1.45, 0.07));
      const v = makeValve(red, !red);
      v.g.rotation.y = Math.PI / 2;
      v.g.position.set(xv, y, z);
      t.add(v.g);
      const s = makeSight(rr);
      s.set(V(s0, y, z), V(s1, y, z));
      s.add(t);
      return { v, s };
    };
    const ob = out(YB, -ZO, RB, false, -XO - 0.28, -XO - 0.48, -XO - 0.78), ou = out(YU, ZO, RU, true, -XO - 0.62, -XO - 0.14, -XO - 0.42);
    setValve(ob.v, r.vb.open);
    setValve(ou.v, r.vu.open);
    f.tank = { wU, wB, top, topMat, men, vb: ob.v, sb: ob.s, vu: ou.v, su: ou.s };
    f.top = TH * SC;
    f.x0 = -(XO + 0.9) * SC - 3.6;
    f.rack0 = TR * SC + 2.7;
    f.uLab = tie(f, "note", "left", [2.4, 0.6]);
    f.bLab = tie(f, "note", "left", [2.4, -0.6]);
    f.wLab = tie(f, "note", "right", [-2.4, -2.4]);
    f.rLab = tie(f, "note", "right", [-3.2, 2.6]);
  }
  function stepTankTwin(f: Focus, dt: number, e: number) {
    const tw = f.tank!, r = byKey.get(f.key!) || f.row!, live = byKey.get(f.key!) === r && r.dir > 0, b = r.b;
    const total = Math.max(0.004, r.level * (TH - 0.14)), u = b.urgentPending, bb = b.batchPending;
    const hU = u > 0 ? Math.max(0, Math.min(total - (bb > 0 ? 0.03 : 0), Math.max(0.045, (total * u) / (u + bb)))) : 0, hB = Math.max(0.002, total - hU);
    tw.wU.visible = hU > 0.003;
    tw.wU.scale.y = Math.max(0.002, hU);
    tw.wB.position.y = 0.1 + hU;
    tw.wB.scale.y = hB;
    tw.top.position.y = tw.men.position.y = 0.1 + total;
    tw.wB.visible = tw.top.visible = tw.men.visible = r.level > 0.004;
    if (!tw.wB.visible) tw.wU.visible = false; // empty, like the tank of the row
    const U = tw.wU.material.uniforms;
    U.top.value.copy(WT).lerp(UT, e);
    U.deep.value.copy(WD).lerp(UD, e);
    U.edgeC.value.copy(WE).lerp(UE, e);
    tw.topMat.uniforms.t.value = clock;
    tw.topMat.uniforms.stir.value = live ? r.topMat.uniforms.stir.value : 0;
    // its valves do what the valves of its tank do; once it stopped sending they close
    for (const [tv, rv] of [[tw.vb, r.vb], [tw.vu, r.vu]]) {
      const o = live ? rv.open : tv.open * (1 - Math.min(1, dt * 2));
      if (Math.abs(o - tv.open) > 1e-4) {
        tv.wheel.rotation.y += (o - tv.open) * Math.PI * 5;
        setValve(tv, o);
      }
      tv.collar.material.color.copy(live ? rv.collar.material.color : IDLE);
    }
    runSight(tw.sb, dt, live && r.vb.open > 0.02 ? r.rate.b : 0);
    runSight(tw.su, dt, live && r.vu.open > 0.02 ? r.rate.u : 0);
    f.t.updateMatrixWorld(true);
    f.t.localToWorld((f.title.anchor as V3).set(0, TH, -TR));
    tw.vb.wheel.getWorldPosition(f.wLab!.anchor as V3);
    tw.vu.wheel.getWorldPosition(f.rLab!.anchor as V3);
    f.t.localToWorld((f.uLab!.anchor as V3).set(TR * 0.72, 0.1 + Math.max(hU, 0.02) / 2, TR * 0.69));
    f.t.localToWorld((f.bLab!.anchor as V3).set(TR * 0.72, 0.1 + hU + hB / 2, TR * 0.69));
  }

  // the twin of the mail provider: its water as high as in the big tank, in layers, one per app, as thick as its part of the email, the biggest at
  // the bottom. They take the color of their app as the detail opens; a chip for each, in a column on the left
  function buildSesTwin(f: Focus, shares: NonNullable<MailDetail["shares"]>) {
    const s = 0.8, W = BIG.w * s, H = BIG.h * s, D = BIG.d * s, t = f.t, state = st!;
    t.rotation.y = -CAZ;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), glassMat({ base: 0.05, edge: 0.4 }));
    glass.position.y = H / 2;
    glass.renderOrder = 3;
    t.add(glass);
    const bg = glassMat({ base: 0.32, edge: 0.4, tint: "#d3e5f0" }), base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.08, D), [bg, bg, NONE, NONE, bg, bg]);
    base.position.y = 0.04;
    base.renderOrder = 3;
    t.add(base);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(E, H, E), edgeMat);
        m.position.set((sx * W) / 2, H / 2, (sz * D) / 2);
        t.add(m);
      }
    for (const y of [0.002, 0.08, H])
      for (const sg of [-1, 1]) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(W, E, E), edgeMat);
        a.position.set(0, y, (sg * D) / 2);
        const b = new THREE.Mesh(new THREE.BoxGeometry(E, E, D), edgeMat);
        b.position.set((sg * W) / 2, y, 0);
        t.add(a, b);
      }
    const list = shares.filter((x) => x.value > 0).sort((p, q) => q.value - p.value), total = list.reduce((a, x) => a + x.value, 0) || 1;
    const lv = Math.max(0.05, (levelY(state.usedLastDay, state.limits.dailyLimit) - 0.1) * s), layerG = new THREE.BoxGeometry(W - 0.05, 1, D - 0.05).translate(0, 0.5, 0);
    let y = 0.08;
    f.layers = list.map((sh) => {
      const r = rows.find((q) => q.b.groupId === sh.groupId && q.b.appId === sh.appId), hue = r ? r.hue : "#9aa3b2", h = (lv * sh.value) / total, m = waterMat({ alpha: 0.86 });
      const box = new THREE.Mesh(layerG, [m, m, NONE, NONE, m, m]);
      box.position.y = y;
      box.scale.y = Math.max(0.002, h);
      box.renderOrder = 1;
      t.add(box);
      const L: Layer = { application: sh.application, value: sh.value, hue, m, top: raw(mix(hue, "#eef5fa", 0.38)), deep: raw(mix(hue, "#3f8cd0", 0.12)), y0: y, h };
      y += h;
      return L;
    });
    const topMat = surfaceMat(), top = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.05, D - 0.05), topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = y;
    top.renderOrder = 2;
    t.add(top);
    const hold = new THREE.Group();
    hold.position.y = 0.08 + (levelY(state.holdAt, state.limits.dailyLimit) - 0.1) * s;
    t.add(hold);
    for (const sg of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.04, 0.02), lineMat);
      a.position.z = (sg * (D + 0.03)) / 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, D + 0.03), lineMat);
      b.position.x = (sg * (W + 0.03)) / 2;
      hold.add(a, b);
    }
    t.updateMatrix();
    const xs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => V((sx * W) / 2, 0, (sz * D) / 2).applyMatrix4(t.matrix).x)), xL = Math.min(...xs), xR = Math.max(...xs);
    f.provTop = topMat;
    f.top = H;
    // room on the left for the column of the chips of the apps, about as wide as one chip
    f.x0 = xL - 2.2;
    f.rack0 = xR + 0.7;
    f.title.aLocal = V(0, H, -D / 2).applyMatrix4(t.matrix);
    const n = f.layers.length, y0 = 0.25, y1 = Math.min(H - 0.1, 0.25 + (n - 1) * 0.36);
    f.layers.forEach((L, i) => {
      const pc = (L.value / total) * 100, l = dlab(f.labs, "note", "right", "center", V(xL - 0.7, n > 1 ? y0 + ((y1 - y0) * i) / (n - 1) : y0, 0));
      l.anchor = V(0, 0, 0);
      l.aLocal = V(-W / 2, L.y0 + L.h / 2, 0).applyMatrix4(t.matrix);
      setHtml(l, `${dot(L.hue)}<b>${esc(L.application)}</b> ${sub(`· ${pc < 1 ? pc.toFixed(1) : pc.toFixed(0)}%`)}`);
    });
  }
  function stepSesTwin(f: Focus, e: number) {
    for (const L of f.layers!) {
      L.m.uniforms.top.value.copy(WT).lerp(L.top, e);
      L.m.uniforms.deep.value.copy(WD).lerp(L.deep, e);
    }
    f.provTop!.uniforms.t.value = clock;
    f.provTop!.uniforms.stir.value = 0.3;
  }

  // the twin of the governor, bigger; its light flashes at each reading. Two chips on its left say what it keeps for urgent and how long an answer lasts
  function buildGovTwin(f: Focus) {
    const S = 1.6, t = f.t;
    t.scale.setScalar(S);
    f.lamp = govBox(t);
    f.S = S;
    f.top = 0.87 * S;
    f.x0 = -0.49 * S - 3.6;
    f.rack0 = 0.49 * S + 2.0;
    f.barH = GH;
    f.title.off = [0, -2.4];
    f.title.aLocal = V(0, 0.87 * S, 0);
    f.gU = tie(f, "note", "right", [-2.6, -1.2], V(-0.37 * S, 0.62 * S, 0.25 * S));
    f.gL = tie(f, "note", "right", [-2.6, 1.6], V(-0.37 * S, 0.3 * S, 0.3 * S));
  }
  // the rate it gives now: a glass tube for each app that asks it, in the order of their tanks; batch fills it from the bottom, urgent on top,
  // a full tube is all the batch rate. A cable from the box to each tube, behind the rack, with a light at each reading like in the scene
  function buildGovRack(f: Focus) {
    // by the place each tank goes to: a tank that just came has no place yet
    const mine = rows.filter((r) => r.gov === f.gi).sort((p, q) => p.xTo - q.xTo), n = Math.max(1, mine.length), S = f.S;
    const PITCH = Math.min(RACKW / n, 0.95), TUBE = Math.min(PITCH * 0.36, 0.21), X0 = f.rack0, L = n * PITCH;
    const ca = Math.cos(TILT), sa = Math.sin(TILT), along = (u: number, y = 0, z = 0) => V(X0 + u * ca + z * sa, y, z * ca - u * sa);
    const g = new THREE.Group(), labsFrom = f.labs.length;
    f.det.add(g);
    f.rack = g;
    const rack = rbox(L + 0.24, RACKY, 0.34, 0.025, plastic("#f4f5f7", 0.5));
    rack.position.copy(along(L / 2, RACKY / 2));
    rack.rotation.y = TILT;
    g.add(rack);
    const sparkG = new THREE.SphereGeometry(0.055, 12, 10), sparkM = glow(COLORS.batch, 1.4), glandM = plastic("#8d949e");
    f.rateTubes = mine.map((r, k): RateTube => {
      const u = (k + 0.5) * PITCH, { x, z } = along(u);
      const glass = new THREE.Mesh(tubeG, tubeGlass);
      glass.scale.set(TUBE, GH, TUBE);
      glass.position.set(x, RACKY, z);
      glass.renderOrder = 3;
      const w = new THREE.Mesh(tubeG, waterBatch), wu = new THREE.Mesh(tubeG, waterLost);
      w.position.set(x, RACKY, z);
      wu.position.set(x, RACKY, z);
      w.renderOrder = wu.renderOrder = 1;
      w.visible = wu.visible = false;
      const cap = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(capG, capBatch);
      cap.renderOrder = 2;
      cap.visible = false;
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(TUBE * 1.35, TUBE * 1.35, 0.014, 28), plastic(r.hue, 0.5)); // the color of its app
      foot.position.set(x, RACKY + 0.007, z);
      const hit = new THREE.Mesh(unitBox, hitMat);
      hit.scale.set(PITCH, GH, 0.06);
      hit.position.set(x, RACKY + GH / 2, z);
      hit.rotation.y = TILT;
      hit.userData.i = k;
      // a farther tube has its cable in a lane farther back, out of a gland farther back, so the cables do not cross
      const o = 0.3 + 0.09 * k, gz = (n > 1 ? 0.3 - (0.6 * k) / (n - 1) : 0) * S, gx = 0.37 * S;
      const drawn = new THREE.CatmullRomCurve3(
        [V(gx + 0.06, 0.3 * S, gz), V(gx + 0.32, 0.3 * S - 0.06, gz), V(gx + 0.62, 0.03, gz), along(-0.55, 0.03, -0.17 - o), along(u - 0.22, 0.03, -0.17 - o), along(u, 0.03, -0.17 - o * 0.45), along(u, 0.04, -0.13)],
        false,
        "centripetal"
      );
      // where the cable comes down, the curve goes a little past the floor and under it: it lies on the floor there
      const curve = new THREE.CatmullRomCurve3(drawn.getSpacedPoints(160).map((p) => p.setY(Math.max(p.y, 0.03))), false, "centripetal");
      const cable = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.024, 8, false), CABLE)), gland = rod(V(gx - 0.01, 0.3 * S, gz), V(gx + 0.07, 0.3 * S, gz), 0.042, glandM);
      const spark = new THREE.Mesh(sparkG, sparkM);
      spark.visible = false;
      g.add(glass, w, wu, cap, foot, hit, cable, gland, spark);
      const val = dlab(f.labs, "tick", "center", "bottom", V(x, RACKY + 0.1, z));
      val.free = true;
      const nm = dlab(f.labs, "tick", "right", "top", along(u + 0.04, 0, 0.3));
      nm.free = true;
      setHtml(nm, `<span style="display:inline-block;transform:rotate(-36deg);transform-origin:100% 0">${esc(r.b.application)}</span>`);
      return { glass, w, wu, cap, hit, curve, spark, val, x, z, key: r.key, row: r, live: false, tb: 0, tu: 0, cb: 0, cu: 0, hb: 0, hu: 0 };
    });
    f.tube = TUBE;
    const end = along(L + 0.25);
    f.x1 = end.x;
    f.z1 = end.z;
    f.card = dlab(f.labs, "card", "right", "bottom", along(L + 0.05, RACKY + GH + 0.3));
    f.rackLabs = f.labs.slice(labsFrom);
  }
  // an app that asks the governor for the first time while its detail is open gets its tube: the rack is made again.
  // The tubes that were there keep their level, only the new one fills
  function remakeGovRack(f: Focus) {
    const was = new Map(f.rateTubes.map((t) => [t.key, t]));
    disposeIn(f.rack!, SHARED);
    f.det.remove(f.rack!);
    for (const l of f.rackLabs!) {
      dropLabel(l);
      f.labs.splice(f.labs.indexOf(l), 1);
    }
    f.hoverTube = null;
    buildGovRack(f);
    for (const t of f.rateTubes) {
      const old = was.get(t.key);
      if (old) {
        t.cb = old.cb;
        t.cu = old.cu;
      }
    }
    f.cam = fitDetail(f);
  }
  const statsHtml = (stats: [string, string][]) => stats.map(([k, v]) => `<span style="line-height:1.25">${sub(`<span style="font-size:.86em">${esc(k)}</span>`)}<br><b style="font-size:1.14em">${esc(v)}</b></span>`).join("");
  const cardHtml = (title: string, legend: string, stats: [string, string][]) =>
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:1.6em"><b style="font-size:1.06em">${esc(title)}</b><span style="color:${COLORS.sub};font-size:.86em;font-weight:500">${legend}</span></div><div style="display:flex;gap:1.6em;margin-top:.5em">${statsHtml(stats)}</div>`;
  const gap = "&nbsp;&nbsp;&nbsp;";
  function refreshGov(f: Focus, head: (a: string, b: string) => string, remade = false) {
    const state = st!, nG = govs.length, mine = rows.filter((r) => r.gov === f.gi && !r.b.off).length, lease = Math.round((state.limits.leaseMs || 10000) / 1000);
    setHtml(f.title, head(nG > 1 ? `${say("Governor", "Regulador")} ${f.gi + 1}` : say("Governor", "Regulador"), nG > 1 ? say(`${mine} ${mine === 1 ? "app asks" : "apps ask"} it, one split shared`, `${mine} ${mine === 1 ? "app pede" : "apps pedem"} a ele, uma divisão para todos`) : say("It shares the rate of the provider", "Divide o ritmo do provedor")));
    setHtml(f.gU!, `${dot(COLORS.urgent)}<b>${perSecond(state.limits.urgentReservePerSecond)} ${say("kept for urgent", "guardados para urgente")}</b> ${sub(say("· urgent goes at once", "· o urgente vai na hora"))}`);
    setHtml(f.gL!, `${dot(COLORS.batch)}<b>${say("Each answer lasts", "Cada resposta vale")} ${lease} s</b> ${sub(say("· then the app asks again", "· depois o app pede de novo"))}`);
    // an app that comes back after a restart asks with a new instance, so with a new key: its tube follows it by application,
    // to a tank that no other tube shows
    const liveRow = (r?: Row) => (r && r.dir > 0 && !r.b.off ? r : undefined);
    const shown = new Set(f.rateTubes.map((t) => liveRow(byKey.get(t.key))).filter(Boolean));
    for (const t of f.rateTubes) {
      const same = byKey.get(t.key);
      const back = liveRow(same) ? undefined : rows.find((q) => liveRow(q) && !shown.has(q) && q.gov === f.gi && appOf(q.b) === appOf(t.row.b));
      if (back) shown.add(back);
      const r = back ?? same, b = r ? r.b : t.row.b;
      if (r) {
        t.row = r;
        t.key = r.key;
      }
      t.live = !!r && r.dir > 0 && !b.off;
      t.tb = t.live ? b.batchRatePerSecond || 0 : 0;
      t.tu = t.live ? b.urgentRatePerSecond || 0 : 0;
      setHtml(t.val, !t.live ? say("off", "fora") : held && b.inBatchSplit && !t.tu ? `<b style="color:${COLORS.held}">${say("held", "parado")}</b>` : t.tb > 0 ? `<b style="color:${COLORS.ink}">${perSecond(t.tb)}</b>` : t.tu > 0 ? `<b style="color:${COLORS.urgent}">${perSecond(t.tu)}</b>` : "0/s");
    }
    if (f.dir > 0 && !remade && rows.some((q) => liveRow(q) && q.gov === f.gi && !shown.has(q))) {
      remakeGovRack(f);
      refreshGov(f, head, true);
      return;
    }
    const stats: [string, string][] = [
      [say("Batch rate", "Ritmo do lote"), held ? say("Held", "Parado") : perSecond(state.batchPoolPerSecond)],
      [say("Split", "Divisão"), state.limits.split === "equal" ? say("In equal parts", "Em partes iguais") : say("By use", "Por uso")],
      [say("Apps in the split", "Apps na divisão"), whole(state.batchBackends)],
      [say("A slow one gets at least", "Um lento recebe pelo menos"), perSecond(state.limits.minBatchRatePerSecond)],
    ];
    setHtml(f.card!, cardHtml(f.chartTitle, `${dot("#2670bb", true)}${say("Batch", "Lote")}${gap}${dot("#de6a50", true)}${say("Urgent", "Urgente")}`, stats));
  }
  function stepGov(f: Focus, dt: number, tb: RateTube | null) {
    const state = st!, lit = Math.exp(-(clock - pulse) * 2.5);
    f.lamp!.scale.setScalar(1 + 0.8 * lit);
    f.lamp!.material.color.set(new THREE.Color(held ? COLORS.held : COLORS.batch).multiplyScalar(1.2));
    const max = Math.max(1, state.limits.ratePerSecond - state.limits.urgentReservePerSecond), H = GH - 0.06, ease = still ? 1 : Math.min(1, dt * 2.5);
    f.rateTubes.forEach((t, i) => {
      const g = sm(f.e * 1.8 - (i / f.rateTubes.length) * 0.8); // they fill one after the other as the detail opens
      t.cb += (t.tb - t.cb) * ease;
      t.cu += (t.tu - t.cu) * ease;
      t.hb = ((H * Math.min(t.cb, max)) / max) * g;
      t.hu = Math.min(H - t.hb, (H * t.cu) / max) * g;
      t.w.visible = t.hb > 0.003;
      t.w.scale.set(f.tube * 0.8, Math.max(0.001, t.hb), f.tube * 0.8);
      t.wu.visible = t.hu > 0.003;
      t.wu.scale.set(f.tube * 0.8, Math.max(0.001, t.hu), f.tube * 0.8);
      t.wu.position.y = RACKY + t.hb;
      t.cap.visible = t.hb + t.hu > 0.003;
      t.cap.material = t.hu > 0.003 ? capLost : capBatch;
      t.cap.position.set(t.x, RACKY + t.hb + t.hu, t.z);
      t.cap.scale.set(f.tube * 0.8, 1, f.tube * 0.8);
      t.val.local!.set(t.x, RACKY + t.hb + t.hu + 0.1, t.z);
      const k = (clock - (pulse + 0.15)) / 1.1, on = !still && t.live && f.e > 0.5 && k > 0 && k < 1;
      t.spark.visible = on;
      if (on) t.curve.getPointAt(sm(k), t.spark.position);
    });
    if (tb) {
      const b = tb.row.b;
      setHtml(f.tip, `<b>${esc(b.application)}</b> ${sub(`· ${!tb.live ? say("off or idle", "fora ou parado") : `${perSecond(tb.tb)} ${say("batch", "em lote")}${tb.tu ? `, ${perSecond(tb.tu)} ${say("urgent", "urgente")}` : ""}`} · ${whole(b.batchPending + b.urgentPending)} ${say("waiting", "na fila")}`)}`);
      (f.tip.anchor as V3).set(tb.x, RACKY + tb.hb + tb.hu, tb.z).applyMatrix4(f.det.matrixWorld);
    }
  }

  // the last 24 hours: a glass tube an hour on a rack; batch fills it from the bottom, the other email on top.
  // The rack is turned by TILT: from its left end ("24 hours ago") it goes back to the right ("now")
  function buildRack(f: Focus, d: MailDetail) {
    const n = d.hours.length, PITCH = RACKW / n, TUBE = PITCH * 0.36, X0 = f.rack0, max = Math.max(1, ...d.hours.map((h) => h.batch + h.other));
    const triedOf = (h: MailHour) => Math.max(0, h.throttled - h.throttleFailures), lostOf = (h: MailHour) => h.throttleFailures + h.dailyQuotaFailures;
    const failOf = (h: MailHour) => h.otherFailures, capBy = (v: number) => (v > 0 ? Math.min(0.4, 0.08 + 0.05 * Math.log2(1 + v)) : 0), capOf = (h: MailHour) => capBy(lostOf(h));
    const room = BARH - 0.06 - Math.max(0, ...d.hours.map((h) => capOf(h) + capBy(failOf(h))));
    const atLeast = (v: number) => (room * v) / max, anyTried = d.hours.some((h) => triedOf(h) > 0), anyLost = d.hours.some((h) => lostOf(h) > 0), anyFail = d.hours.some((h) => failOf(h) > 0);
    const ca = Math.cos(TILT), sa = Math.sin(TILT), along = (u: number, y = 0, z = 0) => V(X0 + u * ca + z * sa, y, z * ca - u * sa); // u: how far from the left end
    const rack = rbox(n * PITCH + 0.24, RACKY, 0.34, 0.025, plastic("#f4f5f7", 0.5));
    rack.position.copy(along((n * PITCH) / 2, RACKY / 2));
    rack.rotation.y = TILT;
    f.det.add(rack);
    f.hourTubes = d.hours.map((h, i): HourTube => {
      const { x, z } = along((i + 0.5) * PITCH);
      const glass = new THREE.Mesh(tubeG, tubeGlass);
      glass.scale.set(TUBE, BARH, TUBE);
      glass.position.set(x, RACKY, z);
      glass.renderOrder = 3;
      const part = (m: THREE.Material) => {
        const p = new THREE.Mesh(tubeG, m);
        p.position.set(x, RACKY, z);
        p.renderOrder = 1;
        p.visible = false;
        return p;
      };
      const wb = part(waterBatch), wo = part(waterOther), wl = part(waterLost), wf = part(waterFail);
      const hit = new THREE.Mesh(unitBox, hitMat);
      // thin across the rack: a deep box of a tube in front would cover the tube behind it and take its pointer
      hit.scale.set(PITCH, BARH, 0.06);
      hit.position.set(x, RACKY + BARH / 2, z);
      hit.rotation.y = TILT;
      hit.userData.i = i;
      const ring = new THREE.Mesh(tubeRimG, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(TUBE * 1.35);
      ring.visible = false;
      const cap = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(capG, capBatch);
      cap.renderOrder = 2;
      cap.visible = false;
      f.det.add(glass, wb, wo, wl, wf, ring, cap, hit);
      return { glass, wb, wo, wl, wf, ring, cap, hit, x, z, hb: atLeast(h.batch), ho: atLeast(h.other), hl: capOf(h), hf: capBy(failOf(h)), tried: triedOf(h), lost: lostOf(h), failed: failOf(h), h };
    });
    f.tube = TUBE;
    const end = along(n * PITCH + 0.25);
    f.x1 = end.x;
    f.z1 = end.z;
    const ring = `<i style="display:inline-block;width:.66em;height:.66em;border-radius:50%;border:2px solid ${COLORS.urgent};box-sizing:border-box;margin-right:.5em;vertical-align:.02em"></i>`;
    const legend = [`${dot("#2670bb", true)}${say("Batch", "Lote")}`, `${dot("#8cc6ef", true)}${say("Other", "Outros")}`, anyLost ? `${dot("#de6a50", true)}${say("Not sent", "Não enviados")}` : "", anyFail ? `${dot("#8a909a", true)}${say("Refused, other reason", "Recusados, outro motivo")}` : "", anyTried ? `${ring}${say("Tried again", "Tentados de novo")}` : ""].filter(Boolean).join(gap);
    setHtml(dlab(f.labs, "card", "right", "bottom", along(n * PITCH + 0.05, RACKY + BARH + 0.3)), cardHtml(d.chartTitle, legend, d.stats));
    const ticks: [number, Align, string][] = [[0, "left", say(`${n} hours ago`, `há ${n} horas`)], [(n * PITCH) / 2, "center", say(`${n / 2} hours ago`, `há ${n / 2} horas`)], [n * PITCH, "right", say("now", "agora")]];
    for (const [u, al, txt] of ticks) setHtml(dlab(f.labs, "tick", al, "top", along(u, 0, 0.3)), txt);
  }
  function fitDetail(f: Focus) {
    const y = f.det.position.y;
    f.det.position.y = 0;
    f.det.updateMatrixWorld(true);
    const bh = f.barH;
    const P = [V(f.x0, 0, 0.4), V(f.x0, f.top + 1.1, 0), V(f.x1, 0, f.z1 + 0.4), V(f.x1, bh + 1.4, f.z1), V(f.rack0, bh + 1.4, 0), V(0, f.top + 1.3, 0)].map((p) => p.applyMatrix4(f.det.matrixWorld));
    const bb = new THREE.Box3().setFromObject(f.t);
    P.push(bb.min.clone(), bb.max.clone(), V(bb.min.x, bb.min.y, bb.max.z), V(bb.max.x, bb.min.y, bb.max.z), V(bb.min.x, bb.min.y, bb.min.z), V(bb.max.x, bb.min.y, bb.min.z));
    f.det.position.y = y;
    f.det.updateMatrixWorld(true);
    return fit(P, CAZ, 0.34, 0.93, 0.86, P[0].clone().lerp(P[2], 0.5));
  }
  // the words of the detail that follow the state
  function refreshDetail() {
    const f = focus;
    if (!f || !st) return;
    const head = (a: string, b: string) => `<div style="line-height:1.2;text-align:center"><b>${esc(a)}</b><br><span style="opacity:.72;font-size:.9em">${esc(b)}</span></div>`;
    if (f.what === "provider") {
      setHtml(f.title, head(f.d!.title, f.d!.subtitle));
      return;
    }
    if (f.what === "gov") {
      refreshGov(f, head);
      return;
    }
    const r = byKey.get(f.key!) || f.row!, live = byKey.get(f.key!) === r, b = r.b;
    if (live) f.row = r;
    setHtml(f.title, head(f.d!.title, live ? f.d!.subtitle : `${f.d!.subtitle}, ${say("stopped sending", "parou de enviar")}`));
    setHtml(
      f.wLab!,
      !live
        ? `${dot(COLORS.idle)}<b>${say("White valve closed", "Válvula branca fechada")}</b> ${sub(say("· stopped sending", "· parou de enviar"))}`
        : !b.inBatchSplit
          ? `${dot(COLORS.idle)}<b>${say("White valve closed", "Válvula branca fechada")}</b> ${sub(b.off ? say("· off or idle", "· fora ou parado") : say("· not in the split", "· fora da divisão"))}`
          : held
            ? `${dot(COLORS.held)}<b>${say("White valve closed", "Válvula branca fechada")}</b> ${sub(say("· batch held", "· lote parado"))}`
            : `${dot(COLORS.batch)}<b>${say("White valve", "Válvula branca")}</b> ${sub(`· ${perSecond(b.batchRatePerSecond)} ${say("of", "de")} ${perSecond(st.batchPoolPerSecond)}`)}`
    );
    setHtml(f.rLab!, live && b.urgentPending > 0 ? `${dot(COLORS.urgent)}<b>${say("Red valve open", "Válvula vermelha aberta")}</b> ${sub(`· ${perSecond(b.urgentRatePerSecond || 1)}${say(", urgent goes at once", ", o urgente vai na hora")}`)}` : `${dot(COLORS.idle)}<b>${say("Red valve closed", "Válvula vermelha fechada")}</b> ${sub(say("· no urgent waiting", "· nada urgente na fila"))}`);
    setHtml(f.bLab!, `${dot("#3f8cd0", true)}<b>${whole(b.batchPending)}</b> ${sub(say("batch waiting", "em lote na fila"))}`);
    setHtml(f.uLab!, `${dot(COLORS.urgent, true)}<b>${whole(b.urgentPending)}</b> ${sub(say("urgent waiting", "urgentes na fila"))}`);
    f.uLab!.on = b.urgentPending > 0; // none: the red valve says it
  }
  const pickOf = (h: Hover): MailPick =>
    h === "provider" ? { kind: "provider" } : h.isGov ? { kind: "governor", instance: st?.governors[govs.indexOf(h)] ?? null } : { kind: "application", groupId: h.b.groupId, appId: h.b.appId };
  function openFocus(h: Hover) {
    if (!st || !camFull) return;
    const gi = h !== "provider" && h.isGov ? govs.indexOf(h) : -1, what = h === "provider" ? "provider" : h.isGov ? "gov" : "tank";
    const id = h === "provider" ? "provider" : h.isGov ? `gov${gi}` : h.key;
    if (what === "gov" && gi < 0) return;
    if (focus) {
      if (focus.id !== id) {
        pendingOpen = h;
        focus.dir = -1;
      }
      return;
    }
    // the detail of a tank or of the provider shows the last 24 hours; the one of the governor shows the rate it gives now
    const d = what === "gov" ? null : opts.detail(pickOf(h));
    if (what !== "gov" && !d) return;
    const det = new THREE.Group(), t = new THREE.Group();
    det.rotation.y = CAZ; // turned to face the camera: across the view, the same depth all along
    det.add(t);
    scene.add(det);
    const labs: Label[] = [];
    const title = dlab(labs, "node", "center");
    title.anchor = V(0, 0, 0);
    title.off = [0, -2.7];
    const tip = dlab(labs, "note", "center", "bottom");
    tip.free = true;
    tip.on = false;
    // over the card of the chart when the tube of the pointer reaches it
    tip.el.style.zIndex = "2";
    tip.anchor = V(0, 0, 0);
    tip.off = [0, -1];
    const row = h !== "provider" && !h.isGov ? h : null;
    const f: Focus = {
      id, what, gi, key: row ? row.key : null, row, d, chartTitle: d ? d.chartTitle : say("The rate it gives now, by app", "O ritmo que ele dá agora, por app"), det, t, labs, title, tip,
      dir: 1, k: 0, e: 0, hoverTube: null, cam: null, top: 0, x0: 0, x1: 0, z1: 0, rack0: 0, barH: BARH, tube: 0, hourTubes: [], rateTubes: [], S: 1,
    };
    focus = f;
    opts.onFocus?.(true);
    hover = null;
    if (row) buildTankTwin(f, row);
    else if (what === "gov") buildGovTwin(f);
    else buildSesTwin(f, d!.shares ?? []);
    if (what === "gov") buildGovRack(f);
    else buildRack(f, d!);
    // the stage: on the floor in front of the scene, so the scene is behind it
    const T = camFull.target, mid = (f.x0 + f.x1) / 2, c = Math.cos(CAZ), sn = Math.sin(CAZ);
    det.position.set(T.x + sn * AHEAD - c * mid, -(Math.max(f.top, f.barH) + 0.6), T.z + c * AHEAD + sn * mid);
    det.updateMatrixWorld(true);
    f.cam = fitDetail(f);
    refreshDetail();
    closeBtn.style.display = "block";
  }
  function closeFocus() {
    if (focus) {
      if (focus.dir > 0) opts.onFocus?.(false);
      focus.dir = -1;
      pendingOpen = null;
    }
  }
  // throws away what the meshes of a group own, but not what they borrow from the scene
  function disposeIn(root: THREE.Object3D, keep: Set<THREE.BufferGeometry | THREE.Material>) {
    const gone = new Set<{ dispose(): void }>();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry && !keep.has(m.geometry)) gone.add(m.geometry);
      for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) {
        if (keep.has(mat)) continue;
        gone.add(mat);
        const map = (mat as THREE.MeshBasicMaterial).map;
        if (map) gone.add(map);
      }
    });
    for (const x of gone) x.dispose();
  }
  function endFocus() {
    const f = focus!;
    focus = null;
    focusK = focusE = 0;
    for (const l of f.labs) dropLabel(l);
    disposeIn(f.det, SHARED);
    scene.remove(f.det);
    closeBtn.style.display = "none";
    closeBtn.style.opacity = "0";
    if (pendingOpen) {
      const p = pendingOpen;
      pendingOpen = null;
      openFocus(p);
    }
  }
  function stepFocus(dt: number) {
    const f = focus;
    if (!f) return;
    if (still) f.k = f.e = f.dir > 0 ? 1 : 0;
    else if (f.dir > 0) {
      if (f.k < 1) f.k = Math.min(1, f.k + dt / 0.9);
      else f.e = Math.min(1, f.e + dt / 1.1);
    } else if (f.e > 0) f.e = Math.max(0, f.e - dt / 0.4);
    else f.k = Math.max(0, f.k - dt / 0.6);
    focusK = f.k;
    focusE = f.e;
    if (f.dir < 0 && f.k <= 0) {
      endFocus();
      return;
    }
    const e = sm(f.e);
    f.det.position.y = -(Math.max(f.top, f.barH) + 0.6) * (1 - sm(f.k)); // up out of the floor
    f.det.updateMatrixWorld(true);
    const hourTube = f.what !== "gov" && f.hoverTube !== null ? f.hourTubes[f.hoverTube] ?? null : null;
    const rateTube = f.what === "gov" && f.hoverTube !== null ? f.rateTubes[f.hoverTube] ?? null : null;
    f.tip.on = !!(hourTube || rateTube) && f.e > 0.9;
    if (f.what === "tank") stepTankTwin(f, dt, e);
    else if (f.what === "gov") stepGov(f, dt, rateTube);
    else stepSesTwin(f, e);
    // the tubes fill, from the oldest hour to now
    f.hourTubes.forEach((t, i) => {
      const g = sm(f.e * 1.8 - (i / f.hourTubes.length) * 0.8), hb = t.hb * g, ho = t.ho * g, hl = t.hl * g, hf = t.hf * g;
      const size = (m: THREE.Mesh, hgt: number, y: number) => {
        m.visible = hgt > 0.003;
        m.scale.set(f.tube * 0.8, Math.max(0.001, hgt), f.tube * 0.8);
        m.position.y = RACKY + y;
      };
      size(t.wb, hb, 0);
      size(t.wo, ho, hb);
      size(t.wl, hl, hb + ho);
      size(t.wf, hf, hb + ho + hl);
      const top = hb + ho + hl + hf;
      t.ring.visible = t.tried > 0 && g > 0.3;
      t.ring.position.set(t.x, RACKY + top + 0.06, t.z);
      t.cap.visible = top > 0.003;
      t.cap.material = hf > 0.003 ? capFail : hl > 0.003 ? capLost : ho > 0.003 ? capOther : capBatch;
      t.cap.position.set(t.x, RACKY + top, t.z);
      t.cap.scale.set(f.tube * 0.8, 1, f.tube * 0.8);
    });
    // the pointer on a tube: its hour and its numbers
    if (hourTube) {
      const back = f.hourTubes.length - 1 - f.hoverTube!;
      setHtml(
        f.tip,
        `<b>${back === 0 ? say("This hour", "Nesta hora") : say(`${back} ${back === 1 ? "hour" : "hours"} ago`, `Há ${back} ${back === 1 ? "hora" : "horas"}`)}</b> ${sub(`· ${whole(hourTube.h.batch)} ${say("batch", "em lote")}, ${whole(hourTube.h.other)} ${say("other", "outros")}`)}${hourTube.tried ? sub(` · ${whole(hourTube.tried)} ${say("tried again", "tentados de novo")}`) : ""}${hourTube.lost ? ` <b style="color:${COLORS.held}">· ${whole(hourTube.lost)} ${say("not sent", "não enviados")}</b>` : ""}${hourTube.failed ? ` <b style="color:${COLORS.sub}">· ${whole(hourTube.failed)} ${say("refused for another reason", "recusados por outro motivo")}</b>` : ""}`
      );
      (f.tip.anchor as V3).set(hourTube.x, RACKY + hourTube.hb + hourTube.ho + hourTube.hl + hourTube.hf, hourTube.z).applyMatrix4(f.det.matrixWorld);
    }
    const lit = hourTube ?? rateTube;
    for (const t of [...f.hourTubes, ...f.rateTubes]) t.glass.material = t === lit ? tubeGlassHi : tubeGlass;
    for (const l of f.labs) {
      if (l.local) l.p.copy(l.local).applyMatrix4(f.det.matrixWorld);
      if (l.aLocal) (l.anchor as V3).copy(l.aLocal).applyMatrix4(f.det.matrixWorld);
    }
    closeBtn.style.opacity = String(c01(f.k * 2 - 1));
  }

  /* ---------- size, hover and click ---------- */
  let cw = 0, ch = 0;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height || (r.width === cw && r.height === ch)) return;
    cw = r.width;
    ch = r.height;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
    if (st) {
      fitCamera(true);
      if (focus) {
        focus.cam = fitDetail(focus);
        camNow = { target: focus.cam.target.clone(), dist: focus.cam.dist, el: focus.cam.el, az: focus.cam.az };
      }
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const aim = (x: number, y: number) => {
    ndc.set((x / cw) * 2 - 1, -(y / ch) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  // what is under the pointer: a tank (its row), 'prov' or a governor
  function pickAt(x: number, y: number): Hover | null {
    aim(x, y);
    const hit = ray.intersectObjects([provHit, ...rows.map((r) => r.hit), ...govs.map((G) => G.hit)], false)[0];
    if (!hit) return null;
    if (hit.object === provHit) return "provider";
    return rows.find((q) => q.hit === hit.object) || govs.find((G) => G.hit === hit.object) || null;
  }
  const local = (e: MouseEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const on = { signal: listen.signal };
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (mini) return;
      const [x, y] = local(e);
      if (focus) {
        aim(x, y);
        const tubes = focus.what === "gov" ? focus.rateTubes : focus.hourTubes;
        const hit = focus.e > 0.9 ? ray.intersectObjects(tubes.map((t) => t.hit), false)[0] : undefined;
        focus.hoverTube = hit ? (hit.object.userData.i as number) : null;
        hover = null;
        canvas.style.cursor = "default";
        return;
      }
      hover = pickAt(x, y);
      canvas.style.cursor = hover ? "pointer" : "default";
    },
    on
  );
  canvas.addEventListener(
    "pointerleave",
    () => {
      hover = null;
      if (focus) focus.hoverTube = null;
      // the small scene is all one link: its pointer cursor stays
      if (!mini) canvas.style.cursor = "default";
    },
    on
  );
  // a click on a tank, on the provider or on a governor opens its detail; with a detail open, a click on it keeps it and anywhere else goes back to all the email
  canvas.addEventListener(
    "click",
    (e) => {
      if (mini) {
        opts.onOpen?.();
        return;
      }
      const [x, y] = local(e);
      if (focus) {
        aim(x, y);
        if (!ray.intersectObject(focus.det, true).length) closeFocus();
        return;
      }
      const h = pickAt(x, y);
      if (!h) return;
      hover = null;
      openFocus(h);
      opts.onPick?.(pickOf(h));
    },
    on
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && focus) closeFocus();
    },
    on
  );

  /* ---------- each frame ---------- */
  let raf = 0, last = performance.now(), visible = true;
  const io = new IntersectionObserver((es) => {
    visible = es.some((x) => x.isIntersecting);
  });
  io.observe(canvas);
  function frame(dt: number) {
    clock += dt;
    stepRows(dt);
    const lv = still ? 1 : Math.min(1, dt * 1.2);
    let flowB = 0, flowU = 0;
    for (const r of [...rows, ...leaving]) {
      // the water of the tank goes to its level; the top of it moves a little when water goes out
      r.level += (r.levelTo - r.level) * lv;
      const h = Math.max(0.002, r.level * (TH - 0.14));
      r.water.scale.y = h;
      r.top.position.y = r.men.position.y = 0.1 + h;
      r.water.visible = r.top.visible = r.men.visible = r.level > 0.004; // with nothing waiting the tank is empty
      r.topMat.uniforms.t.value = clock;
      r.topMat.uniforms.stir.value += ((r.rate.b + r.rate.u > 0 ? 1 : 0) - r.topMat.uniforms.stir.value) * Math.min(1, dt * 2);
      // the valves turn when the light of the governor gets to them; the urgent ones turn at once
      for (const [v, at] of [[r.vb, r.answerAt], [r.vu, pulse + 0.2]] as [Valve, number][]) {
        const k = sm((clock - at) / 0.8), o = v.from + (v.to - v.from) * k;
        if (Math.abs(o - v.open) > 1e-4) {
          v.wheel.rotation.y += (o - v.open) * Math.PI * 5;
          setValve(v, o);
        }
      }
      const fb = r.vb.open > 0.02 && r.rate.b > 0 ? r.rate.b : 0, fu = r.vu.open > 0.02 && r.rate.u > 0 ? r.rate.u : 0;
      runSight(r.sb, dt, fb);
      runSight(r.su, dt, fu);
      flowB += fb;
      flowU += fu;
      // the light on the cable: from the box to the valve, after each reading; no light to a tank that is not asking
      const t0 = pulse + 0.15, k = (clock - t0) / (r.answerAt - t0);
      r.spark.visible = !still && !!r.curve && r.cable.visible && !r.b.off && k > 0 && k < 1;
      if (r.spark.visible && r.curve) r.curve.getPointAt(sm(k), r.spark.position);
      r.wall.material.uniforms.edgeC.value.copy(raw(hover === r ? r.hue : "#7f9fb6"));
      r.lab.on = hover === r;
    }
    // the provider refused over the rate: now and then the water runs back for a moment, first by the provider, then in the pipe of that app
    if (!still)
      for (const r of rows) {
        if (!r.kickAt) continue;
        const byB = r.vb.open > 0.02 && r.rate.b > 0, byU = r.vu.open > 0.02 && r.rate.u > 0;
        if (clock >= r.kickAt) {
          if (byB || byU) {
            (byB ? headSight : redSight).kick = 1;
            r.kickNext = byB ? r.sb : r.su;
            r.kickThen = clock + 0.45;
            r.kickAt = clock + r.kickEvery * (0.75 + 0.5 * Math.random());
          } else r.kickAt = clock + 1;
        }
        if (r.kickThen && clock >= r.kickThen && r.kickNext) {
          r.kickNext.kick = 1;
          r.kickThen = 0;
        }
      }
    runSight(headSight, dt, flowB);
    runSight(redSight, dt, flowU);
    // an email refused in every try in this hour: now and then a drop falls into the drain
    if (drain.visible && trouble.lostNow > 0 && !still) {
      if (clock - dripAt > 3.4) dripAt = clock;
      const k = (clock - dripAt) / 0.38, w = (clock - dripAt - 0.38) / 0.7;
      drip.visible = k < 1;
      drip.position.set(DX, (DY - 0.04) * (1 - k * k) + 0.012, DZ);
      ripple.material.opacity = w > 0 && w < 1 ? 0.65 * (1 - w) : 0;
      ripple.scale.setScalar(0.06 + 0.24 * c01(w));
    } else {
      drip.visible = false;
      ripple.material.opacity = 0;
    }
    if (stream.visible && !still) streamMat.uniforms.phase.value -= dt * 2.4; // it runs down
    // an email refused for another reason in this hour: now and then a grey speck goes down into the bowl
    if (strainer.visible && trouble.otherNow > 0 && !still) {
      if (clock - speckAt > 3.8) speckAt = clock;
      const k = (clock - speckAt) / 0.7;
      speck.visible = k < 1;
      speck.position.copy(S1).addScaledVector(SD, (SBOWL - dirtLen) * sm(k));
    } else speck.visible = false;
    edgeMat.color.set(hover === "provider" ? "#1d5378" : "#41708f");
    // the big tank: its water goes to the count of the last 24 hours; the red line glows when batch is held
    bigLevel += (bigLevelTo - bigLevel) * lv;
    bigWater.scale.y = Math.max(0.01, bigLevel - 0.1);
    bigTop.position.y = bigLevel;
    bigTopMat.uniforms.t.value = clock;
    bigTopMat.uniforms.stir.value = 0.3;
    if (held) lineMat.color.set(new THREE.Color(COLORS.urgent).multiplyScalar(1.1 + (still ? 0 : 0.3 * Math.sin(clock * 3))));
    // the bubbles: the email that comes in through the two pipes, more for more email
    if (!still)
      ([[flowB, YB, ZH], [flowU, YU, ZR]] as const).forEach(([f, y, z], i) => {
        bubAcc[i] += dt * (f > 0 ? 3 + f * 1.4 : 0);
        while (bubAcc[i] >= 1 && bub.length < MAXBUB) {
          bubAcc[i] -= 1;
          bub.push({ x: FACE + 0.22, y, z: z - BIG.z, vx: 1.1 + Math.random() * 0.7, vy: 0.1, r: 0.02 + Math.random() * 0.03, w: Math.random() * 6 });
        }
        if (bubAcc[i] > 1) bubAcc[i] = 0;
      });
    for (let i = bub.length - 1; i >= 0; i--) {
      const b = bub[i];
      if (!still) {
        b.vx *= 1 - Math.min(1, dt * 1.6);
        b.vy = Math.min(0.85, b.vy + dt * 1.1);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.w += dt * 5;
      }
      if (b.y > bigLevel - 0.02 || b.x > BIG.w / 2 - 0.08) bub.splice(i, 1);
    }
    let n = 0;
    for (const b of bub) {
      if (n >= MAXBUB) break;
      P.set(b.x, b.y, BIG.z + b.z + Math.sin(b.w) * 0.03);
      S.setScalar(b.r);
      M.compose(P, Q, S);
      bubbles.setMatrixAt(n++, M);
    }
    bubbles.count = n;
    bubbles.instanceMatrix.needsUpdate = true;
    // the governor: its light flashes at each reading
    const lit = Math.exp(-(clock - pulse) * 2.5);
    for (const G of govs) G.lamp.scale.setScalar(1 + 0.8 * lit);
    // the words
    (provLab.anchor as V3).set(0, BIG.h, BIG.z - BIG.d / 2);
    (levelLab.anchor as V3).set(BIG.w / 2, bigLevel, BIG.z + BIG.d / 2);
    (holdLab.anchor as V3).set(BIG.w / 2, holdY, BIG.z);
    (batchLab.anchor as V3).set(xHead - 0.36, YB, ZH);
    (urgentLab.anchor as V3).set(xHead - 0.96, YU, ZR);
    stepFocus(dt);
    placeCamera(clock, dt);
    placeLens(cw, ch);
    renderer.render(scene, camera);
    drawLens(ch);
    if (!mini) placeLabels(cw, ch);
  }
  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    resize();
    if (visible && st) frame(dt);
    raf = requestAnimationFrame(loop);
  }
  // the small scene is a link to the page of the scene, with nothing written on it
  if (mini) {
    labRoot.style.display = "none";
    canvas.style.cursor = "pointer";
  }
  // the chips are measured once; measure them again when the font of the page is in
  void document.fonts?.ready.then(() => labs.forEach((l) => (l.w = l.h = 0)));
  resize();
  raf = requestAnimationFrame(loop);

  // the night: a dark plate under a weak blue moon. The water gives its own light, a lamp inside the big tank and one over the row of
  // tanks put that light on the pipes around them
  const lamps = [new THREE.PointLight(0x4db4ff, 0, 11, 1.6), new THREE.PointLight(0x7cc4ff, 0, 14, 1.6)];
  lamps[0].position.set(-0.4, 1.6, BIG.z + 0.4);
  lamps[1].position.set(-5.2, 2.4, 2.6);
  scene.add(...lamps);
  const setNight = (on: boolean) => {
    const ground = on ? "#1a2632" : GROUND;
    fog.color.set(ground);
    if (!clear) (floor.material as THREE.MeshStandardMaterial).color.set(ground);
    scene.background = clear ? null : on ? new THREE.Color(ground) : sky;
    plateTop.color.set(on ? "#4a5264" : GROUND);
    plateSide.color.set(on ? "#2b3242" : "#cfd4db");
    scene.environmentIntensity = on ? 0.14 : 0.3;
    hemi.color.set(on ? 0xb4c0dc : 0xffffff);
    hemi.groundColor.set(on ? 0x141a2a : 0xaeb6c2);
    hemi.intensity = on ? 0.4 : 0.55;
    sun.color.set(on ? 0xc4d0f5 : 0xffffff);
    sun.intensity = on ? 0.75 : 2.3;
    lamps[0].intensity = on ? 9 : 0;
    lamps[1].intensity = on ? 4 : 0;
  };
  setNight(opts.night === true);

  return {
    update,
    night: setNight,
    stop() {
      cancelAnimationFrame(raf);
      listen.abort();
      ro.disconnect();
      io.disconnect();
      labRoot.replaceChildren();
      if (focus) disposeIn(focus.det, SHARED);
      disposeIn(scene, new Set());
      disposeIn(maskScene, new Set());
      for (const t of [sky, scene.environment]) t?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
