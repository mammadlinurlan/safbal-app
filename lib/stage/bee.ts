import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/*
  The honeybee. Model: "Demon Bee Full Texture" by endlessvoidmc, CC BY 4.0,
  adapted for Saf Bal (see public/models/CREDITS.md). The fur is drawn here:
  thin copies of the body, each pushed a little further out along its normals.
*/

export type Bee = {
  /** Unit bee: about 1 unit from antennae to sting, facing +z, up +y, centred. */
  root: THREE.Group;
  /** 0 = wings beating, 1 = standing still. */
  setRest: (rest: number) => void;
  update: (dt: number) => void;
};

const furVertex = /* glsl */ `
  attribute float _fur;
  uniform float uShell;
  uniform float uUnit;
  varying vec3 vFurP;
  varying float vFur;
`;

function furMaterial(base: THREE.MeshStandardMaterial, shell: number, unit: number) {
  const m = new THREE.MeshStandardMaterial({ map: base.map, roughness: 0.85, metalness: 0, fog: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.uShell = { value: shell };
    s.uniforms.uUnit = { value: unit };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${furVertex}`)
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vFurP = position / uUnit;
        vFur = _fur;
        vec3 comb = normalize(normal + vec3(0.0, -0.25, -0.55) * uShell);
        transformed += comb * uShell * _fur * 0.62 * uUnit;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uShell;
        varying vec3 vFurP;
        varying float vFur;
        float furHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        if (uShell > 0.0) {
          if (vFur < 0.04) discard;
          vec3 q = vFurP * 10.0;
          vec3 cell = floor(q);
          float len = 0.35 + 0.65 * furHash(cell);
          vec3 off = vec3(furHash(cell + 3.1), furHash(cell + 7.7), furHash(cell + 1.9)) - 0.5;
          float d = length(fract(q) - 0.5 - off * 0.35);
          if (uShell > len || d > 0.62 * (1.0 - uShell / len) + 0.08) discard;
        }
        diffuseColor.rgb *= vFur > 0.04 ? mix(0.5, 1.3, uShell) : 1.0;`,
      );
  };
  m.customProgramCacheKey = () => "safbal-fur";
  return m;
}

function wingMaterial(base: THREE.MeshStandardMaterial) {
  const m = new THREE.MeshPhysicalMaterial({
    map: base.map,
    transparent: true,
    fog: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    roughness: 0.22,
    iridescence: 0.7,
    iridescenceIOR: 1.35,
    clearcoat: 0.4,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `#include <map_fragment>
      float wl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      diffuseColor.a = mix(0.9, 0.34, smoothstep(0.12, 0.5, wl));`,
    );
  };
  return m;
}

export async function loadBee(url: string, shells: number): Promise<Bee> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);

  const skinned: THREE.SkinnedMesh[] = [];
  gltf.scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh);
  });

  for (const mesh of skinned) {
    mesh.frustumCulled = false;
    const base = mesh.material as THREE.MeshStandardMaterial;
    if (base.name === "Wing") {
      mesh.material = wingMaterial(base);
      mesh.renderOrder = 2;
    } else if (base.name === "Body") {
      mesh.geometry.computeBoundingBox();
      const size = mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
      const unit = size.z / 16.6; // body length in the model's authored units
      mesh.material = furMaterial(base, 0, unit);
      mesh.castShadow = true;
      for (let i = 1; i <= shells; i++) {
        const shell = new THREE.SkinnedMesh(mesh.geometry, furMaterial(base, i / shells, unit));
        shell.bind(mesh.skeleton, mesh.bindMatrix);
        shell.frustumCulled = false;
        mesh.parent!.add(shell);
      }
    } else {
      base.roughness = 0.38;
      base.fog = false;
      mesh.castShadow = true;
    }
  }

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = (n: string) => mixer.clipAction(gltf.animations.find((a) => a.name === n)!);
  const hover = clip("hover").play();
  const idle = clip("idle").play();
  idle.setEffectiveWeight(0);
  hover.setEffectiveTimeScale(2.6);
  mixer.update(0.1);

  // Centre and normalise to about one unit long.
  gltf.scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const m of skinned) {
    m.computeBoundingBox();
    box.union(m.boundingBox!.clone().applyMatrix4(m.matrixWorld));
  }
  const c = box.getCenter(new THREE.Vector3());
  const k = 1 / box.getSize(new THREE.Vector3()).z;
  gltf.scene.position.copy(c).multiplyScalar(-k);
  gltf.scene.scale.multiplyScalar(k);
  const root = new THREE.Group();
  root.add(gltf.scene);
  // Layer 1 is the page pass: the bee without the meadow.
  root.traverse((o) => o.layers.enable(1));

  return {
    root,
    setRest: (rest) => {
      hover.setEffectiveWeight(1 - rest);
      idle.setEffectiveWeight(rest);
    },
    update: (dt) => mixer.update(dt),
  };
}

