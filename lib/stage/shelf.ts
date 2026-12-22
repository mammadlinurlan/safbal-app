import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { glassMaterial, honeyMaterial } from "./jar";

/*
  The three products as real models, for the product boxes. One hidden renderer
  draws every jar; each card copies its picture into its own canvas.
  Shapes are measured from the photographs in public/jars, labels are
  public/labels/*.webp: replace a file there and the jar changes.
*/

export type Kind = "cicek" | "dag" | "san";
export type Pose = { yaw: number; tilt: number; lift: number; scale: number };
export type Shelf = { draw: (to: HTMLCanvasElement, kind: Kind, grams: number, pose: Pose) => void };

/* [height from the foot, radius], both as a share of the jar's height */
type Shape = {
  outline: [number, number][];
  lid: number; // radius
  label: { from: number; to: number; r: number };
  flutes: [number, number][]; // bands of pressed ribs in the glass
};
const SHAPES: Record<number, Shape> = {
  300: {
    outline: [[0, 0.24], [0.01, 0.275], [0.04, 0.298], [0.09, 0.311], [0.14, 0.314], [0.19, 0.305], [0.24, 0.303], [0.63, 0.303], [0.68, 0.306], [0.72, 0.314], [0.77, 0.312], [0.81, 0.299], [0.845, 0.292], [0.9, 0.292]],
    lid: 0.326, label: { from: 0.235, to: 0.635, r: 0.3055 }, flutes: [],
  },
  470: {
    outline: [[0, 0.215], [0.01, 0.245], [0.04, 0.262], [0.08, 0.268], [0.12, 0.264], [0.17, 0.259], [0.24, 0.2565], [0.63, 0.2565], [0.7, 0.262], [0.76, 0.268], [0.8, 0.266], [0.83, 0.247], [0.85, 0.236], [0.9, 0.236]],
    lid: 0.259, label: { from: 0.25, to: 0.62, r: 0.259 }, flutes: [[0.05, 0.22], [0.66, 0.8]],
  },
  900: {
    outline: [[0, 0.24], [0.01, 0.27], [0.04, 0.296], [0.09, 0.314], [0.15, 0.322], [0.2, 0.322], [0.24, 0.317], [0.64, 0.317], [0.68, 0.321], [0.73, 0.32], [0.77, 0.312], [0.81, 0.284], [0.84, 0.266], [0.9, 0.266]],
    lid: 0.29, label: { from: 0.255, to: 0.625, r: 0.3195 }, flutes: [[0.07, 0.21], [0.67, 0.79]],
  },
};
const LABEL_RATIO = 2048 / 480;

function turned(shape: Shape, inset: number, top: number, rows = 90, sides = 144) {
  const pts = new THREE.SplineCurve(shape.outline.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(rows * 2);
  const radius = (y: number) => {
    let i = 1;
    while (i < pts.length - 1 && pts[i].y < y) i++;
    const a = pts[i - 1], b = pts[i];
    return a.x + (b.x - a.x) * Math.min(1, Math.max(0, (y - a.y) / Math.max(1e-5, b.y - a.y)));
  };
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const y = inset + (top - inset) * Math.pow(j / rows, 0.85);
    let band = 0;
    for (const [a, b] of shape.flutes) if (y > a && y < b) band = Math.pow(Math.sin(((y - a) / (b - a)) * Math.PI), 0.6);
    const r = radius(y) - inset;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const k = r - band * 0.0085 * (1 - Math.abs(Math.cos(a * 14)));
      pos.push(Math.sin(a) * k, y, Math.cos(a) * k);
    }
    if (j < rows) for (let i = 0; i < sides; i++) {
      const a = j * (sides + 1) + i, b = a + sides + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  // foot and surface
  for (const j of [0, rows]) {
    const c = pos.length / 3;
    pos.push(0, pos[j * (sides + 1) * 3 + 1], 0);
    for (let i = 0; i < sides; i++) {
      const a = j * (sides + 1) + i;
      if (j) idx.push(a, a + 1, c);
      else idx.push(a + 1, a, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the seam: the first and last column are the same line
  const n = g.attributes.normal;
  for (let j = 0; j <= rows; j++) {
    const a = j * (sides + 1), b = a + sides;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

function lid(r: number) {
  const g = new THREE.Group();
  const tin = new THREE.MeshStandardMaterial({ color: "#d3c493", metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide });
  const y = 0.9;
  const profile = [[0, 0.094], [r * 0.8, 0.094], [r * 0.83, 0.099], [r * 0.94, 0.099], [r * 0.985, 0.092], [r, 0.08], [r, 0.022], [r * 1.018, 0.016], [r * 1.018, 0.002], [r * 0.98, -0.002]];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, h]) => new THREE.Vector2(x, y + h)), 96), tin));
  return g;
}

function buildGlassJar(shape: Shape, label: THREE.Texture, dark: boolean) {
  const g = new THREE.Group();
  const honey = honeyMaterial();
  honey.transparent = false;
  honey.opacity = 1;
  honey.color.set(dark ? "#5a1f02" : "#6b3203");
  honey.emissive.set(dark ? "#a83c00" : "#b85a02");
  g.add(new THREE.Mesh(turned(shape, 0.007, 0.868), honey));

  const { from, to, r } = shape.label;
  const h = to - from;
  const arc = Math.min(Math.PI * 2, (h * LABEL_RATIO) / r);
  const paper = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 128, 1, true, -arc / 2, arc),
    new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
  );
  paper.position.y = from + h / 2;
  g.add(paper);

  const glass = new THREE.Mesh(turned(shape, 0, 0.93), glassMaterial());
  // the label is stuck on the outside: leave the glass a hair behind it
  glass.scale.set(0.997, 1, 0.997);
  glass.renderOrder = 3;
  g.add(glass, lid(shape.lid));
  g.position.y = -0.5;
  const out = new THREE.Group();
  out.add(g);
  return out;
}

/* Comb honey: a clear tray with a cut piece of capped comb, lid towards the visitor. */
function buildCombBox(label: THREE.Texture) {
  const g = new THREE.Group();
  const W = 1.02, H = 0.86, D = 0.3;
  const honey = honeyMaterial();
  honey.transparent = false;
  honey.opacity = 1;
  honey.color.set("#8a4606");
  honey.emissive.set("#c8700e");
  const slab = new THREE.Mesh(new RoundedBoxGeometry(W - 0.14, H - 0.14, D - 0.09, 5, 0.05), honey);
  slab.position.z = -0.02;
  g.add(slab);

  const R = 0.034, dx = R * Math.sqrt(3), dy = R * 1.5;
  const spots: [number, number, number][] = [];
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const w2 = (W - 0.18) / 2, h2 = (H - 0.18) / 2;
  for (let r = 0; r * dy < h2 * 2; r++)
    for (let c = 0; c * dx < w2 * 2; c++) {
      const x = -w2 + c * dx + (r % 2 ? dx / 2 : 0), y = -h2 + r * dy;
      if (x < w2 && Math.hypot(Math.max(0, Math.abs(x) - w2 + 0.05), Math.max(0, Math.abs(y) - h2 + 0.05)) < 0.05) spots.push([x, y, rand()]);
    }
  const front = (D - 0.09) / 2 - 0.02;
  const ring = new THREE.Shape(), hole = new THREE.Path();
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    ring[i ? "lineTo" : "moveTo"](Math.cos(a) * R, Math.sin(a) * R);
    hole[i ? "lineTo" : "moveTo"](Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8);
  }
  ring.holes.push(hole);
  const wax = new THREE.MeshPhysicalMaterial({ color: "#f0cf92", roughness: 0.5, emissive: "#a8641c", emissiveIntensity: 0.25, clearcoat: 0.3 });
  const walls = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(ring, { depth: 0.03, bevelEnabled: false }), wax, spots.length);
  const dome = new THREE.SphereGeometry(R * 0.97, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.42);
  const caps = new THREE.InstancedMesh(dome, new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: "#a35a10", emissiveIntensity: 0.22 }), spots.length);
  const o = new THREE.Object3D(), c = new THREE.Color(), pale = new THREE.Color("#f7e3bb"), gold = new THREE.Color("#d98f2b");
  spots.forEach(([x, y, q], i) => {
    o.position.set(x, y, front - 0.004);
    o.rotation.set((q - 0.5) * 0.12, (rand() - 0.5) * 0.12, 0);
    o.updateMatrix();
    walls.setMatrixAt(i, o.matrix);
    o.position.z += 0.014 + rand() * 0.016;
    o.updateMatrix();
    caps.setMatrixAt(i, o.matrix);
    caps.setColorAt(i, c.copy(gold).lerp(pale, Math.pow(rand(), 0.8)));
  });
  g.add(walls, caps);

  const clear = glassMaterial();
  clear.roughness = 0.12;
  const tray = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.1), clear);
  tray.renderOrder = 3;
  // the snapped-on lid: a wider rim and a raised panel
  const rimShape = new THREE.Shape(), rr = 0.15, X = W / 2 + 0.045, Y = H / 2 + 0.045;
  const round = (s: THREE.Shape | THREE.Path, x: number, y: number, r: number) => {
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  };
  round(rimShape, X, Y, rr);
  const inner = new THREE.Path();
  round(inner, X - 0.075, Y - 0.075, rr - 0.05);
  rimShape.holes.push(inner);
  const plastic = new THREE.MeshPhysicalMaterial({ color: "#f4fafc", roughness: 0.18, transparent: true, opacity: 0.62, clearcoat: 1, depthWrite: false });
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(rimShape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 16 }), plastic);
  rim.position.z = D / 2 - 0.03;
  rim.renderOrder = 4;
  g.add(tray, rim);

  const lw = 0.9, lh = (lw * 480) / 1100;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.4, clearcoat: 0.4, transparent: true }));
  paper.position.z = D / 2 + 0.024;
  paper.renderOrder = 5;
  g.add(paper);
  g.position.y = 0;
  const out = new THREE.Group();
  out.add(g);
  return out;
}

let shelf: Promise<Shelf> | null = null;

/** Built once, on the first card that comes near the screen. */
export function getShelf(): Promise<Shelf> {
  return (shelf ??= build());
}

async function build(): Promise<Shelf> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.98;
  const loader = new THREE.TextureLoader();
  const [cicek, dag, san] = await Promise.all(
    ["cicek", "dag", "san"].map(async (n) => {
      const t = await loader.loadAsync(`/labels/${n}.webp`);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    }),
  );

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.7;
  pm.dispose();
  const key = new THREE.DirectionalLight("#fff1d8", 2.2);
  key.position.set(-2.5, 3, 4);
  const rim = new THREE.DirectionalLight("#ffd9a0", 1.6);
  rim.position.set(3.5, 1.5, -2);
  scene.add(key, rim);

  const cam = new THREE.PerspectiveCamera(18.6, 1, 0.1, 20);
  cam.position.set(0, 0.28, 3.55);
  cam.lookAt(0, -0.025, 0);

  const models = new Map<string, THREE.Group>();
  const model = (kind: Kind, grams: number) => {
    const id = kind === "san" ? "san" : `${kind}-${grams}`;
    let m = models.get(id);
    if (!m) {
      m = kind === "san" ? buildCombBox(san) : buildGlassJar(SHAPES[grams] ?? SHAPES[470], kind === "dag" ? dag : cicek, kind === "cicek");
      m.visible = false;
      models.set(id, m);
      scene.add(m);
    }
    return m;
  };

  let rw = 0, rh = 0;
  return {
    draw(to, kind, grams, pose) {
      const w = to.width, h = to.height;
      const ctx = to.getContext("2d");
      if (!ctx || !w || !h) return;
      if (rw !== w || rh !== h) {
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        rw = w; rh = h;
      }
      const m = model(kind, grams);
      m.visible = true;
      m.rotation.set(pose.tilt, pose.yaw, 0);
      m.scale.setScalar(pose.scale);
      // stand on the same floor whatever the size
      m.position.y = (kind === "san" ? -0.05 : -0.5 + pose.scale / 2) + pose.lift;
      renderer.render(scene, cam);
      m.visible = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(renderer.domElement, 0, 0);
    },
  };
}
