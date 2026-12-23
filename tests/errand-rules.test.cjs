const test = require('node:test');
const assert = require('node:assert/strict');
const r = require('../src/lib/utils/errandRules');

test('adding the same item twice merges the quantity, ignoring case and spaces', () => {
  let items = r.addItem([], '  Brookside   Milk ').items;
  items = r.addItem(items, 'brookside milk', 2).items;
  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 3);
});

test('empty names and too many items are refused without changing the list', () => {
  assert.equal(r.addItem([], '   ').ok, false);
  const full = Array.from({ length: 30 }, (_, i) => ({ name: `i${i}`, qty: 1 }));
  const res = r.addItem(full, 'one more');
  assert.equal(res.ok, false);
  assert.equal(res.items.length, 30);
});

test('quantity stays between 1 and 99', () => {
  assert.equal(r.addItem([], 'x', 0).items[0].qty, 1);
  assert.equal(r.addItem([{ name: 'x', qty: 98 }], 'x', 50).items[0].qty, 99);
});

const good = {
  items: [{ name: 'Milk', qty: 1 }], budget: 500, dropoff: { lat: -1.3, lng: 36.9, address: 'Embakasi' },
  riderPicksStore: true, name: 'Jackie', phone: '0712345678', paymentMethod: 'wallet',
};

test('a complete form is valid', () => assert.equal(r.validateErrandForm(good), null));

test('each missing piece is reported', () => {
  assert.match(r.validateErrandForm({ ...good, items: [] }), /at least one item/);
  assert.match(r.validateErrandForm({ ...good, budget: 10 }), /at least KES 50/);
  assert.match(r.validateErrandForm({ ...good, budget: 99999 }), /at most KES 20000/);
  assert.match(r.validateErrandForm({ ...good, dropoff: null }), /where we should deliver/);
  assert.match(r.validateErrandForm({ ...good, riderPicksStore: false, store: null }), /Choose a shop/);
  assert.match(r.validateErrandForm({ ...good, name: ' ' }), /your name/);
  assert.match(r.validateErrandForm({ ...good, phone: '12' }), /valid phone/);
  assert.match(r.validateErrandForm({ ...good, paymentMethod: 'mpesa', mpesaPhone: '1' }), /M-Pesa number/);
});

test('status text and progress', () => {
  assert.equal(r.statusLabel('picked_up'), 'Items bought, on the way to you');
  assert.match(r.statusLabel('awaiting_payment', 'mpesa'), /M-Pesa/);
  assert.equal(r.stepIndex('offered'), r.stepIndex('searching'));
  assert.ok(r.stepIndex('delivered') > r.stepIndex('accepted'));
});

test('change back is never negative', () => {
  assert.equal(r.changeBack(800, 650.5), 149.5);
  assert.equal(r.changeBack(800, 900), 0);
});
