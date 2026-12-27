const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server.js');

test('only the Vercel site may use party rooms from another origin', async t => {
  const server = createServer(); await new Promise(r => server.listen(0, r)); t.after(() => { server.close(); server.closeAllConnections(); });
  const url = `http://localhost:${server.address().port}/api/rooms`, SITE = 'https://kazillion.vercel.app';
  const post = origin => fetch(url, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '{"name":"Ana"}' });
  const ok = await post(SITE); assert.equal(ok.status, 200); assert.equal(ok.headers.get('access-control-allow-origin'), SITE);
  assert.equal((await post('https://example.com')).headers.get('access-control-allow-origin'), null);
  const pre = await fetch(url, { method: 'OPTIONS', headers: { origin: SITE } });
  assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-headers'), 'content-type');
});
test('malformed requests are refused without bringing the server down', async t => {
  const server = createServer(); await new Promise(r => server.listen(0, r)); t.after(() => { server.close(); server.closeAllConnections(); });
  const { port } = server.address(), raw = text => new Promise((resolve, reject) => { const s = require('node:net').connect(port, () => s.write(text)); let out = ''; s.on('data', d => { out += d; }); s.on('close', () => resolve(out)); s.on('error', reject); });
  for (const path of ['//', '/%00.html', '/%zz', '/../server.js', '/%2e%2e/server.js', '/api/rooms/%00/events', '/api/rooms//act'])
    assert.match(await raw(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`), /^HTTP\/1\.1 40[04]/, path);
  const base = `http://localhost:${port}`, post = body => fetch(`${base}/api/rooms`, { method: 'POST', body });
  for (const body of ['', 'null', '[]', '{', '"x"', '{"name":{}}']) assert.ok([200, 400].includes((await post(body)).status), body);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  const page = await fetch(base); assert.equal(page.status, 200); assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
});
