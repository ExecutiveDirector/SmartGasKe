const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const proxy = read('src/lib/server/backend.ts');
const sasapay = read('src/pages/api/payments/sasapay.ts');

test('backend proxy forwards bearer auth and the scoped guest order token', () => {
  assert.match(proxy, /req\.headers\.authorization/);
  assert.match(proxy, /req\.headers\[['"]x-order-token['"]\]/);
  assert.match(proxy, /['"]x-order-token['"]\s*:\s*orderToken/);
  assert.match(proxy, /Authorization\s*:\s*auth/);
});

test('SasaPay initiation and status requests use the backend proxy', () => {
  assert.match(sasapay, /path:\s*['"]\/payments\/sasapay\/initiate['"]/);
  assert.match(sasapay, /path:\s*`\/payments\/sasapay\/status\/\$\{id\}`/);
  assert.match(sasapay, /cleanId\(req\.body\?\.order_id\)/);
  assert.match(sasapay, /cleanId\(req\.query\.order_id\)/);
  assert.match(sasapay, /onlyMethods\(req, res, \[['"]GET['"], ['"]POST['"]\]\)/);
});

test('proxy preserves backend HTTP status and returns a safe 502 on network failure', () => {
  assert.match(proxy, /res\.status\(backendRes\.status\)\.json\(data\)/);
  assert.match(proxy, /res\.status\(502\)\.json\(\{ error: ['"]Could not reach the server/);
});
