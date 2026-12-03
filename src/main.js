import './fonts.css';
import './styles.css';
import { categories, getProduct, matchSearch, money, products } from './catalog.js';
import { addToBag, bagCount, bagItems, favoriteIds, isFavorite, MAX_QUANTITY, setQuantity, subscribe, toggleFavorite } from './store.js';
import { buttonLink, escape, footer, icon, iconButton, image, routes, siteHeader } from './ui.js';
import { home } from './home.js';
import { bagContent, bagView, catalogView, cleanFilters, collectionsView, favoritesContent, favoritesView, filtersForm, informationView, notFound, productView, quickView } from './shop.js';
import { checkoutView, nextStep, orderView, previousStep, resetCheckout } from './checkout.js';
import { privacyView } from './privacy.js';

const main = document.querySelector('main');
const head = document.querySelector('.site-header');
const siteFooter = document.querySelector('.site-footer');
const dialog = document.querySelector('.dialog');
const toast = document.querySelector('.toast');
const brandTitle = 'FORMA. | Vista sua própria essência.';
const defaultDescription = document.querySelector('meta[name="description"]').content;
const privacyPath = routes.privacy.slice(1);
const scrollKey = 'forma:reload-scroll:v1';
const savedScroll = readReloadScroll();
const previousRestoration = history.scrollRestoration;
let route = { path: '', filters: {} };
let stopMotion;
let stopReveals;

let returnFocus;
let modalType;
let toastTimer;

head.innerHTML = siteHeader();
siteFooter.innerHTML = footer();
const reveals = import('./reveals.js');
reveals.then(({ mountReveals }) => mountReveals(siteFooter)).catch(reportMotionError);

function reportMotionError(error) {
  console.error('Falha ao iniciar as animações da FORMA.', error);
}

function readReloadScroll() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(scrollKey));
    sessionStorage.removeItem(scrollKey);
    if (performance.getEntriesByType('navigation')[0]?.type === 'reload' &&
      saved?.hash === location.hash && Number.isFinite(saved.y)) return saved;
  } catch { /* Let the browser restore the scroll if storage is unavailable. */ }
  return null;
}

function readRoute() {
  const hash = location.hash.startsWith('#/') ? location.hash.slice(1) : '';
  const split = hash.indexOf('?');
  const path = (split < 0 ? hash : hash.slice(0, split)) || '/';
  const params = new URLSearchParams(split < 0 ? '' : hash.slice(split + 1));
  return { path, hash: location.hash, filters: cleanFilters(params), section: params.get('secao') };
}
function updateMeta(title = brandTitle, description = defaultDescription) {
  document.title = title;
  document.querySelector('meta[name="description"]').content = description;
  document.querySelector('meta[property="og:title"]').content = title;
  document.querySelector('meta[property="og:description"]').content = description;
}
function go(hash) {
  if (location.hash === hash) renderRoute(true);
  else location.hash = hash;
}
function focusMain() { main.focus({ preventScroll: true }); }
function showPrivacySection(section, moveFocus) {
  const links = [...main.querySelectorAll('[data-privacy-section]')];
  const current = links.find(link => link.dataset.privacySection === section);
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (!current) return false;
  const target = document.getElementById('privacidade-' + section);
  const hash = location.hash;
  const alignSection = () => {
    if (target.isConnected && location.hash === hash) target.scrollIntoView({ block: 'start' });
  };
  alignSection();
  if (moveFocus) {
    target.focus({ preventScroll: true });
  } else {
    const alignAfterLoad = () => requestAnimationFrame(alignSection);
    if (document.readyState === 'complete') alignAfterLoad();
    else window.addEventListener('load', alignAfterLoad, { once: true });
  }
  return true;
}

function renderRoute(moveFocus = false, restoreY = null) {
  const next = readRoute();
  const wasHome = route.path === '/' || route.path === '/novidades';
  const isHome = next.path === '/' || next.path === '/novidades';
  const samePrivacy = next.path === privacyPath && route.path === privacyPath;
  if (route.path === '/checkout' && next.path !== '/checkout') resetCheckout();
  route = next;
  if (dialog.open) closeDialog(false);
  if (!samePrivacy && (!isHome || !wasHome || !main.querySelector('.hero'))) {
    updateMeta();
    stopMotion?.();
    stopMotion = undefined;
    stopReveals?.();
    stopReveals = undefined;
    const [part, id] = route.path.slice(1).split('/');
    let content;
    switch (part) {
      case '': case 'novidades': content = home(); break;
      case 'catalogo': content = catalogView(route.filters); break;
      case 'colecoes': content = collectionsView(); break;
      case 'favoritos': content = favoritesView(); break;
      case 'sacola': content = bagView(); break;
      case 'checkout': content = checkoutView(); break;
      case 'pedido': content = orderView(); break;
      case 'produto': {
        const product = getProduct(id);
        content = product ? productView(product) : notFound();
        if (product) updateMeta(product.name + ' | FORMA.', product.description);
        break;
      }
      case 'informacoes': content = route.path === privacyPath ? privacyView() : informationView(id); break;
      default: content = notFound();
    }
    main.innerHTML = content;
    if (!isHome && part !== 'produto') updateMeta((main.querySelector('h1, .empty h2')?.textContent ?? 'Loja') + ' | FORMA.');
    const page = main.firstElementChild;
    let ready = Promise.resolve();
    if (isHome) {
      const hero = page;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) hero.classList.add('hero-preparing');
      prioritizeHero();
      ready = import('./motion.js').then(({ mountMotion }) => {
        if (page !== main.firstElementChild) return;
        stopMotion = mountMotion(main);
      }).catch(error => {
        hero.classList.remove('hero-preparing');
        reportMotionError(error);
      });
    }
    ready.then(async () => {
      if (page !== main.firstElementChild) return;
      if (isHome && restoreY !== null && location.hash === savedScroll.hash) window.scrollTo(0, restoreY);
      const { mountReveals } = await reveals;
      if (page === main.firstElementChild) stopReveals = mountReveals(main);
    }).catch(reportMotionError);
  }
  for (const link of head.querySelectorAll('.desktop-nav a')) {
    if (link.getAttribute('href') === location.hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (route.path === privacyPath && showPrivacySection(route.section, moveFocus)) return;
  if (restoreY !== null) {
    window.scrollTo(0, restoreY);
  } else if (route.path === '/novidades') {
    const target = document.querySelector('#novidades');
    target?.scrollIntoView({ block: 'start' });
    if (moveFocus) {
      const title = target?.querySelector('h2');
      title?.setAttribute('tabindex', '-1');
      title?.focus({ preventScroll: true });
    }
  } else {
    window.scrollTo(0, 0);
    if (moveFocus) focusMain();
  }
}
function prioritizeHero() {
  const selector = matchMedia('(max-width: 759px)').matches ? '.hero-mobile' : '.hero-desktop';
  for (const image of main.querySelectorAll(selector + ' [data-layer="0"][data-src]')) {
    image.srcset = image.dataset.srcset;
    image.src = image.dataset.src;
    delete image.dataset.src;
    delete image.dataset.srcset;
  }
}

function openDialog(type, title, content, panel = '') {
  if (!dialog.open) returnFocus = document.activeElement;
  modalType = type;
  dialog.className = 'dialog ' + panel;
  dialog.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${escape(title)}</h2>${iconButton('Fechar', 'X', 'close')}</div><div class="dialog-body">${content}</div>`;
  if (!dialog.open) dialog.showModal();
  document.documentElement.classList.add('dialog-open');
  const focus = dialog.querySelector('[data-initial-focus]') ?? dialog.querySelector('[data-action="close"]');
  focus?.focus();
}
function closeDialog(restore = true) {
  if (!dialog.open) return;
  dialog.close();
  modalType = undefined;
  document.documentElement.classList.remove('dialog-open');
  if (restore) {
    if (returnFocus?.isConnected && returnFocus.getClientRects().length && !dialog.contains(returnFocus)) returnFocus.focus();
    else focusMain();
  }
  returnFocus = undefined;
}
dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
let pressOnBackdrop = false;
dialog.addEventListener('pointerdown', event => { pressOnBackdrop = event.target === dialog; });
dialog.addEventListener('click', event => { if (event.target === dialog && pressOnBackdrop) closeDialog(); });

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => { toast.classList.remove('visible'); }, 2800);
}
function showSearch() {
  openDialog('search', 'Pesquisar peças', `<form class="search-form" data-form="search">
    <label for="global-query">O que você procura?</label><div><input type="search" id="global-query" name="q" maxlength="120" placeholder="Ex.: camisa de linho" autocomplete="off" data-initial-focus><button class="button button-primary" type="submit">Pesquisar</button></div>
    </form><div data-search-results></div>`, 'dialog-search');
  renderSearch('');
}
function renderSearch(value) {
  const results = dialog.querySelector('[data-search-results]');
  if (!value.trim()) { results.innerHTML = '<p class="search-note">Busque por nome, material, categoria ou coleção.</p>'; return; }
  const found = products.filter(product => matchSearch(product, value));
  results.innerHTML = `<p class="search-note" role="status">${found.length ? found.length + (found.length === 1 ? ' peça encontrada' : ' peças encontradas') : 'Nenhuma peça encontrada.'}</p>
    ${found.slice(0, 5).map(product => `<a class="search-result" href="${routes.product(product.slug)}">
      ${image(product.photos[0], '', '50px')}<span>${product.name}<small>${money(product.price)}</small></span>${icon('ArrowUpRight')}</a>`).join('')}
    ${found.length ? buttonLink('Ver todos os resultados', routes.catalog({ q: value.trim() }), 'text-link', true) : ''}`;
}
function showBag() {
  openDialog('bag', 'Sua sacola', '<div data-bag-content>' + bagContent(true) + '</div>', 'dialog-drawer');
}
function showMenu() {
  openDialog('menu', 'Menu', `<nav class="mobile-menu" aria-label="Menu principal">
    ${Object.entries(categories).map(([id, category]) => buttonLink(category.name, routes.catalog({ categoria: id }), '', true)).join('')}
    ${buttonLink('Coleções', routes.collections, '', true)}${buttonLink('Favoritos', routes.favorites, '', true)}
    <button type="button" data-action="search">Pesquisar ${icon('Search')}</button>
  </nav>`, 'dialog-drawer');
}
function showZoom(gallery) {
  const product = getProduct(gallery.dataset.product);
  const index = Number(gallery.dataset.index);
  openDialog('zoom', 'Fotografias de ' + product.name,
    `<div class="zoom-view" data-zoom-product="${product.id}" data-index="${index}">
      <div data-zoom-image>${image(product.photos[index], product.alts[index], '(max-width: 760px) 90vw, 640px')}</div>
      <div class="zoom-actions">${iconButton('Fotografia anterior', 'ChevronLeft', 'zoom-prev')}<span data-zoom-count>${index + 1} / 2</span>${iconButton('Próxima fotografia', 'ChevronRight', 'zoom-next')}</div>
    </div>`, 'dialog-zoom');
}
function switchGallery(gallery, index) {
  const product = getProduct(gallery.dataset.product);
  gallery.dataset.index = String(index);
  const current = gallery.querySelector('.gallery-photo');
  current.outerHTML = image(product.photos[index], product.alts[index], current.sizes, 'class="gallery-photo"');
  gallery.querySelectorAll('.gallery-nav button').forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
}
function switchZoom(direction) {
  const zoom = dialog.querySelector('.zoom-view');
  if (!zoom) return;
  const product = getProduct(zoom.dataset.zoomProduct);
  const index = (Number(zoom.dataset.index) + direction + 2) % 2;
  zoom.dataset.index = String(index);
  zoom.querySelector('[data-zoom-image]').innerHTML = image(product.photos[index], product.alts[index], '(max-width: 760px) 90vw, 640px');
  zoom.querySelector('[data-zoom-count]').textContent = (index + 1) + ' / 2';
}

function refreshBag() {
  for (const target of document.querySelectorAll('[data-bag-content]')) {
    if (target.closest('dialog') && modalType !== 'bag') continue;
    const focused = document.activeElement;
    const action = focused?.dataset.action;
    const key = focused?.dataset.key;
    target.innerHTML = bagContent(Boolean(target.closest('dialog')));
    if (key && action) {
      const replacement = [...target.querySelectorAll('button[data-key]')].find(button => button.dataset.key === key && button.dataset.action === action && !button.disabled);
      replacement?.focus({ preventScroll: true });
      if (!replacement && !focused.isConnected && dialog.open) dialog.querySelector('[data-action="close"]')?.focus();
    }
  }
}
function counts() {
  const count = bagCount();
  const favorites = favoriteIds().length;
  head.querySelector('[data-bag-count]').textContent = count;
  head.querySelector('.nav-bag').setAttribute('aria-label', 'Sacola de compras, ' + count + (count === 1 ? ' peça' : ' peças'));
  const counter = head.querySelector('[data-favorite-count]');
  counter.textContent = favorites;
  counter.hidden = !favorites;
}
subscribe(key => {
  counts();
  if (key === 'bag') refreshBag();
  else {
    for (const button of document.querySelectorAll('[data-action="favorite"]')) {
      button.setAttribute('aria-pressed', String(isFavorite(button.dataset.id)));
    }
    const target = main.querySelector('[data-favorites-view]');
    if (target) {
      const needsFocus = target.contains(document.activeElement);
      target.innerHTML = favoritesContent();
      if (needsFocus) (target.querySelector('[data-action="favorite"]') ?? target.querySelector('a'))?.focus({ preventScroll: true });
    }
  }
});
function changeQuantity(button, delta) {
  if (button.dataset.key) {
    const item = bagItems().find(item => item.key === button.dataset.key);
    if (item) setQuantity(item.key, Math.min(MAX_QUANTITY, Math.max(1, item.quantity + delta)));
    return;
  }
  const group = button.closest('.quantity');
  const output = group.querySelector('[data-quantity]');
  const amount = Math.min(MAX_QUANTITY, Math.max(1, Number(output.textContent) + delta));
  output.textContent = amount;
  group.querySelector('[data-action="minus"]').disabled = amount <= 1;
  group.querySelector('[data-action="plus"]').disabled = amount >= MAX_QUANTITY;
}
function checkoutStep() {
  main.innerHTML = checkoutView();
  const title = main.querySelector('.checkout-form h2, .empty h2');
  title?.setAttribute('tabindex', '-1');
  title?.focus({ preventScroll: true });
  title?.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) {
    const link = event.target.closest('a[href^="#/"]');
    if (link && (link.hash === location.hash || (dialog.open && dialog.contains(link))) &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      go(link.hash);
    }
    return;
  }
  const { action, id } = trigger.dataset;
  switch (action) {
    case 'search': showSearch(); break;
    case 'menu': showMenu(); break;
    case 'bag': showBag(); break;
    case 'close': closeDialog(); break;
    case 'contact': openDialog('contact', 'Agendar atendimento', '<p>O WhatsApp desta loja demonstrativa está sem número configurado.</p><p>O agendamento estará disponível quando a loja tiver um contato configurado.</p>'); break;
    case 'filters': openDialog('filters', 'Filtros', filtersForm(route.filters, true), 'dialog-drawer'); break;
    case 'clear-filters': event.preventDefault(); go(trigger.hash); break;
    case 'quick': { const product = getProduct(id); if (product) openDialog('quick', 'Visualização rápida', quickView(product), 'dialog-quick'); break; }
    case 'favorite': toggleFavorite(id); showToast(isFavorite(id) ? 'Peça adicionada aos favoritos.' : 'Peça removida dos favoritos.'); break;
    case 'remove': setQuantity(trigger.dataset.key, 0); announceBag(); break;
    case 'minus': changeQuantity(trigger, -1); if (trigger.dataset.key) announceBag(); break;
    case 'plus': changeQuantity(trigger, 1); if (trigger.dataset.key) announceBag(); break;
    case 'gallery': switchGallery(trigger.closest('.gallery'), Number(trigger.dataset.index)); break;
    case 'zoom': showZoom(trigger.closest('.gallery')); break;
    case 'zoom-prev': switchZoom(-1); break;
    case 'zoom-next': switchZoom(1); break;
    case 'checkout-example': {
      const form = trigger.form;
      form.elements.name.value = 'Cliente Exemplo';
      form.elements.name.setCustomValidity('');
      form.elements.email.value = 'cliente@example.com';
      break;
    }
    case 'checkout-back': previousStep(trigger.form); checkoutStep(); break;
  }
});
function announceBag() {
  const status = dialog.open && modalType === 'bag' ? dialog.querySelector('.dialog-heading h2') : null;
  if (status) status.textContent = 'Sua sacola (' + bagCount() + ')';
  else showToast('Sacola atualizada.');
}
document.addEventListener('input', event => {
  if (event.target.id === 'global-query') renderSearch(event.target.value);
  if (event.target.name === 'name' && event.target.form?.dataset.form === 'checkout') event.target.setCustomValidity('');
  if (event.target.id === 'newsletter-email') {
    event.target.removeAttribute('aria-invalid');
    document.querySelector('#newsletter-message').textContent = '';
  }
});
document.addEventListener('change', event => {
  if (event.target.matches('[data-sort]')) go(routes.catalog({ ...route.filters, ordem: event.target.value }));
  if (event.target.name === 'size') {
    const fieldset = event.target.closest('fieldset');
    fieldset.querySelector('.form-message').textContent = '';
    fieldset.removeAttribute('aria-invalid');
  }
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const data = new FormData(form);
  switch (form.dataset.form) {
    case 'search': go(routes.catalog(data.get('q').trim() ? { q: data.get('q').trim() } : {})); break;
    case 'catalog-search': {
      const { q, ...other } = route.filters;
      const query = data.get('q').trim();
      go(routes.catalog({ ...other, ...(query ? { q: query } : {}) }));
      break;
    }
    case 'filters': {
      const filters = Object.fromEntries([...data].filter(([, value]) => value));
      if (route.filters.q) filters.q = route.filters.q;
      if (route.filters.ordem) filters.ordem = route.filters.ordem;
      if (route.filters.edicao) filters.edicao = route.filters.edicao;
      go(routes.catalog(filters));
      break;
    }
    case 'purchase': {
      const product = getProduct(form.dataset.id);
      const size = data.get('size') ?? (product.sizes.length === 1 ? product.sizes[0] : '');
      if (!product.sizes.includes(size)) {
        const fieldset = form.querySelector('fieldset');
        fieldset.setAttribute('aria-invalid', 'true');
        fieldset.querySelector('.form-message').textContent = 'Selecione um tamanho para continuar.';
        fieldset.querySelector('input')?.focus();
        break;
      }
      const quantity = Number(form.querySelector('[data-quantity]').textContent);
      const added = addToBag(product.id, size, quantity);
      showBag();
      dialog.querySelector('.dialog-heading h2').textContent = added ? 'Adicionado à sacola' : 'Limite de quantidade atingido';
      break;
    }
    case 'checkout': {
      const result = nextStep(form);
      if (result === 'confirmed') go(routes.order);
      else if (result !== 'invalid') checkoutStep();
      break;
    }
    case 'newsletter': {
      const input = form.elements.email;
      const message = form.querySelector('#newsletter-message');
      if (!input.validity.valid) {
        input.setAttribute('aria-invalid', 'true');
        message.textContent = 'Informe um e-mail válido para continuar.';
        input.focus();
      } else {
        form.reset();
        input.removeAttribute('aria-invalid');
        message.textContent = 'Inscrição demonstrativa concluída.';
      }
      break;
    }
  }
});
let touchStart;
document.addEventListener('touchstart', event => {
  if (event.target.closest('.gallery-main, [data-zoom-image]') && event.touches.length === 1) {
    const touch = event.touches[0];
    touchStart = [touch.clientX, touch.clientY];
  } else touchStart = undefined;
}, { passive: true });
document.addEventListener('touchend', event => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart[0];
  const dy = touch.clientY - touchStart[1];
  touchStart = undefined;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  const gallery = event.target.closest('.gallery');
  if (gallery) switchGallery(gallery, 1 - Number(gallery.dataset.index));
  else if (modalType === 'zoom') switchZoom(dx > 0 ? -1 : 1);
}, { passive: true });
document.addEventListener('keydown', event => {
  if (modalType !== 'zoom' || !dialog.open) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    switchZoom(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.scrollIntoView(); focusMain(); });
window.addEventListener('hashchange', () => renderRoute(true));
window.addEventListener('pagehide', event => {
  if (event.persisted || route.hash !== location.hash) return;
  try {
    sessionStorage.setItem(scrollKey, JSON.stringify({ hash: location.hash, y: window.scrollY }));
  } catch { /* Storage can be disabled. */ }
});
if (savedScroll && previousRestoration) {
  history.scrollRestoration = 'manual';
  const restoreMode = () => { history.scrollRestoration = previousRestoration; };
  if (document.readyState === 'complete') restoreMode();
  else window.addEventListener('load', restoreMode, { once: true });
}
counts();
renderRoute(false, savedScroll?.y ?? null);

