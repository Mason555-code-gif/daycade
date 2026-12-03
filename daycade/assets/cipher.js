/* =========================================================
   CIPHER — crack the daily 4-glyph access code
   ========================================================= */
(function () {
'use strict';
const { h, $, sleep } = F;
const ID = 'cipher', g = F.game(ID), LEN = 4, TRIES = 6;
// Rules v2: signals line up with their slots (Wordle-style) and, to keep that from being too easy,
// glyphs may repeat and there are 6 attempts. Saves made under v1 (no repeats, 8 attempts) keep their rules.
const RULES = { v: 2, max: TRIES, rep: true }, LEGACY = { v: 1, max: 8, rep: false };
const SBASE = 9; // daily score = SBASE - attempts (unchanged scale, so older history still reads right)

const GLYPHS = [
  { name: 'Delta', col: '#39ff8f', svg: '<path d="M8 1.6L14.8 14H1.2Z"/>' },
  { name: 'Diamond', col: '#4df0ff', svg: '<path d="M8 .8L15.2 8L8 15.2L.8 8Z"/>' },
  { name: 'Ring', col: '#ffb000', svg: '<path fill-rule="evenodd" d="M8 1.2a6.8 6.8 0 1 1 0 13.6a6.8 6.8 0 1 1 0-13.6Zm0 3.7a3.1 3.1 0 1 0 0 6.2a3.1 3.1 0 1 0 0-6.2Z"/>' },
  { name: 'Cross', col: '#ff5fd2', svg: '<path d="M5.8 1.2h4.4v4.6h4.6v4.4h-4.6v4.6H5.8v-4.6H1.2V5.8h4.6Z"/>' },
  { name: 'Box', col: '#e8fff0', svg: '<path fill-rule="evenodd" d="M1.6 1.6h12.8v12.8H1.6Zm3.2 3.2v6.4h6.4V4.8Z"/><rect x="6.8" y="6.8" width="2.4" height="2.4"/>' },
  { name: 'Star', col: '#ff7a4a', svg: '<path d="M8 .9l2.1 4.7 5.1.5-3.9 3.4 1.2 5L8 11.9l-4.5 2.6 1.2-5L.8 6.1l5.1-.5Z"/>' },
];
const gsvg = (i, s = 26) => `<svg viewBox="0 0 16 16" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${GLYPHS[i].svg}</svg>`;
const NOTES = [523, 587, 659, 784, 880, 988];
const RANKS = { 1: ['Clairvoyant', 'First try. Are you reading the source code?'], 2: ['Mastermind', 'Two attempts. Frighteningly efficient.'],
  3: ['Cryptographer', 'Elegant deduction.'], 4: ['Codebreaker', 'Clean, methodical work.'], 5: ['Analyst', 'Solid signal processing.'],
  6: ['Operator', 'Got there with room to spare.'], 7: ['Script kiddie', 'Brute force has its charms.'], 8: ['Lucky break', 'Cracked on the final attempt!'],
  0: ['Locked out', 'The vault keeps its secrets, for today.'] };

const sfx = {
  key(i) { F.sound.tone({ f: NOTES[i], d: 0.07, type: 'square', v: 0.03 }); },
  del() { F.sound.tone({ f: 180, d: 0.06, type: 'square', v: 0.03 }); },
  flip() { F.sound.tone({ f: 1200, d: 0.025, type: 'square', v: 0.02 }); },
  peg(k) { if (k === 'ex') F.sound.tone({ f: 1568, d: 0.08, type: 'square', v: 0.035 }); else if (k === 'mis') F.sound.tone({ f: 988, d: 0.08, type: 'triangle', v: 0.045 }); else F.sound.tone({ f: 220, d: 0.05, type: 'square', v: 0.02 }); },
  err() { F.sound.tone({ f: 140, d: 0.18, type: 'square', v: 0.05 }); },
  boot() { F.sound.tone({ f: 1800 + Math.random() * 900, d: 0.02, type: 'square', v: 0.012 }); },
  grant() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => F.sound.tone({ f, d: 0.16, type: 'square', v: 0.035, delay: i * 0.07 })); },
  deny() { F.sound.tone({ f: 110, d: 0.9, type: 'sawtooth', v: 0.05 }); F.sound.tone({ f: 116, d: 0.9, type: 'sawtooth', v: 0.04 }); },
};

/* ---------- codes & scoring ---------- */
const ALL_REP = [], ALL_UNIQ = [];
for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = 0; d < 6; d++) {
  ALL_REP.push([a, b, c, d]);
  if (new Set([a, b, c, d]).size === 4) ALL_UNIQ.push([a, b, c, d]);
}
const pool = (st) => (st.rep ? ALL_REP : ALL_UNIQ);
function makeCode(st) {
  if (!st.rep) return F.rng(`cipher:${st.seed}`).shuffle([0, 1, 2, 3, 4, 5]).slice(0, LEN);
  const r = F.rng(`cipher2:${st.seed}`);
  return Array.from({ length: LEN }, () => r.int(0, 5));
}
// Per-slot signal, exactly like Wordle: 'ex' = right glyph in this slot, 'mis' = glyph is in the code
// somewhere else (repeats only count as many times as the code has them), 'none' = not (or no more) in the code.
function slotSig(code, guess) {
  const out = Array(LEN).fill('none'), left = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < LEN; i++) { if (code[i] === guess[i]) out[i] = 'ex'; else left[code[i]]++; }
  for (let i = 0; i < LEN; i++) if (out[i] === 'none' && left[guess[i]] > 0) { out[i] = 'mis'; left[guess[i]]--; }
  return out;
}
const sigKey = (sig) => sig.map((k) => k[0]).join('');
const countOf = (sig) => [sig.filter((k) => k === 'ex').length, sig.filter((k) => k === 'mis').length];
const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

/* =========================================================
   Background: slow, dim digital rain
   ========================================================= */
(function rain() {
  const cv = $('#rain'), x = cv.getContext('2d'), CH = '0123456789ABCDEF';
  let W, H, drops, acc = 0, last = performance.now();
  const resize = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    x.fillStyle = '#010603'; x.fillRect(0, 0, W, H);
    drops = Array.from({ length: Math.ceil(W / 22) }, () => ({ y: Math.random() * H, on: Math.random() < 0.5, v: 0.4 + Math.random() * 0.9 }));
  };
  addEventListener('resize', resize); resize();
  const loop = (now) => {
    acc += now - last; last = now;
    if (acc > 60) {
      acc = 0;
      x.fillStyle = 'rgba(1,6,3,.12)'; x.fillRect(0, 0, W, H);
      x.font = '16px VT323, monospace';
      drops.forEach((d, i) => {
        if (!d.on) { if (Math.random() < 0.004) { d.on = true; d.y = -10; } return; }
        if (Math.random() > d.v) return;
        x.fillStyle = Math.random() < 0.08 ? 'rgba(200,255,220,.22)' : 'rgba(57,255,143,.13)';
        x.fillText(CH[(Math.random() * 16) | 0], i * 22 + 4, d.y);
        d.y += 18;
        if (d.y > H + 20) { d.on = Math.random() < 0.6; d.y = -10; }
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

/* =========================================================
   Monitor shell
   ========================================================= */
F.chrome(ID, { onHelp: showHelp, onStats: showStatsC, crt: true });
const main = $('#main');
main.append(F.gameHeader(ID));
const stage = h('div', { class: 'stage' });
const led = h('i', { class: 'led' });
const body = h('div', { class: 'body' });
const screen = h('div', { class: 'screen' }, body);
const after = h('div', { class: 'after' });
stage.append(h('div', { class: 'monitor rise' }, screen, h('span', { class: 'badge' }, 'DAYCADE TERMINAL MK-II'), led), after);
main.append(stage);

let S, code, cur = [], phase = 'boot', tStart = null, timerIv = null, P = {};
const fresh = (seed) => ({ seed, guesses: [], done: false, won: false, elapsed: 0, marks: [0, 0, 0, 0, 0, 0], ...RULES });
const withRules = (st) => (st.v ? st : Object.assign(st, LEGACY)); // saves from before rules v2
const vault = () => (F.isDaily ? `VAULT-${String(F.dayNumber()).padStart(4, '0')}` : `VAULT-∞:${String(S.seed).toUpperCase()}`);
const sigOf = (gs) => slotSig(code, gs.g);
const remaining = () => {
  const keys = S.guesses.map((gs) => sigKey(sigOf(gs)));
  return pool(S).filter((c) => S.guesses.every((gs, i) => sigKey(slotSig(c, gs.g)) === keys[i]));
};
const ksWidth = (n) => Math.max(1.5, (Math.log(Math.max(1, n)) / Math.log(pool(S).length)) * 100) + '%';
const saveProg = () => { if (F.isDaily && !S.done) F.progress.set(ID, S); };

function boot() {
  if (F.isDaily) {
    const done = F.stats.daily(ID);
    if (done && done.state) { S = withRules(done.state); code = makeCode(S); bootSeq(true).then(() => renderResults(true)); return; }
    S = fresh(F.seed);
    const prog = F.progress.get(ID);
    if (prog) { Object.assign(S, prog); if (!prog.v) Object.assign(S, LEGACY); }
  } else S = fresh(F.seed);
  code = makeCode(S);
  bootSeq(false).then(renderBrief);
}

async function bootSeq(quick) {
  phase = 'boot'; body.innerHTML = '';
  let skip = quick;
  const onSkip = () => (skip = true);
  addEventListener('keydown', onSkip); screen.addEventListener('pointerdown', onSkip);
  const lines = [['DAYCADE TERMINAL MK-II   (C) 1987 DAYCADE SYSTEMS', ''], ['BIOS REV 2.6', 'OK'], ['MEMORY TEST 640K', 'OK'], [`LINK ${vault()}`, 'ESTABLISHED'], ['LOADING CIPHER.EXE', '']];
  for (const [txt, ok] of lines) {
    const ln = h('div', { class: 'tline' }); body.append(ln);
    if (!skip) for (let i = 0; i < txt.length; i += 2) { ln.textContent = txt.slice(0, i + 2); if (i % 6 === 0) sfx.boot(); await sleep(8); if (skip) break; }
    ln.textContent = ok ? txt + ' ' + '.'.repeat(Math.max(3, 28 - txt.length)) + ' ' : txt;
    if (ok) ln.append(h('span', { class: 'ok' }, ok));
    if (!skip) await sleep(70);
  }
  const bar = h('div', { class: 'tline' }); body.append(bar);
  for (let k = 0; k <= 20; k++) { bar.textContent = `[${'#'.repeat(k)}${'.'.repeat(20 - k)}] ${k * 5}%`; if (!skip) await sleep(20); }
  await sleep(skip ? 40 : 240);
  removeEventListener('keydown', onSkip); screen.removeEventListener('pointerdown', onSkip);
}

/* ---------- briefing ---------- */
function renderBrief() {
  phase = 'brief'; body.innerHTML = ''; after.innerHTML = '';
  const resume = S.guesses.length > 0;
  const go = h('button', { class: 'btn big', onclick: startPlay }, resume ? 'RESUME' : 'CONNECT');
  body.append(h('div', { class: 'brief' },
    h('div', { class: 'tline dim' }, `> ${vault()} :: access terminal`),
    h('h2', { class: 'glow' }, 'MISSION BRIEFING'),
    h('p', {}, F.isDaily ? 'A 4-glyph access code guards today’s vault. Everyone is cracking the same one.' : 'A fresh 4-glyph access code. Crack as many vaults as you like.'),
    h('div', { class: 'glyphs' }, GLYPHS.map((gl, i) => h('span', { style: { '--gc': gl.col }, title: gl.name, html: gsvg(i, 26) }))),
    h('p', {}, S.rep ? 'The code is four glyphs from these six, in a hidden order. Glyphs can repeat. Every attempt returns a signal for each slot:'
      : 'The code uses four different glyphs from these six, in a hidden order. Every attempt returns a signal for each slot:'),
    h('div', { class: 'sig' },
      h('div', {}, h('i', { class: 'peg ex' }), 'right glyph, right slot'),
      h('div', {}, h('i', { class: 'peg mis' }), 'right glyph, wrong slot'),
      h('div', {}, h('i', { class: 'peg none' }), 'glyph not in the code')),
    h('p', {}, `Signals line up with your slots, and each slot lights up: green for the right slot, amber for the wrong one. ${S.max} attempts before lockout.`),
    resume ? h('p', { class: 'tline' }, `> session restored · ${S.guesses.length}/${S.max} attempts used`) : null,
    h('div', { style: { marginTop: '20px', display: 'flex', alignItems: 'center', gap: '10px' } }, go, h('span', { class: 'cursor' }))));
  setTimeout(() => go.focus({ preventScroll: true }), 50);
}
function startPlay() { F.sound.blip(); renderPlay(); }

/* ---------- play ---------- */
function setCell(cell, gi) {
  if (gi == null) { cell.innerHTML = ''; cell.style.removeProperty('--gc'); return; }
  cell.style.setProperty('--gc', GLYPHS[gi].col); cell.innerHTML = gsvg(gi, 26);
}
function renderPlay() {
  phase = 'play'; document.body.classList.add('playing'); body.innerHTML = ''; after.innerHTML = ''; cur = [];
  scrollTo({ top: 0, behavior: 'instant' });
  P.time = h('b', {}, fmtTime(S.elapsed)); P.tries = h('b', {}, '');
  const head = h('div', { class: 'term-head' }, h('span', {}, `${vault()} :: access terminal`), h('span', { class: 'r' }, h('span', {}, 'T+ ', P.time), h('span', {}, 'TRY ', P.tries)));
  P.rows = Array.from({ length: S.max }, (_, i) => {
    const cells = Array.from({ length: LEN }, () => h('div', { class: 'cell' }));
    const pegs = Array.from({ length: LEN }, () => h('i', { class: 'peg' }));
    const rt = h('span', { class: 'rt' });
    return { cells, pegs, rt, el: h('div', { class: 'row future' }, h('span', { class: 'idx' }, String(i + 1).padStart(2, '0')), h('div', { class: 'cells' }, cells), h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' } }, h('div', { class: 'pegs' }, pegs), rt)) };
  });
  const left = remaining().length;
  P.ks = h('span', {}, String(left)); P.ksbar = h('i', { style: { width: ksWidth(left) } });
  P.bank = GLYPHS.map((gl, i) => {
    const b = h('button', { style: { '--gc': gl.col }, title: `${gl.name}: tap to mark`, 'aria-label': `Mark ${gl.name}`, html: gsvg(i, 18) });
    const paint = () => { b.classList.toggle('out', S.marks[i] === 1); b.classList.toggle('in', S.marks[i] === 2); };
    b.onclick = () => { S.marks[i] = (S.marks[i] + 1) % 3; paint(); F.sound.click(); saveProg(); };
    paint(); return b;
  });
  const side = h('div', { class: 'side' },
    h('div', { class: 'sbox' }, h('h5', {}, 'signal key'), h('div', { class: 'legend' },
      h('div', {}, h('i', { class: 'peg ex' }), 'glyph + slot'), h('div', {}, h('i', { class: 'peg mis' }), 'glyph, wrong slot'), h('div', {}, h('i', { class: 'peg none' }), 'not in code'))),
    h('div', { class: 'sbox' }, h('h5', {}, 'keyspace'), h('div', { class: 'ks glow' }, P.ks, h('small', {}, 'codes left')), h('div', { class: 'ksbar' }, P.ksbar)),
    h('div', { class: 'sbox' }, h('h5', {}, 'glyph notes'), h('div', { class: 'bank' }, P.bank), h('p', { class: 'tip' }, 'Tap to cycle: ruled out → confirmed → clear')));
  P.keys = GLYPHS.map((gl, i) => h('button', { class: 'key', style: { '--gc': gl.col }, 'aria-label': gl.name, html: `<span class="n">${i + 1}</span>` + gsvg(i, 30), onclick: () => input(i) }));
  P.del = h('button', { class: 'key wide', 'aria-label': 'Delete', onclick: del }, 'DEL');
  P.go = h('button', { class: 'key wide go', 'aria-label': 'Submit', onclick: submit }, 'ENTER');
  P.msg = h('div', { class: 'tmsg', 'aria-live': 'polite' }, S.guesses.length ? `> session restored · ${left} candidate codes` : '> awaiting input. keys 1–6, backspace, enter');
  body.append(h('div', { class: 'cx-play' }, head, h('div', { class: 'cx-grid' }, h('div', { class: 'log' }, P.rows.map((r) => r.el)), side), h('div', { class: 'entry' }, h('div', { class: 'keypad' }, P.keys, P.del, P.go), P.msg)));
  S.guesses.forEach((gs, i) => paintRow(i, gs, false));
  paintCur();
  startTimer();
}
async function paintRow(i, gs, anim) {
  const R = P.rows[i]; R.el.className = 'row past';
  gs.g.forEach((gi, k) => { setCell(R.cells[k], gi); R.cells[k].classList.remove('next', 'ex', 'mis'); });
  const pegs = sigOf(gs), [ex, mis] = countOf(pegs);
  const tint = (k) => { if (pegs[k] !== 'none') R.cells[k].classList.add(pegs[k]); };
  if (anim) {
    // each slot takes its colour at the midpoint of its flip, like Wordle tiles
    for (let k = 0; k < LEN; k++) { R.cells[k].classList.add('flip'); sfx.flip(); setTimeout(() => tint(k), 190); await sleep(80); }
    await sleep(260);
    for (let k = 0; k < LEN; k++) { R.pegs[k].className = 'peg in ' + pegs[k]; sfx.peg(pegs[k]); await sleep(140); }
  } else { for (let k = 0; k < LEN; k++) tint(k); R.pegs.forEach((p, k) => (p.className = 'peg ' + pegs[k])); }
  R.rt.textContent = `${ex}● ${mis}○`;
}
function paintCur() {
  const i = S.guesses.length;
  P.rows.forEach((R, k) => { if (k > i) R.el.className = 'row future'; });
  if (i >= S.max) return;
  const R = P.rows[i]; R.el.className = 'row cur';
  R.cells.forEach((c, k) => { setCell(c, k < cur.length ? cur[k] : null); c.classList.toggle('next', k === cur.length); });
  P.tries.textContent = `${i + 1}/${S.max}`;
}
function msg(t, err = false) { P.msg.textContent = t; P.msg.classList.toggle('err', err); }
function input(i) {
  if (phase !== 'play') return;
  if (cur.length >= LEN) { msg('> buffer full. press ENTER to transmit', true); sfx.err(); return; }
  if (!S.rep && cur.includes(i)) { msg(`> ERR: ${GLYPHS[i].name.toLowerCase()} already in buffer. the code never repeats a glyph`, true); sfx.err(); return; }
  cur.push(i); sfx.key(i); paintCur(); msg('> ' + cur.map((k) => GLYPHS[k].name.toLowerCase()).join(' · ') + (cur.length === LEN ? '  [ready]' : ''));
  const c = P.rows[S.guesses.length].cells[cur.length - 1]; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  P.keys[i].classList.add('hit'); setTimeout(() => P.keys[i].classList.remove('hit'), 120);
}
function del() { if (phase !== 'play' || !cur.length) return; cur.pop(); sfx.del(); paintCur(); msg(cur.length ? '> ' + cur.map((k) => GLYPHS[k].name.toLowerCase()).join(' · ') : '> buffer cleared'); }
async function submit() {
  if (phase !== 'play') return;
  const row = P.rows[S.guesses.length];
  if (cur.length < LEN) { msg(`> ERR: ${LEN} glyphs required`, true); sfx.err(); row.el.classList.remove('shake'); void row.el.offsetWidth; row.el.classList.add('shake'); return; }
  phase = 'busy';
  const before = remaining().length;
  const gs = { g: cur.slice(), fb: countOf(slotSig(code, cur)) };
  S.guesses.push(gs); cur = [];
  S.elapsed = elapsedNow(); if (tStart) tStart = performance.now();
  const won = gs.fb[0] === LEN, out = !won && S.guesses.length >= S.max;
  if (!won && !out) saveProg();
  msg('> transmitting…');
  await paintRow(S.guesses.length - 1, gs, true);
  const left = remaining().length;
  F.countUp(P.ks, left, { from: before, dur: 700 }); P.ksbar.style.width = ksWidth(left);
  if (won) return win();
  if (out) return lose();
  msg(left === 1 ? '> keyspace collapsed. exactly one code remains' : `> signal received · ${left} candidate codes`);
  phase = 'play'; paintCur();
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || phase !== 'play') return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 6) { e.preventDefault(); input(n - 1); }
  else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); del(); }
  else if (e.key === 'Enter') { e.preventDefault(); submit(); }
});

/* ---------- timer ---------- */
const elapsedNow = () => S.elapsed + (tStart ? performance.now() - tStart : 0);
function startTimer() { tStart = performance.now(); clearInterval(timerIv); timerIv = setInterval(() => { if (P.time && P.time.isConnected) P.time.textContent = fmtTime(elapsedNow()); }, 500); }
function stopTimer() { S.elapsed = elapsedNow(); tStart = null; clearInterval(timerIv); }
document.addEventListener('visibilitychange', () => {
  if (phase !== 'play' && phase !== 'busy') return;
  if (document.hidden) { S.elapsed = elapsedNow(); tStart = null; saveProg(); } else tStart = performance.now();
});

/* ---------- endings ---------- */
function matrix(ms) {
  const cv = h('canvas', { class: 'matrix' }); screen.append(cv);
  const r = screen.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const ys = Array.from({ length: Math.ceil(r.width / 16) }, () => -Math.random() * r.height * 0.6), CH = '01#$%&*+=<>ABCDEF0110';
  const t0 = performance.now(); let faded = false;
  const step = (now) => {
    const el = now - t0;
    if (el > ms && !faded) { faded = true; cv.style.transition = 'opacity .6s'; cv.style.opacity = '0'; setTimeout(() => cv.remove(), 650); }
    if (!cv.isConnected) return;
    x.fillStyle = 'rgba(1,12,6,.2)'; x.fillRect(0, 0, r.width, r.height);
    x.font = '18px VT323, monospace';
    ys.forEach((y, i) => { x.fillStyle = Math.random() < 0.12 ? '#e8fff0' : '#39ff8f'; x.fillText(CH[(Math.random() * CH.length) | 0], i * 16, y); ys[i] = y > r.height && Math.random() > 0.9 ? 0 : y + 16; });
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
async function win() {
  phase = 'done'; stopTimer(); S.done = true; S.won = true;
  msg('> ACCESS GRANTED');
  screen.classList.add('granted'); sfx.grant(); matrix(1500);
  await sleep(1800);
  finish();
}
async function lose() {
  phase = 'done'; stopTimer(); S.done = true; S.won = false;
  msg('> SYSTEM LOCKOUT', true);
  screen.classList.add('denied'); led.classList.add('red'); sfx.deny();
  await sleep(1700);
  screen.classList.remove('denied');
  finish();
}
function finish() {
  const n = S.guesses.length, score = S.won ? SBASE - n : 0;
  if (F.isDaily) F.stats.recordDaily(ID, { score, label: S.won ? `${n}/${S.max}` : `X/${S.max}`, state: S });
  else {
    F.stats.recordUnlimited(ID, score);
    const ux = F.store.get('cipher:ux', { played: 0, wins: 0, dist: {} });
    ux.played++; if (S.won) { ux.wins++; ux.dist[n] = (ux.dist[n] || 0) + 1; }
    F.store.set('cipher:ux', ux);
  }
  renderResults(false);
}
function shareText() {
  const n = S.guesses.length;
  const head = F.isDaily ? `${g.emoji} Cipher #${F.dayNumber()}` : `${g.emoji} Cipher ∞ seed ${S.seed}`;
  const rows = S.guesses.map((gs) => sigOf(gs).map((k) => ({ ex: '🟩', mis: '🟨', none: '⬛' }[k])).join(''));
  const url = F.siteUrl();
  return `${head}: ${S.won ? n : 'X'}/${S.max} · ${fmtTime(S.elapsed)}\n${rows.join('\n')}${url ? '\n' + url : ''}`;
}
// rank by attempts; cracking it on the very last attempt is always the "Lucky break"
const rankOf = (n) => (!S.won ? RANKS[0] : n === S.max && n > 1 ? RANKS[8] : RANKS[n]);
function renderResults(already) {
  document.body.classList.remove('playing'); phase = 'done'; stopTimer();
  body.innerHTML = ''; after.innerHTML = '';
  screen.classList.remove('granted');
  led.classList.toggle('red', !S.won);
  const n = S.guesses.length, [rname, rline] = rankOf(n);
  const kv = (v, l) => h('div', {}, h('b', {}, v), h('span', {}, l));
  const extra = F.isDaily ? kv(String(F.stats.liveStreak(ID)), 'day streak') : kv(String(F.store.get('cipher:ux', { wins: 0 }).wins), 'vaults cracked');
  body.append(h('div', { class: 'res' },
    h('div', { class: 'tline dim' }, `> ${vault()} :: session report${already ? ' (filed)' : ''}`),
    h('h2', { class: S.won ? 'glow' : 'bad' }, S.won ? 'ACCESS GRANTED' : 'LOCKED OUT'),
    h('div', { class: 'tline' }, '> the code was'),
    h('div', { class: 'code' }, code.map((gi, k) => { const c = h('div', { class: 'cell' + (already ? '' : ' flip'), html: gsvg(gi, 32), style: { animationDelay: k * 0.12 + 's' } }); c.style.setProperty('--gc', GLYPHS[gi].col); return c; })),
    h('div', { class: 'kv', style: { gridTemplateColumns: 'repeat(3,minmax(0,1fr))' } }, kv(S.won ? `${n}/${S.max}` : `X/${S.max}`, 'attempts'), kv(fmtTime(S.elapsed), 'time'), extra),
    h('div', { class: 'tline' }, '> rank: ', h('span', { class: 'ok glow' }, rname.toUpperCase())),
    h('div', { class: 'tline dim' }, '> ' + rline),
    h('div', { class: 'minilog', style: { marginTop: '14px' } }, S.guesses.map((gs, i) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px' } },
      h('span', { class: 'tline dim', style: { width: '22px' } }, String(i + 1).padStart(2, '0')),
      h('span', { style: { display: 'flex', gap: '6px' } }, gs.g.map((gi) => h('span', { style: { color: GLYPHS[gi].col, display: 'inline-grid' }, html: gsvg(gi, 16) }))),
      h('span', { class: 'pegs' }, sigOf(gs).map((k) => h('i', { class: 'peg ' + k })))))),
    h('div', { style: { marginTop: '14px' } }, h('span', { class: 'cursor' }))));
  const again = F.isDaily ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'NEW VAULT ∞')
    : h('button', { class: 'btn ghost', onclick: () => { S = fresh(F.newSeed()); F.setSeed(S.seed); code = makeCode(S); led.classList.remove('red'); F.sound.blip(); renderPlay(); } }, 'NEXT VAULT');
  after.append(h('div', { class: 'panel rise' },
    h('div', { class: 'btn-row' }, h('button', { class: 'btn', onclick: () => F.share(shareText()) }, 'SHARE'), again),
    F.isDaily ? h('div', { style: { marginTop: '18px', textAlign: 'center' } }, F.nextTide('session')) : null),
    F.moreGames(ID));
  if (!already && S.won) { F.sound.great(); }
}

/* ---------- help & stats ---------- */
function showHelp() {
  const rules = S || RULES;
  F.modal({ title: 'How to play', body: h('div', {},
    h('ul', { class: 'rules' },
      h('li', {}, h('b', {}, 'The code. '), rules.rep ? 'Four glyphs, chosen from six, in a hidden order. A glyph can appear more than once.' : 'Four different glyphs, chosen from six, in a hidden order.'),
      h('li', {}, h('b', {}, 'Attempts. '), `Enter four glyphs (keys 1–6) and press Enter. You have ${rules.max} attempts.`),
      h('li', {}, h('b', {}, 'Signals. '), 'Each slot gets its own signal, in order. A green slot (bright square) means the right glyph in the right slot. An amber slot (hollow amber square) means that glyph is in the code, but in another slot. No colour means it isn’t in the code.'),
      rules.rep ? h('li', {}, h('b', {}, 'Repeats. '), 'If you enter a glyph more times than the code holds it, the extra copies stay dark.') : null,
      h('li', {}, h('b', {}, 'Keyspace. '), 'The counter shows how many codes still fit every signal so far. Use the glyph notes to keep track.')),
    h('h4', {}, 'Daily & unlimited'),
    h('p', {}, 'Everyone gets the same vault each day; it resets every 24 hours at 12am GMT. Unlimited mode serves fresh vaults forever, each with a shareable seed.')) });
}
function showStatsC() {
  const s = F.stats.get(ID), vals = Object.values(s.hist), ux = F.store.get('cipher:ux', { played: 0, wins: 0, dist: {} });
  const wins = vals.filter((v) => v > 0).length;
  const dist = {}; vals.forEach((v) => { const k = v > 0 ? String(SBASE - v) : 'X'; dist[k] = (dist[k] || 0) + 1; });
  const today = F.stats.daily(ID), todayK = today ? (today.score > 0 ? String(SBASE - today.score) : 'X') : null;
  const max = Math.max(1, ...Object.values(dist));
  const tile = (v, l) => h('div', { class: 'stat' }, h('b', {}, v), h('span', {}, l));
  // rows 1..6, plus 7/8 only if older 8-attempt sessions used them
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8'].filter((k) => +k <= TRIES || dist[k]).concat('X');
  const body = h('div', {},
    h('div', { class: 'stat-grid' }, tile(s.played, 'Sessions'), tile(s.played ? Math.round((wins / s.played) * 100) + '%' : '–', 'Cracked'), tile(F.stats.liveStreak(ID), 'Streak'), tile(s.maxStreak, 'Best streak')),
    h('h4', {}, 'Daily attempts'),
    h('div', { class: 'dist' }, keys.map((k) => h('div', { class: 'drow' }, h('span', {}, k), h('div', { class: 'dbar' + (k === todayK ? ' today' : ''), style: { width: Math.max(7, ((dist[k] || 0) / max) * 100) + '%' } }, String(dist[k] || 0))))),
    h('h4', {}, 'Unlimited mode'),
    h('div', { class: 'stat-grid three' }, tile(ux.played, 'Vaults'), tile(ux.wins, 'Cracked'), tile(ux.wins ? (Object.entries(ux.dist).reduce((a, [k, v]) => a + k * v, 0) / ux.wins).toFixed(1) : '–', 'Avg tries')),
    h('p', { class: 'dim', style: { marginTop: '18px', fontSize: '12px' } }, 'Progress is saved in this browser only.'));
  F.modal({ title: 'Cipher log', body });
}

boot();
})();
