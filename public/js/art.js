/* Hand-drawn SVG for the six finds, the sea butterfly and the lagoon. */
(function (root) {
  const ink = 'stroke="#0d2f4f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const FINDS = [
    `<circle cx="32" cy="36" r="13" fill="#ffffff66" ${ink} stroke-dasharray="5 6"/>`,
    `<path d="M10 42c0-11 10-18 23-18s22 8 21 17-10 12-23 12-21-3-21-11z" fill="#9fb4c0" ${ink}/><path d="M22 35c4-3 9-4 14-3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="M32 54 10 32c2-12 11-19 22-19s20 7 22 19z" fill="#ffd9a0" ${ink}/><path d="M32 54V13M32 54 20 17M32 54l12-37" fill="none" ${ink} stroke-width="2.5"/><path d="M25 54h14" ${ink}/>`,
    `<path d="M32 8l7 16 17 1-13 12 5 18-16-9-16 9 5-18L8 25l17-1z" fill="#ff7d5c" ${ink}/><circle cx="32" cy="24" r="2" fill="#0d2f4f"/><circle cx="26" cy="34" r="2" fill="#0d2f4f"/><circle cx="38" cy="34" r="2" fill="#0d2f4f"/>`,
    `<path d="M32 4v12M12 12l9 9M52 12l-9 9M4 32h12M60 32H48M12 52l9-9M52 52l-9-9M32 60V48M21 6l4 11M43 6l-4 11M21 58l4-11M43 58l-4-11M6 21l11 4M58 21l-11 4M6 43l11-4M58 43l-11-4" ${ink}/><circle cx="32" cy="32" r="16" fill="#8a63d9" ${ink}/>`,
    `<path d="M6 36c4 14 14 20 26 20s22-6 26-20z" fill="#f59ab5" ${ink}/><path d="M6 36C10 18 20 10 32 10s22 8 26 26z" fill="#ffc9d6" ${ink}/><circle cx="32" cy="36" r="10" fill="#fff" ${ink}/><path d="M28 33c1-2 3-3 5-3" fill="none" stroke="#b9d6e6" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="M32 2v8" ${ink}/><path d="M32 10c12 5 17 15 15 26-2 10-8 18-15 24-7-6-13-14-15-24-2-11 3-21 15-26z" fill="#ffd23e" ${ink}/><path d="M19 26c8 5 18 5 26 0M18 37c9 5 19 5 28 0M23 48c6 3 12 3 18 0" fill="none" ${ink} stroke-width="2.5"/><path d="M26 17c2-2 3-2 5-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`
  ];
  const find = (tier, cls = '') => `<svg class="find ${cls}" viewBox="0 0 64 64" aria-hidden="true">${FINDS[tier]}</svg>`;

  const butterfly = cls => `<svg class="butterfly ${cls || ''}" viewBox="0 0 160 120" aria-hidden="true">
    <g class="wing l"><path d="M78 58C60 14 18 4 8 26s14 42 70 38z" fill="#ff7d5c" ${ink}/><path d="M78 62C44 62 26 78 34 96s34 10 44-24z" fill="#ffd23e" ${ink}/><circle cx="34" cy="34" r="8" fill="#fff" ${ink}/></g>
    <g class="wing r"><path d="M82 58c18-44 60-54 70-32s-14 42-70 38z" fill="#ff7d5c" ${ink}/><path d="M82 62c34 0 52 16 44 34s-34 10-44-24z" fill="#ffd23e" ${ink}/><circle cx="126" cy="34" r="8" fill="#fff" ${ink}/></g>
    <path d="M80 44c7 0 8 10 7 22s-3 28-7 34c-4-6-6-22-7-34s0-22 7-22z" fill="#8a63d9" ${ink}/><path d="M78 45c-2-9-7-14-13-15M82 45c2-9 7-14 13-15" fill="none" ${ink}/></svg>`;

  // Home picture: a kelp frond with one of each find, under a bright surface.
  const lagoon = () => {
    const spots = [[150, 92, 1], [262, 150, 2], [128, 214, 3], [272, 282, 4], [122, 348, 5]];
    return `<svg class="lagoon" viewBox="0 0 400 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A strand of kelp hung with a pebble, a shell, a starfish, an urchin, a pearl and a golden chrysalis">
      <g fill="#ffffff55"><path d="M40 0h46L10 430h-60z"/><path d="M190 0h70l-60 480h-90z"/><path d="M350 0h40l10 380h-70z"/></g>
      <path d="M0 512c60-30 120-8 190-20s130-24 210 4v64H0z" fill="#ffe0a3" ${ink}/>
      <path class="sway" d="M204 520C160 440 250 380 200 300S244 170 196 100 214 20 206-10" fill="none" stroke="#0d2f4f" stroke-width="16" stroke-linecap="round"/>
      <path class="sway" d="M204 520C160 440 250 380 200 300S244 170 196 100 214 20 206-10" fill="none" stroke="#2f9e62" stroke-width="10" stroke-linecap="round"/>
      <g fill="#56c271" ${ink}><path d="M200 60c30-20 60-16 74 2-26 14-52 14-74-2z"/><path d="M212 186c-30-18-58-14-72 2 24 14 50 14 72-2z" transform="translate(4 -44)"/><path d="M206 316c34-20 62-16 76 0-24 16-54 16-76 0z" transform="translate(0 -100)"/><path d="M216 400c-30-20-60-16-74 2 24 14 52 12 74-2z" transform="translate(-4 -116)"/><path d="M186 346c34-22 74-20 96 0-30 18-68 18-96 0z"/></g>
      ${spots.map(([x, y, t]) => `<path d="M${x > 200 ? 206 : 204} ${y}H${x}" ${ink} fill="none"/><svg x="${x - 40}" y="${y - 40}" width="80" height="80" viewBox="0 0 64 64">${FINDS[t]}</svg>`).join('')}
      <g class="hang"><path d="M272 346v14" ${ink}/><svg x="210" y="352" width="124" height="124" viewBox="0 0 64 64">${FINDS[6]}</svg></g></svg>`;
  };
  root.KZ_ART = { find, butterfly, lagoon };
})(window);
