import * as THREE from 'three';
import { createDioramaWorld } from './assets/dioramaWorld.js';
import { createHouseCutaway } from './assets/houseCutaway.js';
import { createLightningSystem } from './assets/lightningSystem.js';
import { createStormAndPhysics } from './assets/stormAndPhysics.js';
import { updateCamera } from './camera.js';
import { createOverlay, parseVtt } from './overlay.js';
import { PALETTE, sampleWeatherColors } from './palette.js';
import { createTextures } from './textures.js';
import { buildEvents, DUR, evaluateState } from './timeline.js';

function buildStudioIBL(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#304054');

  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: '#D8E6F5', side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 12, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshBasicMaterial({ color: '#FFE0B8', side: THREE.DoubleSide })
  );
  warmPanel.position.set(12, 4, 8);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export async function initFilm() {
  const glCanvas = document.getElementById('gl');
  const hudCanvas = document.getElementById('hud');

  const W = 720;
  const H = 1280;
  glCanvas.width = W;
  glCanvas.height = H;
  hudCanvas.width = W;
  hudCanvas.height = H;

  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true });
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(PALETTE.skyPreHorizon, 0.0085);
  scene.environment = buildStudioIBL(renderer);
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(44, W / H, 0.15, 160);

  // Key & Fill Lights
  const hemiLight = new THREE.HemisphereLight('#B8D0E8', '#524034', 0.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFE4C4', 2.2);
  keyLight.position.set(16, 34, 20);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 65;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 15;
  keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7EB6E8', 0.55);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  // Build Assets
  const textures = createTextures();
  const world = createDioramaWorld(textures);
  const house = createHouseCutaway(textures);
  const lightning = createLightningSystem(textures);
  const storm = createStormAndPhysics(textures);

  const mainRoot = new THREE.Group();
  mainRoot.add(world.group, house.group, lightning.group, storm.group);
  scene.add(mainRoot);

  // Neutral studio stage for Asset QA (window.renderAsset)
  const assetStage = new THREE.Group();
  assetStage.visible = false;
  const studioFloor = new THREE.Mesh(
    new THREE.CircleGeometry(6, 32),
    new THREE.MeshStandardMaterial({ color: '#2A3340', roughness: 0.9 })
  );
  studioFloor.rotation.x = -Math.PI / 2;
  assetStage.add(studioFloor);
  scene.add(assetStage);

  // Load VTT & Fonts
  let cues = [];
  try {
    const res = await fetch('audio/subtitles.vtt');
    if (res.ok) cues = parseVtt(await res.text());
  } catch {}
  await document.fonts.ready;

  const overlay = createOverlay(hudCanvas, cues);
  const weatherColors = {
    skyTop: new THREE.Color(),
    skyHorizon: new THREE.Color(),
    keyColor: new THREE.Color(),
    keyIntensity: 2.0,
    hemiIntensity: 0.5,
    fogDensity: 0.0085,
  };

  window.DUR = DUR;
  window.EV = buildEvents();

  window.render = (t) => {
    mainRoot.visible = true;
    assetStage.visible = false;
    world.group.visible = true;
    house.group.visible = true;
    storm.group.visible = true;
    lightning.group.visible = true;
    scene.fog.density = weatherColors.fogDensity;

    const state = evaluateState(t);
    sampleWeatherColors(state.stormAmt, state.clearAmt, weatherColors);

    keyLight.color.copy(weatherColors.keyColor);
    keyLight.intensity = weatherColors.keyIntensity;
    hemiLight.intensity = weatherColors.hemiIntensity;
    scene.fog.color.copy(weatherColors.skyHorizon);
    scene.fog.density = weatherColors.fogDensity;

    updateCamera(camera, t, state);
    world.update(t, state, weatherColors);
    house.update(state);
    lightning.update(t, state);
    storm.update(t, state, camera);

    renderer.render(scene, camera);
    overlay.render(t, camera);
  };

  window.renderAsset = (asset, view) => {
    // Neutral studio lighting inspection for Asset QA
    mainRoot.visible = true;
    world.group.visible = false;
    house.group.visible = false;
    storm.group.visible = false;
    lightning.group.visible = true;
    assetStage.visible = true;
    scene.background = new THREE.Color('#242C38');
    scene.fog.density = 0;

    keyLight.color.set('#FFF8EE');
    keyLight.intensity = 2.4;
    hemiLight.intensity = 0.75;

    let center = new THREE.Vector3(0, 10.15, 0.25);
    let dist = 3.3;
    if (asset === 'grounding_assembly') {
      lightning.finialGroup.visible = false;
      lightning.groundingGroup.visible = true;
      center.set(2.75, -2.2, 3.2);
      dist = 8.4;
      studioFloor.position.set(2.75, -5.4, 3.2);
    } else {
      lightning.finialGroup.visible = true;
      lightning.groundingGroup.visible = true;
      center.set(0.0, 10.15, 0.25);
      dist = 3.3;
      studioFloor.position.set(0.0, 9.0, 0.25);
    }

    const viewOffsets = {
      front: [0, 0.15, dist],
      'three-quarter': [dist * 0.72, dist * 0.35, dist * 0.72],
      side: [dist, 0.15, 0],
      detail: asset === 'grounding_assembly' ? [0.85, 0.75, 1.4] : [0.55, 0.85, 0.85],
    };
    const tgt =
      view === 'detail'
        ? asset === 'grounding_assembly'
          ? new THREE.Vector3(3.22, 0.12, 1.35)
          : new THREE.Vector3(0.0, 10.72, 0.25)
        : center;
    const off = viewOffsets[view] || viewOffsets['three-quarter'];
    camera.fov = 38;
    camera.updateProjectionMatrix();
    camera.position.set(tgt.x + off[0], tgt.y + off[1], tgt.z + off[2]);
    camera.lookAt(tgt);

    renderer.render(scene, camera);
    const hudCtx = hudCanvas.getContext('2d');
    hudCtx.clearRect(0, 0, W, H);
    hudCtx.fillStyle = '#F4F7FB';
    hudCtx.font = '600 18px "JetBrains Mono", monospace';
    hudCtx.fillText(`ASSET QA: ${asset} [${view}]`, 24, 42);

    // Restore visibility flags
    lightning.finialGroup.visible = true;
    lightning.groundingGroup.visible = true;
    scene.background = null;
  };

  window.render(0);
  window.READY = true;
}
