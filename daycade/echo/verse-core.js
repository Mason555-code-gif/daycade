/* =========================================================
   Verse — rhyme engine (no UI). Works in the browser and in Node.
   Pronunciations: CMU Pronouncing Dictionary. Word list: SCOWL.
   A rhyme is judged by SOUND, from the last stressed vowel to the end.
   ========================================================= */
(function (root) {
'use strict';

const DEC = { b:'B',c:'CH',d:'D',D:'DH',f:'F',g:'G',h:'HH',j:'JH',k:'K',l:'L',m:'M',n:'N',N:'NG',p:'P',r:'R',s:'S',S:'SH',t:'T',T:'TH',v:'V',w:'W',y:'Y',z:'Z',Z:'ZH',
  A:'AA1','@':'AE1','^':'AH1',O:'AO1',W:'AW1',I:'AY1',E:'EH1',R:'ER1',e:'EY1',i:'IH1',Y:'IY1',o:'OW1',Q:'OY1',u:'UH1',U:'UW1',
  1:'AA0',2:'AE0',3:'AH0',4:'AO0',5:'AW0',6:'AY0',7:'EH0',8:'ER0',9:'EY0','!':'IH0',$:'IY0','%':'OW0','&':'OY0','*':'UH0','+':'UW0' };
const isV = (t) => /\d$/.test(t);
const stressed = (t) => t.endsWith('1');
const base = (t) => t.replace(/\d$/, '');

const FAM = { M:'N', N:'N', NG:'N', B:'P', P:'P', D:'T', T:'T', G:'K', K:'K', V:'F', F:'F', DH:'TH', TH:'TH', Z:'S', S:'S', ZH:'SH', SH:'SH', JH:'CH', CH:'CH' };
// unstressed vowels that all sound like a schwa in running speech
const normV = (t) => stressed(t) ? t : (/^(AH|IH|EH|UH|AX)0$/.test(t) ? 'X0' : t);

/* words whose stressed "a" is long (as in "father") in most English accents of England */
const BATH = new Set(('bath baths path paths pass passed passing past grass glass class brass last fast cast vast mast blast ask asked task mask flask cask basket castle ' +
  'dance danced dancer dancing chance glance france lance trance advance advanced enhance prance branch ranch blanch ' +
  'cant shant plant grant chant slant aunt answer half calf laugh laughed staff giraffe graph rather after craft draft raft shaft ' +
  'master plaster disaster nasty example sample command demand remand slander').split(' '));
const FUNC = new Set('a an the it its him her them you me us to of in on at is as or and for by up be so do we he she my your our their this that with'.split(' '));

function decode(enc) { return [...enc].map((c) => DEC[c]); }

function makeEngine(raw) {
  const W = new Map();               // word -> { lv, prons: [[tokens]] }
  for (const line of raw.split('\n')) {
    const parts = line.split(','); const w = parts[0];
    W.set(w, { lv: parseInt(parts[1], 10), derived: parts[1].endsWith('d'), prons: parts.slice(2).map(decode) });
  }

  // pronunciations the dictionary is missing: SHALL can also be said "shawl"; STAT and SHAT aren't listed at all
  const ADD = { shall: ['SH AO1 L'], stat: ['S T AE1 T'], stats: ['S T AE1 T S'], shat: ['SH AE1 T'] };
  for (const [w, ps] of Object.entries(ADD)) { if (!W.has(w)) W.set(w, { lv: 7, derived: true, prons: [] }); for (const p of ps) { const tk = p.split(' '); if (!W.get(w).prons.some((q) => q.join(' ') === p)) W.get(w).prons.push(tk); } }
  const rimeIdx = (tk) => { for (let i = tk.length - 1; i >= 0; i--) if (isV(tk[i]) && stressed(tk[i])) return i; for (let i = tk.length - 1; i >= 0; i--) if (isV(tk[i])) return i; return 0; };
  // poor, pour and tour sound the same for most people (the "cure-force" merger): UH/UW before a final R counts as AO
  const merge = (tk) => tk.map((t, i) => (/^(UH|UW)1$/.test(t) && tk[i + 1] === 'R' && (i + 2 >= tk.length || !isV(tk[i + 2])) ? 'AO1' : t));
  const rimeKey = (tk) => merge(tk.slice(rimeIdx(tk))).map(normV).join(' ');
  const syllables = (tk) => tk.filter(isV).length;

  // British-ish variants: R after a vowel goes silent. In the South, BATH words take the "father" vowel;
  // in the North, the STRUT vowel is the same as FOOT, so dull rhymes with bull and cut with put.
  function uk(tk, word, north) {
    let out = tk.slice();
    if (!north && word && BATH.has(word)) { const i = out.indexOf('AE1'); if (i >= 0) out[i] = 'AA1'; }
    if (north) out = out.map((t) => (t === 'AH1' ? 'UH1' : t));
    const res = [];
    for (let i = 0; i < out.length; i++) {
      const t = out[i];
      if (t === 'R' && i > 0 && isV(out[i - 1]) && (i === out.length - 1 || !isV(out[i + 1]))) {
        const p = res[res.length - 1], s = p.slice(-1);
        const m = { EH: 'EA', IH: 'IA', UH: 'AO', IY: 'IA', EY: 'EA', UW: 'AO' }[base(p)];
        if (m) res[res.length - 1] = m + s;
        continue;
      }
      if (t === 'ER0') { res.push('AH0'); continue; }
      res.push(t);
    }
    return res;
  }

  // near rhyme: same vowels, consonants in the same family; final cluster may drop a trailing t/d/s/z
  function groups(rk) {
    const tk = rk.split(' '), g = []; let cur = null;
    for (const t of tk) { if (isV(t)) { if (cur !== null) g.push(cur); g.push(t); cur = ''; } else cur += (FAM[t] || t) + '.'; }
    g.push(cur || ''); return g;
  }
  const loose = (c) => (c === 'CH' ? 'SH' : c);   // CH (and JH, already folded into it) sits right next to SH
  function isNear(a, b) {
    if (a === b) return false;
    const A = groups(a), B = groups(b);
    if (A.length !== B.length) return false;
    for (let i = 0; i < A.length; i++) {
      if (i % 2 === 0) { if (A[i] !== B[i]) return false; continue; }
      if (A[i] === B[i]) continue;
      // a consonant cluster in the middle may differ if the two still share a sound: menTION / secTION (n-sh, k-sh),
      // and "ch" and "sh" count as the same sound there: kiTCHen / miSSion
      if (i !== A.length - 1) { const X = A[i].split('.').filter(Boolean).map(loose), Y = B[i].split('.').filter(Boolean).map(loose); if (X.length && Y.length && X.some((c) => Y.includes(c))) continue; return false; }
      const strip = (s) => s.replace(/(T\.|S\.)$/, '');
      if (!(strip(A[i]) === B[i] || strip(B[i]) === A[i] || (strip(A[i]) === strip(B[i]) && strip(A[i]) !== A[i] && strip(B[i]) !== B[i]))) return false;
    }
    return true;
  }

  /* ---------- autocorrect: strict. One letter (5+ letters) or two (8+), and only if there is exactly one fix ---------- */
  const AZ = 'abcdefghijklmnopqrstuvwxyz';
  function edits1(w) {
    const out = new Set();
    for (let i = 0; i <= w.length; i++) {
      if (i < w.length) out.add(w.slice(0, i) + w.slice(i + 1));
      if (i < w.length - 1) out.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
      for (const c of AZ) { if (i < w.length) out.add(w.slice(0, i) + c + w.slice(i + 1)); out.add(w.slice(0, i) + c + w.slice(i)); }
    }
    out.delete(w); return out;
  }
  function correct(w) {
    if (W.has(w)) return { word: w, fixed: false };
    if (w.length < 5) return null;
    const c1 = [...edits1(w)].filter((x) => W.has(x));
    if (c1.length === 1) return { word: c1[0], fixed: true };
    if (c1.length > 1 || w.length < 8) return null;
    const c2 = new Set(); for (const e of edits1(w)) for (const x of edits1(e)) if (W.has(x) && x !== w) c2.add(x);
    return c2.size === 1 ? { word: [...c2][0], fixed: true } : null;
  }

  const clean = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').trim().split(/\s+/).filter(Boolean);

  // quick+sand, moon+light: the target word with a real word stuck on the front
  // the same word in another spelling: colour/color, organise/organize, theatre/theater, travelled/traveled
  const spellKey = (w) => w.replace(/our(s|ed|ing|ful|less|ite|ites|er|ers)?$/, 'or$1').replace(/is(e|es|ed|ing|er|ers|ation|ations)$/, 'iz$1').replace(/ys(e|es|ed|ing)$/, 'yz$1')
    .replace(/([bt])re(s|d)?$/, '$1er$2').replace(/ll(ed|ing|er|ers)$/, 'l$1').replace(/ogue(s)?$/, 'og$1').replace(/mme(s)?$/, 'm$1').replace(/ence(s)?$/, 'ense$1').replace(/^grey/, 'gray').replace(/^cheque/, 'check');
  const isCompoundOf = (w, t) => w.length > t.length && w.endsWith(t) && W.has(w.slice(0, -t.length)) && w.length - t.length >= 3 &&
    W.get(w).prons.some((p) => W.get(t).prons.some((q) => p.join(' ').endsWith(q.join(' '))));

  /* ---------- the target ---------- */
  function makeTarget(word) {
    const e = W.get(word);
    const prons = e.prons;
    return { word, prons, keys: new Set(prons.map(rimeKey)), ukKeys: new Set(prons.map((p) => rimeKey(uk(p, word)))), nKeys: new Set(prons.map((p) => rimeKey(uk(p, word, true)))), flat: new Set(prons.map((p) => p.join(' '))) };
  }

  const RANK = { mosaic: 6, long: 5, perfect: 4, near: 3, accent: 2, none: 0 };
  const POINTS = { perfect: 10, long: 15, mosaic: 15, near: 5, accent: 5, none: 0 };

  /* judge one typed entry against the target. used = Set of keys already scored. */
  function judge(target, input, used, opts = {}) {
    const words = clean(input);
    if (!words.length) return { kind: 'empty' };
    if (words.length > 4) return { kind: 'long-phrase' };
    const fixed = [];
    const ws = [];
    for (const w of words) {
      const c = correct(w);
      if (!c) return { kind: 'notword', word: w };
      if (c.fixed) fixed.push([w, c.word]);
      ws.push(c.word);
    }
    const display = ws.join(' ');
    const last = ws[ws.length - 1];
    // the target itself, a soundalike of it, or a word built on it (quicksand) is not a rhyme
    const lastE = W.get(last);
    if (last === target.word || spellKey(last) === spellKey(target.word) || isCompoundOf(last, target.word))
      return { kind: 'same', display, fixed };
    // every pronunciation combination (capped)
    let combos = [[]];
    ws.forEach((w, i) => {
      const ps = W.get(w).prons.map((p) => (ws.length > 1 && i === ws.length - 1 && FUNC.has(w)) ? p.map((t) => isV(t) ? base(t) + '0' : t) : p);
      const next = []; for (const c of combos) for (const p of ps) if (next.length < 24) next.push([...c, { w, p }]); combos = next;
    });
    let best = { type: 'none' };
    for (const c of combos) {
      const tk = [], starts = []; for (const { p } of c) { starts.push(tk.length); tk.push(...p); }
      const ri = rimeIdx(tk), lastStart = starts[starts.length - 1];
      const mosaic = ws.length > 1 && ri < lastStart;
      const key = rimeKey(tk);
      const ukKey = rimeKey(uk(tk, ws.length === 1 ? ws[0] : null)), nKey = rimeKey(uk(tk, null, true));
      let type = 'none';
      if (target.keys.has(key)) type = mosaic ? 'mosaic' : (syllables(c[c.length - 1].p) >= 3 ? 'long' : 'perfect');
      else if ([...target.keys].some((k) => isNear(k, key))) type = 'near';
      else if (target.ukKeys.has(ukKey) || target.nKeys.has(nKey)) type = 'accent';
      if (opts.hard && (type === 'near' || type === 'accent')) type = 'none';
      if (RANK[type] > RANK[best.type]) best = { type, mosaic };
    }
    const repeatKey = best.mosaic ? display : last;
    if (used && used.has(repeatKey)) return { kind: 'repeat', display, fixed, key: repeatKey, tail: last };
    if (best.type === 'none') return { kind: 'none', display, fixed };
    return { kind: 'rhyme', type: best.type, points: POINTS[best.type], display, fixed, key: repeatKey, tail: last, phrase: ws.length > 1 };
  }

  /* all single-word perfect rhymes for the target (for the end screen) */
  /* one-time index of every word's rhyme keys, so lookups are fast even for dozens of target words */
  let IX = null;
  function index() {
    if (IX) return IX;
    const items = [], byKey = new Map();
    for (const [w, e] of W) {
      const it = { w, lv: e.lv, keys: e.prons.map(rimeKey), uks: e.prons.map((p) => rimeKey(uk(p, w))), nks: e.prons.map((p) => rimeKey(uk(p, null, true))), syl: e.prons.map(syllables), flat: e.prons.map((p) => p.join(' ')) };
      items.push(it);
      for (const k of new Set(it.keys)) { if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(it); }
    }
    return (IX = { items, byKey });
  }
  const skip = (it, target, maxLv) => it.lv > maxLv || it.w === target.word || spellKey(it.w) === spellKey(target.word) || (it.w.endsWith(target.word) && isCompoundOf(it.w, target.word));
  function perfectRhymes(target, maxLv = 5) {
    const ix = index(), seen = new Set(), out = [];
    for (const k of target.keys) for (const it of ix.byKey.get(k) || []) if (!seen.has(it) && !skip(it, target, maxLv)) { seen.add(it); out.push({ w: it.w, lv: it.lv, syl: it.syl[0] }); }
    return out.sort((a, b) => a.lv - b.lv || a.w.localeCompare(b.w));
  }

  /* every rhyme for the target, by type (for the results screen) */
  const PRON = ['it', 'him', 'her', 'me', 'you', 'them', 'us', 'up', 'in', 'on'];
  function allRhymes(target, maxLv = 5, withMosaic = true) {
    const ix = index(), out = { perfect: [], long: [], mosaic: [], near: [] }, tk = [...target.keys];
    const nearKeys = new Set(); for (const k of ix.byKey.keys()) if (!target.keys.has(k) && tk.some((t) => isNear(t, k))) nearKeys.add(k);
    for (const it of ix.items) {
      if (skip(it, target, maxLv)) continue;
      const pi = it.keys.findIndex((k) => target.keys.has(k));
      if (pi >= 0) out[it.syl[pi] >= 3 ? 'long' : 'perfect'].push({ w: it.w, lv: it.lv });
      else if (it.keys.some((k) => nearKeys.has(k))) out.near.push({ w: it.w, lv: it.lv });
      else if (it.uks.some((k) => target.ukKeys.has(k)) || it.nks.some((k) => target.nKeys.has(k))) out.near.push({ w: it.w, lv: it.lv, accent: true });
    }
    if (!withMosaic) { for (const k in out) out[k].sort((a, b) => a.lv - b.lv || a.w.localeCompare(b.w)); return out; }
    // mosaic examples: a word plus a little unstressed word, rhyming across the gap
    const pr = PRON.map((p) => [p, W.get(p) && W.get(p).prons[0].map((t) => isV(t) ? base(t) + '0' : t)]).filter((x) => x[1]);
    for (const [w, e] of W) {
      if (e.lv > 3 || out.mosaic.length >= 40) continue;
      const p0 = e.prons[0];
      for (const [pw, pp] of pr) {
        const tk = [...p0, ...pp];
        if (rimeIdx(tk) < p0.length && target.keys.has(rimeKey(tk))) { out.mosaic.push({ w: w + ' ' + pw, lv: e.lv }); break; }
      }
    }
    for (const k in out) out[k].sort((a, b) => a.lv - b.lv || a.w.localeCompare(b.w));
    return out;
  }
  /* do two targets rhyme with each other? (so a new word is really new) */
  const rhymesWith = (a, b) => [...a.keys].some((k) => b.keys.has(k) || [...b.keys].some((j) => isNear(k, j)));

  /* words that make good daily targets: common, short, plenty of perfect rhymes */
  const BLOCK = /^(rape|nazi|slut|whore|bitch|dick|cock|cunt|fag|piss|shit|fuck|crap|damn|hell|kill|dead|die|gun|bomb|drug|sex|porn|tit|ass|arse|butt|poo|pee|wank|kike|spic|gook|homo|nig|negro|jew|gay)/;
  let poolCache = null;
  function targetPool() {
    if (poolCache) return poolCache;
    const byKey = new Map();
    for (const [w, e] of W) if (e.lv <= 4 && !e.derived) for (const k of new Set(e.prons.map(rimeKey))) byKey.set(k, (byKey.get(k) || 0) + 1);
    const pool = [];
    for (const [w, e] of W) {
      if (e.lv > 2 || e.derived || w.length < 3 || w.length > 7 || FUNC.has(w) || BLOCK.test(w) || /(s|ed|ing|ly)$/.test(w) || e.prons.length > 1) continue;
      const p = e.prons[0], syl = syllables(p); if (syl > 2) continue;
      if ((byKey.get(rimeKey(p)) || 0) >= 30) pool.push(w);
    }
    return (poolCache = pool.sort());
  }

  /* spelling of the rhyming ending, e.g. band -> "and", banned -> "anned" */
  const spelling = (w) => { let core = w, tail = ''; const m = w.match(/[^aeiou](ed|es|e)$/); if (m) { tail = m[1]; core = w.slice(0, -tail.length); } return ((core.match(/[aeiouy]+[^aeiouy]*$/) || [core])[0]) + tail; };

  return { W, judge, makeTarget, perfectRhymes, allRhymes, rhymesWith, targetPool, spelling, correct, isNear, rimeKey, uk, has: (w) => W.has(w), POINTS };
}

root.VerseEngine = { makeEngine };
if (typeof module !== 'undefined') module.exports = { makeEngine };
})(typeof window !== 'undefined' ? window : globalThis);
