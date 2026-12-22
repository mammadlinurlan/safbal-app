import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { buildJar, SHIFT } from "./jar";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* The apiary: Talış ridges, a meadow, and one painted hive that opens. */

export const PAINT = {
  tar: "#221b16", mavi: "#9dbfd6", nane: "#a9d3bf", ag: "#eef1ee",
  cehrayi: "#e2a194", sari: "#e7b548", yasil: "#2d4a3e", kehreba: "#c46a12",
};
const MIST = "#efd9b0";
export const SUN = new THREE.Vector3(-7, 5.0, 4.2);
/** Centre of the raised comb: the film ends here. */
export const COMB = new THREE.Vector3(0, 4.12, 0.09);

export type World = {
  group: THREE.Group;
  /** All 0..1. shift carries the raised frame from above the hive to above the jar. */
  pose: (s: { lid: number; frame: number; drip: number; swarm: number; shift: number; flow: number; stop: number; fill: number; cap: number }) => void;
  update: (time: number, eye: THREE.Vector3) => void;
};

/* ── small deterministic noise, so every visitor gets the same meadow ── */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const lattice = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = lattice(xi, yi), b = lattice(xi + 1, yi), c = lattice(xi, yi + 1), d = lattice(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.12 + noise(x * 9, y * 9) * 0.06;

const groundY = (x: number, z: number) => {
  const flat = Math.min(1, Math.max(0, (Math.hypot(x, z) - 2.2) / 7));
  const far = Math.max(0, -z - 6) * 0.075;
  return ((fbm(x * 0.13 + 4, z * 0.13) - 0.46) * 2.6 + far) * flat;
};

function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: SUN.clone().setZ(-9).normalize() } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vD; uniform vec3 sun;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vD);
        float y = max(d.y, 0.0);
        vec3 top = vec3(0.12, 0.31, 0.50), mid = vec3(0.36, 0.57, 0.70), low = vec3(1.0, 0.76, 0.46);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.24, y));
        c = mix(c, top, smoothstep(0.2, 0.8, y));
        float s = max(dot(d, sun), 0.0);
        c += vec3(1.0, 0.72, 0.36) * (pow(s, 5.0) * 0.34 + pow(s, 50.0) * 0.6);
        vec2 q = d.xz / (d.y + 0.16) * vec2(1.1, 2.1);
        float cl = n(q) * 0.5 + n(q * 2.1) * 0.27 + n(q * 4.4) * 0.15 + n(q * 9.0) * 0.08;
        cl = smoothstep(0.52, 0.78, cl) * smoothstep(0.03, 0.18, d.y);
        c = mix(c, vec3(1.0, 0.88, 0.72), cl * 0.7);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), mat);
  m.renderOrder = -10;
  return m;
}

function ridges() {
  const g = new THREE.Group();
  const near = new THREE.Color("#3a6048"), far = new THREE.Color("#8fb0c4"), mist = new THREE.Color(MIST);
  const N = 5;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const seg = 420, radius = 34 + i * 15;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const top = near.clone().lerp(far, Math.pow(t, 0.7));
    for (let s = 0; s <= seg; s++) {
      const an = (s / seg - 0.5) * 4.6;
      const px = Math.sin(an) * radius, pz = 8 - Math.cos(an) * radius;
      const u = an * radius * (0.045 - t * 0.012) + i * 13.7 + 20;
      const h = 2 + i * 3.1 + fbm(u, i * 3.3) * (7 + i * 7.5) + (i < 2 ? fbm(u * 9, 2) * 1.3 : fbm(u * 6, 5) * 0.7);
      for (let r = 0; r < 4; r++) {
        const f = [1, 0.72, 0.35, 0][r];
        pos.push(px, -4 + (h + 1) * f, pz);
        const shade = 0.93 + fbm(u * 1.6, r * 2.3) * 0.14;
        const c = top.clone().multiplyScalar(shade).lerp(mist, [0, 0.16, 0.5, 0.8][r]);
        col.push(c.r, c.g, c.b);
      }
      if (s < seg)
        for (let r = 0; r < 3; r++) {
          const a = s * 4 + r, b = a + 4;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));
  }
  return g;
}

function ground() {
  const geo = new THREE.PlaneGeometry(90, 60, 150, 110).rotateX(-Math.PI / 2).translate(0, 0, -10);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const a = new THREE.Color("#4f7a3c"), b = new THREE.Color("#93a54d"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundY(x, z));
    c.copy(a).lerp(b, Math.min(1, Math.max(0, fbm(x * 0.35, z * 0.35) * 1.7 - 0.3)));
    c.toArray(col, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}

const windUniform = { value: 0 };
function sway(mat: THREE.Material, amount: number) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = windUniform;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWind;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec2 wp = instanceMatrix[3].xz;
        float gust = sin(uWind * 1.5 + wp.x * 0.7 + wp.y * 0.4) + 0.5 * sin(uWind * 3.3 + wp.x * 2.1);
        transformed.x += gust * ${amount.toFixed(3)} * position.y * position.y;`,
      );
  };
  mat.customProgramCacheKey = () => `sway${amount}`;
}

const scatter = (rand: () => number, spread: number): [number, number] => {
  for (;;) {
    const x = (rand() - 0.5) * spread * 1.7;
    const z = 7.5 - Math.pow(rand(), 0.8) * spread;
    if (Math.abs(x) < 1.35 && Math.abs(z) < 1.2) continue;
    return [x, z];
  }
};

function meadow(blades: number) {
  const g = new THREE.Group();
  const rand = rng(77);
  // a blade: three tapering steps, bent forward
  const blade = new THREE.BufferGeometry();
  const rows = [[0, 0.5, 0], [0.4, 0.42, 0.05], [0.75, 0.26, 0.17], [1, 0, 0.34]];
  const bp: number[] = [], bn: number[] = [], bi: number[] = [];
  rows.forEach(([y, w, z]) => { bp.push(-w, y, z, w, y, z); bn.push(0, 1, 0.25, 0, 1, 0.25); });
  for (let r = 0; r < 3; r++) bi.push(r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 2, r * 2 + 1, r * 2 + 3);
  blade.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  blade.setAttribute("normal", new THREE.Float32BufferAttribute(bn, 3));
  blade.setIndex(bi);

  const gm = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  sway(gm, 0.16);
  const grass = new THREE.InstancedMesh(blade, gm, blades);
  const o = new THREE.Object3D(), c = new THREE.Color();
  const g1 = new THREE.Color("#2f5a2a"), g2 = new THREE.Color("#a3ab45");
  for (let i = 0; i < blades; i++) {
    const [x, z] = scatter(rand, 19);
    o.position.set(x, groundY(x, z) - 0.02, z);
    const close = z > 3 ? 1.15 : 1;
    o.scale.set(0.018 + rand() * 0.016, (0.16 + rand() * 0.3) * close, 0.3);
    o.rotation.set((rand() - 0.5) * 0.4, rand() * 6.28, (rand() - 0.5) * 0.4);
    o.updateMatrix();
    grass.setMatrixAt(i, o.matrix);
    grass.setColorAt(i, c.copy(g1).lerp(g2, fbm(x * 0.5, z * 0.5) * 0.9 + rand() * 0.35 - 0.12));
  }
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  g.add(grass);

  // wild flowers: five cupped petals, a yellow heart, a stem
  const petals: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const pt = new THREE.CircleGeometry(0.42, 7).scale(0.62, 1, 1).translate(0, 0.44, 0).rotateX(-1.2).rotateY((i / 6) * Math.PI * 2);
    petals.push(pt);
  }
  const head = mergeGeometries(petals)!.scale(0.085, 0.085, 0.085).translate(0, 1, 0);
  const heart = new THREE.SphereGeometry(0.016, 8, 6).scale(1, 0.7, 1).translate(0, 1.008, 0);
  const stem = new THREE.CylinderGeometry(0.006, 0.008, 1, 4).translate(0, 0.5, 0);
  const count = Math.round(blades / 17);
  const mk = (geo: THREE.BufferGeometry, color?: string) => {
    const mat = new THREE.MeshStandardMaterial({ color: color ?? "#ffffff", roughness: 0.7, side: THREE.DoubleSide });
    sway(mat, 0.05);
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.frustumCulled = false;
    g.add(im);
    return im;
  };
  const H = mk(head), Y = mk(heart, "#e3a21f"), S = mk(stem, "#567a3a");
  const tints = ["#f6f1ea", "#f3d8e0", "#c98fc0", "#f0c64c", "#f6f1ea"].map((t) => new THREE.Color(t));
  // patches near the lens and down the slope
  const patches = [[-3.6, 5.4, 1.1], [-1.4, 3.2, 1], [1.9, 3.4, 1.1], [3.8, 1.2, 1.4], [-4.6, 1.2, 1.6], [-3, -2, 1.8], [-7, -1.5, 2], [2.6, 5.6, 0.9], [6, -2.5, 2], [-5.8, 3.6, 1.2], [1.2, -3.6, 1.8], [-1.8, 5.9, 0.7]];
  for (let i = 0; i < count; i++) {
    const cx = i % patches.length;
    const [x0, z0, pr] = patches[cx];
    const an = rand() * 6.28, far = Math.pow(rand(), 0.7) * pr;
    const x = x0 + Math.cos(an) * far * 1.5, z = z0 + Math.sin(an) * far;
    const inHive = Math.abs(x) < 1.35 && Math.abs(z) < 1.2;
    o.position.set(x, groundY(x, z), inHive ? -30 : z);
    const h = 0.4 + rand() * 0.34;
    o.scale.set(1, h, 1);
    o.rotation.set((rand() - 0.5) * 0.3, rand() * 6.28, (rand() - 0.5) * 0.3);
    o.updateMatrix();
    S.setMatrixAt(i, o.matrix);
    const s = 0.85 + rand() * 0.75;
    o.scale.setScalar(s);
    o.position.y += h - s;
    o.updateMatrix();
    H.setMatrixAt(i, o.matrix);
    Y.setMatrixAt(i, o.matrix);
    H.setColorAt(i, tints[(cx + (rand() > 0.8 ? 1 : 0)) % tints.length]);
  }
  return g;
}

/* Painted wood: grain, plank edges and the finger joints of a real super. */
function woodTexture(paint: string, joints: boolean, seed: number) {
  const W = 512, H = 256;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  const rand = rng(seed);
  x.fillStyle = paint;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 170; i++) {
    const y = rand() * H, a = 0.03 + rand() * 0.08;
    x.strokeStyle = rand() > 0.45 ? `rgba(34,27,22,${a})` : `rgba(255,255,255,${a * 1.3})`;
    x.lineWidth = 0.6 + rand() * 1.8;
    x.beginPath();
    x.moveTo(-10, y);
    x.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 12, W * 0.6, y + (rand() - 0.5) * 12, W + 10, y + (rand() - 0.5) * 8);
    x.stroke();
  }
  // worn paint along the edges
  for (let i = 0; i < 90; i++) {
    const e = rand() > 0.5;
    x.fillStyle = `rgba(122,88,58,${0.15 + rand() * 0.35})`;
    x.fillRect(rand() * W, e ? H - 1 - rand() * 5 : rand() * 4, 3 + rand() * 22, 1 + rand() * 2.5);
  }
  if (joints) {
    const n = 8, h = H / n;
    for (const side of [0, W - 26])
      for (let i = 0; i < n; i++) {
        if (i % 2) { x.fillStyle = "rgba(34,27,22,0.12)"; x.fillRect(side, i * h, 26, h); }
        x.strokeStyle = "rgba(34,27,22,0.5)"; x.lineWidth = 1.6;
        x.strokeRect(side, i * h, 26, h);
      }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const wood = (paint: string, joints = true, seed = 5) => {
  const map = woodTexture(paint, joints, seed);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.72 });
};

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

const W = 2.3, D = 1.9, HB = 0.94, T = 0.09, BASE = 0.72;

function handhold(z: number, y: number) {
  const g = new THREE.Group();
  const cut = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.46, 6, 16).rotateZ(Math.PI / 2).scale(1, 1, 0.12), new THREE.MeshStandardMaterial({ color: "#3b2c22", roughness: 1 }));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 24, Math.PI).scale(4, 1, 1), new THREE.MeshStandardMaterial({ color: "#1d1510", roughness: 1 }));
  lip.position.z = 0.004;
  g.add(cut, lip);
  g.position.set(0, y, z);
  return g;
}

function superBox(paint: string, y: number, seed: number) {
  const g = new THREE.Group();
  const m = wood(paint, true, seed);
  g.add(box(W, HB, T, m, 0, 0, D / 2 - T / 2), box(W, HB, T, m, 0, 0, -D / 2 + T / 2));
  g.add(box(T, HB, D - T * 2, m, W / 2 - T / 2, 0, 0), box(T, HB, D - T * 2, m, -W / 2 + T / 2, 0, 0));
  g.add(handhold(D / 2 + 0.002, 0.18));
  g.position.y = y + HB / 2;
  return g;
}

/* ── the raised frame, built cell by cell ── */
function comb(cellR: number) {
  const g = new THREE.Group();
  const w = 1.86, h = 0.86;
  const oak = wood("#c99a5b", false, 9);
  g.add(box(2.16, 0.07, 0.15, oak, 0, h / 2 + 0.035, 0), box(1.98, 0.05, 0.13, oak, 0, -h / 2 - 0.02, 0));
  g.add(box(0.06, h, 0.13, oak, -w / 2 - 0.03, 0, 0), box(0.06, h, 0.13, oak, w / 2 + 0.03, 0, 0));
  const midrib = new THREE.MeshStandardMaterial({ color: "#a65a12", roughness: 0.6, emissive: "#7a3300", emissiveIntensity: 0.4 });
  g.add(box(w, h, 0.03, midrib));

  const hex = (r: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    return s;
  };
  const wall = hex(cellR);
  wall.holes.push(hex(cellR * 0.84));
  const cellGeo = new THREE.ExtrudeGeometry(wall, { depth: 0.055, bevelEnabled: true, bevelSize: cellR * 0.05, bevelThickness: cellR * 0.1, bevelSegments: 2 });
  const honeyGeo = new THREE.SphereGeometry(cellR * 0.92, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.24);
  const capGeo = new THREE.SphereGeometry(cellR * 0.99, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.3);

  const dx = cellR * Math.sqrt(3), dy = cellR * 1.5;
  const spots: [number, number][] = [];
  for (let r = 0; r * dy < h - cellR; r++)
    for (let c = 0; c * dx < w - dx * 0.9; c++) {
      const x = -w / 2 + dx * 0.55 + c * dx + (r % 2 ? dx / 2 : 0);
      if (x < w / 2 - dx * 0.4) spots.push([x, h / 2 - cellR * 0.95 - r * dy]);
    }
  const rand = rng(31);
  const wax = new THREE.MeshPhysicalMaterial({ color: "#e0a23c", roughness: 0.38, emissive: "#8f5208", emissiveIntensity: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const honey = new THREE.MeshPhysicalMaterial({ color: "#b96a08", roughness: 0.06, emissive: "#a85a00", emissiveIntensity: 0.34, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.6 });
  const capM = new THREE.MeshStandardMaterial({ color: "#e2ad58", roughness: 0.6, emissive: "#8a4a10", emissiveIntensity: 0.16 });
  const cells = new THREE.InstancedMesh(cellGeo, wax, spots.length);
  const capped = spots.map(([x, y]) => y > 0.2 + fbm(x * 2 + 9, 3) * 0.4 - 0.18);
  const caps = new THREE.InstancedMesh(capGeo, capM, capped.filter(Boolean).length);
  const drops = new THREE.InstancedMesh(honeyGeo, honey, spots.length - caps.count);
  const o = new THREE.Object3D(), col = new THREE.Color();
  let ci = 0, di = 0;
  spots.forEach(([x, y], i) => {
    o.position.set(x, y, 0.014);
    o.rotation.set((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.06);
    o.scale.setScalar(1);
    o.updateMatrix();
    cells.setMatrixAt(i, o.matrix);
    cells.setColorAt(i, col.setScalar(0.86 + rand() * 0.24));
    o.rotation.set(0, 0, rand() * 6);
    if (capped[i]) {
      o.position.z = 0.062;
      o.updateMatrix();
      caps.setMatrixAt(ci, o.matrix);
      caps.setColorAt(ci++, col.setScalar(0.86 + rand() * 0.2));
    } else {
      o.position.z = 0.03 + rand() * 0.018;
      o.updateMatrix();
      drops.setMatrixAt(di, o.matrix);
      drops.setColorAt(di++, col.setScalar(0.75 + rand() * 0.4));
    }
  });
  cells.receiveShadow = caps.receiveShadow = true;
  g.add(cells, caps, drops);

  // honey running off the bottom bar
  const strands: THREE.Mesh[] = [];
  const profile = [[0, 0], [0.034, 0.02], [0.045, 0.055], [0.036, 0.1], [0.016, 0.17], [0.0085, 0.3], [0.008, 0.7], [0.016, 0.92], [0.045, 1]].map(([r, y]) => new THREE.Vector2(r, y - 1));
  const strandGeo = new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(40), 18);
  for (const [x, l] of [[-0.56, 0.42], [-0.12, 0.72], [0.37, 0.52], [0.66, 0.28]]) {
    const s = new THREE.Mesh(strandGeo, honey);
    s.position.set(x, -h / 2 - 0.04, 0.05);
    s.userData.len = l;
    strands.push(s);
    g.add(s);
  }
  return { group: g, strands };
}

/* Real tree models, placed as instances along the edge of the meadow. */
async function trees(hi: boolean) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const kinds = await Promise.all(["/models/tree-a.glb", "/models/tree-b.glb"].map((u) => loader.loadAsync(u)));
  // x, z, height, kind
  const spots: [number, number, number, number][] = [
    [-9.6, -12.5, 6.4, 0], [-6.4, -15.5, 5, 1], [7.6, -11.5, 6.8, 0], [10.8, -14.5, 5.6, 1], [14, -12, 6.6, 0], [-14.5, -14, 6.8, 0],
    [3.6, -18, 5, 1], [-19, -12, 7, 0], [19, -14, 7, 1], [-2.6, -21, 5.4, 0], [-11.5, -20, 6.2, 1], [12.5, -21, 6.4, 0], [24, -10, 7, 0], [-25, -16, 7.4, 0], [16.5, -5, 6, 1], [-17, -4, 6.4, 1],
  ].slice(0, hi ? 16 : 9) as [number, number, number, number][];
  const g = new THREE.Group();
  const rand = rng(12), o = new THREE.Object3D(), c = new THREE.Color(), m = new THREE.Matrix4();
  kinds.forEach((gltf, k) => {
    const mine = spots.filter((s) => s[3] === k);
    gltf.scene.updateMatrixWorld(true);
    const box3 = new THREE.Box3().setFromObject(gltf.scene);
    const unit = 1 / (box3.max.y - box3.min.y);
    gltf.scene.traverse((n) => {
      const mesh = n as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const im = new THREE.InstancedMesh(mesh.geometry, mat, mine.length);
      im.frustumCulled = false;
      mine.forEach(([x, z, h], i) => {
        o.position.set(x, groundY(x, z) - 0.1, z);
        o.rotation.y = i * 2.4 + k;
        o.scale.setScalar(h * unit);
        o.updateMatrix();
        im.setMatrixAt(i, m.multiplyMatrices(o.matrix, mesh.matrixWorld));
        if (mat.name === "Leaves") im.setColorAt(i, c.setRGB(0.62 + rand() * 0.22, 0.68 + rand() * 0.12, 0.3));
      });
      g.add(im);
    });
  });
  return g;
}

/* The other colonies, further down the slope. */
function colonies() {
  const g = new THREE.Group();
  const legs = new THREE.MeshStandardMaterial({ color: PAINT.tar, roughness: 0.9 });
  const row: [string, number, number][] = [[PAINT.sari, -6.6, -6.4], [PAINT.ag, -4.7, -7.2], [PAINT.cehrayi, -2.7, -7.8], [PAINT.mavi, 3.4, -7.4], [PAINT.nane, 5.4, -6.7]];
  row.forEach(([c, x, z], i) => {
    const h = new THREE.Group();
    const m = wood(c, true, 40 + i);
    h.add(box(1.25, 0.6, 1, m, 0, 0.72, 0), box(1.25, 0.6, 1, i % 2 ? m : wood(row[(i + 2) % 5][0], true, 60 + i), 0, 1.33, 0));
    h.add(box(1.4, 0.1, 1.15, legs, 0, 1.68, 0), box(1.35, 0.08, 1.1, legs, 0, 0.38, 0));
    for (const lx of [-0.55, 0.55]) for (const lz of [-0.42, 0.42]) h.add(box(0.08, 0.7, 0.08, legs, lx, 0.05, lz));
    h.position.set(x, groundY(x, z), z);
    h.rotation.y = (0.5 - i * 0.22) * 0.5;
    g.add(h);
  });
  return g;
}

function swarmMesh(n: number) {
  const paintV = (geo: THREE.BufferGeometry, f: (z: number) => string) => {
    const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) k.set(f(p.getZ(i))).toArray(c, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return geo;
  };
  const body = paintV(new THREE.SphereGeometry(0.5, 10, 14).rotateX(Math.PI / 2).scale(0.36, 0.36, 0.95), (z) => (z > 0.3 ? "#3a2a1c" : z > 0.02 ? "#d99a36" : Math.sin(z * 34) > 0 ? "#2a1b12" : "#dc9a34"));
  const wing = (s: number) => paintV(new THREE.CircleGeometry(0.4, 8).scale(1, 0.36, 1).rotateX(-1.2).translate(s * 0.42, 0.2, 0.02), () => "#efe9dc");
  const geo = mergeGeometries([body, wing(1), wing(-1)])!;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), n);
  im.frustumCulled = false;
  return im;
}

function pollen(n: number) {
  const rand = rng(8);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(rand() - 0.5) * 13, rand() * 5.5, -4 + rand() * 11], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: windUniform },
    vertexShader: `uniform float t; varying float a; void main(){ vec3 p = position;
      p += vec3(sin(t*.21+p.z*2.), sin(t*.17+p.x*3.)*.6, cos(t*.19+p.y*2.)) * .5;
      vec4 m = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix*m;
      gl_PointSize = clamp(34. / -m.z, 1.5, 16.); a = .5 + .5*sin(t*.9+position.x*9.); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,.86,.55, smoothstep(.5,.0,d)*a*.5); }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

export async function buildWorld(hi: boolean): Promise<World> {
  const group = new THREE.Group();
  group.add(sky(), ridges(), ground(), meadow(hi ? 26000 : 9000), await trees(hi), colonies(), pollen(hi ? 220 : 90));

  // stand and floor
  const hive = new THREE.Group();
  const tarWood = wood("#4a3628", false, 3);
  hive.add(box(W + 0.3, 0.12, D + 0.35, tarWood, 0, BASE - 0.06, 0.05));
  hive.add(box(1.5, 0.045, 0.42, wood(PAINT.mavi, false, 21), 0, BASE + 0.02, D / 2 + 0.2));
  for (const x of [-1, 1]) for (const z of [-0.8, 0.85]) {
    const l = box(0.14, BASE + 0.25, 0.14, tarWood, x, BASE / 2 - 0.12, z);
    l.rotation.z = -x * 0.07;
    hive.add(l);
  }
  [PAINT.mavi, PAINT.nane, PAINT.cehrayi].forEach((p, i) => hive.add(superBox(p, BASE + i * (HB + 0.012), 11 + i * 7)));
  // entrance
  hive.add(box(0.9, 0.07, 0.02, new THREE.MeshBasicMaterial({ color: "#140d08" }), 0, BASE + 0.06, D / 2 + 0.002));

  const topY = BASE + 3 * (HB + 0.012);
  // the frames still hanging in the top super
  const bar = wood("#c99a5b", false, 9);
  const slab = new THREE.MeshStandardMaterial({ color: "#b8701c", roughness: 0.5, emissive: "#7a3a04", emissiveIntensity: 0.3 });
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    hive.add(box(W - T * 2, 0.06, 0.1, bar, 0, topY - 0.05, i * 0.185), box(W - T * 2 - 0.12, HB - 0.2, 0.05, slab, 0, topY - 0.08 - HB / 2, i * 0.185));
  }

  const hero = comb(hi ? 0.046 : 0.054);
  hive.add(hero.group);

  const jar = buildJar(wood("#a9793f", false, 27));
  group.add(jar.group);

  // telescoping lid, hinged at the back
  const lid = new THREE.Group();
  const lidWood = wood("#4a3628", false, 17);
  lid.add(box(W + 0.26, 0.09, D + 0.26, lidWood, 0, 0.16, D / 2 + 0.03));
  for (const s of [-1, 1]) lid.add(box(0.05, 0.2, D + 0.24, lidWood, s * (W / 2 + 0.1), 0.07, D / 2 + 0.03));
  for (const z of [D + 0.13, -0.07]) lid.add(box(W + 0.24, 0.2, 0.05, lidWood, 0, 0.07, z));
  lid.position.set(0, topY, -D / 2 - 0.02);
  hive.add(lid);

  const glow = new THREE.PointLight("#ffb35c", 0, 4, 1.6);
  glow.layers.enable(1); // same lights in both passes, so no shader is rebuilt
  glow.position.set(0, topY + 0.15, 0.45);
  hive.add(glow);
  group.add(hive);

  const n = hi ? 34 : 18;
  const swarm = swarmMesh(n);
  group.add(swarm);
  const rand = rng(5);
  const orbits = Array.from({ length: n }, () => ({ r: 0.9 + rand() * 2.6, y: 1.4 + rand() * 3.6, a: rand() * 6.28, v: (0.25 + rand() * 0.5) * (rand() > 0.5 ? 1 : -1), w: 0.6 + rand() * 1.6, s: 0.07 + rand() * 0.04 }));
  const o = new THREE.Object3D();
  let amount = 0;

  const ease = (t: number) => t * t * (3 - 2 * t);
  return {
    group,
    pose: ({ lid: l, frame, drip, swarm: s, shift, flow, stop, fill, cap }) => {
      lid.rotation.x = -ease(l) * 1.72;
      hero.group.position.set(shift * SHIFT.x, THREE.MathUtils.lerp(topY - 0.5, COMB.y, ease(frame)), shift * SHIFT.z);
      jar.group.visible = shift > 0.4; // set down while the comb fills the picture
      jar.pose({ flow, stop, fill, lid: cap, from: COMB.y - 0.47 });
      glow.intensity = ease(l) * (3 - 2.7 * ease(frame));
      hero.strands.forEach((m, i) => {
        const g = ease(Math.min(1, Math.max(0, drip * 1.5 - i * 0.13)));
        // the second one becomes the thread that fills the jar
        const len = m.userData.len * g * (1 - 0.45 * shift);
        m.visible = g > 0.01 && !(i === 1 && flow > 0 && stop < 1);
        m.scale.set(0.5 + g * 0.5, Math.max(0.01, i === 1 ? len * (1 - 0.7 * shift) : len), 0.5 + g * 0.5);
      });
      amount = s;
    },
    update: (time, eye) => {
      windUniform.value = time;
      if (jar.group.visible) jar.update(time);
      swarm.visible = amount > 0.01;
      if (!swarm.visible) return;
      orbits.forEach((b, i) => {
        const a = b.a + time * b.v;
        const r = b.r + Math.sin(time * b.w + i) * 0.35;
        o.position.set(Math.cos(a) * r, b.y + Math.sin(time * b.w * 1.3 + i * 2) * 0.3, Math.sin(a) * r * 0.8 - 0.4);
        o.rotation.set(Math.sin(time * 2 + i) * 0.2, -a + (b.v > 0 ? 0 : Math.PI), Math.sin(time * 1.7 + i) * 0.3);
        // simple shapes: only ever seen from a distance
        o.scale.setScalar(b.s * amount * THREE.MathUtils.smoothstep(o.position.distanceTo(eye), 2.6, 4));
        o.updateMatrix();
        swarm.setMatrixAt(i, o.matrix);
      });
      swarm.instanceMatrix.needsUpdate = true;
    },
  };
}

