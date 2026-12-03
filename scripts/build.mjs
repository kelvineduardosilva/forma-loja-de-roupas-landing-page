import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
await build({ root });
await build({
  root,
  configFile: false,
  publicDir: false,
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist/portable',
    emptyOutDir: true,
    lib: {
      entry: 'src/main.js',
      name: 'Forma',
      formats: ['iife'],
      fileName: () => 'forma.js',
      cssFileName: 'forma',
    },
  },
});

const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const portable = source
  .replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n  <meta name="forma-file-assets" content="./">')
  .replace('href="./public/favicon-forma.png"', 'href="./favicon-forma.png"')
  .replaceAll('%BASE_URL%', './')
  .replace('<!-- forma-entry -->', '');
await writeFile(new URL('../dist/abrir.html', import.meta.url), portable);
