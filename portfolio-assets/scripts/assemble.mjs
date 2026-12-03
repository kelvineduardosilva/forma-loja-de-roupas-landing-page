import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = fileURLToPath(new URL('.', import.meta.url));
const { values } = parseArgs({ options: {
  config: { type: 'string', default: join(here, 'forma.json') },
  name: { type: 'string' }, out: { type: 'string' },
  mode: { type: 'string', default: 'build' },
  ffmpeg: { type: 'string', default: process.env.FFMPEG_PATH ?? 'ffmpeg' },
} });
const config = JSON.parse(await readFile(values.config, 'utf8'));
const name = values.name ?? config.name;
const out = resolve(values.out ?? join(here, '..'));
const work = join(out, '.work');
const archive = join(out, 'archive', 'home');
const fps = config.fps ?? 30;
const ffmpeg = /[\\/]/.test(values.ffmpeg) ? resolve(values.ffmpeg) : values.ffmpeg;
assert(/^[\w-]+$/.test(name) && ['build', 'publish'].includes(values.mode));

const files = ['desktop', 'mobile'].map(device => ({
  folder: 'videos', base: `${name}-${device}`, candidate: `${name}-${device}-full.mp4`,
  width: config[device].width * config[device].videoScale,
  height: config[device].height * config[device].videoScale,
  device,
}));
files.push({ folder: 'animations', base: `${name}-showcase-animated`, candidate: `${name}-showcase-full.mp4`, width: 2560, height: 1440 });

async function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ['-hide_banner', '-nostdin', ...args], { cwd: work, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', data => { stderr += data; });
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve(stderr) : reject(new Error(stderr)));
  });
}

async function existing(...paths) {
  for (const path of paths) {
    try {
      await access(path);
      return path;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error(`Arquivo ausente: ${paths.at(-1)}`);
}

async function verify(filename, file) {
  const output = await run(['-nostats', '-i', filename, '-vf', 'blackdetect=d=0.03:pix_th=0.04:pic_th=0.98,vfrdet', '-f', 'null', '-']);
  const stream = output.split('\n').find(line => /Stream #0:0.*Video: h264/.test(line));
  assert(stream?.includes(`${file.width}x${file.height} [SAR 1:1`) && stream.includes(`${fps} fps`), `${filename}: resolução, SAR, codec ou FPS divergente`);
  assert(!/Stream #\S+.*Audio:/.test(output), `${filename}: faixa de áudio`);
  assert(!output.includes('black_start:'), `${filename}: quadro preto`);
  assert(/VFR:0\.000000 \(0\/\d+\)/.test(output), `${filename}: timestamps variáveis`);
  const frames = Number(output.match(/frame=\s*(\d+).*Lsize=/)?.[1]);
  assert(Number.isInteger(frames) && frames > 0, `Total de quadros desconhecido: ${filename}`);
  console.log(`${filename} · ${file.width} × ${file.height} · ${fps} FPS constantes · ${frames} quadros · ${(frames / fps).toFixed(2)} s`);
  return frames;
}

async function assemble(file) {
  const home = await existing(join(archive, file.folder, `${file.base}.mp4`), join(out, file.folder, `${file.base}.mp4`));
  const shop = join(work, `${file.base}-shop.mp4`);
  const [homeFrames, shopFrames] = await Promise.all([verify(home, file), verify(shop, file)]);
  const manifest = `${file.base}-concat.txt`;
  const quote = filename => `'${filename.replaceAll('\\', '/').replaceAll("'", "'\\''")}'`;
  await writeFile(join(work, manifest), `file ${quote(home)}\nduration ${(homeFrames / fps).toFixed(9)}\nfile ${quote(shop)}\n`);
  try {
    await run(['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', manifest, '-map', '0:v:0', '-c', 'copy', '-movflags', '+faststart', file.candidate]);
  } finally {
    await rm(join(work, manifest), { force: true });
  }
  const frames = await verify(file.candidate, file);
  assert.equal(frames, homeFrames + shopFrames);
}

await mkdir(work, { recursive: true });
if (values.mode === 'build') {
  for (const file of files.filter(file => file.device)) await assemble(file);
} else {
  for (const file of files) await verify(file.candidate, file);
  for (const file of files) {
    const previous = join(out, file.folder, `${file.base}.mp4`);
    const backupDir = join(archive, file.folder);
    await mkdir(backupDir, { recursive: true });
    try {
      await copyFile(previous, join(backupDir, `${file.base}.mp4`), constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  for (const file of files) {
    await rename(join(work, file.candidate), join(out, file.folder, `${file.base}.mp4`));
  }
}
