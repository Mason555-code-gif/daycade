/* =========================================================
   DAYCADE — prompt game engine (Lanternfish & Shoal, the ocean pair)
   kind 'rare'   → rarer answers sink deeper (Lanternfish)
   kind 'common' → match the crowd's top answers (Shoal)
   ========================================================= */
(function () {
'use strict';
const { h, $, $$, sleep } = F;
const PB = window.PromptBank;
const ROUNDS = 6, TIME = 20;

const ZONES = [
  { name: 'Sunlit',   color: '#ffd166', emoji: '🟨', pts: 10,  m: [25, 195] },
  { name: 'Twilight', color: '#5ff2a0', emoji: '🟩', pts: 30,  m: [210, 990] },
  { name: 'Midnight', color: '#4c8dff', emoji: '🟦', pts: 60,  m: [1050, 3950] },
  { name: 'Abyssal',  color: '#a66bff', emoji: '🟪', pts: 85,  m: [4050, 5950] },
  { name: 'Hadal',    color: '#ff4f7b', emoji: '🟥', pts: 100, m: [6100, 10935] },
];
const SHOAL = {
  score: (it) => (!it ? 0 : it.tier === 0 ? ([100, 90, 80][it.rank] ?? 70) : [0, 45, 25, 10, 5][it.tier]),
  fish: (it) => (!it ? 0 : it.tier === 0 ? ([64, 54, 46][it.rank] ?? 38) : [0, 22, 10, 4, 1][it.tier]),
  label: (it) => (!it ? 'Out of time' : it.tier === 0 ? (it.rank === 0 ? 'The #1 answer' : it.rank < 3 ? `The #${it.rank + 1} answer` : 'Top-5 answer') : ['', 'Popular pick', 'Some company', 'A few fish', 'Swimming alone'][it.tier]),
  emoji: (it) => (!it ? '⬛' : it.tier === 0 ? (['🥇', '🥈', '🥉'][it.rank] || '🟩') : ['', '🟨', '🟧', '🟥', '🟥'][it.tier]),
  color: (it) => (!it ? '#4f6d84' : ['#5ff2d0', '#9be86a', '#ffc857', '#ff9a5c', '#ff5c7a'][it.tier]),
};
const RANKS = {
  rare: [[0, 'Paddler', 'Barely got your feet wet. Everyone thought of those.'], [90, 'Snorkeler', 'Bobbing near the surface with the crowd.'], [180, 'Scuba Diver', 'A few answers found the dark water.'],
    [270, 'Submariner', 'Comfortably below the crowd.'], [360, 'Trench Explorer', 'Your picks went where the light gives up.'], [450, 'Abyss Walker', 'Nobody else was down there with you.'], [540, 'Hadal Legend', 'Deeper than the deepest fish. Unreal.']],
  common: [[0, 'Lone Fish', 'You and the crowd were not on speaking terms today.'], [150, 'Stray', 'You drifted near the shoal but never joined it.'], [270, 'Drifter', 'Half in, half out of the crowd.'],
    [370, 'Schooler', 'You swim with the masses most days.'], [460, 'Shoal Mind', 'You think exactly like everyone else. Compliment!'], [540, 'One With the Shoal', 'You ARE the crowd.']],
};

/* ---------- swirling fish school (canvas) ---------- */
class Swarm {
  constructor(cv, { px = 3, count = 20 } = {}) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.px = px; this.fish = []; this.target = count; this.alive = true; this.t = 0;
    this.resize();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv);
    for (let i = 0; i < count; i++) this.spawn(true);
    this.last = performance.now();
    const loop = (now) => { if (!this.alive) return; this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const r = this.cv.getBoundingClientRect();
    this.W = Math.max(40, Math.round(r.width / this.px)); this.H = Math.max(40, Math.round(r.height / this.px));
    this.cv.width = this.W; this.cv.height = this.H; this.ctx.imageSmoothingEnabled = false;
  }
  spawn(inside) {
    const R = Math.random, tints = [['#5ff2d0', '#2aa58c'], ['#7ff7e0', '#38b89d'], ['#46d9bb', '#21907a'], ['#9cfbe6', '#4cc2a8']];
    const [c, d] = tints[Math.floor(R() * tints.length)];
    const side = R() < 0.5 ? -1 : 1;
    this.fish.push({ a: R() * Math.PI * 2, r: 0.25 + R() * 0.75, sp: 0.45 + R() * 0.5, wob: R() * 6, pal: { c, d },
      x: inside ? this.W / 2 + (R() - 0.5) * this.W * 0.6 : side < 0 ? -12 : this.W + 12, y: inside ? this.H / 2 + (R() - 0.5) * this.H * 0.5 : R() * this.H, leave: false, dir: 1, k: inside ? 2.4 : 1.1 });
  }
  setTarget(n) {
    this.target = n;
    const alive = this.fish.filter((f) => !f.leave);
    if (alive.length > n) alive.slice(n).forEach((f) => { f.leave = true; f.lx = f.x < this.W / 2 ? -30 : this.W + 30; f.ly = f.y + (Math.random() - 0.5) * 40; });
    else for (let i = alive.length; i < n; i++) setTimeout(() => this.alive && this.spawn(false), i * 22);
  }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const { ctx, W, H } = this; ctx.clearRect(0, 0, W, H);
    const n = Math.max(1, this.fish.filter((f) => !f.leave).length);
    const tight = 0.55 + 0.45 * Math.min(1, n / 40);
    const rx = W * 0.38 * tight, ry = H * 0.3 * tight, cx = W / 2, cy = H / 2;
    this.fish = this.fish.filter((f) => {
      let tx, ty;
      if (f.leave) { tx = f.lx; ty = f.ly; f.k = 1.6; }
      else { f.a += f.sp * dt * 1.4; tx = cx + Math.cos(f.a) * rx * f.r; ty = cy + Math.sin(f.a) * ry * f.r + Math.sin(this.t * 2 + f.wob) * 2; f.k = Math.min(2.6, f.k + dt * 0.6); }
      const nx = f.x + (tx - f.x) * Math.min(1, dt * f.k), ny = f.y + (ty - f.y) * Math.min(1, dt * f.k);
      if (Math.abs(nx - f.x) > 0.02) f.dir = nx > f.x ? 1 : -1;
      f.x = nx; f.y = ny;
      F.drawSprite(ctx, 'fish', f.x - 4, f.y - 3, { scale: 1, pal: f.pal, flip: f.dir < 0 });
      return !(f.leave && (f.x < -20 || f.x > W + 20));
    });
  }
  destroy() { this.alive = false; this.ro.disconnect(); }
}

window.PromptGame = function (cfg) {
  const id = cfg.id, rare = cfg.kind === 'rare';
  const g = F.game(id);
  const ALL = PB.list;
  const MAX = ROUNDS * 100;
  F.chrome(id, { onHelp: showHelp, onStats: () => F.showStats(id) });
  const ocean = new F.Ocean({ depth: rare ? 0.12 : 0.04, kelp: rare ? 0.35 : 1 });
  const main = $('#main');
  main.append(F.gameHeader(id));
  const stage = h('div', { class: 'stage' });
  main.append(stage);

  let S = null, swarm = null, P = {}, raf = 0;
  const promptById = (pid) => ALL[pid];
  const scoreOf = (it) => (rare ? (it ? ZONES[it.tier].pts : 0) : SHOAL.score(it));
  const colorOf = (a) => (a.miss ? '#4f6d84' : rare ? ZONES[a.tier].color : SHOAL.color(a));
  const tagOf = (a) => (a.miss ? 'no answer' : rare ? ZONES[a.tier].name : SHOAL.label(a));
  const total = () => S.answers.reduce((s, a) => s + (a.pts || 0), 0);

  /* ---------- prompt selection ---------- */
  function dailyPrompts() {
    const perm = F.rng('daycade-prompts-v1').shuffle(ALL.map((p) => p.id));
    const N = perm.length, off = rare ? 0 : Math.floor(N / 2), d = F.dayNumber();
    return Array.from({ length: ROUNDS }, (_, k) => perm[((((d - 1) * ROUNDS + k + off) % N) + N) % N]);
  }
  const seedPrompts = (seed) => F.rng(`${id}:${seed}`).shuffle(ALL.map((p) => p.id)).slice(0, ROUNDS);
  function freshSeed() {
    const recent = new Set(F.store.get(`${id}:recent`, []));
    let best = null, bestOv = 99;
    for (let i = 0; i < 40 && bestOv > 0; i++) {
      const s = F.newSeed(), ov = seedPrompts(s).filter((p) => recent.has(p)).length;
      if (ov < bestOv) { best = s; bestOv = ov; }
    }
    return best;
  }
  function newUnlimited(seed) {
    if (!seed) { seed = freshSeed(); F.setSeed(seed); }
    S = { seed, prompts: seedPrompts(seed), i: 0, answers: [], phase: 'intro' };
  }

  /* ---------- boot ---------- */
  function boot() {
    if (F.isDaily) {
      const done = F.stats.daily(id);
      if (done && done.state) { S = Object.assign({ phase: 'done' }, done.state); renderResults(true); return; }
      S = { seed: F.seed, prompts: dailyPrompts(), i: 0, answers: [], phase: 'intro' };
      const prog = F.progress.get(id);
      if (prog && prog.answers) {
        S.answers = prog.answers.slice(0, ROUNDS); S.i = S.answers.length;
        if (prog.cur === S.i && S.i < ROUNDS) { S.answers.push({ pid: S.prompts[S.i], miss: true, pts: 0, left: true }); S.i++; }
        if (S.i >= ROUNDS) { finish(); return; }
      }
    } else newUnlimited(F.params.get('seed'));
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
  function stopSwarm() { if (swarm) { swarm.destroy(); swarm = null; } }

  /* ---------- intro ---------- */
  function renderIntro() {
    stopSwarm(); cancelTimer(); stage.innerHTML = '';
    document.body.classList.remove('playing');
    const resume = F.isDaily && S.i > 0;
    let art;
    if (rare) art = anglerArt(7);
    else { art = h('canvas', { class: 'px intro-swarm' }); requestAnimationFrame(() => { swarm = new Swarm(art, { count: 26 }); }); }
    const rules = rare
      ? [h('li', {}, h('b', {}, `${ROUNDS} prompts`), F.isDaily ? ' today — the same for every diver.' : ' per dive, as many dives as you like.'),
         h('li', {}, h('b', {}, `${TIME} seconds`), ' to name one thing that fits.'),
         h('li', {}, 'Obvious answers float. ', h('b', {}, 'Rare answers sink'), ' into darker zones and score more.'),
         h('li', {}, 'Not on our charts? Try another before the clock runs out.')]
      : [h('li', {}, h('b', {}, `${ROUNDS} prompts`), F.isDaily ? ' today — the same for everyone.' : ' per round, as many rounds as you like.'),
         h('li', {}, h('b', {}, `${TIME} seconds`), ' to give one answer.'),
         h('li', {}, 'Say what ', h('b', {}, 'most people'), ' would say. The #1 answer scores 100.'),
         h('li', {}, 'Get too clever and you swim alone. Not on our charts? Try again.')];
    const legend = rare
      ? h('div', { class: 'legend' }, ZONES.map((z) => h('div', { class: 'lg', style: { '--zc': z.color } }, h('i'), h('span', {}, z.name), h('b', {}, `+${z.pts}`))))
      : h('div', { class: 'legend' }, [['#1 answer', '100', '#5ff2d0'], ['#2 / #3', '90/80', '#5ff2d0'], ['Top 5', '70', '#5ff2d0'], ['Popular', '45', '#9be86a'], ['Niche', '25…5', '#ffc857']]
          .map(([n, p, c]) => h('div', { class: 'lg', style: { '--zc': c } }, h('i'), h('span', {}, n), h('b', {}, `+${p}`))));
    const btn = h('button', { class: 'btn big', onclick: start }, resume ? 'Resume dive' : rare ? 'Begin the dive' : 'Join the shoal', h('span', { class: 'arrow', html: F.icon('down', 14) }));
    stage.append(h('div', { class: 'narrow' }, h('div', { class: 'panel accent intro rise d1' },
      h('div', { class: 'intro-art' }, art),
      h('p', { class: 'lede' }, g.blurb),
      h('ul', { class: 'rules' }, rules),
      legend,
      resume ? h('p', { class: 'hint center', style: { marginTop: '16px' } }, `You're ${S.i}/${ROUNDS} through today's dive. A prompt you left mid-timer counts as a miss.`) : null,
      h('div', { class: 'btn-row', style: { marginTop: '24px' } }, btn))));
    S.phase = 'intro';
  }

  /* ---------- play screen ---------- */
  function buildPlay() {
    stopSwarm(); stage.innerHTML = '';
    document.body.classList.add('playing');
    const pips = h('div', { class: 'pips' }, Array.from({ length: ROUNDS }, () => h('div', { class: 'pip' })));
    P.pips = $$('.pip', pips);
    P.score = h('div', { class: 'val' }, '0');
    P.right = h('div', { class: 'val' }, rare ? '0 m' : '0');
    const hud = h('div', { class: 'hud' },
      h('div', { class: 'hud-box' }, h('div', { class: 'eyebrow' }, 'Score'), P.score), pips,
      h('div', { class: 'hud-box r' }, h('div', { class: 'eyebrow' }, rare ? 'Deepest' : 'Fish met'), P.right));
    P.qn = h('div', { class: 'eyebrow acc' }); P.q = h('h2', { class: 'q' });
    P.card = h('div', { class: 'panel accent prompt-card' }, P.qn, P.q);
    P.C = 2 * Math.PI * 27;
    P.timer = h('div', { class: 'timer', html: `<svg viewBox="0 0 66 66"><circle class="track" cx="33" cy="33" r="27" stroke-width="7"/><circle class="bar" cx="33" cy="33" r="27" stroke-width="7" stroke-dasharray="${P.C}" stroke-dashoffset="0"/></svg><div class="num">${TIME}</div>` });
    P.bar = $('.bar', P.timer); P.num = $('.num', P.timer);
    P.input = h('input', { class: 'input', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '40', placeholder: 'type one answer…', 'aria-label': 'Your answer', enterkeyhint: 'go' });
    P.go = h('button', { class: 'btn', type: 'submit' }, rare ? 'Sink it' : 'Swim');
    P.form = h('form', { class: 'answer-row', onsubmit: (e) => { e.preventDefault(); submit(); } }, P.timer, P.input, P.go);
    P.input.addEventListener('input', () => { F.sound.key(); if (P.hint.classList.contains('err')) { P.hint.textContent = ''; P.hint.className = 'hint'; } });
    P.hint = h('div', { class: 'hint', 'aria-live': 'polite' });
    P.reveal = h('div', { class: 'reveal-wrap' });
    P.side = rare ? buildColumn() : buildShoalPanel();
    stage.append(h('div', { class: 'play rise' }, hud, h('div', { class: 'play-grid' }, h('div', { class: 'play-main' }, P.card, P.form, P.hint, P.reveal), P.side)));
    S.answers.forEach((a, i) => markPip(i, a));
    P.deep = 0; P.fishMet = 0;
    S.answers.forEach((a) => { if (a.m) P.deep = Math.max(P.deep, a.m); if (!rare && !a.miss) P.fishMet += SHOAL.fish(a); });
    P.score.textContent = F.fmt(total());
    P.right.textContent = rare ? `${F.fmt(P.deep)} m` : F.fmt(P.fishMet);
    if (rare) requestAnimationFrame(() => S.answers.forEach((a, i) => { if (!a.miss) addMarker(i, a, false); }));
  }
  function buildColumn() {
    P.bands = ZONES.map((z) => h('div', { class: 'band', style: { '--zc': z.color } }, h('span', { class: 'bn' }, z.name), h('span', { class: 'bp' }, `+${z.pts}`)));
    P.markers = h('div', { class: 'markers' });
    P.token = h('div', { class: 'token hidden' });
    P.col = h('div', { class: 'column panel', 'aria-hidden': 'true' }, h('div', { class: 'surface' }), P.bands, P.markers, P.token);
    return P.col;
  }
  function buildShoalPanel() {
    const cv = h('canvas', { class: 'px swarm-cv' });
    P.swLabel = h('div', { class: 'sw-label' });
    P.swCount = h('div', { class: 'sw-count eyebrow' }, 'the shoal is circling…');
    P.col = h('div', { class: 'column panel shoal-panel', 'aria-hidden': 'true' }, cv, P.swLabel, P.swCount);
    requestAnimationFrame(() => { swarm = new Swarm(cv, { count: 18 }); });
    return P.col;
  }
  const slotX = (i) => 32 + ((i + 0.5) / ROUNDS) * 60;
  function bandY(a) {
    const band = P.bands[a.tier];
    const f = 0.3 + 0.4 * F.rng(`y:${a.display}`).next();
    return band.offsetTop + band.offsetHeight * f;
  }
  function addMarker(i, a, anim) {
    const y = (bandY(a) / P.col.clientHeight) * 100;
    const m = h('div', { class: 'marker' + (anim ? '' : ' still'), style: { left: slotX(i) + '%', top: y + '%', '--zc': ZONES[a.tier].color }, title: `${i + 1}. ${a.display}` }, String(i + 1));
    P.markers.append(m);
  }
  function markPip(i, a) { const el = P.pips[i]; el.classList.remove('now'); el.style.background = colorOf(a); el.style.boxShadow = `0 0 10px ${colorOf(a)}`; }

  /* ---------- round flow ---------- */
  function start() {
    F.sound.blip();
    buildPlay();
    nextPrompt();
  }
  function nextPrompt() {
    if (S.i >= ROUNDS) return finish();
    const p = promptById(S.prompts[S.i]);
    if (F.isDaily) F.progress.set(id, { answers: S.answers, cur: S.i });
    P.pips.forEach((el, k) => el.classList.toggle('now', k === S.i));
    P.qn.textContent = `Prompt ${S.i + 1} of ${ROUNDS}`;
    P.q.textContent = p.q;
    P.card.classList.remove('swap'); void P.card.offsetWidth; P.card.classList.add('swap');
    P.reveal.innerHTML = ''; P.form.classList.remove('hidden'); P.hint.textContent = ''; P.hint.className = 'hint';
    P.input.value = ''; P.input.disabled = false; P.go.disabled = false;
    P.timer.classList.remove('low');
    if (!rare && swarm) { swarm.setTarget(18); P.swLabel.classList.remove('show'); P.swCount.textContent = 'the shoal is circling…'; }
    if (rare) P.token.className = 'token hidden';
    S.phase = 'answer';
    setTimeout(() => P.input.focus({ preventScroll: true }), 60);
    startTimer();
  }
  function startTimer() {
    cancelTimer();
    const ms = TIME * 1000, end = performance.now() + ms; let lastSec = -1;
    const tick = (now) => {
      const left = Math.max(0, end - now);
      P.bar.style.strokeDashoffset = String(P.C * (1 - left / ms));
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec) { lastSec = sec; P.num.textContent = sec; if (sec <= 5) { P.timer.classList.add('low'); if (sec > 0) F.sound.tick(); } }
      if (left <= 0) { raf = 0; if (S.phase === 'answer') { F.sound.bad(); lockIn(null, ''); } return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function cancelTimer() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function submit() {
    if (S.phase !== 'answer') return;
    const val = P.input.value.trim();
    if (!val) { shake(); return; }
    const p = promptById(S.prompts[S.i]);
    const item = PB.lookup(p, val);
    if (!item) {
      F.sound.bad(); shake();
      P.hint.className = 'hint err';
      P.hint.textContent = `“${val}” isn't on our charts — try another!`;
      P.input.select();
      return;
    }
    lockIn(item, val);
  }
  function shake() { P.form.classList.remove('shake'); void P.form.offsetWidth; P.form.classList.add('shake'); }

  function lockIn(item, val) {
    S.phase = 'anim';
    cancelTimer();
    P.input.disabled = true; P.go.disabled = true; P.input.blur();
    const p = promptById(S.prompts[S.i]);
    const ans = item ? { pid: p.id, input: val, display: item.display, tier: item.tier, rank: item.rank, pts: scoreOf(item) } : { pid: p.id, miss: true, pts: 0 };
    if (rare && item) { const z = ZONES[item.tier]; ans.m = Math.round(F.rng(`${p.id}:${item.display}`).float(z.m[0], z.m[1]) / 5) * 5; }
    S.answers[S.i] = ans;
    if (F.isDaily) F.progress.set(id, { answers: S.answers, cur: -1 });
    if (matchMedia('(max-width: 860px)').matches) P.col.scrollIntoView({ behavior: 'smooth', block: 'center' });
    (rare ? animateSink(ans) : animateShoal(ans)).then(() => showReveal(ans, p));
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
    if (ans.miss) { P.token.classList.add('slack'); await sleep(1000); P.token.classList.add('hidden'); return; }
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

  async function animateShoal(ans) {
    const it = ans.miss ? null : ans;
    const n = SHOAL.fish(it);
    P.swLabel.textContent = ans.miss ? '…' : ans.display;
    P.swLabel.style.setProperty('--zc', SHOAL.color(it));
    P.swLabel.classList.remove('show'); void P.swLabel.offsetWidth; P.swLabel.classList.add('show');
    if (swarm) swarm.setTarget(n);
    F.sound.bubble();
    let r = P.swLabel.getBoundingClientRect();
    F.fx.bubbles(r.left + r.width / 2, r.top, { n: 12, spread: 70 });
    await sleep(1000);
    P.swCount.textContent = n === 0 ? 'the shoal swam off without you' : n === 1 ? 'just you… and one curious fish' : `${n} fish swam your way`;
    r = P.swLabel.getBoundingClientRect();
    popPoints(r, ans.pts, SHOAL.color(it));
    if (!ans.miss) {
      F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: Math.round(n / 2) + 4, colors: [SHOAL.color(it), '#ffffff'], speed: 4, g: 0.08, size: 4 });
      (ans.tier === 0 ? (ans.rank === 0 ? F.sound.great : F.sound.good) : ans.tier === 1 ? F.sound.good : F.sound.meh)();
    }
    P.fishMet += n;
    F.countUp(P.right, P.fishMet, { from: P.fishMet - n, dur: 700 });
    markPip(S.i, ans); bumpScore();
    await sleep(500);
  }

  function showReveal(ans, p) {
    const top = PB.tierItems(p, 0).slice(0, 5);
    let body;
    if (rare) {
      const z = ans.miss ? null : ZONES[ans.tier];
      const deep = F.rng(`deep:${p.id}:${S.seed}`).shuffle(PB.tierItems(p, 4)).slice(0, 3);
      body = h('div', { class: 'panel reveal rise', style: { '--zc': z ? z.color : '#4f6d84' } },
        h('div', { class: 'rv-top' }, h('span', { class: 'rv-zone' }, z ? `${z.name} zone` : 'Out of time'), h('span', { class: 'rv-pts' }, `+${ans.pts}`)),
        ans.miss ? h('p', { class: 'rv-line' }, 'The line went slack — no answer, no points.')
          : h('p', { class: 'rv-line' }, h('b', {}, `“${ans.display}”`), ` sank to ${F.fmt(ans.m)} m.`),
        h('div', { class: 'rv-row' }, h('div', { class: 'eyebrow' }, 'Floating at the surface'), h('div', { class: 'rv-list' }, top.slice(0, 4).map((x) => x.display).join(' · '))),
        h('div', { class: 'rv-row' }, h('div', { class: 'eyebrow' }, 'Lurking in the hadal dark'), h('div', { class: 'rv-list deep' }, deep.map((x) => x.display).join(' · '))),
        nextBtn());
    } else {
      const it = ans.miss ? null : ans;
      const widths = [100, 84, 71, 60, 51];
      body = h('div', { class: 'panel reveal rise', style: { '--zc': SHOAL.color(it) } },
        h('div', { class: 'rv-top' }, h('span', { class: 'rv-zone' }, SHOAL.label(it)), h('span', { class: 'rv-pts' }, `+${ans.pts}`)),
        ans.miss ? h('p', { class: 'rv-line' }, 'Too slow — the shoal moved on.')
          : h('p', { class: 'rv-line' }, h('b', {}, `“${ans.display}”`), ans.tier === 0 ? ' — right in the thick of the crowd.' : ans.tier === 1 ? ' — plenty of fish thought so too.' : ' — a lonelier pick than you think.'),
        h('div', { class: 'eyebrow', style: { marginTop: '14px' } }, 'What the shoal said'),
        h('ol', { class: 'top5' }, top.map((x, k) => h('li', { class: !ans.miss && ans.tier === 0 && x.rank === ans.rank ? 'me' : '', style: { '--w': widths[k] + '%', '--d': k * 0.08 + 's' } },
          h('i'), h('span', { class: 'n' }, `#${k + 1}`), h('span', { class: 't' }, x.display)))),
        nextBtn());
    }
    P.form.classList.add('hidden'); P.hint.textContent = '';
    P.reveal.append(body);
    S.phase = 'reveal';
  }
  function nextBtn() {
    const last = S.i === ROUNDS - 1;
    const b = h('button', { class: 'btn wide next', style: { marginTop: '20px' }, onclick: advance }, last ? 'Surface & see results' : 'Next prompt', h('span', { html: F.icon('play', 9) }));
    setTimeout(() => b.focus({ preventScroll: true }), 80);
    return b;
  }
  function advance() {
    if (S.phase !== 'reveal') return;
    S.phase = 'x'; S.i++; F.sound.click();
    if (S.i >= ROUNDS) finish(); else nextPrompt();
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
    const result = { score, label: String(score), state: { seed: S.seed, prompts: S.prompts, answers: S.answers, i: ROUNDS } };
    if (F.isDaily) F.stats.recordDaily(id, result);
    else {
      F.stats.recordUnlimited(id, score);
      F.store.set(`${id}:recent`, [...F.store.get(`${id}:recent`, []), ...S.prompts].slice(-36));
    }
    renderResults(false);
  }
  function shareText(score) {
    const head = F.isDaily ? `${g.emoji} ${g.name} #${F.dayNumber()}` : `${g.emoji} ${g.name} ∞ seed ${S.seed}`;
    const em = S.answers.map((a) => (rare ? (a.miss ? '⬛' : ZONES[a.tier].emoji) : SHOAL.emoji(a.miss ? null : a))).join('');
    let extra = '';
    if (rare) {
      const best = S.answers.filter((a) => !a.miss).sort((a, b) => b.tier - a.tier || b.m - a.m)[0];
      if (best) extra = `\nDeepest catch: ${ZONES[best.tier].name} zone, ${F.fmt(best.m)} m`;
    } else {
      const ones = S.answers.filter((a) => !a.miss && a.tier === 0 && a.rank === 0).length;
      extra = `\n${ones} × #1 answer`;
    }
    const url = F.siteUrl();
    return `${head} — ${score}/${MAX}\n${em}${extra}${url ? '\n' + url : ''}`;
  }
  function renderResults(already) {
    stopSwarm(); cancelTimer(); stage.innerHTML = '';
    document.body.classList.remove('playing');
    const score = total();
    const rk = [...RANKS[rare ? 'rare' : 'common']].reverse().find((r) => score >= r[0]);
    const scoreEl = h('div', { class: 'result-score' }, already ? String(score) : '0');
    let art;
    if (rare) art = anglerArt(5);
    else { art = h('canvas', { class: 'px res-swarm' }); requestAnimationFrame(() => { swarm = new Swarm(art, { count: Math.max(1, Math.round((score / MAX) * 40)) }); }); }
    const tiles = h('div', { class: 'tiles' }, S.answers.map((a, i) => h('div', { class: `tile popin d${i + 2}`, style: { '--zc': colorOf(a) }, title: tagOf(a) }, h('b', {}, `+${a.pts}`))));
    const rows = h('div', { class: 'rows' }, S.answers.map((a, i) => {
      const p = promptById(a.pid);
      return h('div', { class: `row rise d${i + 2}`, style: { '--zc': colorOf(a) } },
        h('span', { class: 'rq' }, p.q.replace(/^Name (a|an|something) /i, '')),
        h('span', { class: 'ra' }, a.miss ? (a.left ? 'left mid-dive' : 'no answer') : a.display),
        h('span', { class: 'rz' }, tagOf(a)),
        h('b', { class: 'rp' }, a.pts));
    }));
    const share = h('button', { class: 'btn', onclick: () => F.share(shareText(score)) }, h('span', { html: F.icon('share', 14) }), 'Share');
    const again = F.isDaily
      ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'Play unlimited ∞')
      : h('button', { class: 'btn ghost', onclick: () => { newUnlimited(); start(); } }, rare ? 'Dive again' : 'Swim again');
    stage.append(h('div', { class: 'narrow results' },
      h('div', { class: 'panel accent rise' },
        h('div', { class: 'eyebrow center' }, F.isDaily ? (already ? `Dive #${F.dayNumber()} · already logged` : `Dive #${F.dayNumber()} complete`) : `Unlimited · seed ${S.seed}`),
        h('div', { class: 'res-art' }, art),
        h('div', { class: 'center' }, scoreEl, h('div', { class: 'result-max' }, `/ ${MAX}`)),
        h('div', { class: 'rank center', style: { marginTop: '14px' } }, rk[1]),
        h('p', { class: 'center muted', style: { margin: '6px 0 0' } }, rk[2]),
        tiles, rows,
        h('div', { class: 'btn-row', style: { marginTop: '24px' } }, share, again),
        F.isDaily ? h('div', { class: 'center', style: { marginTop: '18px' } }, F.nextTide('dive')) : null),
      F.moreGames(id)));
    ocean.setDepth(rare ? 0.1 + 0.85 * (score / MAX) : 0.05);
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
    const body = rare
      ? h('div', {},
          h('p', {}, 'Each prompt asks you to name one thing — a fruit, a capital city, a dance. Your answer sinks to a depth based on how rare it is.'),
          h('ul', { class: 'rules' },
            h('li', {}, 'Obvious answers stay in the ', h('b', {}, 'Sunlit'), ' zone. The rarest ones plunge to the ', h('b', {}, 'Hadal'), ' trench.'),
            h('li', {}, `You get ${TIME} seconds per prompt. If we don't recognise an answer, try another while the clock runs.`),
            h('li', {}, 'Spelling slips and plurals are forgiven.')),
          h('h4', {}, 'Zones'),
          h('div', { class: 'legend' }, ZONES.map((z) => h('div', { class: 'lg', style: { '--zc': z.color } }, h('i'), h('span', {}, z.name), h('b', {}, `+${z.pts}`)))),
          h('h4', {}, 'Daily & unlimited'),
          h('p', {}, 'The daily dive is the same for everyone and resets at midnight local time. Unlimited mode deals random prompts forever. Each run has a seed you can share.'))
      : h('div', {},
          h('p', {}, 'Each prompt asks you to name one thing. Your goal is to say what ', h('b', {}, 'most people'), ' would say.'),
          h('ul', { class: 'rules' },
            h('li', {}, 'The #1 answer scores 100, #2 scores 90, #3 scores 80, the rest of the top 5 score 70.'),
            h('li', {}, 'Popular-but-not-top answers score 45. Niche ones score 25 or less.'),
            h('li', {}, `You get ${TIME} seconds. If we don't recognise an answer, try another.`)),
          h('h4', {}, 'Daily & unlimited'),
          h('p', {}, 'The daily round is the same for everyone and resets at midnight local time. Unlimited mode deals random prompts forever. Each run has a seed you can share.'));
    F.modal({ title: 'How to play', body });
  }

  boot();
};
})();
