/* Game rules: prompt building, seeded runs, answer matching, scoring. No DOM. */
(function (root) {
  const SETS = root.KZ_SETS || require('./data.js');
  const MORE = root.KZ_MORE || require('./data-more.js');
  const ROUNDS = 5, SECONDS = 30, MISS_COST = 4, MIN_ANSWERS = 8;
  const TIERS = [
    { name: 'Bubble', points: 0 },
    { name: 'Pebble', points: 10 },
    { name: 'Shell', points: 20 },
    { name: 'Starfish', points: 40 },
    { name: 'Urchin', points: 60 },
    { name: 'Pearl', points: 80 },
    { name: 'Chrysalis', points: 100 }
  ];

  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();
  const letters = s => normalize(s).replace(/[^a-z]/g, '');

  // Singular and plural count as the same answer.
  const fold = s => s.split(' ').map(w => w.length > 3 ? w.replace(/ies$/, 'y').replace(/(?:(ss|x|ch|sh)es|([^s])s)$/, '$1$2') : w).join('');
  const GROUPS = { Film: 'Culture', History: 'Culture', Language: 'Culture', Tech: 'Science', Money: 'Places' };
  const DROP = { cheese: 'cheese', gems: 'stone', dances: 'dance', greekletters: 'letter' };

  const toItem = (raw, tier) => {
    const [name, ...aliases] = raw.trim().split('/');
    return { name, tier, keys: [name, ...aliases].map(normalize) };
  };
  const sets = [
    ...SETS.map(s => ({ ...s, lines: s.tiers.trim().split('\n').map((l, i) => [...l.split(','), ...(MORE.extend[s.id]?.[i] || [])]) })),
    ...MORE.sets.map(s => ({ ...s, lines: s.tiers }))
  ].map(({ lines, tiers, ...s }) => {
    const items = lines.flatMap((line, i) => line.map(raw => toItem(raw, i + 1)));
    const index = new Map();
    for (const i of items) for (const k of i.keys) if (!index.has(fold(k))) index.set(fold(k), i);
    return { ...s, topic: GROUPS[s.topic] || s.topic, drop: s.drop || DROP[s.id], items, index };
  });
  const topics = [...new Set(sets.map(s => s.topic))];

  // A variant only survives if it has enough answers and still offers a chrysalis.
  const viable = items => items.length >= MIN_ANSWERS && items.some(i => i.tier === 6);

  function buildPrompts() {
    const out = [];
    for (const set of sets) {
      const add = (key, rule, test) => {
        const items = set.items.filter(i => test(letters(i.name), i.name));
        if (viable(items)) out.push({ id: `${set.id}:${key}`, set, noun: set.noun, topic: set.topic, rule, items });
      };
      add('any', '', () => true);
      if (set.words === false) continue;
      for (const c of 'abcdefghijklmnopqrstuvwxyz') {
        add('start-' + c, `that starts with ${c.toUpperCase()}`, l => l[0] === c);
        add('end-' + c, `that ends in ${c.toUpperCase()}`, l => l.at(-1) === c);
      }
      add('short', 'with five letters or fewer', l => l.length <= 5);
      add('long', 'with ten letters or more', l => l.length >= 10);
      add('double', 'with a double letter in it', l => /(.)\1/.test(l));
      add('words', 'with more than one word in its name', (l, n) => /[ -]/.test(n));
    }
    return out;
  }
  const prompts = buildPrompts();

  function rng(seed) {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // An endless, repeatable stream of prompts. Every category comes up once before any
  // returns, and a prompt is not reused until its category has run out of new ones.
  function stream(seed, topic = '') {
    const rand = rng(seed + topic), used = new Set();
    const from = sets.filter(s => !topic || s.topic === topic);
    let pool = [], last = null;
    return () => {
      if (!pool.length) pool = from.filter(s => s !== last);
      const set = last = pool.splice(Math.floor(rand() * pool.length), 1)[0];
      const all = prompts.filter(p => p.set === set);
      let fresh = all.filter(p => !used.has(p.id));
      if (!fresh.length) { all.forEach(p => used.delete(p.id)); fresh = all; }
      const plain = rand() < 0.35 && fresh.find(p => !p.rule);
      const pick = plain || fresh[Math.floor(rand() * fresh.length)];
      used.add(pick.id);
      return pick;
    };
  }
  const makeRun = (seed, n = ROUNDS, topic) => { const next = stream(seed, topic); return Array.from({ length: n }, next); };

  // A few of the rarest valid answers, shown after a round.
  function suggest(prompt, n = 3, except = null) {
    return prompt.items.filter(i => i !== except && i.tier >= 5)
      .map(i => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, n).map(x => x.i.name);
  }

  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++)
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1]));
      prev = row;
    }
    return prev[b.length];
  }

  // Returns {status:'ok'|'offrule'|'unknown'|'empty', item}
  function check(prompt, text) {
    const q = normalize(text);
    if (!q) return { status: 'empty' };
    const { items: all, index, drop } = prompt.set;
    let hit = all.find(i => i.keys.includes(q)) || index.get(fold(q)) || index.get(fold(q.replace(/^(a|an|the) /, '')));
    if (!hit && drop) hit = index.get(fold(q.endsWith(' ' + drop) ? q.slice(0, -drop.length - 1) : `${q} ${drop}`));
    if (!hit) {
      const allowed = q.length >= 9 ? 2 : q.length >= 5 ? 1 : 0;
      const near = allowed ? all.map(i => ({ i, d: Math.min(...i.keys.map(k => distance(q, k))) }))
        .filter(x => x.d <= allowed).sort((a, b) => a.d - b.d) : [];
      if (near.length && (near.length === 1 || near[0].d < near[1].d)) hit = near[0].i;
    }
    if (!hit) return { status: 'unknown' };
    return { status: prompt.items.includes(hit) ? 'ok' : 'offrule', item: hit };
  }

  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const previousDay = key => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
  const newCode = (n = 5) => Array.from({ length: n }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
  const cleanCode = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

  const api = { ROUNDS, SECONDS, MISS_COST, TIERS, topics, sets, prompts, normalize, letters, stream, makeRun, suggest, check, dayKey, previousDay, newCode, cleanCode };
  root.KZ = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
