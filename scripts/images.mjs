import { mkdir, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { photos } from '../src/photos.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const originals = resolve(root, 'assets/originais');
const files = await readdir(originals);
let originalBytes = 0;
let optimizedBytes = 0;
for (const [index, photo] of photos.entries()) {
  const number = String(index + 1).padStart(2, '0');
  const matches = files.filter(name => new RegExp('^Foto ' + number + '(?![0-9]).+\\.(png|jpe?g|webp|avif)$', 'i').test(name));
  if (matches.length !== 1) throw new Error('Foto ' + number + ': esperado um original, encontrados ' + matches.length);
  const source = resolve(originals, matches[0]);
  originalBytes += (await stat(source)).size;
  const directory = resolve(root, 'public/images', photo.folder);
  await mkdir(directory, { recursive: true });
  for (const width of photo.widths) {
    const result = await sharp(source).rotate().resize({ width, withoutEnlargement: true })
      .webp({ quality: 84, effort: 5 }).toFile(resolve(directory, photo.name + '-' + width + '.webp'));
    optimizedBytes += result.size;
  }
}
console.log(photos.length + ' originais | ' + (originalBytes / 1e6).toFixed(2) + ' MB → ' + (optimizedBytes / 1e6).toFixed(2) + ' MB em WebP');

