import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { clamp, smoothstep } from './prng.js';
import { ANCHORS } from './assets/lightningSystem.js';

export function parseVtt(vttText) {
  const cues = [];
  const blocks = vttText.replace(/\r/g, '').split(/\n\n+/);
  const toSec = (s) => {
    const m = s.match(/(\d+):(\d+):(\d+\.\d+)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  };
  for (const b of blocks) {
    const lines = b.trim().split('\n');
    const timeLine = lines.find((l) => l.includes('-->'));
    if (!timeLine) continue;
    const [a, c] = timeLine.split('-->').map((x) => toSec(x.trim()));
    const text = lines.slice(lines.indexOf(timeLine) + 1).join(' ').trim();
    if (text) cues.push({ start: a, end: c, text });
  }
  return cues;
}

const _proj = new THREE.Vector3();

function projectToScreen(worldPos, camera, w, h) {
  _proj.copy(worldPos).project(camera);
  if (_proj.z > 1) return null;
  return {
    x: (_proj.x * 0.5 + 0.5) * w,
    y: (-_proj.y * 0.5 + 0.5) * h,
  };
}

function drawCallout(ctx, pt, dx, dy, label, sub, alpha, accentColor) {
  if (!pt || alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);

  const alignRight = dx < 0;
  const minX = alignRight ? 230 : 24;
  const maxX = alignRight ? 720 - 24 : 720 - 230;
  const ex = clamp(pt.x + dx, minX, maxX);
  const ey = clamp(pt.y + dy, 48, 1080);
  const elbowX = ex + (alignRight ? -18 : 18);

  // Thin 1.5px leader line + dot
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pt.x, pt.y);
  ctx.lineTo(ex, ey);
  ctx.lineTo(elbowX, ey);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.shadowColor = 'rgba(10, 14, 22, 0.88)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = PALETTE.typePrimary;
  ctx.fillText(label, elbowX + (alignRight ? -6 : 6), ey - 3);

  if (sub) {
    ctx.textBaseline = 'top';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillStyle = accentColor;
    ctx.fillText(sub, elbowX + (alignRight ? -6 : 6), ey + 2);
  }
  ctx.restore();
}

export function createOverlay(canvas, cues) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  return {
    render(t, camera) {
      ctx.clearRect(0, 0, W, H);

      // 1. Opening Title (S1: 0.6s .. 5.8s)
      if (t >= 0.5 && t <= 6.2) {
        const a = smoothstep(0.5, 1.3, t) * (1 - smoothstep(5.0, 6.0, t));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(10, 16, 26, 0.72)';
        ctx.shadowBlur = 16;

        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.fillStyle = PALETTE.negCharge;
        ctx.fillText('FISIKA ARSITEKTUR • PENANGKAL PETIR', W / 2, 114);

        ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = PALETTE.typePrimary;
        ctx.fillText('CARA KERJA', W / 2, 160);
        ctx.fillText('PENANGKAL PETIR', W / 2, 202);
        ctx.restore();
      }

      // 2. 3D-to-2D Projected Callouts
      // Finial Tembaga (S3 & S9)
      const aFinial =
        smoothstep(34.8, 35.6, t) * (1 - smoothstep(38.8, 39.4, t)) +
        smoothstep(97.5, 98.3, t) * (1 - smoothstep(104.5, 105.5, t));
      if (aFinial > 0.02) {
        drawCallout(
          ctx,
          projectToScreen(ANCHORS.tip, camera, W, H),
          58,
          -92,
          'FINIAL TEMBAGA',
          'TITIK KONSENTRASI MEDAN (+)',
          aFinial,
          PALETTE.posCharge
        );
      }

      // Konduktor Penyalur & Interior Aman (S6 & S9)
      const isS9 = t >= 93.6;
      const aCond =
        smoothstep(65.5, 66.3, t) * (1 - smoothstep(71.5, 72.3, t)) +
        smoothstep(99.2, 100.0, t) * (1 - smoothstep(104.5, 105.5, t));
      if (aCond > 0.02) {
        drawCallout(
          ctx,
          projectToScreen(ANCHORS.conductor, camera, W, H),
          isS9 ? 46 : -85,
          isS9 ? -38 : -50,
          'KONDUKTOR PENYALUR',
          'HAMBATAN SANGAT RENDAH',
          aCond,
          PALETTE.negCharge
        );
      }

      const aSafe = smoothstep(72.0, 72.8, t) * (1 - smoothstep(77.5, 78.3, t));
      if (aSafe > 0.02) {
        drawCallout(
          ctx,
          projectToScreen(ANCHORS.interior, camera, W, H),
          -70,
          -75,
          'INTERIOR AMAN',
          'ARUS TIDAK MASUK RUMAH',
          aSafe,
          PALETTE.interiorLamp
        );
      }

      // Bak Kontrol & Batang Arde (S7 & S9)
      const aPit = smoothstep(79.2, 79.8, t) * (1 - smoothstep(82.4, 83.0, t));
      if (aPit > 0.02) {
        drawCallout(
          ctx,
          projectToScreen(ANCHORS.pit, camera, W, H),
          -95,
          -42,
          'BAK KONTROL',
          'KLEM UJI GROUNDING',
          aPit,
          PALETTE.copper
        );
      }

      const aRod =
        smoothstep(81.5, 82.2, t) * (1 - smoothstep(88.0, 88.8, t)) +
        smoothstep(101.0, 101.8, t) * (1 - smoothstep(104.5, 105.5, t));
      if (aRod > 0.02) {
        drawCallout(
          ctx,
          projectToScreen(ANCHORS.rod, camera, W, H),
          -95,
          -34,
          'BATANG ARDE',
          'DISIPASI KE TANAH LEMBAP',
          aRod,
          '#74F0C8'
        );
      }

      // 3. Clean Floating Subtitles (lower safe zone, no full-width dark bar)
      const activeCue = cues.find((c) => t >= c.start && t <= c.end);
      if (activeCue) {
        ctx.save();
        ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Word-wrap max width 620px
        const words = activeCue.text.split(/\s+/);
        const lines = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (ctx.measureText(test).width > 610 && cur) {
            lines.push(cur);
            cur = w;
          } else {
            cur = test;
          }
        }
        if (cur) lines.push(cur);

        const lineH = 34;
        const baseY = H - 118 - (lines.length - 1) * lineH * 0.5;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(12, 18, 28, 0.88)';
        ctx.shadowColor = 'rgba(8, 12, 20, 0.9)';
        ctx.shadowBlur = 10;

        lines.forEach((line, idx) => {
          const ly = baseY + idx * lineH;
          ctx.strokeText(line, W / 2, ly);
          ctx.fillStyle = PALETTE.typePrimary;
          ctx.fillText(line, W / 2, ly);
        });
        ctx.restore();
      }
    },
  };
}
