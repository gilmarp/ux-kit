// The email of now in 3D, as a mail sorting hall on one city block, in clay.
// Each app is a loading bay: two piles of letters (the email waiting there, urgent on top, batch below), a short feeder belt
// and a barrier gate. The feeder of a bay with a bigger rate runs faster and carries more letters. The main belt has two lanes side by side, the far one for batch and the near one for urgent,
// and both run into the mail provider, the big building at the right end: its shelf is the email of the last 24 hours and the coral line on it
// is where batch is held. The governor is the dark cabin on the back wall: it carries no email, it only tells each gate its pace, over
// one thin cable for each bay. A bay with its door down is an app that is off or idle but sent email in the history.
// Browser only: it is loaded by LiveScene after the page is up.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
// the meshes of public/models are compressed with meshopt, the loaders need its decoder
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { hourReading, type MailApp, type MailDetail, type MailHour, type MailPick, type MailRefusals, type MailState } from "./mail"
import { LANG, LOCALE, tr as say } from "../lang";

/** The meshes of the scene, one .glb file each. */
export const MODEL_NAMES = ["arm", "barrier", "bay", "belt", "bench", "bikerack", "bin", "booth", "bush", "car", "gate", "lamp", "mailbox", "provider", "signal", "tree", "treepot", "van", "wall"] as const;

export interface SortingOptions {
  /** An empty element over the canvas, as big as it, for the chips, the lens and the detail. */
  labels: HTMLElement;
  /** The last hours of what was clicked, for its detail. Null opens no detail. */
  detail: (pick: MailPick) => MailDetail | null;
  onPick?: (pick: MailPick) => void;
  /** A detail opened (true) or closed (false). */
  onFocus?: (open: boolean) => void;
  /** The small scene of a card: no chips, no lens and no details. A click anywhere on it calls onOpen. */
  mini?: boolean;
  onOpen?: () => void;
  /** Starts at night. */
  night?: boolean;
  /** The bytes of one mesh of MODEL_NAMES. */
  models: (name: string) => Promise<ArrayBuffer>;
  /** For the small scene: parts of the height (top, bottom) and of the width (left) that the page writes over. The close look goes in the middle of the rest. */
  room?: { top: number; bottom: number; left?: number };
  /** For the small scene: how far the camera is, a part of the distance that shows the whole block. */
  miniDistance?: number;
  /**
   * For the small scene: the band between the words of the page, in pixels from the top, from the bottom and from each side. When
   * the whole block shows bigger there than with room and miniDistance (a tall card), it goes in the middle of the band.
   */
  band?: { top: number; bottom: number; side: number };
  /** No sky: the page shows through around the block, and the shadow of the block falls on it. */
  clear?: boolean;
}

export interface SortingScene {
  update(state: MailState): void;
  /** Night (true) or day (false), at once. */
  night(on: boolean): void;
  wide(on: boolean): void;
  hueOf(key: string): string | null;
  stop(): void;
}

const C = {
  sky: "#efe9de", base: "#efe6d3", lot: "#c6c8ce", floor: "#b6b8bf", wall: "#a89b87", cap: "#ebe2cf", brick: "#b7a78e",
  navy: "#1c243d", belt: "#27304a", rail: "#a2a9b8", leg: "#8d94a6", batch: "#1399e8", urgent: "#f5a524", coral: "#e4664b",
  grey: "#a3a9b4", white: "#fbfaf6", street: "#8f929c", yard: "#a4a7af", tile: "#cdced2", lawn: "#a9c99a", ink: "var(--bz-ink)", sub: "var(--bz-ink-2)", idle: "#c3c9d4", green: "#49b675", line: "#f0c869",
};
const HUES = ["#c68658", "#5f9e74", "#7b6cc6", "#c25f82", "#d4923e", "#3f9ea6", "#8f9a45", "#a8669e", "#6d86a8", "#b96f4a"];
const MAXB = 10;
// where things are, front to back (z) and left to right (x)
const Z = { lawn: -5.75, lawnF: 7.55, walk: 8.7, street: 10.55, curb: 11.65, lotBack: -4.5, hallBack: -3.4, stack: -2.55, feed0: -1.9, wait: 1.1, gate: 1.5, far: 2.4, near: 3.3, ret: 4.6, hallFront: 6.5, lotFront: 6.9 };
const X = { baseL: -13.6, baseR: 13.6, lotL: -12.7, lotR: 12.7, hallL: -12.4, prov: 7.2, provR: 11.9, beltL: -11.0, beltR: 7.7, bayL: -10.3, bayR: 5.7 };
const Y = { feeder: 0.8, lane: 0.7, ret: 0.42, wallBack: 1.62 };
const LANE_V = 3.0, URGENT_V = 4.0, RET_V = 4.0, GAP = 0.84; // the urgent lane and the belt of second tries run faster than the batch lane
// a feeder runs at FEED_TOP in the bay with the most letters a second, the others by the square root of their part of it, never under
// FEED_FLOOR of it, so a slow bay still moves. Speed and letters grow together, so the letters that reach the lane follow the rate.
// The letters on a feeder keep FEED_GAP apart
const FEED_TOP = 3.0, FEED_FLOOR = 0.4, FEED_GAP = 0.78;
// the letters that wait in a bay lie in two piles on its base, of the size of the ones on the belts. The base ends at 0.21 and the tray
// of the cables on the wall starts at about 1.6, so 17 letters a pile end under it, at 1.54
const PILE = { x: 0.27, y0: 0.255, step: 0.075, each: 17 };
const RACK = { cols: 4, rows: 8, w: 0.86, h: 0.3 };

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const t = c01(x); return t * t * (3 - 2 * t); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v: string | number) => String(v).replace(/[&<>"']/g, (c) => ESC[c]);
const whole = (v: number) => Math.round(v).toLocaleString(LOCALE);
const perSecond = (v: number) => `${(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(LOCALE)} ${say("per second", "por segundo")}`;
// the same, short, for small places: "3/s"
const perSecondShort = (v: number) => `${(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(LOCALE)}/s`;

type V3 = THREE.Vector3;
/** What traverse gives: a mesh, with its material as M, or another object. isMesh tells them apart. */
type Traversed<M extends THREE.Material | THREE.Material[] = THREE.MeshStandardMaterial> = THREE.Mesh<THREE.BufferGeometry, M> | (THREE.Object3D & { isMesh?: undefined });
type StdMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
/** The picture of a texture of a mesh. */
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
/** An element that gets numbers as attributes: the browser turns them into text. */
interface NumberAttrs {
  setAttribute(name: string, value: string | number): void;
}
type AppKey = Pick<MailApp, "groupId" | "appId">;
type Trouble = Exclude<keyof MailRefusals, "groupId" | "appId">;
type LetterKind = "batch" | "urgent" | "retry" | "lost";
type EnvKind = LetterKind | "other";

/** How a copy of a mesh is made (see fitted). */
interface FitOptions {
  yaw?: number;
  /** One side made this long, the others follow. */
  fit?: ["x" | "y" | "z", number];
  /** Each side made this long, 0 keeps the side as it is. */
  size?: number[];
  /** One clay color for the whole mesh. */
  plain?: string | null;
  /** The colors of the picture, times this. */
  light?: number;
  /** For put: the turn of its place. */
  spin?: number;
}
interface Belt {
  g: THREE.Group;
  map: THREE.CanvasTexture;
  len: number;
  n: number;
  top: number;
}
interface Car {
  g: THREE.Group;
  dir: number;
  meshes?: StdMesh[];
  beamMat?: THREE.MeshBasicMaterial;
}
/** Where the robot stands and how far it reaches. */
interface Robot {
  x: number;
  z: number;
  side: number;
  up: number;
  pickX: number;
  dropX: number;
  reach: number;
  yawPick: number;
  yawDrop: number;
}
interface BotState {
  step: string;
  t: number;
  yaw: number;
  y: number;
  held: Letter | null;
  /** The letter it goes down to take. */
  aim?: Letter;
}
interface Letter {
  g: THREE.Group;
  kind: LetterKind;
  phase: "feeder" | "cross" | "lane" | "back" | "held";
  /** The bay it comes from. Null for a letter that the provider sent back. */
  row: Row | null;
  t: number;
  /** Along the lanes and the low belt. */
  x: number;
  /** Along the feeder of its bay. */
  z?: number;
  /** The lane it runs on, when it is not the one of its kind: the robot puts a letter tried again on the urgent lane. */
  lane?: LetterKind;
  /** The time it takes from the feeder to its lane. */
  cross?: number;
  /** How long it waits at the end of its feeder for room on its lane. */
  wait?: number;
  lift?: number;
  washed?: number;
}
/** A letter refused for the daily quota, on its way to the mailbox. */
interface Flyer {
  g: THREE.Group;
  x: number;
  /** Below 0 it is still on the low belt. */
  t: number;
  /** Where it leaves the belt. */
  from?: V3;
  lift?: number;
}
interface Slot {
  g: THREE.Group;
  on: number;
  to: number;
}
/** An app of the drawing: one that asks the governor now, or one that is off. */
interface Bay extends MailApp {
  /** The governor its bay is beside. */
  gov?: number;
}
interface Label {
  el: HTMLDivElement;
  p: V3;
  on: boolean;
  html: string;
  vy: string;
  up: number;
  lift: number;
  line: SVGGElement | null;
}
interface Gov {
  g: THREE.Group;
  hit: THREE.Mesh;
  x: number;
  toX?: number;
  /** Its place in the governors of the state. Null before its first reading. */
  at: number | null;
  /** Its bays. */
  mine?: Row[];
  chip?: Label;
}
interface Row {
  key: string;
  b: Bay;
  g: THREE.Group;
  washK: number;
  washed: number;
  hue: string;
  /** The letters of its two piles, one on each pile in turn from the bottom. */
  pile: THREE.Group[];
  door: THREE.Group;
  doorTo: number;
  feeder: Belt;
  arm: THREE.Group;
  armTo: number;
  lamp: THREE.Group;
  hit: THREE.Mesh;
  cable: StdMesh;
  pulse: THREE.Mesh;
  pulseT: number;
  curve: THREE.CurvePath<V3> | null;
  /** Null until update gives the bay its place. */
  x: number | null;
  toX: number;
  show: number;
  gone: boolean;
  /** The speed of its feeder. */
  fv: number;
  nextB: number;
  nextU: number;
  rb: number;
  ru: number;
  cableAt: string;
  /** Its cable: where it leaves the cabin of its governor, its lane on the tray and how many lanes the cabin has. */
  slot?: number;
  gov?: Gov;
  lane?: number;
  lanes?: number;
}
interface RowHover {
  kind: "row";
  row: Row;
}
type Hover = { kind: "provider" } | { kind: "gov"; gov: Gov } | RowHover;
type Focus = Hover & { html: string };
/** A line of the detail of a governor: the batch of one app, or of the other apps together. */
interface Part {
  name: string;
  color: string;
  value: number;
  waiting: number;
  rest?: boolean;
}

export function mountSorting(canvas: HTMLCanvasElement, opts: SortingOptions): SortingScene {
  const labelsEl = opts.labels;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clear = !!opts.clear;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: clear });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  // day or night: the night can be turned on and off while the scene runs (setNight, further down)
  let night = !!opts.night;
  const WARM = 0xffc98a, SKY = { day: C.sky, night: "#0c1222" }, nightOnly: THREE.Object3D[] = [];
  scene.background = clear ? null : new THREE.Color(SKY.day);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3; // the room gives only a soft base, the sun and the sky do the rest
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc9bf, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e6, 3.3); // at night it is the moon
  sun.position.set(-9.2, 18, -2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 17, bottom: -17, near: 1, far: 70 });
  sun.target.position.set(-0.2, 0, 2.4);
  scene.add(sun.target);
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xf0f2ff, 0.9);
  fill.position.set(5, 9, 14);
  scene.add(fill);
  const camera = new THREE.PerspectiveCamera(24, 2, 1, 200);

  // ---- clay: one soft material for each color, rounded boxes for almost everything
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const clay = (color: string, rough = 0.93) => {
    const key = color + rough;
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.18 }));
    return mats.get(key)!;
  };
  const glowMat = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const geos = new Map<string, RoundedBoxGeometry>();
  const boxGeo = (w: number, h: number, d: number, r: number) => {
    const key = [w, h, d, r].map((n) => n.toFixed(3)).join("/");
    if (!geos.has(key)) geos.set(key, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2.05)));
    return geos.get(key)!;
  };
  const shadowed = <T extends THREE.Object3D>(m: T, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
  const rbox = (w: number, h: number, d: number, r: number, mat: string | THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    const m = shadowed(new THREE.Mesh(boxGeo(w, h, d, r), typeof mat === "string" ? clay(mat) : mat));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const BALL = new THREE.SphereGeometry(1, 14, 10); // few sides: they are small, and seen from far
  const ball = (r: number, mat: string | THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const m = shadowed(new THREE.Mesh(BALL, typeof mat === "string" ? clay(mat) : mat));
    m.scale.setScalar(r);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d")!, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const flat = (w: number, d: number, map: THREE.Texture, x: number, y: number, z: number, parent: THREE.Object3D = scene, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, envMapIntensity: 0.25, ...extra }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const sign = (text: string, w: number, h: number, color: string, x: number, y: number, z: number, parent: THREE.Object3D = scene, ry = 0) => {
    const map = paint(512, Math.round((512 * h) / w), (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      g.fillStyle = color;
      g.font = `700 ${Math.round(ch * 0.74)}px Urbanist, system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, cw / 2, ch / 2 + ch * 0.04);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // ---- the meshes: each thing of the scene is a mesh made from one picture. They are read once and copied where they are needed
  const lib: Record<string, THREE.Group> = {}, glbLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const ready = Promise.all(MODEL_NAMES.map((name) => opts.models(name).then((buffer) => glbLoader.parseAsync(buffer, "")).then((gltf) => {
    gltf.scene.traverse((o: Traversed) => {
      if (!o.isMesh) return;
      o.geometry.computeVertexNormals();
      o.material = new THREE.MeshStandardMaterial({ map: o.material.map, roughness: 0.9, metalness: 0, envMapIntensity: 0.25 });
      o.castShadow = o.receiveShadow = true;
    });
    lib[name] = gltf.scene;
  }))).catch((e) => console.warn("the meshes did not load", e));
  const whenReady = (f: () => void) => ready.then(() => { if (!gone && lib.car) f(); });
  // a copy of a mesh: turned by yaw, made as big as asked (fit: one side, the rest follows; size: each side), set on the floor at its middle
  const fitted = (name: string, o: FitOptions = {}) => {
    const inner = lib[name].clone(true), turn = new THREE.Group(), g = new THREE.Group();
    if (o.plain) inner.traverse((m: Traversed) => { if (m.isMesh) m.material = clay(o.plain!); });
    if (o.light) inner.traverse((m: Traversed) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setScalar(o.light!); } });
    turn.rotation.y = o.yaw || 0;
    turn.add(inner);
    const box = new THREE.Box3().setFromObject(turn), size = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0)), k = o.fit ? o.fit[1] / size[o.fit[0]] : 1;
    g.scale.set(k, k, k);
    if (o.size) (["x", "y", "z"] as const).forEach((a, i) => { if (o.size![i]) g.scale[a] = o.size![i] / size[a]; });
    turn.position.set(-mid.x, -box.min.y, -mid.z);
    g.add(turn);
    return g;
  };
  // a place for a mesh: it is there at once, the mesh comes into it when the files are read
  const put = (name: string, o: FitOptions, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    const h = new THREE.Group();
    h.position.set(x, y, z);
    h.rotation.y = o.spin || 0;
    parent.add(h);
    whenReady(() => h.add(fitted(name, o)));
    return h;
  };
  // a mesh cut in two by how far each face is from its middle along x: the ends (the posts of a barrier) and the middle (its board)
  // the middle part is what is between the two ends and above the feet; the ends with their feet are the other part.
  // With a color test, a face of the middle is also one whose color in the picture passes the test (the stripes of a board, not the grey of a post)
  const splitX = (name: string, cutAt: number, size: number[], floorAt = 0, isMiddle: ((r: number, g: number, b: number) => boolean) | null = null) => {
    let mesh!: StdMesh;
    lib[name].traverse((o: Traversed) => { if (o.isMesh) mesh = o; });
    let colorAt: ((a: number, b: number, c: number) => [number, number, number]) | null = null;
    if (isMiddle && mesh.material.map?.image && mesh.geometry.attributes.uv) {
      const img = mesh.material.map.image as Picture, cv = document.createElement("canvas"), W = 256, H = 256;
      cv.width = W; cv.height = H;
      const cx2 = cv.getContext("2d", { willReadFrequently: true })!;
      cx2.drawImage(img, 0, 0, W, H);
      const px = cx2.getImageData(0, 0, W, H).data, uv = mesh.geometry.attributes.uv;
      colorAt = (a, b, c) => {
        const u = (uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, v = (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3;
        const k = (Math.min(H - 1, Math.max(0, Math.floor(v * H))) * W + Math.min(W - 1, Math.max(0, Math.floor(u * W)))) * 4;
        return [px[k], px[k + 1], px[k + 2]];
      };
    }
    const geo = mesh.geometry, pos = geo.attributes.position, idx = geo.index!.array, box = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute), sz = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0)), ends: number[] = [], middle: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const cx = (pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2])) / 3, cy = (pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2])) / 3;
      const byPlace = Math.abs(cx - mid.x) <= cutAt * sz.x && cy >= box.min.y + floorAt * sz.y;
      const inMiddle = colorAt ? Math.abs(cx - mid.x) <= 0.47 * sz.x && cy >= box.min.y + floorAt * sz.y && isMiddle!(...colorAt(idx[i], idx[i + 1], idx[i + 2])) : byPlace;
      (inMiddle ? middle : ends).push(idx[i], idx[i + 1], idx[i + 2]);
    }
    return [ends, middle].map((list) => {
      const part = geo.clone(), m = new THREE.Mesh(part, mesh.material), h = new THREE.Group();
      part.setIndex(list);
      m.castShadow = m.receiveShadow = true;
      m.position.set(-mid.x, -box.min.y, -mid.z);
      h.add(m);
      h.scale.set(size[0] / sz.x, size[1] / sz.y, size[2] / sz.z);
      return h;
    });
  };

  // ---- the block: table, base, a sidewalk all around, lawns with trees and bushes, the street in front
  // with no sky the table shows only the shadow of the block
  const table = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), clear ? new THREE.ShadowMaterial({ opacity: 0.14 }) : new THREE.MeshStandardMaterial({ color: C.sky, roughness: 1, metalness: 0, envMapIntensity: 0 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.7;
  table.receiveShadow = true;
  scene.add(table);
  const blockW = X.baseR - X.baseL, blockX = (X.baseL + X.baseR) / 2, BACK = -7.0, FRONT = 11.95;
  rbox(blockW, 0.7, FRONT - BACK, 0.32, C.base, blockX, -0.35, (FRONT + BACK) / 2);
  // the sidewalk: grey tiles
  const tiles = paint(128, 128, (g, w, h) => {
    g.fillStyle = C.tile;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(96,100,112,.4)";
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  const walkW = blockW - 0.6, walkD = 9.45 - BACK - 0.3, walkZ = (9.45 + BACK + 0.3) / 2;
  tiles.repeat.set(walkW / 0.9, walkD / 0.9);
  rbox(walkW, 0.05, walkD, 0.02, C.tile, blockX, 0.015, walkZ).castShadow = false;
  flat(walkW - 0.1, walkD - 0.1, tiles, blockX, 0.042, walkZ);
  // trees, bushes, lamps and benches, all in clay
  const tree = (x: number, z: number, size = 1, planter = false, at = 0) => put(planter ? "treepot" : "tree", { fit: ["y", (planter ? 2.3 : 2.0) * size], spin: at * 1.3, light: planter ? 1.25 : 2.1 }, x, 0.05, z);
  const bush = (x: number, z: number, at = 0) => put("bush", { fit: ["x", 0.95], spin: at * 0.9, light: 1.5 }, x, 0.06, z);
  // a thing seen only at night: it is made always, and shows when the night is on
  const atNight = <T extends THREE.Object3D>(o: T) => { o.visible = night; nightOnly.push(o); return o; };
  const bulb = (x: number, y: number, z: number, power: number, far: number, parent: THREE.Object3D = scene, size = 0.13) => {
    const l = atNight(new THREE.PointLight(WARM, power, far, 1.6));
    l.position.set(x, y, z);
    parent.add(l);
    if (size) { const b = atNight(ball(size, glowMat("#ffd9a0"), x, y, z, parent)); b.castShadow = false; }
  };
  const lamp = (x: number, z: number) => { put("lamp", { fit: ["y", 2.0] }, x, 0.04, z); bulb(x, 1.74, z, 20, 8, scene, 0.17); };
  // at night the glass of the lamps and the windows of the booth shine by themselves: the light parts of the picture of the mesh glow warm,
  // so the light stays just inside the glass
  const nightGlow: THREE.MeshStandardMaterial[] = [];
  const glassGlow = (name: string) => whenReady(() => {
    let mesh!: StdMesh;
    lib[name].traverse((o: Traversed) => { if (o.isMesh) mesh = o; });
    const mat = mesh?.material, img = mat?.map?.image;
    if (!img) return;
    const cv = document.createElement("canvas"), N = 256;
    cv.width = cv.height = N;
    const g = cv.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img as Picture, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N);
    for (let k = 0; k < d.data.length; k += 4) { const on = d.data[k] > 170 && d.data[k + 1] > 140 && d.data[k] >= d.data[k + 2]; d.data[k] = d.data[k + 1] = d.data[k + 2] = on ? 255 : 0; }
    g.putImageData(d, 0, 0);
    const glass = new THREE.CanvasTexture(cv);
    glass.flipY = false; // like the picture of the mesh
    glass.colorSpace = THREE.SRGBColorSpace;
    mat.emissiveMap = glass;
    mat.emissive = new THREE.Color(0xffd9a0);
    mat.emissiveIntensity = night ? 1.6 : 0;
    mat.needsUpdate = true;
    nightGlow.push(mat);
  });
  glassGlow("lamp");
  glassGlow("booth");
  const bench = (x: number, z: number) => put("bench", { fit: ["x", 1.15] }, x, 0.04, z);
  // behind the lot: a lawn with a row of trees and bushes between them
  rbox(blockW - 1.3, 0.08, 1.9, 0.04, C.lawn, blockX, 0.06, Z.lawn).castShadow = false;
  [-11.4, -7.7, -4.0, -0.4, 3.3, 7.0, 10.9].forEach((x, i) => tree(x, Z.lawn + (i % 2 ? 0.2 : -0.15), i % 3 === 1 ? 1.5 : 1.25, false, i));
  [-9.5, -5.9, -2.2, 1.5, 5.2, 9.0].forEach((x, i) => bush(x, Z.lawn + 0.45, i));
  // in front of the wall: strips of lawn with bushes, then the sidewalk with small trees in planters, lamps, benches and a rack for bikes.
  // The trees are small and stay away from the robot, the bins, the mailbox and the front of the mail provider, so they hide nothing of the hall
  const GATE = [-11.4, -8.8];
  for (const [x0, x1] of [[X.lotL + 0.2, GATE[0] - 0.5], [GATE[1] + 0.5, X.lotR - 0.2]]) rbox(x1 - x0, 0.08, 0.85, 0.04, C.lawn, (x0 + x1) / 2, 0.06, Z.lawnF).castShadow = false;
  [-12.1, -7.6, -4.6, -1.4, 1.8, 5.0, 8.2, 11.4].forEach((x, i) => bush(x, Z.lawnF, i));
  [-12.5, -7.9, -4.6, -1.2, 2.2, 12.6].forEach((x, i) => tree(x, Z.walk, 0.74, true, i + 1));
  for (const x of [-13.0, -6.3, 0.5, 6.9, 13.0]) lamp(x, Z.walk + 0.5);
  for (const x of [4.9, 9.0]) bench(x, Z.walk - 0.2);
  put("bikerack", { yaw: Math.PI / 2, fit: ["x", 1.1] }, -6.0, 0.04, Z.walk - 0.1);
  // the street: darker asphalt, a dashed line, a light curb on the far side
  rbox(walkW, 0.06, 2.3, 0.03, C.street, blockX, 0.03, Z.street).castShadow = false;
  for (let x = X.baseL + 1.2; x <= X.baseR - 0.8; x += 2) rbox(0.8, 0.02, 0.09, 0.01, C.white, x, 0.07, Z.street).castShadow = false;
  rbox(walkW + 0.1, 0.1, 0.16, 0.04, C.cap, blockX, 0.04, 9.37).castShadow = false;
  // the cars and the mail van are meshes: each one is made as long as asked, set on the floor and painted in its color
  const cars: Car[] = [];
  const hslOf = (r: number, g: number, b: number) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1)), h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  };
  const rgbOf = (h: number, s: number, l: number) => {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2, i = Math.floor(h / 60) % 6;
    const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][i];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  };
  // the paint of the car comes blue: the blue parts take the hue of another color, the windows and the wheels stay
  const repaint = (map: THREE.Texture, hex: string) => {
    const im = map.image as Picture, cv = document.createElement("canvas");
    cv.width = im.width;
    cv.height = im.height;
    const g = cv.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(im, 0, 0);
    const data = g.getImageData(0, 0, cv.width, cv.height), px = data.data, n = parseInt(hex.slice(1), 16), to = hslOf(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    for (let i = 0; i < px.length; i += 4) {
      const [h, sat, l] = hslOf(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
      if (h < 185 || h > 240 || sat < 0.3 || l < 0.3) continue;
      const [r, gg, b] = rgbOf(to[0], c01(sat * (to[1] / 0.6)), c01(l * (to[2] / 0.6)));
      px[i] = r; px[i + 1] = gg; px[i + 2] = b;
    }
    g.putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    Object.assign(t, { flipY: map.flipY, colorSpace: map.colorSpace, wrapS: map.wrapS, wrapT: map.wrapT, channel: map.channel });
    return t;
  };
  const vehicle = (gltf: { scene: THREE.Group }, length: number, color: string | null) => {
    const g = new THREE.Group(), inner = gltf.scene.clone(true), box = new THREE.Box3().setFromObject(inner), size = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0)), k = length / Math.max(size.x, size.z);
    inner.traverse((o: Traversed) => {
      if (!o.isMesh) return;
      const old = o.material, mat = new THREE.MeshStandardMaterial({ map: color && old.map ? repaint(old.map, color) : old.map, roughness: 0.9, metalness: 0, envMapIntensity: 0.25 });
      o.material = mat;
      o.castShadow = o.receiveShadow = true;
    });
    inner.scale.setScalar(k);
    inner.position.set(-mid.x * k, -box.min.y * k, -mid.z * k);
    const turn = new THREE.Group();
    turn.rotation.y = size.z > size.x ? -Math.PI / 2 : 0; // its nose goes to +x of the group
    turn.add(inner);
    g.add(turn);
    scene.add(g);
    return g;
  };
  const park = (g: THREE.Group, x: number, z: number, yaw: number) => { g.position.set(x, 0.07, z); g.rotation.y = yaw; return g; };
  const LOT_Z = [-2.3, -0.85, 0.6, 2.05, 3.5, 4.95], lots = [0, 1, 2, 3].map((c) => {
    const g = new THREE.Group(), x = X.hallL + 1.35 + 2.35 * c;
    g.position.set(x, 0, 0);
    scene.add(g);
    for (let r = 0; r <= LOT_Z.length; r++) rbox(2.0, 0.02, 0.07, 0.01, C.white, 0, 0.11, LOT_Z[0] - 0.725 + 1.45 * r, g).castShadow = false;
    return { g, right: x + 1.0, show: 1 };
  });
  let gone = false;
  whenReady(() => {
    const carG = { scene: lib.car }, vanG = { scene: lib.van };
    // the parked cars and the mail van, in the columns of parking places at the left of the belts
    const PLAN = [["van", C.batch, C.coral, null, "#6fa56c", C.urgent], [C.urgent, null, C.batch, "#f1e7d2", C.coral, null], [null, "#6fa56c", C.batch, null, C.urgent, "#f1e7d2"], [C.coral, C.batch, null, "#f1e7d2", null, "#6fa56c"]];
    lots.forEach((lot, c) => PLAN[c].forEach((what, r) => {
      if (!what) return;
      const g = what === "van" ? vehicle(vanG, 1.95, null) : vehicle(carG, 1.6, what === C.batch ? null : what);
      scene.remove(g);
      lot.g.add(g);
      park(g, 0, LOT_Z[r], c % 2 ? Math.PI : 0).position.y = 0.11;
    }));
    // on the street: one car each way
    cars.push({ g: park(vehicle(carG, 1.6, C.coral), -6, Z.street + 0.5, 0), dir: 1 }, { g: park(vehicle(carG, 1.6, "#f1e7d2"), 4, Z.street - 0.5, Math.PI), dir: -1 });
    // at night the cars on the street have their headlights on: the two lamps drawn on the nose of the car glow, and each one
    // throws a weak beam on the road, a little ahead of the car, that opens and fades out slowly
    const BEAM = { long: 2.3, wide: 1.9, gap: 0.12 };
    // the lamps of the picture: light grey parts of the triangles at the front of the mesh, at half height and away from the middle
    const lampMap = (() => {
      let mesh!: StdMesh;
      lib.car.traverse((o: Traversed) => { if (o.isMesh) mesh = o; });
      const geo = mesh.geometry, P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, N = 512;
      geo.computeBoundingBox();
      const bb = geo.boundingBox!, size = bb.getSize(V(0, 0, 0)), mid = bb.getCenter(V(0, 0, 0)), at = (k: number) => (I ? I.getX(k) : k);
      const where = document.createElement("canvas");
      where.width = where.height = N;
      const w2 = where.getContext("2d", { willReadFrequently: true })!;
      w2.fillStyle = w2.strokeStyle = "#fff";
      w2.lineWidth = 2;
      for (let k = 0; k < (I ? I.count : P.count); k += 3) {
        let x = 0, y = 0, z = 0;
        for (let j = 0; j < 3; j++) { const i = at(k + j); x += P.getX(i) / 3; y += P.getY(i) / 3; z += P.getZ(i) / 3; }
        const up = (y - bb.min.y) / size.y; // the nose of the mesh is at its -z
        if (z > bb.min.z + 0.3 * size.z || up < 0.33 || up > 0.66 || Math.abs(x - mid.x) < 0.13 * size.x) continue;
        w2.beginPath();
        for (let j = 0; j < 3; j++) { const i = at(k + j); w2[j ? "lineTo" : "moveTo"](U.getX(i) * N, U.getY(i) * N); }
        w2.closePath();
        w2.fill();
        w2.stroke();
      }
      const cv = document.createElement("canvas");
      cv.width = cv.height = N;
      const g2 = cv.getContext("2d", { willReadFrequently: true })!;
      g2.drawImage(mesh.material.map!.image as Picture, 0, 0, N, N);
      const front = w2.getImageData(0, 0, N, N).data, d = g2.getImageData(0, 0, N, N), px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const hi = Math.max(px[i], px[i + 1], px[i + 2]), lo = Math.min(px[i], px[i + 1], px[i + 2]), on = front[i] > 100 && lo > 150 && hi - lo < 50;
        px[i] = px[i + 1] = px[i + 2] = on ? 255 : 0;
      }
      g2.putImageData(d, 0, 0);
      const map = new THREE.CanvasTexture(cv);
      Object.assign(map, { flipY: mesh.material.map!.flipY, colorSpace: THREE.SRGBColorSpace });
      return map;
    })();
    let beamMat: THREE.MeshBasicMaterial | null = null;
    const beamOf = (w: number) => {
      const cv = document.createElement("canvas"), W = 256, H = 160, g2 = cv.getContext("2d")!, fade = g2.createLinearGradient(0, 0, W, 0);
      cv.width = W;
      cv.height = H;
      for (const [at, a] of [[0, 0.32], [0.15, 0.27], [0.35, 0.18], [0.55, 0.1], [0.75, 0.04], [0.9, 0.012], [1, 0]]) fade.addColorStop(at, `rgba(255,236,190,${a})`);
      g2.filter = "blur(8px)";
      g2.fillStyle = fade;
      for (const side of [-1, 1]) {
        const mid = H / 2 + (side * 0.275 * w * H) / BEAM.wide, out = side * 18; // each cone opens wide, a little more to its own side
        g2.beginPath();
        g2.moveTo(2, mid - 7); g2.lineTo(W, mid - 44 + out); g2.lineTo(W, mid + 44 + out); g2.lineTo(2, mid + 7);
        g2.closePath();
        g2.fill();
      }
      const map = new THREE.CanvasTexture(cv);
      map.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    };
    for (const car of cars) {
      // the size of the car, measured standing at the middle
      const at = car.g.position.clone(), yaw = car.g.rotation.y;
      car.g.position.set(0, 0, 0);
      car.g.rotation.y = 0;
      car.g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(car.g), w = box.max.z - box.min.z;
      car.g.position.copy(at);
      car.g.rotation.y = yaw;
      // each car has its own paint and beams, so it can fade by itself at the ends of the street
      car.meshes = [];
      car.g.traverse((o: Traversed) => {
        if (!o.isMesh) return;
        Object.assign(o.material, { transparent: true, emissiveMap: lampMap, emissiveIntensity: night ? 1.6 : 0 });
        o.material.emissive = new THREE.Color("#fff1cf");
        o.material.needsUpdate = true;
        nightGlow.push(o.material);
        car.meshes!.push(o);
      });
      beamMat ??= beamOf(w);
      car.beamMat = beamMat.clone();
      const beam = atNight(new THREE.Mesh(new THREE.PlaneGeometry(BEAM.long, BEAM.wide), car.beamMat));
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(box.max.x + BEAM.gap + BEAM.long / 2, 0.02, 0);
      beam.renderOrder = 2;
      car.g.add(beam);
    }
  });

  // ---- the lot: a brick wall around it with a gate, the hall with half walls and no roof
  rbox(X.lotR - X.lotL, 0.05, Z.lotFront - Z.lotBack, 0.02, C.lot, (X.lotL + X.lotR) / 2, 0.035, (Z.lotFront + Z.lotBack) / 2).castShadow = false;
  const brickMap = paint(256, 64, (g, w, h) => {
    g.fillStyle = C.brick;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(120,108,92,.42)";
    g.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      const y = (r * h) / 3;
      g.beginPath(); g.moveTo(0, y + 1); g.lineTo(w, y + 1); g.stroke();
      for (let x = r % 2 ? 32 : 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / 3); g.stroke(); }
    }
  });
  brickMap.wrapS = brickMap.wrapT = THREE.RepeatWrapping;
  const brickWall = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.7)), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i < n; i++) put("wall", alongX ? { yaw: Math.PI / 2, size: [len / n + 0.02, 0.74, 0.36] } : { size: [0.36, 0.74, len / n + 0.02] }, x0 + ((x1 - x0) * (i + 0.5)) / n, 0.04, z0 + ((z1 - z0) * (i + 0.5)) / n);
  };
  brickWall(X.lotL, Z.lotBack, X.lotR, Z.lotBack);
  brickWall(X.lotL, Z.lotBack, X.lotL, Z.lotFront);
  brickWall(X.lotR, Z.lotBack, X.lotR, Z.lotFront);
  brickWall(X.lotL, Z.lotFront, GATE[0], Z.lotFront);
  brickWall(GATE[1], Z.lotFront, X.lotR, Z.lotFront);
  put("gate", { size: [GATE[1] - GATE[0] + 0.44, 1.0, 0.44] }, (GATE[0] + GATE[1]) / 2, 0.04, Z.lotFront);
  // the floor of the hall, its safety lines, its half walls
  const hallW = X.prov - X.hallL, hallD = Z.hallFront - Z.hallBack, hallX = (X.prov + X.hallL) / 2, hallZ = (Z.hallFront + Z.hallBack) / 2;
  rbox(hallW, 0.06, hallD, 0.02, C.floor, hallX, 0.06, hallZ).castShadow = false;
  rbox(hallW + 0.35, Y.wallBack, 1.0, 0.1, C.wall, hallX, Y.wallBack / 2, Z.hallBack - 0.32);
  rbox(hallW + 0.5, 0.12, 1.14, 0.05, C.cap, hallX, Y.wallBack + 0.04, Z.hallBack - 0.32);
  for (const z of [-3.25, -2.75]) rbox(0.05, 0.5, 0.26, 0.02, "#2b3350", X.hallL - 0.19, 1.25, z - 0.32).castShadow = false;

  // ---- belts: a dark body with a top that runs, light rails and legs
  const stripes = () => {
    const t = paint(64, 16, (g, w, h) => {
      g.fillStyle = C.belt;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#313b59";
      g.fillRect(0, 0, 9, h);
      g.fillRect(32, 0, 9, h);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // along x from x0 to x1 at z; the top runs to +x for dir 1. turn it for a belt along z.
  const belt = (x0: number, x1: number, z: number, top: number, width: number, parent: THREE.Object3D = scene) => {
    const len = x1 - x0, g = new THREE.Group(), map = stripes();
    g.position.set((x0 + x1) / 2, 0, z);
    parent.add(g);
    map.repeat.set(len / 0.62, 1);
    const n = Math.max(1, Math.round(len / 2.6));
    for (let i = 0; i < n; i++) put("belt", { size: [len / n, top + 0.03, width + 0.12] }, -len / 2 + (len / n) * (i + 0.5), 0.06, 0, g);
    flat(len - 0.34, width - 0.2, map, 0, top + 0.05, 0, g).castShadow = false;
    return { g, map, len, n, top };
  };
  // the belt model is high at both ends (its rollers stand over the belt) and a belt is a few of them in a row: a letter goes
  // over the rollers of each joint, not through them. beltTop is the highest point of the model in 40 slices along its length,
  // as a part of its height
  let beltTop: number[] | null = null;
  whenReady(() => {
    const N = 40, top = new Array<number>(N).fill(0), box = new THREE.Box3().setFromObject(lib.belt), size = box.getSize(V(0, 0, 0)), v = V(0, 0, 0);
    lib.belt.updateMatrixWorld(true);
    lib.belt.traverse((o: Traversed) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const k = Math.min(N - 1, Math.floor(((v.x - box.min.x) / size.x) * N));
        top[k] = Math.max(top[k], (v.y - box.min.y) / size.y);
      }
    });
    beltTop = top;
  });
  // how much a letter at x on belt b goes up to pass over the rollers under it: what is under the stripes of the belt does not show,
  // so only what stands over them counts. The whole length of the letter counts
  const overRollers = (b: Belt, x: number) => {
    if (!beltTop) return 0;
    const len = b.len * b.g.scale.x, x0 = b.g.position.x - len / 2, step = len / b.n, N = beltTop.length;
    let hi = 0;
    for (let k = -6; k <= 6; k++) {
      const u = (x + (k / 6) * (ENV.w / 2) - x0) / step;
      if (u < 0 || u > b.n) continue;
      const f = (u - Math.floor(u)) * N - 0.5, i = Math.max(0, Math.floor(f)), j = Math.min(N - 1, i + 1), w = c01(f - i);
      hi = Math.max(hi, beltTop[i] * (1 - w) + beltTop[j] * w);
    }
    return Math.max(0, 0.06 + hi * (b.top + 0.03) + 0.004 - (b.top + 0.05));
  };
  // it goes up at once and comes down soft
  const lift = (o: { lift?: number }, b: Belt, x: number, dt: number) => (o.lift = Math.max(overRollers(b, x), (o.lift ?? 0) - dt * 0.5));
  const laneW = 0.9;
  const farBelt = belt(X.beltL, X.beltR, Z.far, Y.lane, laneW), nearBelt = belt(X.beltL, X.beltR, Z.near, Y.lane, laneW);
  const midRail = rbox(X.beltR - X.beltL, 0.1, 0.08, 0.03, "#2c3861", (X.beltL + X.beltR) / 2, Y.lane + 0.03, (Z.far + Z.near) / 2);
  const retBelt = belt(X.beltL, 7.5, Z.ret, Y.ret, 0.8);
  // the belt in front has a light railing on its outer side, like the one of the picture
  rbox(retBelt.len, 0.05, 0.05, 0.02, C.rail, 0, Y.ret + 0.34, 0.5, retBelt.g);
  for (let i = 0; i <= 9; i++) rbox(0.05, 0.36, 0.05, 0.02, C.rail, -retBelt.len / 2 + 0.2 + ((retBelt.len - 0.4) * i) / 9, Y.ret + 0.17, 0.5, retBelt.g).castShadow = false;
  // the belts start where the bays start: with few apps they are short and the parking places take the room at the left
  let edge = -5.5, edgeTo = -5.5;
  // the robot at the end of that belt: it takes each letter that came back and puts it on the urgent lane
  const BOT = { x: 0, z: (Z.near + Z.ret) / 2, side: 0.7, up: 1.3, pickX: 0, dropX: 0 } as Robot;
  BOT.reach = Math.hypot(BOT.side, Z.ret - BOT.z);
  BOT.yawPick = Math.atan2(BOT.side, Z.ret - BOT.z);
  BOT.yawDrop = Math.atan2(BOT.side, Z.near - BOT.z);
  const setEdge = () => {
    for (const [b, x1] of [[farBelt, X.beltR], [nearBelt, X.beltR], [retBelt, 7.5]] as const) {
      const len = x1 - edge;
      b.g.scale.x = len / b.len;
      b.g.position.x = (edge + x1) / 2;
      b.map.repeat.x = len / 0.62;
    }
    midRail.scale.x = (X.beltR - edge) / (X.beltR - X.beltL);
    midRail.position.x = (edge + X.beltR) / 2;
    BOT.x = edge - 0.5;
    BOT.pickX = BOT.dropX = BOT.x + BOT.side;
  };
  setEdge();
  const botTurn = new THREE.Group();
  botTurn.position.set(BOT.x, 0, BOT.z);
  botTurn.rotation.y = BOT.yawPick;
  scene.add(botTurn);
  // the mesh stands straight up. Its joints are at these heights (the whole arm is 1 high): the bones start there, and each point of the
  // mesh follows the bone of its part, half and half at a joint
  const ARM = { s: 3.6, joints: [0.256, 0.413, 0.587, 0.752], bones: [] as THREE.Bone[] }, armBox = new THREE.Group();
  armBox.scale.setScalar(ARM.s);
  botTurn.add(armBox);
  whenReady(() => {
    let mesh!: StdMesh;
    lib.arm.traverse((o: Traversed) => { if (o.isMesh) mesh = o; });
    const geo = mesh.geometry.clone(), box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position as THREE.BufferAttribute), mid = box.getCenter(V(0, 0, 0));
    geo.translate(-mid.x, -box.min.y, -mid.z);
    const pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), J = ARM.joints;
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i);
      let b = 0;
      for (let q = 0; q < 4; q++) if (y > J[q]) b = q + 1;
      si[i * 4] = b;
      sw[i * 4] = 1;
      for (let q = 0; q < 4; q++) { const d = (y - J[q]) / 0.03; if (Math.abs(d) < 0.5) { si[i * 4] = q; si[i * 4 + 1] = q + 1; sw[i * 4] = 0.5 - d; sw[i * 4 + 1] = 0.5 + d; } }
    }
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    const skin = new THREE.SkinnedMesh(geo, mesh.material), bones = [0, 1, 2, 3, 4].map(() => new THREE.Bone());
    for (let q = 1; q < 5; q++) { bones[q].position.y = J[q - 1] - (q > 1 ? J[q - 2] : 0); bones[q - 1].add(bones[q]); }
    skin.add(bones[0]);
    skin.bind(new THREE.Skeleton(bones));
    skin.castShadow = skin.receiveShadow = true;
    skin.frustumCulled = false;
    armBox.add(skin);
    ARM.bones = bones;
    setBot();
  });
  const bot: BotState = { step: "rest", t: 0, yaw: BOT.yawPick, y: BOT.up - 0.25, held: null };
  // the arm reaches the hand by its two parts: the elbow stays up
  const setBot = () => {
    botTurn.rotation.y = bot.yaw;
    botTurn.position.x = BOT.x;
    if (ARM.bones.length) {
      // the hand points down over the place asked. The first part leans a little, the next two reach the wrist with the elbow up
      const J = ARM.joints, B = ARM.bones, l1 = J[1] - J[0], l2 = J[2] - J[1], l3 = J[3] - J[2], wz = BOT.reach / ARM.s, wy = bot.y / ARM.s + (1 - J[3]), a1 = 0.15;
      const pz = Math.sin(a1) * l1, py = J[0] + Math.cos(a1) * l1, d = Math.min(l2 + l3 - 0.002, Math.hypot(wz - pz, wy - py));
      const a2 = Math.atan2(wz - pz, wy - py) - Math.acos(c01((l2 * l2 + d * d - l3 * l3) / (2 * l2 * d))), ez = pz + Math.sin(a2) * l2, ey = py + Math.cos(a2) * l2, a3 = Math.atan2(wz - ez, wy - ey);
      B[1].rotation.x = a1;
      B[2].rotation.x = a2 - a1;
      B[3].rotation.x = a3 - a2;
      B[4].rotation.x = Math.PI - a3;
      // the hand turns on its own axis against the turn of the base, so the letter keeps the heading of the belts from one belt to the other
      B[4].rotation.y = bot.yaw - BOT.yawPick;
    }
    if (bot.held) {
      bot.held.g.position.set(BOT.x + Math.sin(bot.yaw) * BOT.reach, bot.y - 0.115, BOT.z + Math.cos(bot.yaw) * BOT.reach);
      bot.held.g.rotation.y = 0;
    }
  };
  setBot();

  // ---- envelopes
  const envMap = (kind: EnvKind) => paint(128, 92, (g, w, h) => {
    const band = { batch: C.batch, urgent: C.urgent, retry: C.coral, lost: C.coral, other: "#8e95a1" }[kind];
    g.fillStyle = kind === "other" ? "#dcdde0" : C.white;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = band;
    g.lineWidth = 7;
    g.lineJoin = "round";
    g.beginPath(); g.moveTo(6, 8); g.lineTo(w / 2, h * 0.56); g.lineTo(w - 6, 8); g.stroke();
    if (kind === "urgent") { g.fillStyle = band; for (let x = 0; x < w; x += 20) { g.fillRect(x, h - 9, 11, 9); g.fillRect(x + 8, 0, 11, 6); } }
    if (kind === "retry" || kind === "lost") { g.lineWidth = 6; g.beginPath(); g.arc(w - 30, h - 28, 15, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w - 40, h - 28); g.lineTo(w - 20, h - 28); g.stroke(); }
    g.strokeStyle = "rgba(60,66,90,.28)";
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  const ENV = { w: 0.68, d: 0.48 };
  const envTop = {} as Record<EnvKind, THREE.MeshStandardMaterial>;
  for (const k of ["batch", "urgent", "retry", "lost", "other"] as const) envTop[k] = new THREE.MeshStandardMaterial({ map: envMap(k), roughness: 0.9, metalness: 0, envMapIntensity: 0.3 });
  const envTopGeo = new THREE.PlaneGeometry(ENV.w - 0.02, ENV.d - 0.02);
  const envelope = (kind: EnvKind, parent: THREE.Object3D = scene) => {
    const g = new THREE.Group();
    const body = shadowed(new THREE.Mesh(boxGeo(ENV.w, 0.07, ENV.d, 0.03), clay(kind === "other" ? "#d5d6da" : C.white)));
    const top = new THREE.Mesh(envTopGeo, envTop[kind]);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.037;
    top.receiveShadow = true;
    g.add(body, top);
    g.userData = { top, body };
    parent.add(g);
    return g;
  };
  const pool: Record<LetterKind, THREE.Group[]> = { batch: [], urgent: [], retry: [], lost: [] };
  const letters: Letter[] = [];
  const takeLetter = (kind: LetterKind) => {
    const g = pool[kind].pop() ?? envelope(kind);
    g.visible = true;
    g.rotation.set(0, 0, 0);
    const l: Letter = { g, kind, phase: "feeder", row: null, t: 0, x: 0 };
    letters.push(l);
    return l;
  };
  const dropLetter = (l: Letter) => {
    l.g.visible = false;
    pool[l.kind].push(l.g);
    letters.splice(letters.indexOf(l), 1);
  };

  // ---- the mail provider: the big building at the end of the belt, its shelf is the email of 24 hours
  const prov = new THREE.Group();
  scene.add(prov);
  const provW = X.provR - X.prov, provX = (X.prov + X.provR) / 2, PROV_Z0 = 1.47, PROV_Z1 = 5.9, provD = PROV_Z1 - PROV_Z0, provZ = (PROV_Z0 + PROV_Z1) / 2, PROV_H = 3.46;
  rbox(provW, 0.1, provD, 0.03, "#dfd9cf", provX, 0.08, provZ, prov).castShadow = false;
  put("provider", { size: [provW, PROV_H, provD] }, provX, 0.08, provZ, prov);
  // at night: a warm lamp in the open front of the building, and two tall posts whose wide soft light falls over the bays and the lanes
  bulb(provX + 0.45, 1.9, PROV_Z1 + 0.25, 30, 9, prov, 0);
  bulb(provX + 0.45, 0.6, PROV_Z1 + 0.9, 10, 5, prov, 0);
  {
    // a post has its arm and lamp turned to where it lights. It is tall, so the lamp shows over the chip of the mail provider, and grey, so it
    // shows on the dark sky too. The glass under the lamp is plain by day; at night it shines, with a soft halo
    const POST = { h: 6.6, arm: 1.0, tilt: 0.55, color: "#6b7388" };
    const haloMap = (() => {
      const cv = document.createElement("canvas"), N = 128, g = cv.getContext("2d")!, fade = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
      cv.width = cv.height = N;
      for (const [at, a] of [[0, 0.75], [0.2, 0.42], [0.45, 0.16], [0.7, 0.05], [1, 0]]) fade.addColorStop(at, `rgba(236,243,255,${a})`);
      g.fillStyle = fade;
      g.fillRect(0, 0, N, N);
      const map = new THREE.CanvasTexture(cv);
      map.colorSpace = THREE.SRGBColorSpace;
      return map;
    })();
    const glass = new THREE.MeshStandardMaterial({ color: "#d9dde4", roughness: 0.5, metalness: 0, emissive: new THREE.Color(0xf4f8ff), emissiveIntensity: night ? 1.6 : 0 });
    nightGlow.push(glass);
    const lightPost = (x: number, z: number, aim: V3, power: number) => {
      const post = new THREE.Group(), head = new THREE.Group();
      post.position.set(x, 0.08, z);
      post.rotation.y = Math.atan2(-(aim.z - z), aim.x - x);
      scene.add(post);
      rbox(0.42, 0.14, 0.42, 0.05, POST.color, 0, 0.07, 0, post);
      rbox(0.15, POST.h, 0.15, 0.06, POST.color, 0, POST.h / 2, 0, post);
      rbox(POST.arm, 0.1, 0.1, 0.04, POST.color, POST.arm / 2 - 0.05, POST.h - 0.05, 0, post);
      head.position.set(POST.arm, POST.h - 0.1, 0);
      head.rotation.z = POST.tilt; // the glass looks down and toward the hall
      post.add(head);
      rbox(0.74, 0.2, 0.48, 0.07, C.navy, 0, 0, 0, head);
      rbox(0.62, 0.05, 0.38, 0.02, glass, 0, -0.1, 0, head).castShadow = false;
      post.updateMatrixWorld(true);
      const halo = atNight(new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      head.localToWorld(halo.position.set(0, -0.16, 0));
      halo.scale.setScalar(1.5);
      scene.add(halo);
      const flood = atNight(new THREE.SpotLight(0xf4f8ff, power, 0, 0.8, 1, 1.7));
      head.localToWorld(flood.position.set(0, -0.2, 0));
      flood.target.position.copy(aim);
      scene.add(flood, flood.target);
    };
    // one behind the mail provider, turned to the middle of the hall; one at the back left corner, turned to the parking lot or, with many
    // apps, to the left end of the hall. It is nearer to what it lights, so its light is weaker
    lightPost(11.6, -1.2, V(-1.5, 0, 1.6), 70);
    lightPost(-12.2, -3.95, V(-7.5, 0, 1.6), 45);
  }
  // the belts go into the building through a low dark opening in its left wall, with a navy frame. The wall of the mesh is at 1% of its width
  {
    const face = X.prov + 0.01 * provW, z0 = Z.far - laneW / 2 - 0.08, z1 = Z.ret + 0.6, top = Y.lane + 0.2, mid = (z0 + z1) / 2; // just around the belts and the letters on them
    rbox(0.05, top - 0.1, z1 - z0, 0.02, "#10162a", face - 0.02, 0.1 + (top - 0.1) / 2, mid, prov).castShadow = false;
    rbox(0.16, 0.16, z1 - z0 + 0.3, 0.05, C.navy, face - 0.06, top + 0.08, mid, prov);
    for (const z of [z0 - 0.08, z1 + 0.08]) rbox(0.16, top + 0.08, 0.16, 0.05, C.navy, face - 0.06, (top + 0.08) / 2 + 0.04, z, prov);
  }
  // the letters of the mesh came out unreadable: a thick sign goes into the wall over them and stands out of it, with the name on its face
  // the name stands in the middle of the sign as the camera sees it: the camera is on the left, so the left end looks longer
  // and the name goes a little to the left of the true middle
  // the frames around the open front are the same on both sides, so the sign is in the middle of the building, and each end of it
  // stands on the frame of its side at the same place (the frames go from 11.5% to 21.5% and from 77.5% to 89.5% of the width)
  const SIGN_X = provX;
  rbox(3.23, 0.84, 0.7, 0.08, "#22386e", SIGN_X, 2.8, PROV_Z1 - 0.24, prov);
  sign("MAIL", 2.1, 0.56, "#ffffff", SIGN_X - 0.12, 2.8, PROV_Z1 + 0.115, prov);
  // the shelf, seen through the open front
  const rackW = RACK.cols * (RACK.w + 0.08) + 0.1, rackH = RACK.rows * (RACK.h + 0.1), rackZ = PROV_Z1 - 0.3, rackY0 = 0.34;
  const rack = new THREE.Group();
  rack.position.set(provX + 0.45, 0, rackZ);
  prov.add(rack);
  rack.scale.setScalar(Math.min(1.9 / rackW, 1.75 / (rackH + 0.6)));
  for (let c = 0; c <= RACK.cols; c++) rbox(0.08, rackH + 0.5, 0.7, 0.03, C.navy, -rackW / 2 + 0.05 + c * (RACK.w + 0.08), (rackH + 0.5) / 2 + 0.1, 0, rack);
  for (let r = 0; r <= RACK.rows; r++) rbox(rackW, 0.05, 0.72, 0.02, "#59627d", 0, rackY0 - 0.06 + r * (RACK.h + 0.1), 0, rack).castShadow = false;
  const slots: Slot[] = [];
  for (let r = 0; r < RACK.rows; r++) for (let c = 0; c < RACK.cols; c++) {
    const g = new THREE.Group();
    g.position.set(-rackW / 2 + 0.09 + RACK.w / 2 + c * (RACK.w + 0.08), rackY0 + RACK.h / 2 - 0.02 + r * (RACK.h + 0.1), 0.02);
    rack.add(g);
    rbox(RACK.w - 0.04, RACK.h - 0.04, 0.62, 0.06, C.white, 0, 0, 0, g);
    rbox(RACK.w - 0.02, 0.1, 0.64, 0.04, C.batch, 0, -RACK.h / 2 + 0.1, 0, g).castShadow = false;
    g.scale.setScalar(0.001);
    g.visible = false;
    slots.push({ g, on: 0, to: 0 });
  }
  const holdLine = rbox(rackW + 0.7, 0.11, 0.11, 0.05, glowMat(C.coral), 0, 1, 0.44, rack);
  holdLine.castShadow = false;
  const holdFlag = rbox(0.34, 0.3, 0.1, 0.05, C.coral, rackW / 2 + 0.36, 1, 0.42, rack);
  // ---- the status lamps: a wall lamp made in code, like the picture of the image model: a navy plate with round corners and soft edges,
  // and a glass half dome on it. The glass shows the color of the state. The lamp is 1 wide and LAMP_D deep, its back is flat and at
  // the back of its box, so a lamp of size s on a wall at z = w stands at w + LAMP_D * s / 2
  const LAMP_D = 0.403;
  const sconce = (() => {
    const g = new THREE.Group(), plateD = 0.12, bevel = 0.03, side = 1 - 2 * bevel, r = 0.17, domeR = 0.34, s = new THREE.Shape();
    s.moveTo(-side / 2 + r, -side / 2);
    s.lineTo(side / 2 - r, -side / 2);
    s.quadraticCurveTo(side / 2, -side / 2, side / 2, -side / 2 + r);
    s.lineTo(side / 2, side / 2 - r);
    s.quadraticCurveTo(side / 2, side / 2, side / 2 - r, side / 2);
    s.lineTo(-side / 2 + r, side / 2);
    s.quadraticCurveTo(-side / 2, side / 2, -side / 2, side / 2 - r);
    s.lineTo(-side / 2, -side / 2 + r);
    s.quadraticCurveTo(-side / 2, -side / 2, -side / 2 + r, -side / 2);
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: plateD - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 }), clay(C.navy));
    plate.position.set(0, 0.5, -LAMP_D / 2 + bevel);
    plate.castShadow = plate.receiveShadow = true;
    // the glass: white in its middle and a little grey at its edge, like the shade of the picture
    const shade = paint(4, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, "#f1f1f1"); gr.addColorStop(1, "#c9ccd2"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(domeR, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade }));
    dome.rotation.x = Math.PI / 2;
    dome.scale.y = (LAMP_D - plateD) / domeR;
    dome.position.set(0, 0.5, -LAMP_D / 2 + plateD - 0.01);
    dome.userData.glass = true;
    g.add(plate, dome);
    return g;
  })();
  const statusLamp = (parent: THREE.Object3D, color: string) => {
    const h = new THREE.Group();
    h.userData.color = color;
    h.userData.k = 1;
    parent.add(h);
    const f = sconce.clone();
    // the glass is lit by itself, day and night, in the color of the state; its shade gives it light and shade
    f.traverse((m: Traversed<THREE.MeshBasicMaterial>) => { if (m.isMesh && m.userData.glass) m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), map: m.material.map, toneMapped: false }); });
    h.add(f);
    return h;
  };
  // k above 1 makes the glass brighter, for a short flash
  const lampColor = (h: THREE.Object3D, color: string, k = 1) => {
    h.userData.color = color;
    h.userData.k = k;
    h.traverse((m: Traversed<THREE.MeshBasicMaterial>) => { if (m.isMesh && m.userData.glass) m.material.color.set(color).multiplyScalar(k); });
  };
  // the lamp of the provider: on its front wall, at the left of the frame of the open front, centered on the groove of that wall
  // (at 8.3% of the width), under the sign. That wall is at 95% of the depth of the mesh
  const PROV_LAMP = 0.26, provLamp = statusLamp(prov, C.green);
  provLamp.scale.setScalar(PROV_LAMP);
  provLamp.position.set(X.prov + 0.083 * provW, 1.6, PROV_Z0 + 0.95 * provD + (LAMP_D * PROV_LAMP) / 2 - 0.01);
  // the two bins beside the door: coral for the email that was not sent, grey for the email refused for another reason
  const bin = (x: number, z: number, color: string, kind: EnvKind) => {
    const g = new THREE.Group();
    g.position.set(x, 0.09, z);
    scene.add(g);
    put("bin", { yaw: Math.PI / 2, size: [0.98, 0.56, 0.78], plain: color === C.coral ? null : color }, 0, 0, 0, g);
    const items = [0, 1, 2, 3].map((i) => {
      const e = envelope(kind, g);
      e.position.set((i % 2 ? 0.08 : -0.07), 0.16 + i * 0.09, (i % 2 ? -0.03 : 0.05));
      e.rotation.set(0.22 * (i % 2 ? 1 : -1), 0.5 * i, 0.18);
      e.scale.setScalar(0.9);
      e.visible = false;
      return e;
    });
    return { g, items };
  };
  const lostBin = bin(5.6, 5.75, C.coral, "lost"), otherBin = bin(4.5, 5.75, C.grey, "other");
  // the street mailbox beside the bins: the email that was not sent because the daily quota of the provider was used up.
  // It spills over as the number grows: letters stick out of its slot, then pile on its roof and lean on its sides. Its slot faces the street
  const MAILBOX = { x: 3.2, z: 5.8, h: 1.45, front: 0.4, slotY: 1.15 };
  const mailbox = new THREE.Group();
  mailbox.position.set(MAILBOX.x, 0.09, MAILBOX.z);
  scene.add(mailbox);
  put("mailbox", { size: [0.74, MAILBOX.h, 0.8] }, 0, 0, 0, mailbox);
  // each letter of the pile: from what number on it shows, where it lies, how it is turned
  const SPILL: [number, [number, number, number], [number, number, number]][] = [
    [0, [0, MAILBOX.slotY, MAILBOX.front + 0.06], [0.25, 0.1, 0]],
    [20, [0.03, MAILBOX.slotY + 0.035, MAILBOX.front + 0.04], [0.15, -0.25, 0]],
    [50, [-0.04, MAILBOX.slotY + 0.065, MAILBOX.front + 0.05], [0.3, 0.35, 0]],
    [80, [0.02, MAILBOX.h + 0.025, 0.05], [0, 0.3, 0]],
    [120, [0.43, 0.2, 0.05], [0, 0.2, -1.3]],
    [200, [-0.04, MAILBOX.h + 0.05, -0.02], [0, -0.5, 0.05]],
    [300, [-0.43, 0.2, 0.1], [0, -0.2, 1.3]],
    [500, [0.15, 0.2, MAILBOX.front + 0.06], [1.3, 0.2, 0]],
    [500, [0.03, MAILBOX.h + 0.075, 0.08], [0, 1.2, -0.05]],
    [800, [-0.12, 0.2, MAILBOX.front + 0.07], [1.25, -0.3, 0]],
  ];
  const spill = SPILL.map(([from, at, turn]) => {
    const e = envelope("lost", mailbox);
    e.position.set(...at);
    e.rotation.set(...turn);
    e.scale.setScalar(0.55);
    e.visible = false;
    e.userData.from = from;
    return e;
  });
  // the signal post beside the mailbox: its glass is grey when nothing was refused for the quota in 24 hours, and blinks
  // between off and a color when something was: soft pink for the last 24 hours, coral and faster when it happens now
  put("signal", { fit: ["y", 1.9] }, MAILBOX.x - 0.75, 0.09, MAILBOX.z + 0.05);
  let signalMat: THREE.MeshStandardMaterial | null = null, overDay = 0;
  whenReady(() => {
    let mesh!: StdMesh;
    lib.signal.traverse((o: Traversed) => { if (o.isMesh) mesh = o; });
    const mat = mesh?.material, img = mat?.map?.image;
    if (!img) return;
    const N = 256, glass = document.createElement("canvas"), paint = document.createElement("canvas");
    glass.width = glass.height = paint.width = paint.height = N;
    const g1 = glass.getContext("2d", { willReadFrequently: true })!, g2 = paint.getContext("2d", { willReadFrequently: true })!;
    g1.drawImage(img as Picture, 0, 0, N, N);
    g2.drawImage(img as Picture, 0, 0, N, N);
    const a = g1.getImageData(0, 0, N, N), b = g2.getImageData(0, 0, N, N);
    for (let k = 0; k < a.data.length; k += 4) {
      // the white glass of the picture: it becomes a grey glass when off, and the part that glows
      const on = a.data[k] > 185 && a.data[k + 1] > 185 && a.data[k + 2] > 175;
      a.data[k] = a.data[k + 1] = a.data[k + 2] = on ? 255 : 0;
      if (on) { b.data[k] = 112; b.data[k + 1] = 118; b.data[k + 2] = 128; }
    }
    g1.putImageData(a, 0, 0);
    g2.putImageData(b, 0, 0);
    const tex = (cv: HTMLCanvasElement) => Object.assign(new THREE.CanvasTexture(cv), { flipY: mat.map!.flipY, colorSpace: THREE.SRGBColorSpace });
    Object.assign(mat, { map: tex(paint), emissiveMap: tex(glass), emissiveIntensity: 0 });
    mat.emissive = new THREE.Color(C.coral);
    mat.needsUpdate = true;
    signalMat = mat;
  });
  // a letter refused for the daily quota comes out of the provider on the low belt, jumps off over its rail and flies into the slot
  const flyers: Flyer[] = [];
  let flyWait = 0, flyNext = 0, seenOver: number | null = null;
  let overNow = 0;

  // ---- the governor: one dark cabin on the back wall for each governor, a lamp and a cable for each bay
  const govs: Gov[] = [];
  const makeGov = (): Gov => {
    const g = new THREE.Group();
    scene.add(g);
    put("booth", { yaw: -Math.PI / 2, fit: ["y", 1.25] }, 0, 0, 0, g);
    // at night the lamp inside lights the windows (see glassGlow) and falls on the wall under the booth
    bulb(0, 0.75, 1.0, 9, 5, g, 0);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.75;
    g.add(hit);
    return { g, hit, x: 0, at: null };
  };
  const cableMat = clay("#39425f", 0.7), pulseMat = glowMat("#bfe6ff");
  // the tray on the back wall: the cables lie on it side by side, each one in its own lane
  const TRAY = { y: Y.wallBack + 0.04, z0: Z.hallBack + 0.37, z1: Z.hallBack + 0.5, room: 0.34 };
  {
    const len = X.bayR - X.bayL + 1.5, mid = (X.bayL + X.bayR) / 2;
    rbox(len, 0.05, 0.68, 0.02, C.rail, mid, TRAY.y - 0.03, Z.hallBack + 0.54);
    rbox(len, 0.11, 0.04, 0.015, C.rail, mid, TRAY.y + 0.01, Z.hallBack + 0.88);
    for (let x = X.bayL - 0.6; x <= X.bayR + 0.7; x += 2.05) rbox(0.07, 0.3, 0.6, 0.02, C.leg, x, TRAY.y - 0.2, Z.hallBack + 0.5).castShadow = false;
  }
  // a path of straight parts with round corners
  const routed = (pts: V3[], round = 0.13) => {
    const path = new THREE.CurvePath<V3>();
    let at = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], next = pts[i + 1];
      if (!next) { path.add(new THREE.LineCurve3(at, p)); break; }
      const r = Math.min(round, at.distanceTo(p) * 0.45, p.distanceTo(next) * 0.45);
      const a = p.clone().add(at.clone().sub(p).setLength(r)), b = p.clone().add(next.clone().sub(p).setLength(r));
      path.add(new THREE.LineCurve3(at, a));
      path.add(new THREE.QuadraticBezierCurve3(a, p, b));
      at = b;
    }
    return path;
  };

  // ---- a bay: one app
  // a bay fades: each of its meshes gets its own copy of the material (most are shared with the other bays), made see-through by v (0 to 1).
  // A faded mesh casts no shadow. The color is not touched, so the code that colors the lamps goes on as before
  const ownMats = new WeakSet<THREE.Material>();
  const wash = (obj: THREE.Object3D, v: number) => obj.traverse((m: Traversed<THREE.Material>) => {
    if (!m.isMesh || !m.material || m.material.visible === false) return;
    if (!ownMats.has(m.material)) {
      const was = m.material;
      m.material = was.clone();
      m.material.userData.o0 = was.opacity;
      m.material.userData.t0 = was.transparent;
      ownMats.add(m.material);
      if (m.userData.cast0 === undefined) m.userData.cast0 = m.castShadow;
    }
    const mat = m.material, see = mat.userData.t0 || v > 0.002;
    mat.opacity = mat.userData.o0 * (1 - 0.78 * v);
    if (mat.transparent !== see) { mat.transparent = see; mat.needsUpdate = true; }
    m.castShadow = m.userData.cast0 && v < 0.5;
  });
  const makeRow = (key: string, b: Bay): Row => {
    const g = new THREE.Group();
    scene.add(g);
    const hue = HUES[rows.size % HUES.length];
    rbox(1.16, 0.12, 0.9, 0.05, hue, 0, 0.15, Z.stack, g);
    // the piles: letters turned like on the feeder, side by side on the base
    const pile: THREE.Group[] = [];
    for (let i = 0; i < PILE.each * 2; i++) {
      const e = envelope("batch", g);
      e.rotation.y = Math.PI / 2;
      e.position.set(i % 2 ? PILE.x : -PILE.x, PILE.y0 + Math.floor(i / 2) * PILE.step, Z.stack);
      e.visible = false;
      pile.push(e);
    }
    // the door on the back wall
    const doorZ = Z.hallBack + 0.2;
    put("bay", { yaw: -Math.PI / 2, size: [2.0, 1.76, 1.1] }, 0, 0.06, doorZ + 0.05 - 0.55, g);
    rbox(0.8, 0.98, 0.04, 0.02, "#151b2e", 0, 0.6, doorZ + 0.07, g).castShadow = false;
    const door = new THREE.Group();
    const doorBox = new THREE.Group();
    doorBox.position.set(0, 1.09, doorZ + 0.1);
    doorBox.scale.set(0.57, 0.7, 1);
    g.add(doorBox);
    doorBox.add(door);
    rbox(1.4, 1.4, 0.06, 0.03, "#b9bfcb", 0, -0.7, 0, door);
    for (let i = 1; i < 7; i++) rbox(1.4, 0.03, 0.08, 0.01, "#99a1b0", 0, -i * 0.2, 0, door).castShadow = false;
    door.scale.y = 0.04;
    // the feeder belt, along z
    const turn = new THREE.Group();
    turn.rotation.y = -Math.PI / 2;
    g.add(turn);
    const feeder = belt(Z.feed0 - 0.15, Z.gate + 0.22, 0, Y.feeder, 0.8, turn);
    // the barrier: two short posts and a board with hazard stripes, which lifts at its left end; a lamp on that post.
    // It is low: the posts end a little over the belt and the board is a thin band just over the end of the belt
    const BAR = { posts: 0.9, board: [0.79, 0.97] }, BAR_PIVOT = (BAR.board[0] + BAR.board[1]) / 2;
    const post = new THREE.Group(), arm = new THREE.Group();
    post.position.set(-0.66, 0.5, Z.gate);
    arm.position.set(-0.66, BAR_PIVOT, Z.gate);
    g.add(post, arm);
    whenReady(() => {
      // in the mesh the board goes from 30% to 85% of the height of the whole barrier
      const [posts, board] = splitX("barrier", 0.365, [1.5, BAR.posts, 0.46], 0.27, (r, g, b) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b); return hi - lo > 0.3 * hi || hi > 200; }), whole = (BAR.board[1] - BAR.board[0]) / 0.55;
      posts.position.set(0, 0.09, Z.gate);
      board.scale.y *= whole / BAR.posts;
      board.position.set(0.66, BAR.board[0] - 0.3 * whole - BAR_PIVOT, 0);
      g.add(posts);
      arm.add(board);
    });
    // the lamp of the bay: a small wall lamp on the front of the left post, near its top. The front of a post is 0.064 in front of its middle
    const lamp = statusLamp(g, C.idle), LAMP_S = 0.17;
    lamp.scale.setScalar(LAMP_S);
    lamp.position.set(-0.66, 0.09 + BAR.posts - 0.27, Z.gate + 0.064 + (LAMP_D * LAMP_S) / 2 - 0.004);
    // the click area of a bay: its piles and its feeder, from the back of the piles to the barrier, and nothing over the tray of the cables
    const HIT = { h: 1.55, z0: Z.stack - 0.4, z1: Z.gate + 0.35 };
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, HIT.h, HIT.z1 - HIT.z0), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, HIT.h / 2, (HIT.z0 + HIT.z1) / 2);
    g.add(hit);
    const cable = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
    cable.castShadow = true;
    scene.add(cable);
    const pulse = new THREE.Mesh(BALL, pulseMat);
    pulse.scale.setScalar(0.1);
    pulse.visible = false;
    scene.add(pulse);
    g.scale.setScalar(0.001);
    return { key, b, g, washK: 0, washed: 0, hue, pile, door, doorTo: 0.04, feeder, arm, armTo: 0, lamp, hit, cable, pulse, pulseT: -1, curve: null, x: null, toX: 0, show: 0, gone: false, fv: FEED_TOP * FEED_FLOOR, nextB: Math.random() * 1.5, nextU: Math.random() * 2, rb: 0, ru: 0, cableAt: "" };
  };
  const rows = new Map<string, Row>();
  let state: MailState | null = null, order: Row[] = [], narrow = 1;

  const levelOf = (n: number, top: number, most: number) => (n <= 0 ? 0 : Math.max(1, Math.min(most, Math.round(1 + ((most - 1) * Math.log10(1 + n)) / Math.log10(1 + top)))));
  const keyOf = (b: AppKey) => `${b.groupId}/${b.appId}`;
  const setCable = (r: Row, gov: Gov) => {
    // the cable comes out of the front of the cabin of its governor, low: that front is at 0.429 from the middle of the cabin
    const from = V(gov.x + r.slot!, Y.wallBack + 0.2, Z.hallBack - 0.3 + 0.41);
    const lane = TRAY.z1 + (r.lane ?? 0) * Math.min(0.06, TRAY.room / Math.max(1, (r.lanes ?? 1) - 1 || 1));
    const down = r.x! - 0.76 * narrow, post = r.x! - 0.66 * narrow;
    const at = [from.x, r.x!, narrow, lane].map((n) => n.toFixed(2)).join("/");
    if (at === r.cableAt) return;
    r.cableAt = at;
    const y = TRAY.y + 0.045, pts = [from, V(from.x, y, lane)];
    if (Math.abs(down - from.x) > 0.08) pts.push(V(down, y, lane));
    pts.push(V(down, y, TRAY.z0), V(down, 0.13, TRAY.z0), V(down, 0.13, Z.gate - 0.62), V(post, 0.13, Z.gate - 0.15), V(post, 1.02, Z.gate - 0.15));
    r.curve = routed(pts);
    r.cable.geometry.dispose();
    r.cable.geometry = new THREE.TubeGeometry(r.curve, 60, 0.04, 6, false);
  };

  function update(next: MailState) {
    if (!next) return;
    state = next;
    const seen = new Set<string>(), list: Bay[] = [];
    for (const b of next.backends.slice(0, MAXB)) { seen.add(keyOf(b)); list.push({ ...b, off: false }); }
    for (const k of next.known ?? []) {
      if (seen.has(keyOf(k)) || list.length >= MAXB) continue;
      seen.add(keyOf(k));
      list.push({ ...k, instance: "", batchPending: 0, urgentPending: 0, inBatchSplit: false, batchRatePerSecond: 0, urgentRatePerSecond: 0, governor: null, off: true });
    }
    // a bay keeps the governor it had, so one that goes off stays beside the others of its cabin
    for (const b of list) {
      const old = rows.get(keyOf(b));
      b.gov = b.governor ?? old?.b.gov ?? 0;
    }
    list.sort((p, q) => p.gov! - q.gov! || keyOf(p).localeCompare(keyOf(q)));
    for (const r of rows.values()) if (!seen.has(r.key)) r.gone = true;
    const n = list.length, step = Math.min(2.2, (X.bayR - X.bayL) / Math.max(1, n)), mid = (X.bayL + X.bayR) / 2;
    edgeTo = n ? X.bayR - step * n + step / 2 - 1.35 : 2.4;
    order = [];
    narrow = Math.min(1, step / 1.85);
    list.forEach((b, i) => {
      const key = keyOf(b);
      let r = rows.get(key);
      if (!r) { r = makeRow(key, b); rows.set(key, r); }
      r.b = b;
      r.gone = false;
      r.toX = X.bayR - step * (n - i - 0.5);
      if (r.x === null) r.x = r.toX;
      order.push(r);
    });
    // the cabins: one for each governor, over the middle of its bays
    const count = Math.max(1, next.governors?.length ?? 1);
    while (govs.length < count) govs.push(makeGov());
    govs.forEach((gov, at) => {
      const mine = order.filter((r) => r.b.gov === at);
      gov.g.visible = at < count;
      gov.mine = mine;
      gov.toX = mine.length ? mine.reduce((s, r) => s + r.toX, 0) / mine.length : mid;
      if (gov.at === null) gov.x = gov.toX;
      gov.at = at;
      // the cables come out side by side from the front of the cabin, which is about 1 wide
      mine.forEach((r, i) => { r.slot = (i - (mine.length - 1) / 2) * Math.min(0.3, 0.9 / Math.max(1, mine.length)); r.gov = gov; r.lane = i; r.lanes = mine.length; });
    });
    // the pace of each bay in the drawing: the batch lane and the urgent lane are shared by the part each bay got
    const sumB = order.reduce((s, r) => s + (next.dailyHold ? 0 : r.b.batchRatePerSecond), 0), sumU = order.reduce((s, r) => s + r.b.urgentRatePerSecond, 0);
    const allB = sumB > 0 ? 0.35 + 2.2 * c01(sumB / Math.max(1, next.limits.ratePerSecond)) : 0;
    const allU = sumU > 0 ? 0.25 + 0.8 * c01(sumU / Math.max(1, next.limits.urgentReservePerSecond)) : 0;
    for (const r of order) {
      const b = r.b;
      r.rb = sumB > 0 && !next.dailyHold ? (allB * b.batchRatePerSecond) / sumB : 0;
      r.ru = sumU > 0 ? (allU * b.urgentRatePerSecond) / sumU : 0;
      // the letters waiting, the urgent ones on top, one on each pile in turn
      const nb = levelOf(b.batchPending, 4000, PILE.each * 2 - 6), nu = levelOf(b.urgentPending, 400, 6);
      r.pile.forEach((e, i) => {
        e.visible = i < nb + nu;
        const top = e.userData.top as THREE.Mesh, kind = i < nb ? "batch" : "urgent";
        if (top.material !== envTop[kind]) top.material = envTop[kind];
      });
      r.doorTo = b.off ? 1 : 0.04;
      const active = !b.off && (r.rb > 0 || r.ru > 0);
      lampColor(r.lamp, b.off ? C.idle : active ? C.green : next.dailyHold && b.batchPending > 0 ? C.coral : "#e9d9a6");
      if (!b.off && !still.matches) r.pulseT = 0;
    }
    const most = Math.max(0.01, ...order.map((o) => o.rb + o.ru));
    for (const r of order) r.fv = FEED_TOP * Math.max(FEED_FLOOR, Math.sqrt((r.rb + r.ru) / most));
    // the shelf of the provider and its line
    const used = c01(next.usedLastDay / Math.max(1, next.limits.dailyLimit)), full = Math.round(used * slots.length);
    slots.forEach((s, i) => { s.to = i < full ? 1 : 0; });
    const lineY = rackY0 - 0.06 + c01(next.holdAt / Math.max(1, next.limits.dailyLimit)) * rackH;
    holdLine.position.y = holdFlag.position.y = lineY;
    provLamp.userData.color = next.dailyHold ? C.coral : C.green;
    const refs = next.refusals ?? [], total = (f: Trouble) => refs.reduce((s, r) => s + (r[f] ?? 0), 0);
    const lost = total("lost24"), over = total("over24"), other = total("other24"), tried = total("triedNow");
    overNow = total("overNow");
    spill.forEach((e) => { e.visible = over > e.userData.from; });
    // a new number above the last one sends letters to the mailbox, more of them for a big step
    if (seenOver !== null && over > seenOver) flyWait = Math.min(4, flyWait + Math.min(3, Math.max(1, Math.round((over - seenOver) / 25))));
    seenOver = over;
    overDay = over;
    // the words of the lens: what the provider refused at its door
    const mark = (color: string, ring?: boolean) => `<span style="display:inline-block;width:.62em;height:.62em;border-radius:50%;box-sizing:border-box;margin-right:.5em;${ring ? `border:.16em solid ${color}` : `background:${color}`}"></span>`;
    lensHtml = [
      tried > 0 ? `${mark("#6c7590")}<b>${whole(tried)}</b> ${say("tried again", "tentados de novo")} ${sub(say("· over the rate, this hour", "· acima do ritmo, nesta hora"))}` : "",
      lost > 0 ? `${mark(C.coral)}<b>${whole(lost)}</b> ${say("not sent", "não enviados")} ${sub(say("· over the rate in every try, 24 hours", "· acima do ritmo em todas as tentativas, 24 horas"))}` : "",
      over > 0 ? `${mark(C.coral, true)}<b>${whole(over)}</b> ${say("not sent", "não enviados")} ${sub(say("· over the daily quota, 24 hours", "· acima da cota do dia, 24 horas"))}` : "",
      other > 0 ? `${mark(C.grey)}<b>${whole(other)}</b> ${say("refused", "recusados")} ${sub(say("· for another reason, 24 hours", "· por outro motivo, 24 horas"))}` : "",
    ].filter(Boolean).join("<br>");
    lostBin.items.forEach((e, i) => { e.visible = lost > [0, 5, 40, 200][i]; });
    otherBin.items.forEach((e, i) => { e.visible = other > [0, 5, 40, 200][i]; });
    retryRate = tried > 0 ? 0.12 + 0.24 * c01(tried / 120) : 0;
    if (focus) showFocus();
  }

  // ---- chips over the drawing
  const labels: Label[] = [];
  const SVGNS = "http://www.w3.org/2000/svg";
  const ties = document.createElementNS(SVGNS, "svg");
  Object.assign(ties.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" });
  labelsEl?.append(ties);
  const chip = (kind: "node" | "item") => {
    const el = document.createElement("div");
    Object.assign(el.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", pointerEvents: "none", fontWeight: "600", lineHeight: "1.25", transition: "opacity .25s", opacity: "0", willChange: "transform" });
    if (kind === "node") Object.assign(el.style, { background: "var(--bz-digit)", color: "#fff", borderRadius: "999px", padding: ".42em .95em", boxShadow: "0 10px 26px rgba(8,12,24,.22)" });
    else Object.assign(el.style, { background: "var(--bz-paper)", color: C.ink, borderRadius: ".75em", padding: ".42em .75em .42em .6em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.09)" });
    labelsEl?.append(el);
    // up: the chip goes to the row of chips over the bays; lift: the chip stands that many letters over its point. With either, a line
    // and a dot tie it to its point
    const l: Label = { el, p: V(0, 0, 0), on: false, html: "", vy: "bottom", up: 0, lift: 0, line: null };
    labels.push(l);
    return l;
  };
  const setHtml = (l: Label, html: string) => { if (l.html !== html) { l.html = html; l.el.innerHTML = html; } };
  const sub = (t: string) => `<span style="color:${C.sub};font-weight:500;font-size:.9em">${t}</span>`;
  const provChip = chip("node"), rowChip = chip("item");
  // the chip of the bay under the pointer goes over the other chips, like the one of a governor over its bay. The lens of the robot
  // stays over it (z-index 10 and up)
  rowChip.el.style.zIndex = "5";
  let hover: Hover | null = null, retryRate = 0, retryNext = 1, chipTop = 0, lensHtml = "";

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const provHit = new THREE.Mesh(new THREE.BoxGeometry(provW + 0.6, PROV_H + 0.6, provD + 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  provHit.position.set(provX, PROV_H / 2, provZ);
  scene.add(provHit);
  const onMove = (e: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const targets = [provHit, armHit, ...govs.filter((g) => g.g.visible).map((g) => g.hit), ...order.map((r) => r.hit)];
    const hit = ray.intersectObjects(targets, false)[0]?.object ?? null;
    hover = hit === provHit ? { kind: "provider" } : govs.find((g) => g.hit === hit) ? { kind: "gov", gov: govs.find((g) => g.hit === hit)! } : order.find((r) => r.hit === hit) ? { kind: "row", row: order.find((r) => r.hit === hit)! } : null;
    armLens.hover = hit === armHit && !mini;
    if (mini) hover = null;
    canvas.style.cursor = hover || mini ? "pointer" : "default";
  };
  const onLeave = () => { hover = null; armLens.hover = false; canvas.style.cursor = "default"; };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);

  // ---- the detail: a click on a bay, on the mail provider or on a governor brings the camera close to it and opens its numbers beside it
  let focus: Focus | null = null, focusK = 0;
  // the small scene of a card: a close look at the end of the belt and the mail provider, with no chips, no lens and no details
  let mini = !!opts.mini, miniK = mini ? 1 : 0;
  const panel = document.createElement("div"), back = document.createElement("button");
  Object.assign(panel.style, { position: "absolute", right: "2.2%", top: "50%", transform: "translateY(-50%)", width: "min(43%, 35em)", maxHeight: "92%", overflow: "auto", scrollbarWidth: "thin", scrollbarColor: "var(--bz-line-strong) transparent", boxSizing: "border-box", background: "var(--bz-paper)", color: C.ink, borderRadius: "1.3em", padding: "1.2em 1.35em 1.25em", border: "1px solid var(--bz-line)", boxShadow: "0 18px 44px rgba(28,36,61,.16)", lineHeight: "1.35", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  back.type = "button";
  back.innerHTML = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true"><path d="M10 3 L5 8 L10 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${say("Back to the hall", "Voltar ao galpão")}`;
  Object.assign(back.style, { position: "absolute", left: "1.3em", top: "1.2em", display: "flex", alignItems: "center", gap: ".4em", font: "inherit", fontWeight: "600", color: C.ink, background: "var(--bz-paper)", border: "1px solid var(--bz-line)", borderRadius: "999px", padding: ".5em 1.05em .5em .7em", boxShadow: "0 8px 20px rgba(28,36,61,.1)", cursor: "pointer", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  labelsEl?.append(panel, back);
  // with the pointer on an hour of the chart of the detail, a chip says when it was and its numbers, as the one of a tube of the water
  const hourTip = document.createElement("div");
  Object.assign(hourTip.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", pointerEvents: "none", fontWeight: "600", lineHeight: "1.25", transition: "opacity .15s", opacity: "0", zIndex: "20", background: "var(--bz-paper)", color: C.ink, borderRadius: ".75em", padding: ".42em .75em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.12)" });
  labelsEl?.append(hourTip);
  panel.addEventListener("pointermove", (ev) => {
    const col = (ev.target as Element | null)?.closest?.("[data-hour]"), i = col ? Number((col as SVGElement).dataset.hour) : -1, h = chartHours[i];
    if (!h || !labelsEl) { hourTip.style.opacity = "0"; return; }
    const r = hourReading(h, chartHours.length - 1 - i);
    hourTip.innerHTML = `${r.when} ${sub(`· ${whole(h.batch)} ${say("batch", "em lote")}, ${whole(h.other)} ${say("other", "outros")}`)}${r.tried ? sub(` · ${whole(r.tried)} ${say("tried again", "tentados de novo")}`) : ""}${r.lost ? ` <span style="color:${C.coral}">· ${whole(r.lost)} ${say("not sent", "não enviados")}</span>` : ""}${r.failed ? ` <span style="color:${C.sub}">· ${whole(r.failed)} ${say("refused for another reason", "recusados por outro motivo")}</span>` : ""}`;
    const box = labelsEl.getBoundingClientRect(), x = ev.clientX - box.left, y = ev.clientY - box.top;
    hourTip.style.left = `${Math.max(4, Math.min(box.width - hourTip.offsetWidth - 4, x + 14))}px`;
    hourTip.style.top = `${Math.max(4, y - hourTip.offsetHeight - 12)}px`;
    hourTip.style.opacity = "1";
  });
  panel.addEventListener("pointerleave", () => (hourTip.style.opacity = "0"));
  const lostOf = (h: MailHour) => h.throttleFailures + h.dailyQuotaFailures + h.otherFailures;
  const dotOf = (color: string) => `<span style="display:inline-block;flex:none;width:.7em;height:.7em;border-radius:50%;background:${color}"></span>`;
  const head = (title: string, subtitle: string, color: string | null) => `<div style="display:flex;align-items:center;gap:.55em">${color ? dotOf(color) : ""}<b style="font-size:1.32em;letter-spacing:-.01em">${esc(title)}</b></div><div style="color:${C.sub};font-weight:500;margin-top:.15em">${esc(subtitle)}</div>`;
  const small = (t: string) => `<div style="margin-top:1.15em;font-size:.8em;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${C.sub}">${esc(t)}</div>`;
  const statRows = (stats: string[][]) => `<div style="margin-top:.9em;display:grid;grid-template-columns:1fr auto;gap:.32em 1.2em">${stats.map(([k, v]) => `<span style="color:${C.sub};font-weight:500">${esc(k)}</span><b style="text-align:right">${esc(v)}</b>`).join("")}</div>`;
  // the hours as stacks: batch below, the other email on it, and on top what was not sent
  let chartHours: MailHour[] = [];
  const chart = (hours: MailHour[]) => {
    const top = Math.max(1, ...hours.map((h) => h.batch + h.other + lostOf(h))), W = 480, H = 128, step = W / Math.max(1, hours.length), bw = step * 0.7;
    let bars = "", cols = "", any = false;
    chartHours = hours;
    hours.forEach((h, i) => {
      const x = i * step + (step - bw) / 2;
      let y = H;
      for (const [v, color] of [[h.batch, C.batch], [h.other, C.urgent], [lostOf(h), C.coral]] as const) {
        if (v <= 0) continue;
        const tall = Math.max(3, (v / top) * (H - 10));
        y -= tall;
        bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(tall - 1).toFixed(1)}" rx="2.2" fill="${color}"/>`;
        if (color === C.coral) any = true;
      }
      if (y === H) bars += `<rect x="${x.toFixed(1)}" y="${H - 3}" width="${bw.toFixed(1)}" height="2" rx="1" fill="#d9dde6"/>`;
      cols += `<rect data-hour="${i}" x="${(i * step).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H + 3}" fill="transparent"/>`;
    });
    const key = (color: string, t: string) => `<span style="display:flex;align-items:center;gap:.4em">${dotOf(color)}${t}</span>`;
    return `<svg viewBox="0 0 ${W} ${H + 3}" style="display:block;width:100%;height:auto;margin-top:.55em" role="img" aria-label="The email of each hour"><rect x="0" y="${H}" width="${W}" height="2" rx="1" fill="#d9dde6"/>${bars}${cols}</svg>`
      + `<div style="display:flex;justify-content:space-between;margin-top:.3em;font-size:.82em;font-weight:500;color:${C.sub}"><span>${say(`${hours.length} hours ago`, `Há ${hours.length} horas`)}</span><span>${say("Most in an hour", "Máximo em uma hora")} ${whole(top)}</span><span>${say("Now", "Agora")}</span></div>`
      + `<div style="display:flex;flex-wrap:wrap;gap:.3em 1.2em;margin-top:.6em;font-size:.88em;font-weight:500;color:${C.sub}">${key(C.batch, say("Batch", "Lote"))}${key(C.urgent, say("Other email", "Outros e-mails"))}${any ? key(C.coral, say("Not sent", "Não enviados")) : ""}</div>`;
  };
  const hueOf = (groupId: string, appId: string) => rows.get(`${groupId}/${appId}`)?.hue ?? C.idle;
  const detailHtml = (d: MailDetail, color: string | null) => {
    let html = head(d.title, d.subtitle, color) + small(d.chartTitle) + chart(d.hours) + statRows(d.stats);
    if (d.shares?.length) {
      const list = [...d.shares].sort((a, b) => b.value - a.value), most = Math.max(1, list[0].value), shown = list.slice(0, 5);
      html += small(say("By app", "Por app")) + `<div style="margin-top:.55em;display:grid;grid-template-columns:auto 1fr auto;gap:.36em .8em;align-items:center">${shown.map((v) => `<span style="font-weight:600">${esc(v.application)}</span><span style="height:.55em;border-radius:.3em;background:var(--bz-line)"><span style="display:block;height:100%;border-radius:.3em;width:${Math.max(2, (v.value / most) * 100).toFixed(1)}%;background:${hueOf(v.groupId, v.appId)}"></span></span><b style="text-align:right">${whole(v.value)}</b>`).join("")}</div>`;
      if (list.length > shown.length) html += `<div style="margin-top:.45em;font-size:.88em;font-weight:500;color:${C.sub}">${say("and", "e mais")} ${list.length - shown.length}${LANG === "en" ? " more" : ""}</div>`;
    }
    return html;
  };
  // a governor is named by its place, like in the water: the app gives only a part of the id of its instance
  const govName = (at: number) => ((state?.governors.length ?? 0) > 1 ? `${say("Governor", "Regulador")} ${at + 1}` : say("Governor", "Regulador"));
  const govHtml = (gov: Gov) => {
    const mine = gov.mine ?? [], on = mine.filter((r) => !r.b.off), lim = state!.limits, held = state!.dailyHold, pool = held ? 0 : state!.batchPoolPerSecond;
    const stats = [[say("Emails per second", "E-mails por segundo"), whole(lim.ratePerSecond)], [say("Kept for urgent email, any app", "Guardado para e-mail urgente, qualquer app"), perSecond(lim.urgentReservePerSecond)], [say("Batch for all the apps", "Lote para todos os apps"), held ? say("Held", "Parado") : perSecond(pool)], [say("Batch held at", "Lote para em"), `${whole(state!.holdAt)} ${say("in 24 hours", "em 24 horas")}`]];
    let html = head(govName(gov.at!), say(`It tells ${on.length} ${on.length === 1 ? "app" : "apps"} how fast to send. It carries no email.`, `Diz a ${on.length} ${on.length === 1 ? "app" : "apps"} o ritmo de envio. Nenhum e-mail passa por ele.`), C.navy) + statRows(stats);
    // the part of the batch of each app: one bar each, all in the color of batch, the most first. The bar goes from nothing to all
    // the batch, so its length is the part; the dot ties the line to the bay of the app
    const same = (a: AppKey, b: AppKey) => a.groupId === b.groupId && a.appId === b.appId;
    const parts: Part[] = on.filter((r) => r.b.inBatchSplit).map((r) => ({ name: r.b.application, color: r.hue, value: r.b.batchRatePerSecond, waiting: r.b.batchPending }));
    const others = (state!.backends ?? []).filter((b) => b.inBatchSplit && !mine.some((r) => same(r.b, b)));
    if (others.length) parts.push({ name: say(`The other ${others.length === 1 ? "app" : `${others.length} apps`}`, others.length === 1 ? "O outro app" : `Os outros ${others.length} apps`), color: C.idle, value: others.reduce((t, b) => t + b.batchRatePerSecond, 0), waiting: others.reduce((t, b) => t + b.batchPending, 0), rest: true });
    const all = parts.reduce((t, p) => t + p.value, 0) || 1;
    parts.sort((a, b) => (a.rest ? 1 : b.rest ? -1 : b.value - a.value));
    // with many apps the lines go in two columns, so all of them fit without a scroll: the first column from the top, then the second.
    // A column is narrow: the name has its line, and the part with its pace, like "15% · 3/s", goes under the bar at the right
    const two = parts.length > 4, short = perSecondShort;
    html += small(held ? say("The batch of each app", "O lote de cada app") : say(`How the ${perSecond(pool)} of batch is shared`, `Como os ${perSecond(pool)} de lote são divididos`));
    html += `<div style="margin-top:.3em;color:${C.sub};font-weight:500;font-size:.92em">${held ? say("Batch is held: no app sends batch until the email of 24 hours goes down.", "O lote está parado: nenhum app envia lote até o total de 24 horas baixar.") : lim.split === "equal" ? say("Each app gets the same part.", "Cada app recebe a mesma parte.") : say(`Each app gets the pace it uses, never less than ${perSecond(lim.minBatchRatePerSecond)}, and what is left goes to all.`, `Cada app recebe o ritmo que usa, nunca menos de ${perSecond(lim.minBatchRatePerSecond)}, e o que sobra vai para todos.`)}</div>`;
    const row = (p: Part) => {
      const part = held ? 0 : p.value / all, pct = held ? say("held", "parado") : `${Math.round(part * 100)}%`;
      return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.1em .8em;align-items:baseline" title="${esc(p.name)}: ${held ? say("batch held", "lote parado") : `${perSecond(p.value)}, ${Math.round(part * 100)}% ${say("of the batch", "do lote")}`}, ${whole(p.waiting)} waiting">`
        + `<span style="display:flex;align-items:center;gap:.5em;font-weight:600;min-width:0${two ? ";grid-column:1 / -1" : ""}">${dotOf(p.color)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span></span>`
        + (two ? "" : `<span style="text-align:right;white-space:nowrap"><b style="font-size:1.08em">${pct}</b><span style="color:${C.sub};font-weight:500"> · ${held ? "0" : perSecond(p.value)}</span></span>`)
        + `<span style="grid-column:1 / -1;display:block;height:.62em;border-radius:.31em;background:var(--bz-line);margin-top:.25em"><span style="display:block;height:100%;border-radius:.31em;width:${part > 0 ? Math.max(1.5, part * 100).toFixed(1) : 0}%;background:${p.rest ? "#a9b1c2" : C.batch}"></span></span>`
        + `<span style="${two ? "" : "grid-column:1 / -1;"}font-size:.84em;font-weight:500;color:${C.sub}">${whole(p.waiting)} waiting</span>`
        + (two ? `<span style="text-align:right;white-space:nowrap;font-size:.84em;font-weight:500;color:${C.sub}">${pct} · ${held ? "0/s" : short(p.value)}</span>` : "")
        + `</div>`;
    };
    const quiet = mine.filter((r) => r.b.off || !r.b.inBatchSplit);
    const cols = two ? 2 : 1, perCol = Math.ceil(parts.length / cols);
    html += `<div style="margin-top:.7em;display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${perCol},auto);grid-auto-flow:column;gap:.75em 1.5em">${parts.map(row).join("")}</div>`;
    if (quiet.length) html += `<div style="margin-top:.8em;display:flex;flex-wrap:wrap;gap:.35em 1em;font-size:.88em;font-weight:500;color:${C.sub}">${quiet.map((r) => `<span style="display:flex;align-items:center;gap:.4em">${dotOf(r.b.off ? C.idle : r.hue)}${esc(r.b.application)}, ${r.b.off ? say("not asking now", "não pede agora") : held ? `${whole(r.b.batchPending)} ${say("waiting", "na fila")}` : say("no batch now", "sem lote agora")}</span>`).join("")}</div>`;
    return html;
  };
  const pickOf = (h: Hover): MailPick => (h.kind === "row" ? { kind: "application", groupId: h.row.b.groupId, appId: h.row.b.appId } : h.kind === "provider" ? { kind: "provider" } : { kind: "governor", instance: state!.governors?.[h.gov.at!] ?? null });
  // the panel is made again at each reading while it is open; a bay or a cabin that went away closes it
  function showFocus() {
    if (!focus) return;
    if ((focus.kind === "row" && (focus.row.gone || !rows.has(focus.row.key))) || (focus.kind === "gov" && !focus.gov.g.visible)) { closeFocus(); return; }
    let html = "";
    if (focus.kind === "gov") html = govHtml(focus.gov);
    else { const d = opts.detail?.(pickOf(focus)); html = d ? detailHtml(d, focus.kind === "row" ? (focus.row.b.off ? C.idle : focus.row.hue) : null) : ""; }
    if (!html) { closeFocus(); return; }
    if (html !== focus.html) { focus.html = html; panel.innerHTML = html; }
  }
  const openFocus = (h: Hover) => {
    if (!state) return;
    const pick = pickOf(h);
    opts.onPick?.(pick);
    if (h.kind !== "gov" && !opts.detail?.(pick)) return;
    const was = !!focus;
    focus = { ...h, html: "" };
    showFocus();
    if (focus && !was) opts.onFocus?.(true);
  };
  function closeFocus() {
    if (!focus) return;
    focus = null;
    hourTip.style.opacity = "0";
    opts.onFocus?.(false);
  }
  const onClick = (e: MouseEvent) => { if (mini) { opts.onOpen?.(); return; } onMove(e); if (hover) openFocus(hover); else closeFocus(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeFocus(); };
  canvas.addEventListener("click", onClick);
  back.addEventListener("click", closeFocus);
  window.addEventListener("keydown", onKey);

  // ---- the lens: what the provider refused is small and near its door, so a lens in the corner shows that place bigger, with its numbers in words
  const LENS_AT = V(4.15, 0.75, 5.3), LENS_R = 2.6, lensCam = new THREE.PerspectiveCamera(26, 1, 0.5, 200);
  const maskScene = new THREE.Scene(), maskCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // the round part gets the color of the table (with no sky: nothing, the page shows through); around it the depth is set to the nearest,
  // so the scene of the lens is drawn only in the round part
  const maskMat = new THREE.MeshBasicMaterial({ color: clear ? 0x000000 : C.sky, toneMapped: false, depthTest: false, depthWrite: false });
  if (clear) {
    maskMat.opacity = 0;
    maskMat.blending = THREE.NoBlending;
  }
  maskScene.add(new THREE.Mesh(new THREE.CircleGeometry(1, 72), maskMat));
  // the depth there is the nearest there is (0): what the near plane of the lens cuts is even nearer than the ring would be,
  // and with the depth of the ring it showed as thin bits around the lens
  const around = new THREE.Mesh(new THREE.RingGeometry(1, 3, 72), new THREE.ShaderMaterial({
    vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "void main() { gl_FragDepth = 0.0; }",
    colorWrite: false,
    depthFunc: THREE.AlwaysDepth,
  }));
  around.position.z = -0.001;
  maskScene.add(around);
  const lensEl = document.createElement("div"), lensText = document.createElement("div");
  Object.assign(lensEl.style, { position: "absolute", left: "0", top: "0", borderRadius: "50%", border: "3px solid var(--bz-paper)", boxSizing: "border-box", boxShadow: "0 12px 30px rgba(28,36,61,.18), 0 0 0 1px rgba(28,36,61,.22)", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  Object.assign(lensText.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", background: "var(--bz-paper)", color: C.ink, borderRadius: ".9em", padding: ".6em .9em .65em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.09)", lineHeight: "1.55", opacity: "0", transition: "opacity .3s", pointerEvents: "none" });
  labelsEl?.append(lensEl, lensText);
  const lensRing = document.createElementNS(SVGNS, "circle"), lensLine = document.createElementNS(SVGNS, "line");
  for (const e of [lensRing, lensLine]) { e.setAttribute("fill", "none"); e.style.stroke = C.ink; e.setAttribute("stroke-opacity", ".5"); e.setAttribute("stroke-width", "1.2"); e.style.display = "none"; ties.append(e); }
  lensRing.setAttribute("stroke-dasharray", "4 4");
  const lens = { on: false, x: 0, y: 0, r: 0, html: "" };
  // under this width, in pixels, the words are placed as on a phone
  const PHONE = 620;
  const placeLens = () => {
    const w = size[0], h = size[1], fs = parseFloat(labelsEl?.style.fontSize || "13");
    lens.on = !!lensHtml && !focus && focusK < 0.03 && !mini && miniK < 0.03 && h > 260;
    lensEl.style.opacity = lensText.style.opacity = lens.on ? "1" : "0";
    lensRing.style.display = lensLine.style.display = lens.on ? "" : "none";
    if (!lens.on) return;
    if (lens.html !== lensHtml) { lens.html = lensHtml; lensText.innerHTML = lensHtml; }
    // on a phone the words of the lens take the whole width at the bottom, and a smaller lens goes over them
    const narrow = w < PHONE;
    Object.assign(lensText.style, narrow ? { whiteSpace: "normal", boxSizing: "border-box", width: `${Math.round(w - 2 * fs)}px` } : { whiteSpace: "nowrap", boxSizing: "", width: "" });
    const tw = lensText.offsetWidth, th = lensText.offsetHeight;
    const R = Math.round(Math.min(h * 0.135, narrow ? w * 0.19 : 1e9)), x = Math.round(w - R - 1.2 * fs), y = Math.round(h - R - 1.2 * fs - (narrow ? th + 0.8 * fs : 0));
    Object.assign(lens, { x, y, r: R });
    lensCam.position.copy(LENS_AT).addScaledVector(DIR, LENS_R / Math.tan((13 * Math.PI) / 180));
    lensCam.lookAt(LENS_AT);
    // what stands between the lens and the place, like a tree of the sidewalk, is left out
    lensCam.near = LENS_R / Math.tan((13 * Math.PI) / 180) - 2.3;
    lensCam.updateProjectionMatrix();
    lensCam.updateMatrixWorld();
    lensEl.style.width = lensEl.style.height = `${2 * R}px`;
    lensEl.style.transform = `translate(${x - R}px, ${y - R}px)`;
    lensText.style.transform = `translate(${(narrow ? fs : x - R - 0.8 * fs - tw).toFixed(1)}px, ${(h - th - 1.2 * fs).toFixed(1)}px)`;
    // the ring around the place, as big as what the lens shows, and the line from it to the lens
    tmp.copy(LENS_AT).project(camera);
    const cx = (tmp.x * 0.5 + 0.5) * w, cy = (-tmp.y * 0.5 + 0.5) * h;
    tmp.copy(LENS_AT).addScaledVector(RIGHT, LENS_R).project(camera);
    const rs = Math.hypot((tmp.x * 0.5 + 0.5) * w - cx, (-tmp.y * 0.5 + 0.5) * h - cy), dx = x - cx, dy = y - cy, dl = Math.max(1, Math.hypot(dx, dy));
    lensRing.setAttribute("cx", cx.toFixed(1)); lensRing.setAttribute("cy", cy.toFixed(1)); lensRing.setAttribute("r", rs.toFixed(1));
    lensLine.setAttribute("x1", (cx + (dx / dl) * rs).toFixed(1)); lensLine.setAttribute("y1", (cy + (dy / dl) * rs).toFixed(1));
    lensLine.setAttribute("x2", (x - (dx / dl) * R).toFixed(1)); lensLine.setAttribute("y2", (y - (dy / dl) * R).toFixed(1));
    lensLine.style.display = dl > rs + R ? "" : "none";
  };
  // the scene seen by cam, drawn only in the round part of the screen at (cx, cy) with radius r
  const drawRound = (cam: THREE.Camera, cx: number, cy: number, r: number) => {
    const d = r * 2, x0 = cx - r, y0 = size[1] - cy - r;
    renderer.autoClear = false;
    renderer.setViewport(x0, y0, d, d);
    renderer.setScissor(x0, y0, d, d);
    renderer.setScissorTest(true);
    renderer.clearDepth();
    renderer.render(maskScene, maskCam);
    // the edge of the square is left out: with a pixel ratio like 1.5 its last line showed under the lens
    renderer.setScissor(x0 + 1, y0 + 1, d - 2, d - 2);
    // a color as background would clear the square again, so the scene is drawn without it here
    const bg = scene.background;
    scene.background = null;
    renderer.render(scene, cam);
    scene.background = bg;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size[0], size[1]);
    renderer.autoClear = true;
  };
  const drawLens = () => { if (lens.on) drawRound(lensCam, lens.x, lens.y, lens.r); };

  // ---- the lens of the robot: with the pointer on the arm, a lens over it shows the end of the belts bigger, and a chip names each belt,
  // tied to it by a thin line with a dot
  const armHit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 1.7), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(armHit);
  const ARM_R = 1.75, armCam = new THREE.PerspectiveCamera(26, 1, 0.5, 200), armAt = V(0, 0, 0), armLens = { hover: false, on: false, k: 0, x: 0, y: 0, r: 0 };
  const armEl = document.createElement("div");
  armEl.style.cssText = lensEl.style.cssText;
  armEl.style.opacity = "0";
  labelsEl?.append(armEl);
  const armRing = document.createElementNS(SVGNS, "circle"), armLine = document.createElementNS(SVGNS, "line");
  for (const e of [armRing, armLine]) { e.setAttribute("fill", "none"); e.style.stroke = C.ink; e.setAttribute("stroke-opacity", ".5"); e.setAttribute("stroke-width", "1.2"); e.style.display = "none"; ties.append(e); }
  armRing.setAttribute("stroke-dasharray", "4 4");
  const BELT_NAMES = [
    { z: Z.far, y: Y.lane, color: C.batch, html: `<b>${say("Batch lane", "Pista do lote")}</b><br>${sub(say("Batch email, to the mail provider", "E-mail em lote, para o provedor"))}` },
    { z: Z.near, y: Y.lane, color: C.urgent, html: `<b>${say("Urgent lane", "Pista urgente")}</b><br>${sub(say("Urgent email, it runs faster", "E-mail urgente, anda mais rápido"))}` },
    { z: Z.ret, y: Y.ret, color: C.coral, html: `<b>${say("Back for a second try", "De volta para tentar de novo")}</b><br>${sub(say("Refused over the rate, it goes again", "Recusado por passar do ritmo, vai de novo"))}` },
  ].map((n) => {
    const el = document.createElement("div"), halo = document.createElementNS(SVGNS, "line"), line = document.createElementNS(SVGNS, "line"), dot = document.createElementNS(SVGNS, "circle");
    Object.assign(el.style, { position: "absolute", left: "0", top: "0", whiteSpace: "nowrap", pointerEvents: "none", fontWeight: "600", lineHeight: "1.25", transition: "opacity .25s", opacity: "0", background: "var(--bz-paper)", color: C.ink, borderRadius: ".75em", padding: ".42em .75em .42em .6em", border: "1px solid var(--bz-line)", boxShadow: "0 8px 20px rgba(28,36,61,.09)" });
    el.innerHTML = `<div style="display:flex;gap:.55em"><span style="width:.3em;border-radius:.2em;background:${n.color}"></span><span>${n.html}</span></div>`;
    labelsEl?.append(el);
    halo.style.stroke = "var(--bz-paper)"; halo.setAttribute("stroke-opacity", ".9"); halo.setAttribute("stroke-width", "3.4"); halo.setAttribute("stroke-linecap", "round");
    line.style.stroke = C.ink; line.setAttribute("stroke-width", "1.3");
    dot.setAttribute("r", "4.2"); dot.style.fill = C.ink; dot.style.stroke = "var(--bz-paper)"; dot.setAttribute("stroke-width", "2");
    for (const e of [halo, line, dot]) { e.style.display = "none"; ties.append(e); }
    return { ...n, el, halo, line, dot, px: 0, py: 0 };
  });
  // the lens of the robot goes over all the chips: its picture is copied from the drawing to a canvas of its own on top, and its edge,
  // the names of the belts and their lines go on top too. The layer of the chips keeps these on top among its own children only
  const armTop = document.createElement("canvas"), armTies = document.createElementNS(SVGNS, "svg");
  Object.assign(armTop.style, { position: "absolute", left: "0", top: "0", borderRadius: "50%", pointerEvents: "none", opacity: "0", transition: "opacity .3s", zIndex: "10" });
  Object.assign(armTies.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", overflow: "visible", zIndex: "11" });
  if (labelsEl) {
    labelsEl.style.isolation = "isolate";
    labelsEl.append(armTop, armEl, armTies);
    armEl.style.zIndex = "11";
    for (const n of BELT_NAMES) {
      n.el.style.zIndex = "12";
      labelsEl.append(n.el);
      armTies.append(n.halo, n.line, n.dot);
    }
  }
  // the picture is read from the drawing right after the lens is drawn in it, in the same frame
  const copyArmLens = () => {
    const pr = renderer.getPixelRatio(), d = Math.max(1, Math.round(armLens.r * 2 * pr));
    if (armTop.width !== d) armTop.width = armTop.height = d;
    armTop.style.width = armTop.style.height = `${armLens.r * 2}px`;
    armTop.style.transform = `translate(${armLens.x - armLens.r}px, ${armLens.y - armLens.r}px)`;
    const g = armTop.getContext("2d")!;
    g.fillStyle = C.floor;
    g.fillRect(0, 0, d, d);
    g.drawImage(renderer.domElement, (armLens.x - armLens.r) * pr, (armLens.y - armLens.r) * pr, d, d, 0, 0, d, d);
  };
  const placeArmLens = (real: number) => {
    const w = size[0], h = size[1], fs = parseFloat(labelsEl?.style.fontSize || "13");
    armHit.position.set(BOT.x, 1.1, BOT.z);
    armLens.on = armLens.hover && !focus && focusK < 0.03 && !mini && miniK < 0.03 && h > 260;
    armLens.k += ((armLens.on ? 1 : 0) - armLens.k) * (1 - Math.exp(-real * 10));
    armEl.style.opacity = armTop.style.opacity = armLens.on ? "1" : "0";
    for (const n of BELT_NAMES) n.el.style.opacity = armLens.on ? "1" : "0";
    const show = armLens.on ? "" : "none";
    for (const e of [armRing, armLine, ...BELT_NAMES.flatMap((n) => [n.halo, n.line, n.dot])]) e.style.display = show;
    if (armLens.k < 0.02) return;
    // the place: the robot and the ends of the three belts
    armAt.set(edge + 0.95, 0.55, (Z.far + Z.ret) / 2);
    tmp.copy(armAt).project(camera);
    const cx = (tmp.x * 0.5 + 0.5) * w, cy = (-tmp.y * 0.5 + 0.5) * h;
    tmp.copy(armAt).addScaledVector(RIGHT, ARM_R).project(camera);
    const rs = Math.hypot((tmp.x * 0.5 + 0.5) * w - cx, (-tmp.y * 0.5 + 0.5) * h - cy);
    // the lens stands over the place, so the arm under the pointer stays in sight; below it when there is no room above
    const R = Math.round(h * 0.17), gap = 1.6 * fs;
    let y = cy - rs - R - gap;
    if (y < R + fs) y = Math.min(h - R - fs, cy + rs + R + gap);
    const x = Math.round(Math.min(w - R - fs, Math.max(R + fs, cx)));
    y = Math.round(y);
    Object.assign(armLens, { x, y, r: R });
    armCam.position.copy(armAt).addScaledVector(DIR, ARM_R / Math.tan((13 * Math.PI) / 180));
    armCam.lookAt(armAt);
    armCam.near = ARM_R / Math.tan((13 * Math.PI) / 180) - 2.6;
    armCam.updateProjectionMatrix();
    armCam.updateMatrixWorld();
    armEl.style.width = armEl.style.height = `${2 * R}px`;
    armEl.style.transform = `translate(${x - R}px, ${y - R}px)`;
    armRing.setAttribute("cx", cx.toFixed(1)); armRing.setAttribute("cy", cy.toFixed(1)); armRing.setAttribute("r", rs.toFixed(1));
    const dx = x - cx, dy = y - cy, dl = Math.max(1, Math.hypot(dx, dy));
    armLine.setAttribute("x1", (cx + (dx / dl) * rs).toFixed(1)); armLine.setAttribute("y1", (cy + (dy / dl) * rs).toFixed(1));
    armLine.setAttribute("x2", (x - (dx / dl) * R).toFixed(1)); armLine.setAttribute("y2", (y - (dy / dl) * R).toFixed(1));
    if (dl <= rs + R) armLine.style.display = "none";
    // a dot on each belt, past the robot so the arm does not hide it; the chips go beside the lens, in the order of the dots
    for (const n of BELT_NAMES) {
      tmp.set(edge + 2.05, n.y + 0.08, n.z).project(armCam);
      let px = x + tmp.x * R, py = y - tmp.y * R;
      const o = Math.hypot(px - x, py - y), most = R - 8;
      if (o > most) { px = x + ((px - x) / o) * most; py = y + ((py - y) / o) * most; }
      n.px = px; n.py = py;
    }
    const cw = Math.max(...BELT_NAMES.map((n) => n.el.offsetWidth)), right = x + R + 1.4 * fs + cw < w - fs;
    let low = -Infinity;
    for (const n of [...BELT_NAMES].sort((a, b) => a.py - b.py)) {
      const th = n.el.offsetHeight, tw = n.el.offsetWidth;
      let top = Math.max(n.py - th / 2, low + 0.5 * fs);
      top = Math.min(top, h - th - fs);
      low = top + th;
      const left = right ? x + R + 1.4 * fs : x - R - 1.4 * fs - tw;
      n.el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      const ex = right ? left : left + tw, ey = top + th / 2;
      for (const e of [n.halo, n.line]) {
        e.setAttribute("x1", n.px.toFixed(1)); e.setAttribute("y1", n.py.toFixed(1));
        e.setAttribute("x2", ex.toFixed(1)); e.setAttribute("y2", ey.toFixed(1));
      }
      n.dot.setAttribute("cx", n.px.toFixed(1)); n.dot.setAttribute("cy", n.py.toFixed(1));
    }
  };
  const drawArmLens = () => {
    if (armLens.k < 0.02) return;
    drawRound(armCam, armLens.x, armLens.y, armLens.r);
    copyArmLens();
  };

  // ---- the camera: the whole block, seen from the front left and from above
  const TARGET = V(-0.2, 0.9, 1.8), AZ = (-24 * Math.PI) / 180, EL = (33 * Math.PI) / 180;
  const corners: V3[] = [];
  for (const x of [X.baseL, X.baseR]) for (const z of [-7.0, 11.95]) corners.push(V(x, -0.3, z));
  for (const x of [-12.2, 12.2]) corners.push(V(x, 3.0, Z.lawn));
  for (const x of [X.prov - 0.4, X.provR + 0.6]) for (const z of [PROV_Z0, PROV_Z1 + 0.5]) corners.push(V(x, PROV_H + 0.9, z));
  const DIR = V(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)), RIGHT = V(Math.cos(AZ), 0, -Math.sin(AZ));
  // smallCam: where the camera of the small scene looks and how far it is, worked out in fit for the size of the card
  const home = { aim: TARGET.clone(), dist: 60 }, smallCam = { aim: TARGET.clone(), dist: 60 }, near = { aim: TARGET.clone(), dist: 60 }, cam = { aim: TARGET.clone(), dist: 60 }, base = { aim: TARGET.clone(), dist: 60 }, MINI_AT = V(3.9, 1.5, 1.9), MINI_UP = RIGHT.clone().cross(DIR.clone().negate());
  let size = [0, 0];
  // The small scene. With room it looks at the end of the belts and the mail provider, at miniDistance, in the middle of the part of the card
  // the page leaves free, and goes farther only when the block would be cut at an edge of the card. With band, a tall card shows the
  // whole block in the band between its words when it is bigger there
  const fitSmall = (w: number, h: number) => {
    const half = Math.tan((camera.fov * Math.PI) / 360), at = V(0, 0, 0);
    const corner = (d: number) => {
      camera.position.copy(at).addScaledVector(DIR, d);
      camera.lookAt(at);
      camera.updateMatrixWorld();
      return corners.map((c) => c.clone().project(camera));
    };
    const room = opts.room, band = opts.band, d0 = home.dist * (opts.miniDistance ?? 0.5);
    const sideAt = (d: number) => {
      at.copy(MINI_AT);
      if (room) at.addScaledVector(RIGHT, -(room.left ?? 0) * d * half * camera.aspect).addScaledVector(MINI_UP, -(room.bottom - room.top) * d * half);
      return at;
    };
    let dist = d0;
    if (room) {
      const cut = (d: number) => { sideAt(d); const ps = corner(d); return ps.some((p) => p.x > 0.985 || p.y > 0.985 || p.y < -0.985); };
      for (let i = 0; i < 40 && cut(dist); i++) dist *= 1.03;
    }
    smallCam.aim.copy(sideAt(dist));
    smallCam.dist = dist;
    if (band && w > 2 * band.side && h > band.top + band.bottom) {
      const xr = 1 - (2 * band.side) / w, yt = 1 - (2 * band.top) / h, yb = -1 + (2 * band.bottom) / h;
      const bandAt = (d: number) => at.copy(home.aim).addScaledVector(MINI_UP, -((yt + yb) / 2) * d * half);
      const out = (d: number) => { bandAt(d); const ps = corner(d); return ps.some((p) => Math.abs(p.x) > xr || p.y > yt || p.y < yb); };
      let lo = home.dist * 0.3, hi = home.dist * 4;
      for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; if (out(d)) lo = d; else hi = d; }
      if (hi < dist) {
        smallCam.aim.copy(bandAt(hi));
        smallCam.dist = hi;
      }
    }
  };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === size[0] && h === size[1])) return;
    size = [w, h];
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dir = DIR, right = RIGHT, aim = TARGET.clone();
    const look = (d: number) => {
      camera.position.copy(aim).addScaledVector(dir, d);
      camera.lookAt(aim);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return corners.map((c) => c.clone().project(camera));
    };
    // the chip of an app on hover stands over the back wall: that room is kept free above the bays
    const fs = Math.max(10, Math.min(15, w / 92)), room = (opts.mini ? 0 : 13.2 * fs * 2) / h, half = Math.tan((camera.fov * Math.PI) / 360);
    const walls = [V(X.bayL, Y.wallBack + 0.1, Z.hallBack + 0.34), V(X.bayR, Y.wallBack + 0.1, Z.hallBack + 0.34)], upv = RIGHT.clone().cross(DIR.clone().negate());
    const span = (d: number) => {
      const ps = look(d), ws = walls.map((c) => c.clone().project(camera));
      return { xs: ps.map((p) => p.x), top: Math.max(...ps.map((p) => p.y - 0.86), ...ws.map((p) => p.y + room - 0.97)), low: Math.min(...ps.map((p) => p.y)) + 0.95 };
    };
    let far = 160;
    for (let pass = 0; pass < 5; pass++) {
      let lo = 10, hi = 160;
      for (let i = 0; i < 20; i++) {
        const d = (lo + hi) / 2, v = span(d), out = v.xs.some((x) => Math.abs(x) > 0.965) || v.top > 0 || v.low < 0;
        if (out) lo = d; else hi = d;
      }
      far = hi;
      const v = span(far), off = (Math.min(...v.xs) + Math.max(...v.xs)) / 2;
      aim.addScaledVector(right, off * far * half * camera.aspect);
      // v.top is how far the highest thing is under its limit (negative), v.low how far the lowest is over its own
      aim.addScaledVector(upv, ((-v.top - v.low) / 2) * -1 * far * half);
    }
    look(far);
    home.aim.copy(aim);
    home.dist = far;
    fitSmall(w, h);
    if (labelsEl) labelsEl.style.fontSize = `${Math.max(10, Math.min(15, w / 92))}px`;
  };
  // off the screen nothing is drawn
  let visible = true;
  const seen = new IntersectionObserver((all) => {
    visible = all[all.length - 1].isIntersecting;
  });
  seen.observe(canvas);
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);

  const tmp = V(0, 0, 0);
  const place = (l: Label) => {
    if (l.line) l.line.style.display = l.on ? "" : "none";
    if (!l.on) { l.el.style.opacity = "0"; return; }
    tmp.copy(l.p).project(camera);
    const x = (tmp.x * 0.5 + 0.5) * size[0], y = (-tmp.y * 0.5 + 0.5) * size[1];
    l.el.style.opacity = "1";
    const half = size[0] < PHONE ? l.el.offsetWidth / 2 : 0; // on a phone the whole chip stays in the frame
    const fs = parseFloat(labelsEl?.style.fontSize || "13"), cy = l.up ? chipTop - (l.up - 1) * 2.45 * fs : l.lift ? y - l.lift * fs : y;
    l.el.style.transform = `translate(${Math.round(Math.max(half + 6, Math.min(size[0] - half - 6, x)))}px, ${Math.round(cy)}px) translate(-50%, ${l.vy === "bottom" ? "-100%" : "0"})`;
    if (l.up || l.lift) {
      if (!l.line) { l.line = document.createElementNS(SVGNS, "g"); l.line.innerHTML = `<line style="stroke:${C.ink}" stroke-opacity=".45" stroke-width="1"/><circle r="2.6" style="fill:${C.ink}"/>`; ties.append(l.line); }
      const [ln, dot]: Iterable<NumberAttrs> = l.line.children;
      ln.setAttribute("x1", x); ln.setAttribute("y1", y); ln.setAttribute("x2", x); ln.setAttribute("y2", cy);
      dot.setAttribute("cx", x); dot.setAttribute("cy", y);
    }
  };

  // ---- each frame
  const laneSpeed: Record<string, number> = { batch: LANE_V, urgent: URGENT_V };
  // a batch letter stays at the height of the feeder over the end roller and goes down only at the end; an urgent one hops over the
  // batch lane. So a letter can go into another one only in the last part of its way, from this part of it
  const LOW: Record<string, number> = { batch: 0.66, urgent: 0.85 };
  // a letter that comes down on a lane is low on it from `lowAt` seconds and lies on it at `after`; from then it runs with the lane.
  // No other letter of that lane may be near it at any moment while both are low on the lane: the ones that run on it, the ones that
  // come down from a bay, and the one the robot puts down. Two letters that lie on the lane run at the same speed, so looking until both
  // lie on it is enough
  const laneFree = (kind: LetterKind, x: number, after: number, lowAt: number) => {
    const v = laneSpeed[kind];
    type Way = { x: number; from: number; at: number };
    const ways: Way[] = [];
    for (const l of letters) {
      if ((l.lane ?? l.kind) !== kind) continue;
      if (l.phase === "lane") ways.push({ x: l.x, from: 0, at: 0 });
      else if (l.phase === "cross") ways.push({ x: l.x, from: Math.max(0, (LOW[l.kind] - l.t) * l.cross!), at: Math.max(0, (1 - l.t) * l.cross!) });
    }
    if (kind === "urgent" && bot.held && bot.step === "down2") ways.push({ x: BOT.dropX, from: 0, at: 0.26 * (1 - bot.t) });
    const pos = (w: Way, tau: number) => (tau < w.from ? null : w.x + v * Math.max(0, tau - w.at));
    const me: Way = { x, from: lowAt, at: after };
    const near = (tau: number, w: Way) => { const a = pos(me, tau), b = pos(w, tau); return a !== null && b !== null && Math.abs(a - b) < GAP; };
    for (const w of ways) {
      const end = Math.max(after, w.at);
      for (let tau = Math.max(lowAt, w.from); tau < end; tau += 0.04) if (near(tau, w)) return false;
      if (near(end, w)) return false;
    }
    return true;
  };
  // the turn of a bay: a letter that waits at the end of its feeder for more than WAIT_TURN seconds stops the bays before it on the same
  // lane, and the robot for the urgent lane, from putting new letters down, until it went down itself. So the lane in front of it gets
  // free, and no bay waits for long because the bays before it take every gap
  const WAIT_TURN = 0.8;
  const turnOfOther = (kind: LetterKind, x: number) => letters.some((o) => o.phase === "feeder" && o.kind === kind && (o.wait ?? 0) > WAIT_TURN && o.row!.x! > x + 0.01);
  let last = performance.now(), frame = 0, time = 0, pulseProv = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (document.hidden || !visible) { last = now; return; }
    fit();
    const real = Math.min(0.05, (now - last) / 1000), dt = still.matches ? 0 : real;
    last = now;
    time += dt;
    // the camera: the whole block, or close to what was clicked, which is put at the left so its numbers fit at the right
    focusK += ((focus ? 1 : 0) - focusK) * (still.matches ? 1 : 1 - Math.exp(-real * 4.5));
    if (focus) {
      const at = focus.kind === "row" ? [focus.row.x!, 1.1, 0.2, 0.46] : focus.kind === "provider" ? [provX - 0.5, 2.0, 2.4, 0.56] : [focus.gov.x, 2.3, -1.6, 0.46];
      near.dist = home.dist * at[3];
      near.aim.set(at[0], at[1], at[2]).addScaledVector(RIGHT, 0.44 * near.dist * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    }
    miniK += ((mini ? 1 : 0) - miniK) * (still.matches ? 1 : 1 - Math.exp(-real * 3.2));
    const ease = sm(focusK), shrink = sm(miniK);
    // the small scene: its place is worked out in fitSmall
    base.aim.lerpVectors(home.aim, smallCam.aim, shrink);
    base.dist = home.dist + (smallCam.dist - home.dist) * shrink;
    cam.aim.lerpVectors(base.aim, near.aim, ease);
    cam.dist = base.dist + (near.dist - base.dist) * ease;
    camera.position.copy(cam.aim).addScaledVector(DIR, cam.dist);
    camera.lookAt(cam.aim);
    camera.updateMatrixWorld();
    const open = !!focus && focusK > 0.5;
    panel.style.opacity = back.style.opacity = open ? "1" : "0";
    panel.style.pointerEvents = back.style.pointerEvents = open ? "auto" : "none";
    if (!state) { renderer.render(scene, camera); return; }
    const k = 1 - Math.exp(-real * 6);
    // in the detail of one bay the other bays fade, with their cables and the letters on their feeders, so the eye stays on the one clicked
    const fadeK = still.matches ? 1 : 1 - Math.exp(-real * 5);
    for (const r of rows.values()) {
      r.washK += ((focus && focus.kind === "row" && focus.row !== r ? 1 : 0) - r.washK) * fadeK;
      if (r.washK > 0.002 || r.washed > 0.002) {
        const v = r.washK > 0.002 ? r.washK : 0;
        for (const o of [r.g, r.cable, r.pulse]) wash(o, v);
        r.washed = v;
      }
    }
    for (const l of letters) {
      const v = l.row && (l.phase === "feeder" || l.phase === "cross") && l.row.washK > 0.002 ? l.row.washK : 0;
      if (v > 0 || l.washed! > 0) { wash(l.g, v); l.washed = v; }
    }
    laneSpeed.batch += ((state.dailyHold ? 0 : LANE_V) - laneSpeed.batch) * (1 - Math.exp(-real * 2.5));
    edge += (edgeTo - edge) * Math.min(1, dt * 3);
    setEdge();
    for (const lot of lots) {
      lot.show += ((lot.right < edgeTo - 1.6 ? 1 : 0) - lot.show) * Math.min(1, dt * 4);
      lot.g.visible = lot.show > 0.02;
      lot.g.scale.setScalar(Math.max(0.001, sm(lot.show)));
    }
    farBelt.map.offset.x -= (laneSpeed.batch * dt) / 0.62;
    nearBelt.map.offset.x -= (URGENT_V * dt) / 0.62;
    retBelt.map.offset.x += (RET_V * dt) / 0.62;

    for (const gov of govs) {
      if (!gov.g.visible) continue;
      gov.x += (gov.toX! - gov.x) * k;
      gov.g.position.set(gov.x, Y.wallBack + 0.06, Z.hallBack - 0.3);
    }
    for (const r of [...rows.values()]) {
      r.show += ((r.gone ? 0 : 1) - r.show) * k;
      if (r.gone && r.show < 0.02) {
        for (const l of letters.filter((l) => l.row === r && l.phase !== "lane")) dropLetter(l);
        scene.remove(r.g, r.cable, r.pulse);
        r.cable.geometry.dispose();
        rows.delete(r.key);
        continue;
      }
      r.x! += (r.toX - r.x!) * k;
      r.g.position.x = r.x!;
      const grow = Math.max(0.001, sm(r.show));
      r.g.scale.set(grow * narrow, grow, grow);
      r.cable.visible = r.show > 0.5 && !r.gone;
      if (r.gov) setCable(r, r.gov);
      r.door.scale.y += (r.doorTo - r.door.scale.y) * k;
      r.arm.rotation.z += (r.armTo - r.arm.rotation.z) * (1 - Math.exp(-real * 12));
      r.feeder.map.offset.x -= ((r.rb > 0 || r.ru > 0 ? r.fv : 0) * dt) / 0.62;
      if (r.pulseT >= 0 && r.curve) {
        r.pulseT += real / 1.2;
        r.pulse.visible = r.pulseT < 1;
        if (r.pulseT < 1) r.pulse.position.copy(r.curve.getPointAt(sm(r.pulseT)));
        else r.pulseT = -1;
      } else r.pulse.visible = false;
      // a new letter leaves the piles when its time comes and the start of the feeder is free; urgent goes first. A time missed because
      // the feeder was full is kept for one letter only, so a full feeder does not send a burst after
      if (r.gone || r.b.off) continue;
      r.nextB = Math.max(-1, r.nextB - dt * r.rb);
      r.nextU = Math.max(-1, r.nextU - dt * r.ru);
      if (!letters.some((o) => o.row === r && o.phase === "feeder" && o.z! < Z.feed0 + FEED_GAP)) {
        const kind = r.ru > 0 && r.nextU <= 0 ? "urgent" : r.rb > 0 && r.nextB <= 0 ? "batch" : null;
        if (kind) {
          if (kind === "urgent") r.nextU += 1; else r.nextB += 1;
          const l = takeLetter(kind);
          l.row = r;
          l.z = Z.feed0;
          l.wait = 0;
        }
      }
    }
    const armOpen = new Set<Row>();
    for (const l of [...letters]) {
      const r = l.row!;
      if (l.phase === "feeder") {
        // each letter stops behind the one ahead of it, and at the end of the feeder
        let stop = Z.wait;
        for (const o of letters) if (o !== l && o.row === r && (o.phase === "feeder" ? o.z! > l.z! : o.phase === "cross" && o.t < 0.6)) stop = Math.min(stop, (o.phase === "feeder" ? o.z! : o.g.position.z) - FEED_GAP);
        l.z = Math.max(l.z!, Math.min(stop, l.z! + r.fv * dt));
        l.wait = l.z >= Z.wait - 0.001 ? (l.wait ?? 0) + dt : 0;
        l.g.position.set(r.x!, Y.feeder + 0.045, l.z);
        l.g.rotation.y = Math.PI / 2;
        l.g.scale.setScalar(sm((l.z - Z.feed0) / 0.35));
        const cross = l.kind === "urgent" ? 0.8 : 0.5;
        if (l.z >= Z.wait && (l.kind === "urgent" || !state.dailyHold) && !turnOfOther(l.kind, r.x!) && laneFree(l.kind, r.x!, cross, cross * LOW[l.kind])) { l.phase = "cross"; l.t = 0; l.x = r.x!; l.cross = cross; }
      } else if (l.phase === "cross") {
        armOpen.add(r);
        l.t += dt / l.cross!;
        const t = sm(l.t), z1 = l.kind === "urgent" ? Z.near : Z.far, z = Z.wait + (z1 - Z.wait) * t;
        if (l.kind === "urgent") {
          const hop = Math.sin(Math.PI * c01((l.t - 0.25) / 0.75)) * 0.5;
          l.g.position.set(l.x, Y.feeder + 0.045 + (Y.lane - Y.feeder) * t + hop + overRollers(nearBelt, l.x) * t, z);
        } else {
          // batch email stays at the height of the feeder over its end roller, then drops onto the lane
          const off = Z.gate + 0.3, s = c01((z - off) / (z1 - off));
          l.g.position.set(l.x, Y.feeder + 0.045 + (Y.lane - Y.feeder) * s * s + overRollers(farBelt, l.x) * s * s, z);
        }
        l.g.rotation.y = (Math.PI / 2) * (1 - t);
        if (l.t >= 1) l.phase = "lane";
      } else if (l.phase === "lane") {
        const lane = l.lane ?? l.kind;
        l.x += laneSpeed[lane] * dt;
        l.g.position.set(l.x, Y.lane + 0.045 + lift(l, lane === "urgent" ? nearBelt : farBelt, l.x, dt), lane === "urgent" ? Z.near : Z.far);
        l.g.rotation.y = 0;
        if (l.x > X.prov + 0.5) { dropLetter(l); pulseProv = 1; }
      } else if (l.phase === "back") {
        // it stops at the end of the belt, or behind the letter that waits there, until the robot takes it
        const ahead = letters.some((o) => o !== l && o.phase === "back" && o.x < l.x && l.x - o.x < 0.8);
        if (!ahead) l.x = Math.max(BOT.pickX, l.x - RET_V * dt);
        l.g.position.set(l.x, Y.ret + 0.045 + lift(l, retBelt, l.x, dt), Z.ret);
        l.g.rotation.y = 0;
      }
    }
    for (const r of rows.values()) r.armTo = armOpen.has(r) ? 1.15 : 0;
    // the robot: down on the letter, up, round to the urgent lane, down when there is room, up and back
    {
      const low1 = Y.ret + 0.16, low2 = Y.lane + 0.16, high = BOT.up - 0.25, go = (len: number) => { bot.t += dt / len; return bot.t >= 1; }, next = (step: string) => { bot.step = step; bot.t = 0; };
      if (bot.step === "rest") { const l = letters.find((o) => o.phase === "back" && o.x <= BOT.pickX + 0.01); if (l) { bot.aim = l; next("down1"); } }
      else if (bot.step === "down1") { const end = go(0.28); bot.y = high + (low1 - high) * sm(bot.t); if (end) { bot.held = bot.aim!; bot.held.phase = "held"; next("up1"); } }
      else if (bot.step === "up1") { const end = go(0.25); bot.y = low1 + (high - low1) * sm(bot.t); if (end) next("round"); }
      else if (bot.step === "round") { const end = go(0.75); bot.yaw = BOT.yawPick + (BOT.yawDrop - BOT.yawPick) * sm(bot.t); if (end) next("wait"); }
      else if (bot.step === "wait") { if (!turnOfOther("urgent", BOT.dropX) && laneFree("urgent", BOT.dropX, 0.26, 0.1)) next("down2"); }
      else if (bot.step === "down2") { const end = go(0.26); bot.y = high + (low2 - high) * sm(bot.t); if (end) { const l = bot.held!; setBot(); bot.held = null; l.phase = "lane"; l.lane = "urgent"; l.x = BOT.dropX; next("up2"); } }
      else if (bot.step === "up2") { const end = go(0.22); bot.y = low2 + (high - low2) * sm(bot.t); if (end) next("home"); }
      else if (bot.step === "home") { const end = go(0.65); bot.yaw = BOT.yawDrop + (BOT.yawPick - BOT.yawDrop) * sm(bot.t); if (end) next("rest"); }
      setBot();
    }
    // email that the provider refused over the rate comes back on the low belt to be tried again
    if (retryRate > 0) {
      retryNext -= dt * retryRate;
      const queued = letters.filter((o) => o.phase === "back").length;
      if (retryNext <= 0 && queued < 5 && !flyers.some((f) => f.t < 0 && f.x > X.prov - 0.6)) { retryNext = 1; const l = takeLetter("retry"); l.phase = "back"; l.x = X.prov + 0.3; }
    }
    // the letters for the mailbox: along the low belt like the others, then a curve through the air, high over the rail and down
    // in front of the slot, smaller as it goes, and at last into the slot
    flyNext -= dt;
    if (flyWait > 0 && flyNext <= 0 && !letters.some((o) => o.phase === "back" && o.x > X.prov - 0.6)) {
      flyWait--;
      flyNext = 0.5;
      const g = pool.lost.pop() ?? envelope("lost");
      g.visible = true;
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      flyers.push({ g, x: X.prov + 0.3, t: -1 });
    }
    for (const f of [...flyers]) {
      if (f.t < 0) {
        f.x -= RET_V * dt;
        f.g.position.set(f.x, Y.ret + 0.045 + lift(f, retBelt, f.x, dt), Z.ret);
        if (f.x <= MAILBOX.x + 1.0) { f.t = 0; f.from = f.g.position.clone(); }
        continue;
      }
      f.t += dt / 0.95;
      const to = V(MAILBOX.x, 0.09 + MAILBOX.slotY, MAILBOX.z + MAILBOX.front + 0.18);
      if (f.t < 1) {
        const s = f.t, top = V((f.from!.x + to.x) / 2, 2.1, (f.from!.z + to.z) / 2 + 0.2), a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
        f.g.position.set(a * f.from!.x + b * top.x + c * to.x, a * f.from!.y + b * top.y + c * to.y, a * f.from!.z + b * top.z + c * to.z);
        f.g.rotation.set(Math.sin(Math.PI * s) * 0.7, (1 - sm(s)) * Math.PI * 1.5, 0);
        f.g.scale.setScalar(1 - 0.45 * sm(s));
      } else {
        const u = Math.min(1, (f.t - 1) / 0.3);
        f.g.position.set(to.x, to.y, to.z - 0.45 * u);
        f.g.rotation.set(0.2, 0, 0);
        f.g.scale.setScalar(0.55);
        if (u >= 1) { f.g.visible = false; pool.lost.push(f.g); flyers.splice(flyers.indexOf(f), 1); }
      }
    }
    for (const s of slots) {
      if (Math.abs(s.to - s.on) < 0.001) continue;
      s.on += (s.to - s.on) * k;
      s.g.visible = s.on > 0.02;
      s.g.scale.setScalar(Math.max(0.001, sm(s.on)));
    }
    pulseProv = Math.max(0, pulseProv - real * 3);
    // a lamp on a wall does not grow: it gets brighter when email goes in, and it beats when the batch is held
    lampColor(provLamp, provLamp.userData.color, 1 + 0.45 * pulseProv + (state.dailyHold ? 0.3 * Math.sin(time * 4) : 0));
    if (signalMat) {
      const now = overNow > 0, wave = Math.sin((time * Math.PI * 2) / (now ? 0.8 : 1.6));
      signalMat.emissive.set(now ? C.coral : "#f2b7a8");
      signalMat.emissiveIntensity = now || overDay > 0 ? 1.5 * c01(wave * 4 + 0.5) : 0;
    }
    for (const car of cars) {
      car.g.position.x += car.dir * 0.55 * dt;
      if (car.g.position.x > X.baseR + 1) car.g.position.x = X.baseL - 1;
      if (car.g.position.x < X.baseL - 1) car.g.position.x = X.baseR + 1;
      // the car fades out slowly while its nose comes to the end of the street, and fades in the same way at the other end;
      // the beams go a little before it, since they reach further ahead
      const x = car.g.position.x, near = Math.min(x - X.baseL, X.baseR - x), ahead = car.dir > 0 ? X.baseR - x : x - X.baseL;
      const k = sm((near - 1.1) / 1.8);
      car.g.visible = k > 0.003;
      for (const m of car.meshes ?? []) { m.material.opacity = k; m.castShadow = k > 0.5; }
      if (car.beamMat) car.beamMat.opacity = k * sm((ahead - 1.6) / 2.0);
    }

    // chips
    const whole3d = !focus && focusK < 0.05 && !mini && miniK < 0.05;
    provChip.on = whole3d && !armLens.on; // the chips of the belts take its place while the lens of the robot is open
    // over the building and tied to the middle of its roof by a line, like the chip of a governor
    provChip.p.set(provX, PROV_H + 0.1, provZ);
    provChip.lift = 2.2;
    setHtml(provChip, `${say("Mail provider", "Provedor de e-mail")}&nbsp; <span style="font-weight:500;opacity:.82">${whole(state.usedLastDay)} ${say("of", "de")} ${whole(state.limits.dailyLimit)}</span>`);
    const fsNow = parseFloat(labelsEl?.style.fontSize || "13");
    chipTop = 1e9;
    for (const r of order) { tmp.set(r.x!, Y.wallBack + 0.1, Z.hallBack + 0.34).project(camera); chipTop = Math.min(chipTop, (-tmp.y * 0.5 + 0.5) * size[1] - 5.2 * fsNow); }
    // the name of an app shows only on hover over its bay, with what it sends now
    rowChip.on = whole3d && hover?.kind === "row";
    if (rowChip.on) {
      const r = (hover as RowHover).row, b = r.b;
      rowChip.p.set(r.x!, Y.wallBack + 0.1, Z.hallBack + 0.34);
      rowChip.up = 1;
      const told = b.off ? [sub(b.lastHoursAgo! <= 0 ? say("Sent email this hour, not asking now", "Enviou nesta hora, não pede agora") : say(`Last email ${b.lastHoursAgo} ${b.lastHoursAgo === 1 ? "hour" : "hours"} ago`, `Último e-mail há ${b.lastHoursAgo} ${b.lastHoursAgo === 1 ? "hora" : "horas"}`))]
        : [sub(`${say("Batch", "Lote")} ${state.dailyHold ? say("held", "parado") : perSecond(b.batchRatePerSecond)}, ${whole(b.batchPending)} ${say("waiting", "na fila")}`), sub(`${say("Urgent", "Urgente")} ${perSecond(b.urgentRatePerSecond)}, ${whole(b.urgentPending)} ${say("waiting", "na fila")}`)];
      setHtml(rowChip, `<div style="display:flex;gap:.55em"><span style="width:.3em;border-radius:.2em;background:${b.off ? C.idle : r.hue}"></span><span><b>${esc(b.application)}</b><br>${told.join("<br>")}</span></div>`);
    }
    // each governor has its chip all the time, like the one of the mail provider, over its cabin and tied to its roof by a line:
    // the batch its apps send now and how many apps it tells how fast to send. Like the one of the provider, it goes away while the lens of the robot is open
    for (const gov of govs) {
      gov.chip ??= chip("node");
      const c = gov.chip, mine = (gov.mine ?? []).filter((r) => !r.b.off);
      c.on = whole3d && gov.g.visible && !armLens.on;
      if (!c.on) continue;
      c.p.set(gov.x, Y.wallBack + 0.06 + 1.3, Z.hallBack - 0.3);
      c.lift = size[0] < PHONE ? 5 : 1.4; // on a phone it goes over the chip of the provider
      const rate = mine.filter((r) => r.b.inBatchSplit).reduce((t, r) => t + r.b.batchRatePerSecond, 0);
      setHtml(c, `${govName(gov.at!)}&nbsp; <span style="font-weight:500;opacity:.82">${state.dailyHold ? say("batch held", "lote parado") : `${say("batch", "lote")} ${perSecondShort(rate)}`} · ${mine.length} ${mine.length === 1 ? "app" : "apps"}</span>`);
    }
    for (const l of labels) place(l);
    placeLens();
    placeArmLens(real);
    renderer.render(scene, camera);
    drawLens();
    drawArmLens();
  };
  frame = requestAnimationFrame(tick);

  // the night: a dark sky, the moon in place of the sun, warm lamps on the posts, in the booth and at the mail provider, the soft light of the two tall posts over the hall
  const setNight = (on: boolean) => {
    night = !!on;
    const sky = night ? SKY.night : SKY.day;
    if (!clear) {
      (scene.background as THREE.Color).set(sky);
      table.material.color.set(sky);
      maskMat.color.set(sky);
    }
    scene.environmentIntensity = night ? 0.05 : 0.3;
    hemi.color.set(night ? 0x8fa6d8 : 0xffffff);
    hemi.groundColor.set(night ? 0x141a2a : 0xcfc9bf);
    hemi.intensity = night ? 0.3 : 1.15;
    sun.color.set(night ? 0x9db4ff : 0xfff4e6);
    sun.intensity = night ? 0.55 : 3.3;
    fill.intensity = night ? 0.08 : 0.9;
    for (const o of nightOnly) o.visible = night;
    for (const m of nightGlow) m.emissiveIntensity = night ? 1.6 : 0;
  };
  setNight(night);
  return {
    update,
    /** Night (true) or day (false), at once. */
    night: setNight,
    /** The card opens into the page (true) or goes back to the small scene (false). */
    wide(on: boolean) { mini = !on; if (mini) closeFocus(); },
    /** The color of an app in the drawing, for the lists of the page. */
    hueOf: (key: string) => rows.get(key)?.hue ?? null,
    stop() {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
      for (const e of [panel, back, lensEl, lensText, hourTip]) e.remove();
      for (const l of labels) l.el.remove();
      ties.remove();
      scene.traverse((o: THREE.Object3D & { geometry?: THREE.BufferGeometry }) => { if (o.geometry && !geos.has(o.geometry as unknown as string)) o.geometry.dispose?.(); });
      pmrem.dispose();
      renderer.dispose();
      // the browser keeps few WebGL contexts, so this one is given back at once
      renderer.forceContextLoss();
    },
  };
}
