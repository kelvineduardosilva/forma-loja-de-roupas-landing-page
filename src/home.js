import { categories, collections, products } from './catalog.js';
import { buttonLink, icon, image, productGrid, routes } from './ui.js';

const desktopAlts = [
  'Modelo com camiseta off-white e calça escura', 'Modelo com blusa preta e calça areia', 'Modelo com jaqueta oliva e calça escura',
  'Modelo com camisa de linho e jeans', 'Modelo com vestido areia e bolsa preta', 'Modelo com moletom cinza e calça oliva',
];
const mobileAlts = ['Três modelos em peças neutras de algodão e alfaiataria', 'Três modelos em linho, moletom e vestido areia'];

function heroPanel(first, second, firstAlt, secondAlt, sizes) {
  return `<div class="hero-panel">
    ${image(first, firstAlt, sizes, 'class="hero-layer" fetchpriority="high" decoding="async" data-layer="0"', true)}
    ${image(second, secondAlt, sizes, 'class="hero-layer" decoding="async" data-layer="1" aria-hidden="true"', true)}
  </div>`;
}
function hero() {
  return `<section class="hero" aria-label="Campanhas FORMA." data-campaign="0">
    <div class="hero-panels hero-desktop">${[1, 2, 3].map((n, i) => heroPanel(n, n + 3, desktopAlts[i], desktopAlts[i + 3], i === 1 ? '43vw' : '29vw')).join('')}</div>
    <div class="hero-panels hero-mobile">${heroPanel(7, 8, ...mobileAlts, '100vw')}</div>
    <div class="hero-shade"></div>
    <div class="hero-content">
      <p class="eyebrow hero-kicker"><span></span> Coleção contemporânea</p>
      <h1 aria-label="Vista sua própria essência."><span class="mask-line"><span>Vista sua própria</span></span><span class="mask-line"><span>essência.</span></span></h1>
      <p class="hero-description">Moda que acompanha seus movimentos, suas escolhas e sua maneira de viver.</p>
      <div class="hero-actions">
        ${buttonLink('Explorar coleção', routes.catalog(), 'button button-light', true)}
        ${buttonLink('Ver novidades', '#/novidades', 'button button-outline-light')}
      </div>
    </div>
    <div class="hero-controls" aria-label="Controles de campanha">
      <button type="button" data-campaign-select="0" aria-label="Campanha 1" aria-pressed="true">01</button>
      <span aria-hidden="true"></span>
      <button type="button" data-campaign-select="1" aria-label="Campanha 2" aria-pressed="false">02</button>
      <button type="button" data-campaign-pause aria-label="Pausar campanhas">${icon('Pause')}</button>
    </div>
  </section>`;
}
function categorySection() {
  return `<section class="container section-space categories-section">
    <div class="section-heading"><div><p class="eyebrow">Compre por categoria</p><h2>Encontre seu estilo.</h2></div><p>Diferentes formas de vestir. A mesma liberdade de ser você.</p></div>
    <div class="category-grid">${Object.entries(categories).map(([id, category]) => `<a href="${routes.catalog({ categoria: id })}" class="category-card">
      <div class="category-media">${image(category.photo, category.alt, '(max-width: 640px) 45vw, 25vw', 'loading="lazy" decoding="async"')}</div>
      <div class="category-caption"><span>${category.name}</span>${icon('ArrowUpRight')}</div>
    </a>`).join('')}</div>
  </section>`;
}
function productSection(id, title, description, selection, linkText, link) {
  return `<section id="${id}" class="container section-space product-section">
    <div class="section-heading"><div><h2>${title}</h2><p>${description}</p></div>${buttonLink(linkText, link, 'text-link', true)}</div>
    ${productGrid(selection)}
  </section>`;
}
function editorial() {
  return `<section class="editorial" aria-label="Editorial FORMA.">
    <div class="editorial-stage">
      <div class="editorial-panorama">
        ${image(37, 'Quatro modelos da FORMA em uma escadaria de pedra', '100vw', 'loading="lazy" decoding="async"')}
        <div class="editorial-copy"><h2><span class="mask-line"><span>O estilo começa</span></span><span class="mask-line"><span>em você.</span></span></h2><p>Peças que acompanham diferentes momentos, diferentes escolhas e diferentes maneiras de viver.</p></div>
      </div>
      <div class="editorial-collections">
        ${Object.entries(collections).map(([id, collection]) => `<article class="editorial-card">
          ${image(collection.photo, collection.alt, '(max-width: 759px) 100vw, 50vw', 'loading="lazy" decoding="async"')}
          <div class="editorial-card-copy"><h3>${collection.name}</h3><p>${collection.description}</p>${buttonLink(collection.cta, routes.catalog({ colecao: id }), 'button button-light', true)}</div>
        </article>`).join('')}
      </div>
    </div>
  </section>`;
}
function collectionsLinks() {
  return `<section class="container section-space collection-links">
    <h2>Coleções FORMA.</h2>
    <div>${Object.entries(collections).map(([id, collection]) => `<a href="${routes.catalog({ colecao: id })}"><span>${collection.name}<small>${collection.description}</small></span>${icon('ArrowUpRight')}</a>`).join('')}</div>
  </section>`;
}
const benefits = [
  ['Truck', 'Entrega', 'Consulte a opção de envio simulada.'],
  ['ShieldCheck', 'Pagamento seguro', 'Experimente o checkout demonstrativo.'],
  ['RefreshCcw', 'Trocas e devoluções', 'Conheça o fluxo de troca da loja.'],
  ['Headphones', 'Atendimento personalizado', 'Veja como funciona o agendamento.'],
];
function newsletter() {
  return `<div class="benefits"><div class="container">${benefits.map(([name, title, text]) => `<div>${icon(name)}<strong>${title}</strong><p>${text}</p></div>`).join('')}</div></div>
    <section class="newsletter">
      <div class="container"><div><h2>O próximo movimento é seu.</h2><p>Receba novidades, inspirações e informações sobre novas coleções.</p></div>
      <form data-form="newsletter" novalidate>
        <label for="newsletter-email">Seu e-mail</label>
        <div><input type="email" id="newsletter-email" name="email" placeholder="voce@exemplo.com" required aria-describedby="newsletter-note newsletter-message"><button class="button button-primary" type="submit">Inscrever-se ${icon('ArrowRight')}</button></div>
        <p id="newsletter-note">Inscrição demonstrativa. Use um e-mail de exemplo.</p>
        <p id="newsletter-message" class="form-message" role="status"></p>
      </form></div>
    </section>`;
}
export function home() {
  return hero() + categorySection() +
    productSection('novidades', 'Novidades que fazem sentido.', 'Peças versáteis para renovar suas possibilidades.', products.filter(product => product.isNew), 'Ver todas as novidades', routes.catalog({ edicao: 'novidades' })) +
    editorial() +
    productSection('mais-vendidos', 'Os favoritos de quem veste FORMA.', 'Uma seleção de essenciais para combinar de novo e de novo.', products.filter(product => product.isPopular), 'Ver catálogo', routes.catalog()) +
    collectionsLinks() + newsletter();
}

