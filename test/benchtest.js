// Every exercise: the reference solution must pass its checker; the untouched start circuit must fail.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = process.argv[2] || path.join(__dirname, '..');
for (const f of ['src/core.js', 'src/valves.js', 'src/sim.js', 'src/cascade.js', 'tutorial/bench.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const PL = globalThis.PL, EX = PL.EXERCISES, C = PL.cascade;
const T = (c, a, pa, b, pb) => { const f = n => c.comps.find(k => (k.p && k.p.name === n) || k.id === n || (n === 'supply' && k.type === 'supply') || (n === k.type)); c.tubes.push({ id: 'x' + c.tubes.length + Math.random(), a: { c: f(a).id, p: pa }, b: { c: f(b).id, p: pb } }); };
const sol = {
  direct: c => { T(c, 'supply', '1', '1S1', '1'); T(c, '1S1', '2', '1A1', 'A'); },
  indirect: c => { T(c, 'supply', '1', '1V1', '1'); T(c, 'supply', '1', '1S1', '1'); T(c, '1V1', '4', '1A1', 'A'); T(c, '1V1', '2', '1A1', 'B'); T(c, '1S1', '2', '1V1', '14'); },
  or: c => { for (const v of ['1V1', '1S1', '1S2']) T(c, 'supply', '1', v, '1'); T(c, '1V1', '4', '1A1', 'A'); T(c, '1V1', '2', '1A1', 'B'); T(c, '1S1', '2', 'or', 'x'); T(c, '1S2', '2', 'or', 'y'); T(c, 'or', '2', '1V1', '14'); },
  and: c => { for (const v of ['1V1', '1S1', '1S2']) T(c, 'supply', '1', v, '1'); T(c, '1V1', '4', '1A1', 'A'); T(c, '1V1', '2', '1A1', 'B'); T(c, '1S1', '2', 'and', 'x'); T(c, '1S2', '2', 'and', 'y'); T(c, 'and', '2', '1V1', '14'); },
  meterout: c => { T(c, '1V1', '4', 'fcv', '1'); T(c, 'fcv', '2', '1A1', 'A'); },
  dwell: c => { for (const v of ['1V1', '1S1', '1S2']) T(c, 'supply', '1', v, '1'); T(c, 'supply', '1', '1V2', '1'); T(c, '1V1', '4', '1A1', 'A'); T(c, '1V1', '2', '1A1', 'B'); T(c, '1S1', '2', '1V1', '14'); T(c, '1S2', '2', '1V2', '12'); T(c, '1V2', '2', '1V1', '12'); },
};
const wrong = { meterout: c => { T(c, '1V1', '4', 'fcv', '2'); T(c, 'fcv', '1', '1A1', 'A'); }, or: c => { for (const v of ['1V1', '1S1', '1S2']) T(c, 'supply', '1', v, '1'); T(c, '1V1', '4', '1A1', 'A'); T(c, '1V1', '2', '1A1', 'B'); T(c, '1S1', '2', '1V1', '14'); T(c, '1S2', '2', '1V1', '14'); } };
let bad = 0;
const show = (tag, r) => { const ok = r.every(x => x.ok); console.log(`  ${tag.padEnd(9)} ${ok ? 'PASS' : 'fail'}  ${r.map(x => (x.ok ? '+ ' : '- ') + x.msg).join(' | ')}`); return ok; };
for (const id in EX) {
  const e = EX[id];
  console.log(id);
  const s0 = show('start', e.check(e.start())); if (s0) { bad++; console.log('  !! start circuit already passes'); }
  let solved;
  if (sol[id]) { solved = e.start(); sol[id](solved); }
  else solved = C.build(C.parse(e.seq).moves);
  if (!show('solution', e.check(solved))) { bad++; console.log('  !! reference solution fails'); }
  if (wrong[id]) { const w = e.start(); wrong[id](w); if (show('wrong', e.check(w))) { bad++; console.log('  !! wrong solution passes'); } }
}
process.exit(bad ? 1 : 0);
