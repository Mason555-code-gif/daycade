/* =========================================================
   DAYCADE — Odd Fish
   A shoal of word-fish swims around the tank. All of them share a
   hidden link except the stray(s). Tap the stray before time runs out.
   ========================================================= */
(function () {
'use strict';
const { h, $, $$, sleep } = F;
const ID = 'oddfish';
const ROUNDS = 6, TIME = 30, MAX_WRONG = 3, HINT_COST = 30, WRONG_COST = 35;
const SIZES = [7, 8, 9, 10, 11, 12];
const TOP_PAD = 42, BOT_PAD = 62; // room for the tank's info row and sonar row
const STRAYS = [1, 1, 1, 1, 2, 2];
const SETS = window.ODDFISH_SETS.map((s) => ({ ...s, members: s.m.split(',').map((x) => x.trim()) }));
const RANKS = [[0, 'Lost at Sea', 'The strays slipped past you today.'], [200, 'Guppy', 'You caught a few — keep your eyes peeled.'],
  [380, 'Reef Watcher', 'A sharp eye for things that don’t fit.'], [540, 'Keen Eye', 'Very little gets past you.'],
  [700, 'Shoal Reader', 'You read the shoal like a book.'], [820, 'Odd Fish Oracle', 'Nothing slips past you. Nothing.']];
const PALS = [
  { body: '#5ff2d0', edge: '#1d7f6b', fin: '#2aa58c', belly: '#c4fff2' },
  { body: '#7fd4ff', edge: '#256f96', fin: '#3d9ccc', belly: '#dcf5ff' },
  { body: '#ffc857', edge: '#9a6a12', fin: '#d9962a', belly: '#fff1c9' },
  { body: '#ff9e8c', edge: '#a8473a', fin: '#d96a58', belly: '#ffe3dd' },
  { body: '#c9a8ff', edge: '#644aa8', fin: '#8c6ad6', belly: '#efe6ff' },
];
const roundPts = (r) => (r.found < r.n ? r.found * 25 : Math.max(10, 100 - WRONG_COST * r.wrong - (r.hint ? HINT_COST : 0)) + Math.round((50 * r.left) / (TIME * 1000)));
const statusOf = (r) => (r.found < r.n ? 'escaped' : r.wrong === 0 && !r.hint ? 'clean' : 'found');
const COLORS = { clean: '#5ff2d0', found: '#ffc857', escaped: '#ff5c7a' };
const LABELS = { clean: 'Spotted!', found: 'Caught it', escaped: 'Got away' };
const EMOJI = { clean: '🎯', found: '🐟', escaped: '💨' };

/* ---------- the tank: boids-style shoal with word labels ---------- */
class Tank {
  constructor(cv, { onTap }) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.onTap = onTap;
    this.fish = []; this.t = 0; this.ptr = null; this.alive = true; this.startle = 0; this.base = 26; this.active = false;
    this.font = '700 13px "Space Mono", ui-monospace, monospace';
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv); this.resize();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * this.W) / (r.width || 1), y: ((e.clientY - r.top) * this.H) / (r.height || 1) }; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(pos(e)); });
    cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.ptr = pos(e); });
    cv.addEventListener('pointerleave', () => { this.ptr = null; });
    this.last = performance.now();
    const loop = (now) => { if (!this.alive) return; this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.W = Math.max(200, this.cv.clientWidth); this.H = Math.max(200, this.cv.clientHeight);
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
  }
  setFish(words, round) {
    const ctx = this.ctx; ctx.font = this.font;
    const sm = this.W < 520;
    this.base = (22 + round * 4.5) * F.clamp(this.W / 720, 0.72, 1);
    this.fish = words.map((w, i) => {
      const tw = ctx.measureText(w.w).width;
      const bh = sm ? 28 : 30, bw = tw + bh + 18;
      const side = i % 4, R = Math.random;
      const x = side === 0 ? -bw : side === 1 ? this.W + bw : R() * this.W;
      const y = side === 2 ? -bh * 2 : side === 3 ? this.H + bh * 2 : 40 + R() * (this.H - 80);
      const tx = this.W * (0.2 + R() * 0.6), ty = this.H * (0.25 + R() * 0.5);
      const a = Math.atan2(ty - y, tx - x);
      return { w: w.w, stray: w.stray, bw, bh, x, y, vx: Math.cos(a) * this.base * 2.2, vy: Math.sin(a) * this.base * 2.2, wa: a, dir: Math.cos(a) >= 0 ? 1 : -1,
        ph: R() * 6.28, pal: PALS[Math.floor(R() * PALS.length)], state: 'enter', st: 0, enterT: 1.4 + R() * 0.4 };
    });
  }
  tap(p) {
    if (!this.active) return;
    let best = null, bd = 1e9;
    for (const f of this.fish) {
      if (f.state !== 'swim' && f.state !== 'enter') continue;
      if (Math.abs(p.x - f.x) <= f.bw / 2 + 8 && Math.abs(p.y - f.y) <= f.bh / 2 + 9) {
        const d = Math.hypot(p.x - f.x, p.y - f.y);
        if (d < bd) { bd = d; best = f; }
      }
    }
    if (best) this.onTap(best);
  }
  catchFish(f) { f.state = 'caught'; f.st = 0; }
  release(f) { f.state = 'wrong'; f.st = 0; this.startle = 0.7; }
  /* end of round: members swim away, strays left behind are spotlighted */
  reveal() {
    this.active = false;
    for (const f of this.fish) {
      if (f.stray && f.state !== 'caught' && f.state !== 'gone') { f.state = 'spot'; f.st = 0; }
      else if (f.state === 'swim' || f.state === 'enter') { f.state = 'leave'; f.st = 0; const a = Math.atan2(f.y - this.H / 2, f.x - this.W / 2); f.vx = Math.cos(a) * 260; f.vy = Math.sin(a) * 200; }
    }
  }
  clear() { this.fish = []; }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    if (this.startle > 0) this.startle -= dt;
    const { W, H } = this, base = this.base * (this.startle > 0 ? 1.9 : 1);
    const live = this.fish.filter((f) => f.state === 'swim' || f.state === 'enter');
    let cx = 0, cy = 0, avx = 0, avy = 0;
    live.forEach((f) => { cx += f.x; cy += f.y; avx += f.vx; avy += f.vy; });
    const n = Math.max(1, live.length); cx /= n; cy /= n; avx /= n; avy /= n;
    for (const f of this.fish) {
      f.st += dt; f.ph += dt * (6 + Math.hypot(f.vx, f.vy) / 12);
      if (f.state === 'enter' || f.state === 'swim') {
        if (f.state === 'enter' && f.st > f.enterT) f.state = 'swim';
        f.wa += (Math.random() - 0.5) * dt * 2.4;
        let ax = (Math.cos(f.wa) * base - f.vx) * 0.6, ay = (Math.sin(f.wa) * base * 0.55 - f.vy) * 0.6;
        ax += (cx - f.x) * 0.02 + (avx - f.vx) * 0.12; ay += (cy - f.y) * 0.03 + (avy - f.vy) * 0.12;
        for (const g of live) {
          if (g === f) continue;
          const dx = f.x - g.x, dy = f.y - g.y;
          const mx = (f.bw + g.bw) / 2 + 12, my = (f.bh + g.bh) / 2 + 10;
          if (Math.abs(dx) < mx && Math.abs(dy) < my) {
            const ox = mx - Math.abs(dx), oy = my - Math.abs(dy);
            if (ox / mx < oy / my) ax += (dx >= 0 ? 1 : -1) * ox * 7; else ay += (dy >= 0 ? 1 : -1) * oy * 7;
          }
        }
        // keep clear of the info row (top) and the sonar row (bottom)
        const mxX = f.bw / 2 + 14, top = f.bh / 2 + TOP_PAD, bot = H - f.bh / 2 - BOT_PAD;
        if (f.state === 'swim') {
          if (f.x < mxX) ax += (mxX - f.x) * 5;
          if (f.x > W - mxX) ax -= (f.x - (W - mxX)) * 5;
          if (f.y < top) ay += (top - f.y) * 5;
          if (f.y > bot) ay -= (f.y - bot) * 5;
          if (f.x < mxX + 30 && Math.cos(f.wa) < 0) f.wa = Math.PI - f.wa;
          if (f.x > W - mxX - 30 && Math.cos(f.wa) > 0) f.wa = Math.PI - f.wa;
          if ((f.y < top + 14 && Math.sin(f.wa) < 0) || (f.y > bot - 14 && Math.sin(f.wa) > 0)) f.wa = -f.wa;
        } else { ax += (W / 2 - f.x) * 1.2; ay += ((top + bot) / 2 - f.y) * 1.2; }
        f.vx += ax * dt; f.vy += ay * dt;
        let sp = Math.hypot(f.vx, f.vy);
        const near = this.ptr && Math.hypot(this.ptr.x - f.x, this.ptr.y - f.y) < Math.max(70, f.bw * 0.7);
        const hi = (f.state === 'enter' ? 2.6 : 1.35) * base * (near ? 0.4 : 1), lo = 0.45 * base * (near ? 0.4 : 1);
        if (sp > hi) { f.vx *= hi / sp; f.vy *= hi / sp; } else if (sp < lo && sp > 0) { f.vx *= lo / sp; f.vy *= lo / sp; }
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.state === 'swim') { f.x = F.clamp(f.x, f.bw / 2 + 2, W - f.bw / 2 - 2); f.y = F.clamp(f.y, f.bh / 2 + TOP_PAD - 10, H - f.bh / 2 - BOT_PAD + 14); }
        if (f.vx > 7) f.dir = 1; else if (f.vx < -7) f.dir = -1;
      } else if (f.state === 'caught') {
        f.y -= dt * 70; f.x += Math.sin(f.st * 6) * 0.6;
        if (f.st > 1.4) f.state = 'gone';
      } else if (f.state === 'wrong') {
        f.x += f.vx * dt * 0.3; f.y += f.vy * dt * 0.3;
        if (f.st > 0.55) { f.state = 'leave'; f.st = 0; f.vx = (f.x < W / 2 ? -1 : 1) * 240; f.vy = (Math.random() - 0.5) * 80; f.dir = f.vx > 0 ? 1 : -1; }
      } else if (f.state === 'leave') {
        f.x += f.vx * dt; f.y += f.vy * dt; f.dir = f.vx >= 0 ? 1 : -1;
        if (f.x < -f.bw * 2 || f.x > W + f.bw * 2 || f.y < -80 || f.y > H + 80) f.state = 'gone';
      } else if (f.state === 'spot') {
        f.x += (W / 2 - f.x) * Math.min(1, dt * 1.6); f.y += ((this.spotY(f)) - f.y) * Math.min(1, dt * 1.6);
      }
    }
    this.fish = this.fish.filter((f) => f.state !== 'gone');
    this.draw();
  }
  spotY(f) { const spots = this.fish.filter((g) => g.state === 'spot'); const k = spots.indexOf(f); return this.H / 2 + (k - (spots.length - 1) / 2) * 54; }
  draw() {
    const { ctx, dpr, W, H } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // caustic light ripples
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = ((i + 0.5) / 5) * W + Math.sin(this.t * 0.4 + i * 2) * 40;
      const g = ctx.createLinearGradient(x, 0, x + 80, H);
      g.addColorStop(0, 'rgba(160,240,255,.07)'); g.addColorStop(1, 'rgba(160,240,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 18, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 120, H); ctx.lineTo(x + 40, H); ctx.fill();
    }
    ctx.restore();
    ctx.font = this.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const order = [...this.fish].sort((a, b) => (a.state === 'spot') - (b.state === 'spot') || a.y - b.y);
    for (const f of order) this.drawFish(f);
  }
  drawFish(f) {
    const ctx = this.ctx, s = f.dir, { bw, bh } = f, p = f.pal;
    let alpha = 1;
    if (f.state === 'caught') alpha = Math.max(0, 1 - f.st / 1.4);
    if (f.state === 'leave') alpha = 0.85;
    ctx.save();
    ctx.globalAlpha = alpha;
    let shake = 0;
    if (f.state === 'wrong') shake = Math.sin(f.st * 60) * 4 * (1 - f.st / 0.55);
    ctx.translate(f.x + shake, f.y);
    // halos
    if (f.state === 'caught' || f.state === 'spot') {
      const col = f.state === 'caught' ? '255,200,87' : '255,92,122';
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 6);
      ctx.fillStyle = `rgba(${col},${0.16 + 0.12 * pulse})`;
      ctx.beginPath(); ctx.ellipse(0, 0, bw / 2 + 22, bh / 2 + 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${col},.95)`; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -this.t * 30;
      ctx.beginPath(); ctx.ellipse(0, 0, bw / 2 + 14, bh / 2 + 11, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    const wag = Math.sin(f.ph) * 4;
    // tail
    const tx = -s * (bw / 2 - 4);
    ctx.fillStyle = p.fin; ctx.strokeStyle = p.edge; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx - s * 17, -bh * 0.45 + wag); ctx.lineTo(tx - s * 11, wag * 0.4); ctx.lineTo(tx - s * 17, bh * 0.45 + wag); ctx.closePath(); ctx.fill(); ctx.stroke();
    // dorsal fin
    ctx.beginPath(); ctx.moveTo(-s * bw * 0.18, -bh / 2 + 3); ctx.lineTo(s * bw * 0.02, -bh / 2 - 9); ctx.lineTo(s * bw * 0.16, -bh / 2 + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    // body (capsule)
    const wrongTint = f.state === 'wrong';
    ctx.fillStyle = wrongTint ? '#ff5c7a' : p.body;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = wrongTint ? '#ffb3c1' : p.belly; ctx.globalAlpha *= 0.55;
    ctx.fillRect(-bw / 2, bh * 0.12, bw, bh / 2);
    ctx.restore();
    ctx.strokeStyle = wrongTint ? '#8a1f33' : p.edge; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.stroke();
    // eye
    const ex = s * (bw / 2 - bh * 0.42);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, -bh * 0.12, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#061018'; ctx.beginPath(); ctx.arc(ex + s * 1.2, -bh * 0.12, 2.1, 0, Math.PI * 2); ctx.fill();
    // label (always upright)
    ctx.fillStyle = wrongTint ? '#3a0612' : '#08202a';
    ctx.fillText(f.w, -s * 5, 1);
    ctx.restore();
  }
  destroy() { this.alive = false; this.ro.disconnect(); }
}

/* small decorative swirl for the intro / results art */
class Swirl {
  constructor(cv, count) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.alive = true; this.t = 0; this.px = 3;
    const R = Math.random, tints = [['#5ff2d0', '#2aa58c'], ['#7ff7e0', '#38b89d'], ['#46d9bb', '#21907a'], ['#9cfbe6', '#4cc2a8']];
    // one gold fish swims against the shoal: the odd fish
    this.fish = Array.from({ length: count }, (_, i) => {
      const [c, d] = i === 0 ? ['#ffc857', '#c7922e'] : tints[Math.floor(R() * tints.length)];
      return { a: R() * 6.28, r: i === 0 ? 0.62 : 0.3 + R() * 0.7, sp: 0.5 + R() * 0.5, wob: R() * 6, pal: { c, d }, odd: i === 0 };
    });
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv);
    this.last = performance.now();
    const loop = (now) => { if (!this.alive) return; this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() { const r = this.cv.getBoundingClientRect(); this.W = Math.max(40, Math.round(r.width / this.px)); this.H = Math.max(30, Math.round(r.height / this.px)); this.cv.width = this.W; this.cv.height = this.H; this.ctx.imageSmoothingEnabled = false; }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const { ctx, W, H } = this; ctx.clearRect(0, 0, W, H);
    for (const f of this.fish) {
      f.a += (f.odd ? -1 : 1) * f.sp * dt * 1.3;
      const x = W / 2 + Math.cos(f.a) * W * 0.38 * f.r, y = H / 2 + Math.sin(f.a) * H * 0.32 * f.r + Math.sin(this.t * 2 + f.wob) * 2;
      const dir = (f.odd ? -1 : 1) * Math.sign(-Math.sin(f.a)) || 1;
      F.drawSprite(ctx, 'fish', x - 4, y - 3, { scale: 1, pal: f.pal, flip: dir < 0 });
    }
  }
  destroy() { this.alive = false; this.ro.disconnect(); }
}

window.OddFish = function () {
  const g = F.game(ID);
  const MAX = ROUNDS * 150;
  F.chrome(ID, { onHelp: showHelp, onStats: () => F.showStats(ID) });
  const ocean = new F.Ocean({ depth: 0.05, kelp: 1 });
  const main = $('#main');
  main.append(F.gameHeader(ID));
  const stage = h('div', { class: 'stage' });
  main.append(stage);

  let S = null, P = {}, tank = null, swirl = null, raf = 0, timerLeft = TIME * 1000;
  const total = () => S.results.reduce((s, r) => s + (r.pts || 0), 0);

  /* ---------- puzzle selection ---------- */
  function pickSets(seed) {
    const idx = SETS.map((_, i) => i);
    let chosen;
    if (F.isDaily) {
      const perm = F.rng('oddfish-sets-v1').shuffle(idx), N = perm.length, d = F.dayNumber();
      chosen = Array.from({ length: ROUNDS }, (_, k) => perm[((((d - 1) * ROUNDS + k) % N) + N) % N]);
    } else chosen = F.rng(`${ID}:${seed}`).shuffle(idx).slice(0, ROUNDS);
    return chosen.map((i, k) => [i, k]).sort((a, b) => SETS[a[0]].lv - SETS[b[0]].lv || a[1] - b[1]).map((x) => x[0]);
  }
  function buildRound(k) {
    const set = SETS[S.sets[k]], r = F.rng(`${ID}:${S.seed}:${k}:${set.t}`);
    const n = STRAYS[k];
    const strays = r.shuffle(Object.keys(set.s)).slice(0, n);
    const members = r.shuffle(set.members).slice(0, SIZES[k] - n);
    return { n, strays, words: r.shuffle([...members.map((w) => ({ w, stray: false })), ...strays.map((w) => ({ w, stray: true }))]) };
  }
  function fresh(seed) { return { seed, sets: pickSets(seed), results: [], k: 0, phase: 'intro' }; }
  function saveProg() {
    if (!F.isDaily || !S || S.phase === 'done') return;
    const live = S.phase === 'play' || S.phase === 'enter';
    F.progress.set(ID, { results: S.results, cur: live ? S.k : -1, left: Math.round(timerLeft), r: live ? S.cur : null });
  }
  function boot() {
    if (F.isDaily) {
      const done = F.stats.daily(ID);
      if (done && done.state) { S = Object.assign(fresh(F.seed), done.state, { phase: 'done' }); renderResults(true); return; }
      S = fresh(F.seed);
      const prog = F.progress.get(ID);
      if (prog && Array.isArray(prog.results)) {
        S.results = prog.results.slice(0, ROUNDS); S.k = S.results.length;
        if (prog.cur === S.k && prog.r) S.resume = { left: Math.max(5000, prog.left || 0), r: prog.r };
        if (S.k >= ROUNDS) { finish(); return; }
      }
    } else S = fresh(F.params.get('seed') || F.seed);
    renderIntro();
  }

  /* ---------- intro ---------- */
  function stopArt() { if (swirl) { swirl.destroy(); swirl = null; } }
  function renderIntro() {
    stopArt(); stage.innerHTML = '';
    document.body.classList.remove('playing');
    const art = h('canvas', { class: 'px intro-swarm' });
    requestAnimationFrame(() => { swirl = new Swirl(art, 24); });
    const resume = F.isDaily && (S.k > 0 || S.resume);
    const legend = h('div', { class: 'legend' }, [['First try', '+100', '#5ff2d0'], ['Speed bonus', 'up to +50', '#7fd4ff'], ['Wrong fish', `−${WRONG_COST}`, '#ff9e8c'], ['Sonar hint', `−${HINT_COST}`, '#c9a8ff']]
      .map(([n, p, c]) => h('div', { class: 'lg', style: { '--zc': c } }, h('i'), h('span', {}, n), h('b', {}, p))));
    stage.append(h('div', { class: 'narrow' }, h('div', { class: 'panel accent intro rise d1' },
      h('div', { class: 'intro-art' }, art),
      h('p', { class: 'lede' }, g.blurb),
      h('ul', { class: 'rules' },
        h('li', {}, h('b', {}, `${ROUNDS} shoals`), F.isDaily ? ' today, the same for everyone.' : ' per round, as many rounds as you like.'),
        h('li', {}, 'Every fish carries a word. They all share a ', h('b', {}, 'hidden link'), ' — except the stray.'),
        h('li', {}, h('b', {}, 'Tap the stray'), ` within ${TIME} seconds. The shoals grow, speed up, and the last two hide `, h('b', {}, 'two strays'), '.'),
        h('li', {}, `Tap the wrong fish and it swims off: −${WRONG_COST}. Three wrong taps and the stray escapes. Stuck? Ping the sonar to reveal the link.`)),
      legend,
      resume ? h('p', { class: 'hint center', style: { marginTop: '16px' } }, `You're ${S.k}/${ROUNDS} shoals into today's dive.`) : null,
      h('div', { class: 'btn-row', style: { marginTop: '24px' } }, h('button', { class: 'btn big', onclick: start }, resume ? 'Resume dive' : 'Dive in', h('span', { class: 'arrow', html: F.icon('down', 14) }))))));
    S.phase = 'intro';
  }

  /* ---------- play ---------- */
  function buildPlay() {
    stopArt(); stage.innerHTML = '';
    document.body.classList.add('playing');
    const pips = h('div', { class: 'pips' }, Array.from({ length: ROUNDS }, () => h('div', { class: 'pip' })));
    P.pips = $$('.pip', pips);
    P.score = h('div', { class: 'val' }, F.fmt(total()));
    P.round = h('div', { class: 'val' }, `1/${ROUNDS}`);
    const hud = h('div', { class: 'hud' }, h('div', { class: 'hud-box' }, h('div', { class: 'eyebrow' }, 'Score'), P.score), pips,
      h('div', { class: 'hud-box r' }, h('div', { class: 'eyebrow' }, 'Shoal'), P.round));
    P.bar = h('div', { class: 'tbar' });
    P.info = h('div', { class: 'tank-info' });
    P.strikes = h('div', { class: 'strikes', title: 'Wrong taps left' }, Array.from({ length: MAX_WRONG }, () => h('i')));
    P.sonarMsg = h('div', { class: 'sonar-msg' });
    P.sonar = h('button', { class: 'btn small sonar', onclick: useSonar }, 'Ping sonar', h('span', { class: 'cost' }, `−${HINT_COST}`));
    P.banner = h('div', { class: 'tank-banner' });
    P.cv = h('canvas', { class: 'tank-cv', 'aria-label': 'Shoal of word fish. Tap the one that does not belong.' });
    P.tank = h('div', { class: 'tank panel' }, P.cv, P.bar, h('div', { class: 'tank-top' }, P.info, P.strikes), P.sonarMsg, P.sonar, P.banner);
    P.list = h('div', { class: 'sr-only', 'aria-live': 'polite' });
    P.reveal = h('div', { class: 'reveal-wrap' });
    stage.append(h('div', { class: 'play rise of-play' }, hud, P.tank, P.list, P.reveal));
    S.results.forEach((r, i) => markPip(i, r));
    tank = new Tank(P.cv, { onTap });
  }
  function markPip(i, r) { const el = P.pips[i], c = COLORS[statusOf(r)]; el.classList.remove('now'); el.style.background = c; el.style.boxShadow = `0 0 10px ${c}`; }
  function start() { F.sound.blip(); buildPlay(); startRound(); }

  async function startRound() {
    const k = S.k;
    const rd = buildRound(k);
    const res = S.resume && S.resume.r ? S.resume.r : null;
    S.cur = res ? { ...res } : { set: S.sets[k], n: rd.n, found: 0, wrong: 0, hint: false, left: TIME * 1000, gone: [] };
    const left = S.resume ? S.resume.left : TIME * 1000; S.resume = null;
    timerLeft = left;
    P.pips.forEach((el, i) => el.classList.toggle('now', i === k));
    P.round.textContent = `${k + 1}/${ROUNDS}`;
    P.reveal.innerHTML = '';
    P.sonarMsg.className = 'sonar-msg'; P.sonarMsg.textContent = '';
    P.sonar.disabled = S.cur.hint; P.sonar.classList.remove('hidden');
    if (S.cur.hint) showSonar();
    $$('i', P.strikes).forEach((el, i) => el.classList.toggle('used', i < S.cur.wrong));
    const remainingStrays = rd.n - S.cur.found;
    P.info.innerHTML = '';
    P.info.append(h('b', {}, `Shoal ${k + 1}`), h('span', {}, ` · ${rd.words.length} fish · `), h('b', { class: 'acc' }, remainingStrays === 1 ? '1 stray' : `${remainingStrays} strays`));
    const words = rd.words.filter((w) => !S.cur.gone.includes(w.w));
    P.list.textContent = `Shoal ${k + 1}: ${words.map((w) => w.w).join(', ')}`;
    P.bar.style.transform = `scaleX(${left / (TIME * 1000)})`; P.bar.classList.remove('low');
    banner(k === ROUNDS - 2 ? 'Two strays now!' : `Shoal ${k + 1}`);
    tank.setFish(words, k);
    F.sound.bubble();
    S.phase = 'enter'; saveProg();
    await sleep(1300);
    if (S.k !== k || S.phase !== 'enter') return;
    tank.active = true;
    S.phase = 'play';
    startTimer(left);
  }
  function banner(text) { P.banner.textContent = text; P.banner.classList.remove('show'); void P.banner.offsetWidth; P.banner.classList.add('show'); }
  function startTimer(ms) {
    cancelTimer();
    const full = TIME * 1000, end = performance.now() + ms;
    let lastSec = -1, lastSave = performance.now();
    const tick = (now) => {
      const left = Math.max(0, end - now); timerLeft = left;
      P.bar.style.transform = `scaleX(${left / full})`;
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec) { lastSec = sec; if (sec <= 5) { P.bar.classList.add('low'); if (sec > 0) F.sound.tick(); } }
      if (now - lastSave > 1000) { lastSave = now; saveProg(); }
      if (left <= 0) { raf = 0; if (S.phase === 'play') endRound(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function cancelTimer() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function onTap(f) {
    if (S.phase !== 'play') return;
    const r = S.cur;
    const rect = P.cv.getBoundingClientRect();
    const k = rect.width / tank.W, sx = rect.left + f.x * k, sy = rect.top + f.y * k;
    r.gone.push(f.w);
    if (f.stray) {
      tank.catchFish(f); r.found++;
      F.sound.good();
      F.fx.burst(sx, sy, { n: 22, colors: ['#ffc857', '#ffffff', '#5ff2d0'], speed: 5, g: 0.08, size: 4 });
      F.fx.bubbles(sx, sy, { n: 8, spread: f.bw });
      if (r.found >= r.n) { endRound(); return; }
      P.info.querySelector('.acc').textContent = '1 stray left';
    } else {
      tank.release(f); r.wrong++;
      F.sound.bad();
      $$('i', P.strikes).forEach((el, i) => el.classList.toggle('used', i < r.wrong));
      P.tank.classList.remove('jolt'); void P.tank.offsetWidth; P.tank.classList.add('jolt');
      popText(sx, sy - 20, `−${WRONG_COST}`, '#ff9e8c');
      if (r.wrong >= MAX_WRONG) { endRound(); return; }
    }
    saveProg();
  }
  function popText(x, y, text, color) {
    const el = h('div', { class: 'pts-pop', style: { left: x + 'px', top: y + 'px', color } }, text);
    document.body.append(el); setTimeout(() => el.remove(), 1200);
  }
  function showSonar() {
    const set = SETS[S.cur.set];
    P.sonarMsg.innerHTML = '';
    P.sonarMsg.append(h('span', {}, 'Sonar: they’re all '), h('b', {}, set.t.toLowerCase()), h('span', {}, S.cur.n > 1 ? ' — except two.' : ' — except one.'));
    P.sonarMsg.className = 'sonar-msg show';
    P.sonar.classList.add('hidden');
  }
  function useSonar() {
    if (S.phase !== 'play' || S.cur.hint) return;
    S.cur.hint = true; P.sonar.disabled = true;
    F.sound.ping();
    showSonar(); saveProg();
  }

  async function endRound() {
    if (S.phase === 'reveal' || S.phase === 'done') return;
    S.phase = 'reveal'; cancelTimer();
    tank.active = false;
    const r = S.cur; r.left = r.found >= r.n ? timerLeft : 0;
    r.pts = roundPts(r);
    const st = statusOf(r);
    S.results[S.k] = { set: r.set, n: r.n, found: r.found, wrong: r.wrong, hint: r.hint, left: Math.round(r.left), pts: r.pts };
    saveProg();
    markPip(S.k, r);
    const from = parseInt(P.score.textContent.replace(/,/g, ''), 10) || 0;
    P.score.classList.remove('bump'); void P.score.offsetWidth; P.score.classList.add('bump');
    F.countUp(P.score, total(), { from, dur: 600 });
    P.sonar.classList.add('hidden');
    await sleep(st === 'escaped' ? 200 : 700);
    tank.reveal();
    if (st === 'escaped') F.sound.meh(); else if (st === 'clean') F.sound.great();
    banner(LABELS[st]);
    showReveal(r, st);
  }
  function showReveal(r, st) {
    const set = SETS[r.set], rd = buildRound(S.k);
    const c = COLORS[st];
    const strayLines = rd.strays.map((w) => h('li', {}, h('b', {}, w), ` — ${set.s[w]}.`));
    const parts = [];
    if (r.found >= r.n) {
      parts.push('found +100');
      if (r.wrong) parts.push(`${r.wrong} wrong −${WRONG_COST * r.wrong}`);
      if (r.hint) parts.push(`sonar −${HINT_COST}`);
      if (100 - WRONG_COST * r.wrong - (r.hint ? HINT_COST : 0) < 10) parts.push('(min 10)');
      parts.push(`speed +${Math.round((50 * r.left) / (TIME * 1000))}`);
    } else parts.push(r.found ? `${r.found} of ${r.n} strays (+${r.found * 25})` : r.wrong >= MAX_WRONG ? 'three wrong taps' : 'out of time');
    const last = S.k === ROUNDS - 1;
    const body = h('div', { class: 'panel reveal rise', style: { '--zc': c } },
      h('div', { class: 'rv-top' }, h('span', { class: 'rv-zone' }, LABELS[st]), h('span', { class: 'rv-pts' }, `+${r.pts}`)),
      h('p', { class: 'rv-line' }, 'The link: ', h('b', {}, set.t), '.'),
      h('ul', { class: 'stray-list' }, strayLines),
      h('div', { class: 'wchips' }, rd.words.map((w) => h('span', { class: w.stray ? 'odd' : '' }, w.w))),
      h('p', { class: 'rv-break' }, parts.join(' · ')),
      h('button', { class: 'btn wide next', style: { marginTop: '18px' }, onclick: advance }, last ? 'Surface & see results' : 'Next shoal', h('span', { html: F.icon('play', 9) })));
    P.reveal.append(body);
    setTimeout(() => { const b = $('.next', body); if (b) b.focus({ preventScroll: true }); }, 80);
    if (matchMedia('(max-width: 860px)').matches) setTimeout(() => body.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 300);
  }
  function advance() {
    if (S.phase !== 'reveal') return;
    F.sound.click();
    S.k++; S.phase = 'x';
    if (S.k >= ROUNDS) finish();
    else { scrollTo({ top: P.tank.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); startRound(); }
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !S || e.target.tagName === 'BUTTON' || F.typing()) return;
    if (S.phase === 'reveal') { e.preventDefault(); advance(); }
    else if (S.phase === 'intro' && !$('.modal-back')) { e.preventDefault(); start(); }
  });

  /* ---------- results ---------- */
  function finish() {
    S.phase = 'done'; cancelTimer();
    if (tank) { tank.destroy(); tank = null; }
    const score = total();
    const result = { score, label: String(score), state: { seed: S.seed, sets: S.sets, results: S.results, k: ROUNDS } };
    if (F.isDaily) F.stats.recordDaily(ID, result); else F.stats.recordUnlimited(ID, score);
    renderResults(false);
  }
  function shareText(score) {
    const head = F.isDaily ? `${g.emoji} ${g.name} #${F.dayNumber()}` : `${g.emoji} ${g.name} ∞ seed ${S.seed}`;
    const em = S.results.map((r) => EMOJI[statusOf(r)]).join('');
    const clean = S.results.filter((r) => statusOf(r) === 'clean').length;
    const url = F.siteUrl();
    return `${head} — ${score}/${MAX}\n${em}\n${clean}/${ROUNDS} spotted first try${url ? '\n' + url : ''}`;
  }
  function renderResults(already) {
    stopArt(); cancelTimer(); if (tank) { tank.destroy(); tank = null; }
    stage.innerHTML = '';
    document.body.classList.remove('playing');
    const score = total();
    const rk = [...RANKS].reverse().find((r) => score >= r[0]);
    const scoreEl = h('div', { class: 'result-score' }, already ? String(score) : '0');
    const art = h('canvas', { class: 'px res-swarm' });
    requestAnimationFrame(() => { swirl = new Swirl(art, Math.max(3, Math.round((score / MAX) * 30))); });
    const tiles = h('div', { class: 'tiles' }, S.results.map((r, i) => h('div', { class: `tile popin d${i + 2}`, style: { '--zc': COLORS[statusOf(r)] }, title: LABELS[statusOf(r)] }, h('b', {}, `+${r.pts}`))));
    const rows = h('div', { class: 'rows' }, S.results.map((r, i) => {
      const set = SETS[r.set], strays = buildRoundFor(i, r.set).strays;
      return h('div', { class: `row rise d${i + 2}`, style: { '--zc': COLORS[statusOf(r)] } },
        h('span', { class: 'rq' }, set.t), h('span', { class: 'ra' }, strays.join(' & ')), h('span', { class: 'rz' }, LABELS[statusOf(r)]), h('b', { class: 'rp' }, r.pts));
    }));
    const share = h('button', { class: 'btn', onclick: () => F.share(shareText(score)) }, h('span', { html: F.icon('share', 14) }), 'Share');
    const again = F.isDaily
      ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'Play unlimited ∞')
      : h('button', { class: 'btn ghost', onclick: () => { const s = F.newSeed(); F.setSeed(s); S = fresh(s); start(); } }, 'Swim again');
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
      F.moreGames(ID)));
    if (!already) {
      F.countUp(scoreEl, score, { dur: 1400, onTick: () => F.sound.tick() }).then(() => {
        const r = scoreEl.getBoundingClientRect();
        if (score >= MAX * 0.6) { F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 46, colors: [g.accent, '#ffffff', '#ffc857', '#7fd4ff'], speed: 8 }); F.sound.great(); }
        else F.sound.good();
      });
    }
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  function buildRoundFor(k, setIdx) {
    const saved = S.sets; const sets = saved.slice(); sets[k] = setIdx;
    S.sets = sets; const rd = buildRound(k); S.sets = saved; return rd;
  }

  function showHelp() {
    F.modal({ title: 'How to play', body: h('div', {},
      h('p', {}, 'A shoal of fish swims through the tank. Each one carries a word, and they all share a hidden link — except the stray. Tap the stray before the shoal swims off.'),
      h('ul', { class: 'rules' },
        h('li', {}, `${ROUNDS} shoals a day. They get bigger and faster, and the last two hide two strays each.`),
        h('li', {}, `Finding the stray(s) scores 100, plus up to 50 for speed.`),
        h('li', {}, `Each wrong fish you tap swims away and costs ${WRONG_COST}. After ${MAX_WRONG} wrong taps the stray escapes.`),
        h('li', {}, `Stuck? Ping the sonar to reveal the link for ${HINT_COST} points.`),
        h('li', {}, 'Hover a fish with a mouse to slow it down.')),
      h('h4', {}, 'Daily & unlimited'),
      h('p', {}, `Everyone gets the same six shoals each day. ${F.resetNote}. Unlimited mode deals fresh shoals forever, each with a shareable seed.`)) });
  }

  boot();
};
})();
