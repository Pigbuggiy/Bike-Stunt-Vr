'use strict';
// Лобби + комнаты для Surron Stunt. Запуск: npm install && npm start
const http = require('http'), fs = require('fs'), path = require('path');
const NAME = /^[\p{L}\p{N}_-]{1,8}$/u, MAPS = new Set(['desert', 'city']), MAX = 10, TICK = 50, rooms = new Map();
const safe = (c, m) => { try { if (c.readyState === 1) c.send(JSON.stringify(m)); } catch (e) {} };
const num = v => (typeof v === 'number' && isFinite(v)) ? Math.max(-5000, Math.min(5000, Math.round(v * 100) / 100)) : 0;

function leave(c) {
  const r = c.room; if (!r) return;
  r.cl.delete(c.id); r.st.delete(c.id); c.room = null;
  for (const o of r.cl.values()) safe(o, { t: 'left', id: c.id });
  if (!r.cl.size) rooms.delete(r.n);
}
function enter(c, r) {
  let id = 1; while (r.cl.has(id)) id++;
  c.room = r; c.id = id; r.cl.set(id, c);
  safe(c, { t: 'joined', id, m: r.m, n: r.n });
}
function onMessage(c, raw) {
  const now = Date.now();
  c.tk = Math.min(80, (c.tk === undefined ? 80 : c.tk) + (now - (c.tl || now)) * 0.06); c.tl = now;
  if (--c.tk < 0) return;                       // лимит ~60 сообщений/сек на клиента
  let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
  if (!m || typeof m.t !== 'string') return;
  if (m.t === 'list') {
    safe(c, { t: 'rooms', l: [...rooms.values()].map(r => ({ n: r.n, m: r.m, c: r.cl.size })) });
  } else if (m.t === 'create' && !c.room) {
    if (typeof m.n !== 'string' || !NAME.test(m.n) || !MAPS.has(m.m)) return safe(c, { t: 'err', m: 'Неверное название' });
    if (rooms.has(m.n)) return safe(c, { t: 'err', m: 'Такое название уже занято' });
    if (rooms.size >= 200) return safe(c, { t: 'err', m: 'Сервер переполнен' });
    const r = { n: m.n, m: m.m, cl: new Map(), st: new Map(), dirty: false };
    rooms.set(r.n, r); enter(c, r);
  } else if (m.t === 'join' && !c.room) {
    const r = typeof m.n === 'string' ? rooms.get(m.n) : null;
    if (!r) return safe(c, { t: 'err', m: 'Комнаты не существует' });
    if (r.cl.size >= MAX) return safe(c, { t: 'err', m: 'Комната заполнена (10/10)' });
    enter(c, r);
  } else if (m.t === 's' && c.room && Array.isArray(m.d) && m.d.length === 9) {
    c.room.st.set(c.id, m.d.map(num)); c.room.dirty = true;
  }
}
function tick() {
  for (const r of rooms.values()) {
    if (!r.dirty) continue; r.dirty = false;
    const p = {}; for (const [id, d] of r.st) p[id] = d;
    for (const c of r.cl.values()) safe(c, { t: 'snap', p });
  }
}
module.exports = { onMessage, leave, tick, rooms };

if (require.main === module) {
  const { WebSocketServer } = require('ws'), ROOT = __dirname;
  const MIME = { '.html': 'text/html; charset=utf-8', '.glb': 'model/gltf-binary' };
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent((q.url || '/').split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, path.normalize(p));
    if (!(p === '/index.html' || p.startsWith('/models/')) || !f.startsWith(ROOT + path.sep)) { r.writeHead(404); return r.end('404'); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('404'); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  const wss = new WebSocketServer({ server: srv, maxPayload: 1024 });
  wss.on('connection', ws => {
    ws.alive = true; ws.on('pong', () => { ws.alive = true; });
    ws.on('message', d => onMessage(ws, d)); ws.on('close', () => leave(ws)); ws.on('error', () => { try { ws.terminate(); } catch (e) {} });
  });
  setInterval(tick, TICK);
  setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; try { ws.ping(); } catch (e) {} }), 15000);
  srv.listen(process.env.PORT || 8080, () => console.log('Surron Stunt server on :' + (process.env.PORT || 8080)));
}
