import { categories, collections, colors, getProduct, money, priceRanges, products, sortOptions, catalogResults } from './catalog.js';
import { bagItems, favoriteIds, subtotal } from './store.js';
import { breadcrumbs, buttonLink, emptyState, escape, favoriteButton, icon, iconButton, image, productGrid, quantity, routes, whatsapp } from './ui.js';

const sizes = ['P', 'M', 'G', 'GG', '36', '38', '40', '42', '44', 'Único', 'Ajustável'];
const labels = entries => Object.fromEntries(Object.entries(entries).map(([id, value]) => [id, value.name ?? value.label]));
const filterGroups = {
  categoria: ['Categoria', labels(categories)],
  tamanho: ['Tamanho', Object.fromEntries(sizes.map(size => [size, size]))],
  cor: ['Cor', Object.fromEntries(Object.keys(colors).map(color => [color, color]))],
  preco: ['Faixa de preço', labels(priceRanges)],
  colecao: ['Coleção', labels(collections)],
};
export function cleanFilters(params) {
  const filters = {};
  for (const [key, [, values]] of Object.entries(filterGroups)) {
    if (Object.hasOwn(values, params.get(key))) filters[key] = params.get(key);
  }
  if (params.get('edicao') === 'novidades') filters.edicao = 'novidades';
  if (Object.hasOwn(sortOptions, params.get('ordem'))) filters.ordem = params.get('ordem');
  const query = params.get('q')?.trim().slice(0, 120);
  if (query) filters.q = query;
  return filters;
}
function options(values, current) {
  return Object.entries(values).map(([id, name]) => `<option value="${escape(id)}"${id === current ? ' selected' : ''}>${escape(name)}</option>`).join('');
}
export function filtersForm(filters, mobile = false) {
  return `<form class="filter-form" data-form="filters" data-mobile="${mobile}">
    ${Object.entries(filterGroups).map(([key, [label, values]]) => {
      const id = (mobile ? 'drawer-' : 'catalog-') + key;
      return `<div class="filter-field"><label for="${id}">${label}</label><select id="${id}" name="${key}"><option value="">Todos</option>${options(values, filters[key])}</select></div>`;
    }).join('')}
    <button type="submit" class="button button-primary">Aplicar filtros ${icon('ArrowRight')}</button>
    <a href="${escape(routes.catalog(filters.q ? { q: filters.q } : {}))}" data-action="clear-filters" class="text-link">Limpar filtros</a>
  </form>`;
}
export function catalogView(filters) {
  const results = catalogResults(filters);
  const collection = collections[filters.colecao];
  const category = categories[filters.categoria];
  const title = collection?.name ?? category?.name ?? (filters.edicao ? 'Novidades' : filters.q ? 'Resultados da pesquisa' : 'Todas as peças');
  const description = collection?.description ?? category?.description ?? (filters.q ? 'Resultados para “' + filters.q + '”.' : 'Roupas e acessórios para diferentes maneiras de viver.');
  const count = Object.keys(filterGroups).filter(key => filters[key]).length + Number(Boolean(filters.edicao));
  return `<div class="container page-space">
    ${breadcrumbs([['Catálogo', title === 'Todas as peças' ? undefined : routes.catalog()], ...(title === 'Todas as peças' ? [] : [[title]])])}
    <div class="page-heading"><h1>${escape(title)}</h1><p>${escape(description)}</p></div>
    <div class="catalog-layout">
      <aside class="filters-desktop" aria-label="Filtros do catálogo"><h2>Filtros${count ? ' (' + count + ')' : ''}</h2>${filtersForm(filters)}</aside>
      <div class="catalog-results">
        <div class="catalog-toolbar">
          ${iconButton('Abrir filtros' + (count ? ' (' + count + ')' : ''), 'SlidersHorizontal', 'filters')}
          ${count ? '<span class="filter-count" aria-hidden="true">' + count + '</span>' : ''}
          <p><strong>${results.length}</strong> ${results.length === 1 ? 'peça' : 'peças'}</p>
          <div class="sort-control"><label class="sr-only" for="catalog-order">Ordenar por</label><select id="catalog-order" data-sort>${options(sortOptions, filters.ordem ?? 'relevancia')}</select></div>
        </div>
        <form data-form="catalog-search" class="catalog-search"><label class="sr-only" for="catalog-query">Pesquisar no catálogo</label><input type="search" id="catalog-query" name="q" placeholder="Pesquisar no catálogo" value="${escape(filters.q)}" maxlength="120"><button type="submit" class="icon-button" aria-label="Buscar no catálogo">${icon('Search')}</button></form>
        ${count || filters.q ? '<div class="active-filters">' + (filters.edicao ? '<span>Novidades</span>' : '') + Object.entries(filterGroups).filter(([key]) => filters[key]).map(([key, [, values]]) => '<span>' + escape(values[filters[key]]) + '</span>').join('') + '<a href="' + routes.catalog() + '">Limpar seleção</a></div>' : ''}
        ${results.length ? '<h2 class="sr-only">Peças do catálogo</h2>' + productGrid(results) : emptyState('Nenhuma peça encontrada.', 'Experimente outra busca ou ajuste seus filtros.', 'Ver todas as peças', routes.catalog())}
      </div>
    </div>
  </div>`;
}
export function collectionsView() {
  return `<div class="container page-space">
    ${breadcrumbs([['Coleções']])}<div class="page-heading"><h1>Coleções</h1><p>Duas maneiras de vestir FORMA.</p></div>
    <div class="collection-grid">${Object.entries(collections).map(([id, collection]) => `<article>
      <a href="${routes.catalog({ colecao: id })}">${image(collection.photo, collection.alt, '(max-width: 640px) 100vw, 50vw')}</a>
      <h2>${collection.name}</h2><p>${collection.description}</p>${buttonLink(collection.cta, routes.catalog({ colecao: id }), 'text-link', true)}
    </article>`).join('')}</div>
  </div>`;
}
export function favoritesView() {
  const saved = favoriteIds().map(getProduct);
  return `<div class="container page-space">${breadcrumbs([['Favoritos']])}<div class="page-heading"><h1>Favoritos</h1><p>Suas peças salvas para revisitar quando quiser.</p></div>
    <div data-favorites-view>${favoritesContent(saved)}</div>
  </div>`;
}
export const favoritesContent = (saved = favoriteIds().map(getProduct)) => saved.length ? '<h2 class="sr-only">Peças salvas</h2>' + productGrid(saved) :
  emptyState('Seus favoritos estão vazios.', 'Toque no coração de uma peça para salvá-la aqui.', 'Explorar coleção', routes.catalog());

export function gallery(product, quick = false) {
  const thumbnails = product.photos.map((number, index) => `<button type="button" data-action="gallery" data-index="${index}" aria-label="Exibir fotografia ${index + 1}" aria-pressed="${index === 0}">${image(number, '', '80px', 'loading="lazy"')}</button>`).join('');
  return `<div class="gallery" data-product="${product.id}" data-index="0">
    <div class="gallery-main" data-gallery-main>
      ${image(product.photos[0], product.alts[0], quick ? '(max-width: 700px) 90vw, 340px' : '(max-width: 700px) 92vw, 50vw', 'class="gallery-photo"')}
      ${quick ? '' : iconButton('Ampliar fotografia', 'ZoomIn', 'zoom')}
    </div>
    <div class="gallery-nav">${thumbnails}</div>
  </div>`;
}
export function productForm(product, quick = false) {
  return `<form class="purchase-form" data-form="purchase" data-id="${product.id}" novalidate>
    <p class="product-color"><span style="--swatch:${colors[product.color]}"></span> Cor: <strong>${product.color}</strong></p>
    ${product.sizes.length === 1 ? ' <p class="single-size">Tamanho: <strong>' + product.sizes[0] + '</strong></p>' :
      `<fieldset aria-describedby="${quick ? 'quick' : 'product'}-size-message">
        <legend>Tamanho</legend><div class="size-options">${product.sizes.map(size => `<label><input type="radio" name="size" value="${size}"><span>${size}</span></label>`).join('')}</div>
        <p class="form-message" id="${quick ? 'quick' : 'product'}-size-message" role="status"></p>
      </fieldset>`}
    <div class="purchase-quantity"><span>Quantidade</span>${quantity(1)}</div>
    <div class="purchase-actions"><button class="button button-primary" type="submit">Adicionar à sacola ${icon('ShoppingBag')}</button>${favoriteButton(product)}</div>
  </form>`;
}
export function productView(product) {
  const related = products.filter(item => item !== product && (item.categories.includes(product.category) || item.collections.some(id => product.collections.includes(id)))).slice(0, 4);
  return `<div class="container page-space">
    ${breadcrumbs([['Catálogo', routes.catalog()], [categories[product.category].name, routes.catalog({ categoria: product.category })], [product.name]])}
    <div class="product-layout">
      ${gallery(product)}
      <div class="product-info">
        <p class="eyebrow">${categories[product.category].name}</p><h1>${product.name}</h1>
        <p class="product-price">${money(product.price)}</p><p class="product-description">${product.description}</p>
        ${productForm(product)}
        ${product.sizes.length > 1 ? '<details class="product-details"><summary>Guia de medidas</summary>' + sizeGuide(product) + '</details>' : ''}
        <details class="product-details"><summary>Detalhes e composição</summary><p>${product.details}</p><p>Composição ilustrativa: ${product.material}.</p></details>
        <details class="product-details"><summary>Entrega e trocas</summary><p>Consulte o envio no checkout demonstrativo e veja como funciona o <a href="${routes.info('trocas')}">fluxo de trocas</a>.</p></details>
        <p class="demo-note">Materiais, medidas e disponibilidade são ilustrativos.</p>
      </div>
    </div>
    <section class="related"><div class="section-heading"><h2>Combine com</h2></div>${productGrid(related)}</section>
  </div>`;
}
function sizeGuide(product) {
  const numbers = /^\d+$/.test(product.sizes[0]);
  const label = numbers ? 'Cintura' : 'Tórax / busto';
  const measures = numbers ? [68, 72, 76, 80, 84] : [88, 96, 104, 112];
  return `<p>Medidas corporais de referência, em centímetros.</p><table><thead><tr><th scope="col">Tamanho</th><th scope="col">${label}</th></tr></thead><tbody>${product.sizes.map((size, index) => '<tr><th scope="row">' + size + '</th><td>' + measures[index] + '–' + (measures[index] + (numbers ? 3 : 7)) + ' cm</td></tr>').join('')}</tbody></table>`;
}
export function quickView(product) {
  return `<div class="quick-layout">${gallery(product, true)}<div><h3>${product.name}</h3><p class="product-price">${money(product.price)}</p><p>${product.description}</p>${productForm(product, true)}
    ${buttonLink('Ver página do produto', routes.product(product.slug), 'text-link', true)}</div></div>`;
}
export function bagContent(drawer = false) {
  const items = bagItems();
  if (!items.length) return emptyState('Sua sacola ainda está vazia.', 'Escolha uma peça para experimentar a compra.', 'Explorar coleção', routes.catalog());
  return `<div class="bag-layout"><div class="bag-items">${items.map(bagLine).join('')}</div>
    <div class="bag-summary"><div class="summary-total"><span>Subtotal</span><strong>${money(subtotal())}</strong></div><p>O envio é calculado na simulação de checkout.</p>
      ${buttonLink('Finalizar pedido', routes.checkout, 'button button-primary', true)}
      ${drawer ? buttonLink('Ver sacola', routes.bag, 'button button-secondary') + '<button class="text-link" type="button" data-action="close">Continuar comprando</button>' :
        buttonLink('Continuar comprando', routes.catalog(), 'text-link')}
    </div></div>`;
}
function bagLine({ product, key, quantity: amount, size }) {
  return `<article class="bag-line">
    <a href="${routes.product(product.slug)}" aria-label="Ver ${product.name}">${image(product.photos[0], product.alts[0], '100px', 'loading="lazy"')}</a>
    <div><h3><a href="${routes.product(product.slug)}">${product.name}</a></h3><p>${product.color} · ${size}</p>
      <p>${money(product.price)} por unidade</p>
      ${quantity(amount, product.name + ' (' + size + ')', key)}
      <button type="button" class="remove-link" data-action="remove" data-key="${escape(key)}">Remover<span class="sr-only"> ${product.name} (${size})</span></button>
    </div><strong>${money(product.price * amount)}</strong>
  </article>`;
}
export function bagView() {
  return `<div class="container page-space">${breadcrumbs([['Sacola']])}<div class="page-heading"><h1>Sua sacola</h1></div><div data-bag-content>${bagContent()}</div></div>`;
}
export const infoPages = {
  entrega: ['Entrega', 'No checkout, a modalidade de envio tem prazo e valor ilustrativos. Os pedidos são simulados.'],
  trocas: ['Trocas e devoluções', 'Em uma loja configurada, o atendimento pode orientar trocas e devoluções a partir do número do pedido. Nesta demonstração, os pedidos e os produtos são fictícios.'],
  privacidade: ['Privacidade', 'A sacola e os favoritos ficam no armazenamento local do seu navegador. Os dados de exemplo do checkout e da newsletter não são enviados à FORMA. O mapa incorporado é fornecido pelo Google. Você pode limpar a sacola e os favoritos pelas próprias páginas ou pelos controles do navegador.'],
  atendimento: ['Atendimento', 'A FORMA apresenta um fluxo demonstrativo de agendamento. Com um número configurado, o botão abre a conversa no WhatsApp. Ribeirão Preto é a região de referência da demonstração.'],
};
export function informationView(id) {
  if (!Object.hasOwn(infoPages, id)) return notFound();
  const [title, content] = infoPages[id];
  return `<div class="container page-space">${breadcrumbs([[title]])}<div class="page-heading"><h1>${title}</h1><p>${content}</p></div>${id === 'atendimento' ? whatsapp('inline-whatsapp') : ''}</div>`;
}
export function notFound() {
  return `<div class="container page-space">${breadcrumbs([['Página indisponível']])}<div class="page-heading"><h1>Página indisponível.</h1><p>Explore o catálogo para encontrar sua próxima peça.</p></div>${buttonLink('Voltar ao catálogo', routes.catalog(), 'button button-primary', true)}</div>`;
}

