/* =========================================================
   DAYCADE — Anglerithm
   An AI angler chains 8 questions: each new question grows out of
   your previous answer. Claude judges how rare each answer is and
   it sinks into the matching depth zone (same points as before).
   Talks to /api/anglerithm (see api/anglerithm.js). If that endpoint is
   unreachable the game falls back to the built-in charted prompts.
   ========================================================= */
(function () {
'use strict';
const { h, $, $$, sleep } = F;
const PB = window.PromptBank;
const ID = 'anglerithm';
const ROUNDS = 8, TIME = 25;
const API = 'api/anglerithm';
const FORCED_OFFLINE = F.params.get('offline') === '1' || location.protocol === 'file:';

const ZONES = [
  { name: 'Sunlit',   color: '#ffd166', emoji: '🟨', pts: 10,  m: [25, 195] },
  { name: 'Twilight', color: '#5ff2a0', emoji: '🟩', pts: 30,  m: [210, 990] },
  { name: 'Midnight', color: '#4c8dff', emoji: '🟦', pts: 60,  m: [1050, 3950] },
  { name: 'Abyssal',  color: '#a66bff', emoji: '🟪', pts: 85,  m: [4050, 5950] },
  { name: 'Hadal',    color: '#ff4f7b', emoji: '🟥', pts: 100, m: [6100, 10935] },
];
const RANKS = [[0, 'Paddler', 'Barely got your feet wet. Everyone thought of those.'], [120, 'Snorkeler', 'Bobbing near the surface with the crowd.'],
  [240, 'Scuba Diver', 'A few answers found the dark water.'], [360, 'Submariner', 'Comfortably below the crowd.'],
  [480, 'Trench Explorer', 'Your picks went where the light gives up.'], [600, 'Abyss Walker', 'Nobody else was down there with you.'],
  [720, 'Hadal Legend', 'Deeper than the deepest fish. Unreal.']];
/* themes for unlimited-mode opening questions (the AI writes the actual question) */
const SPARKS = ['food from around the world', 'outer space', 'the ocean', 'music', 'sport', 'famous cities', 'inventions', 'board games', 'dinosaurs', 'painting',
  'famous buildings', 'birds', 'desserts', 'islands', 'mythology', 'weather', 'jobs', 'vehicles', 'kitchen tools', 'fashion', 'gardening', 'insects', 'rivers',
  'languages', 'festivals', 'toys', 'chemistry', 'the human body', 'musical instruments', 'cheese', 'breakfast', 'trees', 'gemstones', 'castles', 'the circus',
  'pirates', 'robots', 'volcanoes', 'deserts', 'the Arctic', 'rainforests', 'farm life', 'bakeries', 'sweets', 'spices', 'tea and coffee', 'fairy tales',
  'video games', 'cartoons', 'trains', 'bridges', 'mountains', 'card games', 'magic tricks', 'camping', 'the Olympics', 'mathematics', 'museums', 'shoes',
  'hats', 'flowers', 'reptiles', 'big cats', 'horses', 'dogs', 'cats', 'planets', 'photography', 'architecture', 'poetry', 'dance', 'theatre', 'airports',
  'beaches', 'sea creatures', 'ancient Egypt', 'ancient Rome', 'knights', 'superstitions', 'fonts and lettering', 'clocks and time', 'maps', 'boats', 'fruit',
  'street food', 'soups', 'sandwiches', 'pasta', 'birdsong', 'fungi', 'minerals', 'perfume', 'colours', 'origami and paper', 'puzzles', 'libraries'];

/* ---------- small helpers ---------- */
const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const clampInt = (v, a, b) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a; };
const list = (v, n) => (Array.isArray(v) ? v.map((x) => clean(x, 40)).filter(Boolean).slice(0, n) : []);

/* pixel lantern used by the "thinking" screen; glass + glow follow currentColor */
const LANTERN = `<svg viewBox="0 0 16 24" shape-rendering="crispEdges" aria-hidden="true">
  <g fill="#6b4f22"><rect x="6" y="0" width="4" height="1"/><rect x="5" y="1" width="1" height="2"/><rect x="10" y="1" width="1" height="2"/><rect x="6" y="3" width="4" height="1"/>
  <rect x="3" y="4" width="10" height="1"/><rect x="2" y="5" width="12" height="2"/><rect x="2" y="7" width="1" height="11"/><rect x="13" y="7" width="1" height="11"/>
  <rect x="2" y="18" width="12" height="2"/><rect x="4" y="20" width="8" height="1"/><rect x="6" y="21" width="4" height="1"/></g>
  <g fill="#c99a45"><rect x="3" y="5" width="10" height="1"/><rect x="3" y="18" width="10" height="1"/></g>
  <rect x="3" y="7" width="10" height="11" fill="currentColor" opacity=".55"/>
  <rect x="3" y="7" width="2" height="11" fill="#ffffff" opacity=".22"/>
  <rect x="7" y="7" width="2" height="11" fill="#6b4f22" opacity=".35"/>
  <g fill="#fff7cf"><rect x="7" y="10" width="2" height="5"/><rect x="6" y="12" width="4" height="2"/><rect x="7" y="9" width="1" height="1"/></g>
</svg>`;

window.Anglerithm = function () {
  const g = F.game(ID);
  const MAX = ROUNDS * 100;
  F.chrome(ID, { onHelp: showHelp, onStats: () => F.showStats(ID) });
  const ocean = new F.Ocean({ depth: 0.12, kelp: 0.35 });
  const main = $('#main');
  main.append(F.gameHeader(ID));
  const stage = h('div', { class: 'stage' });
  main.append(stage);

  let S = null, P = {}, raf = 0, timerLeft = TIME * 1000;
  let aiDown = FORCED_OFFLINE, aiFails = 0, offlineToldOnce = false;
  const pending = new Map();
  const total = () => S.answers.reduce((s, a) => s + (a.pts || 0), 0);
  const colorOf = (a) => (a.miss ? '#4f6d84' : ZONES[a.tier].color);
  const tagOf = (a) => (a.miss ? 'no answer' : ZONES[a.tier].name);
  const bankIds = () => PB.list.map((p) => p.id);
  const bankQ = (pid) => ({ q: PB.list[pid].q, pid, src: 'bank' });

  /* ---------- question sources ---------- */
  function dailyOpener() {
    const perm = F.rng('anglerithm-openers-v1').shuffle(bankIds());
    const N = perm.length, d = F.dayNumber();
    return bankQ(perm[(((d - 1) % N) + N) % N]);
  }
  function nextBankQ() {
    const used = new Set(S.qs.filter((q) => q && q.src === 'bank').map((q) => q.pid));
    const order = F.rng(`${ID}:bank:${S.seed}`).shuffle(bankIds());
    return bankQ(order.find((pid) => !used.has(pid)) ?? order[0]);
  }
  function goOffline(reason) {
    aiDown = true;
    if (P.mode) P.mode.classList.add('show');
    if (!offlineToldOnce && reason) { offlineToldOnce = true; F.toast(reason, 3200); }
  }
  async function callAI(body) {
    if (aiDown) throw new Error('offline');
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 30000);
      try {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
        if (r.status === 404 || r.status === 405 || r.status === 501) { goOffline('The AI lantern isn’t connected here — using charted prompts.'); throw new Error('no api'); }
        if (r.ok) { const j = await r.json(); aiFails = 0; return j; }
        lastErr = new Error('http ' + r.status);
        if (r.status < 500 && r.status !== 429) break;
      } catch (e) { lastErr = e; if (aiDown) break; }
      finally { clearTimeout(to); }
      await sleep(800);
    }
    if (++aiFails >= 2) goOffline('Lost the AI lantern’s signal — switching to charted prompts.');
    throw lastErr || new Error('ai failed');
  }
  /* question i (0-based); prefetched while the previous answer sinks */
  function ensureQuestion(i) {
    if (S.qs[i]) return Promise.resolve(S.qs[i]);
    if (pending.has(i)) return pending.get(i);
    const run = S.run;
    const p = (async () => {
      let q = null;
      if (!aiDown) {
        try {
          const trail = S.qs.slice(0, i).map((x, k) => ({ prompt: x.q, answer: S.answers[k] && !S.answers[k].miss ? S.answers[k].display : null }));
          const body = { action: 'next', trail };
          if (!trail.length) body.spark = F.rng(`${ID}:spark:${S.seed}`).pick(SPARKS);
          const r = await callAI(body);
          const text = clean(r && r.question, 100);
          if (text.length > 6) q = { q: text, from: clean(r.from, 40), src: 'ai' };
        } catch (e) { /* fall back below */ }
      }
      if (!q) q = nextBankQ();
      if (S.run === run && !S.qs[i]) { S.qs[i] = q; saveProg(); }
      pending.delete(i);
      return S.qs[i] || q;
    })();
    pending.set(i, p);
    return p;
  }
  async function judge(q, val) {
    if (q.src === 'bank') {
      const p = PB.list[q.pid];
      const item = PB.lookup(p, val);
      const surface = PB.tierItems(p, 0).slice(0, 4).map((x) => x.display);
      const deep = F.rng(`deep:${p.id}:${S.seed}`).shuffle(PB.tierItems(p, 4)).slice(0, 3).map((x) => x.display);
      if (item) return { valid: true, display: item.display, tier: item.tier, note: '', surface, deep };
      if (aiDown) return { valid: false, note: `“${val}” isn’t on our charts — try another!` };
      const r = await callAI({ action: 'judge', prompt: q.q, answer: val });
      return { valid: !!r.valid, display: clean(r.canonical || val, 40), tier: clampInt(r.tier, 0, 4), note: clean(r.note, 140), surface, deep };
    }
    const r = await callAI({ action: 'judge', prompt: q.q, answer: val });
    return { valid: !!r.valid, display: clean(r.canonical || val, 40), tier: clampInt(r.tier, 0, 4), note: clean(r.note, 140), surface: list(r.surface, 4), deep: list(r.deep, 3) };
  }

  /* ---------- state & saving ---------- */
  function fresh(seed, opener) { return { seed, qs: opener ? [opener] : [], i: 0, answers: [], phase: 'intro', run: Math.random() }; }
  function saveProg() {
    if (!F.isDaily || !S || S.phase === 'done') return;
    const live = S.phase === 'answer' || S.phase === 'judging';
    F.progress.set(ID, { qs: S.qs.filter(Boolean), answers: S.answers, cur: live ? S.i : -1, left: live ? Math.round(timerLeft) : 0 });
  }
  function boot() {
    if (F.isDaily) {
      const done = F.stats.daily(ID);
      if (done && done.state) { S = Object.assign(fresh(F.seed), done.state, { phase: 'done' }); renderResults(true); return; }
      S = fresh(F.seed, dailyOpener());
      const prog = F.progress.get(ID);
      if (prog && Array.isArray(prog.answers)) {
        S.qs = Array.isArray(prog.qs) && prog.qs.length ? prog.qs : S.qs;
        S.answers = prog.answers.slice(0, ROUNDS);
        S.i = S.answers.length;
        S.resumeLeft = prog.cur === S.i && prog.left > 0 ? Math.max(4000, prog.left) : null;
        if (S.i >= ROUNDS) { finish(); return; }
      }
    } else {
      S = fresh(F.params.get('seed') || F.seed);
    }
    renderIntro();
  }

  /* ---------- art ---------- */
  function anglerArt(scale) {
    const wrap = h('div', { class: 'angler-art bob' });
    const sp = F.spriteEl('angler', { scale });
    const glow = h('div', { class: 'lure-glow' });
    wrap.append(glow, sp);
    const { w } = F.spriteSize('angler');
    glow.style.left = `${(20 / w) * 100}%`; glow.style.top = `${scale * 4.5}px`;
    glow.style.width = glow.style.height = `${scale * 16}px`;
    return wrap;
  }
  const lanternEl = (cls = '') => h('div', { class: 'lantern ' + cls, html: LANTERN });

  /* ---------- intro ---------- */
  function renderIntro() {
    cancelTimer(); stage.innerHTML = '';
    document.body.classList.remove('playing');
    const resume = F.isDaily && S.i > 0;
    const steps = [['cq', 'Name a country in East Asia'], ['ca', 'South Korea'], ['cq', 'Name a South Korean company'], ['ca', 'Samsung'], ['cq', 'Name a Samsung product'], ['ca dim', '…']];
    const chain = h('div', { class: 'chain-demo', 'aria-label': 'Example chain' },
      steps.map(([c, t], k) => [k ? h('span', { class: 'ar', 'aria-hidden': 'true' }, '→') : null, h('span', { class: c }, t)]));
    const rules = [
      h('li', {}, h('b', {}, `${ROUNDS} questions`), F.isDaily ? '. The first one is the same for every diver today, then the chain follows ' : ' per dive, as many dives as you like. The chain follows ', h('i', {}, 'your'), ' answers.'),
      h('li', {}, 'Each question is written by AI and ', h('b', {}, 'grows out of your last answer'), '.'),
      h('li', {}, h('b', {}, `${TIME} seconds`), ' to name one thing that fits. The clock pauses while the AI thinks.'),
      h('li', {}, 'The AI judges how rare your answer is. Obvious answers float; ', h('b', {}, 'rare answers sink'), ' into darker zones and score more.')];
    const legend = h('div', { class: 'legend' }, ZONES.map((z) => h('div', { class: 'lg', style: { '--zc': z.color } }, h('i'), h('span', {}, z.name), h('b', {}, `+${z.pts}`))));
    const btn = h('button', { class: 'btn big', onclick: start }, resume ? 'Resume dive' : 'Begin the dive', h('span', { class: 'arrow', html: F.icon('down', 14) }));
    stage.append(h('div', { class: 'narrow' }, h('div', { class: 'panel accent intro rise d1' },
      h('div', { class: 'intro-art' }, anglerArt(7)),
      h('p', { class: 'lede' }, g.blurb),
      chain,
      h('ul', { class: 'rules' }, rules),
      legend,
      resume ? h('p', { class: 'hint center', style: { marginTop: '16px' } }, `You're ${S.i}/${ROUNDS} through today's dive${S.resumeLeft ? ' — you’ll pick up the question you were on' : ''}.`) : null,
      h('div', { class: 'btn-row', style: { marginTop: '24px' } }, btn))));
    S.phase = 'intro';
  }

  /* ---------- play screen ---------- */
  function buildPlay() {
    stage.innerHTML = '';
    document.body.classList.add('playing');
    const pips = h('div', { class: 'pips' }, Array.from({ length: ROUNDS }, () => h('div', { class: 'pip' })));
    P.pips = $$('.pip', pips);
    P.score = h('div', { class: 'val' }, '0');
    P.right = h('div', { class: 'val' }, '0 m');
    const hud = h('div', { class: 'hud' },
      h('div', { class: 'hud-box' }, h('div', { class: 'eyebrow' }, 'Score'), P.score), pips,
      h('div', { class: 'hud-box r' }, h('div', { class: 'eyebrow' }, 'Deepest'), P.right));
    P.qn = h('div', { class: 'eyebrow acc' });
    P.src = h('div', { class: 'q-src' });
    P.mode = h('div', { class: 'mode-flag' + (aiDown ? ' show' : ''), title: 'The AI is unavailable, so questions come from the built-in charts' }, 'charted mode');
    P.q = h('h2', { class: 'q' });
    P.card = h('div', { class: 'panel accent prompt-card' }, h('div', { class: 'q-top' }, P.qn, P.mode), P.q, P.src);
    P.C = 2 * Math.PI * 27;
    P.timer = h('div', { class: 'timer', html: `<svg viewBox="0 0 66 66"><circle class="track" cx="33" cy="33" r="27" stroke-width="7"/><circle class="bar" cx="33" cy="33" r="27" stroke-width="7" stroke-dasharray="${P.C}" stroke-dashoffset="0"/></svg><div class="num">${TIME}</div>` });
    P.bar = $('.bar', P.timer); P.num = $('.num', P.timer);
    P.input = h('input', { class: 'input', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '40', placeholder: 'type one answer…', 'aria-label': 'Your answer', enterkeyhint: 'go' });
    P.go = h('button', { class: 'btn', type: 'submit' }, 'Sink it');
    P.form = h('form', { class: 'answer-row', onsubmit: (e) => { e.preventDefault(); submit(); } }, P.timer, P.input, P.go);
    P.input.addEventListener('input', () => { F.sound.key(); if (P.hint.classList.contains('err')) { P.hint.textContent = ''; P.hint.className = 'hint'; } });
    P.hint = h('div', { class: 'hint', 'aria-live': 'polite' });
    P.reveal = h('div', { class: 'reveal-wrap' });
    P.thinkT = h('div', { class: 'think-title' });
    P.thinkS = h('div', { class: 'think-sub' });
    P.think = h('div', { class: 'think', role: 'status', 'aria-live': 'polite' },
      h('div', { class: 'think-glow' }), lanternEl('spin'),
      h('div', { class: 'think-text' }, P.thinkT, h('div', { class: 'think-dots' }, h('i'), h('i'), h('i')), P.thinkS));
    P.side = buildColumn();
    stage.append(h('div', { class: 'play rise' }, hud, h('div', { class: 'play-grid' }, h('div', { class: 'play-main' }, P.card, P.form, P.hint, P.reveal, P.think), P.side)));
    S.answers.forEach((a, i) => markPip(i, a));
    P.deep = 0;
    S.answers.forEach((a) => { if (a.m) P.deep = Math.max(P.deep, a.m); });
    P.score.textContent = F.fmt(total());
    P.right.textContent = `${F.fmt(P.deep)} m`;
    requestAnimationFrame(() => S.answers.forEach((a, i) => { if (!a.miss) addMarker(i, a, false); }));
  }
  function buildColumn() {
    P.bands = ZONES.map((z) => h('div', { class: 'band', style: { '--zc': z.color } }, h('span', { class: 'bn' }, z.name), h('span', { class: 'bp' }, `+${z.pts}`)));
    P.markers = h('div', { class: 'markers' });
    P.token = h('div', { class: 'token hidden' });
    P.col = h('div', { class: 'column panel', 'aria-hidden': 'true' }, h('div', { class: 'surface' }), P.bands, P.markers, P.token);
    return P.col;
  }
  const slotX = (i) => 30 + ((i + 0.5) / ROUNDS) * 64;
  function bandY(a) {
    const band = P.bands[a.tier];
    const f = 0.3 + 0.4 * F.rng(`y:${a.display}`).next();
    return band.offsetTop + band.offsetHeight * f;
  }
  function addMarker(i, a, anim) {
    const y = (bandY(a) / P.col.clientHeight) * 100;
    P.markers.append(h('div', { class: 'marker' + (anim ? '' : ' still'), style: { left: slotX(i) + '%', top: y + '%', '--zc': ZONES[a.tier].color }, title: `${i + 1}. ${a.display}` }, String(i + 1)));
  }
  function markPip(i, a) { const el = P.pips[i]; el.classList.remove('now'); el.style.background = colorOf(a); el.style.boxShadow = `0 0 10px ${colorOf(a)}`; }

  /* ---------- thinking screen ---------- */
  let thinkMsgT = 0, thinkShownAt = 0, thinkDelay = 0;
  function showThinking(title, subs) {
    clearTimeout(thinkDelay);
    thinkDelay = setTimeout(() => {
      P.thinkT.textContent = title;
      let k = 0; P.thinkS.textContent = subs[0];
      clearInterval(thinkMsgT);
      thinkMsgT = setInterval(() => { k = (k + 1) % subs.length; P.thinkS.classList.remove('swap'); void P.thinkS.offsetWidth; P.thinkS.classList.add('swap'); P.thinkS.textContent = subs[k]; }, 2300);
      P.think.classList.add('on'); thinkShownAt = performance.now();
    }, 140);
  }
  async function hideThinking() {
    clearTimeout(thinkDelay);
    if (!P.think.classList.contains('on')) return;
    const shown = performance.now() - thinkShownAt;
    if (shown < 650) await sleep(650 - shown);
    clearInterval(thinkMsgT);
    P.think.classList.remove('on');
  }

  /* ---------- round flow ---------- */
  function start() {
    F.sound.blip();
    buildPlay();
    goQuestion();
  }
  async function goQuestion() {
    const i = S.i;
    if (i >= ROUNDS) return finish();
    P.pips.forEach((el, k) => el.classList.toggle('now', k === i));
    P.reveal.innerHTML = ''; P.hint.textContent = ''; P.hint.className = 'hint';
    if (!S.qs[i]) {
      S.phase = 'thinking';
      P.form.classList.add('hidden');
      const last = S.answers[i - 1];
      const subs = i === 0
        ? ['Choosing a place to start…', 'Lowering the lantern…', 'Reading the currents…']
        : last && !last.miss
          ? [`Following “${last.display}” into the deep…`, 'Looking for a new branch…', 'Making sure it has rare answers too…']
          : ['The line went slack, so the lantern drifts on…', 'Branching from the last question instead…', 'Reading the currents…'];
      showThinking(`Thinking of question ${i + 1}`, subs);
      await ensureQuestion(i);
      await hideThinking();
      if (S.i !== i || S.phase !== 'thinking') return;
    }
    showQuestion(i);
  }
  function showQuestion(i) {
    const q = S.qs[i];
    P.qn.textContent = `Question ${i + 1} of ${ROUNDS}`;
    P.q.textContent = q.q;
    const prev = S.answers[i - 1];
    P.src.innerHTML = '';
    if (q.src === 'ai') P.src.append(h('span', { class: 'lantern-chip', html: LANTERN }), i > 0 && prev && !prev.miss ? h('span', {}, 'grew from ', h('b', {}, prev.display)) : h('span', {}, i === 0 ? 'opening question by AI' : 'a fresh branch by AI'));
    else P.src.append(h('span', {}, i === 0 && F.isDaily ? 'today’s opening question — the same for every diver' : 'charted prompt'));
    P.card.classList.remove('swap'); void P.card.offsetWidth; P.card.classList.add('swap');
    P.form.classList.remove('hidden');
    P.input.value = ''; P.input.disabled = false; P.go.disabled = false;
    P.timer.classList.remove('low');
    P.token.className = 'token hidden';
    S.phase = 'answer';
    const left = S.resumeLeft || TIME * 1000; S.resumeLeft = null;
    timerLeft = left; saveProg();
    setTimeout(() => P.input.focus({ preventScroll: true }), 60);
    startTimer(left);
  }
  function startTimer(ms) {
    cancelTimer();
    const full = TIME * 1000, end = performance.now() + ms;
    let lastSec = -1, lastSave = performance.now();
    const tick = (now) => {
      const left = Math.max(0, end - now); timerLeft = left;
      P.bar.style.strokeDashoffset = String(P.C * (1 - left / full));
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec) { lastSec = sec; P.num.textContent = sec; P.timer.classList.toggle('low', sec <= 5); if (sec <= 5 && sec > 0) F.sound.tick(); }
      if (now - lastSave > 1000) { lastSave = now; saveProg(); }
      if (left <= 0) { raf = 0; if (S.phase === 'answer') { F.sound.bad(); lockIn(null, ''); } return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function cancelTimer() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  async function submit() {
    if (S.phase !== 'answer') return;
    const val = clean(P.input.value, 40);
    if (!val) { shake(); return; }
    const i = S.i, q = S.qs[i];
    S.phase = 'judging'; cancelTimer(); saveProg();
    P.input.disabled = true; P.go.disabled = true;
    showThinking('Weighing your answer', [`How deep will “${val}” sink?`, 'Asking how many people would say it…', 'Checking it really fits…']);
    let res = null;
    try { res = await judge(q, val); } catch (e) { res = null; }
    await hideThinking();
    if (S.i !== i || S.phase !== 'judging') return;
    if (!res) {
      if (aiDown && q.src === 'ai') {
        S.qs[i] = nextBankQ(); S.resumeLeft = TIME * 1000;
        F.toast('Switched to a charted prompt — the clock has been reset.', 2600);
        showQuestion(i); return;
      }
      backToAnswer('The lantern flickered — try that again.');
      return;
    }
    if (!res.valid) { F.sound.bad(); shake(); backToAnswer(res.note || `“${val}” doesn’t fit — try another!`); return; }
    lockIn(res, val);
  }
  function backToAnswer(msg) {
    P.hint.className = 'hint err'; P.hint.textContent = msg;
    S.phase = 'answer';
    P.input.disabled = false; P.go.disabled = false;
    P.input.focus({ preventScroll: true }); P.input.select();
    startTimer(Math.max(1500, timerLeft));
  }
  function shake() { P.form.classList.remove('shake'); void P.form.offsetWidth; P.form.classList.add('shake'); }

  function lockIn(res, val) {
    S.phase = 'anim';
    cancelTimer();
    P.input.disabled = true; P.go.disabled = true; P.input.blur();
    const q = S.qs[S.i];
    const ans = res
      ? { input: val, display: res.display, tier: res.tier, pts: ZONES[res.tier].pts, note: res.note, surface: res.surface, deep: res.deep }
      : { miss: true, pts: 0, surface: [], deep: [] };
    if (res) { const z = ZONES[res.tier]; ans.m = Math.round(F.rng(`${q.q}:${res.display}`).float(z.m[0], z.m[1]) / 5) * 5; }
    if (!res && q.src === 'bank') {
      const p = PB.list[q.pid];
      ans.surface = PB.tierItems(p, 0).slice(0, 4).map((x) => x.display);
      ans.deep = F.rng(`deep:${p.id}:${S.seed}`).shuffle(PB.tierItems(p, 4)).slice(0, 3).map((x) => x.display);
    }
    S.answers[S.i] = ans;
    saveProg();
    if (S.i + 1 < ROUNDS) ensureQuestion(S.i + 1); // the AI starts on the next question while this one sinks
    if (matchMedia('(max-width: 860px)').matches) P.col.scrollIntoView({ behavior: 'smooth', block: 'center' });
    animateSink(ans).then(() => showReveal(ans));
  }

  function popPoints(rect, pts, color) {
    const el = h('div', { class: 'pts-pop', style: { left: rect.left + rect.width / 2 + 'px', top: rect.top + rect.height / 2 + 'px', color: color || '#fff' } }, `+${pts}`);
    document.body.append(el); setTimeout(() => el.remove(), 1200);
  }
  function bumpScore() {
    const from = parseInt(P.score.textContent.replace(/,/g, ''), 10) || 0;
    P.score.classList.remove('bump'); void P.score.offsetWidth; P.score.classList.add('bump');
    F.countUp(P.score, total(), { from, dur: 600 });
  }
  async function animateSink(ans) {
    const i = S.i;
    P.token.className = 'token';
    P.token.style.setProperty('--zc', ans.miss ? '#8db0c6' : ZONES[ans.tier].color);
    P.token.textContent = ans.miss ? 'out of time' : ans.display;
    const W = P.col.clientWidth, tw = P.token.offsetWidth;
    const cx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, (slotX(i) / 100) * W));
    P.token.style.left = cx + 'px';
    if (ans.miss) { markPip(i, ans); P.token.classList.add('slack'); await sleep(1000); P.token.classList.add('hidden'); return; }
    const y0 = 13, y1 = bandY(ans), dur = 650 + ans.tier * 420;
    F.sound.sink(dur / 1000);
    const anim = P.token.animate([{ transform: `translate(-50%,-50%) translateY(${y0}px)` }, { transform: `translate(-50%,-50%) translateY(${y1}px)` }],
      { duration: dur, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    const bub = setInterval(() => { const r = P.token.getBoundingClientRect(); F.fx.bubbles(r.left + r.width / 2, r.top + 2, { n: 1, spread: r.width * 0.7 }); }, 70);
    ocean.setDepth(0.12 + 0.18 * ans.tier);
    const fromDeep = P.deep;
    if (ans.m > P.deep) { P.deep = ans.m; F.countUp(P.right, ans.m, { from: fromDeep, dur, fmt: (v) => `${F.fmt(v)} m` }); }
    await anim.finished;
    clearInterval(bub);
    const band = P.bands[ans.tier];
    band.classList.remove('hit'); void band.offsetWidth; band.classList.add('hit');
    const r = P.token.getBoundingClientRect();
    const zc = ZONES[ans.tier].color;
    F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 8 + ans.tier * 9, colors: [zc, '#ffffff', zc], speed: 2.5 + ans.tier * 1.2, g: 0.06, size: 4 });
    popPoints(r, ans.pts, zc);
    [F.sound.meh, F.sound.good, F.sound.good, F.sound.great, F.sound.great][ans.tier]();
    markPip(i, ans); bumpScore();
    await sleep(650);
    P.token.classList.add('hidden'); anim.cancel();
    addMarker(i, ans, true);
    ocean.setDepth(0.1 + 0.8 * (total() / MAX));
  }

  function showReveal(ans) {
    const z = ans.miss ? null : ZONES[ans.tier];
    const last = S.i === ROUNDS - 1;
    const body = h('div', { class: 'panel reveal rise', style: { '--zc': z ? z.color : '#4f6d84' } },
      h('div', { class: 'rv-top' }, h('span', { class: 'rv-zone' }, z ? `${z.name} zone` : 'Out of time'), h('span', { class: 'rv-pts' }, `+${ans.pts}`)),
      ans.miss ? h('p', { class: 'rv-line' }, 'The line went slack — no answer, no points.')
        : h('p', { class: 'rv-line' }, h('b', {}, `“${ans.display}”`), ` sank to ${F.fmt(ans.m)} m.`),
      ans.note ? h('p', { class: 'rv-note' }, h('span', { class: 'lantern-chip', html: LANTERN }), ans.note) : null,
      ans.surface && ans.surface.length ? h('div', { class: 'rv-row' }, h('div', { class: 'eyebrow' }, 'Floating at the surface'), h('div', { class: 'rv-list' }, ans.surface.join(' · '))) : null,
      ans.deep && ans.deep.length ? h('div', { class: 'rv-row' }, h('div', { class: 'eyebrow' }, 'Lurking in the hadal dark'), h('div', { class: 'rv-list deep' }, ans.deep.join(' · '))) : null,
      last ? null : h('p', { class: 'rv-next' }, ans.miss ? 'The lantern will drift to a new topic for the next question.' : h('span', {}, 'The next question will follow ', h('b', {}, `“${ans.display}”`), '.')),
      nextBtn(last));
    P.form.classList.add('hidden'); P.hint.textContent = '';
    P.reveal.append(body);
    S.phase = 'reveal';
  }
  function nextBtn(last) {
    const b = h('button', { class: 'btn wide next', style: { marginTop: '20px' }, onclick: advance }, last ? 'Surface & see results' : 'Next question', h('span', { html: F.icon('play', 9) }));
    setTimeout(() => b.focus({ preventScroll: true }), 80);
    return b;
  }
  function advance() {
    if (S.phase !== 'reveal') return;
    S.phase = 'x'; S.i++; F.sound.click();
    if (S.i >= ROUNDS) finish(); else goQuestion();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !S || e.target.tagName === 'BUTTON' || F.typing()) return;
    if (S.phase === 'reveal') { e.preventDefault(); advance(); }
    else if (S.phase === 'intro' && !$('.modal-back')) { e.preventDefault(); start(); }
  });

  /* ---------- results ---------- */
  function finish() {
    S.phase = 'done'; cancelTimer();
    const score = total();
    const result = { score, label: String(score), state: { seed: S.seed, qs: S.qs, answers: S.answers, i: ROUNDS } };
    if (F.isDaily) F.stats.recordDaily(ID, result);
    else F.stats.recordUnlimited(ID, score);
    renderResults(false);
  }
  function shareText(score) {
    const head = F.isDaily ? `${g.emoji} ${g.name} #${F.dayNumber()}` : `${g.emoji} ${g.name} ∞`;
    const em = S.answers.map((a) => (a.miss ? '⬛' : ZONES[a.tier].emoji)).join('');
    const best = S.answers.filter((a) => !a.miss).sort((a, b) => b.tier - a.tier || b.m - a.m)[0];
    const extra = best ? `\nDeepest catch: ${ZONES[best.tier].name} zone, ${F.fmt(best.m)} m` : '';
    const url = F.siteUrl();
    return `${head} — ${score}/${MAX}\n${em}${extra}${url ? '\n' + url : ''}`;
  }
  function renderResults(already) {
    cancelTimer(); stage.innerHTML = '';
    document.body.classList.remove('playing');
    const score = total();
    const rk = [...RANKS].reverse().find((r) => score >= r[0]);
    const scoreEl = h('div', { class: 'result-score' }, already ? String(score) : '0');
    const tiles = h('div', { class: 'tiles' }, S.answers.map((a, i) => h('div', { class: `tile popin d${Math.min(i + 2, 8)}`, style: { '--zc': colorOf(a) }, title: tagOf(a) }, h('b', {}, `+${a.pts}`))));
    const trail = h('div', { class: 'trail' }, S.answers.map((a, i) => [i ? h('span', { class: 'tr-arrow', 'aria-hidden': 'true' }, '→') : null,
      h('span', { class: 'tr-chip', style: { '--zc': colorOf(a) } }, a.miss ? '—' : a.display)]));
    const rows = h('div', { class: 'rows' }, S.answers.map((a, i) => {
      const q = S.qs[i] || { q: '' };
      return h('div', { class: `row rise d${Math.min(i + 2, 8)}`, style: { '--zc': colorOf(a) } },
        h('span', { class: 'rq' }, q.q.replace(/^Name (a|an|something|one) /i, '')),
        h('span', { class: 'ra' }, a.miss ? 'no answer' : a.display),
        h('span', { class: 'rz' }, tagOf(a)),
        h('b', { class: 'rp' }, a.pts));
    }));
    const share = h('button', { class: 'btn', onclick: () => F.share(shareText(score)) }, h('span', { html: F.icon('share', 14) }), 'Share');
    const again = F.isDaily
      ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'Play unlimited ∞')
      : h('button', { class: 'btn ghost', onclick: () => { F.setSeed(F.newSeed()); S = fresh(F.seed); pending.clear(); start(); } }, 'Dive again');
    stage.append(h('div', { class: 'narrow results' },
      h('div', { class: 'panel accent rise' },
        h('div', { class: 'eyebrow center' }, F.isDaily ? (already ? `Dive #${F.dayNumber()} · already logged` : `Dive #${F.dayNumber()} complete`) : 'Unlimited dive'),
        h('div', { class: 'res-art' }, anglerArt(5)),
        h('div', { class: 'center' }, scoreEl, h('div', { class: 'result-max' }, `/ ${MAX}`)),
        h('div', { class: 'rank center', style: { marginTop: '14px' } }, rk[1]),
        h('p', { class: 'center muted', style: { margin: '6px 0 0' } }, rk[2]),
        tiles,
        h('div', { class: 'eyebrow center', style: { margin: '4px 0 10px' } }, 'Your trail into the deep'), trail,
        rows,
        h('div', { class: 'btn-row', style: { marginTop: '24px' } }, share, again),
        F.isDaily ? h('div', { class: 'center', style: { marginTop: '18px' } }, F.nextTide('dive')) : null),
      F.moreGames(ID)));
    ocean.setDepth(0.1 + 0.85 * (score / MAX));
    if (!already) {
      F.countUp(scoreEl, score, { dur: 1400, onTick: () => F.sound.tick() }).then(() => {
        const r = scoreEl.getBoundingClientRect();
        if (score >= MAX * 0.6) { F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 46, colors: [g.accent, '#ffffff', '#ff7a59', '#5ff2d0'], speed: 8 }); F.sound.great(); }
        else F.sound.good();
      });
    }
    scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- help ---------- */
  function showHelp() {
    const body = h('div', {},
      h('p', {}, 'Anglerithm is a chain of 8 questions. Each one asks you to name a thing, and the AI writes the next question by following your answer — say “South Korea” and you might be asked for a South Korean company next.'),
      h('ul', { class: 'rules' },
        h('li', {}, 'The AI judges how rare your answer is. Obvious answers stay in the ', h('b', {}, 'Sunlit'), ' zone; the rarest plunge to the ', h('b', {}, 'Hadal'), ' trench.'),
        h('li', {}, `You get ${TIME} seconds per question. The clock pauses while the AI is thinking.`),
        h('li', {}, 'If an answer doesn’t fit, you’ll be told why and can try another while time remains.'),
        h('li', {}, 'Spelling slips and plurals are forgiven.')),
      h('h4', {}, 'Zones'),
      h('div', { class: 'legend' }, ZONES.map((z) => h('div', { class: 'lg', style: { '--zc': z.color } }, h('i'), h('span', {}, z.name), h('b', {}, `+${z.pts}`)))),
      h('h4', {}, 'Daily & unlimited'),
      h('p', {}, `The daily dive starts with the same question for everyone, then branches with your answers. ${F.resetNote}. Unlimited mode lets the AI start somewhere new every dive — play as much as you like, free.`));
    F.modal({ title: 'How to play', body });
  }

  boot();
};
})();
