// Verify the cascade generator: every generated circuit must run its sequence exactly once per Start.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = process.argv[2] || path.join(__dirname, '..', 'src');
for (const f of ['core.js', 'valves.js', 'sim.js', 'cascade.js']) vm.runInThisContext(fs.readFileSync(path.join(src, f), 'utf8'), { filename: f });
const C = globalThis.PL.cascade;
const seqs = ['A+ B+ B- A-', 'A+ B+ A- B-', 'A+ A- B+ B-', 'A+ B+ C+ C- B- A-', 'A+ B+ B- C+ C- A-', 'A+ B+ C+ B- C- A-',
  'A+ B+ B- C+ C- D+ D- A-', 'A+ B+ C+ D+ D- C- B- A-', 'A+ C+ B+ C- B- A-', 'A+ A-', 'A+ B+ C+ A- B- C-'];
let bad = 0;
for (const s of seqs) {
  const p = C.parse(s);
  if (p.error) { console.log(s, 'PARSE', p.error); bad++; continue; }
  const plan = C.plan(p.moves);
  const circ = C.build(p.moves);
  const r = C.verify(circ, 20);
  const want = p.moves.map(m => m.c + m.d).join(' '), got = r.log.join(' ');
  const ok = want === got;
  if (!ok) bad++;
  console.log((ok ? 'OK  ' : 'FAIL') + ` ${s.padEnd(26)} groups=${plan.groups.map(g => g.map(i => C.str(p.moves[i])).join(' ')).join(' | ').padEnd(34)} t=${r.t.toFixed(2)}s  got: ${got}`);
}
for (const s of ['A+ B+ A- B-', 'A+ B+ B- A-']) {
  const p = C.parse(s), r = C.verify(C.build(p.moves, { mode: 'naive' }), 6);
  console.log(`naive ${s}: overlap=${JSON.stringify(C.overlap(p.moves).map(o => C.str(o.move) + ' blocked by ' + o.blocker.label))} sim: ${r.log.join(' ')}`);
}
console.log(C.parse('A+ B+ B+').error, '|', C.parse('hello').error);
process.exit(bad ? 1 : 0);
