import assert from 'node:assert/strict';

export const shopShots = [
  { id: 'menu', label: 'Menu mobile', desktop: 'feminino' },
  { id: 'feminino', label: 'Categoria feminina' },
  { id: 'masculino', label: 'Categoria masculina' },
  { id: 'unissex', label: 'Categoria unissex' },
  { id: 'acessorios', label: 'Categoria de acessórios' },
  { id: 'visualizacao-rapida', label: 'Visualização rápida e tamanho único' },
  { id: 'catalogo', label: 'Catálogo de produtos' },
  { id: 'filtros', label: 'Seleção dos filtros de categoria, tamanho e preço' },
  { id: 'ordenacao', label: 'Resultados filtrados por menor preço' },
  { id: 'busca', label: 'Sugestões da busca por linho' },
  { id: 'busca-resultados', label: 'Resultados da busca no catálogo' },
  { id: 'produto', label: 'Página da Camisa Linen' },
  { id: 'galeria', label: 'Segunda fotografia em ampliação' },
  { id: 'tamanho', label: 'Tamanho M selecionado e guia de medidas' },
  { id: 'adicao', label: 'Confirmação de adição à sacola' },
  { id: 'sacola', label: 'Sacola com duas unidades da camisa e uma bolsa' },
  { id: 'favoritos', label: 'Favoritos com duas peças salvas' },
  { id: 'colecoes', label: 'Página de coleções' },
  { id: 'essenciais', label: 'Catálogo Everyday Essentials' },
  { id: 'urbana', label: 'Catálogo Urban Identity' },
  { id: 'entrega', label: 'Informações sobre entrega' },
  { id: 'trocas', label: 'Informações sobre trocas e devoluções' },
  { id: 'atendimento', label: 'Página de atendimento' },
  { id: 'privacidade', label: 'Política de Privacidade e LGPD' },
  { id: 'checkout-sacola', label: 'Checkout demonstrativo, revisão das peças' },
  { id: 'checkout-identificacao', label: 'Checkout, identificação de exemplo' },
  { id: 'checkout-entrega', label: 'Checkout, seleção da retirada simulada' },
  { id: 'checkout-pagamento', label: 'Checkout, seleção do pagamento simulado' },
  { id: 'checkout-revisao', label: 'Revisão do checkout antes de confirmar' },
];

export async function shopTour({ page, device }, { click, move, hold, assets, shot }) {
  const mobile = device === 'mobile';
  const dialog = 'dialog[open]';
  const close = `${dialog} .dialog-heading [data-action="close"]`;
  const checkout = 'main [data-form="checkout"]';
  const visited = [];
  const anchor = (scope, hash) => `${scope} a[href="${hash}"]`;
  const at = (selector, fraction = .2) => move({ selector, at: fraction });
  const text = selector => page.locator(selector).first().innerText();
  const press = selector => click(page, selector);
  const expectTitle = async (selector, title) => {
    await page.locator(selector).filter({ hasText: title }).first().waitFor({ state: 'attached' });
    assert.equal((await text(selector)).trim(), title);
  };
  const show = async (id, seconds) => {
    const record = shopShots.find(shot => shot.id === id);
    assert(record && !visited.includes(id));
    visited.push(id);
    await shot(record);
    await hold(seconds);
  };
  const visible = async selector => {
    const target = page.locator(selector).first();
    const position = await target.evaluate(element => {
      const { top, bottom } = element.getBoundingClientRect();
      return { outside: top < 76 || bottom > innerHeight - 15, dialog: Boolean(element.closest('dialog')) };
    });
    if (!position.outside) return;
    if (position.dialog) {
      await target.evaluate(element => element.scrollIntoView({ block: 'nearest' }));
    } else {
      await at(selector, .48);
    }
    await hold(.24);
  };
  const act = async selector => {
    await visible(selector);
    await press(selector);
  };
  const menu = async () => {
    await press('.nav-tools [data-action="menu"]');
    await expectTitle(`${dialog} h2`, 'Menu');
  };
  const nav = async (hash, title, { showMenu = false } = {}) => {
    if (mobile) {
      await menu();
      if (showMenu) await show('menu', 1.35);
      else await hold(.5);
    }
    const scope = mobile ? `${dialog} .mobile-menu` : '.site-header';
    await press(anchor(scope, hash));
    await expectTitle('main h1', title);
    assert.equal(new URL(page.url()).hash, hash);
    await assets(page);
  };
  const bag = async () => {
    await press('.nav-tools [data-action="bag"]');
    await expectTitle(`${dialog} h2`, 'Sua sacola');
  };

  for (const [id, title] of [['feminino', 'Feminino'], ['masculino', 'Masculino'], ['unissex', 'Unissex'], ['acessorios', 'Acessórios']]) {
    await nav(`#/catalogo?categoria=${id}`, title, { showMenu: id === 'feminino' });
    await show(id, 2.1);
  }

  await act('main [data-action="quick"][data-id="bolsa-essential"]');
  await expectTitle(`${dialog} h2`, 'Visualização rápida');
  assert.match(await text(`${dialog} .single-size`), /Único/);
  await assets(page);
  await show('visualizacao-rapida', 2.5);
  await act(`${dialog} [data-action="favorite"]`);
  await act(`${dialog} .purchase-form button[type="submit"]`);
  await expectTitle(`${dialog} h2`, 'Adicionado à sacola');
  assert.equal(await text('.nav-bag [data-bag-count]'), '1');
  await hold(1.05);
  await press(close);
  await act(anchor('main .breadcrumbs', '#/catalogo'));
  await expectTitle('main h1', 'Todas as peças');
  await assets(page);
  assert.equal(await page.locator('.catalog-results .product-card').count(), 12);
  await show('catalogo', 2.55);
  if (mobile) {
    await act('.catalog-toolbar [data-action="filters"]');
    await expectTitle(`${dialog} h2`, 'Filtros');
    await hold(.4);
  }
  const filter = mobile ? `${dialog} [data-form="filters"]` : '.filters-desktop [data-form="filters"]';
  for (const [field, value] of [['categoria', 'unissex'], ['tamanho', 'M'], ['preco', 'ate-100']]) {
    const select = page.locator(`${filter} select[name="${field}"]`);
    await select.selectOption(value);
    assert.equal(await select.inputValue(), value);
    await hold(.34);
  }
  await show('filtros', 2.0);
  await act(`${filter} button[type="submit"]`);
  await expectTitle('main h1', 'Unissex');
  await assets(page);
  assert.equal(await page.locator('.catalog-results .product-card').count(), 2);
  await hold(1.15);
  await page.locator('#catalog-order').selectOption('menor');
  await page.waitForURL(url => url.hash.includes('ordem=menor'));
  await page.locator('.catalog-results .product-card h3').first().filter({ hasText: 'Camiseta Essential' }).waitFor();
  await assets(page);
  await show('ordenacao', 2.4);

  if (mobile) {
    await menu();
    await hold(.55);
  }
  await press(mobile ? `${dialog} .mobile-menu [data-action="search"]` : '.nav-tools [data-action="search"]');
  await expectTitle(`${dialog} h2`, 'Pesquisar peças');
  const search = page.locator('#global-query');
  await hold(.55);
  await search.fill('Lin');
  await hold(.35);
  await search.fill('Linho');
  await page.locator(`${dialog} a.search-result[href="#/produto/camisa-linen"]`).waitFor();
  await assets(page);
  await show('busca', 2.15);
  await act(anchor(dialog, '#/catalogo?q=Linho'));
  await expectTitle('main h1', 'Resultados da pesquisa');
  await assets(page);
  await show('busca-resultados', 2.1);

  await act('main a.product-image-link[href="#/produto/camisa-linen"]');
  await expectTitle('.product-info h1', 'Camisa Linen');
  await assets(page);
  await show('produto', 2.6);
  await act('.gallery-main [data-action="zoom"]');
  await expectTitle(`${dialog} h2`, 'Fotografias de Camisa Linen');
  await assets(page);
  await hold(.8);
  await act(`${dialog} [data-action="zoom-next"]`);
  assert.equal(await text(`${dialog} [data-zoom-count]`), '2 / 2');
  await assets(page);
  await show('galeria', 2.35);
  await press(close);
  await hold(.35);
  if (mobile) await at('.product-info h1', .125);
  await act('.product-info label:has(input[name="size"][value="M"])');
  assert(await page.locator('.product-info input[name="size"][value="M"]').isChecked());
  await act('.product-info details:first-of-type summary');
  assert.equal(await page.locator('.product-info details[open] table').count(), 1);
  await show('tamanho', 2.65);
  await act('.product-info [data-action="favorite"]');
  await act('.product-info .purchase-form button[type="submit"]');
  await expectTitle(`${dialog} h2`, 'Adicionado à sacola');
  assert.equal(await page.locator(`${dialog} .bag-line`).count(), 2);
  await assets(page);
  await show('adicao', 2.3);
  const shirt = '.bag-line:has(a[href="#/produto/camisa-linen"])';
  await act(`${dialog} ${shirt} [data-action="plus"]`);
  assert.equal(await text(`${dialog} ${shirt} [data-quantity]`), '2');
  assert.equal(await text('.nav-bag [data-bag-count]'), '3');
  await hold(1);
  await act(anchor(dialog, '#/sacola'));
  await expectTitle('main h1', 'Sua sacola');
  await assets(page);
  await show('sacola', 2.5);

  await nav('#/favoritos', 'Favoritos');
  assert.equal(await page.locator('main .product-card').count(), 2);
  await show('favoritos', 2.2);
  await nav('#/colecoes', 'Coleções');
  await show('colecoes', 2.4);
  for (const [id, title] of [['essenciais', 'Everyday Essentials'], ['urbana', 'Urban Identity']]) {
    await act(`main .collection-grid a.text-link[href="#/catalogo?colecao=${id}"]`);
    await expectTitle('main h1', title);
    await assets(page);
    await show(id, 2.1);
    if (id === 'essenciais') await nav('#/colecoes', 'Coleções');
  }

  // Use the short bag page to reach the public information links through the real footer.
  await bag();
  await hold(.4);
  await act(anchor(dialog, '#/sacola'));
  await expectTitle('main h1', 'Sua sacola');
  for (const [id, title] of [
    ['entrega', 'Entrega'], ['trocas', 'Trocas e devoluções'], ['atendimento', 'Atendimento'],
    ['privacidade', 'Política de Privacidade e LGPD'],
  ]) {
    await act(anchor('.footer-links', `#/informacoes/${id}`));
    await expectTitle('main h1', title);
    await assets(page);
    await show(id, id === 'privacidade' ? 2.15 : 1.5);
  }

  await bag();
  await hold(.6);
  await act(anchor(dialog, '#/checkout'));
  await expectTitle('main h1', 'Checkout demonstrativo');
  await assets(page);
  const advance = async title => {
    assert.equal(await text(`${checkout} button[type="submit"]`), 'Continuar');
    await act(`${checkout} button[type="submit"]`);
    await expectTitle(`${checkout} h2`, title);
  };
  await show('checkout-sacola', 2.15);
  await advance('Identificação de exemplo');
  await act('main [data-action="checkout-example"]');
  assert.equal(await page.locator(`${checkout} input[name="email"]`).inputValue(), 'cliente@example.com');
  await show('checkout-identificacao', 2.2);
  await advance('Escolha uma entrega');
  await act(`${checkout} label:has(input[value="retirada"])`);
  assert(await page.locator(`${checkout} input[value="retirada"]`).isChecked());
  await show('checkout-entrega', 2.15);
  await advance('Escolha o pagamento');
  await act(`${checkout} label:has(input[value="cartao"])`);
  assert(await page.locator(`${checkout} input[value="cartao"]`).isChecked());
  await show('checkout-pagamento', 2.15);
  await advance('Revise o pedido');
  assert.match(await text(checkout), /Cartão simulado/);
  assert.match(await text(checkout), /Retirada simulada/);
  assert.equal(await text('.nav-bag [data-bag-count]'), '3');
  assert.equal(new URL(page.url()).hash, '#/checkout');
  await show('checkout-revisao', 3.6);
  assert.deepEqual(visited, shopShots.filter(shot => mobile || !shot.desktop).map(shot => shot.id));
}
