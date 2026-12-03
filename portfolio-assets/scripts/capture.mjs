import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, devices } from 'playwright-core';
import sharp from 'sharp';
import { shopShots, shopTour } from './store-tour.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const { values } = parseArgs({ options: {
  config: { type: 'string', default: join(here, 'forma.json') },
  url: { type: 'string' }, name: { type: 'string' }, out: { type: 'string' },
  mode: { type: 'string', default: 'all' }, device: { type: 'string', default: 'all' },
  shot: { type: 'string', multiple: true },
  ffmpeg: { type: 'string', default: process.env.FFMPEG_PATH ?? 'ffmpeg' },
  browser: { type: 'string', default: process.env.CHROMIUM_PATH },
} });
const config = JSON.parse(await readFile(values.config, 'utf8'));
const url = new URL(values.url ?? config.url).href;
const name = values.name ?? config.name;
const out = resolve(values.out ?? join(here, '..'));
const fps = config.fps ?? 30;
const stages = ['inspect', 'screenshots', 'videos', 'all', 'shop-stills', 'shop-video'];
assert(stages.includes(values.mode), `Modo disponível: ${stages.join(', ')}`);
assert(['desktop', 'mobile', 'all'].includes(values.device));
assert(!values.shot || values.mode === 'screenshots', '--shot requer --mode screenshots');
for (const id of values.shot ?? []) assert(config.screenshots.some(shot => shot.id === id), `Captura desconhecida: ${id}`);
assert(/^[\w-]+$/.test(name) && Number.isInteger(fps) && fps > 0);
for (const device of ['desktop', 'mobile']) {
  const { width, height, screenshotScale, videoScale, speed } = config[device];
  assert([width, height].every(value => Number.isInteger(value) && value > 0), `Viewport inválido: ${device}`);
  assert([screenshotScale, videoScale, speed].every(value => Number.isFinite(value) && value > 0), `Escala ou velocidade inválida: ${device}`);
}

const browser = await chromium.launch({
  ...(values.browser ? { executablePath: values.browser } : { channel: 'chrome' }),
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});

function observe(page) {
  const errors = new Set();
  const external = new Set();
  const map = new Set();
  page.on('pageerror', error => errors.add(error.message));
  page.on('requestfailed', request => {
    const error = request.failure()?.errorText;
    if (error === 'net::ERR_ABORTED') return;
    const target = new URL(request.url());
    (target.origin === new URL(url).origin ? errors : external).add(`${target.host}${target.pathname} ${error}`);
  });
  page.on('response', response => {
    const target = new URL(response.url());
    if (response.status() >= 400 && target.origin === new URL(url).origin) errors.add(`${target.pathname} HTTP ${response.status()}`);
    if (target.hostname === 'maps.google.com' && target.pathname === '/maps') map.add(response.status());
  });
  return () => {
    console.log(JSON.stringify({ map: [...map], external: [...external].slice(0, 8), errors: [...errors] }));
    assert.equal(errors.size, 0, 'Erros de navegação ou recursos locais');
  };
}

async function newCapture(device, scale) {
  const { width, height } = config[device];
  const mobile = device === 'mobile';
  const { defaultBrowserType, ...emulation } = devices['iPhone 13'];
  const context = await browser.newContext({
    ...(mobile ? emulation : {}),
    viewport: { width, height }, screen: { width, height }, deviceScaleFactor: scale,
    locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const report = observe(page);
  // The clock starts before GSAP registers its ticker. FFmpeg receives one image per step.
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 1000);
  return { page, context, report, device, width, height };
}

async function assets(page) {
  const result = await page.evaluate(async (fontNames) => {
    // Warm native lazy resources without changing their layout or the selected sources.
    for (const resource of document.querySelectorAll('img[loading="lazy"], iframe[loading="lazy"]')) resource.loading = 'eager';
    const visibleImages = [...document.images].filter(image => image.hasAttribute('src') && image.getClientRects().length);
    const [, ...images] = await Promise.allSettled([document.fonts.ready, ...visibleImages.map(image => image.decode())]);
    const loaded = [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replaceAll('"', ''));
    return { missingFonts: fontNames.filter(font => !loaded.includes(font)), badImages: images.flatMap((image, i) => image.status === 'rejected' ? [visibleImages[i].currentSrc] : []), count: visibleImages.length, loaded };
  }, config.fonts ?? []);
  assert.deepEqual(result.missingFonts, [], 'Fontes esperadas');
  assert.deepEqual(result.badImages, [], 'Imagens com falha de decodificação');
  return result;
}

async function readyHome(page) {
  await page.locator(config.ready ?? 'main').first().waitFor({ state: 'attached' });
  return assets(page);
}

async function open(capture) {
  const { page } = capture;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const loaded = await readyHome(page);
  const metrics = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio }));
  assert.equal(metrics.width, capture.width);
  assert.equal(metrics.height, capture.height);
  console.log(`${capture.device}: ${JSON.stringify({ ...metrics, fonts: loaded.loaded, images: loaded.count })}`);
}

async function measure(page, target) {
  return page.evaluate(({ target, nav }) => {
    if (target.top) return 0;
    const limit = document.documentElement.scrollHeight - innerHeight;
    if (target.bottom) return limit;
    const root = document.querySelector(target.selector ?? '.editorial');
    if (!root) throw new Error(`Seção não encontrada: ${target.selector}`);
    const top = root.getBoundingClientRect().top + scrollY;
    if (target.editorial != null) {
      const stage = root.querySelector('.editorial-stage');
      const distance = root.offsetHeight - stage.offsetHeight;
      if (distance <= 0) throw new Error('Editorial sem distância de rolagem');
      return Math.round(top - document.querySelector(nav).offsetHeight + distance * target.editorial);
    }
    return Math.max(0, Math.min(limit, Math.round(top - innerHeight * (target.at ?? 0.15))));
  }, { target, nav: config.nav });
}

async function scroll(page, y) {
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), y);
}

async function settle(page, seconds) {
  // The real compositor still delivers native IntersectionObserver and scroll callbacks.
  await page.waitForTimeout(65);
  await page.clock.runFor(Math.round(seconds * 1000));
  await page.waitForTimeout(65);
}

async function revealState(page) {
  if (!config.stillReveals) return [];
  return page.evaluate(selector => [...document.querySelectorAll(selector)].flatMap(node => {
    const { top, bottom } = node.getBoundingClientRect();
    if (top >= innerHeight || bottom <= 0) return [];
    const { opacity, clipPath, transform } = node.style;
    if (opacity || clipPath || transform) return [node.className || node.localName];
    return [];
  }), config.stillReveals);
}

async function saveStill(page, path, label) {
  let image;
  let pending;
  for (let attempt = 0; attempt < 4; attempt++) {
    image = await page.screenshot({ type: 'png', scale: 'device' });
    pending = await revealState(page);
    if (pending.length === 0) break;
    await settle(page, 1.15);
  }
  assert.deepEqual(pending, [], `Animações de entrada ainda ativas: ${label}`);
  await writeFile(path, image);
}

async function stills(capture) {
  const { page, device } = capture;
  const directory = join(out, 'screenshots', device);
  await mkdir(directory, { recursive: true });
  await settle(page, config.heroSettle ?? 2.5);
  for (const [index, shot] of config.screenshots.filter(shot => shot[device]).entries()) {
    if (values.shot && !values.shot.includes(shot.id)) continue;
    const target = shot[device];
    const y = await measure(page, target);
    if (!target.top) {
      await scroll(page, y);
      // Force a compositor frame so the native observer can start its entrance timelines.
      await page.screenshot({ type: 'jpeg', quality: 35, scale: 'css' });
      await settle(page, 1.45);
    }
    const path = join(directory, `${name}-${device}-${String(index + 1).padStart(2, '0')}${index === 0 ? '-hero' : ''}.png`);
    await saveStill(page, path, shot.id);
    console.log(`PNG ${shot.id} @ ${y} · ${path}`);
  }
}

async function click(page, selector) {
  const element = page.locator(selector).first();
  await element.evaluate(node => {
    if (!node.getClientRects().length || node.closest('[inert]') || node.disabled) throw new Error(`Controle indisponível: ${node.outerHTML}`);
    node.click();
  });
}

function startEncoder(filename) {
  const child = spawn(values.ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-c:v', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16',
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,setsar=1', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', filename,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', code => code === 0 ? resolve() : reject(new Error(`FFmpeg encerrou com código ${code}`)));
  });
  done.catch(() => {});
  child.stdin.on('error', () => {});
  return { child, done };
}

async function shopStills(capture) {
  const { page, device } = capture;
  const directory = join(out, 'screenshots', device);
  await mkdir(directory, { recursive: true });
  const applicable = shopShots.filter(shot => device === 'mobile' || !shot.desktop);
  const prefix = config.screenshots.filter(shot => shot[device]).length;
  await scroll(page, await measure(page, { bottom: true }));
  await settle(page, 1.5);
  await shopTour(capture, {
    click, assets, hold: async () => {},
    move: async target => scroll(page, await measure(page, target)),
    shot: async record => {
      await page.screenshot({ type: 'jpeg', quality: 35, scale: 'css' });
      await settle(page, 1.5);
      if (await page.locator('dialog[open]').count()) await page.waitForTimeout(350);
      const number = prefix + applicable.indexOf(record) + 1;
      const filename = `${name}-${device}-${String(number).padStart(2, '0')}.png`;
      await saveStill(page, join(directory, filename), record.label);
      console.log(`PNG ${filename} · ${record.label}`);
    },
  });
}

async function navigation(capture, shop = false) {
  const { page, device, width, height } = capture;
  const scale = config[device].videoScale;
  assert.equal((width * scale) % 2 + (height * scale) % 2, 0, 'O H.264 4:2:0 requer dimensões pares');
  const directory = join(out, shop ? '.work' : 'videos');
  await mkdir(directory, { recursive: true });
  const filename = join(directory, `${name}-${device}${shop ? '-shop' : ''}.mp4`);
  const pending = join(directory, `.${name}-${device}-${process.pid}.mp4`);
  const { child, done } = startEncoder(pending);
  let index = 0;
  let y = 0;

  async function frame() {
    const time = Math.round(index * 1000 / fps);
    const next = Math.round((index + 1) * 1000 / fps);
    await page.clock.runFor(next - time);
    await page.evaluate(time => {
      // Native CSS transitions use the compositor clock. Sample their real keyframes at the same fixed rate.
      window.portfolioTransitions ??= new WeakMap();
      for (const animation of document.getAnimations()) {
        if (!window.portfolioTransitions.has(animation)) {
          animation.pause();
          window.portfolioTransitions.set(animation, time);
        }
        const end = animation.effect.getComputedTiming().endTime;
        const elapsed = time - window.portfolioTransitions.get(animation);
        if (elapsed >= end && animation.playState === 'finished') continue;
        animation.currentTime = Math.min(end, elapsed);
        if (elapsed >= end) animation.finish();
      }
    }, time);
    const image = await page.screenshot({ type: 'jpeg', quality: 98, scale: 'device' });
    if (index === 0) {
      const metadata = await sharp(image).metadata();
      assert.deepEqual([metadata.width, metadata.height], [width * scale, height * scale], 'Resolução nativa de cada quadro');
    }
    await new Promise((resolve, reject) => child.stdin.write(image, error => error ? reject(error) : resolve()));
    index++;
  }

  async function hold(seconds) {
    for (let frames = Math.round(seconds * fps); frames > 0; frames--) await frame();
  }

  async function move(to) {
    const start = await page.evaluate(() => scrollY);
    y = start;
    const distance = to - start;
    if (distance === 0) return;
    const cruise = Math.abs(distance) / config[device].speed;
    const ramp = Math.min(.58, cruise / 1.8);
    const duration = cruise + ramp;
    const frames = Math.max(1, Math.ceil(fps * duration));
    // Integrate a cosine speed ramp with a constant-speed middle for long sections.
    const gain = (t) => (t - ramp / Math.PI * Math.sin(Math.PI * t / ramp)) / 2;
    for (let i = 1; i <= frames; i++) {
      const t = duration * i / frames;
      const travelled = t < ramp ? gain(t) : t > duration - ramp ? cruise - gain(duration - t) : t - ramp / 2;
      const next = Math.round(start + distance * travelled / cruise);
      if (next !== y) await scroll(page, next);
      y = next;
      await frame();
    }
  }

  async function productTour(product) {
    const returnTo = page.url();
    const returnY = y;
    await click(page, product.link);
    await page.locator(product.ready).waitFor();
    await assets(page);
    assert(await page.locator(product.photo).evaluate(image => image.naturalWidth > 0));
    y = 0;
    await hold(device === 'mobile' ? 1.25 : 1.35);
    const checkbox = page.locator(product.accordion).first();
    const panel = checkbox.locator('..');
    await move(await measure(page, { selector: product.accordion, at: device === 'mobile' ? .38 : .62 }));
    await hold(.55);
    await click(page, product.accordion);
    assert.equal(await panel.getAttribute('open'), '');
    await hold(2.65);
    await click(page, product.accordion);
    assert.equal(await panel.getAttribute('open'), null);
    await hold(.75);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    assert.equal(page.url(), returnTo);
    await readyHome(page);
    await scroll(page, returnY);
    await settle(page, 1.55);
    y = await page.evaluate(() => scrollY);
    await hold(.48);
  }

  try {
    if (shop) {
      await scroll(page, await measure(page, { bottom: true }));
      await settle(page, 1.6);
      await shopTour(capture, {
        click, assets, hold,
        move: async target => move(await measure(page, target)),
        shot: async record => console.log(`${device} ${(index / fps).toFixed(2)} s · ${record.label}`),
      });
    } else {
      await settle(page, .35);
      for (const step of config.tour) {
        if (step.device && step.device !== device) continue;
        console.log(`${device} ${String((index / fps).toFixed(2)).padStart(5)} s · ${step.label}`);
        if (step.product) await productTour(step.product);
        if (step[device]) await move(await measure(page, step[device]));
        if (step.click) await click(page, step.click);
        if (step.open) assert.equal(await page.locator(step.open).count(), 1);
        if (step.closed) assert.equal(await page.locator(step.closed).count(), 0);
        if (step.hold) await hold(step.hold);
      }
    }
    child.stdin.end();
    await done;
    await rename(pending, filename);
    console.log(`MP4 ${device}: ${index} quadros · ${index / fps} s · ${width * scale} × ${height * scale}`);
  } catch (error) {
    child.stdin.destroy();
    child.kill();
    await done.catch(() => {});
    await rm(pending, { force: true });
    throw error;
  }
}

try {
  for (const device of values.device === 'all' ? ['desktop', 'mobile'] : [values.device]) {
    const operations = values.mode === 'all' ? ['screenshots', 'videos'] : [values.mode];
    for (const operation of operations) {
      const scale = config[device][['videos', 'shop-video'].includes(operation) ? 'videoScale' : 'screenshotScale'];
      const capture = await newCapture(device, scale);
      try {
        await open(capture);
        if (operation === 'screenshots') await stills(capture);
        if (operation === 'videos') await navigation(capture);
        if (operation === 'shop-stills') await shopStills(capture);
        if (operation === 'shop-video') await navigation(capture, true);
        if (operation === 'inspect') {
          await settle(capture.page, 2.5);
          for (const shot of config.screenshots) {
            if (shot[device]) console.log(`${shot.id} ${await measure(capture.page, shot[device])}`);
          }
        }
        capture.report();
      } finally {
        await capture.context.close();
      }
    }
  }
} finally {
  await browser.close();
}
