import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright-core';

const base = process.env.FORMA_URL || 'http://127.0.0.1:4173/';
const engine = process.env.FORMA_BROWSER || 'chromium';
const engines = { chromium, firefox, webkit };
const browser = await engines[engine].launch({
  ...(engine === 'chromium' && !process.env.FORMA_BROWSER_PATH ? { channel: 'chrome' } : {}),
  ...(process.env.FORMA_BROWSER_PATH ? { executablePath: process.env.FORMA_BROWSER_PATH } : {}),
});
const evidence = '.forma-qa/' + engine;
await mkdir(evidence, { recursive: true });
const errors = [];
const mapEvents = [];
const checks = [];
function pass(label) { checks.push(label); console.log('OK ' + label); }
function observe(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && (message.location().url ?? '').startsWith(base)) errors.push(message.text());
  });
  page.on('requestfailed', request => {
    const url = request.url();
    const failure = request.failure()?.errorText;
    if (url.includes('maps.google.com')) mapEvents.push('Falha: ' + failure);
    else if (url.startsWith(base) && failure !== 'net::ERR_ABORTED') errors.push(failure + ' ' + url);
  });
  page.on('response', response => {
    if (response.url().includes('maps.google.com')) mapEvents.push('HTTP ' + response.status());
    if (response.url().startsWith(base) && response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
}
const open = (page, hash = '#/') => page.goto(base + hash, { waitUntil: 'domcontentloaded' });
const sleep = (page, ms) => page.waitForTimeout(ms);
const click = (root, role, name) => root.getByRole(role, { name, exact: true }).click();
const text = (root, selector) => root.locator(selector).innerText();
const waitText = (root, value) => root.getByText(value, { exact: true }).first().waitFor();
const waitRoute = (page, hash) => page.waitForURL(url => url.hash === hash);
const screenshot = (page, name) => page.screenshot({ path: evidence + '/' + name + '.png' });
const waitForProducts = (page, count) => page.waitForFunction(
  value => document.querySelectorAll('.catalog-results .product-card').length === value, count,
);

async function heroReady(page) {
  await page.waitForFunction(() => {
    const hero = document.querySelector('.hero');
    const grid = hero?.querySelector(matchMedia('(max-width: 759px)').matches ? '.hero-mobile' : '.hero-desktop');
    if (!grid) return false;
    return Number(getComputedStyle(hero.querySelector('.hero-controls')).opacity) > .995 &&
      [...grid.querySelectorAll('.hero-panel')].every(panel => /^inset\(0%(?: 0%)*\)$/.test(panel.style.clipPath) && panel.querySelector('[data-layer="' + hero.dataset.campaign + '"]').naturalWidth > 0);
  });
}
async function checkWidth(page, width) {
  const overflow = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= w) return [];
    return [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > w + 1 && el.getBoundingClientRect().width).slice(0, 12).map(el => [el.localName, el.className, Math.round(el.getBoundingClientRect().right)]);
  });
  assert.deepEqual(overflow, [], 'Overflow em ' + width);
}
async function scrollToEntrance(page, selector) {
  await page.locator(selector).first().evaluate(element => {
    const top = element.getBoundingClientRect().top + scrollY;
    const visible = Math.min(innerHeight * .48, Math.max(64, element.offsetHeight * .22));
    window.scrollTo(0, top - innerHeight + visible);
  });
}
async function checkReveal(page, trigger, observed, property, shot) {
  await scrollToEntrance(page, trigger);
  await page.waitForFunction(({ observed, property }) => {
    const element = document.querySelector(observed);
    return Boolean(element?.style[property]);
  }, { observed, property }, { timeout: 2500 }).catch(error => {
    throw new Error('Entrada de scroll não observada em ' + observed, { cause: error });
  });
  if (shot) await screenshot(page, shot);
  await page.waitForFunction(({ observed, property }) => !document.querySelector(observed)?.style[property], { observed, property });
}
async function editorialProgress(page, progress) {
  await page.waitForSelector('.editorial-motion .pin-spacer', { state: 'attached' });
  await page.evaluate(progress => {
    const root = document.querySelector('.editorial');
    const stage = root.querySelector('.editorial-stage');
    const top = root.getBoundingClientRect().top + window.scrollY - document.querySelector('.nav-shell').offsetHeight;
    const distance = root.offsetHeight - stage.offsetHeight;
    window.scrollTo(0, Math.round(top + distance * progress));
  }, progress);
  await sleep(page, 610);
  return page.evaluate(() => ({
    panorama: getComputedStyle(document.querySelector('.editorial-panorama')).clipPath,
    left: getComputedStyle(document.querySelector('.editorial-card')).clipPath,
    right: getComputedStyle(document.querySelectorAll('.editorial-card')[1]).clipPath,
    pinned: getComputedStyle(document.querySelector('.editorial-stage')).position === 'fixed',
    interactive: [...document.querySelectorAll('.editorial-card-copy')].every(element => !element.inert),
  }));
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR' });
  page.setDefaultTimeout(12000);
  observe(page);
  const enterMask = page.waitForFunction(() => {
    const panel = document.querySelector('.hero-panel');
    return panel?.style.clipPath && !/^inset\(0%(?: 0%)*\)$/.test(panel.style.clipPath);
  }, null, { timeout: 12000 });
  await open(page);
  const favicon = await page.locator('link[rel="icon"]').evaluate(link => link.href);
  assert.equal(new URL(favicon).pathname, new URL('favicon-forma.png', base).pathname);
  const faviconResponse = await page.request.get(favicon);
  assert.equal(faviconResponse.status(), 200);
  assert.match(faviconResponse.headers()['content-type'], /^image\/png/);
  assert.ok(await page.evaluate(async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image.naturalWidth > 0;
  }, favicon));
  pass('Favicon PNG do build carrega e decodifica');
  await enterMask;
  await screenshot(page, 'hero-entrada');
  await heroReady(page);
  await page.waitForFunction(() => {
    const [left, center] = getComputedStyle(document.querySelector('.hero-desktop')).gridTemplateColumns.split(' ').map(parseFloat);
    return center > left * 1.5;
  });
  await screenshot(page, 'home-desktop');
  let imageState = await page.locator('.hero-desktop [data-layer="0"]').evaluateAll(images => images.map(image => image.currentSrc));
  assert.match(imageState.join(' '), /hero-masculino-01.*hero-feminino-01.*hero-unissex-01/);
  const transform = () => page.locator('.hero-desktop [data-layer="0"]').first().evaluate(image => getComputedStyle(image).transform);
  const first = await transform();
  await sleep(page, 650);
  assert.notEqual(await transform(), first);
  for (const campaign of ['1', '0', '1', '0']) {
    await page.waitForFunction(value => document.querySelector('.hero').dataset.campaign === value, campaign, { timeout: 12000 });
    if (campaign === '1') {
      imageState = await page.locator('.hero-desktop [data-layer="1"]').evaluateAll(images => images.map(image => image.currentSrc));
      assert.match(imageState.join(' '), /hero-masculino-02.*hero-feminino-02.*hero-unissex-02/);
    }
  }
  await click(page, 'button', 'Pausar campanhas');
  await click(page, 'button', 'Campanha 2');
  await page.waitForFunction(() => document.querySelector('.hero').dataset.campaign === '1');
  await screenshot(page, 'hero-campanha-2');
  await sleep(page, 7500);
  assert.equal(await page.locator('.hero').getAttribute('data-campaign'), '1');
  await click(page, 'button', 'Retomar campanhas');
  await click(page.locator('.hero'), 'link', 'Ver novidades');
  await waitRoute(page, '#/novidades');
  await page.waitForFunction(() => document.querySelector('#novidades').getBoundingClientRect().top < 145);
  await page.locator('.nav-shell .wordmark').click();
  await waitRoute(page, '#/');
  await click(page.locator('.hero'), 'link', 'Explorar coleção');
  await waitRoute(page, '#/catalogo');
  await page.goBack({ waitUntil: 'domcontentloaded' });
  await heroReady(page);
  pass('Hero desktop: máscara, expansão, movimento interno, dois ciclos automáticos, troca manual e pausa');

  const early = await editorialProgress(page, .08);
  await editorialProgress(page, .34);
  await screenshot(page, 'editorial-panoramica');
  const middle = await editorialProgress(page, .58);
  await screenshot(page, 'editorial-intermediario');
  const final = await editorialProgress(page, .89);
  await screenshot(page, 'editorial-colecoes');
  const reverse = await editorialProgress(page, .19);
  assert.ok(early.pinned && middle.pinned && final.pinned && reverse.pinned);
  assert.notEqual(early.panorama, middle.panorama);
  assert.notEqual(middle.left, final.left);
  assert.ok(final.interactive && !reverse.interactive);
  assert.notEqual(final.left, reverse.left);
  pass('Editorial desktop: pin, expansão, transformação e rolagem reversível');

  await page.locator('.footer-map').scrollIntoViewIfNeeded();
  assert.equal(await page.getByRole('button', { name: /permitir mapa|bloquear mapa/i }).count(), 0);
  await page.waitForFunction(() => document.querySelector('.footer-map iframe')?.getBoundingClientRect().width > 300);
  const map = page.locator('.footer-map iframe');
  assert.match(new URL(await map.getAttribute('src')).searchParams.get('q'), /Ribeirão Preto, São Paulo, Brasil/);
  const mapBounds = await map.boundingBox();
  const whatsappBounds = await page.locator('.footer-whatsapp').boundingBox();
  assert.ok(Math.abs(mapBounds.x - whatsappBounds.x) < 1 && Math.abs(mapBounds.width - whatsappBounds.width) < 1);
  assert.ok(whatsappBounds.y > mapBounds.y + mapBounds.height);
  assert.equal(await page.locator('.footer-whatsapp svg').getAttribute('fill'), '#25D366');
  await page.locator('.footer-whatsapp').click();
  await page.getByRole('dialog').getByText('O WhatsApp desta loja demonstrativa está sem número configurado.').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.footer-whatsapp').evaluate(element => element === document.activeElement), true);
  assert.equal(await page.locator('.footer-map-link').getAttribute('href').then(url => new URL(url).searchParams.get('query')), 'Ribeirão Preto, São Paulo, Brasil');
  assert.match(await text(page, '.footer-bottom'), new RegExp('© ' + await page.evaluate(() => new Date().getFullYear()) + ' FORMA'));
  await click(page.locator('footer'), 'link', 'Política de Privacidade e LGPD');
  const privacy = '#/informacoes/privacidade';
  await waitRoute(page, privacy);
  await page.getByRole('heading', { name: 'Política de Privacidade e LGPD', level: 1 }).waitFor();
  assert.equal(await page.locator('.privacy-section').count(), 17);
  await screenshot(page, 'privacidade-desktop');
  const privacySection = 'Cookies e preferências de privacidade';
  await click(page.locator('.privacy-index'), 'link', privacySection);
  await waitRoute(page, privacy + '?secao=cookies');
  await page.waitForFunction(() => document.activeElement.id === 'privacidade-cookies');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.privacy-index [aria-current="location"]').getByText(privacySection, { exact: true }).waitFor();
  await page.waitForFunction(() => {
    const top = document.getElementById('privacidade-cookies')?.getBoundingClientRect().top;
    return top >= 65 && top <= 240;
  });
  await map.waitFor({ state: 'visible' });
  assert.equal(await page.getByRole('button', { name: /permitir mapa|bloquear mapa/i }).count(), 0);
  await click(page, 'link', 'Voltar ao início da loja');
  await waitRoute(page, '#/');
  pass('Política, acesso direto à seção e F5, mapa no rodapé e WhatsApp com Escape');

  const scrollPage = await browser.newPage({ viewport: { width: 1440, height: 760 }, locale: 'pt-BR' });
  observe(scrollPage);
  await open(scrollPage);
  await heroReady(scrollPage);
  await checkReveal(scrollPage, '.categories-section h2', '.categories-section h2', 'clipPath', 'revelacao-titulo');
  await checkReveal(scrollPage, '.category-card', '.category-media', 'clipPath', 'revelacao-categorias');
  await checkReveal(scrollPage, '#novidades .product-card', '#novidades .product-media', 'transform', 'revelacao-produtos');
  await checkReveal(scrollPage, '#mais-vendidos .product-card', '#mais-vendidos .product-media', 'transform');
  await checkReveal(scrollPage, '.collection-links a', '.collection-links a', 'opacity');
  await checkReveal(scrollPage, '.benefits .container > div', '.benefits .container > div', 'opacity');
  await checkReveal(scrollPage, '.newsletter .container > div', '.newsletter h2', 'opacity');
  await checkReveal(scrollPage, '.footer-map-frame', '.footer-map-frame', 'clipPath', 'revelacao-rodape');
  await scrollPage.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await sleep(scrollPage, 65);
  await scrollPage.evaluate(() => window.scrollTo(0, 0));
  await sleep(scrollPage, 65);
  await scrollToEntrance(scrollPage, '.category-card');
  assert.equal(await scrollPage.locator('.category-media').first().evaluate(element => getComputedStyle(element).clipPath), 'none');
  await scrollPage.evaluate(() => window.scrollTo(0, document.querySelector('#mais-vendidos').offsetTop + 140));
  const scrollBeforeReload = await scrollPage.evaluate(() => scrollY);
  await scrollPage.reload({ waitUntil: 'domcontentloaded' });
  await scrollPage.waitForFunction(y => !!document.querySelector('.editorial .pin-spacer') && Math.abs(scrollY - y) <= 80, scrollBeforeReload);
  await scrollPage.evaluate(() => window.scrollTo(0, 0));
  await heroReady(scrollPage);
  await checkWidth(scrollPage, 1440);
  await scrollPage.close();
  pass('Entradas por seção, máscaras, rolagem rápida, retorno e posição intermediária após F5');

  await page.locator('#newsletter-email').fill('email-invalido');
  await click(page, 'button', 'Inscrever-se');
  await waitText(page, 'Informe um e-mail válido para continuar.');
  await page.locator('#newsletter-email').fill('teste@example.com');
  await click(page, 'button', 'Inscrever-se');
  await waitText(page, 'Inscrição demonstrativa concluída.');
  pass('Newsletter local: erro de formato e confirmação');

  await page.locator('.desktop-nav').getByRole('link', { name: 'Unissex', exact: true }).click();
  await waitRoute(page, '#/catalogo?categoria=unissex');
  await page.getByRole('heading', { name: 'Unissex', exact: true }).waitFor();
  const filter = page.locator('.filters-desktop form');
  await filter.getByLabel('Tamanho', { exact: true }).selectOption('M');
  await filter.getByLabel('Faixa de preço', { exact: true }).selectOption('ate-100');
  await click(filter, 'button', 'Aplicar filtros');
  await page.waitForFunction(() => location.hash.includes('tamanho=M'));
  await waitForProducts(page, 2);
  await page.getByLabel('Ordenar por').selectOption('menor');
  await page.waitForFunction(() => location.hash.includes('ordem=menor'));
  await page.locator('.product-card:first-child h3').getByText('Camiseta Essential', { exact: true }).waitFor();
  await page.locator('.filters-desktop').getByLabel('Cor', { exact: true }).selectOption('Off-white');
  await page.locator('.filters-desktop').getByLabel('Coleção', { exact: true }).selectOption('urbana');
  await click(page.locator('.filters-desktop'), 'button', 'Aplicar filtros');
  await page.waitForFunction(() => location.hash.includes('colecao=urbana'));
  await waitForProducts(page, 1);
  await page.locator('.filters-desktop').getByLabel('Cor', { exact: true }).selectOption('Preto');
  await click(page.locator('.filters-desktop'), 'button', 'Aplicar filtros');
  await waitText(page, 'Nenhuma peça encontrada.');
  await click(page, 'link', 'Limpar seleção');
  await waitRoute(page, '#/catalogo');
  await waitForProducts(page, 12);
  pass('Catálogo: categoria, combinação dos cinco filtros, ordenação, vazio e limpeza');

  await click(page, 'button', 'Pesquisar');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('O que você procura?').fill('não-existe-000');
  await waitText(dialog, 'Nenhuma peça encontrada.');
  await dialog.getByLabel('O que você procura?').fill('LiNhO');
  await dialog.getByRole('link', { name: /Camisa Linen/ }).waitFor();
  await click(dialog, 'link', 'Ver todos os resultados');
  await page.waitForFunction(() => location.hash.includes('q=LiNhO'));
  await page.getByRole('link', { name: 'Camisa Linen', exact: true }).waitFor();
  pass('Pesquisa: sem resultados, termos de material e navegação para todos os resultados');

  const slugs = ['camiseta-oversized', 'camiseta-essential', 'camisa-linen', 'calca-tailored', 'calca-cargo-urban', 'jeans-straight', 'moletom-comfort', 'jaqueta-utility', 'blusa-minimal', 'vestido-flow', 'bolsa-essential', 'bone-classic'];
  for (const slug of slugs) {
    await open(page, '#/produto/' + slug);
    await page.locator('.product-info h1').waitFor();
    await page.waitForFunction(() => document.querySelector('.gallery-photo')?.naturalWidth > 0);
    await click(page, 'button', 'Exibir fotografia 2');
    await page.waitForFunction(() => document.querySelector('.gallery-photo')?.currentSrc.includes('-02-'));
  }
  await open(page, '#/produto/camiseta-oversized');
  await click(page, 'button', 'Ampliar fotografia');
  await dialog.waitFor();
  await page.keyboard.press('ArrowRight');
  assert.equal(await text(dialog, '[data-zoom-count]'), '2 / 2');
  await page.keyboard.press('Escape');
  await page.getByText('Guia de medidas', { exact: true }).click();
  await page.getByRole('table').waitFor();
  await click(page, 'button', 'Adicionar à sacola');
  await waitText(page, 'Selecione um tamanho para continuar.');
  await click(page, 'button', 'Favoritar Camiseta Oversized');
  await click(page, 'link', 'Favoritos');
  await waitRoute(page, '#/favoritos');
  await page.getByRole('link', { name: 'Camiseta Oversized', exact: true }).waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: 'Camiseta Oversized', exact: true }).click();
  await waitRoute(page, '#/produto/camiseta-oversized');
  await page.locator('.size-options input[value="M"]').check();
  await click(page, 'button', 'Aumentar quantidade');
  await click(page, 'button', 'Adicionar à sacola');
  await waitText(dialog, 'Adicionado à sacola');
  assert.match(await text(dialog, '.summary-total strong'), /179,80/);
  await page.keyboard.press('Escape');
  await page.locator('.size-options input[value="G"]').check();
  await click(page, 'button', 'Diminuir quantidade');
  await click(page, 'button', 'Adicionar à sacola');
  assert.equal(await dialog.locator('.bag-line').count(), 2);
  await click(dialog, 'link', 'Ver sacola');
  await waitRoute(page, '#/sacola');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('main .bag-line').length === 2);
  assert.match(await text(page, '.summary-total strong'), /269,70/);
  await click(page, 'button', 'Diminuir quantidade de Camiseta Oversized (M)');
  assert.match(await text(page, '.summary-total strong'), /179,80/);
  await click(page, 'button', 'Remover Camiseta Oversized (G)');
  assert.match(await text(page, '.summary-total strong'), /89,90/);
  assert.equal(await text(page, '[data-bag-count]'), '1');
  pass('Doze produtos e galerias, ampliação, guia, tamanho, favoritos persistentes, variantes, quantidades e subtotal da sacola');

  await open(page, '#/catalogo');
  await click(page, 'button', 'Visualização rápida de Bolsa Essential');
  await waitText(dialog, 'Bolsa Essential');
  await click(dialog, 'button', 'Adicionar à sacola');
  await waitText(dialog, 'Adicionado à sacola');
  await click(dialog, 'link', 'Finalizar pedido');
  await waitRoute(page, '#/checkout');
  await click(page, 'button', 'Continuar');
  await click(page, 'button', 'Preencher exemplo');
  await click(page, 'button', 'Continuar');
  await page.getByLabel(/Retirada simulada/).check();
  await click(page, 'button', 'Continuar');
  await page.getByLabel('Pix simulado').check();
  await click(page, 'button', 'Continuar');
  await sleep(page, 350);
  await screenshot(page, 'checkout');
  await click(page, 'button', 'Confirmar pedido demonstrativo');
  await waitRoute(page, '#/pedido');
  await page.getByRole('heading', { name: 'Pedido demonstrativo concluído.' }).waitFor();
  assert.match(await text(page, '.order > p'), /FORMA-[A-F0-9]{8}/);
  assert.equal(await text(page, '[data-bag-count]'), '0');
  pass('Visualização rápida, acessório de tamanho único, checkout completo, confirmação e esvaziamento');

  await open(page, '#/favoritos');
  await click(page, 'button', 'Favoritar Camiseta Oversized');
  await waitText(page, 'Seus favoritos estão vazios.');
  pass('Remoção de favorito e estado vazio');

  for (const [width, height] of [[1920,1080],[1440,900],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[375,667],[320,568]]) {
    await page.setViewportSize({ width, height });
    for (const [hash, heading] of [['#/', 'Vista sua própria essência.'], ['#/catalogo', 'Todas as peças'], ['#/produto/vestido-flow', 'Vestido Flow'], ['#/colecoes', 'Coleções'], [privacy, 'Política de Privacidade e LGPD']]) {
      await open(page, hash);
      await page.getByRole('heading', { name: heading, level: 1, exact: true }).waitFor();
      await checkWidth(page, width);
      assert.equal(await page.locator('.site-header .whatsapp').count(), 0);
      assert.equal(await page.locator('.footer-whatsapp svg').getAttribute('fill'), '#25D366');
    }
  }
  pass('Responsividade em nove larguras, da home às páginas internas, sem rolagem horizontal');

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'pt-BR' });
  observe(mobile);
  await open(mobile);
  await heroReady(mobile);
  await screenshot(mobile, 'home-mobile');
  assert.match(await mobile.locator('.hero-mobile [data-layer="0"]').evaluate(image => image.currentSrc), /hero-mobile-01/);
  assert.equal(await mobile.locator('.hero-desktop [data-layer="0"][src]').count(), 0);
  await click(mobile, 'button', 'Campanha 2');
  await mobile.waitForFunction(() => document.querySelector('.hero').dataset.campaign === '1');
  assert.match(await mobile.locator('.hero-mobile [data-layer="1"]').evaluate(image => image.currentSrc), /hero-mobile-02/);
  await screenshot(mobile, 'hero-mobile-campanha-2');
  const mobileMid = await editorialProgress(mobile, .65);
  await screenshot(mobile, 'editorial-mobile-intermediario');
  const mobileEnd = await editorialProgress(mobile, .94);
  await screenshot(mobile, 'editorial-mobile-colecoes');
  assert.ok(mobileMid.pinned && mobileEnd.pinned && mobileEnd.interactive);
  assert.notEqual(mobileMid.right, mobileEnd.right);
  await click(mobile.locator('.editorial'), 'link', 'Explorar coleção urbana');
  await waitRoute(mobile, '#/catalogo?colecao=urbana');
  await click(mobile, 'button', 'Abrir menu');
  assert.equal(await mobile.locator('html').evaluate(el => getComputedStyle(el).overflowY), 'hidden');
  await mobile.getByRole('dialog').getByRole('link', { name: 'Feminino', exact: true }).click();
  await waitRoute(mobile, '#/catalogo?categoria=feminino');
  await click(mobile, 'button', 'Abrir filtros (1)');
  await mobile.getByRole('dialog').getByLabel('Tamanho', { exact: true }).selectOption('36');
  await click(mobile.getByRole('dialog'), 'button', 'Aplicar filtros');
  await mobile.waitForFunction(() => location.hash.includes('tamanho=36'));
  await waitForProducts(mobile, 2);
  await open(mobile);
  await mobile.setViewportSize({ width: 844, height: 390 });
  await heroReady(mobile);
  await checkWidth(mobile, 844);
  await mobile.setViewportSize({ width: 390, height: 844 });
  await heroReady(mobile);
  await checkWidth(mobile, 390);
  await open(mobile, '#/informacoes/atendimento');
  assert.equal(await mobile.locator('.inline-whatsapp svg').getAttribute('fill'), '#25D366');
  await click(mobile.locator('main'), 'button', 'Agendar atendimento pelo WhatsApp');
  await mobile.getByRole('dialog').waitFor();
  await mobile.keyboard.press('Escape');
  await open(mobile, privacy);
  await mobile.getByRole('heading', { name: 'Política de Privacidade e LGPD', level: 1 }).waitFor();
  await screenshot(mobile, 'privacidade-mobile');
  await open(mobile);
  await heroReady(mobile);
  await checkReveal(mobile, '.category-card', '.category-media', 'clipPath', 'revelacao-mobile');
  await checkReveal(mobile, '#novidades .product-card', '#novidades .product-media', 'transform');
  pass('Mobile touch: fotos exclusivas, alternância, editorial, menu, filtros e mudança de orientação');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await page.locator('.hero [data-campaign-pause]').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.editorial .pin-spacer').count(), 0);
  await click(page, 'button', 'Campanha 2');
  await page.waitForFunction(() => document.querySelector('.hero').dataset.campaign === '1');
  assert.equal(await page.locator('.editorial-card-copy[inert]').count(), 0);
  await scrollToEntrance(page, '.category-card');
  await sleep(page, 150);
  assert.equal(await page.locator('.category-media').first().evaluate(element => element.style.clipPath), '');
  assert.equal(await page.locator('.category-caption').first().evaluate(element => getComputedStyle(element).opacity), '1');
  pass('Movimento reduzido: composição estável, campanhas manuais e coleções acessíveis');
  assert.deepEqual(errors, []);
  console.log('Google Maps:', [...new Set(mapEvents)].join(', ') || 'nenhuma resposta observada');
  console.log('Navegador:', browser.version(), '| Grupos de testes:', checks.length);
} finally {
  await browser.close();
}

