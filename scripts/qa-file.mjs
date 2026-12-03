import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const path of ['../index.html#conteudo', '../dist/abrir.html']) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => {
      if (request.url().startsWith('file:') && request.failure()?.errorText !== 'net::ERR_ABORTED') {
        errors.push(request.url() + ' ' + request.failure()?.errorText);
      }
    });
    await page.goto(new URL(path, import.meta.url).href);
    await page.getByRole('heading', { name: 'Vista sua própria essência.', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector('.hero-desktop .hero-layer').naturalWidth > 0);
    await page.waitForFunction(() => !!document.querySelector('.editorial-motion .pin-spacer'));
    await page.getByRole('link', { name: 'Explorar coleção', exact: true }).click();
    await page.getByRole('heading', { name: 'Todas as peças', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Camiseta Oversized', exact: true }).click();
    await page.getByRole('heading', { name: 'Camiseta Oversized', exact: true }).waitFor();
    await page.locator('.size-options input[value="M"]').check();
    await page.getByRole('button', { name: 'Adicionar à sacola', exact: true }).click();
    await page.getByRole('link', { name: 'Ver sacola', exact: true }).click();
    await page.waitForURL(url => url.hash === '#/sacola');
    await page.reload();
    await page.getByRole('heading', { name: 'Sua sacola', exact: true }).waitFor();
    assert.equal(await page.locator('.bag-line').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('OK Abertura direta, hero, catálogo e sacola persistente em ' + path);
  }
} finally {
  await browser.close();
}
