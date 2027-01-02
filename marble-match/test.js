// node test.js : checks track spacing, then has a simulated player with human-like timing play levels.
const MM = require('./engine.js'); let bad = 0;
MM.TRACKS.forEach((_, i) => { const t = MM.track(i), P = t.P; let lane = 1e9, gun = 1e9, turn = 1e9;
  for (let a = 0; a < P.length; a += 2) { gun = Math.min(gun, Math.hypot(P[a][0] - t.at[0], P[a][1] - t.at[1])); for (let b = a + 40; b < P.length; b += 2) { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (b - a > 70) lane = Math.min(lane, d); else turn = Math.min(turn, d); } }
  const ok = lane > 36 && gun > 54; if (!ok) bad++; console.log(t.name.padEnd(13), 'length', t.L, 'lane gap', lane.toFixed(0), 'launcher gap', gun.toFixed(0), ok ? '' : 'TOO TIGHT'); });
function play(lv, diff, think, err) {
  const g = new MM.Game(MM.level(lv, diff)); let T = 0, next = 2, worst = 0, chain = 0;
  const value = (c, r) => { const b = g.b, i = r.i; if (i < 0) return -1; let n = 0; if (b[i].c !== c && !(b[i + 1] && b[i + 1].c === c && g.joined(i + 1))) return -.5 + Math.random() * .2; let j = b[i].c === c ? i : i + 1, lo = j, hi = j; while (g.joined(lo) && b[lo - 1].c === c) lo--; while (g.joined(hi + 1) && b[hi + 1].c === c) hi++; n = hi - lo + 1; return n + b[i].s / g.t.L * .8; };
  while (g.state !== 'won' && g.state !== 'over' && T < 900) { g.step(1 / 60); g.ev.length = 0; T += 1 / 60; if (!g.intro && g.state === 'play') worst = Math.max(worst, g.b.length ? g.b[g.b.length - 1].s / g.t.L : 0);
    for (const m of g.b) if (!isFinite(m.s)) throw 'bad position';
    for (let i = 1; i < g.b.length; i++) if (g.b[i].s < g.b[i - 1].s) throw 'order';
    if (T > next && g.state === 'play') { let best = [-9]; for (const sw of [0, 1]) for (let k = 0; k < 120; k++) { const a = k / 120 * 6.2832, r = g.cast(a), v = value(sw ? g.next : g.cur, r) - sw * .1; if (v > best[0]) best = [v, a, sw]; } if (best[2]) g.swap(); g.fire(best[1] + (Math.random() - .5) * err); next = T + think * (.7 + .6 * Math.random()); } }
  return { won: g.state === 'won', T, worst, stuck: T >= 900 };
}
for (const [d, think] of [['easy', 1.5], ['medium', 1.2], ['hard', .95]]) for (const span of [[1, 7], [8, 14], [22, 28], [43, 49]]) { let r = []; for (let lv = span[0]; lv <= span[1]; lv++) for (let k = 0; k < 4; k++) r.push(Object.assign(play(lv, d, think, .07), { lv }));
  const lost = {}; r.filter(x => !x.won).forEach(x => lost[x.lv] = (lost[x.lv] || 0) + 1); if (r.some(x => x.stuck)) bad++;
  console.log(d.padEnd(7), 'levels', span.join('-').padEnd(6), 'won', Math.round(100 * r.filter(x => x.won).length / r.length) + '%', 'avg', Math.round(r.reduce((a, x) => a + x.T, 0) / r.length) + 's', 'closest', (r.reduce((a, x) => a + x.worst, 0) / r.length).toFixed(2), 'lost', JSON.stringify(lost), r.some(x => x.stuck) ? 'STUCK' : ''); }
process.exit(bad ? 1 : 0);
