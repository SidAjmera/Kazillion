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

  // Singular and plural, British and American, and "and" / "n" / "&" all count as the same answer.
  const SAME = { __proto__: null, mice: 'mouse', geese: 'goose', feet: 'foot', teeth: 'tooth', oxen: 'ox', wolves: 'wolf', knives: 'knife', calves: 'calf', leaves: 'leaf', loaves: 'loaf', scarves: 'scarf',
    lice: 'louse', shelves: 'shelf', potatoes: 'potato', tomatoes: 'tomato', mangoes: 'mango', grey: 'gray', colour: 'color', colouring: 'coloring', yoghurt: 'yogurt', chilli: 'chili', chile: 'chili', chillies: 'chili',
    chilies: 'chili', jewellery: 'jewelry', theatre: 'theater', centre: 'center', harbour: 'harbor', aluminium: 'aluminum', whisky: 'whiskey', doughnut: 'donut', doughnuts: 'donut', barbecue: 'bbq', barbeque: 'bbq',
    saint: 'st', mount: 'mt', flavour: 'flavor', armour: 'armor', travelling: 'traveling', moustache: 'mustache', pyjamas: 'pajama', pyjama: 'pajama', policemen: 'policeman', firemen: 'fireman', and: '', n: '' };
  const single = w => SAME[w] ?? (w.length > 3 ? w.replace(/ies$/, 'y').replace(/(?:(ss|x|ch|sh)es|([^s])s)$/, '$1$2') : w);
  const fold = s => s.split(' ').map(w => single(w)).join('') || s;
  const squash = s => s.replace(/ /g, '');
  const GROUPS = { Film: 'Culture', History: 'Culture', Language: 'Culture', Tech: 'Science', Money: 'Places' };
  // Words a player may add or leave out without changing the answer.
  const DROP = { cheese: ['cheese'], fruit: ['fruit'], gems: ['stone', 'gemstone'], dances: ['dance', 'dancing'], greekletters: ['letter'], rivers: ['river'], seas: ['sea', 'ocean'], pasta: ['pasta'],
    drink: ['drink'], dogs: ['dog'], cat: ['cat'], bird: ['bird'], fabric: ['fabric', 'cloth'], colour: ['colour', 'color'], condiment: ['sauce', 'dressing'], flower: ['flower'], cocktail: ['cocktail'],
    spice: ['powder', 'seed', 'seeds', 'leaf', 'leaves', 'ground', 'fresh', 'dried'], hobby: ['playing', 'going', 'doing', 'watching'], genre: ['music'], tree: ['tree'], tube: ['station'],
    sandwich: ['sandwich', 'toastie'], icecream: ['ice cream'], creature: ['monster'], subject: ['studies', 'class'], sport: ['racing'], uscity: ['city'], capitals: ['city'] };

  const toItem = (raw, tier) => {
    const names = raw.trim().split('/').map(n => n[0].toUpperCase() + n.slice(1)).filter((n, i, all) => all.findIndex(m => normalize(m) === normalize(n)) === i);
    return { name: names[0], tier, names, keys: names.map(normalize) };
  };
  // Closed lists of names. Everywhere else a describing word in front is fine: "red tulip" counts as Tulip.
  const EXACT = new Set('africa asia europe americas states statecaps eurocaps usparks olympics nba nfl mlb nhl elements bones constellations moons units dinos shakespeare greek pixar bond presidents currencies greekletters capitals seas rivers tube uscity engtown nationality scientist langs creature'.split(' '));
  const sets = [
    ...SETS.map(s => ({ ...s, lines: s.tiers.trim().split('\n').map((l, i) => [...l.split(','), ...(MORE.extend[s.id]?.[i] || [])]) })),
    ...MORE.sets.map(s => ({ ...s, lines: s.tiers.map((t, i) => [...t, ...(MORE.extend[s.id]?.[i] || [])]) }))
  ].map(({ lines, tiers, ...s }) => {
    // "Dragon Fruit" and "Dragonfruit" are one answer, as are "Shelf" and "Shelves": join them at the lower value.
    const bySpelling = new Map(), kept = new Set();
    for (const item of lines.flatMap((line, i) => line.map(raw => toItem(raw, i + 1)))) {
      const all = [...new Set(item.keys.map(k => bySpelling.get(fold(k))).filter(Boolean)), item], into = all[0];
      kept.add(into);
      for (const twin of all.slice(1)) {
        kept.delete(twin);
        twin.keys.forEach((k, i) => { if (!into.keys.includes(k)) { into.keys.push(k); into.names.push(twin.names[i]); } });
      }
      for (const k of into.keys) bySpelling.set(fold(k), into);
    }
    const items = [...kept];
    const index = new Map();
    for (const i of items) for (const k of i.keys) if (!index.has(fold(k))) index.set(fold(k), i);
    return { ...s, topic: GROUPS[s.topic] || s.topic, drop: DROP[s.id] || [], items, index };
  });
  const topics = [...new Set(sets.map(s => s.topic))];

  // A variant only survives if it has enough answers and still offers a chrysalis.
  const viable = items => items.length >= MIN_ANSWERS && items.some(i => i.tier === 6);

  function buildPrompts() {
    const out = [];
    for (const set of sets) {
      const add = (key, rule, test) => {
        const fits = name => test(letters(name), name), items = set.items.filter(i => i.names.some(fits));
        if (viable(items)) out.push({ id: `${set.id}:${key}`, set, noun: set.noun, topic: set.topic, rule, fits, items });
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
  function suggest(prompt, n = 3, said = []) {
    return prompt.items.filter(i => !said.includes(i) && i.tier >= 5)
      .map(i => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, n).map(x => x.i.names.find(prompt.fits));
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

  // Typing slips, word by word: same first letter, one slip in a word of five letters or more, two from nine.
  // Infinity means a different answer.
  function slips(q, k) {
    const a = q.split(' '), b = k.split(' ');
    if (a.length !== b.length) return squash(q).length > 6 && q[0] === k[0] && distance(squash(q), squash(k)) <= 1 ? 1 : Infinity;
    let total = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      const d = distance(a[i], b[i]), long = Math.min(a[i].length, b[i].length);
      if (a[i][0] !== b[i][0] || d > (long >= 8 && a[i].length >= 9 ? 2 : long >= 4 && a[i].length >= 5 ? 1 : 0)) return Infinity;
      total += d;
    }
    return total <= 2 ? total : Infinity;
  }

  // Every word that appears in some listed answer. Lets "jack fruit" pass as two words, but not "app le".
  let vocabulary;
  const realWords = q => {
    vocabulary ||= new Set(sets.flatMap(s => s.items.flatMap(i => i.keys.flatMap(k => k.split(' ')))));
    return q.split(' ').every(w => w.length > 2 && vocabulary.has(w));
  };

  // The ways a typed answer might be written on our lists, closest first.
  function readings(q, drop) {
    const out = [q], bare = q.replace(/^(a|an|the|some|my) /, '');
    if (bare !== q) out.push(bare);
    for (const w of drop) if (bare.endsWith(' ' + w)) out.push(bare.slice(0, -w.length - 1)); else if (bare.startsWith(w + ' ')) out.push(bare.slice(w.length + 1));
    for (const w of drop) out.push(`${bare} ${w}`, `${w} ${bare}`);
    return out;
  }

  // Returns {status:'ok'|'offrule'|'unknown'|'empty', item, name}. name is the listed spelling the player meant.
  function check(prompt, text) {
    const q = normalize(text);
    if (!q) return { status: 'empty' };
    const { items: all, index, drop } = prompt.set, tries = readings(q, drop);
    let hit = all.find(i => i.keys.includes(q)), key = q;
    for (const t of hit ? [] : tries) if ((hit = index.get(fold(t)))) { key = hit.keys.find(k => fold(k) === fold(t)); break; }
    if (!hit) {
      const near = all.map(i => i.keys.map(k => ({ i, k, d: slips(q, k) })).sort((a, b) => a.d - b.d)[0])
        .filter(x => x.d < Infinity).sort((a, b) => a.d - b.d);
      if (near.length && (near.length === 1 || near[0].d < near[1].d)) { hit = near[0].i; key = near[0].k; }
    }
    let described = false;
    if (!hit && !EXACT.has(prompt.set.id)) {
      const words = q.split(' ');
      for (let i = 1; i < words.length && !hit; i++) {
        const rest = fold(words.slice(i).join(' ')); hit = index.get(rest);
        if (hit) { key = hit.keys.find(k => fold(k) === rest); described = true; }
      }
    }
    if (!hit) return { status: 'unknown' };
    // A spelling rule is met by what was typed, or by the same answer spaced, hyphenated or pluralised another way.
    const same = hit.names.filter((n, i) => fold(hit.keys[i]) === fold(key)), fit = same.find(prompt.fits);
    const typed = !fit && realWords(q) && prompt.fits(q) && (described ? prompt.id.endsWith(':words') : squash(q) === squash(key));
    return { status: fit || typed ? 'ok' : 'offrule', item: hit, name: fit || hit.names[hit.keys.indexOf(key)] };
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
