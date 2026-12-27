const test = require('node:test');
const assert = require('node:assert/strict');
const { Rooms } = require('../rooms.js');

function seat(rooms, joined) {
  const s = { ...joined, state: null };
  s.off = rooms.connect(s.code, s.token, v => { s.state = v; });
  s.act = (type, extra) => rooms.act(s.code, s.token, { type, ...extra });
  return s;
}
const answerOf = (rooms, code, tier) => { const { prompt } = rooms.get(code); return prompt.items.find(i => i.tier === tier).names.find(prompt.fits); };

test('two rooms run side by side without touching each other', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana', 2)), b = seat(rooms, rooms.join(a.code, 'Bo'));
  const c = seat(rooms, rooms.create('Cy', 5));
  assert.notEqual(a.code, c.code);
  a.act('start');
  assert.equal(b.state.phase, 'play'); assert.equal(c.state.phase, 'lobby');
  assert.deepEqual(a.state.prompt, b.state.prompt);
  assert.equal(a.act('answer', { text: answerOf(rooms, a.code, 6), round: 1 }).tier, 6);
  assert.equal(b.state.players[0].score, 0, 'score stays hidden until the reveal');
  assert.equal(b.state.players[0].done, true);
  b.act('pass', { round: 1 });
  assert.equal(b.state.phase, 'reveal'); assert.equal(b.state.players[0].score, 100);
  a.act('next'); assert.equal(b.state.round, 2);
  a.act('pass', { round: 2 }); b.act('pass', { round: 2 }); a.act('next');
  assert.equal(b.state.phase, 'final');
  a.act('start'); assert.equal(b.state.round, 1); assert.equal(a.state.players[0].score, 0);
});
test('only the host controls the room, and hosting passes on', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')), b = seat(rooms, rooms.join(a.code, 'Bo'));
  assert.throws(() => b.act('start'), /host/);
  a.act('leave'); assert.equal(b.state.hostId, b.id); b.act('start'); assert.equal(b.state.phase, 'play');
  b.act('leave'); assert.throws(() => rooms.get(a.code), /does not exist/);
});
test('bad input is refused and misses cost time', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  assert.throws(() => rooms.create('  '), /name/); assert.equal(rooms.map.size, 0);
  const a = seat(rooms, rooms.create('Ana'));
  assert.throws(() => rooms.join(a.code, 'ana'), /already/);
  assert.throws(() => rooms.act(a.code, 'nope', { type: 'start' }), /no longer/);
  a.act('start'); const before = a.state.deadline;
  assert.equal(a.act('answer', { text: 'zzzzzz', round: 1 }).status, 'unknown');
  assert.equal(before - a.state.deadline, 4000);
  assert.equal(a.act('answer', { text: 'x', round: 9 }).status, 'closed');
});
test('the clock ends a round and moves on by itself', async t => {
  const rooms = new Rooms({ seconds: 0.05, revealMs: 60 }); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana', 1)); a.act('start');
  await new Promise(r => setTimeout(r, 800));
  assert.equal(a.state.phase, 'final');
});
test('a player who drops out does not hold up the round, but a refresh keeps their place', async t => {
  const rooms = new Rooms({ graceMs: 60 }); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')), b = seat(rooms, rooms.join(a.code, 'Bo'));
  a.act('start'); a.act('pass', { round: 1 }); assert.equal(a.state.phase, 'play');
  b.off(); assert.equal(a.state.phase, 'play');
  const again = seat(rooms, b); await new Promise(r => setTimeout(r, 120)); assert.equal(a.state.phase, 'play');
  again.off(); await new Promise(r => setTimeout(r, 120)); assert.equal(a.state.phase, 'reveal');
});
