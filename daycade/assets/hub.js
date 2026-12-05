/* =========================================================
   DAYCADE HUB — today's games, each card animated in its own theme
   ========================================================= */
(function () {
'use strict';
const { h, $ } = F;
const TAU = Math.PI * 2, R = Math.random;
const N = F.dayNumber(); // puzzle days roll over at 12am GMT (see core.js)
const DEFAULT_TINT = '#ffb347';
const setTint = (c) => document.body.style.setProperty('--tint', c);

/* ---------- header ---------- */
const bar = F.chrome(null, { crt: false });
$('.brand', bar).append(h('span', { class: 'by' }, 'by mk'));
const streak = F.globalStreak();
$('.bar-right', bar).prepend(h('span', { class: 'chip', title: 'Days in a row with at least one daily game played', html: `${F.icon('flame', 15)} <b>${streak}</b> day streak` }));

const main = $('#main');
const doneIds = F.GAMES.filter((g) => F.stats.daily(g.id)).map((g) => g.id);
const nextUp = F.GAMES.find((g) => !doneIds.includes(g.id));

/* ---------- hero ---------- */
(function hero() {
  // one continuous doughnut: each game's slice meets the next with no gap (the svg is turned so 0° is at the top)
  const n = F.GAMES.length, arc = (i) => {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, p = (a) => `${(75 + 64 * Math.cos(a)).toFixed(3)} ${(75 + 64 * Math.sin(a)).toFixed(3)}`;
    return `M${p(a0)}A64 64 0 0 1 ${p(a1)}`;
  };
  const ring = `<svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="10"/>${F.GAMES.map((g, i) =>
    `<path class="seg" data-i="${i}" d="${arc(i)}" fill="none" stroke="${F.mark(g)}" stroke-width="10" stroke-linecap="butt" opacity="${doneIds.includes(g.id) ? 1 : 0.16}"/>`).join('')}${F.GAMES.map((g, i) =>
    `<path class="hit" data-i="${i}" d="${arc(i)}" fill="none" stroke="transparent" stroke-width="24"/>`).join('')}</svg>`;
  const longDate = F.dayDate().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const cd = h('b'); F.countdown(cd);
  const tip = h('div', { class: 'ring-tip', role: 'tooltip' }, h('i'), h('span', {}, ''));
  let ringEl;
  const totalPlayed = F.GAMES.reduce((s, g) => s + F.stats.get(g.id).played, 0);
  const surprise = h('a', { class: 'btn ghost', href: '#', onclick: (e) => { e.preventDefault(); const g = F.GAMES[Math.floor(R() * F.GAMES.length)]; location.href = `${g.url}?mode=unlimited`; } }, 'Surprise me ∞');
  main.append(h('section', { class: 'hero' },
    h('div', { class: 'rise' },
      h('div', { class: 'eyebrow' }, `${longDate} · Day #${N}`),
      h('h1', {}, 'Six daily games.', h('br'), h('em', {}, 'Fresh every day.')),
      h('p', { class: 'free' }, h('span', { class: 'inf', 'aria-hidden': 'true' }, '∞'), ' Every game can also be played in unlimited mode, for ', h('mark', {}, 'FREE'), '.'),
      h('p', { class: 'lead' }, 'A pocket arcade of daily puzzles. Shout rhymes down a sea cave, dive for rare answers, read a starship viewscreen, grow a memory garden, crack a terminal code. Everyone gets the same puzzles each day, and unlimited mode is there when you want more.'),
      h('div', { class: 'ctas' },
        nextUp ? h('a', { class: 'btn', href: nextUp.url, onmouseenter: () => setTint(F.mark(nextUp)) }, `Play ${nextUp.name} →`) : h('span', { class: 'btn', style: { pointerEvents: 'none' } }, 'All six done today ✓'),
        surprise)),
    h('div', { class: 'panel today rise d2' },
      h('div', { class: 'eyebrow center' }, 'Today'),
      ringEl = h('div', { class: 'ring', html: ring }, h('div', { class: 'mid' }, h('b', {}, `${doneIds.length}/${F.GAMES.length}`), h('span', {}, 'played')), tip),
      h('div', { class: 'dots' }, F.GAMES.map((g) => h('i', { class: doneIds.includes(g.id) ? 'on' : '', style: { '--c': F.mark(g) }, title: `${g.name}: ${doneIds.includes(g.id) ? 'done' : 'not played yet'}` }))),
      h('div', { class: 'row' }, 'New puzzles in', cd),
      h('p', { class: 'gmt' }, 'A new daily drops every 24 hours at 12am GMT.'),
      h('div', { class: 'row' }, 'Day streak', h('b', {}, `${streak} 🔥`)),
      h('div', { class: 'row' }, 'Daily games played', h('b', {}, String(totalPlayed))))));
  // hovering a slice of the doughnut shows which game it is
  const segs = [...ringEl.querySelectorAll('.seg')];
  const hide = () => { tip.classList.remove('on'); segs.forEach((s) => s.classList.remove('hov')); };
  ringEl.querySelectorAll('.hit').forEach((hp) => {
    const g = F.GAMES[+hp.dataset.i];
    const show = (e) => {
      const r = ringEl.getBoundingClientRect();
      segs.forEach((s, k) => s.classList.toggle('hov', k === +hp.dataset.i));
      tip.style.setProperty('--c', F.mark(g)); tip.lastChild.textContent = g.name;
      tip.style.left = e.clientX - r.left + 'px'; tip.style.top = e.clientY - r.top + 'px'; tip.classList.add('on');
    };
    hp.addEventListener('pointerenter', show); hp.addEventListener('pointermove', show); hp.addEventListener('pointerleave', hide);
  });
  ringEl.addEventListener('pointerleave', hide);
})();

/* ---------- cards ---------- */
const cardsEl = h('div', { class: 'cards has-echo' });
main.append(h('div', { class: 'sec-head' }, h('h2', {}, 'Today’s games'), h('p', {}, `Puzzle #${N} · resets at 12am GMT`)), cardsEl);
const arts = [];
/* Echo, the flagship: a whole row on computers and iPads held sideways (with its preview loop, trailer and the worlds of the cave);
   on narrower screens (phones, iPads upright) it's the same size as the other cards and opens up when you tap it */
(function echoCard() {
  const g = F.game('echo'), st = F.statusOf('echo'), M = 'assets/media/';
  const full = matchMedia('(min-width: 861px)');   // by width only: in some embedded viewers the page is taller than it is wide even on a big screen
  const small = matchMedia('(max-width: 700px)').matches || !!(navigator.connection && navigator.connection.saveData);
  const cv = h('canvas', { class: 'art', 'aria-hidden': 'true' });
  // the preview: the whole cave, top to bottom and back, on a seamless loop
  const loop = h('video', { class: 'e-vid', poster: M + 'echo-loop-poster.jpg', muted: true, loop: true, playsinline: true, preload: 'none', disablepictureinpicture: true, 'aria-label': 'Echo preview: falling from the mouth of the cave down through every layer, then rising back up' });
  loop.muted = true;
  const kick = () => { const p = loop.play(); if (p && p.catch) p.catch(() => {}); };
  // the trailer: press to play
  const tv = h('video', { class: 'e-vid', poster: M + 'echo-trailer-poster.jpg', preload: 'none', playsinline: true, src: M + 'echo-trailer.mp4' });
  const tframe = h('div', { class: 'e-frame' }, tv,
    h('button', { class: 'e-play', type: 'button', 'aria-label': 'Play the Echo trailer', onclick: () => { tframe.classList.add('playing'); tv.controls = true; tv.play(); } },
      h('span', { class: 'e-pb', html: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>' }),
      h('span', { class: 'e-pl' }, h('b', {}, 'Watch the trailer'), h('small', {}, '0:57 · sound on'))));
  tv.addEventListener('ended', () => { tframe.classList.remove('playing'); tv.controls = false; tv.load(); });
  // the worlds of the cave, read top to bottom: name, how many places, what's there
  const world = (cls, name, n, unit, what) => h('li', { class: cls }, h('div', { class: 'e-wh' }, h('b', {}, name), h('span', { class: 'e-n' }, h('em', {}, n), ' ', unit)), h('p', {}, what));
  const more = h('button', { class: 'e-more', type: 'button', 'aria-expanded': 'false' }, h('span', {}, 'See the preview, trailer and the cave'),
    h('i', { html: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
  const card = h('article', { class: 'card c-echo rise d1' },
    cv,
    h('div', { class: 'cbody' },
      h('div', { class: 'top' }, h('span', { class: 'e-tags' }, h('span', { class: 'tag' }, g.themeName), h('span', { class: 'tag flag' }, h('i', { 'aria-hidden': 'true' }), 'Flagship')),
        h('span', { class: 'st' + (st.done ? ' done' : '') }, st.done ? '✓ ' + st.text : `Version ${N}`)),
      h('h3', {}, 'ECHO'),
      h('p', { class: 'lead' }, g.blurb),
      more,
      h('div', { class: 'e-ex' }, h('div', { class: 'e-exi' },
        h('div', { class: 'e-media' },
          h('figure', {}, h('div', { class: 'e-frame' }, loop), h('figcaption', {}, h('b', {}, 'The whole cave'), ' · from the mouth of the cave to the bottom and back')),
          h('figure', {}, tframe, h('figcaption', {}, h('b', {}, 'Trailer'), ' · music: “liminal spaces // dark ambient music mix” by dreamscape'))),
        h('div', { class: 'e-info' },
          h('div', { class: 'e-how' }, h('h4', {}, 'How it works'), h('p', {}, 'A word appears at the mouth of the cave, and your fuse starts burning. Type words that rhyme with it: good rhymes keep the fuse alight, perfect rhymes in a row build combos, and long rhymes or rhymes across two words score more. Every few rhymes the echo changes to a new word, and every so often the cave changes into somewhere you won’t expect. Go deep enough and it stops being a cave at all.'),
            h('h4', { class: 'e-two' }, 'Two ways to play'),
            h('ul', { class: 'e-modes' },
              h('li', {}, h('b', {}, 'Daily'), ' One word for everyone, one go. A new word arrives at 12am GMT.'),
              h('li', {}, h('b', {}, '∞ Unlimited'), ' As many runs as you like, with no bottom to the cave.'))),
          h('div', { class: 'e-cave' }, h('h4', {}, 'The cave, top to bottom'),
            h('ol', { class: 'e-worlds' },
              world('over', 'The Overworld', '9', 'zones', 'A sea cave, bats, mines, a secret gem cave, magma and lost ruins, down to the Core.'),
              world('under', 'The Underworld', '10', 'layers', 'Strange layers below the crack, from −1 to −10.'),
              world('lim', '?????', '24', 'levels', 'A secret world underneath. You’ll know it when you find it.'),
              world('inf', 'Unlimited', '∞', 'no bottom', 'Reach the bottom and the descent carries on, deeper and deeper.')),
            h('p', { class: 'e-sum' }, h('b', {}, '43'), ' places to reach in a single descent.'))))),
      h('div', { class: 'meta' }, g.meta),
      h('div', { class: 'acts' },
        h('a', { class: 'go', href: g.url }, st.done ? 'See result' : `Play #${N}`),
        h('a', { class: 'inf', href: `${g.url}?mode=unlimited` }, '∞ Unlimited'))));
  // the preview only loads and plays while it can be seen
  const sync = () => {
    const show = full.matches || card.classList.contains('open');
    if (show) { if (!loop.getAttribute('src')) loop.src = M + (small ? 'echo-loop-540.mp4' : 'echo-loop-720.mp4'); kick(); }
    else { loop.pause(); tv.pause(); }
  };
  const setOpen = (o) => {
    card.classList.toggle('open', o); cardsEl.classList.toggle('echo-open', o); more.setAttribute('aria-expanded', String(o));
    more.firstChild.textContent = o ? 'Show less' : 'See the preview, trailer and the cave'; sync();
  };
  card.addEventListener('click', (e) => { if (full.matches || e.target.closest('a, video, .e-play')) return; setOpen(!card.classList.contains('open')); });
  full.addEventListener('change', sync);
  addEventListener('pointerdown', () => { if (!loop.paused || !loop.getAttribute('src')) return; kick(); }, { once: true });   // browsers that only start videos after a tap
  const a = { cv, ctx: cv.getContext('2d'), draw: (aa, t) => ART.echo(aa, t), px: 2, w: 0, h: 0, visible: true, hv: false, hover: 0, st: {} };
  card.addEventListener('pointerenter', () => { setTint(F.mark(g)); a.hv = true; });
  card.addEventListener('pointerleave', () => { a.hv = false; });
  card.addEventListener('focusin', () => setTint(F.mark(g)));
  arts.push(a); cardsEl.append(card); sync();
})();
F.GAMES.filter((g) => !g.flagship).forEach((g, i) => {   // Echo has its own big section at the top
  const st = F.statusOf(g.id);
  const cv = h('canvas', { class: 'art', 'aria-hidden': 'true' });
  const card = h('article', { class: `card c-${g.id} rise d${i + 2}${i < 2 ? ' wide' : ''}` },
    cv,
    h('div', { class: 'cbody' },
      h('div', { class: 'top' }, h('span', { class: 'tag' }, g.themeName), h('span', { class: 'st' + (st.done ? ' done' : '') }, st.done ? '✓ ' + st.text : `Version ${N}`)),
      h('h3', {}, g.name),
      h('p', {}, g.blurb),
      h('div', { class: 'meta' }, g.meta),
      h('div', { class: 'acts' },
        h('a', { class: 'go', href: g.url }, st.done ? 'See result' : `Play #${N}`),
        h('a', { class: 'inf', href: `${g.url}?mode=unlimited` }, '∞ Unlimited'))));
  const a = { cv, ctx: cv.getContext('2d'), draw: (aa, t) => ART[g.id](aa, t), px: g.theme === 'ocean' ? 3 : 1, w: 0, h: 0, visible: true, hv: false, hover: 0, st: {} };
  card.addEventListener('pointerenter', () => { setTint(F.mark(g)); a.hv = true; });
  card.addEventListener('pointerleave', () => { a.hv = false; });
  card.addEventListener('focusin', () => setTint(F.mark(g)));
  arts.push(a);
  cardsEl.append(card);
});
cardsEl.addEventListener('pointerleave', () => setTint(DEFAULT_TINT));

/* ---------- your week ---------- */
(function week() {
  const days = Array.from({ length: 7 }, (_, i) => N - 6 + i);
  const dateOf = (d) => F.dayDate(d); // the GMT calendar day of puzzle #d
  const label = (g, v) => (g.id === 'cipher' ? (v > 0 ? `${9 - v} ${9 - v === 1 ? 'try' : 'tries'}` : 'locked out') : g.id === 'bloom' ? `chain ${v}` : `${v} pts`);
  const grid = h('div', { class: 'wk' }, h('span'),
    days.map((d) => { const dt = dateOf(d); return h('div', { class: 'dh' + (d === N ? ' now' : '') }, dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }), h('b', {}, dt.getUTCDate())); }),
    F.GAMES.map((g) => {
      const hist = F.stats.get(g.id).hist;
      return [h('div', { class: 'gn', style: { '--c': F.mark(g) } }, h('i'), h('span', {}, g.name)),
        days.map((d) => {
          const v = hist[d];
          if (v != null) return h('a', { class: 'cl on', style: { '--c': F.mark(g) }, href: d === N ? g.url : null, title: `${g.name} #${d}: ${label(g, v)}` }, '✓');
          if (d < 1) return h('div', { class: 'cl pre', title: 'Before Daycade began' });
          return h('div', { class: 'cl' + (d === N ? ' todo' : ''), style: { '--c': F.mark(g) }, title: d === N ? `${g.name}: not played yet today` : `${g.name} #${d}: missed` });
        })];
    }));
  const tot = (v, l) => h('div', {}, h('b', {}, String(v)), h('span', {}, l));
  const all = F.GAMES.map((g) => F.stats.get(g.id));
  main.append(h('section', { class: 'week' },
    h('div', { class: 'panel' }, h('div', { class: 'sec-head', style: { marginTop: 0 } }, h('h2', { style: { fontSize: '22px' } }, 'Your week'), h('p', {}, 'Saved in this browser')), grid),
    h('div', { class: 'panel' }, h('div', { class: 'sec-head', style: { marginTop: 0 } }, h('h2', { style: { fontSize: '22px' } }, 'Totals')),
      h('div', { class: 'totals' },
        tot(all.reduce((s, x) => s + x.played, 0), 'daily games played'),
        tot(streak, 'day streak'),
        tot(Math.max(0, ...all.map((x) => x.maxStreak)), 'longest game streak'),
        tot(all.reduce((s, x) => s + x.u.played, 0), 'unlimited rounds')))));
  const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  main.append(h('section', { class: 'how' },
    h('div', {}, h('span', { html: ic('<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M8.5 14.5l2.2 2.2 4.8-4.8"/>') }), h('b', {}, 'Daily'), h('span', {}, 'Everyone gets the same puzzles, refreshed every 24 hours at 12am GMT.')),
    h('div', {}, h('span', { html: ic('<path d="M6.5 8.5c-2 0-3.5 1.6-3.5 3.5s1.5 3.5 3.5 3.5c3.5 0 7.5-7 11-7 2 0 3.5 1.6 3.5 3.5s-1.5 3.5-3.5 3.5c-3.5 0-7.5-7-11-7z"/>') }), h('b', {}, 'Unlimited'), h('span', {}, 'Endless extra rounds, each with a seed you can send to a friend.')),
    h('div', {}, h('span', { html: ic('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>') }), h('b', {}, 'Spoiler-free sharing'), h('span', {}, 'Copy an emoji summary of your result without giving the answers away.'))));
})();

/* ---------- reset ---------- */
$('#reset').addEventListener('click', () => {
  const cancel = h('button', { class: 'btn ghost' }, 'Keep my data');
  const ok = h('button', { class: 'btn danger' }, 'Delete everything');
  const m = F.modal({ title: 'Reset all data?', body: h('div', {},
    h('p', {}, 'This permanently deletes every score, streak and saved game that Daycade has stored in this browser. It can’t be undone.'),
    h('div', { class: 'btn-row', style: { justifyContent: 'flex-end', marginTop: '18px' } }, cancel, ok)) });
  cancel.onclick = m.close;
  ok.onclick = () => { F.store.wipe(); location.reload(); };
});

/* =========================================================
   Card animations
   ========================================================= */
function findColor(cv, [r, g, b]) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r) < 8 && Math.abs(d[i + 1] - g) < 8 && Math.abs(d[i + 2] - b) < 8 && d[i + 3] > 200) return { x: (i / 4) % cv.width, y: Math.floor(i / 4 / cv.width) };
  return { x: cv.width, y: 0 };
}
const ART = {
  echo(a, t) {
    // pixel art of the sea cave's mouth, like Echo's first screen: a headland with the cave in it, open sea either side
    const c = a.ctx, W = a.cv.width, H = a.cv.height, S = a.st, hv = a.hover;
    if (!W || !H) return;
    const cx = Math.round(W / 2), hor = Math.round(H * 0.6), seaY = Math.round(H * 0.85), topY = Math.round(H * 0.24);
    const cw = Math.round(Math.max(W * 0.58, Math.min(W, 176))), xL = cx - (cw >> 1), xR = cx + (cw >> 1), sw = Math.round((seaY - topY) * 0.85);
    const aw = Math.max(11, Math.round(Math.min(W * 0.075, (seaY - topY) * 0.56))), archTop = Math.max(topY + 7, seaY - Math.round((seaY - topY) * 0.8));
    const sunX = Math.round(W * 0.8), sunY = Math.round(H * 0.25), sunR = Math.max(3, Math.round(H * 0.075));
    const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
    const disc = (g, x, y, r, col) => { g.fillStyle = col; for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8)); g.fillRect(x - w, y + dy, w * 2 + 1, 1); } };
    if (!S.init) {
      S.init = true; S.lt = t; S.ring = 0; S.bats = []; S.spawn = 0;
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // the sky: stepped bands from blue down to a warm horizon, dithered where they meet
      const sky = document.createElement('canvas'); sky.width = W; sky.height = H; const k = sky.getContext('2d');
      const SK = ['#79b3dc', '#84b9de', '#90bfdf', '#9dc6df', '#acccdc', '#bdd2d6', '#cfd6cb', '#e0d6ba', '#edd3a6', '#f4cf98'];
      for (let y = 0; y <= hor; y++) { const f = y / hor * (SK.length - 1), i = Math.floor(f); k.fillStyle = SK[i]; k.fillRect(0, y, W, 1); if (f - i > 0.7 && i < SK.length - 1) { k.fillStyle = SK[i + 1]; for (let x = y % 2; x < W; x += 2) k.fillRect(x, y, 1, 1); } }
      // far away: a hazy island on the left horizon
      k.fillStyle = '#9fb0b8'; for (let x = 0; x < W * 0.22; x++) { const hgt = Math.round(Math.max(0, Math.sin((x / (W * 0.22)) * Math.PI) * H * 0.07 + Math.sin(x * 0.3) * 0.6)); k.fillRect(Math.round(W * 0.04) + x, hor - hgt, 1, hgt); }
      S.sky = sky;
      // the headland: grass on top, layered grey rock, the cave mouth in the middle, sea stacks either side
      const cl = document.createElement('canvas'); cl.width = W; cl.height = H; const g = cl.getContext('2d');
      const top = []; let ctrl = topY; for (let x = 0; x < W; x++) { if (x % 14 === 0) ctrl = topY + Math.round((rnd() - 0.5) * 5) - (x > cx + 20 && x < cx + 60 ? 3 : 0); top[x] = ctrl; }
      for (let x = 0; x < W; x++) { let t2 = Math.round(top[x] + (top[Math.min(W - 1, x + 14 - (x % 14))] - top[x]) * ((x % 14) / 14)); const jag = Math.round(Math.sin(x * 0.5) * 1.2 + Math.sin(x * 0.17 + 2) * 2.2); if (x < xL + sw) t2 = Math.max(t2, Math.round(topY + (xL + sw - x) * (seaY - topY) / sw) + jag); if (x > xR - sw) t2 = Math.max(t2, Math.round(topY + (x - (xR - sw)) * (seaY - topY) / sw) + jag); top[x] = t2; }
      const RK = ['#7a838b', '#727b84', '#6a737c', '#626b74', '#5a636c', '#535b64', '#4c545d', '#454d56', '#3f4750'];
      for (let x = Math.max(0, xL); x < Math.min(W, xR + 1); x++) for (let y = top[x]; y < seaY; y++) {
        const f = (y - topY) / (seaY - topY), lit = x > xR - sw ? 2 : x < xL + sw ? -2 : x > cx ? 1 : 0;   // the sun is on the right
        let col = RK[Math.min(RK.length - 1, Math.max(0, Math.floor(f * RK.length) - lit))];
        const layer = (y - topY + Math.round(Math.sin(x * 0.07) * 1.2)) % 7;
        if (layer === 0) col = lit > 0 ? '#4a525b' : '#3a414a';                                               // the rock's layers
        else if (layer === 1 && lit > 0) col = RK[Math.max(0, Math.floor(f * RK.length) - lit - 2)];          // a lit ledge under each layer
        else if (rnd() < 0.012) col = rnd() < 0.5 ? '#838c94' : '#454c55';                                   // a little texture
        g.fillStyle = col; g.fillRect(x, y, 1, 1);
      }
      for (let n = 0; n < Math.round(cw / 9); n++) {                                                         // cracks running down the rock
        let x = Math.round(xL + sw * 0.6 + rnd() * (cw - sw * 1.2)), y = Math.round(topY + 4 + rnd() * (seaY - topY) * 0.6); const len = 3 + Math.round(rnd() * 6);
        if (Math.abs(x - cx) < aw + 4) continue;
        for (let i = 0; i < len; i++) { g.fillStyle = '#30363e'; g.fillRect(x, y + i, 1, 1); g.fillStyle = 'rgba(150,160,170,.5)'; g.fillRect(x + 1, y + i, 1, 1); if (rnd() < 0.35) x += rnd() < 0.5 ? -1 : 1; }
      }
      for (let x = Math.max(0, xL); x < Math.min(W, xR + 1); x++) {                                          // grass on top, a tuft here and there
        if (top[x] >= seaY - 2) continue;
        g.fillStyle = '#3f8f48'; g.fillRect(x, top[x], 1, 3); g.fillStyle = '#74c35f'; g.fillRect(x, top[x], 1, 1);
        if (rnd() < 0.18) { g.fillStyle = '#5fae52'; g.fillRect(x, top[x] - 1, 1, 1); }
        if (rnd() < 0.12) { g.fillStyle = '#356f3c'; g.fillRect(x, top[x] + 3, 1, 1 + Math.round(rnd() * 3)); }   // moss hanging over the edge
      }
      // the cave mouth: an uneven rocky arch, dark and deep (dithered, no bands), dripstones along its roof
      const ry = Math.min(aw, Math.round((seaY - archTop) * 0.62)), DK = ['#1b262d', '#162027', '#121a20', '#0e151a', '#0c1217', '#0e1a20', '#12303c'];
      const BY = [[0, 2], [3, 1]], roof = {};
      for (let y = archTop; y < seaY; y++) {
        const q = y < archTop + ry ? Math.sqrt(Math.max(0, 1 - ((archTop + ry - y) / ry) ** 2)) : 1;
        const jag = Math.round(Math.sin(y * 0.55) * 0.9 + Math.sin(y * 0.23 + 1) * 0.7), flare = Math.round(Math.max(0, y - (seaY - 8)) * 0.5);
        const hl = Math.max(0, Math.round(aw * q) + jag + flare), hr = Math.max(0, Math.round(aw * q) - jag + flare + Math.round(Math.sin(y * 0.9 + 2) * 0.7));
        for (let x = cx - hl; x <= cx + hr; x++) {
          const f = (y - archTop) / (seaY - archTop), edge = Math.min(x - (cx - hl), cx + hr - x), core = Math.max(0, 1 - Math.abs(x - cx) / (aw * 0.9)) * (f > 0.25 ? 1 : f * 4);
          let v = f * (DK.length - 2) + core * 0.8; if (f > 0.82) v = DK.length - 2 + (f - 0.82) / 0.18;
          const lo = Math.max(0, Math.min(DK.length - 1, Math.floor(v))), hi = Math.min(DK.length - 1, lo + 1);
          let col = (v - lo) * 4 > BY[y & 1][x & 1] + 0.5 ? DK[hi] : DK[lo];
          if (edge === 0) col = '#090d11';                                                                   // the shadow just inside the rim
          g.fillStyle = col; g.fillRect(x, y, 1, 1);
          if (roof[x] == null) roof[x] = y;
        }
        g.fillStyle = '#353c44'; g.fillRect(cx - hl - 1, y, 1, 1);                                          // the left lip in shade
        if (y < archTop + ry) { g.fillStyle = '#8a939b'; g.fillRect(cx + hr + 1, y, 1, 1); }               // the right lip catching the sun
      }
      for (let x = cx - aw + 1; x < cx + aw; x++) if (roof[x] != null && roof[x] > archTop - 1) { g.fillStyle = '#7d878f'; g.fillRect(x, roof[x] - 1, 1, 1); }
      S.drips = [];
      for (let x = cx - aw + 2; x < cx + aw - 1; x++) {
        if (roof[x] == null || rnd() > 0.2 || (S.lastDrip != null && x - S.lastDrip < 2)) continue; S.lastDrip = x;
        const mid = 1 - Math.abs(x - cx) / aw, len = 1 + Math.round(mid * 5 * (0.4 + rnd() * 0.8)), y = roof[x];
        for (let k = 0; k < len; k++) { g.fillStyle = k === len - 1 ? '#b3c5cc' : k < len * 0.5 ? '#56626a' : '#6c787f'; g.fillRect(x, y + k, 1, 1); }
        if (len >= 4) { g.fillStyle = '#4d585f'; g.fillRect(x + 1, y, 1, 2); }
        if (len >= 3 && S.drips.length < 6 && rnd() < 0.5) S.drips.push({ x, y: y + len, ph: rnd() * 5, per: 2.2 + rnd() * 2 });
      }
      S.roof = roof;
      S.vines = [cx - Math.round(aw * 0.7), cx - Math.round(aw * 0.15), cx + Math.round(aw * 0.45), cx + Math.round(aw * 0.85)].filter((x) => roof[x] != null).map((x) => ({ x, y: roof[x], len: 3 + Math.round(rnd() * 5), ph: rnd() * 6 }));
      // sea stacks out in the water
      if (W > 260) for (const [sx, sh, ww] of [[Math.round(W * 0.13), Math.round((seaY - hor) * 1.5), 7], [Math.round(W * 0.205), Math.round((seaY - hor) * 0.8), 5], [Math.round(W * 0.9), Math.round((seaY - hor) * 1.25), 6]]) {
        const base = Math.round(hor + (seaY - hor) * 0.55);
        for (let y = base - sh; y < base + 2; y++) { const w = Math.round(ww * (0.75 + 0.25 * (y - (base - sh)) / sh)); for (let x = sx - w; x <= sx + w; x++) { g.fillStyle = x > sx + w * 0.35 ? '#454d56' : (y - base) % 4 === 0 ? '#4c545d' : '#69727b'; g.fillRect(x, y, 1, 1); } }
        g.fillStyle = '#5fae52'; g.fillRect(sx - Math.round(ww * 0.75), base - sh, Math.round(ww * 1.5) + 1, 1);
      }
      S.cliff = cl;
      S.clouds = Array.from({ length: Math.max(3, Math.round(W / 110)) }, (_, i) => ({ x0: rnd() * W, y: Math.round(H * (0.06 + rnd() * 0.2)), w: 10 + Math.round(rnd() * 14), sp: 1.2 + rnd() * 1.6 }));
      S.gulls = [{ x0: W * 0.3, y: Math.round(H * 0.16), sp: 7 }, { x0: W * 0.65, y: Math.round(H * 0.11), sp: 5.5 }];
      S.glint = Array.from({ length: Math.round(W / 14) }, () => ({ x: Math.round(rnd() * W), y: Math.round(hor + 2 + rnd() * (H - hor - 3)), ph: rnd() * TAU }));
    }
    const dt = Math.min(0.05, Math.max(0, t - S.lt)); S.lt = t;
    S.ring += dt * (0.4 + hv * 0.7);
    c.drawImage(S.sky, 0, 0);
    // the sun, low and warm, with a stepped glow
    [[sunR + 11, 0.06], [sunR + 7, 0.1], [sunR + 4, 0.16], [sunR + 2, 0.28]].forEach(([r, al]) => disc(c, sunX, sunY, Math.round(r * (1 + hv * 0.12)), `rgba(255,226,160,${al + Math.sin(t * 1.5) * 0.015})`));
    disc(c, sunX, sunY, sunR, '#fff1c9');
    // clouds drifting by
    for (const cl of S.clouds) {
      const x = Math.round(((cl.x0 + t * cl.sp) % (W + 60)) - 30), y = cl.y, w = cl.w;
      c.fillStyle = '#f6f8fa'; c.fillRect(x, y, w, 3); c.fillRect(x + 2, y - 1, w - 5, 1); c.fillRect(x + 4, y - 2, Math.round(w * 0.35), 1); c.fillRect(x + Math.round(w * 0.5), y - 2, Math.round(w * 0.25), 1);
      c.fillStyle = '#d7dee6'; c.fillRect(x + 1, y + 3, w - 2, 1);
    }
    // a sailboat on the horizon, and gulls overhead
    const bx = Math.round(((W * 0.62 + t * 2.2) % (W * 0.4)) + W * 0.6), by = hor - 1;
    if (bx > xR + 4 || bx < xL - 4) { c.fillStyle = '#5a4a3c'; c.fillRect(bx - 2, by, 5, 1); c.fillStyle = '#f7f3ea'; c.fillRect(bx, by - 4, 1, 4); c.fillRect(bx + 1, by - 3, 1, 3); c.fillRect(bx + 2, by - 1, 1, 1); }
    for (const gl of S.gulls) {
      const x = Math.round(((gl.x0 + t * gl.sp) % (W + 40)) - 20), y = gl.y + Math.round(Math.sin(t * 1.4 + gl.x0) * 1.5), up = Math.floor(t * 3 + gl.x0) % 2;
      const col = '#3d4852'; px(x, y + up, col); px(x + 1, y + 1 - up, col); px(x + 2, y + 1, col); px(x + 3, y + 1 - up, col); px(x + 4, y + up, col);
    }
    // the sea, far to near: hazy at the horizon, darker and choppier up close
    const SE = ['#8fbfd6', '#77b2d2', '#5ea4cc', '#4a95c2', '#3a86b6', '#2f78a8', '#286a98', '#215d88', '#1b5078', '#164468'];
    for (let y = hor; y < H; y++) { const f = (y - hor) / (H - hor); c.fillStyle = SE[Math.min(SE.length - 1, Math.floor(f * SE.length))]; c.fillRect(0, y, W, 1); }
    for (let y = hor + 2; y < H; y += 3) {                                                                   // swell lines
      const f = (y - hor) / (H - hor), amp = 0.4 + f * 1.6, sp = (0.6 + f * 1.4) * (y % 2 ? 1 : -1);
      for (let x = 0; x < W; x += 1) { const v = Math.sin(x * (0.16 - f * 0.08) + t * sp + y); if (v > 0.55) { c.fillStyle = f < 0.4 ? 'rgba(220,240,250,.55)' : 'rgba(160,215,240,.6)'; c.fillRect(x, y + Math.round(v * amp) - 1, 1, 1); } }
    }
    for (let y = hor + 1; y < H; y += 2) {                                                                   // the sun's path on the water
      const w = Math.round((1 + (y - hor) * 0.12) * (0.7 + 0.3 * Math.sin(t * 3 + y))), o = Math.round(Math.sin(t * 2 + y * 0.7) * 1.5);
      c.fillStyle = 'rgba(255,230,170,.55)'; c.fillRect(sunX - w + o, y, w * 2, 1);
    }
    for (const s of S.glint) if (Math.sin(t * 2.2 + s.ph) > 0.86) px(s.x, s.y, '#ffffff');
    // the headland (and stacks) in front of the sea
    c.drawImage(S.cliff, 0, 0);
    // echoes rippling out of the cave
    const ex = cx, ey = Math.round(archTop + (seaY - archTop) * 0.5);
    for (let i = 0; i < 3; i++) {
      const p = (S.ring + i / 3) % 1, rx = 4 + p * Math.max(40, W * 0.2), ryy = rx * 0.5, al = (1 - p) * (0.45 + hv * 0.45), n = Math.round(rx * 3.2);
      c.fillStyle = `rgba(255,214,120,${al})`;
      for (let j = 0; j < n; j++) { const an = (j / n) * TAU; c.fillRect(Math.round(ex + Math.cos(an) * rx), Math.round(ey + Math.sin(an) * ryy), 1, 1); }
    }
    // light off the water rippling on the cave roof, drips falling, vines stirring
    for (let x = cx - aw; x <= cx + aw; x++) { const r = S.roof[x]; if (r == null) continue; for (let k = 0; k < 3; k++) if (Math.sin(x * 0.45 + t * 2.6 + k * 1.7) + Math.sin(x * 0.17 - t * 1.6) > 1.45) { c.fillStyle = `rgba(150,225,255,${0.28 - k * 0.08})`; c.fillRect(x, r + 3 + k * 2, 1, 1); } }
    for (const d of S.drips) { const p = ((t + d.ph) % d.per) / d.per, y = Math.round(d.y + p * p * (seaY - 2 - d.y)); if (p > 0.1 && y < seaY - 1) px(d.x, y, '#bfe6f5'); else if (p <= 0.1) px(d.x, d.y, '#dff4fb'); }
    for (const v of S.vines) { const sw = Math.round(Math.sin(t * 1.3 + v.ph) * 0.8); for (let k = 0; k < v.len; k++) px(v.x + (k > v.len / 2 ? sw : 0), v.y + k, k % 2 ? '#5fae52' : '#3f8f48'); }
    // bats flit in the dark; hover and they pour out of the cave
    S.spawn -= dt; if (hv > 0.4 && S.spawn <= 0) { S.spawn = 0.18; S.bats.push({ x: ex + (R() - 0.5) * aw, y: ey + 2, vx: (R() < 0.5 ? -1 : 1) * (10 + R() * 22), vy: -(12 + R() * 14), l: 4 }); }
    if (S.bats.length < 2 && hv < 0.1) S.bats.push({ x: ex, y: ey, vx: 0, vy: 0, home: true, ph: R() * TAU, l: 1e9 });
    S.bats = S.bats.filter((bt) => {
      if (bt.home) { bt.x = ex + Math.sin(t * 1.7 + bt.ph) * aw * 0.5; bt.y = ey + Math.cos(t * 2.3 + bt.ph) * 3; } else { bt.x += bt.vx * dt; bt.y += bt.vy * dt; bt.vy -= 4 * dt; bt.l -= dt; }
      const x = Math.round(bt.x), y = Math.round(bt.y), up = Math.floor(t * 9 + bt.x) % 2, col = bt.home ? '#3c3644' : '#1d1822';
      px(x - 2, y - up, col); px(x - 1, y, col); px(x, y, col); px(x + 1, y, col); px(x + 2, y - up, col); px(x, y + 1, col);
      return bt.l > 0 && y > -4 && x > -4 && x < W + 4 && !(bt.home && hv > 0.4);
    });
    // surf where the sea meets the rock
    for (let x = Math.max(0, xL); x < Math.min(W, xR + 1); x++) if (Math.sin(x * 0.35 + t * 3.2) + Math.sin(x * 0.13 - t * 1.7) > 1) px(x, seaY - 1 + Math.round(Math.sin(t * 2 + x) * 0.6), '#eaf7ff');
    c.fillStyle = 'rgba(234,247,255,.5)'; for (let x = cx - aw; x <= cx + aw; x += 2) if (Math.sin(x + t * 4) > 0.3) c.fillRect(x, seaY - 2, 1, 1);
  },
  anglerithm(a, t) {
    const c = a.ctx, W = a.cv.width, H = a.cv.height, S = a.st;
    if (!S.init) {
      S.init = true;
      S.snow = Array.from({ length: 46 }, () => ({ x: R() * W, y: R() * H, v: 1.5 + R() * 3.5, big: R() < 0.2 }));
      S.r = F.spriteCanvas('angler', { scale: 2 }); S.l = F.spriteCanvas('angler', { scale: 2, flip: true });
      S.lr = findColor(S.r, [255, 179, 71]); S.ll = findColor(S.l, [255, 179, 71]);
      S.bub = [];
    }
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a2440'); gr.addColorStop(0.5, '#04111f'); gr.addColorStop(1, '#010409');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // faint light from above, stepped for a pixel feel
    for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(120,190,255,${0.035 - k * 0.007})`; c.fillRect(0, 0, W, Math.round(H * (0.1 + k * 0.08))); }
    const ph = t * 0.32, dir = Math.cos(ph) >= 0 ? 1 : -1, sp = dir > 0 ? S.r : S.l, lure = dir > 0 ? S.lr : S.ll;
    const fx = Math.round(W / 2 + Math.sin(ph) * W * 0.3 - sp.width / 2), fy = Math.round(H * 0.5 + Math.sin(t * 1.3) * 3 - sp.height / 2);
    const lx = fx + lure.x + 1, ly = fy + lure.y + 1, pulse = 1 + Math.sin(t * 3) * 0.08 + a.hover * 0.35;
    [[30, 0.05], [22, 0.07], [15, 0.1], [9, 0.16], [5, 0.25]].forEach(([r, al]) => { c.fillStyle = `rgba(255,200,87,${al})`; c.beginPath(); c.arc(lx, ly, Math.round(r * pulse), 0, TAU); c.fill(); });
    for (const s of S.snow) {
      s.y += s.v * 0.016; s.x += Math.sin(t + s.v) * 0.05; if (s.y > H) { s.y = -2; s.x = R() * W; }
      const near = Math.hypot(s.x - lx, s.y - ly) < 28 * pulse;
      c.fillStyle = near ? 'rgba(255,236,180,.9)' : 'rgba(180,215,240,.35)'; c.fillRect(Math.round(s.x), Math.round(s.y), s.big ? 2 : 1, s.big ? 2 : 1);
    }
    c.drawImage(sp, fx, fy);
    if (R() < 0.02) S.bub.push({ x: fx + (dir > 0 ? sp.width - 6 : 6), y: fy + 12, l: 1 });
    S.bub = S.bub.filter((b) => { b.y -= 0.35; b.x += Math.sin(t * 4 + b.y) * 0.2; b.l -= 0.006; c.strokeStyle = `rgba(200,235,255,${b.l * 0.7})`; c.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, 2, 2); return b.l > 0 && b.y > 0; });
  },
  oddfish(a, t) {
    const c = a.ctx, W = a.cv.width, H = a.cv.height, S = a.st;
    if (!S.init) {
      S.init = true; S.r = F.spriteCanvas('fish', { scale: 1 }); S.l = F.spriteCanvas('fish', { scale: 1, flip: true });
      S.fish = Array.from({ length: 22 }, (_, i) => ({ o: (i / 22) * TAU, rx: 0.7 + R() * 0.45, ry: 0.6 + R() * 0.6, sp: 0.9 + R() * 0.25, dy: R() * 6 - 3 }));
      S.kelp = Array.from({ length: 6 }, (_, i) => ({ x: Math.round((i + 0.5) * (W / 6) + (R() * 10 - 5)), h: Math.round(H * (0.35 + R() * 0.4)), ph: R() * TAU }));
      // the odd one out: a gold fish swimming against the shoal
      const gold = (src) => { const g = document.createElement('canvas'); g.width = src.width; g.height = src.height; const x = g.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,200,87,.8)'; x.fillRect(0, 0, g.width, g.height); return g; };
      S.gr = gold(S.r); S.gl = gold(S.l);
    }
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b7f8f'); gr.addColorStop(0.55, '#0b4652'); gr.addColorStop(1, '#062a33');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 3; k++) {
      const x0 = ((t * 6 + k * W * 0.4) % (W * 1.4)) - W * 0.2;
      c.fillStyle = 'rgba(200,255,245,.06)'; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 16, 0); c.lineTo(x0 - 20, H); c.lineTo(x0 - 40, H); c.fill();
    }
    for (const k of S.kelp) for (let y = 0; y < k.h; y++) {
      const x = k.x + Math.round(Math.sin(t * 1.2 + k.ph + y * 0.12) * (y / k.h) * 3);
      c.fillStyle = y % 5 === 0 ? '#3fae6e' : '#2a8a57'; c.fillRect(x, H - 6 - y, 2, 1);
    }
    c.fillStyle = '#b99d62'; c.fillRect(0, H - 6, W, 6); c.fillStyle = '#d8c287'; c.fillRect(0, H - 6, W, 1);
    for (let x = 3; x < W; x += 9) { c.fillStyle = '#8e7744'; c.fillRect(x, H - 3, 1, 1); }
    const cx = W / 2 + Math.sin(t * 0.25) * W * 0.12, cy = H * 0.44, tight = 1 - a.hover * 0.35;
    for (const f of S.fish) {
      const ang = t * 0.9 * f.sp + f.o;
      const x = cx + Math.cos(ang) * W * 0.26 * f.rx * tight, y = cy + Math.sin(ang) * H * 0.2 * f.ry * tight + f.dy;
      const goingRight = -Math.sin(ang) >= 0;
      c.drawImage(goingRight ? S.r : S.l, Math.round(x - 4), Math.round(y - 3));
    }
    const oa = -t * 0.75 + 1.3, ox = cx + Math.cos(oa) * W * 0.2 * tight, oy = cy + Math.sin(oa) * H * 0.16 * tight;
    c.drawImage(Math.sin(oa) >= 0 ? S.gr : S.gl, Math.round(ox - 4), Math.round(oy - 3));
  },
  parallax(a, t) {
    const c = a.ctx, dpr = a.dpr, W = a.w, H = a.h, S = a.st;
    if (!S.init) { S.init = true; S.stars = Array.from({ length: 80 }, () => ({ x: R(), y: R(), s: R() * 1.3 + 0.3, ph: R() * TAU })); S.shoot = null; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = c.createRadialGradient(W * 0.68, H * 0.4, 10, W * 0.6, H * 0.5, W * 0.8); bg.addColorStop(0, '#1d1a5a'); bg.addColorStop(1, '#06051a');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const neb = c.createRadialGradient(W * 0.18, H * 0.3, 0, W * 0.18, H * 0.3, W * 0.45); neb.addColorStop(0, 'rgba(255,79,168,.22)'); neb.addColorStop(1, 'rgba(255,79,168,0)');
    c.fillStyle = neb; c.fillRect(0, 0, W, H);
    for (const s of S.stars) { c.globalAlpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + s.ph)); c.fillStyle = '#e8ecff'; c.fillRect(s.x * W - a.hover * 6 * s.s, s.y * H, s.s, s.s); }
    c.globalAlpha = 1;
    const px = W * 0.6, py = H * 0.54, r = Math.min(W, H) * 0.24, tilt = -0.32;
    const ma = t * 0.7, mx = px + Math.cos(ma) * r * 2.1, my = py + Math.sin(ma) * r * 0.5, behind = Math.sin(ma) < 0;
    const moon = () => { c.save(); c.shadowBlur = 14; c.shadowColor = '#ffb547'; c.fillStyle = '#ffd08a'; c.beginPath(); c.arc(mx, my, r * 0.13, 0, TAU); c.fill(); c.restore(); };
    const ring = (from, to, al) => { c.save(); c.translate(px, py); c.rotate(tilt); c.strokeStyle = `rgba(255,111,192,${al})`; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, r * 1.9, r * 0.48, 0, from, to); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = `rgba(255,255,255,${al * 0.5})`; c.beginPath(); c.ellipse(0, 0, r * 2.1, r * 0.56, 0, from, to); c.stroke(); c.restore(); };
    if (behind) moon();
    ring(Math.PI, TAU, 0.5);
    c.save(); c.shadowBlur = 40 + a.hover * 30; c.shadowColor = '#3a6ff0';
    const pg = c.createRadialGradient(px - r * 0.4, py - r * 0.45, r * 0.1, px, py, r); pg.addColorStop(0, '#c8f7ff'); pg.addColorStop(0.5, '#3a6ff0'); pg.addColorStop(1, '#120a3a');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); c.restore();
    c.save(); c.beginPath(); c.arc(px, py, r, 0, TAU); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)';
    for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(px, py - r * 0.5 + k * r * 0.32, r * 1.2, r * 0.06, -0.12, 0, TAU); c.fill(); }
    c.restore();
    ring(0, Math.PI, 0.9);
    if (!behind) moon();
    if (!S.shoot && R() < 0.006) S.shoot = { x: R() * W * 0.5, y: R() * H * 0.3, l: 1 };
    if (S.shoot) { const s = S.shoot; s.x += 7; s.y += 2.4; s.l -= 0.03; const gr = c.createLinearGradient(s.x, s.y, s.x - 50, s.y - 17); gr.addColorStop(0, `rgba(255,255,255,${s.l})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = gr; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - 50, s.y - 17); c.stroke(); if (s.l <= 0) S.shoot = null; }
  },
  bloom(a, t) {
    const c = a.ctx, dpr = a.dpr, W = a.w, H = a.h, S = a.st;
    if (!S.init) { S.init = true; S.pet = Array.from({ length: 10 }, () => ({ x: R() * W, y: R() * H, s: 3 + R() * 3, r: R() * TAU, v: 8 + R() * 10, c: ['#f4a7b9', '#f7c6d0', '#fffaf3', '#f9d2a8'][Math.floor(R() * 4)] })); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eef4e6'); bg.addColorStop(1, '#f6eee0'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const sun = c.createRadialGradient(W * 0.15, 0, 0, W * 0.15, 0, W * 0.6); sun.addColorStop(0, 'rgba(255,236,180,.8)'); sun.addColorStop(1, 'rgba(255,236,180,0)'); c.fillStyle = sun; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(31,59,45,.06)'; c.lineWidth = 1.5; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo((W * i) / 5, 0); c.lineTo((W * i) / 5, H); c.stroke(); }
    const F5 = [['#e5484d', '#f47c7f', 6, 'cup'], ['#fffdf6', '#f2b630', 12, 'ray'], ['#4a7fd4', '#2b4c96', 10, 'ray'], ['#f6bd35', '#5a3418', 16, 'ray'], ['#9b6bd3', '#c39cf0', 0, 'ball']];
    const shelfY = H - 22, active = Math.floor(t / 0.75) % 5, ap = (t / 0.75) % 1;
    c.fillStyle = '#b5845a'; c.fillRect(8, shelfY, W - 16, 9); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(8, shelfY, W - 16, 2);
    F5.forEach(([col, ctr, n, kind], i) => {
      const bx = (W * (i + 0.5)) / 5, potH = Math.min(30, H * 0.17), potW = potH * 1.05, stemH = H * 0.34 + (i % 2) * 8;
      const sway = Math.sin(t * 1.3 + i * 1.1) * 0.07, lit = i === active ? Math.sin(Math.min(1, ap * 1.6) * Math.PI) : 0;
      const hx = bx + Math.sin(sway) * stemH, hy = shelfY - potH - stemH * Math.cos(sway);
      c.strokeStyle = '#5d8c5a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, shelfY - potH + 2); c.quadraticCurveTo(bx, shelfY - potH - stemH * 0.5, hx, hy); c.stroke();
      c.fillStyle = '#7fae6c'; c.beginPath(); c.ellipse(bx + (i % 2 ? 7 : -7), shelfY - potH - stemH * 0.35, 8, 3.4, i % 2 ? -0.5 : 0.5, 0, TAU); c.fill();
      if (lit > 0) { const g2 = c.createRadialGradient(hx, hy, 0, hx, hy, 34); g2.addColorStop(0, F.rgba(kind === 'ray' && i === 1 ? '#ffd86b' : col, 0.55 * lit)); g2.addColorStop(1, F.rgba(col, 0)); c.fillStyle = g2; c.beginPath(); c.arc(hx, hy, 34, 0, TAU); c.fill(); }
      const sc = (Math.min(W / 5, 110) / 110) * (0.9 + lit * 0.35 + a.hover * 0.05);
      c.save(); c.translate(hx, hy); c.scale(sc, sc); c.rotate(sway * 2 - lit * 0.15);
      if (kind === 'cup') { c.fillStyle = col; c.beginPath(); c.moveTo(-14, -12); c.bezierCurveTo(-15, 8, -8, 16, 0, 16); c.bezierCurveTo(8, 16, 15, 8, 14, -12); c.bezierCurveTo(10, -6, 5, -6, 0, -15); c.bezierCurveTo(-5, -6, -10, -6, -14, -12); c.fill(); c.fillStyle = ctr; c.beginPath(); c.moveTo(-8, -6); c.bezierCurveTo(-7, -16, -2, -20, 0, -21); c.bezierCurveTo(2, -20, 7, -16, 8, -6); c.bezierCurveTo(6, 8, -6, 8, -8, -6); c.fill(); }
      else if (kind === 'ball') { c.fillStyle = '#8a5cc4'; c.beginPath(); c.arc(0, -2, 15, 0, TAU); c.fill(); for (let k = 0; k < 22; k++) { const rr = 13 * Math.sqrt((k + 0.5) / 22), aa = k * 2.4; c.fillStyle = k % 3 ? '#b48ae6' : '#cdb0f2'; c.beginPath(); c.arc(Math.cos(aa) * rr, -2 + Math.sin(aa) * rr, 2.2, 0, TAU); c.fill(); } }
      else {
        for (let k = 0; k < n; k++) { c.save(); c.rotate((k / n) * TAU + (i === 3 ? 0.1 : 0)); c.fillStyle = col; c.strokeStyle = i === 1 ? '#e2d4b6' : 'transparent'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -11, i === 2 ? 4.6 : 3.8, i === 3 ? 10 : 10.5, 0, 0, TAU); c.fill(); if (i === 1) c.stroke(); c.restore(); }
        c.fillStyle = ctr; c.beginPath(); c.arc(0, 0, i === 3 ? 8.5 : 6, 0, TAU); c.fill();
      }
      c.restore();
      c.fillStyle = '#c8643b'; c.beginPath(); c.moveTo(bx - potW / 2, shelfY - potH + 5); c.lineTo(bx + potW / 2, shelfY - potH + 5); c.lineTo(bx + potW * 0.38, shelfY); c.lineTo(bx - potW * 0.38, shelfY); c.fill();
      c.fillStyle = '#d9774c'; c.fillRect(bx - potW * 0.58, shelfY - potH, potW * 1.16, 7);
      c.fillStyle = F5[i][0] === '#fffdf6' ? '#f2b630' : col; c.globalAlpha = 0.85; c.fillRect(bx - potW * 0.4, shelfY - potH * 0.45, potW * 0.8, 3); c.globalAlpha = 1;
    });
    for (const p of S.pet) {
      p.y += p.v * 0.016; p.x += Math.sin(t + p.r) * 0.3; p.r += 0.02; if (p.y > H + 6) { p.y = -6; p.x = R() * W; }
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(t * 2 + p.r))); c.fillStyle = p.c; c.globalAlpha = 0.85;
      c.beginPath(); c.moveTo(0, -p.s); c.quadraticCurveTo(p.s, 0, 0, p.s); c.quadraticCurveTo(-p.s, 0, 0, -p.s); c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  },
  cipher(a, t) {
    const c = a.ctx, dpr = a.dpr, W = a.w, H = a.h, S = a.st;
    const GL = [['M8 1.6L14.8 14H1.2Z', '#39ff8f'], ['M8 .8L15.2 8L8 15.2L.8 8Z', '#4df0ff'], ['M8 1.2a6.8 6.8 0 1 1 0 13.6a6.8 6.8 0 1 1 0-13.6Zm0 3.7a3.1 3.1 0 1 0 0 6.2a3.1 3.1 0 1 0 0-6.2Z', '#ffb000'],
      ['M5.8 1.2h4.4v4.6h4.6v4.4h-4.6v4.6H5.8v-4.6H1.2V5.8h4.6Z', '#ff5fd2'], ['M1.6 1.6h12.8v12.8H1.6Zm3.2 3.2v6.4h6.4V4.8ZM6.8 6.8h2.4v2.4H6.8Z', '#e8fff0'], ['M8 .9l2.1 4.7 5.1.5-3.9 3.4 1.2 5L8 11.9l-4.5 2.6 1.2-5L.8 6.1l5.1-.5Z', '#ff7a4a']];
    if (!S.init) { S.init = true; S.paths = GL.map(([d]) => new Path2D(d)); S.cols = Array.from({ length: 40 }, () => ({ y: R() * 300, v: 20 + R() * 50 })); S.cycle = -1; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.7); bg.addColorStop(0, '#0a2a17'); bg.addColorStop(1, '#010603'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.font = '14px VT323, monospace';
    S.cols.forEach((col, i) => { const x = i * 16; if (x > W) return; col.y = (col.y + col.v * 0.016) % (H + 120); for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(57,255,143,${0.16 - k * 0.025})`; c.fillText('01A7F3C9E'[(i * 7 + k + Math.floor(col.y / 14)) % 9], x, col.y - k * 14); } });
    const P = 4.2, cyc = Math.floor(t / P), p = (t % P) / P;
    if (cyc !== S.cycle) { S.cycle = cyc; S.code = [0, 1, 2, 3, 4, 5].sort(() => R() - 0.5).slice(0, 4); }
    const box = Math.min(46, W / 7), gap = box * 0.28, total = box * 4 + gap * 3, x0 = (W - total) / 2, y0 = H / 2 - box / 2 - 8;
    for (let k = 0; k < 4; k++) {
      const x = x0 + k * (box + gap), locked = p > 0.18 + k * 0.13;
      c.strokeStyle = locked ? 'rgba(57,255,143,.9)' : 'rgba(57,255,143,.35)'; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y0 + 0.5, box, box);
      if (locked) { c.fillStyle = 'rgba(57,255,143,.08)'; c.fillRect(x, y0, box, box); }
      const gi = locked ? S.code[k] : Math.floor((t * 14 + k * 3) % 6);
      c.save(); c.translate(x + box * 0.2, y0 + box * 0.2); c.scale((box * 0.6) / 16, (box * 0.6) / 16); c.shadowBlur = locked ? 14 : 4; c.shadowColor = GL[gi][1];
      c.globalAlpha = locked ? 1 : 0.45; c.fillStyle = GL[gi][1]; c.fill(S.paths[gi], 'evenodd'); c.restore();
    }
    c.globalAlpha = 1;
    c.font = '22px VT323, monospace'; c.textAlign = 'center';
    const msg = p > 0.72 ? 'ACCESS GRANTED' : '> DECRYPTING' + '.'.repeat(1 + (Math.floor(t * 3) % 3));
    if (p <= 0.72 || Math.floor(t * 4) % 2 === 0 || p > 0.8) { c.fillStyle = p > 0.72 ? '#d8ffe6' : '#39ff8f'; c.shadowBlur = 10; c.shadowColor = '#39ff8f'; c.fillText(msg, W / 2, y0 + box + 30); c.shadowBlur = 0; }
    c.textAlign = 'start';
    c.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  },
};

/* ---------- animation loop: only visible cards ---------- */
const ro = new ResizeObserver((ents) => ents.forEach((e) => {
  const a = arts.find((x) => x.cv === e.target); if (!a) return;
  const r = e.contentRect, dpr = Math.min(2, devicePixelRatio || 1);
  a.w = r.width; a.h = r.height; a.dpr = dpr;
  if (a.px > 1) { a.cv.width = Math.ceil(r.width / a.px); a.cv.height = Math.ceil(r.height / a.px); }
  else { a.cv.width = Math.round(r.width * dpr); a.cv.height = Math.round(r.height * dpr); }
  a.st = {};
}));
const io = new IntersectionObserver((ents) => ents.forEach((e) => { const a = arts.find((x) => x.cv === e.target); if (a) a.visible = e.isIntersecting; }));
arts.forEach((a) => { ro.observe(a.cv); io.observe(a.cv); });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0 = performance.now();
function loop(now) {
  const t = (now - t0) / 1000;
  for (const a of arts) {
    if (!a.visible || !a.w) continue;
    a.hover += ((a.hv ? 1 : 0) - a.hover) * 0.08;
    a.draw(a, reduce ? 2 : t);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
setTint(DEFAULT_TINT);
})();
