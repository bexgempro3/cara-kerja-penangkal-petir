import * as THREE from 'three';
import { PALETTE } from '../palette.js';
import { clamp, lerp, mulberry32, smoothstep } from '../prng.js';
import { ROD_BOTTOM_POS, ROD_TOP_POS, TIP_POS } from './lightningSystem.js';

function buildFractalPath(start, end, segments, jitter, seed) {
  const rng = mulberry32(seed);
  const pts = [start.clone()];
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const p = new THREE.Vector3().lerpVectors(start, end, f);
    const envelope = Math.sin(f * Math.PI);
    p.x += (rng() - 0.5) * 2 * jitter * envelope;
    p.z += (rng() - 0.5) * 2 * jitter * envelope;
    pts.push(p);
  }
  pts.push(end.clone());
  return pts;
}

function buildPartialTube(points, progress, radius, radialSegs = 6) {
  const n = Math.max(2, Math.floor(points.length * clamp(progress, 0, 1)));
  const sub = points.slice(0, n);
  if (sub.length < 2) return null;
  const curve = new THREE.CatmullRomCurve3(sub);
  return new THREE.TubeGeometry(curve, Math.max(4, sub.length * 2), radius, radialSegs, false);
}

export function createStormAndPhysics(textures) {
  const group = new THREE.Group();

  // 1. Multi-puff Cumulonimbus Storm Cloud (y = 17.5 .. 23.5)
  const cloudGroup = new THREE.Group();
  const cloudPuffs = [];
  const puffRng = mulberry32(313);
  const puffGeo = new THREE.IcosahedronGeometry(1, 2);

  for (let i = 0; i < 24; i++) {
    const isTop = i >= 14;
    const mat = new THREE.MeshStandardMaterial({
      color: isTop ? '#B0C0D0' : '#5E7085',
      emissive: '#385888',
      emissiveIntensity: 0.0,
      roughness: 0.94,
      metalness: 0.0,
    });
    const m = new THREE.Mesh(puffGeo, mat);
    const bx = (puffRng() - 0.5) * 11.5;
    const by = isTop ? 20.8 + puffRng() * 2.6 : 17.8 + puffRng() * 2.1;
    const bz = (puffRng() - 0.5) * 6.5 - 0.5;
    const sx = 1.9 + puffRng() * 1.9;
    const sy = 1.1 + puffRng() * 0.95;
    const sz = 1.6 + puffRng() * 1.5;
    m.position.set(bx, by, bz);
    m.scale.set(sx, sy, sz);
    m.userData = { baseX: bx, baseY: by, phase: puffRng() * Math.PI * 2, isTop };
    cloudGroup.add(m);
    cloudPuffs.push(m);
  }
  group.add(cloudGroup);

  // 2. Instanced Rain Streaks (420 angled streaks)
  const rainCount = 420;
  const rainGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.85, 4);
  const rainMat = new THREE.MeshBasicMaterial({
    color: '#B8D4EC',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  const rainSeeds = [];
  const rRng = mulberry32(616);
  for (let i = 0; i < rainCount; i++) {
    rainSeeds.push({
      x: (rRng() - 0.5) * 14.0,
      y0: rRng() * 20.0,
      z: (rRng() - 0.5) * 11.0,
      speed: 15.0 + rRng() * 6.0,
    });
  }
  group.add(rainMesh);

  // 3. Charge Particles (- cyan in cloud base, + coral on roof & finial)
  const negCount = 90;
  const posCount = 90;
  const chargeGeo = new THREE.PlaneGeometry(0.22, 0.22);
  const negMat = new THREE.MeshBasicMaterial({
    map: textures.glowSprite,
    color: PALETTE.negCharge,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const posMat = new THREE.MeshBasicMaterial({
    map: textures.glowSprite,
    color: PALETTE.posCharge,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const negMesh = new THREE.InstancedMesh(chargeGeo, negMat, negCount);
  const posMesh = new THREE.InstancedMesh(chargeGeo, posMat, posCount);
  const cRng = mulberry32(919);
  const negSeeds = Array.from({ length: negCount }, () => ({
    x: (cRng() - 0.5) * 9.5,
    y: 16.8 + cRng() * 2.2,
    z: (cRng() - 0.5) * 4.5,
    ph: cRng() * Math.PI * 2,
  }));
  const posSeeds = Array.from({ length: posCount }, (_, i) => ({
    isRoof: i < 55,
    x: (cRng() - 0.5) * 5.8,
    z: (cRng() - 0.5) * 4.2,
    ph: cRng() * Math.PI * 2,
    offset: cRng(),
  }));
  group.add(negMesh, posMesh);

  // 4. Deterministic Fractal Lightning Paths (Stepped Leader, Upward Streamer, Return Stroke)
  const cloudOrigin = new THREE.Vector3(0.35, 17.4, 0.15);
  const meetPoint = new THREE.Vector3(0.05, 12.15, 0.25);

  const leaderPts = buildFractalPath(cloudOrigin, meetPoint, 14, 0.48, 2027);
  const streamerPts = buildFractalPath(TIP_POS.clone(), meetPoint, 7, 0.16, 3035);
  const fullStrikePts = [...leaderPts.slice(0, -1), ...streamerPts.slice().reverse()];

  // Pre-build full return stroke meshes (core + outer halo) toggled/scaled cleanly without per-frame allocations
  const strikeCurve = new THREE.CatmullRomCurve3(fullStrikePts, false, 'centripetal', 0.15);
  const strikeCoreMesh = new THREE.Mesh(
    new THREE.TubeGeometry(strikeCurve, 72, 0.068, 8, false),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.0, depthWrite: false })
  );
  const strikeHaloMesh = new THREE.Mesh(
    new THREE.TubeGeometry(strikeCurve, 72, 0.24, 8, false),
    new THREE.MeshBasicMaterial({
      color: PALETTE.boltHalo,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(strikeHaloMesh, strikeCoreMesh);

  // Stepped leader segments (8 progressive steps)
  const leaderGroup = new THREE.Group();
  const leaderMat = new THREE.MeshBasicMaterial({
    color: PALETTE.negCharge,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const leaderSegs = [];
  for (let i = 0; i < leaderPts.length - 1; i++) {
    const segCurve = new THREE.LineCurve3(leaderPts[i], leaderPts[i + 1]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(segCurve, 2, 0.045, 6, false), leaderMat);
    m.visible = false;
    leaderGroup.add(m);
    leaderSegs.push(m);
  }
  group.add(leaderGroup);

  // Upward streamer segments
  const streamerGroup = new THREE.Group();
  const streamerMat = new THREE.MeshBasicMaterial({
    color: PALETTE.posCharge,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streamerSegs = [];
  for (let i = 0; i < streamerPts.length - 1; i++) {
    const segCurve = new THREE.LineCurve3(streamerPts[i], streamerPts[i + 1]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(segCurve, 2, 0.036, 6, false), streamerMat);
    m.visible = false;
    streamerGroup.add(m);
    streamerSegs.push(m);
  }
  group.add(streamerGroup);

  // 5. Dynamic Lightning PointLight (illuminates wet terracotta tiles & diorama)
  const flashLight = new THREE.PointLight('#B8D0FF', 0, 48, 1.4);
  flashLight.position.set(0.5, 13.5, 2.2);
  group.add(flashLight);

  // 6. Subterranean Radial Dissipation Rings around Ground Rod (z = 4.62, facing camera)
  const dissGroup = new THREE.Group();
  const dissRings = [];
  const ringGeo = new THREE.RingGeometry(0.18, 0.34, 36);
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? PALETTE.negCharge : '#74F0C8',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const r = new THREE.Mesh(ringGeo, mat);
    r.position.set(ROD_TOP_POS.x, lerp(ROD_TOP_POS.y - 1.1, ROD_BOTTOM_POS.y + 0.5, i / 3), 4.62);
    dissGroup.add(r);
    dissRings.push(r);
  }
  group.add(dissGroup);

  const dummy = new THREE.Object3D();

  return {
    group,
    flashLight,
    update(t, state, camera) {
      // Cloud drift & internal sheet lightning
      const splitGap = state.clearAmt * 4.2;
      for (const p of cloudPuffs) {
        const d = p.userData;
        const sign = d.baseX >= 0 ? 1 : -1;
        p.position.x = d.baseX + sign * splitGap + Math.sin(t * 0.25 + d.phase) * 0.35;
        p.position.y = d.baseY + Math.cos(t * 0.32 + d.phase) * 0.14;
        p.material.emissiveIntensity =
          (1.0 - state.stormAmt * 0.65) * 0.28 +
          state.distantFlash * (d.isTop ? 0.45 : 0.95) +
          state.strikeFlash * 0.85;
      }

      // Rain streaks
      rainMat.opacity = state.rainAmount * 0.52;
      rainMesh.visible = state.rainAmount > 0.01;
      if (rainMesh.visible) {
        const timeScale = state.hushFactor * 0.75 + 0.25;
        for (let i = 0; i < rainCount; i++) {
          const s = rainSeeds[i];
          const y = 19.5 - ((s.y0 + t * s.speed * timeScale) % 21.0);
          dummy.position.set(s.x + state.windAmt * 0.6, y, s.z);
          dummy.rotation.set(0, 0, 0.11 * state.windAmt);
          dummy.scale.set(1, 0.7 + 0.5 * state.rainAmount, 1);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      // Charge particles (- in cloud, + induced on roof & finial)
      const chargeVis = smoothstep(10.0, 17.0, t) * (1.0 - smoothstep(54.0, 58.0, t));
      negMesh.visible = chargeVis > 0.01;
      posMesh.visible = chargeVis > 0.01;
      if (chargeVis > 0.01) {
        negMat.opacity = chargeVis * 0.68;
        posMat.opacity = chargeVis * 0.62;
        const gather = smoothstep(28.0, 38.0, t);
        for (let i = 0; i < negCount; i++) {
          const s = negSeeds[i];
          dummy.position.set(
            s.x * (1 - gather * 0.35) + Math.sin(t * 1.4 + s.ph) * 0.25,
            s.y + Math.cos(t * 1.1 + s.ph) * 0.2,
            s.z
          );
          dummy.quaternion.copy(camera.quaternion);
          const sc = 0.75 + 0.35 * Math.sin(t * 3 + s.ph);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          negMesh.setMatrixAt(i, dummy.matrix);
        }
        negMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < posCount; i++) {
          const s = posSeeds[i];
          const rx = lerp(s.x, 0.0, gather * (s.isRoof ? 0.72 : 0.94));
          const ry = s.isRoof
            ? lerp(9.15 - Math.abs(rx) * 0.78, 10.65, gather * 0.55)
            : lerp(9.35, TIP_POS.y + 0.05, clamp(s.offset + gather * 0.45, 0, 1));
          const rz = lerp(s.z, TIP_POS.z, gather * 0.82);
          dummy.position.set(rx + Math.sin(t * 2.1 + s.ph) * 0.08, ry, rz);
          dummy.quaternion.copy(camera.quaternion);
          const sc = 0.68 + 0.35 * gather;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          posMesh.setMatrixAt(i, dummy.matrix);
        }
        posMesh.instanceMatrix.needsUpdate = true;
      }

      // Stepped Leader & Upward Streamer visibility
      const leaderShow = Math.floor(state.leaderProg * leaderSegs.length);
      for (let i = 0; i < leaderSegs.length; i++) {
        leaderSegs[i].visible = state.leaderProg > 0.01 && i < leaderShow && state.strikeCore < 0.1;
      }
      const streamerShow = Math.floor(state.streamerProg * streamerSegs.length);
      for (let i = 0; i < streamerSegs.length; i++) {
        streamerSegs[i].visible = state.streamerProg > 0.01 && i < streamerShow && state.strikeCore < 0.1;
      }

      // Return stroke core & halo
      strikeCoreMesh.visible = state.strikeCore > 0.01;
      strikeHaloMesh.visible = state.strikeCore > 0.01;
      strikeCoreMesh.material.opacity = state.strikeCore;
      strikeHaloMesh.material.opacity = state.strikeCore * 0.75;

      // Dynamic point light
      flashLight.intensity = state.strikeFlash * 68.0 + state.distantFlash * 18.0;

      // Earth dissipation radial rings
      dissGroup.visible = state.dissipationAlpha > 0.01;
      if (dissGroup.visible) {
        for (let i = 0; i < dissRings.length; i++) {
          const r = dissRings[i];
          const phase = (state.dissipationProg * 2.4 + i * 0.25) % 1.0;
          const s = 0.6 + phase * 6.5;
          r.scale.set(s, s, 1);
          r.material.opacity = state.dissipationAlpha * (1.0 - phase) * 0.85;
        }
      }
    },
  };
}
