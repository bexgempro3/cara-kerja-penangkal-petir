import * as THREE from 'three';
import { fbm2D, mulberry32 } from './prng.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function toTex(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createTextures() {
  // 1. Terracotta Roof Tiles (512x512)
  const roofCol = makeCanvas(512, 512);
  const roofBump = makeCanvas(512, 512);
  const roofRough = makeCanvas(512, 512);
  {
    const rng = mulberry32(101);
    const cols = 12;
    const rows = 10;
    const cw = 512 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const shift = (rng() - 0.5) * 18;
        const n = fbm2D(c * 0.7, r * 0.7, 3, 202);
        const R = Math.round(168 + shift + (n - 0.5) * 20);
        const G = Math.round(83 + shift * 0.5 + (n - 0.5) * 12);
        const B = Math.round(56 + shift * 0.35);

        const grad = roofCol.ctx.createLinearGradient(x, y, x + cw, y);
        grad.addColorStop(0, `rgb(${R - 22},${G - 14},${B - 10})`);
        grad.addColorStop(0.5, `rgb(${R + 10},${G + 6},${B + 4})`);
        grad.addColorStop(1, `rgb(${R - 26},${G - 16},${B - 12})`);
        roofCol.ctx.fillStyle = grad;
        roofCol.ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

        // Tile overlap shadow at bottom edge of each row
        const rowShadow = roofCol.ctx.createLinearGradient(x, y + rh - 8, x, y + rh);
        rowShadow.addColorStop(0, 'rgba(20,10,8,0)');
        rowShadow.addColorStop(1, 'rgba(20,10,8,0.42)');
        roofCol.ctx.fillStyle = rowShadow;
        roofCol.ctx.fillRect(x, y + rh - 8, cw + 0.5, 8);

        // Bump & roughness
        const bGrad = roofBump.ctx.createLinearGradient(x, y, x + cw, y);
        bGrad.addColorStop(0, '#555');
        bGrad.addColorStop(0.5, '#eaeaea');
        bGrad.addColorStop(1, '#444');
        roofBump.ctx.fillStyle = bGrad;
        roofBump.ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

        const rVal = Math.round(170 + (rng() - 0.5) * 35);
        roofRough.ctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        roofRough.ctx.fillRect(x, y, cw + 0.5, rh + 0.5);
      }
    }
  }

  // 2. Lime Plaster Wall (512x512) with subtle multi-octave mineral grain
  const plasterCol = makeCanvas(512, 512);
  const plasterRough = makeCanvas(512, 512);
  {
    const img = plasterCol.ctx.createImageData(512, 512);
    const rImg = plasterRough.ctx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        const n = fbm2D(x * 0.025, y * 0.025, 4, 303);
        const fine = fbm2D(x * 0.14, y * 0.14, 2, 404);
        const v = (n - 0.5) * 20 + (fine - 0.5) * 10;
        img.data[idx] = Math.min(255, Math.max(0, 221 + v));
        img.data[idx + 1] = Math.min(255, Math.max(0, 211 + v));
        img.data[idx + 2] = Math.min(255, Math.max(0, 196 + v));
        img.data[idx + 3] = 255;

        const rv = Math.min(255, Math.max(180, Math.round(224 + (fine - 0.5) * 28)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
    plasterCol.ctx.putImageData(img, 0, 0);
    plasterRough.ctx.putImageData(rImg, 0, 0);
  }

  // 3. Brushed Copper (512x512)
  const copperCol = makeCanvas(512, 512);
  const copperRough = makeCanvas(512, 512);
  {
    const rng = mulberry32(505);
    copperCol.ctx.fillStyle = '#D67B45';
    copperCol.ctx.fillRect(0, 0, 512, 512);
    copperRough.ctx.fillStyle = '#3f3f3f';
    copperRough.ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      const lum = Math.round((rng() - 0.5) * 18);
      copperCol.ctx.fillStyle = `rgba(${lum > 0 ? 255 : 40},${lum > 0 ? 210 : 18},${lum > 0 ? 170 : 8},${Math.abs(lum) / 90})`;
      copperCol.ctx.fillRect(0, y, 512, 1);
      const rv = Math.round(56 + (rng() - 0.5) * 24);
      copperRough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      copperRough.ctx.fillRect(0, y, 512, 1);
    }
  }

  // 4. Soil Cutaway 4-Strata Texture (512x512) - mapped vertically onto soil side walls
  const soilCol = makeCanvas(512, 512);
  const soilBump = makeCanvas(512, 512);
  {
    const rng = mulberry32(707);
    const img = soilCol.ctx.createImageData(512, 512);
    const bImg = soilBump.ctx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) {
      const ny = y / 512; // 0 = top (surface), 1 = bottom (-6.2m)
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        const wave = (fbm2D(x * 0.02, ny * 2.0, 3, 808) - 0.5) * 0.045;
        const yw = ny + wave;
        const grain = fbm2D(x * 0.09, y * 0.09, 4, 909);

        let r, g, b;
        if (yw < 0.05) {
          // Turf edge
          r = 75 + (grain - 0.5) * 24;
          g = 106 + (grain - 0.5) * 26;
          b = 55 + (grain - 0.5) * 16;
        } else if (yw < 0.30) {
          // Humus dark brown
          r = 74 + (grain - 0.5) * 26;
          g = 53 + (grain - 0.5) * 20;
          b = 37 + (grain - 0.5) * 14;
        } else if (yw < 0.68) {
          // Ochre clay
          r = 142 + (grain - 0.5) * 32;
          g = 93 + (grain - 0.5) * 24;
          b = 59 + (grain - 0.5) * 18;
        } else {
          // Damp slate-gravel water table
          r = 57 + (grain - 0.5) * 28;
          g = 72 + (grain - 0.5) * 28;
          b = 84 + (grain - 0.5) * 30;
        }
        img.data[idx] = Math.min(255, Math.max(0, r));
        img.data[idx + 1] = Math.min(255, Math.max(0, g));
        img.data[idx + 2] = Math.min(255, Math.max(0, b));
        img.data[idx + 3] = 255;

        const bv = Math.round(128 + (grain - 0.5) * 120);
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    soilCol.ctx.putImageData(img, 0, 0);
    soilBump.ctx.putImageData(bImg, 0, 0);

    // Draw embedded gravel pebbles in lower strata & roots in humus
    for (let i = 0; i < 240; i++) {
      const px = rng() * 512;
      const py = 350 + rng() * 155;
      const rad = 2 + rng() * 5.5;
      soilCol.ctx.fillStyle = rng() > 0.5 ? 'rgba(130,145,155,0.55)' : 'rgba(35,44,52,0.6)';
      soilCol.ctx.beginPath();
      soilCol.ctx.ellipse(px, py, rad * 1.2, rad * 0.8, rng() * Math.PI, 0, Math.PI * 2);
      soilCol.ctx.fill();
    }
  }

  // 5. Grass Lawn (512x512)
  const grassCol = makeCanvas(512, 512);
  {
    const img = grassCol.ctx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        const n = fbm2D(x * 0.04, y * 0.04, 4, 111);
        const blade = fbm2D(x * 0.22, y * 0.22, 2, 112);
        const v = (n - 0.5) * 26 + (blade - 0.5) * 18;
        img.data[idx] = Math.min(255, Math.max(0, 75 + v * 0.7));
        img.data[idx + 1] = Math.min(255, Math.max(0, 108 + v));
        img.data[idx + 2] = Math.min(255, Math.max(0, 54 + v * 0.5));
        img.data[idx + 3] = 255;
      }
    }
    grassCol.ctx.putImageData(img, 0, 0);
  }

  // 6. Soft Radial Glow Sprite (for charge particles, sparks, contact shadow)
  const glowCanvas = makeCanvas(128, 128);
  {
    const g = glowCanvas.ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    glowCanvas.ctx.fillStyle = g;
    glowCanvas.ctx.fillRect(0, 0, 128, 128);
  }

  const shadowCanvas = makeCanvas(256, 256);
  {
    const g = shadowCanvas.ctx.createRadialGradient(128, 128, 24, 128, 128, 124);
    g.addColorStop(0, 'rgba(10,14,20,0.52)');
    g.addColorStop(0.65, 'rgba(10,14,20,0.22)');
    g.addColorStop(1, 'rgba(10,14,20,0)');
    shadowCanvas.ctx.fillStyle = g;
    shadowCanvas.ctx.fillRect(0, 0, 256, 256);
  }

  return {
    roofMap: toTex(roofCol.c, { repeatX: 2, repeatY: 1.5, srgb: true }),
    roofBump: toTex(roofBump.c, { repeatX: 2, repeatY: 1.5, srgb: false }),
    roofRough: toTex(roofRough.c, { repeatX: 2, repeatY: 1.5, srgb: false }),

    plasterMap: toTex(plasterCol.c, { repeatX: 2, repeatY: 2, srgb: true }),
    plasterRough: toTex(plasterRough.c, { repeatX: 2, repeatY: 2, srgb: false }),

    copperMap: toTex(copperCol.c, { repeatX: 1, repeatY: 3, srgb: true }),
    copperRough: toTex(copperRough.c, { repeatX: 1, repeatY: 3, srgb: false }),

    soilMap: toTex(soilCol.c, { repeatX: 2, repeatY: 1, srgb: true }),
    soilBump: toTex(soilBump.c, { repeatX: 2, repeatY: 1, srgb: false }),

    grassMap: toTex(grassCol.c, { repeatX: 3, repeatY: 3, srgb: true }),

    glowSprite: toTex(glowCanvas.c, { srgb: true }),
    contactShadow: toTex(shadowCanvas.c, { srgb: true }),
  };
}
