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
