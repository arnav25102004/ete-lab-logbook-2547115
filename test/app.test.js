'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { validateEntry } = require('../src/validate');
const { createApp } = require('../src/app');

test('validateEntry accepts and trims a good entry', () => {
  const r = validateEntry({ title: ' Lab 1 ', topic: 'Git', notes: 'ok' });
  assert.ok(r.ok);
  assert.strictEqual(r.value.title, 'Lab 1');
});
test('validateEntry rejects missing title, wrong types and long text', () => {
  assert.strictEqual(validateEntry({ topic: 'x' }).ok, false);
  assert.strictEqual(validateEntry({ title: 1, topic: 'x' }).ok, false);
  assert.strictEqual(validateEntry({ title: 'a'.repeat(121), topic: 'x' }).ok, false);
  assert.strictEqual(validateEntry(null).ok, false);
});

async function withServer(fn) {
  const server = createApp(null).listen(0);
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}
test('GET /api/info returns student details', async () => {
  await withServer(async (base) => {
    const j = await (await fetch(base + '/api/info')).json();
    assert.strictEqual(j.rollNo, '2547115');
    assert.strictEqual(j.student, 'Arnav Narula');
  });
});
test('GET /health reports degraded without a database', async () => {
  await withServer(async (base) => {
    const r = await fetch(base + '/health');
    assert.strictEqual(r.status, 503);
    assert.strictEqual((await r.json()).database, 'disconnected');
  });
});
test('POST /api/entries rejects invalid input before touching the DB', async () => {
  await withServer(async (base) => {
    const r = await fetch(base + '/api/entries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '' }) });
    assert.strictEqual(r.status, 400);
  });
});
