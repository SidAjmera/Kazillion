/* Live party rooms, held in memory. The server owns the clock and the scoring. */
const crypto = require('node:crypto');
const KZ = require('./public/js/engine.js');

const MAX_ROOMS = 500, MAX_PLAYERS = 12, MAX_ROUNDS = 50;
const IDLE_MS = 30 * 60e3, EMPTY_MS = 10 * 60e3, OFFLINE_HOST_MS = 8e3, GONE_MS = 60e3, MAX_STREAMS = 4;

class RoomError extends Error { constructor(status, message) { super(message); this.status = status; } }

const cleanName = s => [...String(s || '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();
const cleanRounds = n => Math.min(MAX_ROUNDS, Math.max(1, Math.floor(Number(n)) || KZ.ROUNDS));

class Rooms {
  constructor({ seconds = KZ.SECONDS, revealMs = 9000, graceMs = 5000, takeoverMs = 1500 } = {}) {
    this.map = new Map(); this.seconds = seconds; this.revealMs = revealMs; this.graceMs = graceMs; this.takeoverMs = takeoverMs;
    this.sweeper = setInterval(() => this.sweep(), 60e3); this.sweeper.unref();
  }

  get(code) {
    const room = this.map.get(KZ.cleanCode(String(code)));
    if (!room) throw new RoomError(404, 'That room does not exist or has closed. Check the code.');
    return room;
  }
  create(name, rounds) {
    if (this.map.size >= MAX_ROOMS) throw new RoomError(503, 'All rooms are in use. Try again in a few minutes.');
    let code; do code = KZ.newCode(4); while (this.map.has(code));
    const room = { code, phase: 'lobby', rounds: cleanRounds(rounds), round: 0, players: [], hostId: null, ownerId: null, prompt: null, timer: null, touched: Date.now() };
    this.map.set(code, room);
    try { return this.join(code, name); } catch (e) { this.map.delete(code); throw e; }
  }
  join(code, name) {
    const room = this.get(code); name = cleanName(name);
    if (!name) throw new RoomError(400, 'Enter a name first.');
    room.touched = Date.now();
    const twin = room.players.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (twin && !twin.streams.size && Date.now() - twin.offlineAt >= this.takeoverMs) { // they closed the tab and came back
      twin.token = crypto.randomBytes(18).toString('hex'); twin.offlineAt = Date.now();
      return { code: room.code, token: twin.token, id: twin.id };
    }
    if (twin) throw new RoomError(409, 'Someone in that room already has that name.');
    if (room.players.length >= MAX_PLAYERS) this.dropGone(room);
    if (room.players.length >= MAX_PLAYERS) throw new RoomError(409, `That room is full (${MAX_PLAYERS} players).`);
    const p = { id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(18).toString('hex'), name, score: 0, streams: new Set(), offlineAt: Date.now(), done: false, item: null, penalty: 0, tried: new Set() };
    if (room.phase === 'play') p.done = p.late = true; // joins properly from the next round
    room.players.push(p); room.ownerId ??= p.id; room.hostId ??= p.id;
    this.push(room);
    return { code: room.code, token: p.token, id: p.id };
  }
  player(room, token) {
    const p = room.players.find(p => p.token === token);
    if (!p) throw new RoomError(403, 'You are no longer in this room. Join again.');
    return p;
  }

  // Players who have been away for a while and would only clutter the list.
  dropGone(room) {
    room.players = room.players.filter(p => p.streams.size || Date.now() - p.offlineAt < GONE_MS);
    for (const k of ['ownerId', 'hostId']) if (!room.players.some(p => p.id === room[k])) room[k] = (room.players.find(p => p.streams.size) || room.players[0])?.id ?? null;
  }

  // send(view) for each update; send(null) means the stream is over.
  connect(code, token, send) {
    const room = this.get(code), p = this.player(room, token);
    if (p.streams.size >= MAX_STREAMS) { const oldest = p.streams.values().next().value; p.streams.delete(oldest); oldest(null); }
    p.streams.add(send); p.offlineAt = null; room.touched = Date.now();
    if (p.id === room.ownerId) room.hostId = p.id; // whoever opened the room gets it back
    this.push(room); this.rehost(room);
    return () => {
      p.streams.delete(send);
      if (p.streams.size) return;
      p.offlineAt = room.touched = Date.now(); this.push(room);
      setTimeout(() => this.maybeEnd(room), this.graceMs + 20).unref(); // a refresh keeps your place
      setTimeout(() => this.rehost(room), OFFLINE_HOST_MS).unref();
    };
  }
  rehost(room) {
    const host = room.players.find(p => p.id === room.hostId);
    if (host && (host.streams.size || Date.now() - host.offlineAt < OFFLINE_HOST_MS - 50)) return;
    const next = room.players.find(p => p.streams.size);
    if (next) { room.hostId = next.id; this.push(room); }
  }

  act(code, token, msg) {
    const room = this.get(code), p = this.player(room, token);
    room.touched = Date.now();
    const hostOnly = () => { if (p.id !== room.hostId) throw new RoomError(403, 'Only the host can do that.'); };
    switch (msg.type) {
      case 'ping': return { ok: true };
      case 'rounds': hostOnly(); if (room.phase === 'lobby') { room.rounds = cleanRounds(msg.rounds); this.push(room); } return { ok: true };
      case 'start':
        hostOnly(); if (room.phase !== 'lobby' && room.phase !== 'final') return { ok: true };
        this.dropGone(room); room.round = 0; room.next = KZ.stream(crypto.randomBytes(8).toString('hex'));
        room.players.forEach(q => { q.score = 0; });
        this.begin(room); return { ok: true };
      case 'next': hostOnly(); if (room.phase === 'reveal') this.advance(room); return { ok: true };
      case 'lobby': hostOnly(); if (room.phase === 'final') { room.phase = 'lobby'; this.push(room); } return { ok: true };
      case 'answer': return this.answer(room, p, String(msg.text || '').slice(0, 80), msg.round);
      case 'pass': if (room.phase === 'play' && msg.round === room.round && !p.done) { p.done = true; this.push(room); this.maybeEnd(room); } return { ok: true };
      case 'leave': return this.leave(room, p);
      default: throw new RoomError(400, 'Unknown action.');
    }
  }
  leave(room, p) {
    room.players = room.players.filter(q => q !== p);
    p.streams.forEach(send => send(null)); p.streams.clear();
    if (!room.players.length) { clearTimeout(room.timer); this.map.delete(room.code); return { ok: true }; }
    const heir = (room.players.find(q => q.streams.size) || room.players[0]).id;
    if (room.hostId === p.id) room.hostId = heir;
    if (room.ownerId === p.id) room.ownerId = room.hostId;
    this.push(room); if (room.phase === 'play') this.maybeEnd(room);
    return { ok: true };
  }
  answer(room, p, text, round) {
    if (room.phase !== 'play' || round !== room.round || p.done || Date.now() > this.deadline(room, p)) return { status: 'closed' };
    const res = KZ.check(room.prompt, text);
    if (res.status === 'ok') {
      p.done = true; p.item = { name: res.name, tier: res.item.tier, entry: res.item }; p.score += KZ.TIERS[res.item.tier].points;
      this.push(room); this.maybeEnd(room);
      return { status: 'ok', name: res.name, tier: res.item.tier };
    }
    const guess = KZ.normalize(text);
    if (p.tried.has(guess)) return { status: 'repeat' };
    if (res.status !== 'empty') { p.tried.add(guess); p.penalty += KZ.MISS_COST * 1000; this.push(room); this.maybeEnd(room); }
    return { status: res.status, name: res.name };
  }

  deadline(room, p) { return room.endsAt - p.penalty; }
  begin(room) {
    room.phase = 'play'; room.round++; room.prompt = room.next();
    room.endsAt = Date.now() + this.seconds * 1000;
    room.players.forEach(p => { p.done = p.late = false; p.item = null; p.penalty = 0; p.tried.clear(); });
    clearTimeout(room.timer); room.timer = setTimeout(() => this.reveal(room), this.seconds * 1000 + 400);
    this.push(room);
  }
  maybeEnd(room) {
    if (room.phase !== 'play') return;
    const live = room.players.filter(p => p.streams.size || Date.now() - p.offlineAt < this.graceMs);
    if (live.length && live.every(p => p.done || Date.now() >= this.deadline(room, p))) this.reveal(room);
  }
  reveal(room) {
    if (room.phase !== 'play') return;
    clearTimeout(room.timer);
    room.phase = 'reveal'; room.best = KZ.suggest(room.prompt, 4, room.players.map(p => p.item?.entry)); room.nextAt = Date.now() + this.revealMs;
    room.timer = setTimeout(() => this.advance(room), this.revealMs);
    this.push(room);
  }
  advance(room) {
    clearTimeout(room.timer);
    if (room.phase !== 'reveal') return;
    if (room.round >= room.rounds) { room.phase = 'final'; this.push(room); } else this.begin(room);
  }

  view(room, me) {
    const shown = room.phase === 'reveal';
    return {
      code: room.code, phase: room.phase, round: room.round, rounds: room.rounds, you: me.id, hostId: room.hostId, now: Date.now(),
      prompt: room.phase === 'play' || shown ? { topic: room.prompt.topic, noun: room.prompt.noun, rule: room.prompt.rule } : null,
      deadline: room.phase === 'play' ? this.deadline(room, me) : null,
      nextAt: shown ? room.nextAt : null, best: shown ? room.best : null,
      mine: me.item && { name: me.item.name, tier: me.item.tier },
      players: room.players.map(p => ({ id: p.id, name: p.name, online: p.streams.size > 0, done: p.done, late: !!p.late,
        // hide a fresh score until the reveal, so it gives nothing away
        score: p.score - (room.phase === 'play' && p.item && p !== me ? KZ.TIERS[p.item.tier].points : 0),
        answer: shown && p.item ? p.item.name : null, tier: shown ? (p.item ? p.item.tier : 0) : null }))
    };
  }
  push(room) { for (const p of room.players) if (p.streams.size) { const v = this.view(room, p); p.streams.forEach(send => send(v)); } }
  sweep() {
    for (const [code, r] of this.map)
      if (Date.now() - r.touched > (r.players.some(p => p.streams.size) ? IDLE_MS : EMPTY_MS)) {
        clearTimeout(r.timer); this.map.delete(code); r.players.forEach(p => p.streams.forEach(send => send(null)));
      }
  }
  close() { clearInterval(this.sweeper); for (const r of this.map.values()) clearTimeout(r.timer); }
}
module.exports = { Rooms, RoomError };
