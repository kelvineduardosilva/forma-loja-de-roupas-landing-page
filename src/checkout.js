import { money } from './catalog.js';
import { bagItems, clearBag, subtotal } from './store.js';
import { breadcrumbs, buttonLink, emptyState, escape, icon, routes } from './ui.js';

const delivery = { padrao: { name: 'Entrega padrão', price: 1490 }, retirada: { name: 'Retirada simulada', price: 0 } };
const payment = { pix: 'Pix simulado', boleto: 'Boleto simulado', cartao: 'Cartão simulado' };
const labels = ['Sacola', 'Identificação', 'Entrega', 'Pagamento', 'Revisão'];
const initial = () => ({ step: 0, name: '', email: '', destination: 'padrao', method: 'pix' });
let state = initial();
let order;

export const resetCheckout = () => { state = initial(); };
const deliveryCost = () => delivery[state.destination].price;

function summary(items, amount, shipping, includeItems = true) {
  return `${includeItems ? '<ul class="checkout-items">' + items.map(item => '<li><span>' + item.quantity + ' × ' + item.product.name + ' · ' + item.size + '</span><strong>' + money(item.quantity * item.product.price) + '</strong></li>').join('') + '</ul>' : ''}
    <div class="summary-total"><span>Subtotal</span><strong>${money(amount)}</strong></div>
    <div class="summary-total"><span>Envio simulado</span><strong>${money(shipping)}</strong></div>
    <div class="summary-total"><span>Total demonstrativo</span><strong>${money(amount + shipping)}</strong></div>`;
}
function choice(name, id, label, current) {
  return `<label class="checkout-choice"><input type="radio" name="${name}" value="${id}"${id === current ? ' checked' : ''} required><span>${label}</span></label>`;
}
function stepView() {
  switch (state.step) {
    case 0: return `<h2>Revise as peças</h2>
      ${summary(bagItems(), subtotal(), deliveryCost())}
      ${buttonLink('Editar sacola', routes.bag, 'text-link')}`;
    case 1: return `<h2>Identificação de exemplo</h2><p>Use informações fictícias. Você pode preencher os campos com um exemplo.</p>
      <button type="button" class="text-link" data-action="checkout-example">Preencher exemplo</button>
      <label>Nome de exemplo<input name="name" required maxlength="100" value="${escape(state.name)}" placeholder="Cliente Exemplo"></label>
      <label>E-mail de exemplo<input type="email" name="email" required maxlength="120" value="${escape(state.email)}" placeholder="cliente@example.com"></label>`;
    case 2: return `<h2>Escolha uma entrega</h2><p>Destino de exemplo: Ribeirão Preto, SP.</p>
      <fieldset><legend>Modalidade</legend>${Object.entries(delivery).map(([id, { name, price }]) => choice('destination', id, name + ' · ' + money(price), state.destination)).join('')}</fieldset>`;
    case 3: return `<h2>Escolha o pagamento</h2><p>As opções servem para experimentar o fluxo de compra.</p>
      <fieldset><legend>Forma de pagamento</legend>${Object.entries(payment).map(([id, name]) => choice('method', id, name, state.method)).join('')}</fieldset>`;
    default: return `<h2>Revise o pedido</h2><dl><dt>Identificação</dt><dd>${escape(state.name)} · ${escape(state.email)}</dd><dt>Entrega</dt><dd>${delivery[state.destination].name} · Ribeirão Preto, SP</dd><dt>Pagamento</dt><dd>${payment[state.method]}</dd></dl>
      ${summary(bagItems(), subtotal(), deliveryCost())}`;
  }
}
export function checkoutView() {
  if (!bagItems().length) return `<div class="container page-space">${breadcrumbs([['Checkout']])}${emptyState('Sua sacola está vazia.', 'Adicione uma peça para simular o pedido.', 'Explorar coleção', routes.catalog())}</div>`;
  return `<div class="container page-space">
    ${breadcrumbs([['Sacola', routes.bag], ['Checkout']])}
    <div class="page-heading"><h1>Checkout demonstrativo</h1><p>Use dados fictícios. Nenhum pagamento será processado.</p></div>
    <div class="checkout-layout">
      <div>
        <ol class="checkout-steps">${labels.map((label, i) => `<li ${i === state.step ? 'aria-current="step"' : ''} class="${i <= state.step ? 'reached' : ''}"><span>${i + 1}</span> ${label}</li>`).join('')}</ol>
        <form class="checkout-form" data-form="checkout">${stepView()}
          <div class="checkout-actions">
            ${state.step > 0 ? '<button type="button" data-action="checkout-back" class="button button-secondary">Voltar</button>' : ''}
            <button class="button button-primary" type="submit">${state.step === 4 ? 'Confirmar pedido demonstrativo' : 'Continuar'} ${icon('ArrowRight')}</button>
          </div>
        </form>
      </div>
      <aside class="checkout-summary"><h2>Resumo</h2>${summary(bagItems(), subtotal(), deliveryCost(), false)}</aside>
    </div>
  </div>`;
}
function saveStep(form) {
  const data = new FormData(form);
  if (state.step === 1) {
    state.name = String(data.get('name') ?? '').trim();
    state.email = String(data.get('email') ?? '').trim();
  }
  if (state.step === 2 && Object.hasOwn(delivery, data.get('destination'))) state.destination = data.get('destination');
  if (state.step === 3 && Object.hasOwn(payment, data.get('method'))) state.method = data.get('method');
}
export function previousStep(form) { saveStep(form); state.step = Math.max(0, state.step - 1); }
export function nextStep(form) {
  if (!bagItems().length) return 'empty';
  saveStep(form);
  if (state.step === 1 && !state.name) {
    form.elements.name.setCustomValidity('Preencha um nome de exemplo.');
    form.elements.name.reportValidity();
    return 'invalid';
  }
  if (state.step < 4) { state.step += 1; return 'next'; }
  const code = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase().padStart(8, '0');
  order = { id: 'FORMA-' + code, items: bagItems(), subtotal: subtotal(), shipping: deliveryCost() };
  resetCheckout();
  clearBag();
  return 'confirmed';
}
export function orderView() {
  return `<div class="container page-space">${breadcrumbs([['Pedido demonstrativo']])}
    ${order ? `<div class="order">
      <span class="order-check">${icon('Check')}</span><h1>Pedido demonstrativo concluído.</h1>
      <p>Pedido ${order.id}. Obrigado por experimentar a loja FORMA.</p>
      ${summary(order.items, order.subtotal, order.shipping)}
      ${buttonLink('Voltar à loja', routes.home, 'button button-primary', true)}
    </div>` : emptyState('Nenhum pedido nesta sessão.', 'Conclua uma simulação para ver o resumo aqui.', 'Voltar à loja', routes.home)}
  </div>`;
}

