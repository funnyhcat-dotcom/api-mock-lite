const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs, parsePort, parseDelay, load, normalizeRouteValue, createServer } = require('../src');

test('parse args file, port and delay', () => {
  const opts = parseArgs(['mock.json', '--port', '4000', '--delay=5']);
  assert.equal(opts.file, 'mock.json');
  assert.equal(opts.port, 4000);
  assert.equal(opts.delay, 5);
});

test('invalid port and delay are rejected', () => {
  assert.throws(() => parsePort('99999'), /Invalid port/);
  assert.throws(() => parseDelay('-1'), /Invalid delay/);
});

test('load routes with status object', () => {
  const file = path.join(os.tmpdir(), `mock-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify({ 'GET /users': [], 'POST /login': { status: 201, body: { ok: true } } }));
  const routes = load(file);
  assert.deepEqual(routes['GET /users'].body, []);
  assert.equal(routes['POST /login'].status, 201);
  fs.unlinkSync(file);
});

test('normalizes simple and advanced route values', () => {
  assert.deepEqual(normalizeRouteValue({ ok: true }), { status: 200, headers: {}, body: { ok: true } });
  assert.deepEqual(normalizeRouteValue({ status: 202, headers: { 'x-a': 'b' }, body: { ok: true } }), { status: 202, headers: { 'x-a': 'b' }, body: { ok: true } });
});

test('server returns mocked response', async () => {
  const server = createServer({ 'GET /hello': { status: 200, headers: {}, body: { hello: 'world' } } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/hello`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { hello: 'world' });
  await new Promise(resolve => server.close(resolve));
});
