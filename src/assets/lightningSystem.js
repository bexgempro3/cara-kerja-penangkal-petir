import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../palette.js';

export const TIP_POS = new THREE.Vector3(0.0, 11.08, 0.25);
export const PIT_POS = new THREE.Vector3(3.22, 0.14, 1.35);
export const ROD_TOP_POS = new THREE.Vector3(2.45, -0.28, 4.58);
export const ROD_BOTTOM_POS = new THREE.Vector3(2.45, -5.15, 4.58);

export const ANCHORS = {
  tip: TIP_POS.clone(),
  conductor: new THREE.Vector3(3.22, 3.85, 0.45),
  pit: PIT_POS.clone(),
  rod: new THREE.Vector3(2.45, -2.85, 4.58),
  interior: new THREE.Vector3(-1.55, 1.75, -0.35),
};

export function createLightningSystem(textures) {
  const group = new THREE.Group();

  const copperMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.copper,
    map: textures.copperMap,
    roughnessMap: textures.copperRough,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.15,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#D8A458',
    metalness: 0.82,
    roughness: 0.28,
  });

  const ceramicMat = new THREE.MeshStandardMaterial({
    color: PALETTE.ceramic,
    roughness: 0.35,
    metalness: 0.05,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#7A7E82',
    roughness: 0.88,
  });

  // 1. Finial Assembly (separate subgroup for Asset QA)
  const finialGroup = new THREE.Group();

  // Ridge saddle mount
  const saddle = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.42, 2, 0.03), brassMat);
  saddle.position.set(0, 9.18, 0.25);
  saddle.castShadow = true;
  finialGroup.add(saddle);

  // Turned copper air terminal (LatheGeometry from y=0 to y=1.90)
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.062, 0.22),
    new THREE.Vector2(0.055, 0.35),
    new THREE.Vector2(0.042, 1.15),
    new THREE.Vector2(0.024, 1.65),
    new THREE.Vector2(0.004, 1.90),
    new THREE.Vector2(0.0005, 1.92),
  ];
  const finialGeo = new THREE.LatheGeometry(pts, 24);
  const finialMesh = new THREE.Mesh(finialGeo, copperMat);
  finialMesh.position.set(0, 9.18, 0.25);
  finialMesh.castShadow = true;
  finialGroup.add(finialMesh);

  // Decorative corona ring near tip
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 10, 24), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 10.75, 0.25);
  finialGroup.add(ring);

  group.add(finialGroup);

  // 2. Full Conductor Curve (from finial base -> roof slope -> eave -> outer wall -> inspection pit -> ground rod)
  const conductorPoints = [
    new THREE.Vector3(0.0, 9.32, 0.25),
    new THREE.Vector3(1.15, 8.42, 0.25),
    new THREE.Vector3(2.45, 7.36, 0.25),
    new THREE.Vector3(3.52, 6.44, 0.25),
    new THREE.Vector3(3.56, 6.08, 0.28),
    new THREE.Vector3(3.24, 5.45, 0.36),
    new THREE.Vector3(3.22, 3.85, 0.45),
    new THREE.Vector3(3.22, 1.95, 0.85),
    new THREE.Vector3(3.22, 0.22, 1.35),
    new THREE.Vector3(3.22, -0.24, 1.45),
    new THREE.Vector3(2.85, -0.28, 3.05),
    new THREE.Vector3(2.45, -0.28, 4.58),
    new THREE.Vector3(2.45, -2.50, 4.58),
    new THREE.Vector3(2.45, -5.15, 4.58),
  ];
  const fullCurve = new THREE.CatmullRomCurve3(conductorPoints, false, 'catmullrom', 0.25);

  // Down-conductor cable up to pit (before thick ground rod)
  const cableCurve = new THREE.CatmullRomCurve3(conductorPoints.slice(0, 12), false, 'catmullrom', 0.25);
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 96, 0.028, 12, false),
    copperMat
  );
  cableMesh.castShadow = true;
  group.add(cableMesh);

  // 6 Ceramic + Brass Standoff Clamps along outer right wall (x = 3.08 .. 3.22)
  const clampHeights = [5.4, 4.5, 3.6, 2.7, 1.8, 0.9];
  for (let i = 0; i < clampHeights.length; i++) {
    const cy = clampHeights[i];
    const frac = (5.4 - cy) / 5.4;
    const cz = 0.36 + frac * 0.88;
    const standoff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.16, 10),
      ceramicMat
    );
    standoff.rotation.z = Math.PI / 2;
    standoff.position.set(3.14, cy, cz);
    group.add(standoff);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12),
      brassMat
    );
    collar.position.set(3.22, cy, cz);
    group.add(collar);
  }

  // 3. Inspection Pit (Bak Kontrol) & Grounding Rod Assembly
  const groundingGroup = new THREE.Group();

  const pitRim = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.22, 0.68, 2, 0.03),
    concreteMat
  );
  pitRim.position.set(3.22, 0.09, 1.35);
  pitRim.receiveShadow = true;
  pitRim.castShadow = true;
  groundingGroup.add(pitRim);

  const pitInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.24, 0.46),
    new THREE.MeshStandardMaterial({ color: '#1E242B', roughness: 0.92 })
  );
  pitInner.position.set(3.22, 0.095, 1.35);
  groundingGroup.add(pitInner);

  // Brass test clamp inside inspection pit
  const testClamp = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.12, 0.14, 2, 0.02), brassMat);
  testClamp.position.set(3.22, 0.16, 1.35);
  groundingGroup.add(testClamp);

  // Thick Copper Grounding Rod (Batang Arde) protruding cleanly on front cutaway face (z = 4.58)
  const rodLen = 4.92;
  const rodGeo = new THREE.CylinderGeometry(0.058, 0.048, rodLen, 16);
  const rodMesh = new THREE.Mesh(rodGeo, copperMat);
  rodMesh.position.set(2.45, -0.25 - rodLen / 2, 4.58);
  rodMesh.castShadow = true;
  groundingGroup.add(rodMesh);

  // Pointed ground rod tip
  const rodTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 16), copperMat);
  rodTip.rotation.x = Math.PI;
  rodTip.position.set(2.45, -5.24, 4.58);
  groundingGroup.add(rodTip);

  // Brass coupling collar at top of grounding rod
  const rodCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 16), brassMat);
  rodCollar.position.set(2.45, -0.28, 4.58);
  groundingGroup.add(rodCollar);

  group.add(groundingGroup);

  // 4. Additive Plasma Current Surge Shader along Full Curve (including finial tip)
  const surgeCurvePts = [TIP_POS.clone(), ...conductorPoints];
  const surgeCurve = new THREE.CatmullRomCurve3(surgeCurvePts, false, 'catmullrom', 0.2);
  const surgeGeo = new THREE.TubeGeometry(surgeCurve, 140, 0.085, 10, false);
  const surgeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uHead: { value: -1.0 },
      uIntensity: { value: 0.0 },
      uTime: { value: 0.0 },
      uColorCore: { value: new THREE.Color('#FFFFFF') },
      uColorGlow: { value: new THREE.Color(PALETTE.negCharge) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uHead;
      uniform float uIntensity;
      uniform float uTime;
      uniform vec3 uColorCore;
      uniform vec3 uColorGlow;
      varying vec2 vUv;
      void main() {
        if (uIntensity <= 0.001 || uHead < 0.0) discard;
        // vUv.x goes 0.0 (finial tip) -> 1.0 (bottom of ground rod)
        float distBehind = uHead - vUv.x;
        float leadMask = smoothstep(-0.02, 0.01, distBehind);
        float tailFade = exp(-max(0.0, distBehind) * 2.2);
        float pulse = 0.72 + 0.28 * sin(vUv.x * 48.0 - uTime * 26.0);
        float alpha = uIntensity * leadMask * (0.28 + 0.72 * tailFade) * pulse;
        vec3 col = mix(uColorGlow, uColorCore, tailFade * 0.75);
        gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const surgeMesh = new THREE.Mesh(surgeGeo, surgeMat);
  group.add(surgeMesh);

  // Corona glow sprite at finial tip
  const coronaSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: PALETTE.posCharge,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.0,
    })
  );
  coronaSprite.position.copy(TIP_POS);
  coronaSprite.scale.set(0.6, 0.6, 0.6);
  group.add(coronaSprite);

  return {
    group,
    finialGroup,
    groundingGroup,
    update(t, state) {
      surgeMat.uniforms.uHead.value = state.surgeHead;
      surgeMat.uniforms.uIntensity.value = state.surgeIntensity;
      surgeMat.uniforms.uTime.value = t;

      const flicker = 0.8 + 0.2 * Math.sin(t * 28.0) * Math.cos(t * 17.0);
      coronaSprite.material.opacity = state.coronaIntensity * 0.85 * flicker;
      const cScale = 0.42 + 0.28 * state.coronaIntensity * flicker;
      coronaSprite.scale.set(cScale, cScale, cScale);
    },
  };
}
