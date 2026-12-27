/* Serves the game and the party rooms. No dependencies.
   Live updates use server-sent events; actions are small JSON POSTs. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Rooms, RoomError } = require('./rooms.js');

const PUBLIC = path.join(__dirname, 'public');
const SITE = 'https://kazillion.vercel.app'; // the one other origin allowed to use the party rooms
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 2048) { reject(new RoomError(413, 'Request too large.')); req.destroy(); } });
    req.on('end', () => { try { const v = JSON.parse(body || '{}'); resolve(v && typeof v === 'object' ? v : {}); } catch { reject(new RoomError(400, 'Bad request.')); } });
    req.on('error', reject);
  });
}

function createServer(options) {
  const rooms = new Rooms(options);
  const json = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };

  async function api(req, res, url) {
    const [, , , code, action] = url.pathname.split('/'); // /api/rooms/:code/:action
    if (req.method === 'POST') {
      const body = await readJson(req);
      if (!code) return json(res, 200, rooms.create(body.name, body.rounds));
      if (action === 'join') return json(res, 200, rooms.join(code, body.name));
      if (action === 'act') return json(res, 200, rooms.act(code, body.token, body));
    }
    if (req.method === 'GET' && action === 'events') {
      let open = false; const queue = [];
      const send = v => open ? res.write(`data: ${JSON.stringify(v)}\n\n`) : queue.push(v);
      const off = rooms.connect(code, url.searchParams.get('token'), send);
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' });
      open = true; queue.forEach(send);
      const beat = setInterval(() => res.write(': beat\n\n'), 20e3);
      res.on('close', () => { clearInterval(beat); off(); });
      return;
    }
    throw new RoomError(404, 'Not found.');
  }

  function file(req, res, url) {
    let name; try { name = decodeURIComponent(url.pathname); } catch { name = '/404'; }
    const full = path.join(PUBLIC, name === '/' ? 'index.html' : name);
    if (!full.startsWith(PUBLIC + path.sep) || !MIME[path.extname(full)]) return json(res, 404, { error: 'Not found.' });
    fs.readFile(full, (err, data) => {
      if (err) return json(res, 404, { error: 'Not found.' });
      res.writeHead(200, { 'content-type': MIME[path.extname(full)], 'cache-control': full.endsWith('.woff2') ? 'public, max-age=31536000' : 'no-cache', 'x-content-type-options': 'nosniff' });
      res.end(data);
    });
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') return json(res, 200, { ok: true });
    if (url.pathname === '/api/rooms' || url.pathname.startsWith('/api/rooms/')) {
      res.setHeader('vary', 'origin');
      if (req.headers.origin === SITE) res.setHeader('access-control-allow-origin', SITE);
      if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }); return res.end(); }
      return api(req, res, url).catch(e => {
        if (!(e instanceof RoomError)) console.error(e);
        if (!res.headersSent && !res.destroyed) json(res, e.status || 500, { error: e instanceof RoomError ? e.message : 'Something broke on the server.' });
      });
    }
    file(req, res, url);
  });
  server.on('close', () => rooms.close());
  return server;
}
module.exports = { createServer };
if (require.main === module) {
  const port = process.env.PORT || 3000;
  createServer().listen(port, () => console.log(`Kazillion is running on http://localhost:${port}`));
}
