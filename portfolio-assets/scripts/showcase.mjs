import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { shopShots } from './store-tour.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const { values } = parseArgs({ options: {
  config: { type: 'string', default: join(here, 'forma.json') },
  name: { type: 'string' }, out: { type: 'string' },
  ffmpeg: { type: 'string', default: process.env.FFMPEG_PATH ?? 'ffmpeg' },
  browser: { type: 'string', default: process.env.CHROMIUM_PATH },
  mode: { type: 'string', default: 'all' },
  extension: { type: 'boolean', default: false },
} });
const config = JSON.parse(await readFile(values.config, 'utf8'));
const name = values.name ?? config.name;
const out = resolve(values.out ?? join(here, '..'));
const fps = config.fps ?? 30;
const { hold = 3, fade = 0.6, background = '#e8e3dc' } = config.showcase ?? {};
const canvas = { width: 2560, height: 1440 };
const number = index => String(index).padStart(2, '0');
const pairs = [];
const individual = [];
const count = { desktop: 0, mobile: 0 };
for (const shot of config.screenshots) {
  if (shot.desktop) count.desktop++;
  if (shot.mobile) count.mobile++;
  if (shot.desktop && shot.mobile) pairs.push({ id: shot.id, number: number(pairs.length + 1), captures: { ...count } });
  else if (shot.desktop || shot.mobile) {
    const device = shot.desktop ? 'desktop' : 'mobile';
    individual.push({ device, index: count[device] });
  }
}
const originalPairs = pairs.length;
if (values.extension) {
  const added = shopShots.map(shot => {
    if (!shot.desktop) count.desktop++;
    count.mobile++;
    return { id: shot.id, companion: shot.desktop, captures: { ...count } };
  });
  for (const pair of added) {
    if (pair.companion) pair.captures.desktop = added.find(candidate => candidate.id === pair.companion).captures.desktop;
    pairs.push({ ...pair, number: number(pairs.length + 1) });
  }
}
assert(/^[\w-]+$/.test(name) && ['all', 'stills', 'video'].includes(values.mode));
assert(pairs.length > 1 && hold > 0 && fade > 0 && Number.isInteger(fps) && fps > 0);
const holdFrames = Math.round(hold * fps);
const fadeFrames = Math.round(fade * fps);
assert(holdFrames > 0 && fadeFrames > 0);

function original(device, index) {
  return join(out, 'screenshots', device, `${name}-${device}-${number(index)}${index === 1 ? '-hero' : ''}.png`);
}

const mockup = pair => join(out, 'mockups', `${name}-showcase-${pair.number}.png`);

async function render() {
  await mkdir(join(out, 'mockups'), { recursive: true });
  const browser = await chromium.launch({
    ...(values.browser ? { executablePath: values.browser } : { channel: 'chrome' }),
    args: ['--force-color-profile=srgb'],
  });
  try {
    const page = await browser.newPage({ viewport: canvas, deviceScaleFactor: 1 });
    await page.setContent(await readFile(join(here, 'devices.html'), 'utf8'));
    const ratio = device => config[device].width / config[device].height;
    const monitorWidth = Math.min(1752, 995 * ratio('desktop') + 24);
    const phoneWidth = Math.min(408, 856 * ratio('mobile') + 18);
    const drawn = { desktop: new Set(), mobile: new Set() };

    async function prepare(captures) {
      const files = await Promise.all(Object.entries(captures).map(async ([device, index]) => {
        const path = original(device, index);
        const { width, height } = await sharp(path).metadata();
        assert.equal(width * config[device].height, height * config[device].width, `Proporção de ${path}`);
        return [device, `data:image/png;base64,${(await readFile(path)).toString('base64')}`];
      }));
      await page.evaluate(async ({ files, monitorWidth, phoneWidth }) => {
        document.documentElement.style.setProperty('--monitor-width', `${monitorWidth}px`);
        document.documentElement.style.setProperty('--phone-width', `${phoneWidth}px`);
        for (const node of document.querySelectorAll('.monitor, .phone')) node.style.visibility = '';
        await Promise.all(files.map(async ([device, source]) => {
          const image = document.getElementById(device);
          image.src = source;
          await image.decode();
        }));
      }, { files, monitorWidth, phoneWidth });
    }

    async function isolate(device, index) {
      if (drawn[device].has(index)) return;
      const directory = device === 'desktop' ? 'monitor' : 'smartphone';
      const clip = await page.evaluate(device => {
        const monitor = document.querySelector('.monitor');
        const phone = document.querySelector('.phone');
        monitor.style.visibility = device === 'desktop' ? '' : 'hidden';
        phone.style.visibility = device === 'mobile' ? '' : 'hidden';
        const { left, right, top, bottom } = (device === 'desktop' ? monitor : phone).getBoundingClientRect();
        const margin = 86;
        const x = Math.max(0, Math.floor(left - margin));
        const y = Math.max(0, Math.floor(top - margin));
        return {
          x, y,
          width: Math.min(innerWidth, Math.ceil(right + margin)) - x,
          height: Math.min(innerHeight, Math.ceil(bottom + margin)) - y,
        };
      }, device);
      const filename = join(out, 'mockups', directory, `${name}-${directory}-${number(index)}.png`);
      await page.screenshot({ path: filename, omitBackground: true, type: 'png', clip });
      drawn[device].add(index);
    }

    if (values.extension) {
      await Promise.all(['monitor', 'smartphone'].map(directory => mkdir(join(out, 'mockups', directory), { recursive: true })));
    }
    for (const [index, pair] of pairs.entries()) {
      await prepare(pair.captures);
      if (!values.extension || index >= originalPairs) {
        await page.screenshot({ path: mockup(pair), omitBackground: true, type: 'png' });
        console.log(`PNG ${pair.id} · ${mockup(pair)}`);
      }
      if (values.extension) {
        for (const [device, index] of Object.entries(pair.captures)) await isolate(device, index);
      }
    }
    if (values.extension) {
      for (const { device, index } of individual) {
        await prepare({ [device]: index });
        await isolate(device, index);
      }
      console.log(`PNGs individuais: ${drawn.desktop.size} monitores e ${drawn.mobile.size} smartphones.`);
    }
  } finally {
    await browser.close();
  }
}

function ffmpeg(args, cwd) {
  return new Promise((resolve, reject) => {
    const exe = values.ffmpeg === 'ffmpeg' ? 'ffmpeg' : filePath(values.ffmpeg);
    const process = spawn(exe, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd, stdio: 'inherit' });
    process.once('error', reject);
    process.once('close', code => code === 0 ? resolve() : reject(new Error(`FFmpeg encerrou com código ${code}`)));
  });
}

const filePath = path => /[\\/]/.test(path) ? resolve(path) : path;

async function animate() {
  const workRoot = join(out, '.work');
  const directory = values.extension ? workRoot : join(out, 'animations');
  await mkdir(directory, { recursive: true });
  await mkdir(workRoot, { recursive: true });
  const work = await mkdtemp(join(workRoot, 'showcase-'));
  const pending = join(directory, `.${name}-showcase-${process.pid}.mp4`);
  try {
    for (const pair of pairs) await sharp(mockup(pair)).flatten({ background }).png().toFile(join(work, `${pair.number}.png`));
    const segments = [];
    for (const [index, from] of pairs.entries()) {
      const to = pairs[(index + 1) % pairs.length];
      const segment = `${from.number}.mp4`;
      const fadeFilter = `[0:v][1:v]xfade=transition=fade:offset=${holdFrames / fps}:duration=${fadeFrames / fps},scale=out_color_matrix=bt709,format=yuv420p,setsar=1`;
      await ffmpeg([
        '-filter_complex_threads', '2', '-framerate', String(fps), '-loop', '1', '-i', `${from.number}.png`,
        '-framerate', String(fps), '-loop', '1', '-i', `${to.number}.png`, '-filter_complex', fadeFilter,
        '-frames:v', String(holdFrames + fadeFrames), '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '15',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', segment,
      ], work);
      segments.push(`file '${segment}'`);
      console.log(`Fade ${from.id} → ${to.id}`);
    }
    await writeFile(join(work, 'concat.txt'), segments.join('\n') + '\n');
    await ffmpeg(['-f', 'concat', '-safe', '1', '-i', 'concat.txt', '-c', 'copy', '-movflags', '+faststart', pending], work);
    const filename = `${name}-showcase-${values.extension ? 'full' : 'animated'}.mp4`;
    await rename(pending, join(directory, filename));
    console.log(`MP4: ${pairs.length * (holdFrames + fadeFrames)} quadros · ${pairs.length * (holdFrames + fadeFrames) / fps} s`);
  } finally {
    await rm(pending, { force: true });
    for (const file of ['concat.txt', ...pairs.flatMap(pair => [`${pair.number}.png`, `${pair.number}.mp4`])]) {
      await rm(join(work, file), { force: true });
    }
    await rmdir(work);
  }
}

if (values.mode !== 'video') await render();
if (values.mode !== 'stills') await animate();
