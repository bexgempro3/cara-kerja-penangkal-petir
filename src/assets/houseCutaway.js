import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../palette.js';

export const HOUSE_BOUNDS = {
  minX: -3.08,
  maxX: 3.08,
  minZ: -2.6,
  maxZ: 2.6,
  eaveY: 6.35,
  ridgeY: 9.05,
};

export function createHouseCutaway(textures) {
  const group = new THREE.Group();

  // Materials
  const plasterMat = new THREE.MeshStandardMaterial({
    map: textures.plasterMap,
    roughnessMap: textures.plasterRough,
    roughness: 0.88,
    metalness: 0.0,
  });
  const cutEdgeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brickCut,
    roughness: 0.9,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.concrete,
    roughness: 0.86,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofMap,
    bumpMap: textures.roofBump,
    bumpScale: 0.06,
    roughnessMap: textures.roofRough,
    roughness: 0.72,
    metalness: 0.06,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: PALETTE.woodWarm,
    roughness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.glassTint,
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    metalness: 0.05,
    ior: 1.5,
  });

  // 1. Stone/Concrete Foundation Plinth (y = 0 .. 0.35)
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(6.32, 0.35, 5.36, 2, 0.03),
    concreteMat
  );
  plinth.position.set(0, 0.175, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Contact shadow under house
  const houseShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 6.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  houseShadow.rotation.x = -Math.PI / 2;
  houseShadow.position.set(0, 0.015, 0);
  group.add(houseShadow);

  // 2. Floor Slabs (L1 y=0.35, L2 y=3.40, Attic y=6.25)
  for (const yPos of [0.42, 3.42, 6.26]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.14, 0.16, 5.18), concreteMat);
    slab.position.set(0, yPos, 0);
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);
  }

  // 3. Outer Walls (Right +X full wall where down-conductor runs, Back -Z full wall, Front +Z partial cutaway)
  // Right wall (+X at x = 2.96..3.08, full height 0.35..6.35)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.0, 5.2), plasterMat);
  rightWall.position.set(2.96, 3.35, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Back wall (-Z at z = -2.48, full width)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.16, 6.0, 0.24), plasterMat);
  backWall.position.set(0, 3.35, -2.48);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left wall (-X, cutaway back half only: z ∈ [-2.6, 0.1])
  const leftBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.0, 2.7), plasterMat);
  leftBackWall.position.set(-2.96, 3.35, -1.25);
  leftBackWall.castShadow = true;
  leftBackWall.receiveShadow = true;
  group.add(leftBackWall);

  // Cutaway brick edge strip on left wall at z = 0.105
  const leftCutCap = new THREE.Mesh(new THREE.BoxGeometry(0.244, 6.0, 0.04), cutEdgeMat);
  leftCutCap.position.set(-2.96, 3.35, 0.11);
  group.add(leftCutCap);

  // Front wall (+Z, right half only: x ∈ [0.1, 3.08])
  const frontRightWall = new THREE.Mesh(new THREE.BoxGeometry(2.98, 6.0, 0.24), plasterMat);
  frontRightWall.position.set(1.59, 3.35, 2.48);
  frontRightWall.castShadow = true;
  frontRightWall.receiveShadow = true;
  group.add(frontRightWall);

  // Cutaway brick edge strip on front wall at x = 0.095
  const frontCutCap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 6.0, 0.244), cutEdgeMat);
  frontCutCap.position.set(0.09, 3.35, 2.48);
  group.add(frontCutCap);

  // Exterior Window on right-front wall (x = 1.65, y = 4.75, z = 2.61) - separated by 0.015m to avoid Z-fighting
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 0.05), woodMat);
  winFrame.position.set(1.65, 4.75, 2.605);
  group.add(winFrame);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.22), glassMat);
  winGlass.position.set(1.65, 4.75, 2.635);
  group.add(winGlass);

  // Interior Dividing Wall & Doorway (x = 0.15, z ∈ [-2.4, 0.1])
  const innerWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 2.45), plasterMat);
  innerWall.position.set(0.25, 1.92, -1.15);
  innerWall.receiveShadow = true;
  group.add(innerWall);

  // 4. Cutaway Interior Study Room (Floor 1, x ∈ [-2.7, 0.0], z ∈ [-2.0, 2.1])
  // Wooden desk
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.08, 0.78, 2, 0.02), woodMat);
  deskTop.position.set(-1.35, 1.24, -0.55);
  deskTop.castShadow = true;
  group.add(deskTop);
  for (const lx of [-1.98, -0.72]) {
    for (const lz of [-0.88, -0.22]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), woodMat);
      leg.position.set(lx, 0.87, lz);
      group.add(leg);
    }
  }

  // Study Lamp (always warm & steady — proof interior is safe!)
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.14, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: '#333840', metalness: 0.7, roughness: 0.3 })
  );
  lampBase.position.set(-1.75, 1.30, -0.62);
  group.add(lampBase);
  const lampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: '#333840', metalness: 0.7, roughness: 0.3 })
  );
  lampStem.position.set(-1.75, 1.50, -0.62);
  group.add(lampStem);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.22, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: PALETTE.interiorLamp,
      emissive: PALETTE.interiorLamp,
      emissiveIntensity: 1.4,
      side: THREE.DoubleSide,
    })
  );
  lampShade.position.set(-1.75, 1.72, -0.62);
  group.add(lampShade);

  const interiorLight = new THREE.PointLight(PALETTE.interiorLamp, 5.5, 6.5, 1.6);
  interiorLight.position.set(-1.55, 1.95, -0.35);
  group.add(interiorLight);

  // MCB Electrical Panel on back wall inside study room (undisturbed green LED)
  const mcbBox = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.62, 0.08, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: '#D6DADF', roughness: 0.45 })
  );
  mcbBox.position.set(-0.65, 2.15, -2.32);
  group.add(mcbBox);
  const mcbLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#38F28B' })
  );
  mcbLed.position.set(-0.52, 2.34, -2.27);
  group.add(mcbLed);

  // Floor 2 interior bed / table silhouette for depth
  const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.35, 1.25, 2, 0.03), woodMat);
  bedFrame.position.set(-1.45, 3.68, -1.2);
  group.add(bedFrame);
  const mattress = new THREE.Mesh(
    new RoundedBoxGeometry(1.52, 0.18, 1.15, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#E8E3D9', roughness: 0.9 })
  );
  mattress.position.set(-1.45, 3.92, -1.2);
  group.add(mattress);

  // 5. Pitched Terracotta Roof (Gable along Z-axis, ridge along Z at x = 0, y = 9.05)
  // Slope width: from x=0 (y=9.05) to x=±3.45 (y=6.28)
  const dx = 3.45;
  const dy = 9.05 - 6.28;
  const slopeLen = Math.hypot(dx, dy);
  const slopeAngle = Math.atan2(dy, dx);
  const roofDepth = 5.95;

  const rightRoof = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.18, roofDepth),
    roofMat
  );
  rightRoof.position.set(dx * 0.5, 6.28 + dy * 0.5, 0);
  rightRoof.rotation.z = -slopeAngle;
  rightRoof.castShadow = true;
  rightRoof.receiveShadow = true;
  group.add(rightRoof);

  const leftRoof = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.18, roofDepth),
    roofMat
  );
  leftRoof.position.set(-dx * 0.5, 6.28 + dy * 0.5, 0);
  leftRoof.rotation.z = slopeAngle;
  leftRoof.castShadow = true;
  leftRoof.receiveShadow = true;
  group.add(leftRoof);

  // Gable triangle walls (front & back)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-3.08, 6.32);
  gableShape.lineTo(3.08, 6.32);
  gableShape.lineTo(0, 9.0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
  const backGable = new THREE.Mesh(gableGeo, plasterMat);
  backGable.position.set(0, 0, -2.59);
  backGable.castShadow = true;
  group.add(backGable);

  const frontGable = new THREE.Mesh(gableGeo, plasterMat);
  frontGable.position.set(0, 0, 2.37);
  frontGable.castShadow = true;
  group.add(frontGable);

  // Ridge cap tiles (running along Z-axis from z=-2.97 to z=+2.97)
  const ridgeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, roofDepth + 0.04, 12, 1, false, -Math.PI / 2, Math.PI),
    roofMat
  );
  ridgeCap.rotation.x = Math.PI / 2;
  ridgeCap.position.set(0, 9.06, 0);
  group.add(ridgeCap);

  return {
    group,
    interiorLight,
    update(state) {
      // Rain makes terracotta tiles subtly glossier
      roofMat.roughness = 0.74 - 0.44 * state.wetness;
    },
  };
}
