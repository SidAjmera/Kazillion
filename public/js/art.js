/* Rendered finds and scenery. The images come from the shaders in tools/render. */
(function (root) {
  const FINDS = ['bubble', 'pebble', 'shell', 'starfish', 'urchin', 'pearl', 'chrysalis'];
  const img = (name, cls) => `<img class="${cls}" src="img/${name}.webp" alt="" width="384" height="384" draggable="false">`;
  const find = (tier, cls = '') => img(FINDS[tier], 'find ' + cls);
  const angel = () => `<div class="hatch">${img('angel', 'angel')}</div>`;
  // Home picture: the finds resting on the sand, and a chrysalis hanging in the light.
  const lagoon = () => `<div class="lagoon" role="img" aria-label="A golden chrysalis hanging in sunlit water above a pebble, a shell, a starfish, an urchin and a pearl on the sand">
    <div class="hang">${img('chrysalis', 'hero')}</div>
    <div class="bed">${FINDS.slice(1, 6).map(n => `<span class="on-sand ${n}">${img(n, '')}</span>`).join('')}</div></div>`;
  // Fetch everything early so a find never pops in late.
  for (const n of [...FINDS, 'angel']) new Image().src = `img/${n}.webp`;
  root.KZ_ART = { find, angel, lagoon };
})(window);
