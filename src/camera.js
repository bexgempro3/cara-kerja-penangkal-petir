import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './prng.js';
import { SHOTS } from './timeline.js';

const RIGS = {
  S1: {
    pos0: [5.5, 7.2, 27.5],
    pos1: [4.2, 7.6, 25.2],
    tgt0: [0.0, 7.2, 0.0],
    tgt1: [0.0, 7.5, 0.0],
    fov0: 46,
    fov1: 44,
  },
  S2: {
    pos0: [4.0, 11.2, 22.5],
    pos1: [2.8, 16.5, 19.5],
    tgt0: [0.0, 15.0, 0.0],
    tgt1: [0.0, 18.8, 0.0],
    fov0: 42,
    fov1: 40,
  },
  S3: {
    pos0: [3.2, 11.8, 13.8],
    pos1: [1.8, 10.7, 6.8],
    tgt0: [0.0, 9.6, 0.25],
    tgt1: [0.0, 10.6, 0.25],
    fov0: 36,
    fov1: 28,
  },
  S4: {
    pos0: [4.6, 9.6, 13.5],
    pos1: [3.8, 10.4, 14.2],
    tgt0: [0.1, 13.4, 0.25],
    tgt1: [0.1, 12.6, 0.25],
    fov0: 44,
    fov1: 44,
  },
  S5: {
    // Signature Shot: Impact hold at top -> crane down tracking conductor surge
    pos0: [4.2, 10.8, 14.8],
    pos1: [6.4, 5.2, 13.2],
    tgt0: [0.4, 10.6, 0.25],
    tgt1: [2.6, 4.4, 0.45],
    fov0: 42,
    fov1: 38,
  },
  S6: {
    // Split view: outer down-conductor vs safe interior cutaway study room
    pos0: [4.8, 3.6, 12.8],
    pos1: [0.8, 2.8, 12.2],
    tgt0: [1.8, 2.8, 0.2],
    tgt1: [0.6, 2.5, 0.1],
    fov0: 38,
    fov1: 38,
  },
  S7: {
    // Dive to inspection pit and subterranean ground rod
    pos0: [6.2, 1.8, 11.2],
    pos1: [4.6, -2.0, 11.6],
    tgt0: [2.8, 0.0, 2.4],
    tgt1: [2.4, -2.4, 4.4],
    fov0: 36,
    fov1: 36,
  },
  S8: {
    // Subterranean 4-strata cutaway wide
    pos0: [3.6, -2.6, 11.4],
    pos1: [2.2, -2.8, 12.6],
    tgt0: [1.6, -2.8, 4.5],
    tgt1: [1.2, -2.8, 4.5],
    fov0: 40,
    fov1: 42,
  },
  S9: {
    // Full 9:16 diorama golden pullback
    pos0: [4.4, 4.2, 23.5],
    pos1: [5.2, 7.2, 27.2],
    tgt0: [0.2, 5.2, 0.0],
    tgt1: [0.0, 7.2, 0.0],
    fov0: 44,
    fov1: 46,
  },
};

const _pos = new THREE.Vector3();
const _tgt = new THREE.Vector3();

export function updateCamera(camera, t, state) {
  const shot = state.shot || SHOTS[0];
  const rig = RIGS[shot.id] || RIGS.S1;

  // For S5, hold briefly on impact (51.8..54.2s) before starting vertical crane down
  let u = clamp((t - shot.start) / Math.max(0.01, shot.end - shot.start), 0, 1);
  if (shot.id === 'S5') {
    u = smoothstep(54.2, shot.end, t);
  } else {
    u = u * u * (3 - 2 * u);
  }

  _pos.set(
    lerp(rig.pos0[0], rig.pos1[0], u),
    lerp(rig.pos0[1], rig.pos1[1], u),
    lerp(rig.pos0[2], rig.pos1[2], u)
  );
  _tgt.set(
    lerp(rig.tgt0[0], rig.tgt1[0], u),
    lerp(rig.tgt0[1], rig.tgt1[1], u),
    lerp(rig.tgt0[2], rig.tgt1[2], u)
  );

  // Damped micro-shake at return stroke impact
  if (state.shakeAmt > 0.001) {
    _pos.x += Math.sin(t * 73.0) * state.shakeAmt;
    _pos.y += Math.cos(t * 89.0) * state.shakeAmt * 0.8;
  }

  camera.position.copy(_pos);
  camera.fov = lerp(rig.fov0, rig.fov1, u);
  camera.updateProjectionMatrix();
  camera.lookAt(_tgt);
}
