/* Screens, solo play, saved progress and the party-room client. */
(function () {
  const { TIERS, ROUNDS, SECONDS, MISS_COST } = KZ, { find, angel, lagoon } = KZ_ART;
  const app = document.getElementById('app'), live = document.getElementById('live');
  const $ = s => app.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const say = t => { live.textContent = t; };
  const ask = p => `Name ${p.noun}${p.rule ? ' ' + p.rule : ''}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // --- saved progress
  const KEY = 'kazillion'; // progress saved under the game's old name is still read
  const saved = Object.assign({ runs: 0, answers: 0, points: 0, chrysalises: 0, best: 0, streak: 0, bestStreak: 0, lastDay: '', days: {}, progress: null, name: '' }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('krazillion')) || {}; } catch { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: play on without saving */ } };
  const today = () => KZ.dayKey();
  const streakNow = () => [today(), KZ.previousDay(today())].includes(saved.lastDay) ? saved.streak : 0;
  const pretty = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };

  // --- shared pieces
  let stopClock = () => {};
  // depth 0 is the surface, 1 is as dark as the water gets. Each round of a run goes a little deeper.
  function show(html, focus, depth = 0) { stopClock(); app.innerHTML = html; document.body.style.setProperty('--depth', depth); window.scrollTo(0, 0); const f = focus && $(focus); if (f) f.focus({ preventScroll: true }); }
  function on(map) { for (const [sel, fn] of Object.entries(map)) app.querySelectorAll(sel).forEach(el => el.addEventListener(el.tagName === 'FORM' ? 'submit' : 'click', e => { e.preventDefault(); fn(e, el); })); }
  function clock(getEnd, total, done) {
    const gauge = $('.clock'), ring = gauge.querySelector('.left'), secs = gauge.querySelector('b'); let over = false;
    const tick = () => {
      const left = Math.max(0, getEnd() - Date.now());
      ring.style.strokeDashoffset = 1 - Math.min(1, left / total);
      gauge.classList.toggle('low', left < 8000); secs.textContent = Math.min(Math.ceil(total / 1000), Math.ceil(left / 1000));
      if (!left && !over) { over = true; stopClock(); done(); }
    };
    const id = setInterval(tick, 100); stopClock = () => { clearInterval(id); stopClock = () => {}; }; tick();
  }
  const gauge = `<div class="clock" role="timer" aria-label="Seconds left"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="left" cx="50" cy="50" r="43" pathLength="1"/></svg><b>${SECONDS}</b></div>`;
  const deep = (n, total) => Math.min(1, (n - 1) / ((total || 12) - 1 || 1));
  const slate = p => `<div class="question">${gauge}<h2 class="prompt">${esc(ask(p))}</h2></div>`;
  // Where a find sits on the scale from pebble to chrysalis.
  const scale = tier => `<ol class="scale" aria-hidden="true">${TIERS.slice(1).map((t, i) => `<li class="${i + 1 === tier ? 'here' : ''}">${find(i + 1)}<span>${t.points}</span></li>`).join('')}</ol>`;
  const rare = names => `<div class="rare"><h3>Rare ones you could have said</h3><ul class="chips">${names.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`;
  const result = (item, note = '') => { const t = TIERS[item ? item.tier : 0]; return `<div class="result t${item ? item.tier : 0}">${find(item ? item.tier : 0)}<div><h2>${item ? esc(item.name) : 'Nothing this time'}</h2><p>${item ? t.name : 'No points for this round'}${note}</p></div>${item ? `<b class="plus">+${t.points}</b>` : ''}</div>`; };
  function kelp(tiers, total) {
    const from = Math.max(0, tiers.length - 9), cells = tiers.slice(from).map(t => `<li>${find(t)}</li>`);
    if (!total || tiers.length < total) cells.push(`<li class="now">${find(0)}</li>`);
    for (let i = tiers.length + 1; i < total && cells.length < 10; i++) cells.push(`<li>${find(0)}</li>`);
    return `<ul class="kelp" aria-label="Your finds so far">${cells.join('')}</ul>`;
  }
  const answerForm = `<form class="answer"><input type="text" id="answer" aria-label="Your answer" placeholder="Type an answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="80"><button class="btn main">Answer</button></form><p class="hint" role="status"></p>`;
  function miss(res, prompt) {
    const box = $('#answer'); $('.hint').textContent = res.status === 'offrule'
      ? `${res.name} is real, but it isn't ${prompt.noun} ${prompt.rule}. ${MISS_COST} seconds lost.`
      : `That isn't on our list. ${MISS_COST} seconds lost.`;
    box.select(); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  }
  async function copy(text, el) {
    const before = el.textContent;
    try { await navigator.clipboard.writeText(text); el.textContent = 'Copied'; setTimeout(() => { el.textContent = before; }, 1500); }
    catch { let t = $('#copybox'); if (!t) { el.insertAdjacentHTML('afterend', '<input type="text" id="copybox" readonly aria-label="Copy this text">'); t = $('#copybox'); } t.value = text; t.select(); }
  }
  const base = () => location.origin.startsWith('http') ? location.origin + location.pathname : '';

  // --- home
  function home() {
    if (location.search) history.replaceState(null, '', location.pathname);
    const day = saved.days[today()], s = streakNow(), going = saved.progress?.day === today();
    const slots = (day || (going && saved.progress))?.log || [];
    show(`<div class="home"><div class="copy">
      <h1>Kazillion</h1>
      <p class="lead">Name something that fits. The fewer people who'd think of it, the more it scores.</p>
      <div class="modes">
        <button class="btn main" id="daily"><b>${day ? 'See today\'s result' : going ? 'Finish today\'s run' : 'Play today\'s run'}</b><span>${day ? `You scored ${day.score}.` : 'The same five prompts for everyone.'}${s ? ` ${plural(s, 'day')} in a row.` : ''}</span><span class="slots" aria-hidden="true">${Array.from({ length: ROUNDS }, (_, i) => find(slots[i]?.tier || 0)).join('')}</span></button>
        <button class="btn" id="unlimited">${find(3)}<b>Unlimited</b><span>Pick a length, or just keep going</span></button>
        <button class="btn" id="party">${find(5)}<b>Shoal party</b><span>Live rooms for you and your friends</span></button>
      </div>
      <nav class="row"><button class="link" id="how">How it works</button><button class="link" id="past">Past days</button><button class="link" id="stats">Your stats</button></nav>
    </div>${lagoon()}</div>`);
    on({ '#daily': () => daily(today()), '#unlimited': () => setup(), '#party': () => partyDoor(), '#how': how, '#past': past, '#stats': stats });
  }
  const back = `<div class="top"><button class="link" id="home">Back to the lagoon</button></div>`;
  function how() {
    show(`<div class="page">${back}<h1>How it works</h1>
      <p>You get a prompt and ${SECONDS} seconds. Type one answer that fits. Anything on our list scores, and answers fewer people think of score more.</p>
      <div class="ladder">${TIERS.slice(1).map((t, i) => `<div>${find(i + 1)}<b>${t.points}</b><span>${t.name}</span></div>`).join('')}</div>
      <p>A wrong guess costs ${MISS_COST} seconds, but you can try again until the clock runs out. Small spelling mistakes are fine.</p>
      <p>Find five chrysalises in a five-round run and you score 500, the perfect run. That's when the chrysalis hatches into a sea angel.</p>
      <p>Rarity is our own estimate, based on hand ranking and how often each word turns up in everyday English.</p></div>`);
    on({ '#home': home });
  }
  function stats() {
    show(`<div class="page">${back}<h1>Your stats</h1><div class="stats">${[[streakNow(), 'day streak'], [saved.bestStreak, 'longest streak'], [saved.best, 'best five-round score'], [saved.runs, 'runs finished'], [saved.answers, 'right answers'], [saved.chrysalises, 'chrysalises found'], [saved.points, 'points in total']].map(([n, l]) => `<div><b>${n.toLocaleString()}</b>${l}</div>`).join('')}</div><p>Stats are kept in this browser only.</p></div>`);
    on({ '#home': home });
  }
  function past() {
    const list = []; let d = today(); for (let i = 0; i < 30; i++) list.push(d = KZ.previousDay(d));
    show(`<div class="page">${back}<h1>Past days</h1><p>Catch up on a daily run you missed. Only today's run counts towards your streak.</p><div class="days">${list.map(k => `<button class="btn" data-day="${k}">${pretty(k)}<small>${saved.days[k] ? `Scored ${saved.days[k].score}` : 'Not played'}</small></button>`).join('')}</div></div>`);
    on({ '#home': home, '[data-day]': (e, el) => daily(el.dataset.day) });
  }

  // --- solo runs. total 0 means it goes on until the player stops.
  function daily(day) {
    if (saved.days[day]) return finish({ day, total: ROUNDS, log: saved.days[day].log, old: true });
    const run = { day, total: ROUNDS, log: [], next: KZ.stream('daily ' + day) };
    if (saved.progress?.day === day) { run.log = saved.progress.log; run.log.forEach(run.next); }
    play(run);
  }
  const lengths = [[5, '5'], [10, '10'], [20, '20'], [0, 'Endless'], ['own', 'Other']];
  function setup() {
    show(`<div class="page">${back}<h1>Unlimited</h1><form class="page" style="padding:0;margin:0">
      <fieldset class="pick"><legend>Rounds</legend>${lengths.map(([v, l], i) => `<label><input type="radio" name="len" value="${v}" ${i === 3 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
      <div id="ownbox" hidden><label for="own">How many rounds?</label><input type="number" id="own" min="1" max="999" value="15" inputmode="numeric"></div>
      <fieldset class="pick"><legend>Topic</legend>${['', ...KZ.topics].map(t => `<label><input type="radio" name="topic" value="${t}" ${t ? '' : 'checked'}><span>${t || 'Everything'}</span></label>`).join('')}</fieldset>
      <div><label for="code">Run code from a friend (optional)</label><input type="text" id="code" maxlength="12" autocomplete="off" autocapitalize="characters"></div>
      <div><button class="btn main big">Start run</button></div></form></div>`);
    app.querySelectorAll('[name=len]').forEach(r => r.addEventListener('change', () => { $('#ownbox').hidden = r.value !== 'own'; }));
    on({ '#home': home, form: () => {
      const v = $('[name=len]:checked').value, own = Math.min(999, Math.max(1, Math.floor(+$('#own').value) || 15));
      start(KZ.cleanCode($('#code').value) || KZ.newCode(), v === 'own' ? own : +v, $('[name=topic]:checked').value);
    } });
  }
  const start = (code, total, topic) => play({ code, total, topic, log: [], next: KZ.stream(code, topic) });
  const sum = log => log.reduce((n, r) => n + TIERS[r.tier].points, 0);

  function play(run) {
    if (run.total && run.log.length >= run.total) return finish(run);
    const prompt = run.next(), n = run.log.length + 1; let end = Date.now() + SECONDS * 1000;
    show(`<div class="page"><div class="top"><span>${run.total ? `Round ${n} of ${run.total}` : `Round ${n}`}</span><span class="score" aria-label="Score">${sum(run.log)}</span></div>
      ${kelp(run.log.map(r => r.tier), run.total)}<div class="slate">${slate(prompt)}${answerForm}</div>
      <div class="row spread"><button class="link" id="pass">Skip this one</button><button class="link" id="quit">${run.total ? 'Leave run' : 'Finish run'}</button></div></div>`, '#answer', deep(n, run.total));
    say(ask(prompt));
    const settle = item => {
      stopClock(); run.log.push({ ask: ask(prompt), name: item ? item.name : null, tier: item ? item.tier : 0 });
      if (item) { saved.answers++; saved.points += TIERS[item.tier].points; if (item.tier === 6) saved.chrysalises++; }
      if (run.day) saved.progress = { day: run.day, log: run.log };
      save(); reveal(run, prompt, item);
    };
    clock(() => end, SECONDS * 1000, () => settle(null));
    on({ form: () => {
      const res = KZ.check(prompt, $('#answer').value);
      if (res.status === 'ok') return settle({ name: res.name, tier: res.item.tier, entry: res.item });
      if (res.status !== 'empty') { end -= MISS_COST * 1000; miss({ status: res.status, name: res.name }, prompt); }
    }, '#pass': () => settle(null), '#quit': () => run.total ? home() : finish(run) });
  }
  function reveal(run, prompt, item) {
    const t = item && TIERS[item.tier], last = run.total && run.log.length >= run.total;
    show(`<div class="page"><div class="top"><span>${run.total ? `Round ${run.log.length} of ${run.total}` : `Round ${run.log.length}`}</span><span class="score">${sum(run.log)}</span></div>${kelp(run.log.map(r => r.tier), run.total)}
      <div class="slate"><p class="asked">${esc(ask(prompt))}</p>${result(item)}${scale(item ? item.tier : 0)}${rare(KZ.suggest(prompt, 4, item?.entry))}</div>
      <div class="row"><button class="btn main big" id="next">${last ? 'See your score' : 'Next prompt'}</button>${run.total ? '' : '<button class="link" id="quit">Finish run</button>'}</div></div>`, '#next', deep(run.log.length, run.total));
    say(item ? `${item.name}. ${t.name}, ${t.points} points.` : 'No points.');
    on({ '#next': () => play(run), '#quit': () => finish(run) });
  }
  function finish(run) {
    if (!run.log.length) return home();
    const score = sum(run.log), max = run.log.length * 100, perfect = score === max && run.log.length >= ROUNDS;
    if (!run.old) {
      saved.runs++; if (run.log.length === ROUNDS) saved.best = Math.max(saved.best, score);
      if (run.day) {
        saved.days[run.day] = { score, log: run.log }; saved.progress = null;
        if (run.day === today()) { saved.streak = saved.lastDay === KZ.previousDay(run.day) ? saved.streak + 1 : 1; saved.lastDay = run.day; saved.bestStreak = Math.max(saved.bestStreak, saved.streak); }
      }
      save();
    }
    const marks = ['⚫', '🪨', '🐚', '⭐', '🟣', '⚪', '🦋'];
    const link = !base() ? '' : run.day ? base() : `${base()}?run=${run.code}&rounds=${run.total}${run.topic ? '&topic=' + encodeURIComponent(run.topic) : ''}`;
    const text = `Kazillion ${run.day ? pretty(run.day) : 'run ' + run.code}: ${score}/${max}\n${run.log.slice(-20).map(r => marks[r.tier]).join('')}\n${link}`.trim();
    show(`<div class="page">${back}${perfect ? angel() : ''}<h1>${perfect ? 'It hatched. A perfect run.' : run.day ? `Daily run, ${pretty(run.day)}` : 'Run finished'}</h1>
      <p class="total">${score}</p><p>out of ${max.toLocaleString()}${run.day === today() ? `. ${plural(streakNow(), 'day')} in a row.` : ''}</p>${kelp(run.log.map(r => r.tier), run.log.length)}
      <div class="row">${run.day ? '<button class="btn main" id="more">Play unlimited</button>' : '<button class="btn main" id="again">Play again</button>'}<button class="btn" id="share">Copy result</button></div>
      ${run.day ? '' : `<p>Run code <b>${run.code}</b>. Anyone who enters it with the same length and topic gets the same prompts.</p>`}
      <ol class="log sandy">${run.log.map(r => `<li>${find(r.tier)}<div>${r.name ? esc(r.name) : 'No answer'}<small>${esc(r.ask)}</small></div><b>${TIERS[r.tier].points}</b></li>`).join('')}</ol></div>`);
    say(`Final score ${score} out of ${max}`);
    on({ '#home': home, '#more': setup, '#again': () => start(KZ.newCode(), run.total, run.topic), '#share': (e, el) => copy(text, el) });
  }

  // --- party rooms
  let room = null; // { code, token, id, source, state, skew }
  const seatKey = 'kazillion-seat';
  const seat = { get() { try { return JSON.parse(sessionStorage.getItem(seatKey)); } catch { return null; } }, set(v) { try { v ? sessionStorage.setItem(seatKey, JSON.stringify(v)) : sessionStorage.removeItem(seatKey); } catch { /* no storage: a refresh will need a rejoin */ } } };
  // Vercel serves only the pages; party rooms live on one long-running server.
  const PARTY = location.hostname.endsWith('.vercel.app') ? 'https://krazillion-rujg.onrender.com/api/rooms' : 'api/rooms';
  async function api(path, body) {
    let res; try { res = await fetch(PARTY + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
    catch { throw new Error('Can\'t reach the party server. Check your connection and try again.'); }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error || 'Party rooms need the Kazillion server, and it isn\'t running here.');
    return data;
  }
  const act = (type, extra) => api(`/${room.code}/act`, { token: room.token, type, ...extra });
  const quietly = p => p.catch(e => { const h = $('.hint') || $('.err'); if (h) h.textContent = e.message; });

  function partyDoor(code = '', error = '') {
    show(`<div class="page">${back}<h1>${code ? `Join room ${esc(code)}` : 'Shoal party'}</h1><p>Everyone gets the same prompt at the same moment. Up to 12 people in a room.</p>
      <form class="page" style="padding:0;margin:0"><div><label for="name">Your name</label><input type="text" id="name" maxlength="16" autocomplete="nickname" value="${esc(saved.name)}"></div>
      <div><label for="room">Room code</label><input type="text" id="room" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(code)}"></div><p class="err" role="alert">${esc(error)}</p>
      <div class="row"><button class="btn main big">Join room</button><button class="btn big" type="button" id="make">Open a new room</button></div></form></div>`, saved.name ? '#room' : '#name');
    const go = async (path, extra) => {
      saved.name = $('#name').value.trim(); save(); const btns = app.querySelectorAll('.btn'); btns.forEach(b => { b.disabled = true; });
      const slow = setTimeout(() => { const e = $('.err'); if (e) e.textContent = 'Waking the server up. This can take a minute.'; }, 2500);
      try { enter(await api(path, { name: saved.name, ...extra })); }
      catch (e) { btns.forEach(b => { b.disabled = false; }); if ($('.err')) $('.err').textContent = e.message; } finally { clearTimeout(slow); }
    };
    on({ '#home': home, '#make': () => go('', { rounds: ROUNDS }), form: () => {
      const c = KZ.cleanCode($('#room').value); if (c.length !== 4) { $('.err').textContent = 'Room codes have four characters.'; return; } go(`/${c}/join`);
    } });
  }
  function enter(joined) {
    seat.set(joined); room = { ...joined, state: null, skew: 0 }; const mine = room;
    history.replaceState(null, '', `${location.pathname}?room=${room.code}`);
    room.source = new EventSource(`${PARTY}/${room.code}/events?token=${room.token}`);
    room.source.onmessage = e => { if (room !== mine) return; const s = JSON.parse(e.data), prev = room.state; room.state = s; room.skew = Date.now() - s.now; drawRoom(prev); };
    room.source.onerror = () => { if (!unloading && room === mine && room.source.readyState === EventSource.CLOSED) { exit(); partyDoor(joined.code, 'You lost your place in that room. Join again.'); } };
    room.beat = setInterval(() => act('ping').catch(() => {}), 60e3);
  }
  let unloading = false; // a refresh closes the stream too; don't give up the seat for that
  addEventListener('beforeunload', () => { unloading = true; }); addEventListener('pageshow', () => { unloading = false; });
  function exit() { if (!room) return; room.source.close(); clearInterval(room.beat); room = null; seat.set(null); }
  const leave = () => { act('leave').catch(() => {}); exit(); home(); };

  const roster = (s, mode) => `<ul class="people sandy">${[...s.players].sort((a, b) => mode === 'lobby' ? 0 : b.score - a.score).map(p => `<li class="${p.online ? '' : 'off'}">${mode === 'reveal' ? find(p.tier) : ''}<div>${esc(p.name)}${p.id === s.you ? ' (you)' : ''}<small>${mode === 'reveal' ? (p.answer ? esc(p.answer) : 'No answer') : [p.id === s.hostId ? 'Host' : '', p.online ? '' : 'Disconnected', mode === 'play' && p.online ? (p.done ? 'Answer in' : 'Thinking') : ''].filter(Boolean).join(', ')}</small></div>${mode === 'lobby' ? '' : `<b class="pts">${p.score}</b>`}</li>`).join('')}</ul>`;
  function drawRoom(prev) {
    const s = room.state, host = s.you === s.hostId, me = s.players.find(p => p.id === s.you), out = '<button class="link" id="leave">Leave room</button>';
    if (s.phase === 'lobby') {
      show(`<div class="page"><h1>Your room code</h1><p class="code">${s.code}</p><div class="row"><button class="btn" id="invite">Copy invite link</button>${out}</div>
        <h2>${plural(s.players.length, 'player')} here</h2>${roster(s, 'lobby')}
        ${host ? `<fieldset class="pick"><legend>Rounds</legend>${[3, 5, 10, 15, 20].map(n => `<label><input type="radio" name="rounds" value="${n}" ${n === s.rounds ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset><div><button class="btn main big" id="start">Start the party</button></div>` : `<p>${plural(s.rounds, 'round')}. Waiting for the host to start.</p>`}<p class="err" role="alert"></p></div>`);
      app.querySelectorAll('[name=rounds]').forEach(r => r.addEventListener('change', () => quietly(act('rounds', { rounds: +r.value }))));
      on({ '#invite': (e, el) => copy(`${base()}?room=${s.code}`, el), '#start': () => quietly(act('start')) });
    } else if (s.phase === 'play') {
      const same = prev && prev.phase === 'play' && prev.round === s.round && $('#people');
      if (same) { // keep the input and its text; refresh only what changed
        $('#people').innerHTML = roster(s, 'play');
        if (me.done) lockIn(s);
      } else {
        show(`<div class="page"><div class="top"><span>Round ${s.round} of ${s.rounds}</span><span>Room ${s.code}</span></div><div class="slate">${slate(s.prompt)}<div id="slot">${answerForm}<button class="link" id="pass">Skip this one</button></div></div><div id="people">${roster(s, 'play')}</div>${out}</div>`, '#answer', deep(s.round, s.rounds));
        say(ask(s.prompt)); clock(() => room ? room.state.deadline + room.skew : 0, SECONDS * 1000, () => { if (room?.state.phase === 'play') { quietly(act('pass', { round: s.round })); } });
        on({ form: async () => {
          const box = $('#answer'), text = box.value; if (!text.trim()) return;
          try { const r = await act('answer', { text, round: s.round }); if ((r.status === 'unknown' || r.status === 'offrule') && $('#answer')) miss(r, s.prompt); } catch (e) { if ($('.hint')) $('.hint').textContent = e.message; }
        }, '#pass': () => quietly(act('pass', { round: s.round })) });
        if (me.done) lockIn(s);
      }
    } else if (s.phase === 'reveal') {
      show(`<div class="page"><div class="top"><span>Round ${s.round} of ${s.rounds}</span><span>Room ${s.code}</span></div><h2>${esc(ask(s.prompt))}</h2>${roster(s, 'reveal')}
        <div class="slate">${rare(s.best)}</div><div class="row">${host ? `<button class="btn main" id="next">${s.round >= s.rounds ? 'Show the winner' : 'Next prompt'}</button>` : '<span>Next prompt in a few seconds</span>'}${out}</div><p class="err"></p></div>`, '', deep(s.round, s.rounds));
      on({ '#next': () => quietly(act('next')) });
    } else {
      const top = Math.max(...s.players.map(p => p.score)), won = s.players.filter(p => p.score === top), perfect = top === s.rounds * 100 && s.rounds >= ROUNDS;
      show(`<div class="page">${perfect ? angel() : ''}<h1>${top === 0 ? 'Nobody scored. Rematch?' : won.length > 1 ? `A tie: ${won.map(p => esc(p.name)).join(' and ')}` : `${esc(won[0].name)} wins`}</h1>${roster(s, 'final')}
        <div class="row">${host ? '<button class="btn main big" id="start">Play again</button><button class="btn" id="lobby">Change rounds</button>' : '<span>The host can start another game.</span>'}${out}</div><p class="err"></p></div>`);
      on({ '#start': () => quietly(act('start')), '#lobby': () => quietly(act('lobby')) });
    }
    on({ '#leave': leave });
  }
  function lockIn(s) {
    const slot = $('#slot'); if (!slot || slot.dataset.done) return; slot.dataset.done = 1;
slot.innerHTML = s.mine ? result(s.mine, '. Waiting for the others.') : '<p class="hint">Sitting this one out. Waiting for the others.</p>';
  }

  // --- links: ?room=CODE joins a party, ?run=CODE&rounds=N&topic=T replays a run
  const q = new URLSearchParams(location.search), kept = seat.get(), wanted = KZ.cleanCode(q.get('room') || '');
  if (wanted) { if (kept?.code === wanted) enter(kept); else partyDoor(wanted); }
  else if (q.get('run')) {
    const total = Math.min(999, Math.max(0, Math.floor(+(q.get('rounds') ?? ROUNDS)) || 0)), topic = KZ.topics.includes(q.get('topic')) ? q.get('topic') : '', code = KZ.cleanCode(q.get('run'));
    home(); if (code) start(code, total, topic);
  } else home();
})();
