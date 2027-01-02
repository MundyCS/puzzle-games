{
const $ = i => document.getElementById(i), { W, H, D } = MM, R = D / 2, VERSION = 2;
const cv = $('cv'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLORS = [ // deep, body, glow, ribbon
  ['#7d1410', '#d8392c', '#ff8d78', '#ffe3d6'], ['#0f3a7c', '#2472cf', '#7fc0ff', '#e2f2ff'], ['#9a6400', '#f2b21c', '#ffe382', '#fffbe6'],
  ['#0f5230', '#2c9c58', '#86dd9f', '#e6ffe4'], ['#42206f', '#8448bd', '#c99cf0', '#f6e6ff'], ['#15191b', '#3a4245', '#838e92', '#f3f3ee']];
const save = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem('marble-match')) || {}; } catch {} return Object.assign({ diff: 'easy', lv: { easy: 1, medium: 1, hard: 1 }, best: {}, sound: true, seen: false }, s); })();
const keep = () => { try { localStorage.setItem('marble-match', JSON.stringify(save)); } catch {} };

// ---- Drawing: every marble frame is painted once, then stamped ----
const FR = 32, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
let px = 0, balls = [], shine, board, view = { s: 1, x: 0, y: 0, w: 0, h: 0, r: 1 };
function paintMarbles(size) {
  px = size; const r = size / 2 - 1, c0 = size / 2;
  balls = COLORS.map(([deep, body, glow, rib]) => Array.from({ length: FR }, (_, f) => {
    const c = mk(size), x = c.getContext('2d'), ph = f / FR * 2 * Math.PI; x.translate(c0, c0);
    x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); x.fillStyle = body; x.fillRect(-r, -r, 2 * r, 2 * r);
    // two glass ribbons wound through the marble, turning with the roll
    for (const pass of [0, 1]) for (const [o, col, wd] of [[0, rib, .2], [Math.PI, glow, .26]]) for (let k = 0; k < 22; k++) {
      const q = v => { const t = -1 + 2 * v / 22, rr = Math.sqrt(Math.max(0, 1 - t * t)) * .86, a = o + t * 1.5 + ph; return [Math.sin(a) * rr * r, t * .9 * r, Math.cos(a) * rr]; };
      const a = q(k), b = q(k + 1), z = (a[2] + b[2]) / 2; if (pass ? z < 0 : z >= 0) continue;
      x.globalAlpha = pass ? .92 : .22; x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = r * wd * (.45 + .55 * Math.abs(z)) * (1 - Math.abs(-1 + 2 * k / 22) * .55); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    x.globalAlpha = 1; return c; }));
  shine = COLORS.map(([deep]) => { const c = mk(size), x = c.getContext('2d'); x.translate(c0, c0); x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip();
    let n = x.createRadialGradient(-r * .25, -r * .35, r * .25, 0, 0, r); n.addColorStop(0, deep + '00'); n.addColorStop(.62, deep + '30'); n.addColorStop(1, deep + 'f0'); x.fillStyle = n; x.fillRect(-r, -r, 2 * r, 2 * r);
    n = x.createRadialGradient(r * .3, r * .5, 0, r * .3, r * .5, r * .6); n.addColorStop(0, '#ffffff55'); n.addColorStop(1, '#ffffff00'); x.fillStyle = n; x.fillRect(-r, -r, 2 * r, 2 * r);
    x.fillStyle = '#fffffff0'; x.beginPath(); x.ellipse(-r * .36, -r * .46, r * .24, r * .14, -.7, 0, 7); x.fill(); return c; });
}
function marble(x, c, X, Y, rot, roll, r) {
  const f = ((Math.round(roll / (2 * Math.PI) * FR) % FR) + FR) % FR;
  x.save(); x.translate(X, Y); x.save(); x.rotate(rot); x.drawImage(balls[c][f], -r, -r, 2 * r, 2 * r); x.restore(); x.drawImage(shine[c], -r, -r, 2 * r, 2 * r); x.restore();
}
function badge(x, p, X, Y, r) {
  x.save(); x.translate(X, Y); x.scale(r / 16.5, r / 16.5); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 8.6, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = '#22282a'; x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.beginPath();
  if (p === 'slow') { x.arc(0, 0, 5.4, 0, 7); x.moveTo(0, -3); x.lineTo(0, 0); x.lineTo(2.4, 1.4); x.stroke(); }
  if (p === 'back') { x.moveTo(0, -4.4); x.lineTo(-5.4, 0); x.lineTo(0, 4.4); x.closePath(); x.moveTo(5, -4.4); x.lineTo(-.2, 0); x.lineTo(5, 4.4); x.closePath(); x.fill(); }
  if (p === 'blast') { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? 2.9 : 6.6; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); }
  x.restore();
}
const box = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
function paintBoard(t, k) {
  const c = mk(Math.round(W * k), Math.round(H * k)), x = c.getContext('2d'); x.scale(k, k); box(x, 0, 0, W, H, 22); x.clip();
  let n = x.createLinearGradient(0, 0, W, H); n.addColorStop(0, '#ecd3a8'); n.addColorStop(1, '#d9b680'); x.fillStyle = n; x.fillRect(0, 0, W, H);
  // maple grain
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 74; i++) { const X = i * 5 + rnd() * 5, a = 3 + rnd() * 7, p = rnd() * 6; x.strokeStyle = rnd() < .25 ? '#a873361f' : '#b9864a1c'; x.lineWidth = .6 + rnd() * 1.8; x.beginPath(); for (let y = -5; y <= H + 5; y += 15) x.lineTo(X + Math.sin(y / 120 + p) * a, y); x.stroke(); }
  const path = (dx, dy) => { x.beginPath(); for (let i = 0; i < t.P.length; i += 2) x.lineTo(t.P[i][0] + dx, t.P[i][1] + dy); const e = t.P[t.P.length - 1]; x.lineTo(e[0] + dx, e[1] + dy); };
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#fff6e0c0'; x.lineWidth = D + 6; path(.8, 1.3); x.stroke();      // lit lower lip
  x.strokeStyle = '#7d5226'; x.lineWidth = D + 5; path(0, 0); x.stroke();           // cut wall
  x.strokeStyle = '#a87440'; x.lineWidth = D + 1; path(.6, 1.6); x.stroke();        // floor
  x.strokeStyle = '#bb8750'; x.lineWidth = D - 11; path(.8, 2); x.stroke();
  const e = t.P[t.P.length - 1]; x.fillStyle = '#4b3220'; x.beginPath(); x.arc(e[0], e[1], 20, 0, 7); x.fill();
  n = x.createLinearGradient(0, e[1] - 20, 0, e[1] + 20); n.addColorStop(0, '#8f9799'); n.addColorStop(1, '#f2f4f3'); x.strokeStyle = n; x.lineWidth = 4; x.beginPath(); x.arc(e[0], e[1], 20, 0, 7); x.stroke();
  n = x.createRadialGradient(e[0], e[1] + 5, 2, e[0], e[1], 18); n.addColorStop(0, '#2a1a10'); n.addColorStop(1, '#0d0806'); x.fillStyle = n; x.beginPath(); x.arc(e[0], e[1], 18, 0, 7); x.fill();
  // launcher seat
  const [a, b] = t.at; x.fillStyle = '#7d522655'; x.beginPath(); x.arc(a, b + 3, 41, 0, 7); x.fill();
  n = x.createLinearGradient(a - 38, b - 38, a + 38, b + 38); n.addColorStop(0, '#f7f8f7'); n.addColorStop(.5, '#b9c0c1'); n.addColorStop(1, '#8b9496'); x.fillStyle = n; x.beginPath(); x.arc(a, b, 39, 0, 7); x.fill();
  x.fillStyle = '#3b4447'; x.beginPath(); x.arc(a, b, 34, 0, 7); x.fill();
  box(x, .75, .75, W - 1.5, H - 1.5, 21.5); x.strokeStyle = '#fff3d8b0'; x.lineWidth = 1.5; x.stroke(); return c;
}
function resize() {
  const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); if (!r.width || !r.height) return;
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); const s = Math.min((r.width - 12) / W, (r.height - 8) / H);
  view = { s, r: d, x: (r.width - W * s) / 2, y: (r.height - H * s) / 2 }; const size = Math.max(24, Math.round(D * s * d)); if (size !== px) paintMarbles(size); if (G) board = paintBoard(G.t, s * d);
}

// ---- Play ----
let G, aim = -Math.PI / 2, hold = null, over = false, paused = false, used = false, bits = [], words = [], kick = 0, load = 1, roll = 0, last = 0, shownLeft = -1, flash = 0;
function start(lv) {
  save.lv[save.diff] = Math.max(1, Math.min(9999, lv | 0 || 1)); keep(); G = new MM.Game(MM.level(save.lv[save.diff], save.diff)); used = false; over = false; bits = []; words = []; hold = null; shownLeft = -1;
  $('lv').textContent = 'Level ' + save.lv[save.diff]; $('win').hidden = true; $('bBack').disabled = false; resize(); hud();
}
function hud() { const n = G.b.length; if (n === shownLeft || G.state === 'lost' || G.state === 'over') return; shownLeft = n; $('sub').textContent = MM.DIFF[G.cfg.diff].name + ', ' + n + ' left'; $('fill').style.transform = 'scaleX(' + (1 - n / G.total) + ')'; }
const halted = () => paused || document.querySelector('.sheet:not([hidden]):not(#win)');
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!G || !view.s) return;
  if (!halted()) { for (let k = dt; k > 0; k -= 1 / 90) G.step(Math.min(k, 1 / 90)); for (const e of G.ev) event(e); G.ev.length = 0; kick = Math.max(0, kick - dt * 7); load = Math.min(1, load + dt * 7); roll += dt; flash = Math.max(0, flash - dt);
    for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .95; b.vy = b.vy * .95 + 130 * dt; } bits = bits.filter(b => b.t < b.life); for (const w of words) w.t += dt; words = words.filter(w => w.t < 1.1); hud(); }
  draw(now / 1000);
}
function draw(T) {
  const { s, r, x: ox, y: oy } = view, t = G.t, e = t.P[t.P.length - 1]; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(ox, oy); g.scale(s, s);
  g.fillStyle = '#7a654026'; box(g, 1, 5, W - 2, H - 1, 22); g.fill(); g.drawImage(board, 0, 0, W, H);
  g.save(); box(g, 0, 0, W, H, 22); g.clip();
  const dg = G.state === 'play' ? G.danger : 0; if (dg > 0) { g.globalAlpha = calm ? .8 : .45 + .45 * Math.sin(T * (5 + dg * 7)); g.strokeStyle = '#e0301e'; g.lineWidth = 5; g.beginPath(); g.arc(e[0], e[1], 23.5, 0, 7); g.stroke(); g.globalAlpha = 1; }
  // contact shadows first, then the marbles
  const pos = G.b.map(m => { if (m.s < -D) return null; const p = t.pos(m.s); if (m.s < 0) { const q = t.pos(0); p[0] = q[0] + Math.cos(q[2]) * m.s; p[1] = q[1] + Math.sin(q[2]) * m.s; } if (m.w < 1 && m.fx != null) { p[0] = m.fx + (p[0] - m.fx) * m.w; p[1] = m.fy + (p[1] - m.fy) * m.w; } return p; });
  g.fillStyle = '#3d240f59'; g.beginPath(); for (const p of pos) if (p) { g.moveTo(p[0] + 2 + R, p[1] + 3.5); g.arc(p[0] + 2, p[1] + 3.5, R * .98, 0, 7); } g.fill();
  G.b.forEach((m, i) => { const p = pos[i]; if (!p) return; const near = G.state === 'lost' ? Math.min(1, Math.max(.2, (t.L - m.s) / 30)) : 1; marble(g, m.c, p[0], p[1], p[2], m.s / R, R * near); if (m.p && m.s > 0) badge(g, m.p, p[0], p[1], R * near); });
  const [ax, ay] = t.at, dx = Math.cos(aim), dy = Math.sin(aim);
  // aim line
  if (G.state === 'play' && !G.intro && !(hold && hold.off)) { const c = G.cast(aim), l = Math.hypot(c.x - ax, c.y - ay), col = COLORS[G.cur][1]; g.fillStyle = '#fffdf6'; g.strokeStyle = '#3b2a1877'; g.lineWidth = .8; for (let q = 50; q < l - 12; q += 15) { g.beginPath(); g.arc(ax + dx * q, ay + dy * q, 2.3, 0, 7); g.fill(); g.stroke(); } if (c.i >= 0) { g.strokeStyle = '#fffdf6'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y, R - 2, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); } }
  for (const q of G.shots) marble(g, q.c, q.x, q.y, Math.atan2(q.dy, q.dx), T * 30, R);
  // launcher: steel barrel on a turntable
  g.save(); g.translate(ax, ay); g.rotate(aim); const bk = -5 * kick; let n = g.createLinearGradient(0, -19, 0, 19); n.addColorStop(0, '#8b9496'); n.addColorStop(.28, '#fbfcfb'); n.addColorStop(.62, '#aab2b4'); n.addColorStop(1, '#657073');
  g.fillStyle = '#1b212355'; box(g, -25 + bk, -16, 66, 38, 14); g.fill(); g.fillStyle = n; box(g, -27 + bk, -19, 68, 38, 15); g.fill(); g.fillStyle = '#272e30'; box(g, -2 + bk, -15, 43, 30, [15, 4, 4, 15]); g.fill(); g.fillStyle = '#c8502c'; box(g, 36 + bk, -19, 5, 38, 2); g.fill(); g.restore();
  if (G.b.length && (G.state === 'play')) { const k = load; marble(g, G.cur, ax + dx * (14 * k - 14 + 14 + bk), ay + dy * (14 * k + bk), aim, k * 3, R * (.6 + .4 * k)); marble(g, G.next, ax - dx * 15, ay - dy * 15, aim, 0, 8); }
  for (const b of bits) { const k = 1 - b.t / b.life; if (b.ring) { g.globalAlpha = k; g.strokeStyle = b.col; g.lineWidth = 3.5 * k; g.beginPath(); g.arc(b.x, b.y, R + (b.size - R) * (1 - k), 0, 7); g.stroke(); } else { g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, b.size * k, 0, 7); g.fill(); } } g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const w of words) { const y = Math.max(20, w.y - (calm ? 10 : w.t * 34)); g.globalAlpha = Math.min(1, (1.1 - w.t) * 3); g.font = '700 ' + w.size + 'px Figtree,system-ui,sans-serif'; const half = g.measureText(w.s).width / 2 + 6, X = Math.max(half, Math.min(W - half, w.x)); g.lineWidth = 5; g.strokeStyle = '#22282a'; g.strokeText(w.s, X, y); g.fillStyle = '#fff'; g.fillText(w.s, X, y); } g.globalAlpha = 1; g.restore();
}
function event(e) {
  if (e.k === 'fire') { kick = 1; load = 0; snd.shot(); }
  if (e.k === 'land' || e.k === 'clack') snd.clack();
  if (e.k === 'pop') { snd.pop(e.chain, e.list.length); for (const m of e.list) { bits.push({ x: m.x, y: m.y, vx: 0, vy: 0, t: 0, life: .32, ring: 1, size: 26, col: COLORS[m.c][2] }); if (!calm) for (let i = 0; i < 7; i++) { const a = Math.random() * 6.3, v = 40 + Math.random() * 130; bits.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: .35 + Math.random() * .3, size: 2 + Math.random() * 2.6, col: COLORS[m.c][1 + (i % 3)] }); } }
    words.push({ s: e.chain > 1 ? 'Chain ' + e.chain + '  +' + e.pts : '+' + e.pts, x: e.x, y: e.y, t: 0, size: Math.min(28, 15 + e.chain * 3) }); if (navigator.vibrate && save.sound) try { navigator.vibrate(12); } catch {} }
  if (e.k === 'power') { snd.power(e.p); if (e.p !== 'blast') words.push({ s: e.p === 'slow' ? 'Slow' : 'Roll back', x: e.x ?? G.t.at[0], y: (e.y ?? G.t.at[1] - 50) + 24, t: -.3, size: 20 }); else bits.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0, life: .45, ring: 1, size: 74, col: '#fff' }); }
  if (e.k === 'lost') snd.lost();
  if (e.k === 'over' || e.k === 'won') finish(e.k === 'won');
}
function finish(won) {
  over = true; const d = save.diff, key = d + save.lv[d], old = save.best[key] || 0, n = x => x.toLocaleString();
  if (won) { snd.win(); if (G.score > old) save.best[key] = G.score; $('winH').textContent = 'Board cleared'; $('winT').textContent = n(G.score) + ' points' + (old ? G.score > old ? ', your best on this level.' : '. Your best here is ' + n(old) + '.' : '.') + (G.bestChain > 1 ? ' Longest chain: ' + G.bestChain + '.' : ''); $('bNext').textContent = 'Next level'; $('bNext').dataset.to = save.lv[d] + 1; save.lv[d]++; keep(); }
  else { $('winH').textContent = 'They got to the hole'; $('winT').textContent = d === 'easy' ? 'Same level, fresh marbles. Save Roll back for when the hole turns red.' : 'Same level, fresh marbles. Easy is in the menu if you want a slower line.'; $('bNext').textContent = 'Try again'; $('bNext').dataset.to = save.lv[d]; }
  setTimeout(() => { if (over) { $('win').hidden = false; $('bNext').focus({ preventScroll: true }); } }, won ? 650 : 250);
}

// ---- Sound, made on the spot so nothing has to load ----
const snd = (() => { let ac, out; const on = () => { if (!save.sound) return 0; try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); return 1; } catch { return 0; } };
  const tone = (f, at, len, vol, type = 'sine', to) => { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .006); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .02); };
  const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760]; let hitAt = 0;
  return { wake: on, shot() { if (on()) tone(240, 0, .1, .22, 'triangle', 90); }, clack() { if (!on() || ac.currentTime - hitAt < .03) return; hitAt = ac.currentTime; tone(2300, 0, .035, .12); tone(1450, .004, .05, .1); },
    pop(ch, n) { if (!on()) return; for (let i = 0; i < Math.min(n, 6); i++) { const f = scale[Math.min(9, ch - 1 + i)]; tone(f, i * .045, .28, .16); tone(f * 2.76, i * .045, .09, .04); } },
    power(p) { if (!on()) return; if (p === 'slow') tone(700, 0, .5, .14, 'triangle', 260); if (p === 'back') tone(260, 0, .5, .14, 'triangle', 760); if (p === 'blast') { tone(150, 0, .4, .4, 'triangle', 40); tone(90, 0, .3, .2, 'square', 35); } },
    lost() { if (on()) { tone(330, 0, .3, .18, 'triangle', 300); tone(247, .22, .35, .18, 'triangle', 220); tone(165, .46, .7, .2, 'triangle', 110); } }, win() { if (on()) [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, i * .09, .5, .16); tone(f / 2, i * .09, .4, .07, 'triangle'); }); } }; })();

// ---- Controls ----
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s - G.t.at[0], (e.clientY - r.top - view.y) / view.s - G.t.at[1]]; };
const point = e => { const [x, y] = at(e), d = Math.hypot(x, y); if (d > 36) aim = Math.atan2(y, x); return d <= 36; };
const swap = () => { if (!halted() && G.swap()) { load = .2; snd.clack(); } };
cv.addEventListener('pointerdown', e => { snd.wake(); if (halted() || e.button > 0 || hold) return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch {} const on = point(e); hold = { id: e.pointerId, swap: on, off: on }; });
cv.addEventListener('pointermove', e => { if (!G || halted()) return; if (hold) { if (hold.id !== e.pointerId) return; hold.off = point(e); if (!hold.off) hold.swap = false; } else if (e.pointerType === 'mouse') point(e); });
cv.addEventListener('pointerup', e => { if (!hold || hold.id !== e.pointerId) return; const h = hold; hold = null; if (halted()) return; if (point(e)) { if (h.swap) swap(); } else if (!G.intro) G.fire(aim); });
cv.addEventListener('pointercancel', () => hold = null);
cv.addEventListener('contextmenu', e => { e.preventDefault(); swap(); });
cv.addEventListener('keydown', e => { document.body.classList.add('keyed'); const k = e.key.toLowerCase(); if (k === 'arrowleft') aim -= e.shiftKey ? .02 : .07; else if (k === 'arrowright') aim += e.shiftKey ? .02 : .07; else if (k === ' ') { if (!halted() && !G.intro) G.fire(aim); } else if (k === 's') swap(); else if (k === 'p') $('bPause').click(); else return; e.preventDefault(); });
const shut = () => { for (const i of ['help', 'menu', 'pause']) $(i).hidden = true; paused = false; save.seen = true; keep(); cv.focus({ preventScroll: true }); };
const open = i => { hold = null; $(i).hidden = false; const b = $(i).querySelector('.go'); if (b) b.focus({ preventScroll: true }); };
document.querySelectorAll('[data-shut]').forEach(b => b.onclick = () => { snd.wake(); shut(); });
document.querySelectorAll('#help,#menu,#pause').forEach(s => s.addEventListener('click', e => { if (e.target === s) shut(); }));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.sheet:not([hidden]):not(#win)')) shut(); else if (!over) open('pause'); } });
let pick = 1, pd = 'easy';
const menu = () => { $('seg').innerHTML = Object.entries(MM.DIFF).map(([k, d]) => `<button data-d="${k}" aria-pressed="${k === pd}">${d.name}</button>`).join(''); $('lvIn').value = pick; $('tSound').textContent = 'Sound: ' + (save.sound ? 'on' : 'off'); $('ver').textContent = 'Version ' + VERSION; };
$('seg').onclick = e => { const b = e.target.closest('button'); if (b) { pd = b.dataset.d; pick = save.lv[pd]; menu(); } };
$('bMenu').onclick = () => { pd = save.diff; pick = save.lv[pd]; menu(); open('menu'); }; $('bHelp').onclick = () => open('help'); $('bPause').onclick = () => { if (!over) open('pause'); };
const setPick = n => { pick = Math.max(1, Math.min(9999, n | 0 || 1)); }; $('lvIn').oninput = () => setPick($('lvIn').value);
$('bDown').onclick = () => { setPick(pick - 1); menu(); }; $('bUp').onclick = () => { setPick(pick + 1); menu(); };
$('bGo').onclick = () => { save.diff = pd; shut(); start(pick); };
$('tSound').onclick = () => { save.sound = !save.sound; keep(); menu(); snd.clack(); };
$('bSwap').onclick = swap; $('bAgain').onclick = () => start(G.cfg.lv); $('bNext').onclick = () => { snd.wake(); start(+$('bNext').dataset.to); cv.focus({ preventScroll: true }); };
$('bBack').onclick = () => { if (used || halted() || G.state !== 'play' || G.intro) return; used = true; $('bBack').disabled = true; G.rewind(1.6); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !over && !document.querySelector('.sheet:not([hidden])')) open('pause'); });
new ResizeObserver(resize).observe(cv);

paintMarbles(80);
document.querySelectorAll('.keys canvas').forEach((c, i) => { c.width = c.height = 120; const x = c.getContext('2d'); marble(x, i, 60, 60, .5, 1, 56); badge(x, c.dataset.p, 60, 60, 56); });
px = 0; start(save.lv[save.diff] || 1); if (!save.seen) open('help'); requestAnimationFrame(frame);
window.marbleMatch = { get game() { return G; }, aim: a => aim = a, marble, badge, paintMarbles };

if (location.hostname.endsWith('github.io') && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});
}
