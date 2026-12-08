#!/usr/bin/env node
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawn } from 'node:child_process';
import { loadPlaywright, openFilmPage, parseSize, startServer } from '../tools/cinecode/_page.mjs';

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const next = argv[i + 1];
      const isBool = !next || next.startsWith('--');
      flags[k] = isBool ? true : next;
      if (!isBool) i++;
    }
  }
  return flags;
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const filmDir = path.resolve(flags.dir || '.');
  const start = Number(flags.start ?? 0);
  const end = Number(flags.end ?? 1);
  const fps = Number(flags.fps || 24);
  const outPath = path.resolve(flags.out || 'out/chunk.mp4');
  const { width, height } = parseSize(flags.size || '720x1280');
  const angle = flags.angle || 'swiftshader';
  const crf = String(flags.crf ?? 22);
  const preset = String(flags.preset || 'fast');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const playwright = loadPlaywright(filmDir);
  const srv = await startServer(filmDir);
  const ctx = await openFilmPage(playwright, srv.url, { width, height, angle });
  const cdp = await ctx.page.context().newCDPSession(ctx.page);

  const ff = spawn(
    'ffmpeg',
    [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', preset, '-crf', crf,
      '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-movflags', '+faststart',
      outPath,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  let ffErr = null;
  const closed = new Promise((resolve) => {
    ff.on('error', (e) => { ffErr = e; resolve(-1); });
    ff.on('close', resolve);
  });
  ff.stdin.on('error', () => { ffErr ??= new Error('ffmpeg stdin closed early'); });

  const t0 = Date.now();
  try {
    for (let f = start; f < end && !ffErr; f++) {
      await ctx.page.evaluate(async (sec) => { await window.render(sec); }, f / fps);
      if (ctx.getFatal()) throw ctx.getFatal();

      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94,
        fromSurface: true,
        optimizeForSpeed: true,
      });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) {
        await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), closed]);
      }
      if ((f - start) % 48 === 0 || f === end - 1) {
        const lost = await ctx.glLost();
        if (lost) throw new Error(`WebGL context lost (${lost}) at frame ${f}`);
        console.log(`[chunk ${start}..${end}] frame ${f - start + 1}/${end - start} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      }
    }
  } finally {
    ff.stdin.end();
    const code = await closed;
    await ctx.close();
    await srv.close();
    if (ffErr) throw ffErr;
    if (code !== 0) throw new Error(`ffmpeg exited ${code}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
