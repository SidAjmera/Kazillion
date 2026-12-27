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
const wait = ms => new Promise(r => setTimeout(r, ms));
test('someone who closed the tab gets their seat and score back by name', async t => {
  const rooms = new Rooms({ takeoverMs: 20 }); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')), b = seat(rooms, rooms.join(a.code, 'Bo'));
  a.act('start'); b.act('answer', { text: answerOf(rooms, a.code, 6), round: 1 });
  assert.throws(() => rooms.join(a.code, 'Bo'), /already/, 'not while they are still connected');
  b.off(); await wait(30); const again = seat(rooms, rooms.join(a.code, 'bo'));
  assert.equal(again.id, b.id); assert.equal(again.state.players.length, 2); assert.equal(again.state.players[1].score, 100);
  assert.throws(() => b.act('ping'), /no longer/, 'the old seat stops working');
});
test('a room is never left without a host, and its owner gets it back', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')); a.off(); rooms.get(a.code).players[0].offlineAt -= 9000;
  const b = seat(rooms, rooms.join(a.code, 'Bo')); assert.equal(b.state.hostId, b.id);
  seat(rooms, a); assert.equal(b.state.hostId, a.id);
});
test('players long gone are dropped when a game starts', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')), b = seat(rooms, rooms.join(a.code, 'Bo')), c = seat(rooms, rooms.join(a.code, 'Cy'));
  b.off(); c.off(); rooms.get(a.code).players[1].offlineAt -= 61e3;
  a.act('start'); assert.deepEqual(a.state.players.map(p => p.name), ['Ana', 'Cy']);
});
test('the same wrong guess only costs time once', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')); a.act('start'); a.act('answer', { text: 'zzzzzz', round: 1 }); const before = a.state.deadline;
  assert.equal(a.act('answer', { text: 'Zzzzzz', round: 1 }).status, 'repeat'); assert.equal(a.state.deadline, before);
});
test('closing an idle room ends its streams', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')), room = rooms.get(a.code);
  room.touched -= 11 * 60e3; rooms.sweep(); assert.equal(rooms.map.size, 1, 'still in use');
  room.touched -= 20 * 60e3; rooms.sweep(); assert.equal(rooms.map.size, 0); assert.equal(a.state, null);
});
test('late joiners are marked, and the reveal does not suggest what someone said', t => {
  const rooms = new Rooms(); t.after(() => rooms.close());
  const a = seat(rooms, rooms.create('Ana')); a.act('start'); const b = seat(rooms, rooms.join(a.code, 'Bo'));
  assert.deepEqual(a.state.players.map(p => p.late), [false, true]);
  const said = answerOf(rooms, a.code, 6); a.act('answer', { text: said, round: 1 });
  assert.equal(b.state.phase, 'reveal'); assert.ok(!b.state.best.includes(said));
  a.act('next'); assert.equal(b.state.players[1].late, false);
});
