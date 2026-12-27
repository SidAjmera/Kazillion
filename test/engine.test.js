const test = require('node:test');
const assert = require('node:assert/strict');
const KZ = require('../public/js/engine.js');
const base = id => KZ.prompts.find(p => p.id === id + ':any');

test('every set has six filled tiers and no ambiguous names', () => {
  for (const s of KZ.sets) {
    assert.deepEqual([...new Set(s.items.map(i => i.tier))], [1, 2, 3, 4, 5, 6], s.id);
    const seen = new Map();
    for (const i of s.items) for (const k of i.keys) {
      assert.ok(k, `${s.id} empty key`);
      assert.ok(!seen.has(k), `${s.id}: "${k}" is listed twice`);
      seen.set(k, i);
    }
  }
});
test('every answer is accepted at its own value', () => {
  for (const p of KZ.prompts) for (const i of p.items) for (const k of i.keys)
    assert.equal(KZ.check(p, k).item, i, `${p.id} ${k}`);
  assert.ok(KZ.sets.reduce((n, s) => n + s.items.length, 0) > 8000);
});
test('runs are repeatable, varied and never repeat a category', () => {
  assert.deepEqual(KZ.makeRun('ABC').map(p => p.id), KZ.makeRun('ABC').map(p => p.id));
  const used = new Set();
  for (let n = 0; n < 500; n++) {
    const run = KZ.makeRun('s' + n);
    assert.equal(new Set(run.map(p => p.set.id)).size, KZ.ROUNDS);
    run.forEach(p => used.add(p.id));
  }
  assert.ok(used.size > 150, `only ${used.size} prompts seen`);
});
test('matching forgives accents, case and small typos', () => {
  assert.equal(KZ.check(base('africa'), "CÔTE D’IVOIRE").item.name, 'Ivory Coast');
  assert.equal(KZ.check(base('africa'), 'madagasgar').item.name, 'Madagascar');
  assert.equal(KZ.check(base('asia'), 'iraq').item.name, 'Iraq');
  assert.equal(KZ.check(base('langs'), 'c#').item.name, 'C#');
  assert.equal(KZ.check(base('africa'), 'France').status, 'unknown');
  assert.equal(KZ.check(base('africa'), '  ').status, 'empty');
});
test('plurals, articles and category words are optional', () => {
  assert.equal(KZ.check(base('animal'), 'dogs').item.name, 'Dog');
  assert.equal(KZ.check(base('animal'), 'an elephant').item.name, 'Elephant');
  assert.equal(KZ.check(base('tree'), 'oak tree').item.name, 'Oak');
  assert.equal(KZ.check(base('cheese'), 'gouda cheese').item.name, 'Gouda');
  assert.equal(KZ.check(base('fruit'), 'cherries').item.name, 'Cherry');
});
test('topic runs stay on topic', () => {
  for (const t of KZ.topics) for (const p of KZ.makeRun('T', 30, t)) assert.equal(p.topic, t);
});
test('real answers that break the rule are told apart', () => {
  const p = KZ.prompts.find(p => p.id === 'elements:start-t');
  assert.equal(KZ.check(p, 'gold').status, 'offrule');
  assert.equal(KZ.check(p, 'thulium').status, 'ok');
});
test('a perfect five-round run is 500 and every prompt allows it', () => {
  assert.equal(KZ.ROUNDS * KZ.TIERS[6].points, 500);
  for (const p of KZ.prompts) assert.ok(p.items.some(i => i.tier === 6), p.id);
});
test('long streams never repeat a prompt back to back and only use every category in turn', () => {
  const run = KZ.makeRun('LONG', 300);
  for (let i = 1; i < run.length; i++) assert.notEqual(run[i].set, run[i - 1].set);
  assert.equal(new Set(run.slice(0, KZ.sets.length).map(p => p.set.id)).size, KZ.sets.length);
});
test('previous day crosses year ends', () => assert.equal(KZ.previousDay('2027-01-01'), '2026-12-31'));
test('one word or two is the same answer, and meets the more-than-one-word rule', () => {
  const words = KZ.prompts.find(p => p.id === 'fruit:words');
  for (const a of ['dragonfruit', 'dragon fruit', 'Dragon-Fruit', 'passionfruit', 'starfruit', 'jack fruit']) assert.equal(KZ.check(words, a).status, 'ok', a);
  for (const a of ['apple', 'app le']) assert.equal(KZ.check(words, a).status, 'offrule', a);
  for (const s of KZ.sets) {
    const seen = new Map();
    for (const i of s.items) for (const k of i.keys) {
      const q = k.replace(/ /g, ''); assert.ok(!seen.has(q) || seen.get(q) === i, `${s.id}: "${k}" is split over two answers`); seen.set(q, i);
    }
  }
});
test('everyday names, synonyms and describing words count', () => {
  for (const [id, a, same] of [['condiment', 'mayo', 'mayonnaise'], ['drink', 'coke', 'coca cola'], ['sport', 'soccer', 'football'], ['veg', 'courgette', 'zucchini'], ['animal', 'mice', 'mouse'], ['flower', 'red tulip', 'tulip'], ['rivers', 'the river nile', 'nile'], ['body', 'boobs', 'breast']])
    assert.equal(KZ.check(base(id), a).item, KZ.check(base(id), same).item, a);
  for (const [id, a] of [['fruit', 'green apple'], ['colour', 'light blue'], ['clothes', 'denim jacket'], ['icecream', 'oreo'], ['kitchen', 'salt']]) assert.equal(KZ.check(base(id), a).status, 'ok', a);
  assert.equal(KZ.check(base('africa'), 'big egypt').status, 'unknown');
});
test('a typo never turns one answer into another', () => {
  for (const [id, a, wrong] of [['kitchen', 'coaster', 'Toaster'], ['job', 'banker', 'Baker'], ['hobby', 'beading', 'Reading'], ['colour', 'baby blue', 'Navy blue'], ['animal', 'anglerfish', 'Angelfish']])
    assert.notEqual(KZ.check(base(id), a).item?.name, wrong, a);
  for (const [id, a, right] of [['pasta', 'spagetti', 'Spaghetti'], ['drink', 'cappucino', 'Cappuccino'], ['instruments', 'accordian', 'Accordion']]) assert.equal(KZ.check(base(id), a).item.name, right);
});
test('a spelling rule goes by the name that was typed', () => {
  const c = KZ.prompts.find(p => p.id === 'veg:start-c');
  assert.equal(KZ.check(c, 'courgette').status, 'ok'); assert.equal(KZ.check(c, 'zucchini').status, 'offrule');
  for (const p of KZ.prompts) for (const name of KZ.suggest(p, 50)) assert.equal(KZ.check(p, name).status, 'ok', `${p.id} ${name}`);
});
