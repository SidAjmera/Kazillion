/* Prints the hand-ranked sets, tier by tier, for tools/build-data.py. */
console.log(JSON.stringify(Object.fromEntries(require('../public/js/data.js').map(s => [s.id, s.tiers.trim().split('\n').map(l => l.split(',').map(a => a.trim()))]))));
