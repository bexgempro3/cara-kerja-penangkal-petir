import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../palette.js';
import { mulberry32 } from '../prng.js';

export const GROUND_Y = 0.0;
export const PLINTH_W = 10.4;
export const PLINTH_D = 9.2;
export const PLINTH_DEPTH = 6.2;

export function createDioramaWorld(textures) {
  const group = new THREE.Group();

  // 1. Procedural Gradient Sky Dome
  const skyGeo = new THREE.SphereGeometry(95, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(PALETTE.skyPre) },
      uHorizon: { value: new THREE.Color(PALETTE.skyPreHorizon) },
      uFlash: { value: 0.0 },
    },
    vertexShader: `
      varying float vY;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vY = normalize(position).y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform float uFlash;
      varying float vY;
      void main() {
        float h = clamp(vY * 1.45 + 0.15, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.72));
        col += vec3(0.55, 0.68, 0.95) * uFlash * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Distant Horizon Terrain & Layered Hills (prevents empty void)
  const horizonGroup = new THREE.Group();
  const hillGeo = new THREE.ConeGeometry(1, 1, 7);
  const hillMat = new THREE.MeshStandardMaterial({
    color: '#465866',
    roughness: 0.95,
    metalness: 0.0,
  });
  const rng = mulberry32(414);
  const hillCount = 14;
  const hills = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < hillCount; i++) {
    const ang = -Math.PI * 0.95 + (i / (hillCount - 1)) * Math.PI * 0.9;
    const dist = 36 + rng() * 24;
    const w = 14 + rng() * 14;
    const h = 5.5 + rng() * 8.0;
    dummy.position.set(Math.cos(ang) * dist, -4.5 + h * 0.35, Math.sin(ang) * dist - 14);
    dummy.scale.set(w, h, w * 0.7);
    dummy.rotation.y = rng() * Math.PI;
    dummy.updateMatrix();
    hills.setMatrixAt(i, dummy.matrix);
  }
  hills.instanceMatrix.needsUpdate = true;
  horizonGroup.add(hills);

  // Distant atmospheric ground plane far below plinth
  const seaGround = new THREE.Mesh(
    new THREE.CircleGeometry(90, 48),
    new THREE.MeshStandardMaterial({ color: '#273340', roughness: 0.96, metalness: 0.0 })
  );
  seaGround.rotation.x = -Math.PI / 2;
  seaGround.position.y = -6.22;
  horizonGroup.add(seaGround);
  group.add(horizonGroup);

  // 3. Geological Cutaway Plinth (4-strata soil sides + grass top)
  const soilSideMat = new THREE.MeshStandardMaterial({
    map: textures.soilMap,
    bumpMap: textures.soilBump,
    bumpScale: 0.04,
    roughness: 0.94,
    metalness: 0.0,
  });
  const grassTopMat = new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    roughness: 0.92,
    metalness: 0.0,
  });
  const soilBottomMat = new THREE.MeshStandardMaterial({
    color: '#28313A',
    roughness: 0.95,
  });

  // BoxGeometry materials order: +X, -X, +Y, -Y, +Z, -Z
  const plinthGeo = new THREE.BoxGeometry(PLINTH_W, PLINTH_DEPTH, PLINTH_D);
  const plinthMesh = new THREE.Mesh(plinthGeo, [
    soilSideMat,
    soilSideMat,
    grassTopMat,
    soilBottomMat,
    soilSideMat,
    soilSideMat,
  ]);
  plinthMesh.position.set(0, -PLINTH_DEPTH / 2, 0);
  plinthMesh.receiveShadow = true;
  plinthMesh.castShadow = true;
  group.add(plinthMesh);

  // Subtle dark framing bevel tray at bottom of plinth
  const baseTrim = new THREE.Mesh(
    new RoundedBoxGeometry(PLINTH_W + 0.28, 0.24, PLINTH_D + 0.28, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: '#1E252E', roughness: 0.85, metalness: 0.1 })
  );
  baseTrim.position.set(0, -PLINTH_DEPTH - 0.08, 0);
  group.add(baseTrim);

  // Stepping stone path on lawn
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#9DA09B', roughness: 0.88 });
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.06, 0.55, 2, 0.02), stoneMat);
    step.position.set(-1.35 + (i % 2) * 0.08, 0.03, 2.95 + i * 0.42);
    step.receiveShadow = true;
    group.add(step);
  }

  // 4. Backyard Tree (swaying in wind) at x = -4.45, z = -2.15 (clear of cutaway wall)
  const treePivot = new THREE.Group();
  treePivot.position.set(-4.45, 0.0, -2.15);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5A4132', roughness: 0.92 });
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 1.5, 0.05),
    new THREE.Vector3(-0.06, 3.1, -0.04),
    new THREE.Vector3(0.04, 4.3, 0.02),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.19, 10, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treePivot.add(trunk);

  // Instanced foliage clusters
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0, 4.1, 0);
  const leafGeo = new THREE.IcosahedronGeometry(0.62, 1);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3F6334', roughness: 0.86 });
  const leafCount = 16;
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const leafRng = mulberry32(828);
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2;
    const rad = i < 4 ? 0.28 : 0.72 + leafRng() * 0.35;
    const ly = i < 4 ? 0.85 + leafRng() * 0.35 : (leafRng() - 0.35) * 0.95;
    dummy.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
    const s = 0.62 + leafRng() * 0.42;
    dummy.scale.set(s, s * 0.82, s);
    dummy.rotation.set(leafRng(), leafRng(), leafRng());
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  canopyGroup.add(leaves);
  treePivot.add(canopyGroup);
  group.add(treePivot);

  // Contact shadow under tree
  const treeShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.75 })
  );
  treeShadow.rotation.x = -Math.PI / 2;
  treeShadow.position.set(-4.45, 0.012, -2.15);
  group.add(treeShadow);

  return {
    group,
    skyMat,
    update(t, state, weatherColors) {
      skyMat.uniforms.uTop.value.copy(weatherColors.skyTop);
      skyMat.uniforms.uHorizon.value.copy(weatherColors.skyHorizon);
      skyMat.uniforms.uFlash.value = Math.max(state.distantFlash, state.strikeFlash * 0.9);

      // Wind sway on tree trunk & canopy (staggered lag)
      const gust = Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.1 + 0.8) * 0.4;
      const sway = (0.04 + 0.08 * gust) * state.windAmt;
      treePivot.rotation.z = -sway * 0.55;
      treePivot.rotation.x = sway * 0.25;
      canopyGroup.rotation.z = -sway * 0.85;
    },
  };
}
