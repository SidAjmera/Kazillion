/* Live party rooms, held in memory. The server owns the clock and the scoring. */
const crypto = require('node:crypto');
const KZ = require('./public/js/engine.js');

const MAX_ROOMS = 500, MAX_PLAYERS = 12, MAX_ROUNDS = 50;
const IDLE_MS = 30 * 60e3, OFFLINE_HOST_MS = 8e3;

class RoomError extends Error { constructor(status, message) { super(message); this.status = status; } }

const cleanName = s => String(s || '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const cleanRounds = n => Math.min(MAX_ROUNDS, Math.max(1, Math.floor(Number(n)) || KZ.ROUNDS));

class Rooms {
  constructor({ seconds = KZ.SECONDS, revealMs = 9000, graceMs = 5000 } = {}) {
    this.map = new Map(); this.seconds = seconds; this.revealMs = revealMs; this.graceMs = graceMs;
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
    const room = { code, phase: 'lobby', rounds: cleanRounds(rounds), round: 0, players: [], hostId: null, prompt: null, timer: null, touched: Date.now() };
    this.map.set(code, room);
    try { return this.join(code, name); } catch (e) { this.map.delete(code); throw e; }
  }
  join(code, name) {
    const room = this.get(code); name = cleanName(name);
    if (!name) throw new RoomError(400, 'Enter a name first.');
    if (room.players.length >= MAX_PLAYERS) throw new RoomError(409, `That room is full (${MAX_PLAYERS} players).`);
    if (room.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new RoomError(409, 'Someone in that room already has that name.');
    const p = { id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(18).toString('hex'), name, score: 0, streams: new Set(), offlineAt: Date.now(), done: false, item: null, penalty: 0 };
    if (room.phase === 'play') p.done = true; // joins properly from the next round
    room.players.push(p); room.hostId ??= p.id;
    this.push(room);
    return { code: room.code, token: p.token, id: p.id };
  }
  player(room, token) {
    const p = room.players.find(p => p.token === token);
    if (!p) throw new RoomError(403, 'You are no longer in this room. Join again.');
    return p;
  }

  connect(code, token, send) {
    const room = this.get(code), p = this.player(room, token);
    p.streams.add(send); p.offlineAt = null; this.push(room);
    return () => {
      p.streams.delete(send);
      if (p.streams.size) return;
      p.offlineAt = Date.now(); this.push(room);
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
        room.round = 0; room.next = KZ.stream(crypto.randomBytes(8).toString('hex'));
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
    if (!room.players.length) { clearTimeout(room.timer); this.map.delete(room.code); return { ok: true }; }
    if (room.hostId === p.id) room.hostId = (room.players.find(q => q.streams.size) || room.players[0]).id;
    this.push(room); if (room.phase === 'play') this.maybeEnd(room);
    return { ok: true };
  }
  answer(room, p, text, round) {
    if (room.phase !== 'play' || round !== room.round || p.done || Date.now() > this.deadline(room, p)) return { status: 'closed' };
    const res = KZ.check(room.prompt, text);
    if (res.status === 'ok') {
      p.done = true; p.item = { name: res.name, tier: res.item.tier }; p.score += KZ.TIERS[res.item.tier].points;
      this.push(room); this.maybeEnd(room);
      return { status: 'ok', name: res.name, tier: res.item.tier };
    }
    if (res.status !== 'empty') { p.penalty += KZ.MISS_COST * 1000; this.push(room); this.maybeEnd(room); }
    return { status: res.status, name: res.name };
  }

  deadline(room, p) { return room.endsAt - p.penalty; }
  begin(room) {
    room.phase = 'play'; room.round++; room.prompt = room.next();
    room.endsAt = Date.now() + this.seconds * 1000;
    room.players.forEach(p => { p.done = false; p.item = null; p.penalty = 0; });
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
    room.phase = 'reveal'; room.best = KZ.suggest(room.prompt, 4); room.nextAt = Date.now() + this.revealMs;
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
      players: room.players.map(p => ({ id: p.id, name: p.name, online: p.streams.size > 0, done: p.done,
        // hide a fresh score until the reveal, so it gives nothing away
        score: p.score - (room.phase === 'play' && p.item && p !== me ? KZ.TIERS[p.item.tier].points : 0),
        answer: shown && p.item ? p.item.name : null, tier: shown ? (p.item ? p.item.tier : 0) : null }))
    };
  }
  push(room) { for (const p of room.players) if (p.streams.size) { const v = this.view(room, p); p.streams.forEach(send => send(v)); } }
  sweep() {
    for (const [code, r] of this.map)
      if (Date.now() - r.touched > IDLE_MS) { clearTimeout(r.timer); this.map.delete(code); }
  }
  close() { clearInterval(this.sweeper); for (const r of this.map.values()) clearTimeout(r.timer); }
}
module.exports = { Rooms, RoomError };
