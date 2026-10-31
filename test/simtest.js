// Headless check of the PneuLab physics: loads the model files and drives each example.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = process.argv[2] || path.join(__dirname, '..', 'src');
for (const f of ['core.js', 'valves.js', 'sim.js', 'examples.js']) vm.runInThisContext(fs.readFileSync(path.join(src, f), 'utf8'), { filename: f });
const PL = globalThis.PL;

function load(i) { const c = PL.EXAMPLES[i].build(); return { c, S: new PL.Sim(c) }; }
const byName = (c, n) => c.comps.find(x => x.p && x.p.name === n);
const pos = (S, c, n) => { const s = S.cs(byName(c, n)); return (s.x * 1000).toFixed(1); };
const press = (S, c, n, on, shift) => PL.DEFS[byName(c, n).type].press(byName(c, n), S.cs(byName(c, n)), -1000, on, shift);
const run = (S, t) => S.run(t);

// 1 direct control
{ const { c, S } = load(0); run(S, 0.2); const a = pos(S, c, '1A1'); press(S, c, '1S1', true); let t0 = 0; while (pos(S, c, '1A1') < 49.5 && t0 < 3) { run(S, 0.01); t0 += 0.01; }
  const b = pos(S, c, '1A1'); press(S, c, '1S1', false); run(S, 1.5); console.log('ex1 rest', a, 'extended', b, 'in', t0.toFixed(2), 's  after release', pos(S, c, '1A1')); }
// 2 indirect
{ const { c, S } = load(1); run(S, 0.3); const a = pos(S, c, '1A1'); press(S, c, '1S1', true); let t = 0; while (pos(S, c, '1A1') < 99.5 && t < 3) { run(S, 0.01); t += 0.01; }
  press(S, c, '1S1', false); let t2 = 0; while (pos(S, c, '1A1') > 0.5 && t2 < 3) { run(S, 0.01); t2 += 0.01; } console.log('ex2 rest', a, 'extend time', t.toFixed(2), 'retract time', t2.toFixed(2)); }
// 3 OR / 4 AND
for (const i of [2, 3]) { const { c, S } = load(i); run(S, 0.2); press(S, c, '1S1', true); run(S, 1); const one = pos(S, c, '1A1'); press(S, c, '1S2', true); run(S, 1); const both = pos(S, c, '1A1'); console.log(PL.EXAMPLES[i].title, 'one button', one, 'both', both); }
// 5 speed control
{ const { c, S } = load(4); run(S, 0.3); press(S, c, '1V1', true); press(S, c, '1V1', false); let t = 0, pmax = 0; const g = c.comps.filter(x => x.type === 'gauge');
  while (pos(S, c, '1A1') < 99.5 && t < 6) { run(S, 0.01); t += 0.01; pmax = Math.max(pmax, S.pressureAt(g[1].id, '1')); }
  console.log('ex5 meter-out extend time', t.toFixed(2), 's, peak rod-side pressure', pmax.toFixed(2), 'cap side now', S.pressureAt(g[0].id, '1').toFixed(2)); }
// 6 quick exhaust
{ const { c, S } = load(5); run(S, 0.2); press(S, c, '1S1', true); run(S, 3); const e1 = pos(S, c, '1A1'), e2 = pos(S, c, '2A1'); press(S, c, '1S1', false);
  let t = 0, tq = null, tn = null; while (t < 6 && (tq == null || tn == null)) { run(S, 0.005); t += 0.005; if (tq == null && pos(S, c, '1A1') < 1) tq = t; if (tn == null && pos(S, c, '2A1') < 1) tn = t; }
  console.log('ex6 extended', e1, e2, 'return with QEV', tq && tq.toFixed(2), 'without', tn && tn.toFixed(2)); }
// 7 oscillation
{ const { c, S } = load(6); run(S, 0.2); press(S, c, '1S3', true); press(S, c, '1S3', false); let last = 0, flips = 0, dir = 0;
  for (let i = 0; i < 600; i++) { run(S, 0.01); const x = +pos(S, c, '1A1'); const d = Math.sign(x - last); if (d && d !== dir) { flips++; dir = d; } last = x; }
  console.log('ex7 direction changes in 6 s:', flips); }
// 8 time delay
{ const { c, S } = load(7); run(S, 0.2); press(S, c, '1S1', true); run(S, 0.3); press(S, c, '1S1', false); let t = 0.3, tout = null, tback = null;
  while (t < 8) { run(S, 0.01); t += 0.01; const x = +pos(S, c, '1A1'); if (tout == null && x > 99) tout = t; if (tout != null && tback == null && x < 99) tback = t; }
  console.log('ex8 reached end at', tout && tout.toFixed(2), 'started return at', tback && tback.toFixed(2), 'final', pos(S, c, '1A1')); }
// 9 sequence
{ const { c, S } = load(8); run(S, 0.2); press(S, c, '1S3', true); run(S, 0.2); press(S, c, '1S3', false); const log = []; let pa = 0, pb = 0;
  for (let i = 0; i < 500; i++) { run(S, 0.01); const a = +pos(S, c, '1A1') > 50 ? 1 : 0, b = +pos(S, c, '2A1') > 50 ? 1 : 0; if (a !== pa) log.push(a ? 'A+' : 'A-'); if (b !== pb) log.push(b ? 'B+' : 'B-'); pa = a; pb = b; }
  console.log('ex9 order:', log.join(' ')); }
