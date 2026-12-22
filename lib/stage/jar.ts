import * as THREE from "three";

/*
  The last shot: honey runs off the raised frame into a glass jar.
  The honey in the jar is rebuilt from the jar's own profile at the current
  level, so it always touches the glass.
*/

/** How far the raised frame travels, from above the hive to above the jar. */
export const SHIFT = new THREE.Vector3(-3.5, 0, 1.3);
export const JAR = { x: SHIFT.x - 0.12, z: SHIFT.z, table: 1.72, height: 0.96 };
/** Top of the closed lid: the bee ends the film here. */
export const JAR_TOP = new THREE.Vector3(JAR.x, JAR.table + JAR.height + 0.075, JAR.z);

export type Jar = {
  group: THREE.Group;
  /** flow: honey has started to fall; stop: the thread has ended; fill, lid: 0..1 */
  pose: (s: { flow: number; stop: number; fill: number; lid: number; from: number }) => void;
  update: (time: number) => void;
};

const H = JAR.height;
// height (0..1 of the jar) against outer radius: foot, body, shoulder, neck, lip
const OUTLINE: [number, number][] = [
  [0, 0.3], [0.015, 0.335], [0.05, 0.365], [0.12, 0.372], [0.5, 0.372], [0.7, 0.37], [0.77, 0.352], [0.82, 0.31], [0.845, 0.292], [0.93, 0.288], [0.945, 0.302], [0.985, 0.302], [1, 0.292],
];
const curve = new THREE.SplineCurve(OUTLINE.map(([y, r]) => new THREE.Vector2(r, y * H)));
const outline = curve.getPoints(72);
function innerRadius(y: number) {
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1], b = outline[i];
    if (y <= b.y) return a.x + ((b.x - a.x) * (y - a.y)) / Math.max(1e-5, b.y - a.y) - 0.009;
  }
  return outline[outline.length - 1].x - 0.009;
}

export function honeyMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: "#8f4603", roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05,
    emissive: "#e07a00", emissiveIntensity: 0.6, envMapIntensity: 0.9,
    transparent: true, opacity: 0.93,
  });
  // light travels through honey: bright where it is looked straight into, dark at the rim
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\nfloat thick = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);\nfloat through = 0.5 + 0.5 * dot(normal, normalize(vec3(0.75, -0.55, 0.35)));\ntotalEmissiveRadiance *= 0.1 + 0.55 * pow(thick, 3.0) + 0.75 * pow(through, 3.0);",
    );
  };
  return m;
}

export function glassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: "#f3fbf6", roughness: 0.03, transparent: true, depthWrite: false, envMapIntensity: 1.7, clearcoat: 1 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.4);
       diffuseColor.a = clamp(0.05 + rim * 0.5 + dot(totalSpecular, vec3(0.45)), 0.0, 1.0);
       #include <opaque_fragment>`,
    );
  };
  return m;
}

function label() {
  const t = new THREE.TextureLoader().load("/labels/cicek.webp");
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const h = 0.36, r = 0.377, arc = (h * 2048) / 480 / r;
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 80, 1, true, -arc / 2, arc),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }),
  );
  m.position.y = H * 0.39;
  m.renderOrder = 4;
  return m;
}

export function buildJar(wood: THREE.Material): Jar {
  const group = new THREE.Group();
  group.position.set(JAR.x, JAR.table, JAR.z);

  // a small bench to stand on
  const plank = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    group.add(b);
  };
  for (let i = 0; i < 3; i++) plank(2.1, 0.09, 0.27, 0.1, -0.047, (i - 1) * 0.285);
  for (const x of [-0.75, 0.95]) for (const z of [-0.3, 0.3]) plank(0.11, JAR.table + 0.2, 0.11, x, -JAR.table / 2 - 0.15, z);
  plank(1.7, 0.1, 0.06, 0.1, -0.2, 0.33);

  const honey = honeyMaterial();

  /* ── honey in the jar ── */
  const R = 56, SIDE = 26, TOP = 12, rows = SIDE + TOP;
  const pos = new Float32Array((R + 1) * rows * 3);
  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const idx: number[] = [];
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < R; i++) {
      const a = j * (R + 1) + i, b = a + R + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  body.setIndex(idx);
  const pool = new THREE.Mesh(body, honey);
  pool.frustumCulled = false;
  group.add(pool);

  /* ── the falling thread ── */
  const TR = 14, TY = 46;
  const tpos = new Float32Array((TR + 1) * TY * 3);
  const thread = new THREE.BufferGeometry();
  thread.setAttribute("position", new THREE.BufferAttribute(tpos, 3));
  const tidx: number[] = [];
  for (let j = 0; j < TY - 1; j++)
    for (let i = 0; i < TR; i++) {
      const a = j * (TR + 1) + i, b = a + TR + 1;
      tidx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  thread.setIndex(tidx);
  const stream = new THREE.Mesh(thread, honey);
  stream.frustumCulled = false;
  stream.castShadow = true;
  group.add(stream);

  // where it lands, honey folds into a coil before it sinks in
  const coilPath = new THREE.CatmullRomCurve3(
    Array.from({ length: 44 }, (_, i) => {
      const t = i / 43, a = t * Math.PI * 2 * 3.2, r = 0.075 * (1 - t * 0.72);
      return new THREE.Vector3(Math.cos(a) * r, 0.004 + t * 0.075, Math.sin(a) * r);
    }),
  );
  const coil = new THREE.Mesh(new THREE.TubeGeometry(coilPath, 90, 0.017, 8), honey);
  group.add(coil);

  /* ── glass, label, lid ── */
  const glassGeo = new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), ...outline], 72);
  const glass = new THREE.Mesh(glassGeo, glassMaterial());
  glass.renderOrder = 3;
  group.add(glass, label());

  const lid = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: "#d9a632", metalness: 0.85, roughness: 0.3 });
  const cap = new THREE.LatheGeometry([[0, 0.075], [0.29, 0.075], [0.315, 0.068], [0.324, 0.05], [0.324, -0.055], [0.33, -0.062], [0.326, -0.07], [0.31, -0.07]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const top = new THREE.Mesh(cap, brass);
  top.castShadow = true;
  brass.side = THREE.DoubleSide;
  lid.add(top);
  group.add(lid);

  let level = -1, flowing = 0, yTop = 0, yBot = 0, ended = 0;

  function fillTo(y: number, time: number, stir: number) {
    let o = 0;
    const put = (r: number, h: number, i: number) => {
      const a = (i / R) * Math.PI * 2;
      pos[o++] = Math.cos(a) * r; pos[o++] = h; pos[o++] = Math.sin(a) * r;
    };
    for (let j = 0; j < SIDE; j++) {
      const h = 0.022 + ((y - 0.022) * j) / (SIDE - 1);
      const r = innerRadius(h) * (j === 0 ? 0.9 : 1);
      for (let i = 0; i <= R; i++) put(r, h, i);
    }
    const edge = innerRadius(y);
    for (let j = 0; j < TOP; j++) {
      const f = 1 - j / (TOP - 1), r = edge * f;
      const swell = stir * (0.03 * Math.exp(-r * r * 90) + 0.0035 * Math.sin(r * 70 - time * 7) * Math.exp(-r * 7));
      for (let i = 0; i <= R; i++) put(r, y + swell + (f > 0.97 ? 0.004 : 0), i);
    }
    body.attributes.position.needsUpdate = true;
    body.computeVertexNormals();
  }

  function pull(time: number) {
    // honey thins as it speeds up, and sways a little at the bottom
    let o = 0;
    for (let j = 0; j < TY; j++) {
      const f = j / (TY - 1), y = yTop + (yBot - yTop) * f;
      const fall = Math.max(0, (yTop - y) / 1.1);
      const mouth = ended > 0 ? Math.min(1, f * 9) : 1;
      const tip = flowing < 1 ? Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (f - 0.86) / 0.14), 2))) * (1 + 0.9 * Math.max(0, f - 0.7)) : 1;
      const r = (0.02 + 0.052 * Math.exp(-fall * 9) + 0.0022 * Math.sin(fall * 26 - time * 9)) * mouth * tip;
      const sway = fall * fall * 0.02;
      const cx = Math.sin(time * 5.2 + f * 2) * sway, cz = Math.cos(time * 5.2 + f * 2) * sway;
      for (let i = 0; i <= TR; i++) {
        const a = (i / TR) * Math.PI * 2;
        tpos[o++] = cx + Math.cos(a) * r; tpos[o++] = y; tpos[o++] = cz + Math.sin(a) * r;
      }
    }
    thread.attributes.position.needsUpdate = true;
    thread.computeVertexNormals();
  }

  const ease = (t: number) => t * t * (3 - 2 * t);
  return {
    group,
    pose: ({ flow, stop, fill, lid: l, from }) => {
      flowing = flow;
      ended = stop;
      level = 0.03 + fill * H * 0.83;
      const start = from - JAR.table;
      yTop = start + (level - start) * stop * stop;
      yBot = start + (level - start) * flow * flow;
      stream.visible = flow > 0.01 && stop < 0.985;
      pool.visible = fill > 0.001;
      const k = ease(l);
      lid.visible = l > 0.001;
      lid.position.set((1 - k) * 0.5, H + (1 - k) * 0.75, (1 - k) * 0.12);
      lid.rotation.set((1 - k) * 0.5, k * 5, -(1 - k) * 0.7);
    },
    update: (time) => {
      const stir = flowing >= 1 ? 1 - ended : 0;
      if (pool.visible) fillTo(level, time, stir);
      if (stream.visible) pull(time);
      coil.visible = stir > 0.02 && pool.visible;
      coil.position.y = level + 0.006;
      coil.rotation.y = -time * 5.2;
      coil.scale.set(1, 0.35 + stir * 0.65, 1);
    },
  };
}
