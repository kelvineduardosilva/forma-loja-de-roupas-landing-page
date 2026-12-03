import { getProduct } from './catalog.js';

export const MAX_QUANTITY = 10;
const keys = { bag: 'forma:bag:v1', favorites: 'forma:favorites:v1' };
const state = { bag: [], favorites: [] };
const subscribers = new Set();

function validate(key, value) {
  if (!Array.isArray(value)) return [];
  if (key === 'favorites') return [...new Set(value.filter(id => typeof id === 'string' && getProduct(id)))];
  const entries = new Map();
  for (const item of value) {
    const product = item && getProduct(item.id);
    if (!product?.available || !product.sizes.includes(item.size) || !Number.isInteger(item.quantity) || item.quantity <= 0) continue;
    const key = itemKey(item);
    const quantity = Math.min(MAX_QUANTITY, item.quantity + (entries.get(key)?.quantity ?? 0));
    entries.set(key, { id: item.id, size: item.size, quantity });
  }
  return [...entries.values()];
}
function read(key, raw) {
  try { return validate(key, JSON.parse(raw)); } catch { return []; }
}
for (const [key, storageKey] of Object.entries(keys)) {
  try { state[key] = read(key, localStorage.getItem(storageKey)); } catch { /* Storage can be disabled. */ }
}
function notify(key) { subscribers.forEach(listener => listener(key)); }
function update(key, value) {
  state[key] = validate(key, value);
  try { localStorage.setItem(keys[key], JSON.stringify(state[key])); } catch { /* Keep this session usable. */ }
  notify(key);
}
window.addEventListener('storage', event => {
  if (event.key === null) {
    for (const key of Object.keys(keys)) { state[key] = []; notify(key); }
    return;
  }
  const key = Object.keys(keys).find(key => keys[key] === event.key);
  if (key) { state[key] = read(key, event.newValue); notify(key); }
});

export function itemKey({ id, size }) { return id + ':' + size; }
export const bagItems = () => state.bag.map(item => ({ ...item, key: itemKey(item), product: getProduct(item.id) }));
export const subtotal = () => bagItems().reduce((sum, item) => sum + item.product.price * item.quantity, 0);
export const bagCount = () => state.bag.reduce((sum, item) => sum + item.quantity, 0);
export const favoriteIds = () => [...state.favorites];
export const isFavorite = id => state.favorites.includes(id);
export function toggleFavorite(id) {
  update('favorites', isFavorite(id) ? state.favorites.filter(value => value !== id) : [...state.favorites, id]);
}
export function addToBag(id, size, quantity) {
  const item = { id, size, quantity };
  if (!validate('bag', [item]).length) return 0;
  const existing = state.bag.find(value => itemKey(value) === itemKey(item));
  const added = Math.min(quantity, MAX_QUANTITY - (existing?.quantity ?? 0));
  if (added > 0) update('bag', [...state.bag, { ...item, quantity: added }]);
  return added;
}
export function setQuantity(key, quantity) {
  update('bag', state.bag.map(item => itemKey(item) === key ? { ...item, quantity } : item));
}
export const clearBag = () => update('bag', []);
export const subscribe = listener => subscribers.add(listener);
