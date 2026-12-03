/* =========================================================
   BLOOM — a greenhouse memory chain
   ========================================================= */
(function () {
'use strict';
const { h, $, $$, sleep } = F;
const ID = 'bloom', g = F.game(ID), START = 3, MAXLEN = 99, TAU = Math.PI * 2;

const FLOWERS = [
  { name: 'Tulip', halo: '#ff8a8d', band: '#e5484d', note: 523.25 },
  { name: 'Daisy', halo: '#ffd86b', band: '#f3ead2', note: 587.33 },
  { name: 'Cornflower', halo: '#7fb0ff', band: '#4a7fd4', note: 659.25 },
  { name: 'Sunflower', halo: '#ffcf4a', band: '#f2b630', note: 783.99 },
  { name: 'Allium', halo: '#c39cf0', band: '#9b6bd3', note: 880 },
];
const RANKS = [[0, 'Seedling', 'Every great garden starts with a single seed.'], [5, 'Sprout', 'Little green shoots of memory.'],
  [8, 'Bud', 'Something lovely is about to open.'], [11, 'Blossom', 'Your garden is in full colour.'],
  [14, 'Full Bloom', 'A greenhouse to be proud of.'], [18, 'Botanist', 'Encyclopaedic recall. The bees are impressed.']];
const rankOf = (n) => RANKS.reduce((best, r, i) => (n >= r[0] ? i : best), 0);
const PRAISE = ['Lovely!', 'Growing nicely.', 'Green fingers!', 'Beautiful.', 'The bees approve.', 'Perfectly pruned.', 'Blooming marvellous.', 'What a garden!'];

/* ---------- flower heads (centred on 50,48) ---------- */
const rot = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, (i * 360) / n)).join('');
const HEADS = [
  // tulip
  `<path d="M35 36C33 55 40 67 50 67C60 67 67 55 65 36C61 43 56 44 50 33C44 44 39 43 35 36Z" fill="#e5484d"/>
   <path d="M41 42C42 31 47 26 50 24C53 26 58 31 59 42C57 56 43 56 41 42Z" fill="#f47c7f"/>
   <path d="M50 30C47.5 42 47.5 55 50 66" stroke="#c4353b" stroke-width="1.2" fill="none" opacity=".45"/>
   <path d="M44 34C45 30 47 28 49 27" stroke="#fff" stroke-width="1.6" fill="none" opacity=".45" stroke-linecap="round"/>`,
  // daisy
  rot(14, (i, a) => `<ellipse cx="50" cy="33.5" rx="4.3" ry="12" fill="#fffdf6" stroke="#e6d8bc" stroke-width=".9" transform="rotate(${a} 50 48)"/>`) +
  `<circle cx="50" cy="48" r="7.6" fill="#f2b630"/><circle cx="48" cy="46" r="2.8" fill="#ffe08a"/>`,
  // cornflower
  rot(11, (i, a) => `<path d="M50 48L44.3 31L46.4 27.4L48.4 30.6L50 26.4L51.6 30.6L53.6 27.4L55.7 31Z" fill="${i % 2 ? '#5d93e6' : '#4a7fd4'}" transform="rotate(${a} 50 48)"/>`) +
  `<circle cx="50" cy="48" r="6.2" fill="#2b4c96"/>` + rot(6, (i, a) => `<circle cx="50" cy="44.6" r="1.1" fill="#9cc0ff" transform="rotate(${a} 50 48)"/>`),
  // sunflower
  rot(18, (i, a) => `<path d="M50 48C46.2 40 47 30 50 21.5C53 30 53.8 40 50 48Z" fill="#e2971c" transform="rotate(${a + 10} 50 48)"/>`) +
  rot(18, (i, a) => `<path d="M50 48C46.4 40 47.2 30.5 50 23C52.8 30.5 53.6 40 50 48Z" fill="#f6bd35" transform="rotate(${a} 50 48)"/>`) +
  `<circle cx="50" cy="48" r="10.5" fill="#6b4226"/><circle cx="50" cy="48" r="7" fill="#4a2c17"/>` + rot(10, (i, a) => `<circle cx="50" cy="40.4" r="1" fill="#a06c3c" transform="rotate(${a} 50 48)"/>`),
  // allium
  `<circle cx="50" cy="46" r="17.5" fill="#8a5cc4"/>` +
  Array.from({ length: 30 }, (_, i) => { const r = 15.5 * Math.sqrt((i + 0.5) / 30), a = i * 2.39996; return `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(46 + Math.sin(a) * r).toFixed(1)}" r="2.5" fill="${i % 3 ? '#b48ae6' : '#cdb0f2'}"/>`; }).join('') +
  `<circle cx="44" cy="39" r="7" fill="#fff" opacity=".13"/>`,
];
const POT = (band) => `<g class="potbody"><path d="M23 124L77 124L71 166Q70 169 67 169L33 169Q30 169 29 166Z" fill="#c8643b"/>
  <path d="M60 124L77 124L71 166Q70 169 67 169L57 169Z" fill="#000" opacity=".09"/>
  <rect x="26.5" y="138" width="47" height="5" rx="2.5" fill="${band}" opacity=".9"/>
  <rect x="18" y="113" width="64" height="14" rx="4" fill="#d9774c"/><rect x="20" y="114" width="60" height="3.5" rx="1.75" fill="#fff" opacity=".2"/>
  <ellipse cx="50" cy="115.5" rx="27" ry="3" fill="#5a3b28"/></g>`;
let uid = 0;
// The plant is built from parts so it can bend over when it wilts and grow back from a seed:
//   .plant > .sl (stem + leaves, mirrored for odd pots) and .hw (head, placed on the stem tip).
// At rest every part sits exactly where the original single drawing had it.
function plantSVG(fi) {
  const f = FLOWERS[fi], id = 'bh' + uid++, flip = fi % 2 ? -1 : 1;
  const leaf = (side, y, d, fill) => `<g class="lf ${side}" data-y="${y}"><g class="lg" style="transform-origin:50px ${y}px"><path d="${d}" fill="${fill}"/></g></g>`;
  const leafL = leaf('l', 98 - fi, `M50 ${98 - fi}C40 ${96 - fi} 33 ${88 - fi} 31 ${79 - fi}C42 ${80 - fi} 48 ${88 - fi} 50 ${98 - fi}Z`, '#7fae6c');
  const leafR = leaf('r', 86 + fi, `M50 ${86 + fi}C60 ${84 + fi} 67 ${76 + fi} 69 ${68 + fi}C58 ${69 + fi} 52 ${77 + fi} 50 ${86 + fi}Z`, '#8dbb78');
  return `<svg viewBox="0 0 100 172" aria-hidden="true" data-flip="${flip}"><defs><radialGradient id="${id}"><stop offset="0" stop-color="${f.halo}" stop-opacity=".95"/><stop offset=".55" stop-color="${f.halo}" stop-opacity=".35"/><stop offset="1" stop-color="${f.halo}" stop-opacity="0"/></radialGradient></defs>
    <circle class="halo" cx="50" cy="48" r="36" fill="url(#${id})"/>
    ${POT(f.band)}
    <g class="plant"><g class="sl" transform="${flip < 0 ? 'translate(100 0) scale(-1 1)' : ''}"><path class="stem" pathLength="1" d="${stemD(0)}" stroke="#5d8c5a" stroke-width="3.4" fill="none" stroke-linecap="round"/>${leafL}${leafR}</g>
    <g class="hw"><g class="hg"><g class="head">${HEADS[fi]}</g></g></g></g></svg>`;
}

/* ---------- wilting: the stem arcs over and the head hangs down ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const STEM_REST = [[50, 116], [48.5, 98], [51.5, 80], [50, 60]], STEM_WILT = [[50, 116], [49, 93], [56, 64], [72, 76]];
const stemPts = (b) => STEM_REST.map((p, i) => [lerp(p[0], STEM_WILT[i][0], b), lerp(p[1], STEM_WILT[i][1], b)]);
const stemD = (b) => { const [p0, p1, p2, p3] = stemPts(b).map((p) => p.map((v) => +v.toFixed(2))); return `M${p0}C${p1} ${p2} ${p3}`; };
function bez(P, s) { const u = 1 - s; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * s * P[1][k] + 3 * u * s * s * P[2][k] + s * s * s * P[3][k]); }
function bezTan(P, s) { const u = 1 - s; return [0, 1].map((k) => 3 * u * u * (P[1][k] - P[0][k]) + 6 * u * s * (P[2][k] - P[1][k]) + 3 * s * s * (P[3][k] - P[2][k])); }
const angOf = (t) => (Math.atan2(t[0], -t[1]) * 180) / Math.PI; // 0° = pointing straight up
function setBend(svg, b) {
  if (!svg) return;
  const flip = +svg.dataset.flip || 1, P = stemPts(b), P0 = STEM_REST;
  svg.querySelector('.stem').setAttribute('d', stemD(b));
  // head rides on the tip, turning with the stem, plus a little extra droop
  const tip = P[3], turn = angOf(bezTan(P, 1)) - angOf(bezTan(P0, 1)) + 16 * b;
  const hx = flip < 0 ? 100 - tip[0] : tip[0];
  svg.querySelector('.hw').setAttribute('transform', `translate(${hx.toFixed(2)} ${tip[1].toFixed(2)}) rotate(${(flip * turn).toFixed(2)}) translate(-50 -60)`);
  // leaves follow their attachment point down the stem and flop downwards
  svg.querySelectorAll('.lf').forEach((lf) => {
    const y = +lf.dataset.y, s = (116 - y) / 56, o = bez(P0, s), n = bez(P, s);
    const a = angOf(bezTan(P, s)) - angOf(bezTan(P0, s)) + (lf.classList.contains('l') ? -24 : 24) * b;
    lf.setAttribute('transform', `translate(${(n[0] - o[0]).toFixed(2)} ${(n[1] - o[1]).toFixed(2)}) rotate(${a.toFixed(2)} ${o[0].toFixed(2)} ${o[1].toFixed(2)})`);
  });
}
// animate the bend; eases out with a small bounce, like a heavy head flopping over
function bendTo(svg, to, dur = 760) {
  const from = +(svg.dataset.bend || 0); svg.dataset.bend = to;
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
      setBend(svg, from + (to - from) * (to > from ? e : k));
      if (k < 1 && svg.isConnected) requestAnimationFrame(step); else { setBend(svg, to); res(); }
    };
    requestAnimationFrame(step);
  });
}

/* ---------- sound: soft marimba ---------- */
const sfx = {
  note(fi, d = 0.6) { const f = FLOWERS[fi].note; F.sound.tone({ f, d, type: 'sine', v: 0.11, attack: 0.003 }); F.sound.tone({ f: f * 4, d: 0.07, type: 'sine', v: 0.022, attack: 0.002 }); F.sound.tone({ f: f * 2, d: d * 0.45, type: 'triangle', v: 0.018 }); },
  wrong() { F.sound.tone({ f: 220, d: 0.42, type: 'triangle', v: 0.07, slide: -70 }); F.sound.tone({ f: 233, d: 0.42, type: 'triangle', v: 0.05, slide: -70 }); },
  wind() { [0, 1, 2, 3, 4].forEach((i) => F.sound.tone({ f: 380 + i * 110, d: 1.3, type: 'sine', v: 0.014, slide: -240, delay: i * 0.13, attack: 0.25 })); },
  round() { [0, 2, 4].forEach((fi, i) => setTimeout(() => sfx.note(fi, 0.4), i * 90)); },
};

/* ---------- kicker: small hand-lettered pink caps above the big headings ----------
   Letters rise in one by one when they come into view, then keep a gentle hand-drawn "boil"
   (an SVG noise filter whose seed is re-rolled a few times a second). */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
(function boilFilter() {
  const box = document.createElement('div');
  box.innerHTML = '<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0"><filter id="bl-boil" x="-4%" y="-30%" width="108%" height="160%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
  document.body.append(box.firstChild);
  if (REDUCED) return;
  const turb = $('#bl-boil feTurbulence'), disp = $('#bl-boil feDisplacementMap');
  setInterval(() => { if (document.hidden) return; turb.setAttribute('seed', 1 + Math.floor(Math.random() * 997)); disp.setAttribute('scale', (2 + Math.random() * 0.9).toFixed(2)); }, 115);
})();
const kickIO = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); kickIO.unobserve(e.target); } }), { threshold: 0.4 }) : null;
function setKicker(el, text) {
  if (!el || el.dataset.t === text) return;
  el.dataset.t = text; el.innerHTML = '';
  el.append(h('span', { class: 'sr' }, text));
  [...text].forEach((ch, i) => el.append(h('span', { class: 'ch', 'aria-hidden': 'true', style: { animationDelay: (i * 0.028).toFixed(3) + 's' } }, ch === ' ' ? ' ' : ch)));
  el.classList.remove('in');
  if (REDUCED || !kickIO) { el.classList.add('in'); return; }
  if (el.isConnected) { void el.offsetWidth; } kickIO.unobserve(el); kickIO.observe(el);
  clearTimeout(el._fb); el._fb = setTimeout(() => el.classList.add('in'), 2500); // never leave it invisible
}
const kicker = (text, cls = '') => { const el = h('div', { class: 'kicker ' + cls }); setKicker(el, text); return el; };

let sid = 0;
const seedSVG = () => { const id = 'sg' + sid++; return `<svg viewBox="0 0 30 30" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><ellipse cx="15" cy="17" rx="8" ry="10" fill="#a8743f"/><ellipse cx="15" cy="17" rx="8" ry="10" fill="url(#${id})"/><path d="M15 7C15 4 17 2 20 2C20 5 18 7 15 7Z" fill="#7fae6c"/><path d="M12 12C11 15 11 19 12 22" stroke="#fff" stroke-width="1.6" fill="none" opacity=".35" stroke-linecap="round"/></svg>`; };

/* =========================================================
   Background: drifting petals in a sunny greenhouse
   ========================================================= */
class Petals {
  constructor() {
    this.cv = $('#petals'); this.ctx = this.cv.getContext('2d'); this.gust = 0; this.t = 0;
    addEventListener('resize', () => this.resize());
    addEventListener('bloom:gust', () => (this.gust = 1.8));
    this.resize(); this.last = performance.now();
    const loop = (now) => { this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1); this.dpr = dpr; this.W = innerWidth; this.H = innerHeight;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    const n = F.clamp(Math.round((this.W * this.H) / 38000), 14, 50);
    this.items = Array.from({ length: n }, () => this.spawn(true));
    const st = document.createElement('canvas'); st.width = this.cv.width; st.height = this.cv.height;
    const x = st.getContext('2d'), W = this.W, H = this.H; x.scale(dpr, dpr);
    const sun = x.createRadialGradient(W * 0.14, -H * 0.06, 0, W * 0.14, -H * 0.06, Math.max(W, H) * 0.75);
    sun.addColorStop(0, 'rgba(255,238,190,.75)'); sun.addColorStop(1, 'rgba(255,238,190,0)'); x.fillStyle = sun; x.fillRect(0, 0, W, H);
    const rose = x.createRadialGradient(W * 0.95, H * 1.05, 0, W * 0.95, H * 1.05, Math.max(W, H) * 0.55);
    rose.addColorStop(0, 'rgba(240,160,175,.22)'); rose.addColorStop(1, 'rgba(240,160,175,0)'); x.fillStyle = rose; x.fillRect(0, 0, W, H);
    this.drawGlasshouse(x, W, H);
    this.st = st;
    this.baskets = W >= 1100 ? [[0.045, 0.2, 0], [0.955, 0.15, 1]].map(([fx, fl, k]) => this.basket(fx * W, fl * H, k)) : [];
    this.beams = [[0.04, 0.22], [0.2, 0.15], [0.38, 0.2]].map(([fx, fw], i) => ({ x: fx * W, w: fw * W, ph: i * 2.1 }));
    this.motes = Array.from({ length: Math.round(F.clamp(W / 40, 10, 30)) }, () => ({ x: Math.random() * W * 0.7, y: Math.random() * H, r: 0.8 + Math.random() * 1.6, ph: Math.random() * TAU, v: 4 + Math.random() * 8 }));
  }
  /* a Victorian glasshouse: white-painted iron arch, glazing bars, glass sheen, tiled floor, ferns */
  drawGlasshouse(x, W, H) {
    const cx = W / 2, spring = H * 0.44, floorY = H * 0.86, rx = W * 0.47, ry = Math.min(H * 0.4, W * 0.42), left = cx - rx, right = cx + rx;
    const archY = (px) => spring - ry * Math.sqrt(Math.max(0, 1 - ((px - cx) / rx) ** 2));
    // glass sheen: soft diagonal streaks across the panes
    x.save(); x.beginPath(); x.ellipse(cx, spring, rx, ry, 0, Math.PI, TAU); x.lineTo(right, floorY); x.lineTo(left, floorY); x.closePath(); x.clip();
    for (let i = 0; i < 7; i++) {
      const sx = W * (0.05 + i * 0.16), g2 = x.createLinearGradient(sx, 0, sx + 90, 0);
      g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, `rgba(255,255,255,${i % 2 ? 0.1 : 0.16})`); g2.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g2; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + 50 + (i % 3) * 20, 0); x.lineTo(sx - H * 0.45 + 60, H); x.lineTo(sx - H * 0.45, H); x.closePath(); x.fill();
    }
    x.restore();
    const iron = (draw, w) => { x.lineCap = 'round'; x.strokeStyle = 'rgba(31,59,45,.06)'; x.lineWidth = w + 2; x.save(); x.translate(1.5, 2); draw(); x.restore(); x.strokeStyle = 'rgba(255,255,255,.62)'; x.lineWidth = w; draw(); };
    const archPath = (inset) => () => { x.beginPath(); x.ellipse(cx, spring, rx - inset, ry - inset, 0, Math.PI, TAU); x.stroke(); };
    iron(archPath(0), 4); iron(archPath(16), 2);
    // ribs between the two arch lines, like a palm-house fanlight
    iron(() => { x.beginPath(); for (let a = Math.PI * 1.04; a < TAU - 0.03; a += Math.PI / 22) { x.moveTo(cx + Math.cos(a) * (rx - 16), spring + Math.sin(a) * (ry - 16)); x.lineTo(cx + Math.cos(a) * rx, spring + Math.sin(a) * ry); } x.stroke(); }, 1.5);
    // vertical glazing bars up to the roof line, and horizontal transoms
    const cols = Math.max(6, Math.round(W / 150));
    iron(() => { x.beginPath(); for (let i = 0; i <= cols; i++) { const px = left + ((right - left) * i) / cols, top = i === 0 || i === cols ? spring : archY(px) + 16; x.moveTo(px, top); x.lineTo(px, floorY); } x.stroke(); }, 2.5);
    iron(() => { x.beginPath(); [spring, spring + (floorY - spring) * 0.52].forEach((y) => { x.moveTo(left, y); x.lineTo(right, y); }); x.stroke(); }, 2);
    // a ridge finial
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(cx, spring - ry - 7, 5, 0, TAU); x.fill();
    // terracotta + cream tiled floor in soft perspective
    x.save();
    const tiles = document.createElement('canvas'); tiles.width = Math.ceil(W); tiles.height = Math.ceil(H - floorY) + 2; const tx = tiles.getContext('2d');
    const rows = 7, vpx = cx, depth = H - floorY;
    for (let r = 0; r < rows; r++) {
      const y0 = (depth * (r / rows) ** 1.6), y1 = (depth * ((r + 1) / rows) ** 1.6), sc0 = 0.35 + 0.65 * (r / rows), sc1 = 0.35 + 0.65 * ((r + 1) / rows);
      for (let c = -14; c < 14; c++) {
        tx.fillStyle = (r + c) % 2 ? 'rgba(200,100,59,.16)' : 'rgba(255,250,240,.32)';
        tx.beginPath(); tx.moveTo(vpx + c * 90 * sc0, y0); tx.lineTo(vpx + (c + 1) * 90 * sc0, y0); tx.lineTo(vpx + (c + 1) * 90 * sc1, y1); tx.lineTo(vpx + c * 90 * sc1, y1); tx.closePath(); tx.fill();
      }
    }
    tx.globalCompositeOperation = 'destination-in'; const fade = tx.createLinearGradient(0, 0, 0, depth); fade.addColorStop(0, 'rgba(0,0,0,.2)'); fade.addColorStop(1, 'rgba(0,0,0,1)'); tx.fillStyle = fade; tx.fillRect(0, 0, tiles.width, tiles.height);
    x.drawImage(tiles, 0, floorY); x.restore();
    x.strokeStyle = 'rgba(31,59,45,.08)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, floorY); x.lineTo(W, floorY); x.stroke();
    // big soft ferns and a monstera in the corners
    const frond = (bx, by, ang, len, col) => {
      x.save(); x.translate(bx, by); x.rotate(ang); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.1, -len * 0.5, len * 0.32, -len); x.stroke();
      for (let k = 1; k < 13; k++) {
        const t = k / 13, px = len * 0.32 * t * t + len * 0.1 * 2 * t * (1 - t) * 0.5, py = -len * t, l = len * 0.2 * (1 - t * 0.75);
        [-1, 1].forEach((s) => { x.beginPath(); x.ellipse(px + s * l * 0.5, py + l * 0.12, l * 0.52, l * 0.15, s * 0.5, 0, TAU); x.fill(); });
      }
      x.restore();
    };
    const fern = (bx, by, s, dir) => [-0.75, -0.4, -0.1, 0.2, 0.55].forEach((a, i) => frond(bx, by, dir * a, (150 + (i % 2) * 40) * s, `rgba(${i % 2 ? '93,140,90' : '127,174,108'},.2)`));
    const sF = F.clamp(W / 1200, 0.55, 1.15);
    fern(W * 0.03, H + 10, sF, 1); fern(W * 0.97, H + 10, sF * 0.9, -1);
    const leafM = (bx, by, r, a) => { x.save(); x.translate(bx, by); x.rotate(a); x.fillStyle = 'rgba(93,140,90,.17)'; x.beginPath(); x.ellipse(0, -r, r * 0.62, r, 0, 0, TAU); x.fill();
      x.globalCompositeOperation = 'destination-out'; for (let k = -2; k <= 2; k++) { if (!k) continue; x.beginPath(); x.ellipse(Math.sign(k) * r * 0.45, -r + k * r * 0.3, r * 0.3, r * 0.05, Math.sign(k) * 0.4, 0, TAU); x.fill(); } x.restore(); };
    leafM(W * 0.9, H * 0.98, 70 * sF, 0.5); leafM(W * 0.84, H * 1.02, 58 * sF, -0.2);
  }
  /* a terracotta hanging basket with trailing ivy, pre-drawn; it sways from its hook */
  basket(hx, drop, k) {
    const c = document.createElement('canvas'), Wd = 150, Hd = drop + 170, dpr = this.dpr; c.width = Wd * dpr; c.height = Hd * dpr;
    const x = c.getContext('2d'); x.scale(dpr, dpr); const mx = Wd / 2, py = drop;
    x.strokeStyle = 'rgba(140,110,80,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(mx, 0); x.lineTo(mx - 26, py); x.moveTo(mx, 0); x.lineTo(mx + 26, py); x.moveTo(mx, 0); x.lineTo(mx, py); x.stroke();
    const vine = (sx, len, sw, col) => {
      x.strokeStyle = 'rgba(93,140,90,.55)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(sx, py + 8);
      const pts = []; for (let t = 0; t <= 1.001; t += 0.1) { const vx = sx + Math.sin(t * 5 + sw) * 7 * t, vy = py + 8 + t * len; x.lineTo(vx, vy); pts.push([vx, vy, t]); } x.stroke();
      pts.slice(1).forEach(([vx, vy, t], i) => { x.fillStyle = col; x.save(); x.translate(vx, vy); x.rotate((i % 2 ? 1 : -1) * 0.9); x.beginPath(); x.ellipse((i % 2 ? 1 : -1) * 4, 0, 5.5 - t * 2, 3.4 - t, 0, 0, TAU); x.fill(); x.restore(); });
    };
    [[-22, 120, 0, '#8dbb78'], [-8, 150, 1.4, '#7fae6c'], [8, 105, 2.6, '#9cc58a'], [21, 135, 3.3, '#7fae6c']].forEach(([dx, len, sw, col]) => vine(mx + dx, len * (k ? 0.85 : 1), sw, col));
    x.fillStyle = '#cf7a52'; x.beginPath(); x.moveTo(mx - 30, py); x.lineTo(mx + 30, py); x.quadraticCurveTo(mx + 28, py + 26, mx, py + 28); x.quadraticCurveTo(mx - 28, py + 26, mx - 30, py); x.fill();
    x.fillStyle = '#dd8a60'; x.fillRect(mx - 32, py - 3, 64, 7);
    x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(mx - 30, py - 2, 60, 2);
    [[-16, -6], [-4, -12], [10, -8], [20, -3]].forEach(([dx, dy], i) => { x.fillStyle = i % 2 ? '#8dbb78' : '#7fae6c'; x.beginPath(); x.ellipse(mx + dx, py + dy, 8, 4.5, i * 0.7 - 1, 0, TAU); x.fill(); });
    x.fillStyle = '#f4a7b9'; [[-10, -10], [14, -10]].forEach(([dx, dy]) => { x.beginPath(); x.arc(mx + dx, py + dy, 3.2, 0, TAU); x.fill(); });
    return { c, hx, Wd, Hd, ph: k * 1.7 };
  }
  spawn(any) {
    const R = Math.random;
    return { x: R() * this.W, y: any ? R() * this.H : -20 - R() * 40, s: 5 + R() * 7, z: 0.55 + R() * 0.8, rot: R() * TAU, vr: (R() - 0.5) * 1.8, ph: R() * TAU, flip: R() * TAU,
      c: R() < 0.13 ? '#9cc58a' : ['#f4a7b9', '#f7c6d0', '#fffaf3', '#f9d2a8', '#eba0b6', '#f6b8c4'][Math.floor(R() * 6)], leaf: false };
  }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const { ctx, W, H, dpr } = this;
    this.gust = Math.max(0, this.gust - dt);
    const gv = this.gust > 0 ? Math.sin((this.gust / 1.8) * Math.PI) * 420 : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.cv.width, this.cv.height); ctx.drawImage(this.st, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // sunbeams slanting through the glass, slowly breathing
    for (const b of this.beams) {
      const a = 0.07 + 0.05 * Math.sin(this.t * 0.35 + b.ph), sl = H * 0.55;
      const gr = ctx.createLinearGradient(b.x, 0, b.x + sl * 0.6, H); gr.addColorStop(0, `rgba(255,246,215,${a * 2})`); gr.addColorStop(0.7, `rgba(255,246,215,${a * 0.5})`); gr.addColorStop(1, 'rgba(255,246,215,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(b.x, 0); ctx.lineTo(b.x + b.w, 0); ctx.lineTo(b.x + b.w + sl, H); ctx.lineTo(b.x + sl, H); ctx.closePath(); ctx.fill();
    }
    // dust motes drifting in the light
    ctx.fillStyle = '#fff8e6';
    for (const m of this.motes) {
      m.y -= m.v * dt; m.x += Math.sin(this.t * 0.5 + m.ph) * 6 * dt + gv * 0.05 * dt;
      if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W * 0.7; }
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.t * 1.3 + m.ph); ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // hanging baskets sway (harder when a breeze blows through)
    for (const k of this.baskets) {
      const sw = Math.sin(this.t * 0.8 + k.ph) * 0.035 + (gv / 420) * 0.12;
      ctx.save(); ctx.translate(k.hx, 0); ctx.rotate(sw); ctx.drawImage(k.c, -k.Wd / 2, 0, k.Wd, k.Hd); ctx.restore();
    }
    for (let i = 0; i < this.items.length; i++) {
      let p = this.items[i];
      p.y += (14 + p.s * 2) * p.z * dt; p.x += (Math.sin(this.t * 0.7 + p.ph) * 16 + gv) * p.z * dt;
      p.rot += (p.vr + gv * 0.004) * dt; p.flip += dt * 1.7;
      if (p.y > H + 24 || p.x > W + 40) { p = this.items[i] = this.spawn(false); if (gv > 50) { p.x = -20; p.y = Math.random() * H * 0.8; } }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.flip)));
      ctx.globalAlpha = 0.85; ctx.fillStyle = p.c; const s = p.s;
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.95, -s * 0.15, 0, s); ctx.quadraticCurveTo(-s * 0.95, -s * 0.15, 0, -s); ctx.fill();
      ctx.globalAlpha = 0.25; ctx.strokeStyle = '#c98a96'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.7); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

/* =========================================================
   Seeded run: sequence, starting layout, breezes
   ========================================================= */
let seq, layout0, breezes;
function genRun(seed) {
  const r = F.rng(`bloom:${seed}`);
  seq = [];
  for (let i = 0; i < MAXLEN; i++) { let f; do { f = r.int(0, 4); } while (i >= 2 && seq[i - 1] === f && seq[i - 2] === f); seq.push(f); }
  layout0 = r.shuffle([0, 1, 2, 3, 4]);
  breezes = {};
  for (let L = 6; L < MAXLEN; L += 3) { const s = r.shuffle([0, 1, 2, 3, 4]); breezes[L] = L < 12 ? [[s[0], s[1]]] : [[s[0], s[1]], [s[2], s[3]]]; }
}
const isBreeze = (L) => !!breezes[L];
function layoutFor(L) { const lay = layout0.slice(); for (let b = 6; b <= L; b += 3) for (const [a, c] of breezes[b]) [lay[a], lay[c]] = [lay[c], lay[a]]; return lay; }
const gapFor = (L) => Math.max(300, 620 - (L - START) * 20);

/* =========================================================
   Game
   ========================================================= */
new Petals();
F.chrome(ID, { onHelp: showHelp, onStats: () => F.showStats(ID, { fmtScore: (v) => String(Math.round(v * 10) / 10) }), crt: false });
const main = $('#main');
main.append(F.gameHeader(ID, { upper: false }));
$('.ghead', main).prepend(kicker(F.isDaily ? 'the daily glasshouse' : 'the endless glasshouse', 'head'));
const stage = h('div', { class: 'stage' });
main.append(stage);

let S, P = {}, pots = [], lay = [], phase = 'idle', idx = 0, token = 0, notice = null;
const fresh = (seed) => ({ seed, L: START, chain: 0, seedUsed: false, retryAt: 0, lastBreeze: 0, hist: [] });
function save(inRound) { if (F.isDaily && phase !== 'done') F.progress.set(ID, { ...S, inRound }); }

function boot() {
  if (F.isDaily) {
    const done = F.stats.daily(ID);
    if (done && done.state) { S = done.state; genRun(S.seed); renderResults(true); return; }
    S = fresh(F.seed);
    const prog = F.progress.get(ID);
    if (prog) {
      Object.assign(S, prog); delete S.inRound; genRun(S.seed);
      if (prog.inRound) {
        if (!S.seedUsed) { S.seedUsed = true; S.retryAt = S.L; notice = 'You left mid-round, so your spare seed has been planted.'; save(false); }
        else { S.hist.push('x'); finish(); return; }
      }
    }
  } else S = fresh(F.params.get('seed') || F.seed);
  genRun(S.seed);
  renderIntro();
}

/* ---------- intro ---------- */
function renderIntro() {
  document.body.classList.remove('playing'); stage.innerHTML = '';
  const resume = F.isDaily && (S.L > START || S.seedUsed);
  const row = h('div', { class: 'bl-row' }, [0, 1, 2, 3, 4].map((fi) => h('div', { class: 'pot', html: plantSVG(fi), style: { '--dl': -fi * 0.8 + 's' } })));
  const go = h('button', { class: 'btn big', onclick: start }, resume ? `Continue at chain ${S.L}` : 'Start growing');
  stage.append(h('div', { class: 'narrow', style: { width: 'min(760px,100%)' } },
    h('div', { class: 'panel accent bl-intro rise d1' },
      kicker(F.isDaily ? `Day #${F.dayNumber()} · today’s garden` : 'Unlimited garden'),
      h('h2', { class: 'bl-h' }, 'Watch the flowers bloom, then play the sequence back.'),
      h('div', { class: 'bl-window' }, row, h('div', { class: 'sill' })),
      h('div', { class: 'bl-steps' },
        h('div', { class: 'rise d2' }, h('i', {}, 'one'), h('b', {}, 'Watch'), h('span', {}, `The garden plays a sequence of blooms. It starts with ${START}.`)),
        h('div', { class: 'rise d3' }, h('i', {}, 'two'), h('b', {}, 'Echo'), h('span', {}, 'Tap the pots — or press 1–5 — in the same order. Each round adds a flower.')),
        h('div', { class: 'rise d4' }, h('i', {}, 'three'), h('b', {}, 'Weather it'), h('span', {}, 'From round 6, every third round a breeze swaps the pots. Follow the flowers, not the spots.'))),
      h('p', { class: 'hint center', style: { marginTop: '18px' } }, notice || 'You have one spare seed: your first mistake lets you retry that round.'),
      h('div', { class: 'btn-row', style: { marginTop: '12px' } }, go))));
  setTimeout(() => go.focus({ preventScroll: true }), 80);
  // gentle demo: flowers bloom in turn
  const demo = $$('.pot', row); let k = 0;
  const tick = () => { if (!row.isConnected) return; demo.forEach((p) => p.classList.remove('lit')); demo[k % 5].classList.add('lit'); k++; setTimeout(tick, 650); };
  setTimeout(tick, 700);
}

/* ---------- play ---------- */
function buildPlay() {
  document.body.classList.add('playing'); stage.innerHTML = '';
  scrollTo({ top: 0, behavior: 'instant' });
  const st = F.stats.get(ID);
  P.chain = h('div', { class: 'val' }, String(S.chain));
  P.best = h('div', { class: 'val' }, String(F.isDaily ? st.best : st.u.best));
  P.seedIcon = h('span', { class: 'ic', html: seedSVG() });
  P.seed = h('div', { class: 'seedbox' + (S.seedUsed ? ' used' : ''), title: 'One spare seed: retry a round once' }, P.seedIcon, h('span', { class: 'lbl' }, 'Spare seed'));
  P.kick = kicker(' ', 'play');
  P.msg = h('div', { class: 'msg' }, ' ');
  P.dots = h('div', { class: 'dots' });
  P.wind = h('div', { class: 'wind' });
  P.board = h('div', { class: 'board locked' });
  lay = (isBreeze(S.L) && S.lastBreeze !== S.L) ? layoutFor(S.L - 1) : layoutFor(S.L);
  pots = FLOWERS.map((f, fi) => {
    const b = h('button', { class: 'pot', 'aria-label': f.name, html: plantSVG(fi), style: { left: lay.indexOf(fi) * 20 + '%', '--dl': -fi * 0.9 + 's' } });
    b.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); onPick(fi); } });
    b.addEventListener('click', (e) => { if (e.detail === 0) onPick(fi); });
    return b;
  });
  P.board.append(...pots);
  P.gh = h('div', { class: 'panel greenhouse' }, P.wind, h('div', { class: 'gh-roof', 'aria-hidden': 'true', html: ROOF }), h('div', { class: 'gh-ivy', 'aria-hidden': 'true', html: IVY }), P.seed,
    h('div', { class: 'say', 'aria-live': 'polite' }, P.kick, P.msg, P.dots),
    P.board, h('div', { class: 'shelf' }),
    h('div', { class: 'keys', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((n, i) => h('span', { style: { left: i * 20 + '%' } }, h('kbd', {}, n)))));
  stage.append(h('div', { class: 'play rise' },
    h('div', { class: 'bl-hud' },
      h('div', { class: 'hud-box' }, h('div', { class: 'eyebrow' }, 'Chain'), P.chain),
      h('div', { class: 'hud-box r' }, h('div', { class: 'eyebrow' }, F.isDaily ? 'Best day' : 'Best ∞'), P.best)),
    P.gh));
}
/* glasshouse roof arches over the five bays, and a trail of ivy from the frame */
const ROOF = `<svg viewBox="0 0 500 64" preserveAspectRatio="none">${[0, 1, 2, 3, 4].map((i) => { const a = i * 100; return `<path d="M${a} 64V36Q${a} 4 ${a + 50} 3Q${a + 100} 4 ${a + 100} 36V64" fill="url(#bl-pane)" stroke="rgba(255,255,255,.95)" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M${a + 50} 3V64M${a + 6} 40H${a + 94}" stroke="rgba(255,255,255,.75)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`; }).join('')}
  <defs><linearGradient id="bl-pane" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs></svg>`;
const IVY = `<svg viewBox="0 0 60 170">${(() => { let s = '<path d="M14 0C20 30 6 60 16 92C24 118 12 140 18 168" fill="none" stroke="#6f9d63" stroke-width="1.6"/>';
  [[15, 14, -1], [13, 34, 1], [10, 52, -1], [14, 72, 1], [19, 92, -1], [19, 112, 1], [14, 130, -1], [16, 150, 1]].forEach(([x, y, d], i) => {
    s += `<path d="M${x} ${y}c${d * 4} -7 ${d * 13} -6 ${d * 14} 1c${-d * 3} 7 ${-d * 10} 7 ${-d * 14} -1z" fill="${i % 2 ? '#8dbb78' : '#7fae6c'}"/>`; });
  return s; })()}</svg>`;
function say(text) { P.msg.textContent = text; P.msg.classList.remove('pop'); void P.msg.offsetWidth; P.msg.classList.add('pop'); }
function setDots(n, bad = -1) {
  if (P.dots.children.length !== S.L) { P.dots.innerHTML = ''; for (let i = 0; i < S.L; i++) P.dots.append(h('i')); }
  [...P.dots.children].forEach((d, i) => { d.classList.toggle('on', i < n); d.classList.toggle('bad', i === bad); });
}
function light(fi, dur, burst = true) {
  const p = pots[fi]; if (!p) return;
  p.classList.add('lit'); sfx.note(fi);
  clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove('lit'), dur);
  if (burst) {
    const r = p.querySelector('svg').getBoundingClientRect();
    F.fx.burst(r.left + r.width / 2, r.top + r.height * (48 / 172), { n: 9, colors: [FLOWERS[fi].halo, '#ffffff', '#ffe39a'], speed: 3.4, g: 0.06, size: 4, life: 0.8 });
  }
}

function start() { F.sound.blip(); buildPlay(); nextRound(); }
async function nextRound() {
  const my = ++token;
  if (S.L >= MAXLEN) { finish(); return; }
  if (isBreeze(S.L) && S.lastBreeze !== S.L) { await breeze(S.L); if (my !== token) return; S.lastBreeze = S.L; }
  save(true);
  phase = 'watch'; P.board.classList.add('locked');
  setKicker(P.kick, S.retryAt === S.L ? 'second chance' : `round ${S.L - START + 1} · ${S.L} blooms`);
  say(S.retryAt === S.L ? 'Watch again closely…' : S.L === START ? 'Watch the garden…' : `Round ${S.L - START + 1} · watch…`);
  setDots(0);
  await sleep(800); if (my !== token) return;
  const gap = gapFor(S.L);
  for (let i = 0; i < S.L; i++) { light(seq[i], gap * 0.62, false); await sleep(gap); if (my !== token) return; }
  phase = 'input'; idx = 0; P.board.classList.remove('locked');
  say('Your turn');
}
function onPick(fi) {
  if (phase !== 'input') return;
  light(fi, 230);
  if (fi === seq[idx]) { idx++; setDots(idx); if (idx === S.L) roundDone(); }
  else mistake(fi);
}
async function roundDone() {
  phase = 'celebrate'; P.board.classList.add('locked'); const my = ++token;
  S.hist.push(S.retryAt === S.L ? 'rt' : isBreeze(S.L) ? 'bz' : 'ok');
  S.chain = S.L; S.L++; save(false);
  P.chain.textContent = String(S.chain); P.chain.classList.remove('bump'); void P.chain.offsetWidth; P.chain.classList.add('bump');
  setKicker(P.kick, `chain of ${S.chain}`);
  say(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
  await sleep(260); if (my !== token) return;
  sfx.round();
  lay.forEach((fi, slot) => setTimeout(() => { pots[fi].classList.add('lit'); setTimeout(() => pots[fi].classList.remove('lit'), 260); }, slot * 70));
  await sleep(1000); if (my !== token) return;
  nextRound();
}
async function mistake(fi) {
  phase = 'fail'; P.board.classList.add('locked'); const my = ++token;
  sfx.wrong();
  const want = seq[idx];
  // the whole flower wilts: colour drains and the stem bends over until the head hangs down
  pots[fi].classList.add('wilt'); bendTo(pots[fi].querySelector('svg'), 1); pots[want].classList.add('hint');
  setDots(idx, idx);
  P.board.classList.add('shake'); setTimeout(() => P.board.classList.remove('shake'), 450);
  if (!S.seedUsed) {
    S.seedUsed = true; S.retryAt = S.L; save(false);
    setKicker(P.kick, 'spare seed');
    say(`Not quite — that was the ${FLOWERS[want].name.toLowerCase()}. Planting your spare seed…`);
    await sleep(1500); if (my !== token) return;
    pots[want].classList.remove('hint');
    if (!(await replant(fi, my))) return;
    nextRound();
  } else {
    S.hist.push('x');
    setKicker(P.kick, 'garden resting');
    say(`It was the ${FLOWERS[want].name.toLowerCase()}. Your garden rests.`);
    await sleep(2000); if (my !== token) return;
    finish();
  }
}
/* spare seed: the wilted plant fades away, a seed drops into the empty pot, and the same flower regrows */
async function replant(fi, my) {
  const pot = pots[fi], svg = pot.querySelector('svg'), plant = svg.querySelector('.plant');
  plant.classList.add('gone');
  await sleep(650); if (my !== token) return false;
  P.seed.classList.add('used');
  await flySeed(pot); if (my !== token) return false;
  pot.classList.remove('wilt'); svg.dataset.bend = 0; setBend(svg, 0);
  pot.classList.add('sprout'); plant.classList.remove('gone');
  await sleep(800); if (my !== token) return false;
  light(fi, 560); // it opens with its own note
  await sleep(560); pot.classList.remove('sprout');
  await sleep(260);
  return my === token;
}
async function flySeed(pot) {
  const gr = P.gh.getBoundingClientRect(), ic = P.seedIcon.getBoundingClientRect();
  const sr = pot.querySelector('svg').getBoundingClientRect(), k = sr.width / 100, SZ = 26;
  const soil = sr.top + 115.5 * k - gr.top, x1 = sr.left + 50 * k - gr.left - SZ / 2, y1 = soil - 46 * k - SZ / 2;
  const x0 = ic.left + ic.width / 2 - gr.left - SZ / 2, y0 = ic.top + ic.height / 2 - gr.top - SZ / 2;
  // everything below the soil line is clipped, so the seed visibly sinks into the pot and vanishes
  const clip = h('div', { class: 'seedclip', style: { height: soil + 'px' } }), seed = h('div', { class: 'flyseed', html: seedSVG() });
  clip.append(seed); P.gh.append(clip);
  const arc = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return { transform: `translate(${lerp(x0, x1, t)}px,${lerp(y0, y1, t) - Math.sin(t * Math.PI) * 40}px) rotate(${t * 300}deg) scale(${1 + Math.sin(t * Math.PI) * 0.18})` }; });
  // never let the game wait forever on an animation (e.g. if the browser pauses animations)
  const play = (frames, opts) => { const a = seed.animate(frames, { fill: 'forwards', ...opts }); return Promise.race([a.finished.catch(() => {}), sleep(opts.duration + 400)]); };
  await play(arc, { duration: 780, easing: 'cubic-bezier(.35,.1,.35,1)' });
  await play([{ transform: `translate(${x1}px,${y1}px) rotate(300deg)` }, { offset: 0.3, transform: `translate(${x1}px,${y1 + 6}px) rotate(360deg)` }, { transform: `translate(${x1}px,${soil + 4}px) rotate(360deg)` }],
    { duration: 440, easing: 'cubic-bezier(.55,0,.85,.45)' });
  F.fx.burst(gr.left + x1 + SZ / 2, gr.top + soil, { n: 10, colors: ['#5a3b28', '#7a5236', '#a8743f'], speed: 2.2, g: 0.12, size: 3, life: 0.6 });
  F.sound.tone({ f: 150, d: 0.12, type: 'sine', v: 0.07 });
  clip.remove();
}
async function breeze(L) {
  phase = 'breeze'; P.board.classList.add('locked');
  setKicker(P.kick, 'breeze incoming');
  say('A breeze drifts through the greenhouse…');
  sfx.wind(); dispatchEvent(new CustomEvent('bloom:gust'));
  P.board.classList.add('windy'); P.gh.classList.add('windy');
  for (let i = 0; i < 7; i++) P.wind.append(h('i', { style: { top: 12 + Math.random() * 70 + '%', animationDelay: i * 0.12 + 's', width: 25 + Math.random() * 25 + '%' } }));
  await sleep(650);
  const next = layoutFor(L);
  const moves = FLOWERS.map((f, fi) => {
    const from = lay.indexOf(fi) * 20, to = next.indexOf(fi) * 20;
    if (from === to) return null;
    pots[fi].style.left = to + '%';
    return pots[fi].animate([{ left: from + '%', transform: 'translateY(0) rotate(0)' }, { offset: 0.5, transform: 'translateY(-16%) rotate(-8deg)' }, { left: to + '%', transform: 'translateY(0) rotate(0)' }],
      { duration: 1050, easing: 'cubic-bezier(.45,.05,.35,1)' }).finished;
  }).filter(Boolean);
  lay = next;
  await Promise.all(moves);
  F.sound.tone({ f: 140, d: 0.16, type: 'sine', v: 0.08 });
  P.board.classList.remove('windy'); P.gh.classList.remove('windy'); P.wind.innerHTML = '';
  say('The pots have moved — follow the flowers!');
  await sleep(1300);
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 5 && phase === 'input') { e.preventDefault(); onPick(lay[n - 1]); }
});

/* ---------- results ---------- */
function finish() {
  phase = 'done'; ++token;
  if (F.isDaily) F.stats.recordDaily(ID, { score: S.chain, label: `Chain ${S.chain}`, state: S });
  else F.stats.recordUnlimited(ID, S.chain);
  renderResults(false);
}
function growArt(stageN) {
  const B = 165, stem = (d, delay = 0) => `<path class="stem" d="${d}" style="animation-delay:${0.2 + delay}s"/>`;
  const leaf = (x, y, dir, delay, s = 1) => `<g class="pop" style="animation-delay:${delay}s"><ellipse cx="${x + dir * 11 * s}" cy="${y}" rx="${12 * s}" ry="${5.2 * s}" fill="${dir < 0 ? '#7fae6c' : '#8dbb78'}" transform="rotate(${dir * -28} ${x + dir * 11 * s} ${y})"/></g>`;
  const head = (fi, x, y, s, delay) => `<g class="pop" style="animation-delay:${delay}s"><g transform="translate(${x - 50 * s} ${y - 48 * s}) scale(${s})">${HEADS[fi]}</g></g>`;
  let art = '';
  if (stageN === 0) art = stem(`M110 ${B}C110 ${B - 10} 111 ${B - 20} 110 ${B - 28}`) + leaf(110, B - 30, -1, 0.9, 0.8) + leaf(110, B - 30, 1, 1, 0.8);
  else if (stageN === 1) art = stem(`M110 ${B}C107 ${B - 30} 113 ${B - 55} 110 ${B - 80}`) + leaf(109, B - 25, -1, 0.7) + leaf(111, B - 45, 1, 0.85) + leaf(110, B - 66, -1, 1, 0.9) + leaf(110, B - 80, 1, 1.15, 0.7);
  else if (stageN === 2) art = stem(`M110 ${B}C107 ${B - 35} 113 ${B - 70} 110 ${B - 96}`) + leaf(109, B - 28, -1, 0.7) + leaf(111, B - 52, 1, 0.85) +
    `<g class="pop" style="animation-delay:1.2s"><path d="M110 ${B - 124}C100 ${B - 114} 101 ${B - 100} 110 ${B - 95}C119 ${B - 100} 120 ${B - 114} 110 ${B - 124}Z" fill="#ee8fa5"/><path d="M103 ${B - 100}C106 ${B - 96} 114 ${B - 96} 117 ${B - 100}L110 ${B - 93}Z" fill="#7fae6c"/></g>`;
  else if (stageN === 3) art = stem(`M110 ${B}C107 ${B - 35} 113 ${B - 70} 110 ${B - 96}`) + leaf(109, B - 28, -1, 0.7) + leaf(111, B - 55, 1, 0.85) + head(0, 110, B - 106, 1.15, 1.2);
  else if (stageN === 4) art = stem(`M110 ${B}C108 ${B - 40} 112 ${B - 80} 110 ${B - 104}`) + stem(`M108 ${B}C100 ${B - 30} 80 ${B - 52} 66 ${B - 74}`, 0.15) + stem(`M112 ${B}C122 ${B - 30} 140 ${B - 52} 154 ${B - 72}`, 0.3) +
    leaf(109, B - 30, -1, 0.8) + leaf(111, B - 52, 1, 0.9) + head(1, 66, B - 82, 0.92, 1.25) + head(0, 110, B - 114, 1, 1.4) + head(3, 154, B - 80, 0.92, 1.55);
  else {
    const tips = [[46, B - 66], [74, B - 104], [110, B - 122], [146, B - 104], [174, B - 66]], kinds = [4, 2, 0, 3, 1];
    art = tips.map(([x, y], i) => stem(`M110 ${B}C110 ${B - 40} ${x + (110 - x) * 0.25} ${y + 30} ${x} ${y + 8}`, i * 0.1)).join('') + leaf(109, B - 26, -1, 0.8) + leaf(111, B - 40, 1, 0.9) +
      tips.map(([x, y], i) => head(kinds[i], x, y, 0.78, 1.2 + i * 0.12)).join('') +
      `<g class="pop" style="animation-delay:2s"><path d="M182 40c-6-8-14-6-12 2 2 6 10 4 12-2zm0 0c6-8 14-6 12 2-2 6-10 4-12-2z" fill="#f4a7b9"/><path d="M182 36v10" stroke="#1f3b2d" stroke-width="1.4"/></g>`;
  }
  return `<svg class="grow" viewBox="0 0 220 220" aria-hidden="true"><ellipse cx="110" cy="214" rx="56" ry="5" fill="rgba(70,50,20,.14)"/>${art}<g transform="translate(60 50)">${POT('#e0607e')}</g></svg>`;
}
function shareText(rname) {
  const head = F.isDaily ? `${g.emoji} Bloom #${F.dayNumber()}` : `${g.emoji} Bloom ∞ seed ${S.seed}`;
  const em = { ok: '🌱', bz: '🍃', rt: '🌰', x: '🥀' };
  const marks = S.hist.map((x) => em[x]); const lines = [];
  for (let i = 0; i < marks.length; i += 10) lines.push(marks.slice(i, i + 10).join(''));
  const url = F.siteUrl();
  return `${head} — chain ${S.chain} · ${rname}\n${lines.join('\n')}${url ? '\n' + url : ''}`;
}
function renderResults(already) {
  document.body.classList.remove('playing'); stage.innerHTML = ''; pots = [];
  const n = S.chain, ri = rankOf(n), [, rname, flavor] = RANKS[ri];
  const numEl = h('span', {}, already ? String(n) : '0');
  const bz = S.hist.filter((x) => x === 'bz').length;
  const tile = (v, l) => h('div', {}, h('b', {}, v), h('span', {}, l));
  const trail = h('div', { class: 'bl-trail' }, S.hist.map((x, i) => h('i', { class: { bz: 'bz', rt: 'rt', x: 'x' }[x] || '', style: { animationDelay: (already ? 0 : 0.9) + i * 0.05 + 's' },
    title: x === 'x' ? 'Wilted' : `Chain ${START + i}` }, x === 'x' ? '×' : String(START + i))));
  const again = F.isDaily ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'Keep growing ∞')
    : h('button', { class: 'btn ghost', onclick: () => { S = fresh(F.newSeed()); F.setSeed(S.seed); genRun(S.seed); start(); } }, 'New garden');
  stage.append(h('div', { class: 'narrow' },
    h('div', { class: 'panel accent bl-res rise' },
      kicker(F.isDaily ? `Day #${F.dayNumber()} · ${already ? 'already in the journal' : 'garden journal'}` : `Unlimited · seed ${S.seed}`),
      h('div', { html: growArt(ri) }),
      h('div', { class: 'bl-big' }, numEl, h('small', {}, n === 1 ? 'flower in your chain' : 'flowers in your chain')),
      h('div', { class: 'bl-rank' }, rname),
      h('p', { class: 'muted', style: { margin: '4px 0 0' } }, flavor),
      h('div', { class: 'bl-tiles' }, tile(String(n), 'Longest chain'), tile(String(bz), bz === 1 ? 'Breeze weathered' : 'Breezes weathered'), tile(S.seedUsed ? 'Used' : 'Saved', 'Spare seed')),
      trail,
      h('div', { class: 'bl-legend' }, h('em', { style: { background: '#5d8c5a' } }), 'grown', h('em', { style: { background: '#7fb3c9' } }), 'after a breeze', h('em', { style: { background: '#f2c14e' } }), 'retried', h('em', { style: { background: '#b9473c' } }), 'wilted'),
      h('div', { class: 'btn-row', style: { marginTop: '24px' } }, h('button', { class: 'btn', onclick: () => F.share(shareText(rname)) }, 'Share garden'), again),
      F.isDaily ? h('div', { style: { marginTop: '18px' } }, F.nextTide('garden')) : null),
    F.moreGames(ID)));
  if (!already) {
    F.countUp(numEl, n, { dur: 900, onTick: () => F.sound.tick() }).then(() => {
      const r = numEl.getBoundingClientRect();
      F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 18 + ri * 6, colors: ['#e0607e', '#f4a7b9', '#f2c14e', '#8dbb78', '#ffffff'], speed: 6, g: 0.12, size: 5 });
      ri >= 3 ? F.sound.great() : F.sound.good();
    });
  }
  scrollTo({ top: 0, behavior: 'smooth' });
}

function showHelp() {
  F.modal({ title: 'How to play', body: h('div', {},
    h('ul', { class: 'rules' },
      h('li', {}, h('b', {}, 'Watch. '), `The flowers bloom one after another. The first round has ${START}.`),
      h('li', {}, h('b', {}, 'Echo. '), 'Tap the same flowers in the same order (or press 1–5 for the pot positions). Each round adds one more flower.'),
      h('li', {}, h('b', {}, 'Breezes. '), 'Before rounds 6, 9, 12 and so on, a breeze swaps some pots around. The sequence follows the flowers, not the positions.'),
      h('li', {}, h('b', {}, 'Spare seed. '), 'Your first mistake is forgiven: the round replays once. The second mistake ends your garden.')),
    h('h4', {}, 'Ranks'),
    h('p', {}, RANKS.map((r) => `${r[1]} ${r[0]}+`).join(' · ')),
    h('h4', {}, 'Daily & unlimited'),
    h('p', {}, 'Everyone grows the same garden each day, and it resets every 24 hours at 12am GMT. Leaving mid-round counts as a mistake. Unlimited mode grows fresh gardens forever.')) });
}

boot();
})();
