import { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Heart, Menu, Minus, Pause, Play, Plus, Search, ShoppingBag, SlidersHorizontal, Truck, ShieldCheck, RefreshCcw, Headphones, X, ZoomIn, Check } from 'lucide-static';
import { categories, collections, money } from './catalog.js';
import { photoAttributes } from './photos.js';
import { isFavorite, MAX_QUANTITY } from './store.js';

const icons = { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Heart, Menu, Minus, Pause, Play, Plus, Search, ShoppingBag, SlidersHorizontal, Truck, ShieldCheck, RefreshCcw, Headphones, X, ZoomIn, Check };
export const icon = name => icons[name].replace('<svg', '<svg aria-hidden="true" focusable="false"');
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export const routes = {
  home: '#/',
  catalog: filters => '#/catalogo' + (filters && Object.keys(filters).length ? '?' + new URLSearchParams(filters) : ''),
  product: slug => '#/produto/' + slug,
  collections: '#/colecoes',
  favorites: '#/favoritos',
  bag: '#/sacola',
  checkout: '#/checkout',
  order: '#/pedido',
  privacy: '#/informacoes/privacidade',
  info: id => '#/informacoes/' + id,
};
export const logo = () => '<a class="wordmark" href="#/" aria-label="FORMA. Início">FORMA<span>.</span></a>';
export function buttonLink(label, href, className = 'button button-primary', arrow = false) {
  return `<a class="${className}" href="${escape(href)}">${escape(label)}${arrow ? icon('ArrowRight') : ''}</a>`;
}
export const iconButton = (label, name, action, attributes = '') =>
  `<button type="button" class="icon-button" aria-label="${escape(label)}" data-action="${action}" ${attributes}>${icon(name)}</button>`;

const whatsappSymbol = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" class="whatsapp-icon" fill="#25D366"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.29-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.69.63.71.22 1.36.19 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.04 21.8h-.01a9.86 9.86 0 0 1-5.02-1.37l-.36-.22-3.73.98 1-3.63-.24-.37a9.83 9.83 0 1 1 8.36 4.61m8.38-18.22A11.77 11.77 0 0 0 12.04.1C5.5.1.18 5.42.18 11.96c0 2.09.55 4.13 1.59 5.93L.08 24l6.25-1.64a11.86 11.86 0 0 0 5.7 1.45h.01c6.54 0 11.86-5.32 11.86-11.85 0-3.17-1.24-6.15-3.48-8.38"/></svg>';
export function configuredWhatsApp(value = import.meta.env.VITE_WHATSAPP_NUMBER ?? '', message = 'Olá! Gostaria de agendar um atendimento com a FORMA.') {
  const number = String(value).trim();
  return /^\d{10,15}$/.test(number) ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(message) : '';
}
export function whatsapp(className = '') {
  const label = 'Agendar atendimento';
  const url = configuredWhatsApp();
  const content = whatsappSymbol + `<span class="whatsapp-full">${label}</span><span class="whatsapp-short" aria-hidden="true">Agendar</span>`;
  return url
    ? `<a class="whatsapp ${className}" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Agendar atendimento pelo WhatsApp">${content}</a>`
    : `<button type="button" class="whatsapp ${className}" data-action="contact" aria-label="Agendar atendimento pelo WhatsApp">${content}</button>`;
}
export function siteHeader() {
  return `<div class="announcement">Loja demonstrativa da Cypher Sistemas</div>
    <div class="nav-shell">
      ${logo()}
      <nav class="desktop-nav" aria-label="Categorias">${Object.entries(categories).map(([id, category]) => buttonLink(category.name, routes.catalog({ categoria: id }), '')).join('')}
        <a href="${routes.collections}">Coleções</a>
      </nav>
      <div class="nav-tools">
        ${iconButton('Pesquisar', 'Search', 'search')}
        <a class="icon-button desktop-favorites" href="${routes.favorites}" aria-label="Favoritos">${icon('Heart')}<span class="nav-count" data-favorite-count hidden></span></a>
        <button class="icon-button nav-bag" type="button" data-action="bag" aria-label="Sacola de compras">${icon('ShoppingBag')}<span class="nav-count" data-bag-count>0</span></button>
        ${iconButton('Abrir menu', 'Menu', 'menu')}
      </div>
    </div>`;
}
const location = encodeURIComponent('Ribeirão Preto, São Paulo, Brasil');
export const mapLink = 'https://www.google.com/maps/search/?api=1&query=' + location;
const mapEmbed = 'https://maps.google.com/maps?q=' + location + '&z=12&hl=pt-BR&output=embed';

export function footer() {
  return `<div class="site-footer-grid container">
      <section class="footer-brand">${logo()}<p>Moda contemporânea para diferentes maneiras de viver.</p><p class="footer-note">Projeto demonstrativo desenvolvido pela Cypher Sistemas.</p></section>
      <section class="footer-map"><h2>Nossa região de referência</h2><p>Ribeirão Preto, São Paulo</p>
        <div class="footer-map-frame">
          <iframe title="Google Maps de Ribeirão Preto, São Paulo" src="${escape(mapEmbed)}" width="420" height="210" loading="lazy" referrerpolicy="no-referrer"></iframe>
        </div>
        ${whatsapp('footer-whatsapp')}
        <a class="footer-map-link" href="${escape(mapLink)}" target="_blank" rel="noopener noreferrer">Abrir no Google Maps ${icon('ArrowUpRight')}</a>
      </section>
      <div class="footer-links">
        <nav aria-label="Categorias do rodapé"><h2>Explore</h2>
          ${Object.entries(categories).map(([id, category]) => buttonLink(category.name, routes.catalog({ categoria: id }), '')).join('')}
          <a href="${routes.collections}">Coleções</a>
        </nav>
        <nav aria-label="Informações da loja"><h2>Informações</h2>
          <a href="${routes.info('entrega')}">Entrega</a>
          <a href="${routes.info('trocas')}">Trocas e devoluções</a>
          <a href="${routes.privacy}">Política de Privacidade e LGPD</a>
          <a href="${routes.info('atendimento')}">Atendimento</a>
        </nav>
      </div>
    </div>
    <div class="footer-bottom container"><span>© ${new Date().getFullYear()} FORMA. Todos os direitos reservados.</span><span>Loja demonstrativa · Brasil</span></div>`;
}

export function image(number, alt, sizes, attributes = '', deferred = false) {
  return `<img ${photoAttributes(number, sizes, { deferred })} alt="${escape(alt)}" ${attributes}>`;
}
export function favoriteButton(product) {
  const active = isFavorite(product.id);
  return `<button class="icon-button favorite-button" type="button" aria-label="Favoritar ${escape(product.name)}" aria-pressed="${active}" data-action="favorite" data-id="${product.id}">${icon('Heart')}</button>`;
}
export function productCard(product) {
  const [primary, second] = product.photos;
  const sizes = '(max-width: 640px) 45vw, (max-width: 980px) 30vw, 23vw';
  return `<article class="product-card">
    <div class="product-media">
      <a href="${routes.product(product.slug)}" class="product-image-link" aria-label="Ver ${product.name}">
        ${image(primary, product.alts[0], sizes, 'loading="lazy" decoding="async"')}
        ${image(second, '', sizes, 'class="product-alt" loading="lazy" decoding="async"')}
      </a>
      ${product.isNew ? '<span class="product-badge">Novidade</span>' : ''}
      ${favoriteButton(product)}
      ${iconButton('Visualização rápida de ' + product.name, 'Plus', 'quick', 'data-id="' + product.id + '"')}
    </div>
    <div class="product-caption">
      <h3><a href="${routes.product(product.slug)}">${product.name}</a></h3>
      <p>${categories[product.category].name} <span aria-hidden="true">·</span> ${product.color}</p>
      <strong>${money(product.price)}</strong>
    </div>
  </article>`;
}
export const productGrid = products => '<div class="product-grid">' + products.map(productCard).join('') + '</div>';
export function breadcrumbs(items = []) {
  return `<nav class="breadcrumbs" aria-label="Você está em"><ol><li><a href="#/">Início</a></li>${items.map(([label, href]) => '<li>' + (href ? buttonLink(label, href, '') : '<span aria-current="page">' + escape(label) + '</span>') + '</li>').join('')}</ol></nav>`;
}
export function quantity(value, context = '', key = '') {
  const suffix = key ? ' data-key="' + escape(key) + '"' : '';
  return `<div class="quantity" aria-label="Quantidade${context ? ' de ' + escape(context) : ''}">
    ${iconButton('Diminuir quantidade' + (context ? ' de ' + context : ''), 'Minus', 'minus', suffix + (value <= 1 ? ' disabled' : ''))}
    <output data-quantity>${value}</output>
    ${iconButton('Aumentar quantidade' + (context ? ' de ' + context : ''), 'Plus', 'plus', suffix + (value >= MAX_QUANTITY ? ' disabled' : ''))}
  </div>`;
}
export function emptyState(title, body, label, href) {
  return `<div class="empty"><h2>${title}</h2><p>${body}</p>${buttonLink(label, href, 'button button-primary', true)}</div>`;
}

