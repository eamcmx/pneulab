// Homework 7: every digit pair can pass with 10 points; the four orders build and run as cascades; the untouched start
// circuit scores nothing; a half-wired circuit scores in part; codes survive the round trip and refuse tampering; the
// bores and the what-if differ across the class; no answer sits so close to a step that rounding changes it.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = process.argv[2] || path.join(__dirname, '..');
for (const f of ['src/core.js', 'src/valves.js', 'src/sim.js', 'src/cascade.js', 'tutorial/bench.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const PL = globalThis.PL;
PL.W = {}; PL.wkit = {}; PL.esc = s => s; PL.LESSONS = [];
vm.runInThisContext(fs.readFileSync(path.join(root, 'tutorial/widgets6.js'), 'utf8'), { filename: 'widgets6.js' });
PL.W = null;                                      // hw7.js skips its page part without the widget kit
vm.runInThisContext(fs.readFileSync(path.join(root, 'tutorial/hw7.js'), 'utf8'), { filename: 'hw7.js' });
const H = PL.HW7, C = PL.cascade, K = ['A', 'B', 'C'];
let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };

console.log('the four orders');
const CLASS = ['A+ B+ B- A-', 'A+ B+ B- A- C+ C-', 'A+ B+ B- C+ C- A-'];
H.SEQS.forEach((s, v) => {
  const p = C.parse(s), plan = C.plan(p.moves), d = [...Array(100).keys()].find(x => H.variant(x) === v);
  ok(!p.error && !CLASS.includes(s), `${s}: parses, not a class exercise; groups ${plan.groups.map(g => g.map(i => C.str(p.moves[i])).join(' ')).join(' | ')}`);
  const full = C.build(p.moves), r = H.circuit(d, full);
  ok(r.solved, `${s}: the full cascade passes the checker (digits ${d})`);
  const start = H.exercise(d).start(), r0 = H.circuit(d, start), m0 = H.mark(d, { b: H.bores(d), c: r0.solved ? 'S' : r0.k });
  ok(!r0.solved && r0.k === 0 && m0.circuit === 0, `${s}: the untouched start circuit scores 0 for the circuit`);
  // cut the pilot line of the last movement: the first n-1 movements still run
  const cut = JSON.parse(JSON.stringify(full)), last = p.moves[p.moves.length - 1], pv = cut.comps.find(c => c.p && c.p.name === `${last.c.charCodeAt(0) - 64}V1`);
  const pin = last.d === '+' ? '14' : '12';
  cut.tubes = cut.tubes.filter(t => !((t.a.c === pv.id && t.a.p === pin) || (t.b.c === pv.id && t.b.p === pin)));
  const rc = H.circuit(d, cut), mc = H.mark(d, { b: H.bores(d), c: rc.solved ? 'S' : rc.k });
  ok(!rc.solved && rc.k === p.moves.length - 1 && mc.circuit === Math.floor(3 * (p.moves.length - 1) / p.moves.length), `${s}: last pilot cut: k = ${rc.k} of ${rc.n}, ${mc.circuit} of 4 points`);
});

console.log('every digit pair');
const tally = { v: {}, A: {}, B: {}, C: {}, wi: {}, cyc: [] };
let worst = { force: 1, below: 1, cyc: 1 }, allTen = true, allCodes = true;
for (let d = 0; d < 100; d++) {
  const t = H.target(d), b = H.bores(d);
  if (!H.full(b)) { ok(false, `digits ${d}: no DSBC is big enough`); continue; }
  const air = H.air(d, b), cyc = H.cycles(d, b), wi = H.whatif(d, b);
  const f = { b, air: +air.toPrecision(4), cyc, wi, c: 'S' }, m = H.mark(d, f);
  if (m.total !== 10) { allTen = false; console.log('   ', d, JSON.stringify(m)); }
  const code = H.code(d, f), back = H.decode(code);
  if (H.code(back.d, back.f) !== code || H.mark(back.d, back.f).total !== 10) allCodes = false;
  // the margins: the right bore beats its load, the one below falls short, both by enough that g = 10 or 9.8 cannot flip them
  for (const k of K) {
    const n = H.need(t)[k], i = H.BORES.indexOf(b[k]);
    worst.force = Math.min(worst.force, (H.gives(k, b[k]) - n) / n);
    if (i > 0) worst.below = Math.min(worst.below, (n - H.gives(k, H.BORES[i - 1])) / n);
    tally[k][b[k]] = (tally[k][b[k]] || 0) + 1;
  }
  const q = t.Q / air; worst.cyc = Math.min(worst.cyc, q - Math.floor(q), Math.ceil(q) - q || 1);
  tally.v[t.v] = (tally.v[t.v] || 0) + 1; tally.wi[wi] = (tally.wi[wi] || 0) + 1; tally.cyc.push(cyc);
}
ok(allTen, 'the right answers give 10 points for all 100 digit pairs');
ok(allCodes, 'every code decodes to itself and to 10 points');
ok(worst.force > 0, `the right bore always carries its load: smallest margin ${(100 * worst.force).toFixed(1)} %`);
ok(worst.below > 0.019, `the bore below always falls short by more than g = 10 m/s² could hide: smallest ${(100 * worst.below).toFixed(1)} %`);
console.log(`  the cycle rate: its nearest whole number is at least ${worst.cyc.toFixed(3)} away (the 1 % band covers the rest)`);
ok(Object.keys(tally.v).length === 4 && Object.values(tally.v).every(n => n >= 20 && n <= 30), `the four orders, 20 to 30 students each: ${JSON.stringify(tally.v)}`);
for (const k of K) ok(Object.keys(tally[k]).length >= 2, `bores of ${k} vary: ${JSON.stringify(tally[k])}`);
ok(Object.keys(tally.wi).length >= 5 && Math.max(...Object.values(tally.wi)) <= 40, `the what-if varies: ${JSON.stringify(tally.wi)}`);
console.log(`  cycles per minute run from ${Math.min(...tally.cyc)} to ${Math.max(...tally.cyc)}`);
const nb = [...Array(10).keys()].filter(d => H.variant(d) === H.variant(d + 1)).length;
ok(nb === 0, 'two neighbouring student numbers never get the same order');

console.log('wrong answers lose their points');
const d = [...Array(100).keys()].find(x => { const tt = H.target(x); return H.BORES.find(D => 0.9 * PL.DSBC[D][0] >= tt.FB) !== H.bores(x).B; }), b = H.bores(d), right = { b, air: H.air(d, b), cyc: H.cycles(d, b), wi: H.whatif(d, b), c: 'S' };
const t = H.target(d);
console.log(`  digits ${d}: ${t.seq}; loads A ${t.FA} N, B ${t.mB} kg = ${t.FB.toFixed(1)} N, C ${t.FC} N; strokes ${JSON.stringify(t.s)}; Q ${t.Q} l/min`);
console.log(`  bores ${JSON.stringify(b)}; air ${right.air.toFixed(4)} l; cycles ${right.cyc}; what-if ${right.wi}`);
const adv = Object.assign({}, b, { B: H.BORES.find(D => 0.9 * PL.DSBC[D][0] >= t.FB) });
ok(adv.B !== b.B, `B sized on its advancing force instead (${adv.B} mm, not ${b.B} mm) loses that point`);
const m2 = H.mark(d, Object.assign({}, right, { b: adv, air: H.air(d, adv), cyc: H.cycles(d, adv), wi: H.whatif(d, adv) }));
ok(m2.total === 9, `and keeps the follow-on points: ${m2.total} of 10`);
ok(H.mark(d, Object.assign({}, right, { air: right.air * 1.02 })).air === 0, 'free air 2 % off: no point');
ok(H.mark(d, Object.assign({}, right, { air: right.air * 1.009 })).air === 1, 'free air 0.9 % off: the point');
ok(H.mark(d, Object.assign({}, right, { cyc: right.cyc + 2 })).cyc === 0, 'cycles two too many: no point');
ok(H.target(d).Q / right.air - right.cyc > 0.5 && H.mark(d, Object.assign({}, right, { cyc: right.cyc + 1 })).cyc === 0, `${(H.target(d).Q / right.air).toFixed(2)} rounded up to ${right.cyc + 1} instead of down: no point`);
const lowAir = right.air * 0.992, lowCyc = Math.floor(H.target(d).Q / +H.sig(lowAir));
ok(H.mark(d, Object.assign({}, right, { air: lowAir, cyc: lowCyc })).cyc === 1, `free air 0.8 % low (${H.sig(lowAir)} l) and its own ${lowCyc} cycles: the point`);
let threw = false; try { H.decode(H.code(d, right).replace('.cS.', '.c3.')); } catch (_) { threw = true; }
ok(threw, 'a code with its circuit result changed is refused');
threw = false; try { H.decode('HW6.47.x'); } catch (_) { threw = true; }
ok(threw, 'a Homework 6 code is refused');
console.log(bad ? `${bad} FAILED` : 'ALL PASS');
process.exit(bad ? 1 : 0);
