import {availableStockQuantity} from './supplier-availability.js';

// Older carts stored one numeric ID per unit. Merge duplicate lines before
// checking stock so a second line cannot bypass the limit.
export function restoreCart(raw) {
  let entries;
  try { entries = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(entries)) return [];
  const merged = new Map();
  for (const entry of entries) {
    const id = Number(entry?.productId ?? entry);
    const quantity = Number(entry?.quantity ?? 1);
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(quantity) || quantity < 1) continue;
    merged.set(id, (merged.get(id) || 0) + quantity);
  }
  return Array.from(merged, ([productId, quantity]) => ({productId, quantity}));
}

export function quantityIssue(product, quantity) {
  const available = product ? availableStockQuantity(product) : 0;
  if (!available) return 'Товар зараз недоступний. Перевірте кошик перед оформленням.';
  if (!Number.isInteger(quantity) || quantity < 1) return 'Вкажіть цілу кількість від 1.';
  if (quantity > 99) return 'В одному замовленні можна вибрати до 99 одиниць товару.';
  if (quantity > available) return 'Такої кількості зараз немає. Зменште кількість або зверніться до менеджера.';
  return '';
}

export function cartRowsForDisplay(cart, get, availability) {
  return cart.map(({productId,quantity},index) => {
    const product = get(productId);
    const issue = quantityIssue(product,quantity) ||
      (!availability(product).orderable ? 'Товар недоступний для замовлення. Видаліть його з кошика.' : '');
    return {product, quantity, index, issue};
  });
}

// Let a shopper reduce a stale quantity step by step without silently
// changing an existing order when the page opens.
export function changeQuantity(entry, product, next) {
  const issue = quantityIssue(product,next);
  if (issue && !(Number.isInteger(next) && next >= 1 && next < entry.quantity)) return issue;
  entry.quantity = next;
  return '';
}
