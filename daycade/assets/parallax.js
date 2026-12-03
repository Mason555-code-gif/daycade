/* =========================================================
   PARALLAX — five deep-space perception tests
   ========================================================= */
(function () {
'use strict';
const { h, $, $$, sleep, clamp } = F;
const ID = 'parallax', g = F.game(ID), COUNT = 5, MAX = 500;
const TAU = Math.PI * 2;

const sfx = {
  scan() { F.sound.tone({ f: 260, d: 0.55, type: 'sine', v: 0.06, slide: 1100 }); F.sound.tone({ f: 520, d: 0.4, type: 'triangle', v: 0.02, slide: 900, delay: 0.05 }); },
  lock() { F.sound.tone({ f: 660, d: 0.07, type: 'square', v: 0.035 }); F.sound.tone({ f: 990, d: 0.12, type: 'square', v: 0.035, delay: 0.07 }); },
  launch() { F.sound.tone({ f: 90, d: 0.7, type: 'sawtooth', v: 0.035, slide: 260 }); F.sound.tone({ f: 1400, d: 0.25, type: 'sine', v: 0.03, slide: -600 }); },
  tap() { F.sound.tone({ f: 1760, d: 0.06, type: 'sine', v: 0.06 }); },
  chime(s) { const base = s >= 90 ? [784, 988, 1175, 1568] : s >= 60 ? [659, 784, 988] : s >= 30 ? [523, 587] : [330, 262]; base.forEach((f, i) => F.sound.tone({ f, d: 0.3, type: 'sine', v: 0.06, delay: i * 0.07 })); },
};

/* =========================================================
   Background: layered starfield with mouse parallax + nebulae,
   plus a few faint deep-sky objects (galaxies, a pulsar, a blazar, drifting asteroids)
   ========================================================= */
function galaxySprite(size) {
  const R0 = Math.random, cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d'), c0 = size / 2, R = size * 0.46;
  const core = x.createRadialGradient(c0, c0, 0, c0, c0, R * 0.55);
  core.addColorStop(0, 'rgba(255,242,220,.95)'); core.addColorStop(0.18, 'rgba(255,220,180,.45)'); core.addColorStop(1, 'rgba(255,200,170,0)');
  x.fillStyle = core; x.fillRect(0, 0, size, size);
  x.globalCompositeOperation = 'lighter';
  const arms = R0() < 0.7 ? 2 : 3, twist = 2.2 + R0() * 1.2;
  const dot = (px, py, s, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill(); };
  for (let pass = 0; pass < 2; pass++) {
    const n = pass === 0 ? 260 : 2400;
    for (let i = 0; i < n; i++) {
      const t = Math.pow(R0(), 0.75), arm = Math.floor(R0() * arms);
      const th = arm * (TAU / arms) + t * twist * Math.PI + (R0() - 0.5) * 0.7 * (1 - t * 0.5);
      const rr = t * R + (R0() - 0.5) * 6, px = c0 + Math.cos(th) * rr, py = c0 + Math.sin(th) * rr;
      if (pass === 0) { dot(px, py, 5 + R0() * 7, `rgba(150,170,255,${0.035 * (1 - t * 0.7)})`); continue; }
      const hii = R0() < 0.035;
      const col = hii ? 'rgba(255,125,195,.6)' : t < 0.22 ? 'rgba(255,228,195,.4)' : `rgba(${150 + Math.floor(R0() * 50)},${180 + Math.floor(R0() * 30)},255,${(0.2 + R0() * 0.32) * (1 - t * 0.6)})`;
      dot(px, py, hii ? 0.8 + R0() * 0.9 : 0.35 + R0() * 0.75, col);
    }
  }
  return cv;
}
function makeRock(W, H, init) {
  const R = Math.random, big = R() < 0.3, size = big ? 6 + R() * 7 : 2.2 + R() * 3.5, n = 8 + Math.floor(R() * 5);
  const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + (R() - 0.5) * 0.3, rr = size * (0.68 + R() * 0.45); return [Math.cos(a) * rr, Math.sin(a) * rr]; });
  const craters = big ? Array.from({ length: 2 + Math.floor(R() * 3) }, () => [(R() - 0.5) * size * 0.9, (R() - 0.5) * size * 0.8, size * (0.1 + R() * 0.14)]) : [];
  const dir = R() < 0.5 ? 1 : -1;
  return { pts, craters, size, dir, x: init ? R() * W : dir > 0 ? -30 : W + 30, y: R() * H, vx: dir * (3 + R() * 9), vy: (R() - 0.5) * 3,
    rot: R() * TAU, vr: (R() - 0.5) * 0.5, z: 0.35 + R() * 0.8, warm: R() < 0.4 };
}
class SpaceBG {
  constructor() {
    this.cv = $('#space'); this.ctx = this.cv.getContext('2d');
    this.mx = 0; this.my = 0; this.ox = 0; this.oy = 0; this.t = 0; this.shoot = null;
    addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5; });
    addEventListener('resize', () => this.resize());
    const R = Math.random;
    // faint deep-sky objects, kept toward the edges so they never compete with the UI
    this.gal = [
      { img: galaxySprite(260), fx: 0.1, fy: 0.22, size: 0.24, squash: 0.42, dir: -0.5 + R() * 0.3, rot: R() * TAU, spin: 0.01, a: 0.5, z: 0.12 },
      { img: galaxySprite(200), fx: 0.9, fy: 0.6, size: 0.15, squash: 0.62, dir: 0.4 + R() * 0.4, rot: R() * TAU, spin: -0.014, a: 0.42, z: 0.18 },
    ];
    this.ell = { fx: 0.8, fy: 0.13, size: 0.03, dir: R() * Math.PI, a: 0.4, z: 0.1 };
    this.pulsar = { fx: 0.94, fy: 0.3, w: 2.4, axis: R() * TAU, z: 0.3 };
    this.blazar = { fx: 0.06, fy: 0.72, ang: -1.1 + R() * 0.5, z: 0.22, b: 1, bt: 1 };
    this.resize();
    this.rocks = Array.from({ length: 7 }, () => makeRock(this.W, this.H, true));
    this.last = performance.now();
    const loop = (now) => { this.step(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.dpr = dpr; this.W = innerWidth; this.H = innerHeight;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    const R = Math.random, area = this.W * this.H;
    this.layers = [0.15, 0.4, 0.9].map((z, li) => Array.from({ length: Math.round(area / [2600, 5200, 14000][li]) }, () => ({
      x: R() * this.W, y: R() * this.H, s: (0.35 + R() * 0.8) * (0.6 + z), a: 0.3 + R() * 0.7, ph: R() * TAU, z,
      c: R() < 0.12 ? '#ffd7a8' : R() < 0.25 ? '#b9cbff' : '#ffffff' })));
    // nebula + planet painted once
    const neb = document.createElement('canvas'); neb.width = Math.round(this.W * 0.6); neb.height = Math.round(this.H * 0.6);
    const n = neb.getContext('2d'), sw = neb.width, sh = neb.height;
    const blob = (x, y, r, c, a) => { const gr = n.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, F.rgba(c, a)); gr.addColorStop(1, F.rgba(c, 0)); n.fillStyle = gr; n.fillRect(0, 0, sw, sh); };
    blob(sw * 0.18, sh * 0.25, sw * 0.45, '#5b2bd6', 0.32);
    blob(sw * 0.3, sh * 0.35, sw * 0.25, '#ff3d9a', 0.16);
    blob(sw * 0.85, sh * 0.15, sw * 0.35, '#1f7bff', 0.22);
    blob(sw * 0.7, sh * 0.85, sw * 0.4, '#7a1fd6', 0.2);
    blob(sw * 0.5, sh * 0.55, sw * 0.6, '#0b1f5c', 0.25);
    this.neb = neb;
  }
  step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const { ctx, W, H, dpr } = this;
    this.ox += (this.mx * 60 - this.ox) * Math.min(1, dt * 2.5);
    this.oy += (this.my * 40 - this.oy) * Math.min(1, dt * 2.5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.neb, -40 - this.ox * 0.3, -30 - this.oy * 0.3, W + 80, H + 60);
    this.drawGalaxies();
    // distant planet, bottom-right
    const px = W * 0.92 - this.ox * 0.5, py = H * 1.08 - this.oy * 0.5, pr = Math.min(W, H) * 0.42;
    const atm = ctx.createRadialGradient(px, py, pr * 0.9, px, py, pr * 1.18);
    atm.addColorStop(0, 'rgba(90,140,255,.35)'); atm.addColorStop(1, 'rgba(90,140,255,0)');
    ctx.fillStyle = atm; ctx.beginPath(); ctx.arc(px, py, pr * 1.2, 0, TAU); ctx.fill();
    const pg = ctx.createRadialGradient(px - pr * 0.5, py - pr * 0.6, pr * 0.1, px, py, pr);
    pg.addColorStop(0, '#3c4fa8'); pg.addColorStop(0.55, '#141a4a'); pg.addColorStop(1, '#05061a');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(150,190,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, pr, Math.PI * 1.05, Math.PI * 1.62); ctx.stroke();
    // stars
    for (const L of this.layers) for (const s of L) {
      s.x -= dt * 3 * s.z; if (s.x < -10) s.x += W + 20;
      const x = ((s.x - this.ox * s.z) % (W + 20) + W + 20) % (W + 20) - 10, y = s.y - this.oy * s.z;
      const tw = 0.65 + 0.35 * Math.sin(this.t * (1 + s.z * 2) + s.ph);
      ctx.globalAlpha = s.a * tw; ctx.fillStyle = s.c;
      if (s.s > 1.1) { ctx.beginPath(); ctx.arc(x, y, s.s, 0, TAU); ctx.fill(); }
      else ctx.fillRect(x, y, s.s * 1.6, s.s * 1.6);
    }
    ctx.globalAlpha = 1;
    // shooting star
    if (!this.shoot && Math.random() < dt * 0.12) this.shoot = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, vx: 700 + Math.random() * 400, vy: 220 + Math.random() * 160, life: 0.9 };
    if (this.shoot) {
      const s = this.shoot; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const gr = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.12, s.y - s.vy * 0.12);
      gr.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = gr; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12); ctx.stroke();
      if (s.life <= 0) this.shoot = null;
    }
    this.drawPulsar(); this.drawBlazar(dt); this.drawRocks(dt);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  drawGalaxies() {
    const { ctx, W, H } = this, m = Math.min(W, H);
    for (const g of this.gal) {
      const D = Math.max(110, m * g.size);
      ctx.save(); ctx.globalAlpha = g.a; ctx.globalCompositeOperation = 'lighter';
      ctx.translate(W * g.fx - this.ox * g.z, H * g.fy - this.oy * g.z); ctx.rotate(g.dir); ctx.scale(1, g.squash); ctx.rotate(g.rot + this.t * g.spin);
      ctx.drawImage(g.img, -D / 2, -D / 2, D, D); ctx.restore();
    }
    // a small elliptical galaxy: just a soft, warm smudge
    const e = this.ell, ex = W * e.fx - this.ox * e.z, ey = H * e.fy - this.oy * e.z, er = Math.max(14, m * e.size);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(e.dir); ctx.scale(1, 0.55);
    const eg = ctx.createRadialGradient(0, 0, 0, 0, 0, er); eg.addColorStop(0, 'rgba(255,236,210,.42)'); eg.addColorStop(0.3, 'rgba(255,214,180,.14)'); eg.addColorStop(1, 'rgba(255,200,170,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, 0, er, 0, TAU); ctx.fill(); ctx.restore();
  }
  drawPulsar() {
    const { ctx, W, H } = this, p = this.pulsar;
    const px = W * p.fx - this.ox * p.z, py = H * p.fy - this.oy * p.z, ph = this.t * p.w;
    const facing = Math.abs(Math.cos(ph)), sweep = p.axis + Math.sin(ph) * 0.75, flash = Math.pow(facing, 16);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(130,170,255,.07)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, 20, 9, p.axis + 1.2, 0, TAU); ctx.stroke();
    for (const back of [0, Math.PI]) {
      const a = sweep + back, L = 40 + 46 * (1 - facing);
      const gr = ctx.createLinearGradient(px, py, px + Math.cos(a) * L, py + Math.sin(a) * L);
      gr.addColorStop(0, 'rgba(175,210,255,.32)'); gr.addColorStop(1, 'rgba(175,210,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a - 0.08) * L, py + Math.sin(a - 0.08) * L); ctx.lineTo(px + Math.cos(a + 0.08) * L, py + Math.sin(a + 0.08) * L); ctx.closePath(); ctx.fill();
    }
    const gr = ctx.createRadialGradient(px, py, 0, px, py, 5 + flash * 13);
    gr.addColorStop(0, `rgba(225,238,255,${0.55 + flash * 0.45})`); gr.addColorStop(1, 'rgba(160,200,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, 5 + flash * 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 1.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  drawBlazar(dt) {
    const { ctx, W, H } = this, b = this.blazar;
    if (Math.random() < dt * 0.9) b.bt = 0.6 + Math.random() * 0.9;            // random flares
    b.b += (b.bt - b.b) * Math.min(1, dt * 2.2);
    const bx = W * b.fx - this.ox * b.z, by = H * b.fy - this.oy * b.z, L = 74, a = b.ang;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const host = ctx.createRadialGradient(bx, by, 0, bx, by, 26); host.addColorStop(0, 'rgba(255,226,200,.16)'); host.addColorStop(1, 'rgba(255,210,190,0)');
    ctx.fillStyle = host; ctx.beginPath(); ctx.arc(bx, by, 26, 0, TAU); ctx.fill();
    const jet = (len, wid, al) => {
      const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len, nx = -Math.sin(a), ny = Math.cos(a);
      const gr = ctx.createLinearGradient(bx, by, ex, ey); gr.addColorStop(0, `rgba(165,170,255,${al})`); gr.addColorStop(1, 'rgba(120,110,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx + nx * wid, by + ny * wid); ctx.lineTo(ex + nx * 0.6, ey + ny * 0.6); ctx.lineTo(ex - nx * 0.6, ey - ny * 0.6); ctx.lineTo(bx - nx * wid, by - ny * wid); ctx.closePath(); ctx.fill();
    };
    jet(L, 2.4, 0.42 * b.b); jet(-L * 0.35, 1.6, 0.16 * b.b);
    for (let k = 0; k < 3; k++) {                                                    // knots racing out along the jet
      const f = (this.t * 0.11 + k / 3) % 1, kx = bx + Math.cos(a) * L * f, ky = by + Math.sin(a) * L * f;
      ctx.fillStyle = `rgba(200,205,255,${0.5 * (1 - f) * b.b})`; ctx.beginPath(); ctx.arc(kx, ky, 1.4, 0, TAU); ctx.fill();
    }
    const cr = 4 + 6 * b.b, core = ctx.createRadialGradient(bx, by, 0, bx, by, cr);
    core.addColorStop(0, 'rgba(235,240,255,.95)'); core.addColorStop(0.4, `rgba(170,190,255,${0.4 * b.b})`); core.addColorStop(1, 'rgba(150,160,255,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(bx, by, cr, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(210,220,255,${0.16 * b.b})`; ctx.lineWidth = 0.8; ctx.beginPath();
    ctx.moveTo(bx - 11 * b.b, by); ctx.lineTo(bx + 11 * b.b, by); ctx.moveTo(bx, by - 11 * b.b); ctx.lineTo(bx, by + 11 * b.b); ctx.stroke();
    ctx.restore();
  }
  drawRocks(dt) {
    const { ctx, W, H } = this;
    this.rocks = this.rocks.map((k) => {
      k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vr * dt;
      if (k.x < -60 || k.x > W + 60 || k.y < -60 || k.y > H + 60) return makeRock(W, H, false);
      const x = k.x - this.ox * k.z, y = k.y - this.oy * k.z, cs = Math.cos(k.rot), sn = Math.sin(k.rot), s = k.size;
      const pts = k.pts.map(([px, py]) => [x + px * cs - py * sn, y + px * sn + py * cs]);
      ctx.save(); ctx.globalAlpha = 0.78;
      ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
      const lit = ctx.createLinearGradient(x - s, y - s, x + s * 0.9, y + s * 0.9);          // lit from the upper left
      lit.addColorStop(0, k.warm ? '#a89482' : '#9a93ab'); lit.addColorStop(0.45, k.warm ? '#5a4a40' : '#4b4560'); lit.addColorStop(1, '#0d0b14');
      ctx.fillStyle = lit; ctx.fill();
      ctx.clip();
      for (const [cx0, cy0, cr] of k.craters) {
        const cx = x + cx0 * cs - cy0 * sn, cy = y + cx0 * sn + cy0 * cs;
        ctx.fillStyle = 'rgba(8,6,14,.45)'; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(220,210,235,.25)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(cx, cy, cr, 0.1, 1.9); ctx.stroke();
      }
      ctx.restore();
      return k;
    });
  }
}

/* =========================================================
   Viewscreen drawing helpers (logical 400 × 400)
   ========================================================= */
let vs, c, vsScale = 1;
function bgStars(r) { return Array.from({ length: 90 }, () => ({ x: r.float(0, 400), y: r.float(0, 400), s: r.float(0.3, 1.1), a: r.float(0.2, 0.7), ph: r.float(0, TAU) })); }
function vsBase(t, stars) {
  const gr = c.createRadialGradient(200, 200, 10, 200, 200, 300);
  gr.addColorStop(0, '#0f1238'); gr.addColorStop(0.6, '#070822'); gr.addColorStop(1, '#020208');
  c.fillStyle = gr; c.fillRect(0, 0, 400, 400);
  const hz = c.createRadialGradient(110, 90, 0, 110, 90, 220); hz.addColorStop(0, 'rgba(139,92,255,.16)'); hz.addColorStop(1, 'rgba(139,92,255,0)');
  c.fillStyle = hz; c.fillRect(0, 0, 400, 400);
  if (stars) for (const s of stars) { c.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 1.5 + s.ph)); c.fillStyle = '#dfe6ff'; c.fillRect(s.x, s.y, s.s, s.s); }
  c.globalAlpha = 1;
}
function vsHUD(t) {
  c.save();
  c.strokeStyle = 'rgba(57,231,255,.7)'; c.lineWidth = 2;
  const k = 22, m = 12;
  [[m, m, 1, 1], [400 - m, m, -1, 1], [m, 400 - m, 1, -1], [400 - m, 400 - m, -1, -1]].forEach(([x, y, sx, sy]) => { c.beginPath(); c.moveTo(x, y + k * sy); c.lineTo(x, y); c.lineTo(x + k * sx, y); c.stroke(); });
  c.strokeStyle = 'rgba(160,200,255,.22)'; c.lineWidth = 1;
  for (let x = 40; x < 400; x += 20) { const L = x % 100 === 0 ? 7 : 3; c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 4 + L); c.moveTo(x, 396); c.lineTo(x, 396 - L); c.stroke(); }
  for (let y = 40; y < 400; y += 20) { const L = y % 100 === 0 ? 7 : 3; c.beginPath(); c.moveTo(4, y); c.lineTo(4 + L, y); c.moveTo(396, y); c.lineTo(396 - L, y); c.stroke(); }
  c.translate(200, 200); c.rotate(t * 0.15);
  c.strokeStyle = 'rgba(57,231,255,.16)'; c.lineWidth = 1.5; c.setLineDash([2, 10]);
  c.beginPath(); c.arc(0, 0, 188, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(57,231,255,.35)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 188, i * TAU / 3, i * TAU / 3 + 0.35); c.stroke(); }
  c.restore();
}
function glowDot(x, y, r, col, blur = 10) { c.save(); c.shadowBlur = blur; c.shadowColor = col; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }
function drawPlanet(x, y, r, pal, tilt, t) {
  const ringBack = () => { c.save(); c.translate(x, y); c.rotate(tilt); c.strokeStyle = F.rgba(pal[3] || '#ff8fd0', 0.55); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, r * 1.95, r * 0.5, 0, Math.PI, TAU); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = F.rgba('#ffffff', 0.25); c.beginPath(); c.ellipse(0, 0, r * 2.15, r * 0.58, 0, Math.PI, TAU); c.stroke(); c.restore(); };
  const ringFront = () => { c.save(); c.translate(x, y); c.rotate(tilt); c.strokeStyle = F.rgba(pal[3] || '#ff8fd0', 0.85); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = F.rgba('#ffffff', 0.4); c.beginPath(); c.ellipse(0, 0, r * 2.15, r * 0.58, 0, 0, Math.PI); c.stroke(); c.restore(); };
  ringBack();
  c.save(); c.shadowBlur = 40; c.shadowColor = pal[1];
  const gr = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[2]);
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  for (let i = 0; i < 4; i++) { c.fillStyle = F.rgba('#ffffff', 0.05 + i * 0.012); c.beginPath(); c.ellipse(x + Math.sin(t * 0.2 + i) * 4, y - r * 0.55 + i * r * 0.34, r * 1.2, r * 0.07, -0.15, 0, TAU); c.fill(); }
  const sh = c.createRadialGradient(x + r * 0.6, y + r * 0.5, r * 0.2, x + r * 0.3, y + r * 0.3, r * 1.25);
  sh.addColorStop(0, 'rgba(0,0,10,.0)'); sh.addColorStop(1, 'rgba(0,0,10,.55)');
  c.fillStyle = 'rgba(0,0,0,0)'; c.restore();
  ringFront();
}

/* =========================================================
   Procedural worlds for the orbital test
   ========================================================= */
const DEG = Math.PI / 180;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* seeded 3D value noise (3D so sphere textures have no seam) */
function makeNoise(r) {
  const perm = r.shuffle(Array.from({ length: 256 }, (_, i) => i)), p = new Uint8Array(512);
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const val = Float32Array.from({ length: 256 }, () => r.float(-1, 1));
  const fade = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
  const v3 = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
    const X0 = X & 255, X1 = (X + 1) & 255, Y0 = Y & 255, Y1 = (Y + 1) & 255, Z0 = Z & 255, Z1 = (Z + 1) & 255;
    const q = (a, b, cc) => val[p[p[p[a] + b] + cc]];
    return L(L(L(q(X0, Y0, Z0), q(X1, Y0, Z0), u), L(q(X0, Y1, Z0), q(X1, Y1, Z0), u), v),
      L(L(q(X0, Y0, Z1), q(X1, Y0, Z1), u), L(q(X0, Y1, Z1), q(X1, Y1, Z1), u), v), w);
  };
  const fbm = (x, y, z, oct = 5) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * v3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
  return { v3, fbm };
}
function ramp(stops) {
  const S = stops.map(([t, cc]) => [t, F.hex2rgb(cc)]);
  return (t) => {
    if (t <= S[0][0]) return S[0][1];
    for (let i = 1; i < S.length; i++) if (t <= S[i][0]) { const [t0, a] = S[i - 1], [t1, b] = S[i], k = (t - t0) / (t1 - t0 || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    return S[S.length - 1][1];
  };
}
const evenRamp = (cols) => ramp(cols.map((cc, i) => [i / (cols.length - 1), cc]));
function planetName(r) {
  const L = () => r.pick(['b', 'b', 'b', 'c', 'c', 'd', 'e', 'f']);
  return r.pick([
    () => `Kepler-${r.int(10, 1990)}${L()}`, () => `Kepler-${r.int(10, 1990)}${L()}`, () => `K2-${r.int(3, 399)}${L()}`,
    () => `TOI-${r.int(100, 4999)} ${L()}`, () => `HD ${r.int(1000, 229999)} ${L()}`, () => `Gliese ${r.int(100, 999)} ${L()}`,
    () => `GJ ${r.int(100, 1299)} ${L()}`, () => `WASP-${r.int(1, 190)}${L()}`, () => `HAT-P-${r.int(1, 70)}${L()}`,
    () => `LHS ${r.int(1000, 3999)} ${L()}`, () => `Wolf ${r.int(300, 1999)} ${L()}`, () => `Ross ${r.int(100, 999)} ${L()}`,
    () => `TRAPPIST-1${r.pick(['b', 'c', 'd', 'e', 'f', 'g', 'h'])}`, () => `KOI-${r.int(100, 7999)}.0${r.int(1, 3)}`, () => `CoRoT-${r.int(1, 33)}${L()}`,
  ])();
}
const GAS_PALS = [
  ['#f2ead9', '#c9a27a', '#e4c79f', '#a8683f', '#e9dcc5', '#8c5a3c'],   // banded giant
  ['#f1e3b8', '#d8bd84', '#efdcae', '#c2a16a', '#e6cf98'],              // pale gold
  ['#d6f3f0', '#7cc6c4', '#a9e0d6', '#3f8d9b', '#c2ece6'],              // teal
  ['#efe1ff', '#c3a4f0', '#d8c2ff', '#8d6ad0', '#e6d6ff'],              // violet
  ['#ffe6e0', '#f0a890', '#ffd0b8', '#c8705a', '#ffe0d2'],              // rose
];
function makePlanet(r) {
  const kind = r.pick(['terran', 'terran', 'ocean', 'desert', 'gas', 'gas', 'icegiant', 'ice', 'lava', 'rocky']);
  const N = makeNoise(r), TW = 256, TH = 128;
  const tex = new Float32Array(TW * TH * 3), cloud = new Float32Array(TW * TH), emit = new Float32Array(TW * TH), spec = new Uint8Array(TW * TH);
  const freq = r.float(1.3, 2.3), alien = r.chance(0.35);
  let atm = '#8fd0ff', atmK = 0.5, sea = r.float(-0.03, 0.07), landR, waterR, bandR, baseR, glowR, bandsN = r.int(7, 13), storm = null;
  if (kind === 'terran' || kind === 'ocean') {
    if (kind === 'ocean') sea = r.float(0.17, 0.26);
    landR = alien ? ramp([[0, '#c9a27c'], [0.06, '#8a4d8f'], [0.35, '#5a2d6b'], [0.62, '#6b4a5a'], [0.86, '#a79bb0'], [1, '#f0e9f5']])
      : ramp([[0, '#cbb47d'], [0.06, '#5d8a3c'], [0.33, '#2f5f2c'], [0.6, '#6b5a45'], [0.84, '#9a8f84'], [1, '#eef2f5']]);
    waterR = alien ? ramp([[0, '#04232b'], [0.7, '#0f5f68'], [1, '#3aa9a6']]) : ramp([[0, '#061a40'], [0.7, '#0f3f86'], [1, '#2b81c2']]);
    atm = alien ? '#9ff0e0' : '#7fc4ff'; atmK = 0.6;
  } else if (kind === 'desert') {
    baseR = r.pick([
      ramp([[0, '#3e1d12'], [0.35, '#86401f'], [0.6, '#bd6634'], [0.85, '#dc9e66'], [1, '#f0cfa0']]),
      ramp([[0, '#3a2c1a'], [0.35, '#7d6236'], [0.6, '#b38f55'], [0.85, '#d9bd86'], [1, '#f3e3bd']]),
      ramp([[0, '#2d2626'], [0.35, '#6a5450'], [0.6, '#9b7d6e'], [0.85, '#c8ab96'], [1, '#eadccd']])]);
    atm = '#ffb48a'; atmK = 0.32;
  } else if (kind === 'gas') {
    const pal = r.pick(GAS_PALS); bandR = evenRamp(pal); atm = pal[0]; atmK = 0.35;
    storm = { lat: r.float(-0.55, 0.55), lon: r.float(0, TAU), w: r.float(0.22, 0.38), h: r.float(0.09, 0.15), col: F.hex2rgb(r.pick(['#c2502e', '#f6f0e4', pal[3]])) };
  } else if (kind === 'icegiant') {
    bandR = evenRamp(r.pick([['#d4f7ff', '#8fdcf0', '#5fb4dc', '#3c86c4'], ['#e0fbf8', '#b3ecea', '#8fd6da', '#6cbcc8'], ['#c9d8ff', '#8ea8f2', '#5f7ad8', '#3f56b0']]));
    atm = '#a8f0ff'; atmK = 0.65;
  } else if (kind === 'ice') {
    baseR = ramp([[0, '#8fa9bb'], [0.5, '#cfe2ec'], [1, '#f6fbfd']]); atm = '#d8f2ff'; atmK = 0.18;
  } else if (kind === 'lava') {
    baseR = ramp([[0, '#0f0a09'], [0.5, '#2a1c18'], [1, '#463128']]); glowR = ramp([[0, '#b8300a'], [0.5, '#ff7a1a'], [1, '#ffe08a']]); atm = '#ff6a3a'; atmK = 0.42;
  } else {
    baseR = r.pick([ramp([[0, '#34312f'], [0.4, '#68635f'], [0.75, '#9c9791'], [1, '#cdc8c1']]), ramp([[0, '#3a3430'], [0.4, '#6e625a'], [0.75, '#a3958a'], [1, '#d3c6ba']])]);
    atm = '#ffffff'; atmK = 0.05;
  }
  const craters = ['rocky', 'desert', 'ice'].includes(kind) ? Array.from({ length: kind === 'rocky' ? 38 : 14 }, () => {
    const zz = r.float(-1, 1), a = r.float(0, TAU), s = Math.sqrt(1 - zz * zz); return [Math.cos(a) * s, zz, Math.sin(a) * s, r.float(0.035, 0.15)];
  }) : [];
  for (let j = 0; j < TH; j++) {
    const lat = (0.5 - (j + 0.5) / TH) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat), alat = Math.abs(lat) / (Math.PI / 2);
    for (let i = 0; i < TW; i++) {
      const lon = ((i + 0.5) / TW) * TAU, x = cl * Math.cos(lon), z = cl * Math.sin(lon), o = j * TW + i;
      let col, cf = 1;
      if (kind === 'terran' || kind === 'ocean') {
        const hgt = N.fbm(x * freq + 5, y * freq, z * freq, 6) + 0.1 * N.fbm(x * 7, y * 7, z * 7, 3);
        const cap = alat + N.fbm(x * 3 + 9, y * 3, z * 3, 3) * 0.3;
        if (cap > 0.88) col = [236, 242, 247];
        else if (hgt < sea) { col = waterR(clamp((hgt - sea + 0.42) / 0.42, 0, 1)); spec[o] = 1; }
        else col = landR(clamp((hgt - sea) / 0.38, 0, 1));
        const cv = N.fbm(x * 2.4 + 31, y * 5, z * 2.4, 5) + N.fbm(x * 9 + 3, y * 9, z * 9, 2) * 0.15;
        cloud[o] = smooth(kind === 'ocean' ? -0.04 : 0.03, 0.32, cv) * 0.92;
      } else if (kind === 'desert' || kind === 'rocky' || kind === 'ice') {
        const hgt = N.fbm(x * freq, y * freq, z * freq, 6);
        col = baseR(clamp(0.5 + hgt * 1.35, 0, 1));
        if (kind === 'desert') {
          if (N.fbm(x * 1.2 + 3, y * 1.2, z * 1.2, 3) > 0.14) col = col.map((v) => v * 0.72);
          if (alat + N.fbm(x * 4, y * 4, z * 4, 2) * 0.2 > 0.9) col = [240, 232, 226];
        }
        if (kind === 'ice') {
          const rid = 1 - Math.abs(N.fbm(x * 3.1 + 2, y * 3.1, z * 3.1, 5));
          const k = smooth(0.9, 0.985, rid); col = [col[0] + (146 - col[0]) * k, col[1] + (96 - col[1]) * k, col[2] + (78 - col[2]) * k];
        }
        for (const [cx, cy, cz, cr] of craters) {
          const ang = Math.acos(clamp(x * cx + y * cy + z * cz, -1, 1)) / cr;
          if (ang < 1.25) cf *= ang < 1 ? 0.7 + 0.3 * ang * ang : 1 + 0.22 * (1 - Math.abs(ang - 1.08) / 0.17);
        }
      } else if (kind === 'gas' || kind === 'icegiant') {
        const turb = N.fbm(x * 2.2, y * 9, z * 2.2, 5), fine = N.fbm(x * 6, y * 16, z * 6, 3);
        let u;
        if (kind === 'gas') u = 0.5 + 0.5 * Math.sin((y * bandsN * 0.5 + turb * 1.5 + fine * 0.3) * Math.PI);
        else u = clamp(0.5 + 0.2 * Math.sin((y * bandsN * 0.35 + turb) * Math.PI) + turb * 0.5, 0, 1);
        col = bandR(u);
        if (storm) {
          let dl = lon - storm.lon; dl = Math.atan2(Math.sin(dl), Math.cos(dl));
          const e = (dl / storm.w) ** 2 + ((lat - storm.lat) / storm.h) ** 2;
          if (e < 1) { const k = (1 - e) ** 0.6 * (0.75 + 0.25 * Math.sin(e * 14 + turb * 6)); col = col.map((v, q) => v + (storm.col[q] - v) * k); }
        }
        if (kind === 'icegiant') cloud[o] = smooth(0.2, 0.45, N.fbm(x * 3 + 7, y * 18, z * 3, 4)) * 0.7;
      } else {
        const hgt = N.fbm(x * freq, y * freq, z * freq, 5);
        col = baseR(clamp(0.5 + hgt * 1.4, 0, 1));
        const rid = 1 - Math.abs(N.fbm(x * 2.6 + 7, y * 2.6, z * 2.6, 5));
        emit[o] = smooth(0.875, 0.975, rid) * 0.9;
      }
      tex[o * 3] = col[0] * cf; tex[o * 3 + 1] = col[1] * cf; tex[o * 3 + 2] = col[2] * cf;
    }
  }
  const ob = r.float(0.16, 0.44) * (r.chance(0.5) ? 1 : -1), tilt = r.float(-0.5, 0.5);
  const ringP = { gas: 0.7, icegiant: 0.55, ice: 0.3, rocky: 0.15 }[kind] ?? 0.12;
  let ring = null;
  if (r.chance(ringP)) {
    const prof = Float32Array.from({ length: 44 }, (_, k) => clamp(0.18 + 0.5 * (0.5 + N.fbm(k * 0.21, 3.3, 8.1, 3)) + (r.chance(0.12) ? -0.4 : 0), 0, 0.85));
    ring = { inner: r.float(1.32, 1.55), outer: r.float(1.85, 2.25), prof, col: F.hex2rgb(r.pick(['#e9dcc0', '#d7c6a2', '#cfd8e6', '#e6d2c8', '#bfe3e8'])) };
  }
  const side = r.chance(0.5) ? 1 : -1, lx = side * r.float(0.35, 0.8), ly = r.float(-0.55, 0.1), lz = r.float(0.5, 0.85), ln = Math.hypot(lx, ly, lz);
  return { kind, TW, TH, tex, cloud, emit, spec, glowR, atm: F.hex2rgb(atm), atmK, ob, tilt, ring, L: [lx / ln, ly / ln, lz / ln], R: r.int(40, 48), rot: r.float(0, 1), canvas: null };
}
/* project the texture onto a lit sphere; the per-pixel geometry is cached and only the longitude scrolls */
function planetSprite(pl) {
  const SS = 2, R = pl.R, D = Math.ceil(R * 2 * SS) + 4, half = D / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = D;
  const ctx2 = cv.getContext('2d'), img = ctx2.createImageData(D, D);
  const ct = Math.cos(pl.tilt), st = Math.sin(pl.tilt), co = Math.cos(pl.ob), so = Math.sin(pl.ob), [Lx, Ly, Lz] = pl.L;
  const hx = Lx, hy = Ly, hz = Lz + 1, hn = Math.hypot(hx, hy, hz);
  const n = D * D, idx = new Uint32Array(n), row = new Uint16Array(n), ub = new Float32Array(n), sh = new Float32Array(n), rim = new Float32Array(n), al = new Float32Array(n), spc = new Float32Array(n);
  let cnt = 0;
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
    const sx = (i + 0.5 - half) / SS, sy = (j + 0.5 - half) / SS, dist = Math.hypot(sx, sy);
    const a = clamp((R - dist) * SS + 0.5, 0, 1); if (a <= 0) continue;
    const nx = clamp(sx / R, -1, 1), ny = clamp(sy / R, -1, 1), nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const bx = nx * ct + ny * st, by = -nx * st + ny * ct;
    const lat = Math.asin(clamp(-by * co + nz * so, -1, 1)), lon = Math.atan2(bx, by * so + nz * co);
    const d = nx * Lx + ny * Ly + nz * Lz, term = smooth(-0.14, 0.32, d);
    let s = 0.015 + term * (0.3 + 0.7 * Math.max(0, d));
    if (pl.kind === 'gas' || pl.kind === 'icegiant') s *= 0.68 + 0.32 * nz;
    idx[cnt] = j * D + i; row[cnt] = Math.min(pl.TH - 1, Math.floor((0.5 - lat / Math.PI) * pl.TH));
    ub[cnt] = lon / TAU; sh[cnt] = s; al[cnt] = a;
    rim[cnt] = Math.pow(1 - nz, 2.4) * smooth(-0.35, 0.45, d) * pl.atmK;
    spc[cnt] = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hn), 70) * 0.6 * term;
    cnt++;
  }
  const px = img.data, { tex, cloud, emit, spec, TW, atm } = pl, glow = pl.glowR;
  return {
    cv, D,
    render(rot) {
      for (let k = 0; k < cnt; k++) {
        const o = idx[k] * 4, rr = row[k] * TW;
        let u = ub[k] + rot; u -= Math.floor(u);
        const t = rr + Math.floor(u * TW), s = sh[k];
        let R0 = tex[t * 3] * s, G0 = tex[t * 3 + 1] * s, B0 = tex[t * 3 + 2] * s;
        if (spec[t]) { const sp = spc[k] * 255; R0 += sp; G0 += sp; B0 += sp; }
        let cu = ub[k] + rot * 1.35; cu -= Math.floor(cu);
        const ca = cloud[rr + Math.floor(cu * TW)];
        if (ca > 0) { const w = 250 * s; R0 += (w - R0) * ca; G0 += (w - G0) * ca; B0 += (w - B0) * ca; }
        if (glow) { const e = emit[t]; if (e > 0) { const gc = glow(e); const ek = e * (0.65 + 0.35 * (1 - s)); R0 += gc[0] * ek; G0 += gc[1] * ek; B0 += gc[2] * ek; } }
        const rk = rim[k] * 255;
        px[o] = R0 + atm[0] / 255 * rk; px[o + 1] = G0 + atm[1] / 255 * rk; px[o + 2] = B0 + atm[2] / 255 * rk; px[o + 3] = al[k] * 255;
      }
      ctx2.putImageData(img, 0, 0);
    },
  };
}
function drawWorld(pl, t, front) {
  const R = pl.R, rg = pl.ring;
  if (!front) {
    // atmosphere halo
    if (pl.atmK > 0.1) {
      const [ar, ag, ab] = pl.atm, gr = c.createRadialGradient(200, 200, R * 0.92, 200, 200, R * 1.22);
      gr.addColorStop(0, `rgba(${ar},${ag},${ab},${0.45 * pl.atmK})`); gr.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(200, 200, R * 1.25, 0, TAU); c.fill();
    }
    if (rg) drawRing(pl, false);
    if (!pl.sprite) pl.sprite = planetSprite(pl);
    pl.sprite.render(pl.rot + t * 0.008);
    c.drawImage(pl.sprite.cv, 200 - pl.sprite.D / 4, 200 - pl.sprite.D / 4, pl.sprite.D / 2, pl.sprite.D / 2);
  } else if (rg) drawRing(pl, true);
}
function drawRing(pl, front) {
  const rg = pl.ring, R = pl.R, open = Math.abs(Math.sin(pl.ob)), n = rg.prof.length;
  const [a0, a1] = (pl.ob > 0) === front ? [0, Math.PI] : [Math.PI, TAU];
  c.save(); c.translate(200, 200); c.rotate(pl.tilt);
  const w = (R * (rg.outer - rg.inner)) / n;
  for (let k = 0; k < n; k++) {
    const rr = R * (rg.inner + (rg.outer - rg.inner) * (k / (n - 1)));
    c.strokeStyle = `rgba(${rg.col[0]},${rg.col[1]},${rg.col[2]},${rg.prof[k] * (front ? 0.9 : 0.6)})`;
    c.lineWidth = w * 1.25; c.beginPath(); c.ellipse(0, 0, rr, rr * open, 0, a0, a1); c.stroke();
  }
  c.restore();
}
/* thin, glowing laser beam */
function laser(x1, y1, x2, y2, col, t, k, alpha = 1) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  const fl = alpha * (0.9 + 0.1 * Math.sin(t * 37 + k * 2.1));
  const ln = (w, a, cc) => { c.strokeStyle = F.rgba(cc, a * fl); c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  ln(7, 0.06, col); ln(3.4, 0.2, col); ln(1.4, 0.8, col); ln(0.55, 0.95, '#ffffff');
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.85 + i / 3 + k * 0.17) % 1, px = x1 + (x2 - x1) * f, py = y1 + (y2 - y1) * f;
    c.fillStyle = F.rgba(col, 0.6 * (1 - f) * alpha); c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill();
  }
  c.restore();
}
function satellite(a, col, label, sel, t, ghost) {
  const x = 200 + Math.cos(a) * ORBIT_R, y = 200 + Math.sin(a) * ORBIT_R;
  c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);          // local +x along the orbit, +y toward the planet
  if (ghost) {
    c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash([3, 3]);
    c.strokeRect(-17, -3.5, 11, 7); c.strokeRect(6, -3.5, 11, 7); c.strokeRect(-5, -5, 10, 10); c.setLineDash([]);
  } else {
    c.fillStyle = '#1b2a5a'; c.strokeStyle = '#9fb4ff'; c.lineWidth = 0.8;
    for (const sx of [-17, 6]) { c.fillRect(sx, -3.5, 11, 7); c.strokeRect(sx, -3.5, 11, 7); c.beginPath(); c.moveTo(sx + 3.7, -3.5); c.lineTo(sx + 3.7, 3.5); c.moveTo(sx + 7.3, -3.5); c.lineTo(sx + 7.3, 3.5); c.stroke(); }
    c.fillStyle = '#c9d0e6'; c.fillRect(-6, -1, 12, 2);
    c.fillStyle = '#e8ecf8'; c.fillRect(-5, -5, 10, 10); c.fillStyle = '#9aa3bf'; c.fillRect(-5, 1, 10, 4);
    c.fillStyle = '#d9dff0'; c.beginPath(); c.moveTo(-4, 5); c.lineTo(4, 5); c.lineTo(0, 9); c.closePath(); c.fill();
    c.save(); c.shadowBlur = 10; c.shadowColor = col; c.fillStyle = col; c.beginPath(); c.arc(0, 8.5, 1.8, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
  if (sel) {
    c.save(); c.strokeStyle = F.rgba(col, 0.85); c.lineWidth = 1.5; c.setLineDash([4, 4]); c.lineDashOffset = -t * 18;
    c.beginPath(); c.arc(x, y, 21, 0, TAU); c.stroke(); c.restore();
  }
  if (label) {
    const lx = clamp(200 + Math.cos(a) * (ORBIT_R + 26), 16, 384), ly = clamp(200 + Math.sin(a) * (ORBIT_R + 26), 34, 366);
    c.save(); c.font = '700 12px Oxanium, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowBlur = 8; c.shadowColor = col; c.fillStyle = col; c.fillText(label, lx, ly); c.restore();
  }
}
const ORBIT_R = 150;
const SHOW_MS = 1500;   // how long the star cluster stays on the viewscreen

/* =========================================================
   3D-shaded asteroid for the split test (height field + lighting, rendered once)
   ========================================================= */
function shadeAsteroid(d, geo, r) {
  const K = 2, N = 400 * K, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'); x.setTransform(K, 0, 0, K, 0, 0); x.fill(d.path);
  const im = x.getImageData(0, 0, N, N), px = im.data, nz = makeNoise(r), Hm = new Float32Array(N * N), cav = new Float32Array(N * N);
  const cr = Math.cos(-geo.rot), sr = Math.sin(-geo.rot), Rpx = geo.base * geo.sc * K;
  const crs = d.craters.map((k) => [k.x * K, k.y * K, k.cr * K]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i; if (px[o * 4 + 3] === 0) continue;
    const X = (i + 0.5) / K, Y = (j + 0.5) / K;
    const qx = (X - 200) / geo.sc + geo.mx, qy = (Y - 200) / geo.sc + geo.my;
    const ux = (qx * cr - qy * sr) / geo.sx, uy = qx * sr + qy * cr;
    const th = Math.atan2(uy, ux);
    let rr = geo.base; for (const hh of geo.harm) rr += geo.base * hh.a * Math.cos(hh.k * th + hh.p);
    const rho = Math.min(1, Math.hypot(ux, uy) / rr);
    let hgt = Math.sqrt(Math.max(0, 1 - rho * rho)) * Rpx * 0.85, cv0 = 0;
    hgt += nz.fbm(X * 0.028, Y * 0.028, 0.5, 4) * Rpx * 0.24 + nz.fbm(X * 0.1, Y * 0.1, 3.7, 3) * Rpx * 0.05 + nz.v3(X * 0.6, Y * 0.6, 9.3) * 0.9;
    for (const [cx, cy, rad] of crs) {
      const dd = Math.hypot(i - cx, j - cy) / rad;
      if (dd < 1.5) {
        const bowl = dd < 1 ? 1 - dd * dd : 0;
        hgt += -bowl * rad * 0.5 + Math.exp(-(((dd - 1) / 0.2) ** 2)) * rad * 0.2;
        cv0 = Math.max(cv0, bowl);
      }
    }
    Hm[o] = hgt; cav[o] = cv0;
  }
  let lx = -0.6 + d.light * 0.35, ly = -0.6, lz = 0.55; const ln = Math.hypot(lx, ly, lz); lx /= ln; ly /= ln; lz /= ln;
  const base = r.pick([[150, 139, 126], [138, 128, 142], [158, 128, 108], [124, 122, 130]]);
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const o = j * N + i; if (px[o * 4 + 3] === 0) continue;
    const dx = (Hm[o + 1] - Hm[o - 1]) * 0.5, dy = (Hm[o + N] - Hm[o - N]) * 0.5, nl = Math.hypot(dx, dy, 1);
    const nx = -dx / nl, ny = -dy / nl, nzz = 1 / nl;
    const diff = Math.max(0, nx * lx + ny * ly + nzz * lz), bounce = Math.max(0, nx * 0.55 + ny * 0.6 + nzz * 0.3) * 0.13;
    const alb = (0.74 + 0.5 * (0.5 + nz.fbm(i * 0.02, j * 0.02, 7.1, 3))) * (1 - 0.28 * cav[o]);
    const s = 0.05 + 0.95 * diff;
    px[o * 4] = base[0] * alb * s + 120 * bounce; px[o * 4 + 1] = base[1] * alb * s + 80 * bounce; px[o * 4 + 2] = base[2] * alb * s + 190 * bounce;
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(im, 0, 0);
  return cv;
}

/* =========================================================
   The five observations
   ========================================================= */
const TESTS = [
  {
    key: 'cluster', name: 'Star cluster', emoji: '✨', short: 'Count the stars',
    intro: 'A star cluster flashes on the viewscreen for a moment. How many stars were there?',
    action: 'Scan sector', control: 'number',
    setup(r) {
      const n = r.int(14, 70), stars = []; let tries = 0;
      while (stars.length < n && tries++ < 40000) {
        const a = r.float(0, TAU), rad = Math.sqrt(r.next()) * 158, x = 200 + Math.cos(a) * rad, y = 200 + Math.sin(a) * rad;
        if (stars.every((s) => (s.x - x) ** 2 + (s.y - y) ** 2 >= 16 * 16)) stars.push({ x, y, m: r.float(1.2, 2.9), c: r.pick(['#ffffff', '#d4ecff', '#fff0c8', '#c4d4ff', '#ffd9e8']) });
      }
      return { n: stars.length, stars };
    },
    draw(t, d, ph) {
      vsBase(t, null);
      if (ph === 'ready' || ph === 'answer') {
        const k = (t * 0.55) % 1;
        c.strokeStyle = `rgba(57,231,255,${0.45 * (1 - k)})`; c.lineWidth = 2; c.beginPath(); c.arc(200, 200, 14 + k * 172, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(57,231,255,.12)'; c.lineWidth = 1; c.beginPath(); c.arc(200, 200, 160, 0, TAU); c.stroke();
      }
      if (ph === 'show' || ph === 'reveal') {
        const a = ph === 'show' ? Math.min(1, (performance.now() - d.shownAt) / 110) : 0.6;
        for (const s of d.stars) {
          c.globalAlpha = a; glowDot(s.x, s.y, s.m, s.c, 8 * s.m);
          if (s.m > 2.3) { c.strokeStyle = F.rgba(s.c, 0.6 * a); c.lineWidth = 0.8; c.beginPath(); c.moveTo(s.x - s.m * 4, s.y); c.lineTo(s.x + s.m * 4, s.y); c.moveTo(s.x, s.y - s.m * 4); c.lineTo(s.x, s.y + s.m * 4); c.stroke(); }
        }
        c.globalAlpha = 1;
      }
      if (ph === 'show') {   // the viewscreen's remaining time, as a ring that drains away
        const left = clamp(1 - (performance.now() - d.shownAt) / SHOW_MS, 0, 1);
        c.save(); c.shadowBlur = 14; c.shadowColor = '#39e7ff'; c.strokeStyle = 'rgba(57,231,255,.85)'; c.lineWidth = 3;
        c.beginPath(); c.arc(200, 200, 190, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.stroke(); c.restore();
      }
      vsHUD(t);
    },
    score(d, gs) { const err = Math.abs(gs - d.n) / d.n; return { pts: Math.round(100 * Math.max(0, 1 - err * 2.5)), detail: `${d.n} stars — you counted ${gs}.`, short: `${gs} vs ${d.n}` }; },
  },
  {
    key: 'orbit', name: 'Orbital angle', emoji: '🛰️', short: 'Set an exact angle',
    intro: 'Drag two satellites along their orbit until the angle between them matches the target. The mission says whether it’s measured clockwise or anticlockwise.',
    control: 'orbit',
    setup(r) {
      const target = r.int(10, 350), cw = r.chance(0.5), s1 = r.float(0, TAU);
      let off = r.int(20, 340); if (Math.abs(off - target) < 45) off = (target + 180) % 360 || 90;
      return { target, cw, s1, s2: s1 + (cw ? 1 : -1) * off * DEG, sel: 1, drag: 0, name: planetName(r), world: makePlanet(r), stars: bgStars(r) };
    },
    measure(d) { const raw = (d.cw ? d.s2 - d.s1 : d.s1 - d.s2) / DEG; return ((raw % 360) + 360) % 360; },
    instr(d) {
      return [`Two survey satellites orbit `, h('b', {}, d.name), `. Drag them along the orbit so the angle from `, h('b', { class: 'c1' }, 'S1'), ` to `, h('b', { class: 'c2' }, 'S2'),
        `, measured `, h('b', {}, d.cw ? 'clockwise ↻' : 'anticlockwise ↺'), `, is exactly `, h('b', {}, `${d.target}°`), '.'];
    },
    draw(t, d, ph) {
      vsBase(t, d.stars);
      c.save(); c.strokeStyle = 'rgba(150,170,255,.22)'; c.lineWidth = 1; c.setLineDash([2, 6]); c.beginPath(); c.arc(200, 200, ORBIT_R, 0, TAU); c.stroke(); c.restore();
      drawWorld(d.world, t, false);
      const dir = d.cw ? 1 : -1, C1 = '#39e7ff', C2 = '#ff4f6d';
      const p1 = [200 + Math.cos(d.s1) * (ORBIT_R - 9), 200 + Math.sin(d.s1) * (ORBIT_R - 9)], p2 = [200 + Math.cos(d.s2) * (ORBIT_R - 9), 200 + Math.sin(d.s2) * (ORBIT_R - 9)];
      laser(p1[0], p1[1], 200, 200, C1, t, 1); laser(p2[0], p2[1], 200, 200, C2, t, 2);
      drawWorld(d.world, t, true);
      // centre reticle
      c.save(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(194, 200); c.lineTo(206, 200); c.moveTo(200, 194); c.lineTo(200, 206); c.stroke(); c.restore();
      glowDot(200, 200, 1.6, '#ffffff', 6);
      // which way to measure: a short arrow sweeping away from S1
      c.save(); c.strokeStyle = 'rgba(230,240,255,.55)'; c.fillStyle = 'rgba(230,240,255,.55)'; c.lineWidth = 1.5;
      const ar = ORBIT_R - 26, aEnd = d.s1 + dir * 0.42;
      c.beginPath(); c.arc(200, 200, ar, d.s1 + dir * 0.1, aEnd, !d.cw); c.stroke();
      const ex = 200 + Math.cos(aEnd) * ar, ey = 200 + Math.sin(aEnd) * ar, tg = aEnd + dir * Math.PI / 2;
      c.beginPath(); c.moveTo(ex + Math.cos(tg) * 6, ey + Math.sin(tg) * 6); c.lineTo(ex + Math.cos(tg + 2.5) * 6, ey + Math.sin(tg + 2.5) * 6); c.lineTo(ex + Math.cos(tg - 2.5) * 6, ey + Math.sin(tg - 2.5) * 6); c.closePath(); c.fill();
      c.restore();
      if (ph === 'reveal') {
        const aT = d.s1 + dir * d.target * DEG;
        c.save(); c.shadowBlur = 10; c.shadowColor = '#ffb547'; c.strokeStyle = '#ffb547'; c.lineWidth = 3;
        c.beginPath(); c.arc(200, 200, 104, d.s1, aT, !d.cw); c.stroke();
        c.strokeStyle = '#ff4fa8'; c.shadowColor = '#ff4fa8'; c.lineWidth = 2; c.setLineDash([5, 4]);
        c.beginPath(); c.arc(200, 200, 92, d.s1, d.s1 + dir * this.measure(d) * DEG, !d.cw); c.stroke(); c.restore();
        laser(200 + Math.cos(aT) * (ORBIT_R - 9), 200 + Math.sin(aT) * (ORBIT_R - 9), 200, 200, '#ffb547', t, 3, 0.8);
        satellite(aT, '#ffb547', '', false, t, true);
      }
      satellite(d.s1, C1, 'S1', ph === 'answer' && d.sel === 1, t);
      satellite(d.s2, C2, ph === 'reveal' ? '' : 'S2', ph === 'answer' && d.sel === 2, t);
      vsHUD(t);
    },
    labels(d, gs) {
      const dir = d.cw ? 1 : -1, aT = d.s1 + dir * d.target * DEG;
      const at = (a, rad) => ({ x: clamp(200 + Math.cos(a) * rad, 48, 352), y: clamp(200 + Math.sin(a) * rad, 22, 378) });
      return [{ ...at(aT, ORBIT_R + 34), text: `target ${d.target}°`, color: '#ffb547' }, { ...at(d.s2, ORBIT_R - 40), text: `you ${gs}°`, color: '#ff4fa8' }];
    },
    score(d, gs) {
      let err = Math.abs(gs - d.target); err = Math.min(err, 360 - err);
      return { pts: Math.round(Math.max(0, 100 - err * 4)), detail: `Target ${d.target}° ${d.cw ? 'clockwise' : 'anticlockwise'} — your satellites were ${gs}° apart.`, short: `${gs}° vs ${d.target}°` };
    },
  },
  {
    key: 'fuel', name: 'Fuel cell', emoji: '🔋', short: 'Estimate a fill',
    intro: 'This spherical fuel cell is partly charged. What percentage of the circle’s area is filled with plasma?',
    control: { min: 0, max: 100, def: 50, unit: '%' },
    setup(r) {
      const pct = r.int(5, 95), R = 138;
      const level = (p) => { let lo = 0, hi = 2 * R; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; const dd = R - m; const f = (R * R * Math.acos(clamp(dd / R, -1, 1)) - dd * Math.sqrt(Math.max(0, 2 * R * m - m * m))) / (Math.PI * R * R); if (f < p / 100) lo = m; else hi = m; } return 200 + R - lo; };
      return { pct, R, wy: level(pct), level, stars: bgStars(r), bub: Array.from({ length: 14 }, () => ({ x: r.float(-110, 110), sp: r.float(14, 34), ph: r.float(0, 400), s: r.float(1.2, 3) })) };
    },
    draw(t, d, ph, gs) {
      vsBase(t, d.stars);
      const R = d.R;
      const rim = c.createLinearGradient(0, 200 - R, 0, 200 + R); rim.addColorStop(0, '#8d97c9'); rim.addColorStop(0.5, '#3a4170'); rim.addColorStop(1, '#a8b2e6');
      c.lineWidth = 14; c.strokeStyle = rim; c.beginPath(); c.arc(200, 200, R + 8, 0, TAU); c.stroke();
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; glowDot(200 + Math.cos(a) * (R + 8), 200 + Math.sin(a) * (R + 8), 2.6, '#d7defa', 0); }
      c.fillStyle = 'rgba(6,8,28,.95)'; c.beginPath(); c.arc(200, 200, R, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(200, 200, R, 0, TAU); c.clip();
      const pl = c.createLinearGradient(0, d.wy, 0, 200 + R); pl.addColorStop(0, '#5ef6ff'); pl.addColorStop(0.5, '#3a9dff'); pl.addColorStop(1, '#7b3bff');
      c.fillStyle = pl; c.fillRect(0, d.wy, 400, 400);
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2;
      for (let k = 0; k < 9; k++) {
        const y = d.wy + 14 + k * 26; if (y > 200 + R) break;
        c.beginPath(); for (let x = 200 - R; x <= 200 + R; x += 6) { const yy = y + Math.sin(x * 0.045 + t * 1.6 + k) * 3.5; x === 200 - R ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
      }
      for (const b of d.bub) { const y = 200 + R - ((t * b.sp + b.ph) % (200 + R - d.wy + 10)); if (y > d.wy + 3) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(200 + b.x + Math.sin(t * 2 + b.ph) * 3, y, b.s, 0, TAU); c.fill(); } }
      c.shadowBlur = 16; c.shadowColor = '#9ff8ff'; c.strokeStyle = '#d8fdff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(200 - R, d.wy); c.lineTo(200 + R, d.wy); c.stroke(); c.shadowBlur = 0;
      if (ph === 'reveal') { const yg = d.level(gs); c.setLineDash([7, 5]); c.strokeStyle = '#ff4fa8'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(200 - R, yg); c.lineTo(200 + R, yg); c.stroke(); c.setLineDash([]); }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 6; c.beginPath(); c.arc(200, 200, R - 14, Math.PI * 1.1, Math.PI * 1.4); c.stroke();
      vsHUD(t);
    },
    labels(d, gs) { return [{ x: 200, y: d.wy - 16, text: `${d.pct}%`, color: '#9ff8ff' }, { x: 200, y: d.level(gs) + 18, text: `you ${gs}%`, color: '#ff4fa8' }]; },
    score(d, gs) { const err = Math.abs(gs - d.pct); return { pts: Math.round(Math.max(0, 100 - err * 4)), detail: `The cell was ${d.pct}% full — you said ${gs}%.`, short: `${gs}% vs ${d.pct}%` }; },
  },
  {
    key: 'horizon', name: 'Event horizon', emoji: '🕳️', short: 'Time a hidden probe',
    intro: 'Launch the probe. It vanishes behind the black hole — tap the moment you think it crosses the ◇ waypoint.',
    action: 'Launch probe', control: 'tap',
    setup(r) {
      const cx = 200, cy = 196, R = 58, off = r.float(-R * 0.5, R * 0.5), slope = r.float(-0.1, 0.1);
      const A = 1 + slope * slope, B = 2 * off * slope, C = off * off - R * R, D = Math.sqrt(B * B - 4 * A * C);
      const u1 = (-B - D) / (2 * A), u2 = (-B + D) / (2 * A), w = r.float(0.45, 0.85), uw = u1 + (u2 - u1) * w;
      const x0 = -24, T = r.float(1.9, 3.0), dist = (uw + cx - x0) * Math.sqrt(A);
      return { cx, cy, R, off, slope, x0, uw, T, v: dist / T, xw: cx + uw, yw: cy + off + slope * uw, stars: bgStars(r), tilt: r.float(-0.16, 0.16) };
    },
    pos(d, s) { const x = d.x0 + (d.v * s) / Math.sqrt(1 + d.slope * d.slope); return { x, y: d.cy + d.off + d.slope * (x - d.cx) }; },
    draw(t, d, ph) {
      vsBase(t, d.stars);
      const { cx, cy, R } = d;
      const halo = c.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 3); halo.addColorStop(0, 'rgba(255,170,80,.35)'); halo.addColorStop(0.4, 'rgba(255,90,60,.08)'); halo.addColorStop(1, 'rgba(255,90,60,0)');
      c.fillStyle = halo; c.fillRect(0, 0, 400, 400);
      // lensed far side of the disk (arc over the top)
      c.save(); c.translate(cx, cy); c.rotate(d.tilt);
      const lg = c.createLinearGradient(-R * 1.6, 0, R * 1.6, 0); lg.addColorStop(0, 'rgba(255,120,40,0)'); lg.addColorStop(0.5, 'rgba(255,230,180,.95)'); lg.addColorStop(1, 'rgba(255,120,40,0)');
      c.shadowBlur = 24; c.shadowColor = '#ffb04a'; c.strokeStyle = lg; c.lineWidth = 10; c.beginPath(); c.ellipse(0, 0, R + 26, R + 20, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, R + 18, R + 12, 0, Math.PI * 0.05, Math.PI * 0.95); c.stroke();
      c.restore();
      // flight path guide
      c.setLineDash([2, 8]); c.strokeStyle = 'rgba(57,231,255,.28)'; c.lineWidth = 1; c.beginPath();
      const pA = this.pos(d, 0), pB = this.pos(d, 99); c.moveTo(pA.x, pA.y); c.lineTo(pB.x, pB.y); c.stroke(); c.setLineDash([]);
      // probe (drawn before the shadow so the hole hides it)
      if (d.t0 && (ph === 'run' || ph === 'reveal')) {
        const s = (performance.now() - d.t0) / 1000, p = this.pos(d, s);
        if (p.x < 440) {
          const tr = c.createLinearGradient(p.x - 46, p.y, p.x, p.y); tr.addColorStop(0, 'rgba(57,231,255,0)'); tr.addColorStop(1, 'rgba(57,231,255,.8)');
          c.strokeStyle = tr; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x - 46, p.y - d.slope * 46); c.lineTo(p.x - 6, p.y); c.stroke();
          c.save(); c.translate(p.x, p.y); c.rotate(Math.atan(d.slope)); c.shadowBlur = 14; c.shadowColor = '#39e7ff'; c.fillStyle = '#eefcff';
          c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -5); c.lineTo(-3, 0); c.lineTo(-6, 5); c.closePath(); c.fill(); c.restore();
        }
      }
      // shadow + photon ring
      c.fillStyle = '#000'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.save(); c.shadowBlur = 18; c.shadowColor = '#ffd59a'; c.strokeStyle = 'rgba(255,236,200,.95)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R + 1.5, 0, TAU); c.stroke(); c.restore();
      // near side of the accretion disk, in front
      c.save(); c.translate(cx, cy); c.rotate(d.tilt);
      const dg = c.createLinearGradient(-R * 3, 0, R * 3, 0);
      dg.addColorStop(0, 'rgba(255,90,40,0)'); dg.addColorStop(0.3, 'rgba(255,140,60,.75)'); dg.addColorStop(0.5, 'rgba(255,245,220,1)'); dg.addColorStop(0.7, 'rgba(255,140,60,.75)'); dg.addColorStop(1, 'rgba(255,90,40,0)');
      c.shadowBlur = 20; c.shadowColor = '#ff9a3a'; c.strokeStyle = dg; c.lineWidth = 7;
      c.beginPath(); c.ellipse(0, 0, R * 2.6, R * 0.42, 0, -0.08, Math.PI + 0.08); c.stroke();
      c.lineWidth = 2; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(0, 0, R * 3.1, R * 0.55, 0, 0, Math.PI); c.stroke();
      c.restore();
      // waypoint (HUD overlay)
      const pul = 0.5 + 0.5 * Math.sin(t * 5);
      c.save(); c.translate(d.xw, d.yw); c.rotate(Math.PI / 4); c.strokeStyle = '#39e7ff'; c.shadowBlur = 12; c.shadowColor = '#39e7ff'; c.lineWidth = 2;
      c.strokeRect(-6 - pul * 2, -6 - pul * 2, 12 + pul * 4, 12 + pul * 4); c.restore();
      c.strokeStyle = 'rgba(57,231,255,.35)'; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(d.xw, d.yw - 34); c.lineTo(d.xw, d.yw - 12); c.moveTo(d.xw, d.yw + 12); c.lineTo(d.xw, d.yw + 34); c.stroke(); c.setLineDash([]);
      if (ph === 'reveal' && d.tap != null) {
        const p = this.pos(d, d.tap / 1000);
        c.save(); c.translate(p.x, p.y); c.rotate(Math.atan(d.slope)); c.strokeStyle = '#ff4fa8'; c.lineWidth = 2; c.shadowBlur = 10; c.shadowColor = '#ff4fa8';
        c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -5); c.lineTo(-3, 0); c.lineTo(-6, 5); c.closePath(); c.stroke(); c.restore();
      }
      vsHUD(t);
    },
    labels(d) {
      if (d.tap == null) return [];
      const p = this.pos(d, d.tap / 1000);
      return [{ x: clamp(p.x, 50, 350), y: p.y + 30, text: 'your tap', color: '#ff4fa8' }, { x: d.xw, y: d.yw - 46, text: 'waypoint', color: '#39e7ff' }];
    },
    score(d, tapMs) {
      if (tapMs == null) return { pts: 0, detail: 'No tap — the probe drifted on without you.', short: 'no tap' };
      const err = tapMs - d.T * 1000, a = Math.abs(err);
      return { pts: Math.round(Math.max(0, 100 - a / 6)), detail: a < 25 ? 'Dead on the waypoint!' : `You tapped ${(a / 1000).toFixed(2)} s ${err < 0 ? 'early' : 'late'}.`, short: a < 25 ? 'perfect' : `${(a / 1000).toFixed(2)}s ${err < 0 ? 'early' : 'late'}` };
    },
  },
  {
    key: 'split', name: 'Asteroid split', emoji: '☄️', short: 'Cut to a ratio',
    intro: 'Slide the laser to slice the asteroid so its two pieces match the left / right split you’re given.',
    control: 'split',
    instr(d) { return ['Slide the laser so the ', h('b', {}, `left piece is ${d.tp}%`), ' of the asteroid and the ', h('b', {}, `right piece ${100 - d.tp}%`), '.']; },
    setup(r) {
      const n = 64, base = r.float(86, 104), sx = r.float(1.18, 1.6), rot = r.float(-0.7, 0.7);
      const harm = [2, 3, 4, 5, 7].map((k) => ({ k, a: r.float(0.02, 0.17) / Math.sqrt(k - 1), p: r.float(0, TAU) }));
      let pts = [];
      for (let i = 0; i < n; i++) {
        const th = (i / n) * TAU, rr = base * (1 + harm.reduce((s, hh) => s + hh.a * Math.cos(hh.k * th + hh.p), 0));
        const x = Math.cos(th) * rr * sx, y = Math.sin(th) * rr;
        pts.push([x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]);
      }
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const w = Math.max(...xs) - Math.min(...xs), hgt = Math.max(...ys) - Math.min(...ys), sc = Math.min(1, 320 / w, 300 / hgt);
      const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
      pts = pts.map(([x, y]) => [200 + (x - mx) * sc, 200 + (y - my) * sc]);
      const path = new Path2D();
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const m0 = mid(pts[n - 1], pts[0]); path.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
      path.closePath();
      const mk = document.createElement('canvas'); mk.width = 400; mk.height = 400; const mc = mk.getContext('2d');
      mc.fill(path);
      const img = mc.getImageData(0, 0, 400, 400).data, cols = new Float64Array(400); let total = 0, minX = 400, maxX = 0;
      for (let x = 0; x < 400; x++) { let k = 0; for (let y = 0; y < 400; y++) k += img[(y * 400 + x) * 4 + 3] / 255; cols[x] = k; total += k; if (k > 0.5) { minX = Math.min(minX, x); maxX = Math.max(maxX, x + 1); } }
      const craters = []; let tries = 0;
      while (craters.length < 15 && tries++ < 600) { const x = r.float(minX, maxX), y = r.float(60, 340), cr = r.float(3.5, 19); if (mc.isPointInPath(path, x, y) && mc.isPointInPath(path, x + cr, y) && mc.isPointInPath(path, x - cr, y) && mc.isPointInPath(path, x, y + cr) && mc.isPointInPath(path, x, y - cr)) craters.push({ x, y, cr }); }
      const d = { path, cols, total, minX, maxX, craters, stars: bgStars(r), light: r.float(-0.6, 0.6) };
      const xAt = (p) => { let lo = minX, hi = maxX; for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; if (leftPct(d, m) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
      d.tp = r.pick([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85]);   // target: left piece, always a multiple of 5
      d.tx = xAt(d.tp);
      d.start = xAt(d.tp <= 50 ? r.int(Math.min(90, d.tp + 25), 90) : r.int(10, Math.max(10, d.tp - 25)));
      d.img = shadeAsteroid(d, { base, sx, rot, harm, sc, mx, my }, r);
      return d;
    },
    draw(t, d, ph, gs) {
      vsBase(t, d.stars);
      c.save(); c.shadowBlur = 30; c.shadowColor = 'rgba(139,92,255,.35)'; c.drawImage(d.img, 0, 0, 400, 400); c.restore();
      if (ph === 'reveal') {
        c.save(); c.clip(d.path);
        c.fillStyle = 'rgba(57,231,255,.26)'; c.fillRect(0, 0, gs, 400);
        c.fillStyle = 'rgba(255,79,168,.26)'; c.fillRect(gs, 0, 400 - gs, 400);
        c.restore();
      }
      if (ph === 'reveal') { c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,200,120,.95)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(d.tx, 20); c.lineTo(d.tx, 380); c.stroke(); c.setLineDash([]); }
      c.save(); c.shadowBlur = 18; c.shadowColor = '#39e7ff'; c.strokeStyle = '#7ff3ff'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(gs, 16); c.lineTo(gs, 384); c.stroke(); c.restore();
      c.fillStyle = '#39e7ff';
      c.beginPath(); c.moveTo(gs - 8, 8); c.lineTo(gs + 8, 8); c.lineTo(gs, 18); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(gs - 8, 392); c.lineTo(gs + 8, 392); c.lineTo(gs, 382); c.closePath(); c.fill();
      vsHUD(t);
    },
    labels(d, gs) {
      const lp = leftPct(d, gs);
      return [{ x: Math.max(50, gs - 54), y: 48, text: `${lp.toFixed(1)}%`, color: '#39e7ff' }, { x: Math.min(350, gs + 54), y: 48, text: `${(100 - lp).toFixed(1)}%`, color: '#ff4fa8' },
        { x: clamp(d.tx, 70, 330), y: 362, text: `target ${d.tp} / ${100 - d.tp}`, color: '#ffc878' }];
    },
    score(d, gs) {
      const lp = leftPct(d, gs), off = Math.abs(lp - d.tp);
      return { pts: Math.round(Math.max(0, 100 - off * 5)), detail: `Target ${d.tp} / ${100 - d.tp} — your cut: ${lp.toFixed(1)} / ${(100 - lp).toFixed(1)}.`, short: `${lp.toFixed(1)} vs ${d.tp}` };
    },
  },
];
function leftPct(d, cx) { let s = 0; for (let x = 0; x < 400; x++) { if (x + 1 <= cx) s += d.cols[x]; else if (x < cx) s += d.cols[x] * (cx - x); else break; } return (s / d.total) * 100; }

const GRADES = [[450, 'S', 'Flawless telemetry. Mission control is speechless.'], [400, 'A', 'Sharp instruments, sharper pilot.'], [340, 'B', 'Solid readings — a few decimals adrift.'],
  [270, 'C', 'Your sensors could use a recalibration.'], [190, 'D', 'Some static in the comms today.'], [0, 'F', 'Houston, we have a problem.']];
const gradeOf = (s) => GRADES.find((x) => s >= x[0]);
const scoreColor = (s) => (s >= 90 ? '#7dfcff' : s >= 70 ? '#39e7ff' : s >= 50 ? '#a98bff' : s >= 25 ? '#ff8fd0' : '#ff4f7b');

/* =========================================================
   Game flow
   ========================================================= */
new SpaceBG();
F.chrome(ID, { onHelp: showHelp, onStats: () => F.showStats(ID), crt: false });
const main = $('#main');
main.append(F.gameHeader(ID));
const stage = h('div', { class: 'stage' });
main.append(stage);

let S, P = {}, data = null, phase = 'idle', loopOn = false, revealAt = 0;
const t0 = performance.now();

function boot() {
  if (F.isDaily) {
    const done = F.stats.daily(ID);
    if (done && done.state) { S = done.state; renderResults(true); return; }
    S = { seed: F.seed, i: 0, results: [] };
    const prog = F.progress.get(ID);
    if (prog && prog.results) {
      S.results = prog.results.slice(0, COUNT); S.i = S.results.length;
      // A reload mid-observation resumes that same observation. If its timed part had already
      // played (the star cluster flashed, or the probe launched) it comes back re-rolled, so a
      // reload can't buy a second look.
      if (prog.cur === S.i && S.i < COUNT) S.reroll = { i: S.i, n: (prog.reroll || 0) + (prog.armed ? 1 : 0) };
      if (S.i >= COUNT) { finish(); return; }
    }
  } else newUnlimited(F.params.get('seed'));
  renderIntro();
}
function newUnlimited(seed) { if (!seed) { seed = F.newSeed(); F.setSeed(seed); } S = { seed, i: 0, results: [] }; }
const total = () => S.results.reduce((s, r) => s + r.pts, 0);

/* ---------- intro ---------- */
function renderIntro() {
  document.body.classList.remove('playing'); stage.innerHTML = '';
  const art = h('canvas', { class: 'intro-art' });
  const resume = F.isDaily && (S.i > 0 || !!S.reroll);
  stage.append(h('div', { class: 'narrow', style: { width: 'min(820px,100%)' } }, h('div', { class: 'panel accent rise d1' },
    h('div', { class: 'px-intro' }, art,
      h('div', {},
        h('div', { class: 'eyebrow acc' }, F.isDaily ? `Mission log #${F.dayNumber()}` : 'Free-flight mode'),
        h('p', { class: 'lede', style: { marginTop: '10px' } }, g.blurb),
        h('p', { class: 'muted', style: { margin: 0 } }, 'Each observation is scored out of 100. Your total earns a grade from F to S.'))),
    h('ol', { class: 'obs-list' }, TESTS.map((T, i) => h('li', { class: `rise d${i + 2}` }, h('span', { class: 'n' }, `0${i + 1}`), h('span', { class: 't' }, `${T.emoji}  ${T.name}`), h('span', { class: 's' }, T.short)))),
    resume ? h('p', { class: 'hint center', style: { marginTop: '16px' } }, `Resuming at observation ${S.i + 1} of ${COUNT}.`) : null,
    h('div', { class: 'btn-row', style: { marginTop: '24px' } }, h('button', { class: 'btn big', onclick: start }, resume ? 'Resume mission' : 'Begin observation')))));
  introArt(art);
}
function introArt(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), S0 = 240;
  cv.width = S0 * dpr; cv.height = S0 * dpr;
  const x = cv.getContext('2d');
  const stars = Array.from({ length: 50 }, () => ({ x: Math.random() * S0, y: Math.random() * S0, s: Math.random() * 1.2 + 0.2, ph: Math.random() * TAU }));
  const tick = (now) => {
    if (!cv.isConnected) return;
    const t = now / 1000; const prev = c; c = x;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S0, S0);
    for (const s of stars) { x.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + s.ph); x.fillStyle = '#fff'; x.fillRect(s.x, s.y, s.s, s.s); }
    x.globalAlpha = 1;
    const ma = t * 0.7, behind = Math.sin(ma) < 0;
    const moon = () => glowDot(120 + Math.cos(ma) * 100, 120 + Math.sin(ma) * 26, 6, '#ffb547', 14);
    if (behind) moon();
    drawPlanet(120, 120, 46, ['#c8f7ff', '#3a6ff0', '#120a3a', '#ff8fd0'], -0.3, t);
    if (!behind) moon();
    c = prev;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- play ---------- */
function buildPlay() {
  document.body.classList.add('playing'); stage.innerHTML = '';
  scrollTo({ top: 0, behavior: 'instant' });
  P.score = h('div', { class: 'val' }, F.fmt(total()));
  P.obs = h('div', { class: 'val' }, '1/5');
  P.segs = Array.from({ length: COUNT }, () => h('div', { class: 'seg' }));
  S.results.forEach((r, i) => colorSeg(i, r.pts));
  vs = h('canvas', { class: 'vs', 'aria-label': 'Viewscreen' });
  c = vs.getContext('2d');
  P.ov = h('div', { class: 'vs-ov' },
    P.tl = h('div', { class: 'c tl' }), P.tr = h('div', { class: 'c tr' }),
    h('div', { class: 'c bl live' }, 'live feed'), P.br = h('div', { class: 'c br' }));
  P.center = h('div', { class: 'vs-center' });
  P.labels = h('div', { class: 'vs-center', style: { display: 'block' } });
  P.count = h('div', { class: 'vs-count hidden', 'aria-live': 'off' }, P.countNum = h('b', {}, '1.5'), h('span', {}, 'sec'));
  P.info = h('div', { class: 'panel info' });
  stage.append(h('div', { class: 'play rise' },
    h('div', { class: 'hud' },
      h('div', { class: 'hud-box' }, h('div', { class: 'eyebrow' }, 'Score'), P.score),
      h('div', { class: 'segs' }, P.segs),
      h('div', { class: 'hud-box r' }, h('div', { class: 'eyebrow' }, 'Observation'), P.obs)),
    h('div', { class: 'px-grid' }, h('div', { class: 'vs-wrap' }, vs, P.ov, P.labels, P.count, P.center), P.info)));
  const ro = new ResizeObserver(sizeVS); ro.observe(vs); sizeVS();
  vs.addEventListener('pointerdown', (e) => onVsPointer(e, 'down'));
  vs.addEventListener('pointermove', (e) => onVsPointer(e, 'move'));
  vs.addEventListener('pointerup', (e) => onVsPointer(e, 'up'));
  vs.addEventListener('pointercancel', (e) => onVsPointer(e, 'up'));
  if (!loopOn) { loopOn = true; requestAnimationFrame(loop); }
}
function sizeVS() { if (!vs) return; const r = vs.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); vs.width = Math.max(1, Math.round(r.width * dpr)); vs.height = vs.width; vsScale = vs.width / 400; }
function loop(now) {
  if (!vs || !vs.isConnected) { loopOn = false; return; }
  const T = TESTS[S.i];
  if (T && data) {
    c.setTransform(vsScale, 0, 0, vsScale, 0, 0);
    T.draw.call(T, (now - t0) / 1000, data, phase, phase === 'reveal' ? data.guess : currentGuess());
    if (phase === 'run' && T.key === 'horizon' && (now - data.t0) / 1000 > data.T + 1.6) lockIn(null);
    if (phase === 'show' && data.shownAt) P.countNum.textContent = (Math.max(0, SHOW_MS - (performance.now() - data.shownAt)) / 1000).toFixed(1);
  }
  requestAnimationFrame(loop);
}
function colorSeg(i, pts) { const el = P.segs[i]; el.classList.remove('now'); el.style.background = scoreColor(pts); el.style.boxShadow = `0 0 12px ${scoreColor(pts)}`; }
function telemetry(r) {
  const sec = `${r.pick(['ORION', 'CYGNUS', 'LYRA', 'DRACO', 'VELA', 'CARINA'])}-${r.int(10, 99)}${r.pick(['A', 'B', 'C', 'X'])}`;
  return { tl: `sector ${sec}`, tr: `RA ${r.int(0, 23)}h ${r.int(0, 59)}m · DEC ${r.chance(0.5) ? '+' : '−'}${r.int(0, 89)}°`, br: `Δ ${r.float(0.001, 0.09).toFixed(3)} AU` };
}

function start() { F.sound.blip(); buildPlay(); enterTest(); }
function enterTest() {
  const i = S.i, T = TESTS[i];
  const rr = S.reroll && S.reroll.i === i ? S.reroll.n : 0;
  const r = F.rng(`${ID}:${S.seed}:${i}${rr ? `:r${rr}` : ''}`);
  data = T.setup(r); data.guess = null;
  const tel = telemetry(r); P.tl.textContent = tel.tl; P.tr.textContent = tel.tr; P.br.textContent = tel.br;
  P.tr.classList.remove('tgt', 'hidden'); P.count.classList.add('hidden');
  if (T.key === 'orbit') { P.tl.textContent = data.name; P.tr.textContent = `target ${data.target}° ${data.cw ? '↻' : '↺'}`; P.tr.classList.add('tgt'); }
  if (T.key === 'split') { P.tr.textContent = `target ${data.tp} | ${100 - data.tp}`; P.tr.classList.add('tgt'); }
  P.segs.forEach((el, k) => el.classList.toggle('now', k === i));
  P.obs.textContent = `${i + 1}/${COUNT}`;
  P.center.innerHTML = ''; P.labels.innerHTML = '';
  phase = T.action ? 'ready' : 'answer';
  buildInfo(T);
  if (T.action) {
    const b = h('button', { class: 'btn big', onclick: () => { b.remove(); trigger(); } }, T.action);
    P.center.append(b); setTimeout(() => b.focus({ preventScroll: true }), 50);
  } else markStarted(false);
}
function markStarted(armed) {
  if (!F.isDaily) return;
  const n = S.reroll && S.reroll.i === S.i ? S.reroll.n : 0;
  F.progress.set(ID, { results: S.results, cur: S.i, armed: !!armed, reroll: n });
}

function buildInfo(T) {
  P.info.innerHTML = '';
  P.info.classList.remove('rise'); void P.info.offsetWidth; P.info.classList.add('rise');
  const ctrl = h('div', { class: 'ctrl' });
  P.lock = h('button', { class: 'btn wide lock', onclick: () => tryLock() }, 'Lock in');
  P.ctrlGet = () => null;
  if (T.control === 'number') {
    const inp = h('input', { class: 'input', type: 'number', inputmode: 'numeric', min: '0', max: '999', placeholder: '?', 'aria-label': 'Your count', disabled: true });
    const step = (d) => { const v = Math.max(0, (parseInt(inp.value, 10) || 0) + d); inp.value = v; F.sound.click(); };
    ctrl.append(h('div', { class: 'numrow' }, h('button', { class: 'step', onclick: () => step(-1), 'aria-label': 'minus one' }, '−'), inp, h('button', { class: 'step', onclick: () => step(1), 'aria-label': 'plus one' }, '+')));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); tryLock(); } });
    P.ctrlGet = () => (inp.value === '' ? null : Math.max(0, parseInt(inp.value, 10)));
    P.enable = () => { inp.disabled = false; inp.focus({ preventScroll: true }); };
  } else if (T.control === 'tap') {
    P.tapBtn = h('button', { class: 'btn wide tap', disabled: true, onclick: () => doTap() }, 'Tap');
    ctrl.append(P.tapBtn, h('p', { class: 'hint center' }, 'or press Space'));
    P.lock = null;
  } else if (T.control === 'orbit') {
    const d = data;
    P.selBtns = [1, 2].map((k) => h('button', { class: `sat-pick s${k}`, onclick: () => selectSat(k), 'aria-label': `Select satellite S${k}` }, `S${k}`));
    const nudgeBtn = (dir) => h('button', { class: 'step nudge', 'aria-label': dir < 0 ? 'Move anticlockwise' : 'Move clockwise', onpointerdown: (e) => holdNudge(e, dir), onclick: (e) => { if (e.detail === 0) nudge(dir); } }, dir < 0 ? '↺' : '↻');
    ctrl.append(
      h('div', { class: 'target' }, h('div', { class: 'readout' }, `${d.target}°`),
        h('div', { class: 'dir' }, h('b', {}, d.cw ? '↻ clockwise' : '↺ anticlockwise'), ' from ', h('b', { class: 'c1' }, 'S1'), ' to ', h('b', { class: 'c2' }, 'S2'))),
      h('div', { class: 'sat-row' }, nudgeBtn(-1), ...P.selBtns, nudgeBtn(1)),
      h('p', { class: 'hint center', style: { marginBottom: 0 } }, 'Drag a satellite along its orbit. Fine-tune with ↺ ↻ or the arrow keys.'));
    P.ctrlGet = () => Math.round(T.measure(d)) % 360;
    selectSat(1);
  } else if (T.control === 'split') {
    const sl = h('input', { class: 'range', type: 'range', min: String(data.minX), max: String(data.maxX), step: '0.25', value: String(data.start.toFixed(2)), 'aria-label': 'Laser position' });
    sl.addEventListener('input', () => { if (Math.random() < 0.3) sfx.tap(); });
    ctrl.append(h('div', { class: 'target' }, h('div', { class: 'readout' }, `${data.tp} : ${100 - data.tp}`), h('div', { class: 'dir' }, 'left piece : right piece')),
      h('p', { class: 'hint', style: { marginTop: 0 } }, 'Drag on the viewscreen or use the slider.'), sl);
    P.slider = sl; P.ctrlGet = () => parseFloat(sl.value);
    sl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); tryLock(); } });
  } else {
    const o = T.control;
    const ro = h('div', { class: 'readout' }, `${o.def}${o.unit}`);
    const sl = h('input', { class: 'range', type: 'range', min: String(o.min), max: String(o.max), step: '1', value: String(o.def), 'aria-label': T.name });
    sl.addEventListener('input', () => { ro.textContent = `${sl.value}${o.unit}`; if (Math.random() < 0.25) sfx.tap(); });
    sl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); tryLock(); } });
    ctrl.append(ro, sl);
    P.ctrlGet = () => parseInt(sl.value, 10);
    setTimeout(() => sl.focus({ preventScroll: true }), 60);
  }
  P.result = h('div', { class: 'result hidden', 'aria-live': 'polite' });
  P.info.append(h('div', { class: 'eyebrow acc' }, `Observation ${S.i + 1} of ${COUNT}`), h('h3', {}, T.name), h('p', { class: 'instr' }, T.instr ? T.instr(data) : T.intro), ctrl, ...[P.lock, P.result].filter(Boolean));
  if (P.lock && T.control === 'number') P.lock.disabled = true;
}
function currentGuess() { return P.ctrlGet ? P.ctrlGet() : null; }
function onVsPointer(e, kind) {
  const T = TESTS[S.i];
  if (!T || !data) return;
  const r = vs.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 400, y = ((e.clientY - r.top) / r.height) * 400;
  if (T.control === 'split') {
    if (phase !== 'answer' || !P.slider || kind === 'up' || (kind === 'move' && !(e.buttons & 1))) return;
    P.slider.value = String(clamp(x, data.minX, data.maxX));
  } else if (T.control === 'orbit') {
    const d = data, ang = Math.atan2(y - 200, x - 200), rad = Math.hypot(x - 200, y - 200);
    const gap = (a) => Math.atan2(Math.sin(a - ang), Math.cos(a - ang));
    if (kind === 'down') {
      if (phase !== 'answer' || rad < 90 || rad > 215) return;
      const k = Math.abs(gap(d.s1)) <= Math.abs(gap(d.s2)) ? 1 : 2;
      if (Math.abs(gap(d['s' + k])) > 0.42) return;
      d.drag = k; d.grab = gap(d['s' + k]); selectSat(k);
      try { vs.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault(); vs.style.cursor = 'grabbing';
    } else if (kind === 'move') {
      if (d.drag && phase === 'answer') {
        const key = 's' + d.drag, prev = d[key];
        d[key] = prev + gap(prev - d.grab) * -1;   // follow the pointer, keeping the grab offset, without wrapping jumps
        if (Math.abs(d[key] - prev) > 0.03 && Math.random() < 0.35) sfx.tap();
      } else {
        const near = phase === 'answer' && rad > 90 && rad < 215 && Math.min(Math.abs(gap(d.s1)), Math.abs(gap(d.s2))) < 0.42;
        vs.style.cursor = near ? 'grab' : '';
      }
    } else { d.drag = 0; vs.style.cursor = ''; }
  }
}
function selectSat(k) {
  if (!data || TESTS[S.i].control !== 'orbit') return;
  data.sel = k;
  (P.selBtns || []).forEach((b, i) => b.classList.toggle('on', i + 1 === k));
}
function nudge(dir, step = 1) {
  if (phase !== 'answer' || !data || TESTS[S.i].control !== 'orbit') return;
  data['s' + data.sel] += dir * step * DEG; sfx.tap();
}
let nudgeTimer = 0;
function holdNudge(e, dir) {
  e.preventDefault(); nudge(dir);
  clearTimeout(nudgeTimer);
  const stop = () => { clearTimeout(nudgeTimer); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
  const rep = () => { nudge(dir); nudgeTimer = setTimeout(rep, 55); };
  nudgeTimer = setTimeout(rep, 380);
  addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
}
function trigger() {
  const T = TESTS[S.i];
  markStarted(true);
  if (T.key === 'cluster') {
    sfx.scan(); phase = 'show'; data.shownAt = performance.now();
    P.countNum.textContent = (SHOW_MS / 1000).toFixed(1); P.count.classList.remove('hidden'); P.tr.classList.add('hidden');
    const d0 = data;
    setTimeout(() => {
      P.count.classList.add('hidden'); P.tr.classList.remove('hidden');
      if (phase !== 'show' || data !== d0) return;
      phase = 'answer'; P.enable(); P.lock.disabled = false;
    }, SHOW_MS);
  } else if (T.key === 'horizon') {
    sfx.launch(); phase = 'run'; data.t0 = performance.now(); P.tapBtn.disabled = false; P.tapBtn.focus({ preventScroll: true });
  }
}
function doTap() { if (phase !== 'run') return; sfx.tap(); lockIn(performance.now() - data.t0); }
function tryLock() { if (phase !== 'answer') return; const v = currentGuess(); if (v == null || Number.isNaN(v)) { F.sound.bad(); return; } lockIn(v); }
document.addEventListener('keydown', (e) => {
  if (!S) return;
  if ((e.code === 'Space' || e.key === 'Enter') && phase === 'run') { e.preventDefault(); doTap(); return; }
  if (phase === 'answer' && TESTS[S.i] && TESTS[S.i].control === 'orbit' && !F.typing() && !$('.modal-back')) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); nudge(-1, e.shiftKey ? 5 : 1); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); nudge(1, e.shiftKey ? 5 : 1); return; }
    if (e.key === '1' || e.key === '2') { selectSat(+e.key); return; }
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); tryLock(); return; }
  }
  if (e.key === 'Enter' && phase === 'reveal' && !/^(BUTTON|INPUT|A)$/.test(e.target.tagName) && performance.now() - revealAt > 350) { e.preventDefault(); next(); }
});

function lockIn(guess) {
  if (phase === 'reveal') return;
  const T = TESTS[S.i];
  phase = 'reveal'; revealAt = performance.now(); sfx.lock();
  data.guess = guess; if (T.key === 'horizon') data.tap = guess;
  const res = T.score(data, guess);
  S.results[S.i] = { key: T.key, pts: res.pts, detail: res.detail, short: res.short };
  if (F.isDaily) F.progress.set(ID, { results: S.results, cur: -1 });
  if (P.tapBtn) P.tapBtn.disabled = true;
  if (P.lock) P.lock.classList.add('hidden');
  $$('input,button.step,button.sat-pick', P.info).forEach((el) => (el.disabled = true));
  if (data) data.drag = 0;
  // labels on the viewscreen
  P.labels.innerHTML = '';
  if (T.labels && guess != null) T.labels(data, guess).forEach((L) => P.labels.append(h('div', { class: 'vs-label popin', style: { left: (L.x / 4) + '%', top: (L.y / 4) + '%', color: L.color } }, L.text)));
  else if (T.key === 'cluster') P.labels.append(h('div', { class: 'vs-label popin', style: { left: '50%', top: '50%', color: '#fff' } }, `${data.n} stars`));
  // result block
  const ptsEl = h('b', {}, '0');
  P.result.style.setProperty('--sc', scoreColor(res.pts));
  P.result.append(h('div', { class: 'res-pts' }, ptsEl, h('span', {}, 'points')), h('p', { class: 'res-detail' }, res.detail),
    h('button', { class: 'btn wide', style: { marginTop: '16px' }, onclick: next }, S.i === COUNT - 1 ? 'Complete mission' : 'Next observation'));
  P.result.classList.remove('hidden');
  F.countUp(ptsEl, res.pts, { dur: 700 }).then(() => sfx.chime(res.pts));
  const from = total() - res.pts;
  F.countUp(P.score, total(), { from, dur: 700 });
  colorSeg(S.i, res.pts);
  if (res.pts >= 90) { const r = vs.getBoundingClientRect(); F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 34, colors: ['#39e7ff', '#a98bff', '#ffffff', '#ff6fc0'], speed: 7, g: 0.05, size: 3 }); }
  setTimeout(() => { const b = P.result.querySelector('.btn'); if (b) b.focus({ preventScroll: true }); }, 80);
}
function next() {
  if (phase !== 'reveal') return;
  F.sound.click(); S.i++; data = null; phase = 'idle'; S.reroll = null;
  if (S.i >= COUNT) finish(); else enterTest();
}

/* ---------- results ---------- */
function finish() {
  phase = 'done';
  const score = total();
  if (F.isDaily) F.stats.recordDaily(ID, { score, label: `${score} (${gradeOf(score)[1]})`, state: { seed: S.seed, i: COUNT, results: S.results } });
  else F.stats.recordUnlimited(ID, score);
  renderResults(false);
}
function shareText(score) {
  const gr = gradeOf(score)[1];
  const head = F.isDaily ? `${g.emoji} Parallax #${F.dayNumber()}` : `${g.emoji} Parallax ∞ seed ${S.seed}`;
  const lines = S.results.map((r, i) => { const k = Math.round(r.pts / 20); return `${TESTS[i].emoji} ${'🟦'.repeat(k)}${'⬛'.repeat(5 - k)} ${r.pts}`; });
  const url = F.siteUrl();
  return `${head} — ${score}/${MAX} · ${gr}\n${lines.join('\n')}${url ? '\n' + url : ''}`;
}
function renderResults(already) {
  document.body.classList.remove('playing'); stage.innerHTML = ''; vs = null;
  const score = total(), [, letter, flavor] = gradeOf(score);
  const scoreEl = h('span', {}, already ? String(score) : '0');
  const gradeEl = h('div', { class: 'grade' }, already ? letter : '?');
  const share = h('button', { class: 'btn', onclick: () => F.share(shareText(score)) }, 'Share log');
  const again = F.isDaily ? h('a', { class: 'btn ghost', href: `${g.url}?mode=unlimited` }, 'Free flight ∞') : h('button', { class: 'btn ghost', onclick: () => { newUnlimited(); start(); } }, 'New mission');
  stage.append(h('div', { class: 'narrow results' },
    h('div', { class: 'panel accent rise center' },
      h('div', { class: 'eyebrow acc' }, F.isDaily ? (already ? `Mission log #${F.dayNumber()} · already filed` : `Mission log #${F.dayNumber()} · complete`) : `Free flight · seed ${S.seed}`),
      h('div', { class: 'grade-wrap' }, h('div', { class: 'ring' }, h('div', { class: 'moon' })), h('div', { class: 'ring r2' }), gradeEl),
      h('div', { class: 'px-score' }, scoreEl, h('small', {}, ` / ${MAX}`)),
      h('p', { class: 'muted', style: { margin: '6px 0 0' } }, flavor),
      h('div', { class: 'px-rows', style: { textAlign: 'left' } }, S.results.map((r, i) => h('div', { class: `px-row rise d${i + 2}` },
        h('span', { class: 'e' }, TESTS[i].emoji),
        h('div', { style: { minWidth: 0 } }, h('div', { class: 'nm' }, TESTS[i].name), h('div', { class: 'dt' }, r.detail)),
        h('div', { class: 'bar' }, h('i', { style: { '--w': r.pts + '%', '--d': 0.15 + i * 0.1 + 's' } })),
        h('b', { style: { color: scoreColor(r.pts) } }, r.pts)))),
      h('div', { class: 'btn-row', style: { marginTop: '26px' } }, share, again),
      F.isDaily ? h('div', { style: { marginTop: '18px' } }, F.nextTide('mission')) : null),
    F.moreGames(ID)));
  if (!already) {
    F.countUp(scoreEl, score, { dur: 1300, onTick: () => F.sound.tick() }).then(() => {
      gradeEl.textContent = letter; gradeEl.classList.add('popin');
      const r = gradeEl.getBoundingClientRect();
      F.fx.burst(r.left + r.width / 2, r.top + r.height / 2, { n: score >= 340 ? 50 : 20, colors: ['#39e7ff', '#a98bff', '#ffffff', '#ffb547'], speed: 8, g: 0.04, size: 3 });
      score >= 400 ? F.sound.great() : F.sound.good();
    });
  }
  scrollTo({ top: 0, behavior: 'smooth' });
}

function showHelp() {
  F.modal({ title: 'How to play', body: h('div', {},
    h('p', {}, 'Five quick observations test your eye and your sense of timing. Each is scored out of 100.'),
    h('ul', { class: 'rules' }, TESTS.map((T) => h('li', {}, h('b', {}, `${T.emoji} ${T.name}: `), T.intro))),
    h('h4', {}, 'Grades'),
    h('p', {}, 'S ≥ 450 · A ≥ 400 · B ≥ 340 · C ≥ 270 · D ≥ 190 · F below.'),
    h('h4', {}, 'Daily & unlimited'),
    h('p', {}, 'The daily mission is identical for everyone and resets every 24 hours at 12am GMT. Free-flight (unlimited) mode generates new missions forever, each with a shareable seed.')) });
}

boot();
})();
