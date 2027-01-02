// Marble Match rules and tracks. No drawing here, so test.js can play it without a screen.
const MM = (() => {
const W = 360, H = 540, D = 27, TOUCH = .6, PACE = 1.1, SHOW = .32; // SHOW: share of the track the line keeps filled while more marbles are waiting off the board

// ---- Tracks. Each gives a line of points and where the launcher sits. ----
function rounded(pts, r) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by), q = Math.min(r, la / 2, lc / 2);
    const p = [bx + (ax - bx) / la * q, by + (ay - by) / la * q], e = [bx + (cx - bx) / lc * q, by + (cy - by) / lc * q];
    // right-angle corners only, so a quarter circle fits exactly
    const ox = p[0] + e[0] - bx, oy = p[1] + e[1] - by;
    for (let k = 0; k <= 14; k++) { const t = k / 14 * Math.PI / 2; out.push([ox + (p[0] - ox) * Math.cos(t) + (e[0] - ox) * Math.sin(t), oy + (p[1] - oy) * Math.cos(t) + (e[1] - oy) * Math.sin(t)]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
function spiral(turns, rx0, rx1, ry0, ry1, wob, lead) {
  const out = [], n = 420, cx = 180, cy = 270;
  for (let i = 0; i <= n; i++) { const t = i / n, a = -Math.PI / 2 + t * turns * 2 * Math.PI, m = 1 + wob * Math.cos(4 * a); out.push([cx + (rx0 + (rx1 - rx0) * t) * m * Math.cos(a), cy + (ry0 + (ry1 - ry0) * t) * m * Math.sin(a)]); }
  return lead.concat(out);
}
const TRACKS = [
  { name: 'Switchback', at: [180, 452], flip: 'h', pts: () => rounded([[-24, 40], [326, 40], [326, 108], [34, 108], [34, 176], [326, 176], [326, 244], [34, 244], [34, 312], [300, 312]], 34) },
  { name: 'Spiral', at: [180, 270], flip: 'hv', pts: () => spiral(2.1, 160, 74, 244, 112, 0, [[-24, 26]]) },
  { name: 'Two shores', at: [180, 270], flip: 'hv', pts: () => rounded([[-24, 36], [328, 36], [328, 104], [32, 104], [32, 436], [328, 436], [328, 504], [60, 504]], 34) },
  { name: 'Courtyard', at: [180, 262], flip: 'hv', pts: () => rounded([[-24, 30], [332, 30], [332, 510], [28, 510], [28, 84], [278, 84], [278, 456], [82, 456], [82, 168]], 44) },
  { name: 'Organ pipes', at: [180, 290], flip: 'hv', pts: () => rounded([[36, -24], [36, 504], [104, 504], [104, 50], [256, 50], [256, 504], [324, 504], [324, 90]], 34) },
  { name: 'Horseshoe', at: [180, 236], flip: 'hv', pts: () => rounded([[30, -24], [30, 508], [330, 508], [330, 36], [88, 36], [88, 446], [272, 446], [272, 120]], 46) },
  { name: 'Ripple', at: [180, 270], flip: 'hv', pts: () => spiral(2.05, 152, 76, 232, 112, .05, [[-24, 24]]) },
];
function track(i, fx, fy) {
  const t = TRACKS[i], f = p => [fx ? W - p[0] : p[0], fy ? H - p[1] : p[1]], raw = t.pts().map(f), P = [], step = 2;
  let carry = 0; // resample to even steps so distance along the track is exact
  P.push(raw[0]);
  for (let k = 1; k < raw.length; k++) { const a = raw[k - 1], b = raw[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = step - carry; for (; d <= l; d += step) P.push([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]); carry = l - (d - step); }
  const L = (P.length - 1) * step;
  return { name: t.name, L, P, at: f(t.at), pos(s) {
    const u = Math.max(0, Math.min(P.length - 1.001, s / step)), i = u | 0, k = u - i, a = P[i], b = P[i + 1];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; } };
}

// ---- Levels ----
const DIFF = {
  easy:   { name: 'Easy',   col: lv => lv < 5 ? 3 : lv < 20 ? 4 : 5, n: lv => 42 + 1.4 * lv, v: lv => 13 + .16 * lv, run: [.3, .45, .25], power: .07, brake: .5 },
  medium: { name: 'Medium', col: lv => lv < 4 ? 4 : lv < 25 ? 5 : 6, n: lv => 56 + 1.6 * lv, v: lv => 17 + .2 * lv, run: [.45, .42, .13], power: .055, brake: .6 },
  hard:   { name: 'Hard',   col: lv => lv < 8 ? 5 : 6, n: lv => 68 + 1.8 * lv, v: lv => 21 + .25 * lv, run: [.58, .36, .06], power: .045, brake: .75 },
};
function level(lv, diff) {
  const d = DIFF[diff], c = Math.min(lv, 40), i = (lv - 1) % TRACKS.length, lap = Math.floor((lv - 1) / TRACKS.length);
  const f = TRACKS[i].flip, fx = lap % 2 === 1, fy = f === 'hv' && (lap >> 1) % 2 === 1, t = track(i, fx, fy);
  return { lv, diff, track: t, colors: d.col(lv), n: Math.round(d.n(c) ), v: d.v(c) * PACE * t.L / 1900, run: d.run, power: d.power, brake: d.brake };
}

// ---- One game ----
class Game {
  constructor(cfg, rnd = Math.random) {
    Object.assign(this, { cfg, rnd, t: cfg.track, b: [], shots: [], ev: [], state: 'play', intro: true, slow: 0, back: 0, recoil: 0, score: 0, streak: 0, wait: 0, bestChain: 0 });
    let c = -1, n = 0;
    while (n < cfg.n) {
      let k; do k = rnd() * cfg.colors | 0; while (k === c); c = k;
      const r = rnd(), run = r < cfg.run[0] ? 1 : r < cfg.run[0] + cfg.run[1] ? 2 : 3;
      for (let j = 0; j < run && n < cfg.n; j++, n++) this.b.push({ c, s: 0, w: 1, p: n > 6 && rnd() < cfg.power ? ['slow', 'back', 'blast'][rnd() * 3 | 0] : '' });
    }
    this.b.forEach((m, i) => m.s = -D * (this.b.length - i)); // first in the list is the back of the line
    this.total = n; this.cur = this.pick(); this.next = this.pick();
  }
  pick() { const v = this.b.filter(m => m.s > 0), a = v.length > 2 ? v : this.b.slice(-12); return a.length ? a[this.rnd() * a.length | 0].c : 0; }
  fix() { const have = new Set(this.b.map(m => m.c)); if (!have.size) return; if (!have.has(this.cur)) this.cur = this.pick(); if (!have.has(this.next)) this.next = this.pick(); }
  sp(a, b) { return D * (a.w + b.w) / 2; }
  joined(i) { return i > 0 && i < this.b.length && this.b[i].s - this.b[i - 1].s <= this.sp(this.b[i - 1], this.b[i]) + TOUCH; }
  swap() { if (this.state !== 'play') return false; [this.cur, this.next] = [this.next, this.cur]; return true; }
  fire(a) {
    if (this.state !== 'play' || this.wait > 0) return false;
    const [x, y] = this.t.at; this.shots.push({ x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, dx: Math.cos(a), dy: Math.sin(a), c: this.cur });
    this.cur = this.next; this.next = this.pick(); this.wait = .2; this.ev.push({ k: 'fire' }); return true;
  }
  hit(x, y) { let best = -1, bd = D * .88; this.b.forEach((m, i) => { if (m.s < 14 || m.w < .5) return; const p = this.t.P[Math.min(this.t.P.length - 1, m.s / 2 + .5 | 0)], d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } }); return best; }
  cast(a) { let [x, y] = this.t.at; x += Math.cos(a) * 30; y += Math.sin(a) * 30; for (let n = 0; ; n++) { const i = this.hit(x, y); if (i >= 0) return { x, y, i }; if (n > 200 || x < -10 || y < -10 || x > W + 10 || y > H + 10) return { x, y, i: -1 }; x += Math.cos(a) * 5; y += Math.sin(a) * 5; } }
  rewind(sec = 1.1) { this.back = Math.max(this.back, sec); this.ev.push({ k: 'power', p: 'back' }); }
  insert(i, sh) {
    const m = this.b[i], [px, py, a] = this.t.pos(m.s), ahead = (sh.x - px) * Math.cos(a) + (sh.y - py) * Math.sin(a) > 0;
    const nb = { c: sh.c, w: 0, p: '', s: m.s + (ahead ? D / 2 : -D / 2) * m.w, fx: sh.x, fy: sh.y };
    this.b.splice(ahead ? i + 1 : i, 0, nb); this.ev.push({ k: 'land' });
  }
  resolve(m, chain) {
    const i = this.b.indexOf(m); if (i < 0) return false;
    let lo = i, hi = i;
    while (this.joined(lo) && this.b[lo - 1].c === m.c) lo--;
    while (this.joined(hi + 1) && this.b[hi + 1].c === m.c) hi++;
    if (hi - lo < 2) return false;
    const gone = new Set(this.b.slice(lo, hi + 1)), queue = [...gone], powers = [];
    for (const q of queue) if (q.p) { powers.push(q.p);
      if (q.p === 'blast') { const [x, y] = this.t.pos(q.s); for (const o of this.b) if (!gone.has(o) && o.s > 0) { const p = this.t.pos(o.s); if (Math.hypot(p[0] - x, p[1] - y) < 62) { gone.add(o); queue.push(o); } } } }
    const list = [...gone].map(q => { const p = this.t.pos(q.s); return { x: p[0], y: p[1], c: q.c }; }), mid = this.t.pos(m.s);
    this.b.forEach((q, j) => { if (!gone.has(q) && j && gone.has(this.b[j - 1])) { q.k = chain; q.pv = 0; } });
    this.b = this.b.filter(q => !gone.has(q));
    this.streak = chain > 1 ? this.streak : this.streak + 1; this.bestChain = Math.max(this.bestChain, chain);
    const pts = gone.size * 10 * chain + (this.streak > 2 ? 10 * this.streak : 0); this.score += pts;
    this.ev.push({ k: 'pop', list, chain, pts, x: mid[0], y: mid[1] });
    for (const p of powers) { if (p === 'slow') this.slow = 7; if (p === 'back') this.back = Math.max(this.back, 1.1); this.ev.push({ k: 'power', p, x: mid[0], y: mid[1] }); }
    this.fix(); return true;
  }
  step(dt) {
    if (this.state === 'lost') { for (const m of this.b) m.s += 1100 * dt; const n = this.b.length; this.b = this.b.filter(m => m.s < this.t.L); if (this.b.length < n) this.ev.push({ k: 'drop' }); if (!this.b.length) { this.state = 'over'; this.ev.push({ k: 'over' }); } return; }
    if (this.state !== 'play') return;
    const b = this.b, L = this.t.L; this.wait -= dt; this.slow -= dt;
    // shots
    for (const s of this.shots) for (let left = 820 * dt; left > 0 && !s.done; left -= 6) { s.x += s.dx * Math.min(6, left); s.y += s.dy * Math.min(6, left); const i = this.hit(s.x, s.y); if (i >= 0) { this.insert(i, s); s.done = 1; } else if (s.x < -20 || s.y < -20 || s.x > W + 20 || s.y > H + 20) { s.done = 1; this.streak = 0; } }
    this.shots = this.shots.filter(s => !s.done);
    const ready = [];
    for (const m of b) if (m.w < 1) { m.w = Math.min(1, m.w + dt / .11); if (m.w === 1) ready.push(m); }
    const seg = []; b.forEach((m, i) => { if (!this.joined(i)) seg.push(i); }); seg.push(b.length);
    if (this.back > 0) {
      this.back -= dt; const go = 160 * dt;
      for (let k = 0; k < seg.length - 1; k++) { const f = seg[k], m = b[f]; let room;
        // the back piece stays in view: marbles already on the board never leave it, and the line never shrinks below SHOW
        if (!k) room = m.s > 0 ? m.s - 20 : b[seg[1] - 1].s - L * SHOW; else room = m.s - b[f - 1].s - this.sp(b[f - 1], m);
        const d = Math.max(0, Math.min(go, room)); for (let i = f; i < seg[k + 1]; i++) b[i].s -= d;
        if (k && d > 0 && d >= room - .01 && m.c === b[f - 1].c) { m.hitk = (m.k || 0) + 1; ready.push(m); this.ev.push({ k: 'clack' }); } }
    }
    else {
      if (b.length) {
        const head = b[seg[1] - 1].s; let v = this.cfg.v;
        if (this.intro) { const goal = L * SHOW; v = Math.max(60, Math.min(520, (goal - head) * 3)); if (head > goal - 12) this.intro = false; }
        else { if (this.slow > 0) v *= .35; if (head > L * .78) v *= this.cfg.brake;
          if (b[0].s < 0 && head < L * SHOW) v += Math.min(260, (L * SHOW - head) * 2.2); } // roll waiting marbles in quickly
        if (this.recoil > 0) { this.recoil -= dt; v = -70; }
        for (let i = 0; i < seg[1]; i++) b[i].s += v * dt;
      }
      // a loose front piece is drawn back when the colors on both sides of the gap match
      for (let k = 1; k < seg.length - 1; k++) { const f = seg[k], m = b[f], q = b[f - 1]; if (m.c !== q.c || q.s < 0) { m.pv = 0; continue; }
        m.pv = Math.min(560, (m.pv || 50) + 950 * dt); const gap = m.s - q.s - this.sp(q, m), d = Math.min(gap, m.pv * dt); for (let i = f; i < seg[k + 1]; i++) b[i].s -= d;
        if (d >= gap - .01) { m.pv = 0; m.hitk = (m.k || 0) + 1; ready.push(m); this.recoil = .12; this.ev.push({ k: 'clack' }); } }
    }
    for (let i = 1; i < b.length; i++) { const lo = b[i - 1].s + this.sp(b[i - 1], b[i]); if (b[i].s < lo) b[i].s = lo; }
    for (const m of ready) { const c = m.hitk || 1; m.hitk = 0; if (!this.resolve(m, c) && c === 1) this.streak = 0; }
    if (!this.b.length) { if (!this.shots.length) { this.state = 'won'; this.ev.push({ k: 'won' }); } }
    else if (this.b[this.b.length - 1].s >= L) { this.state = 'lost'; this.shots = []; this.ev.push({ k: 'lost' }); }
  }
  get danger() { const m = this.b[this.b.length - 1]; return m ? Math.max(0, Math.min(1, (m.s / this.t.L - .72) / .28)) : 0; }
}
return { W, H, D, TRACKS, DIFF, track, level, Game };
})();
if (typeof module !== 'undefined') module.exports = MM;
