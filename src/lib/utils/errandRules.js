// Pure rules for the "Shop for me" web pages (unit-tested in tests/errand-rules.test.cjs).

const STATUS_LABELS = {
  awaiting_payment: 'Waiting for payment',
  searching: 'Finding a rider to shop for you',
  offered: 'Finding a rider to shop for you',
  accepted: 'Rider is going to buy your items',
  picked_up: 'Items bought, on the way to you',
  delivered: 'Delivered',
  canceled: 'Canceled',
  failed: 'Delivery unsuccessful',
};

function statusLabel(status, paymentMethod) {
  if (status === 'awaiting_payment' && paymentMethod === 'mpesa') return 'Waiting for your M-Pesa payment';
  return STATUS_LABELS[status] || String(status || '');
}

const STEPS = ['awaiting_payment', 'searching', 'accepted', 'picked_up', 'delivered'];
/** 0-based position on the progress bar (offered counts as searching). */
function stepIndex(status) {
  const s = status === 'offered' ? 'searching' : status;
  return Math.max(0, STEPS.indexOf(s));
}

/** Trim, merge duplicates (same name, any case) and keep quantities between 1 and 99. */
function addItem(items, name, qty = 1, max = 30) {
  const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!clean) return { ok: false, error: 'Type what you want to buy', items };
  const q = Math.min(99, Math.max(1, Math.round(Number(qty) || 1)));
  const next = items.map((i) => ({ ...i }));
  const hit = next.find((i) => i.name.toLowerCase() === clean.toLowerCase());
  if (hit) {
    hit.qty = Math.min(99, hit.qty + q);
    return { ok: true, items: next };
  }
  if (next.length >= max) return { ok: false, error: `You can add up to ${max} items`, items };
  next.push({ name: clean, qty: q });
  return { ok: true, items: next };
}

function isValidKePhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  return (d.startsWith('254') && d.length === 12) || (d.startsWith('0') && d.length === 10) || d.length === 9;
}

/** First problem with the errand form, or null. cfg = { min_budget, max_budget }. */
function validateErrandForm(f, cfg = { min_budget: 50, max_budget: 20000 }) {
  if (!f.items || !f.items.length) return 'Add at least one item to buy';
  const budget = Number(f.budget);
  if (!Number.isFinite(budget) || budget < cfg.min_budget) return `Set a budget of at least KES ${cfg.min_budget}`;
  if (budget > cfg.max_budget) return `The budget can be at most KES ${cfg.max_budget}`;
  if (!f.dropoff) return 'Choose where we should deliver';
  if (!f.riderPicksStore && !f.store) return 'Choose a shop, or let the rider pick one';
  if (!String(f.name || '').trim()) return 'Enter your name';
  if (!isValidKePhone(f.phone)) return 'Enter a valid phone number';
  if (f.paymentMethod === 'mpesa' && !isValidKePhone(f.mpesaPhone || f.phone)) return 'Enter a valid M-Pesa number';
  return null;
}

/** Money that goes back to the wallet once the rider reports what the items cost. */
function changeBack(budget, itemCost) {
  return Math.max(0, Math.round(((Number(budget) || 0) - (Number(itemCost) || 0)) * 100) / 100);
}

module.exports = { statusLabel, stepIndex, addItem, isValidKePhone, validateErrandForm, changeBack, STEPS };
