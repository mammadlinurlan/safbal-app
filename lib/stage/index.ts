import * as THREE from "three";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { loadBee } from "./bee";
import { JAR_TOP, SHIFT } from "./jar";
import { buildWorld, COMB, SUN } from "./world";

/*
  One canvas, two jobs:
  - "film": the opening scene, driven by p (0..1) as the visitor scrolls;
  - "page": only the bee, on a transparent canvas above the sections.
*/

/** Where the bee should be on the page, in CSS pixels. */
export type PageTarget = { x: number; y: number; size: number; yaw: number; rest: number; /** 1 = still standing on the jar, 0 = in the air */ stand: number };
export type Spot = { x: number; y: number; size: number };

export type Stage = {
  resize: (w: number, h: number, dpr: number) => void;
  film: (p: number, time: number, dt: number, pointer: { x: number; y: number }, withBee?: boolean) => void;
  page: (t: PageTarget, time: number, dt: number) => void;
  /** Where the film last drew the bee, in CSS pixels. */
  spot: () => Spot;
  dispose: () => void;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);

type Key = [p: number, ...v: number[]];
/** Smooth interpolation through keys (monotone in p, Catmull-Rom tangents). */
function track(keys: Key[], p: number): number[] {
  if (p <= keys[0][0]) return keys[0].slice(1);
  const last = keys[keys.length - 1];
  if (p >= last[0]) return last.slice(1);
  const i = keys.findIndex((k) => k[0] > p) - 1;
  const a = keys[i], b = keys[i + 1], z = keys[i - 1] ?? a, c = keys[i + 2] ?? b;
  const d = b[0] - a[0], t = (p - a[0]) / d, t2 = t * t, t3 = t2 * t;
  return a.slice(1).map((_, n) => {
    const j = n + 1;
    const ma = z === a ? 0 : ((b[j] - z[j]) / (b[0] - z[0])) * d;
    const mb = c === b ? 0 : ((c[j] - a[j]) / (c[0] - a[0])) * d;
    return (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[j] + (t3 - t2) * mb;
  });
}

/*
  The film, in p:
  .00 meadow, .22 round the hive, .26 lid, .36 frame, .56 bee lands on the comb,
  .67 frame moves over the jar (unseen: the comb fills the picture), .77 honey
  falls, .80 the jar fills, .93 the thread ends, .95 lid on, bee lands on it.
  From .67 on, x and z are measured from the frame, wherever it is.
*/
// p, camera x y z, look x y z
const CAM_WIDE: Key[] = [
  [0, -1.2, 1.7, 9.4, -1.75, 2.35, 0],
  [0.22, -4.6, 1.5, 6.8, 2.15, 2.45, -0.4],
  [0.43, 0.9, 3.5, 5.7, -1.15, 3.6, 0],
  [0.57, 0.3, 4.2, 1.9, 0.06, 4.08, 0],
  [0.655, 0.12, 4.16, 0.98, 0.1, 4.12, 0],
  [0.71, 0.1, 4.14, 0.9, 0.1, 4.12, 0],
  [0.79, -0.75, 3.15, 4.3, -0.85, 2.95, 0],
  [0.92, 0.15, 2.95, 3.6, -0.72, 2.6, 0],
  [1, 0.1, 2.85, 3.1, -0.42, 2.45, 0],
];
const CAM_TALL: Key[] = [
  [0, -0.5, 2, 14.5, 0, 4.35, 0],
  [0.22, -5.6, 1.7, 10.5, 0, 4.1, 0],
  [0.43, 0.7, 3.8, 9.2, 0, 5.05, 0],
  [0.57, 0.2, 4.2, 2.3, 0, 4.12, 0],
  [0.655, 0.04, 4.15, 1.15, 0.02, 4.12, 0],
  [0.71, 0.02, 4.13, 1.0, 0.02, 4.12, 0],
  [0.79, -0.7, 3.3, 5.4, -0.12, 3.45, 0],
  [0.92, 0.3, 3.1, 4.9, -0.12, 3.15, 0],
  [1, 0.1, 3, 3.9, -0.12, 2.75, 0],
];
// p, screen x y (-1..1), distance from camera, resting yaw
const BEE_WIDE: Key[] = [
  [0, -0.03, 0.62, 1.8, -0.75],
  [0.07, -0.3, 0.1, 1.05, -0.9],
  [0.12, -0.62, -0.2, 0.85, -0.5],
  [0.17, -0.7, 0.3, 1.3, 0.9],
  [0.25, -0.32, 0.5, 1.7, 0.6],
  [0.34, 0.6, 0.35, 2.4, 0.9],
  [0.43, 0.72, 0.42, 2.3, -0.6],
  [0.5, 0.5, 0.45, 1.4, -0.4],
  [0.64, 0.45, 0.1, 0.9, 0],
  [0.75, 0.6, 0.3, 1.5, -0.6],
  [0.84, 0.66, 0.02, 1.9, -0.9],
  [0.93, 0.6, 0.3, 1.9, -0.7],
];
const BEE_TALL: Key[] = [
  [0, 0.45, -0.16, 2.1, -0.75],
  [0.07, 0, -0.2, 1.25, -0.9],
  [0.12, -0.3, -0.34, 1.5, -0.5],
  [0.17, -0.42, -0.2, 1.8, 0.9],
  [0.25, -0.35, -0.14, 2.2, 0.6],
  [0.34, 0.5, 0.02, 2.6, 0.9],
  [0.43, 0.55, 0.12, 2.6, -0.6],
  [0.5, 0.5, 0.35, 1.7, -0.4],
  [0.64, 0.4, 0.1, 1.1, 0],
  [0.75, 0.45, -0.1, 2, -0.6],
  [0.84, 0.55, -0.3, 2.4, -0.9],
  [0.93, 0.5, -0.1, 2.4, -0.7],
];
/** How the bee stands on the jar lid when the film hands it to the page. */
export const LID_YAW = -0.75;
const BEE_SIZE = 0.2; // world length: true to the comb cells

export async function createStage(canvas: HTMLCanvasElement, hi: boolean): Promise<Stage> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const [bee, world] = await Promise.all([loadBee("/models/bee.glb", hi ? 12 : 7), buildWorld(hi)]);
  const scene = new THREE.Scene();
  const fog = new THREE.Fog("#ecd7a8", 11, 60);
  scene.add(world.group);

  const hemi = new THREE.HemisphereLight("#bcd6e8", "#6a6a38", 0.9);
  const sun = new THREE.DirectionalLight("#ffd196", 3.1);
  sun.position.copy(SUN);
  sun.target.position.set(0, 2, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(hi ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 0.5, far: 24 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  hemi.layers.enable(1);
  sun.layers.enable(1);
  scene.fog = fog;
  scene.add(hemi, sun, sun.target);

  // light and reflections from a real sunset (Poly Haven, CC0)
  const hdr = await new EXRLoader().loadAsync("/models/sunset.exr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.5;
  hdr.dispose();
  pm.dispose();

  const holder = new THREE.Group();
  holder.add(bee.root);
  scene.add(holder);

  const cam = new THREE.PerspectiveCamera(35, 1, 0.05, 320);
  const flat = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  flat.position.z = 10;
  flat.layers.set(1);
  let vw = 1, vh = 1;

  const eul = new THREE.Euler(), q = new THREE.Quaternion(), turn = new THREE.Quaternion();
  const dir = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();
  const restQ = new THREE.Quaternion();
  // standing on the comb: feet to the wax, head up and a little to the left
  const standing = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.7));

  /* The film and the page each remember their own bee; both may be drawn in one frame. */
  const flight = () => ({ on: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Quaternion(), size: 1, rest: 0 });
  type Flight = ReturnType<typeof flight>;
  const inFilm = flight(), onPage = flight();
  const spot: Spot = { x: 0, y: 0, size: 1 };

  /* Move towards a point like something with weight: lag, then lean into the turn. */
  function fly(f: Flight, goal: THREE.Vector3, unit: number, dt: number, snap: boolean, calm: number) {
    if (snap) {
      f.pos.copy(goal);
      f.vel.set(0, 0, 0);
      f.rot.copy(restQ);
    } else {
      f.pos.lerp(goal, damp(4.5, dt));
      f.vel.copy(f.pos).sub(f.prev).divideScalar(Math.max(dt, 1 / 240) * unit);
      const speed = Math.min(1, f.vel.length() / 2.2) * (1 - calm);
      q.copy(restQ);
      if (speed > 0.05) {
        dir.copy(f.vel).normalize();
        eul.set(-dir.y * 0.7 + 0.12, Math.atan2(dir.x, dir.z + 0.35), -dir.x * 0.35, "YXZ");
        q.slerp(turn.setFromEuler(eul), Math.min(1, speed * 1.5));
      }
      f.rot.slerp(q, damp(5, dt));
    }
    f.prev.copy(f.pos);
  }

  function wear(f: Flight, dt: number, snap: boolean) {
    holder.position.copy(f.pos);
    holder.scale.setScalar(f.size);
    bee.root.quaternion.copy(f.rot);
    bee.setRest(f.rest);
    bee.update(snap ? 0.016 : dt);
  }

  return {
    resize(w, h, dpr) {
      vw = w; vh = h;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      for (const c of [cam, flat]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    },

    film(p, time, dt, pointer, withBee = true) {
      const tall = vw / vh < 0.85;
      const c = track(tall ? CAM_TALL : CAM_WIDE, p);
      const drift = 1 - span(p, 0.4, 0.62);
      const shift = span(p, 0.67, 0.695);
      const ax = shift * SHIFT.x, az = shift * SHIFT.z;
      cam.position.set(c[0] + ax + pointer.x * 0.35 * drift, c[1] + (Math.sin(time * 0.35) * 0.05 - pointer.y * 0.2) * drift, c[2] + az);
      cam.lookAt(look.set(c[3] + ax, c[4], c[5] + az));
      cam.updateMatrixWorld();

      world.pose({ 
        lid: span(p, 0.26, 0.39), frame: span(p, 0.36, 0.5), drip: span(p, 0.44, 0.62), swarm: 0.35 + 0.65 * span(p, 0.22, 0.42),
        shift, flow: span(p, 0.77, 0.8), stop: span(p, 0.925, 0.945), fill: span(p, 0.798, 0.935), cap: span(p, 0.945, 0.975),
      });
      world.update(time, cam.position);

      const [nx, ny, dist, yaw] = track(tall ? BEE_TALL : BEE_WIDE, p);
      const halfH = Math.tan((cam.fov * Math.PI) / 360) * dist;
      want.set(nx * halfH * cam.aspect, ny * halfH + Math.sin(time * 2.1) * 0.02, -dist).applyMatrix4(cam.matrixWorld);
      want.x += Math.sin(time * 1.3) * 0.02;
      const ease = (t: number) => t * t * (3 - 2 * t);
      const l = ease(span(p, 0.55, 0.66)) * (1 - ease(span(p, 0.705, 0.76)));
      const onLid = ease(span(p, 0.965, 0.998));
      look.set(COMB.x + ax + (tall ? 0.03 : 0.24), COMB.y + (tall ? -0.08 : 0.01), COMB.z + 0.035 + (1 - l) * 0.3 + az);
      want.lerp(look, l);
      want.lerp(look.copy(JAR_TOP).setY(JAR_TOP.y + 0.1 + (1 - onLid) * 0.12), onLid);

      eul.set(0.1 + Math.sin(time * 1.7) * 0.06, yaw, Math.sin(time * 1.1) * 0.08, "YXZ");
      restQ.setFromEuler(eul).premultiply(cam.quaternion).slerp(standing, l).slerp(turn.setFromEuler(eul.set(0, LID_YAW, 0)), onLid);
      const snap = !inFilm.on || dt === 0;
      inFilm.on = withBee;
      inFilm.size = BEE_SIZE;
      inFilm.rest = Math.max(span(p, 0.635, 0.66) * (1 - span(p, 0.7, 0.715)), span(p, 0.99, 0.998));
      fly(inFilm, want, 0.45, dt, snap, Math.max(l, onLid));

      const depth = look.copy(inFilm.pos).applyMatrix4(cam.matrixWorldInverse).z;
      look.applyMatrix4(cam.projectionMatrix);
      spot.x = (look.x * 0.5 + 0.5) * vw;
      spot.y = (0.5 - look.y * 0.5) * vh;
      spot.size = (BEE_SIZE * vh) / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.max(0.2, -depth));

      holder.visible = withBee;
      if (withBee) {
        onPage.on = false;
        wear(inFilm, dt, snap);
      }
      renderer.shadowMap.autoUpdate = true;
      renderer.render(scene, cam);
      holder.visible = true;
    },

    spot: () => spot,

    page(t, time, dt) {
      const f = onPage;
      const H = 2 * Math.tan((flat.fov * Math.PI) / 360) * flat.position.z;
      const px = H / vh;
      const calm = (1 - t.rest) * (1 - t.stand);
      const at = (x: number, y: number) => want.set((x - vw / 2) * px, (vh / 2 - y) * px, 0);

      eul.set(0.16 + Math.sin(time * 1.7) * 0.06 * calm, t.yaw, Math.sin(time * 1.2) * 0.1 * calm, "YXZ");
      restQ.setFromEuler(eul);

      const snap = dt === 0;
      if (!f.on || snap) {
        // take over exactly where the film left the bee, if it did
        if (!snap && t.stand > 0) at(spot.x, spot.y);
        else at(t.x, t.y);
        f.size = (!snap && t.stand > 0 ? spot.size : t.size) * px;
        f.rest = Math.max(t.rest, t.stand);
        fly(f, want, H * 0.35, dt, true, 0);
        f.on = !snap;
      }
      at(t.x, t.y);
      want.y += Math.sin(time * 2.2) * t.size * px * 0.07 * calm;
      want.x += Math.sin(time * 1.1) * t.size * px * 0.05 * calm;
      if (!snap) {
        fly(f, want, H * 0.35, dt, false, Math.max(t.rest, t.stand));
        f.size += (t.size * px - f.size) * damp(3.5, dt);
        f.rest += ((t.stand > 0.97 ? 1 : t.rest) - f.rest) * damp(6, dt);
      }
      inFilm.on = false;
      wear(f, dt, snap);
      renderer.shadowMap.autoUpdate = false;
      renderer.render(scene, flat);
    },

    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

