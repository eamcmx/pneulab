'use strict';
/* Workbench exercises: a starting circuit, a brief, and a checker that runs the student's circuit. */
(function () {
  const C = PL.cascade, R = C.ROMAN;
  function builder(title) {
    const comps = [], tubes = [];
    let k = 0;
    const add = (type, x, y, p = {}, rot = 0) => { const c = PL.newComp(type, x, y, p); c.id = 'c' + (++k); c.rot = rot; comps.push(c); return c; };
    const tube = (a, pa, b, pb) => tubes.push({ id: 't' + (tubes.length + 1), a: { c: a.id, p: pa }, b: { c: b.id, p: pb } });
    return { add, tube, done: () => ({ v: 1, title, comps, tubes }) };
  }
  const push = (name, x = {}) => Object.assign({ name, ways: '32nc', L: 'push', R: 'spring' }, x);

  /* test rig on a copy of the student's circuit */
  function rig(circ) {
    const S = new PL.Sim(circ), find = n => circ.comps.find(c => c.p && c.p.name === n);
    const r = {
      S, find,
      hold(n, on = true) { const c = find(n); PL.DEFS[c.type].press(c, S.cs(c), -1000, on, false); },
      latch(n) { const c = find(n); const s = S.cs(c); s.latch.L = !s.latch.L; },
      run(t) { S.run(t); },
      x(n) { const s = S.cs(find(n)); return s.x / s.L; },
      // time until pred() holds, or null
      until(pred, max) { let t = 0; while (t < max) { S.run(0.01); t += 0.01; if (pred()) return t; } return null; },
    };
    return r;
  }
  function need(circ, names) {
    const miss = names.filter(n => !circ.comps.some(c => c.p && c.p.name === n));
    return miss.length ? [{ ok: false, msg: `Missing component${miss.length > 1 ? 's' : ''}: ${miss.join(', ')}. Use Reset to get them back, or give your component that label.` }] : null;
  }
  const res = (ok, msg) => ({ ok, msg });

  // remove the signal wiring of a generated cascade so the student draws it
  function stripCascade(circ, { keepLines = true } = {}) {
    const byId = {}; circ.comps.forEach(c => { byId[c.id] = c; });
    const signalPort = (e) => {
      const c = byId[e.c];
      if (!c) return true;
      if (c.type === 'valve' && ['12', '14', '10'].includes(e.p)) return true;
      if (c.type === 'valve' && (c.p.L === 'roller' || c.p.name === '0S1')) return true;
      return false;
    };
    circ.tubes = circ.tubes.filter(t => !signalPort(t.a) && !signalPort(t.b));
    const yLines = new Set(circ.comps.filter(c => c.type === 'text' && /^Line /.test(c.p.t)).map(c => c.y - 5));
    // group-line junctions: keep only the one fed by a memory valve, and stretch the line to the far right
    const lineJ = circ.comps.filter(c => c.type === 'junction' && yLines.has(c.y));
    const maxX = Math.max(...lineJ.map(j => j.x));
    const fed = new Set();
    circ.tubes.forEach(t => [[t.a, t.b], [t.b, t.a]].forEach(([a, b]) => { const ca = byId[a.c]; if (ca && ca.type === 'valve' && /^0V/.test(ca.p.name)) fed.add(b.c); }));
    const drop = new Set(lineJ.filter(j => !fed.has(j.id)).map(j => j.id));
    circ.comps = circ.comps.filter(c => !drop.has(c.id));
    circ.tubes = circ.tubes.filter(t => !drop.has(t.a.c) && !drop.has(t.b.c));
    if (keepLines) {
      let n = 900;
      lineJ.filter(j => fed.has(j.id)).forEach(j => {
        const e = PL.newComp('junction', maxX + 40, j.y); e.id = 'c' + (n++); circ.comps.push(e);
        circ.tubes.push({ id: 't' + (n++), a: { c: j.id, p: '1' }, b: { c: e.id, p: '1' } });
      });
    } else {
      circ.comps = circ.comps.filter(c => !(c.type === 'junction' && yLines.has(c.y)));
      circ.tubes = circ.tubes.filter(t => byId[t.a.c] && byId[t.b.c] && circ.comps.includes(byId[t.a.c]) && circ.comps.includes(byId[t.b.c]));
    }
    return circ;
  }
  function checkCascade(circ, seq) {
    const mv = C.parse(seq).moves, P = C.plan(mv);
    const names = [...new Set(mv.map(m => `${m.c.charCodeAt(0) - 64}A1`))].concat(['0S1']);
    const miss = need(circ, names); if (miss) return miss;
    const out = [];
    const r0 = rig(circ); r0.run(1.5);
    const moved = circ.comps.filter(c => c.type === 'cyl').some(c => r0.x(c.p.name) > 0.05);
    out.push(res(!moved, moved ? 'Something moves before Start is pressed. At rest the last group line has air: check that the Start button sits in series with the last sensor.' : 'At rest nothing moves until Start is pressed.'));
    const v = C.verify(JSON.parse(JSON.stringify(circ)), 16), want = mv.map(m => m.c + m.d);
    const n = v.log.findIndex((x, i) => x !== want[i]), ok = n < 0 && v.log.length === want.length;
    if (ok) out.push(res(true, `After one press of Start the machine ran ${seq.replace(/-/g, '−')} and stopped at rest.`));
    else {
      const at = n < 0 ? v.log.length : n, st = P.steps[at];
      const got = v.log.length ? v.log.join(' ').replace(/-/g, '−') : 'nothing';
      if (!st) out.push(res(false, `The machine ran ${got} and then kept going. Each Start should give exactly one cycle.`));
      else {
        const src = st.first ? `straight from line ${R[st.g]}` : `from roller valve ${st.by.sensor.label} (${st.by.sensor.name}), whose port 1 is fed by line ${R[st.g]}`;
        out.push(res(false, `Got: ${got}. Step ${at + 1} (${C.str(st.m)}) did not happen as expected. Its pilot port ${st.m.d === '+' ? 14 : 12} on ${st.m.c.charCodeAt(0) - 64}V1 should get air ${src}.`));
        const sw = P.switches.find(s => P.groups[s.from].includes(at - 1) && P.groups[s.from][P.groups[s.from].length - 1] === at - 1);
        if (sw) out.push(res(false, `This step begins a new group, so also check the group switch: roller valve ${sw.sensor.label} on line ${R[sw.from]} must pilot the memory valve towards line ${R[sw.to]}.`));
      }
    }
    return out;
  }

  const EX = PL.EXERCISES = {
    direct: {
      title: 'Parcel stamp', machine: 'press', seq: 'A+ A-',
      brief: '<p>An operator stamps the date onto parcels. While the operator holds the button, the stamp must press down; when it is released, the stamp returns.</p>',
      steps: ['Connect the air supply to port 1 of the pushbutton valve 1S1.', 'Connect port 2 of 1S1 to port A of the single-acting cylinder 1A1.', 'Press Simulate, hold 1S1, then press Check.'],
      start() { const b = builder('Parcel stamp'); b.add('cyl', 320, 90, { name: '1A1', kind: 'single', bore: 25, rod: 8, stroke: 50 }); b.add('valve', 200, 230, push('1S1')); b.add('supply', 60, 320); return b.done(); },
      check(c) {
        const m = need(c, ['1A1', '1S1']); if (m) return m;
        const r = rig(c); r.run(0.6);
        const out = [res(r.x('1A1') < 0.05, r.x('1A1') < 0.05 ? 'At rest the stamp stays up.' : 'The stamp moves without the button being pressed.')];
        r.hold('1S1'); const t = r.until(() => r.x('1A1') > 0.95, 2.5);
        out.push(res(t != null, t != null ? `Holding 1S1 extends the cylinder in ${t.toFixed(2)} s.` : 'Holding 1S1 does not extend 1A1. Does port 1 of 1S1 get air, and does port 2 lead to port A?'));
        r.hold('1S1', false); const t2 = r.until(() => r.x('1A1') < 0.05, 3);
        out.push(res(t2 != null, t2 != null ? 'Releasing 1S1 lets the spring return the cylinder.' : 'After releasing 1S1 the cylinder does not return. Port 2 must be able to vent through port 3.'));
        return out;
      },
    },
    indirect: {
      title: 'Bus door, indirect control', machine: 'door', seq: 'A+ A-',
      brief: '<p>A bus door is driven by a double-acting cylinder. The driver holds a small pushbutton; a 5/2-way air-piloted valve near the door does the heavy work.</p>',
      steps: ['Supply both valves: 1V1 port 1 and 1S1 port 1. A line can branch: drop it onto another line to add a T-junction.', 'Connect 1V1 port 4 to A and port 2 to B of 1A1.', 'Connect 1S1 port 2 to pilot port 14 of 1V1.'],
      start() { const b = builder('Bus door'); b.add('cyl', 340, 60, { name: '1A1' }); b.add('valve', 340, 200, { name: '1V1', ways: '52', L: 'pilot', R: 'spring' }); b.add('valve', 150, 330, push('1S1')); b.add('supply', 340, 420); return b.done(); },
      check(c) {
        const m = need(c, ['1A1', '1V1', '1S1']); if (m) return m;
        const r = rig(c); r.run(0.8);
        const out = [res(r.x('1A1') < 0.05, r.x('1A1') < 0.05 ? 'At rest the door is closed (cylinder retracted).' : 'At rest the cylinder is not retracted. In the normal position 1V1 connects 1 → 2, so port 2 must feed the rod end B.')];
        r.hold('1S1'); const t = r.until(() => r.x('1A1') > 0.95, 3);
        out.push(res(t != null, t != null ? `Pressing 1S1 opens the door in ${t.toFixed(2)} s.` : 'Pressing 1S1 does not extend 1A1. Follow the signal: 1S1 port 2 → pilot 14 of 1V1, then 1V1 port 4 → cylinder A.'));
        r.hold('1S1', false); const t2 = r.until(() => r.x('1A1') < 0.05, 3);
        out.push(res(t2 != null, t2 != null ? 'Releasing 1S1 closes the door again.' : 'The door does not close after releasing 1S1.'));
        return out;
      },
    },
    or: {
      title: 'Bus door from two places', machine: 'door', seq: 'A+ A-',
      brief: '<p>The door must open when the driver presses 1S1 <b>or</b> a passenger presses 1S2 inside the bus. Use the shuttle valve so that one button does not vent the other’s signal.</p>',
      steps: ['Connect 1S1 and 1S2 outputs to the two inputs of the shuttle valve.', 'Connect the shuttle output 2 to pilot 14 of 1V1.', 'Supply all three valves and connect 1V1 to the cylinder.'],
      start() { const b = builder('Bus door, OR'); b.add('cyl', 380, 40, { name: '1A1' }); b.add('valve', 380, 170, { name: '1V1', ways: '52', L: 'pilot', R: 'spring' }); b.add('or', 200, 250); b.add('valve', 110, 360, push('1S1')); b.add('valve', 290, 360, push('1S2')); b.add('supply', 380, 460); return b.done(); },
      check(c) {
        const m = need(c, ['1A1', '1V1', '1S1', '1S2']); if (m) return m;
        const out = [];
        for (const n of ['1S1', '1S2']) {
          const r = rig(c); r.run(0.5); r.hold(n); const t = r.until(() => r.x('1A1') > 0.95, 3);
          out.push(res(t != null, t != null ? `${n} alone opens the door.` : `${n} alone does not open the door. If you used a plain T-junction, the signal escapes through the exhaust of the other button: use the shuttle valve.`));
          const pp = r.S.pressureAt(r.find('1V1').id, '14');
          if (t != null) out.push(res(pp > 4.5, pp > 4.5 ? `The pilot signal reaches ${pp.toFixed(1)} bar: nothing escapes.` : `Only ${pp.toFixed(1)} bar reaches pilot 14 while ${n} is pressed. Air is escaping through the exhaust of the other button. Join the two signals with the shuttle valve, not a T-junction.`));
          r.hold(n, false); const t2 = r.until(() => r.x('1A1') < 0.05, 3);
          if (t != null) out.push(res(t2 != null, t2 != null ? `Releasing ${n} closes the door.` : `The door stays open after releasing ${n}.`));
        }
        return out;
      },
    },
    and: {
      title: 'Two-hand press', machine: 'press', seq: 'A+ A-',
      brief: '<p>A small press may only come down while the operator presses <b>both</b> buttons, so both hands are away from the tool. Use the dual-pressure valve.</p>',
      steps: ['Connect 1S1 and 1S2 to the two inputs of the dual-pressure valve.', 'Its output 2 pilots 14 of 1V1.', 'Supply the valves and connect 1V1 to the cylinder.'],
      start() { const b = builder('Two-hand press'); b.add('cyl', 380, 40, { name: '1A1' }); b.add('valve', 380, 170, { name: '1V1', ways: '52', L: 'pilot', R: 'spring' }); b.add('and', 200, 250); b.add('valve', 110, 360, push('1S1')); b.add('valve', 290, 360, push('1S2')); b.add('supply', 380, 460); return b.done(); },
      check(c) {
        const m = need(c, ['1A1', '1V1', '1S1', '1S2']); if (m) return m;
        const out = [];
        for (const n of ['1S1', '1S2']) {
          const r = rig(c); r.run(0.5); r.hold(n); r.run(1.5);
          out.push(res(r.x('1A1') < 0.05, r.x('1A1') < 0.05 ? `${n} alone does nothing. Good: one hand is not enough.` : `${n} alone moves the press. That is dangerous: both buttons must be needed.`));
        }
        const r = rig(c); r.run(0.5); r.hold('1S1'); r.hold('1S2'); const t = r.until(() => r.x('1A1') > 0.95, 3);
        out.push(res(t != null, t != null ? 'Both buttons together bring the press down.' : 'Pressing both buttons does not extend the cylinder.'));
        r.hold('1S2', false); const t2 = r.until(() => r.x('1A1') < 0.05, 3);
        out.push(res(t2 != null, t2 != null ? 'Letting go of one button returns the press at once.' : 'The press does not return when one button is released.'));
        return out;
      },
    },
    meterout: {
      title: 'Hopper gate that closes slowly', machine: 'gate', seq: 'A+ A-',
      brief: '<p>A gate under a grain hopper opens when the cylinder extends. It must <b>open quickly</b> but <b>close slowly</b> (retract in more than 1.5 s), so that the grain is not crushed. The valve and the rod-side line are already connected.</p>',
      steps: ['Add the one-way flow control valve into the line between 1V1 port 4 and cylinder port A.', 'Choose its direction: air must flow freely into the cylinder and be throttled on the way out. Mirror it with F if needed.', 'Test with the lever of 1V1, then press Check.'],
      start() {
        const b = builder('Hopper gate'); const cy = b.add('cyl', 320, 40, { name: '1A1', bore: 32, stroke: 100 });
        const v = b.add('valve', 320, 230, { name: '1V1', ways: '52', L: 'lever', R: 'spring' }); const s = b.add('supply', 320, 330);
        b.add('fcv', 170, 130, { open: 10 });
        b.tube(s, '1', v, '1'); b.tube(v, '2', cy, 'B'); return b.done();
      },
      check(c) {
        const m = need(c, ['1A1', '1V1']); if (m) return m;
        const r = rig(c); r.run(0.6); r.latch('1V1');
        const t1 = r.until(() => r.x('1A1') > 0.95, 4); r.run(0.5); r.latch('1V1');
        const t2 = r.until(() => r.x('1A1') < 0.05, 8);
        const out = [];
        out.push(res(t1 != null && t1 < 1.0, t1 == null ? 'The gate does not open. Is port A connected through the flow control valve?' : t1 < 1.0 ? `Opens quickly (${t1.toFixed(2)} s).` : `Opens too slowly (${t1.toFixed(2)} s): the flow control valve throttles the incoming air. Turn it round.`));
        out.push(res(t2 != null && t2 > 1.5, t2 == null ? 'The gate does not close.' : t2 > 1.5 ? `Closes slowly (${t2.toFixed(2)} s). The air leaving chamber A is throttled: this is meter-out control.` : `Closes too fast (${t2.toFixed(2)} s). The exhaust air from A must pass through the throttle, not the check valve.`));
        return out;
      },
    },
    dwell: {
      title: 'Stamping press with dwell time', machine: 'press', seq: 'A+ A-',
      brief: '<p>Press 1S1 once: the punch comes down, <b>holds for 2 seconds</b> so the glue can set, and then returns on its own. The roller valve 1S2 sits at the end of the stroke and the time delay valve 1V2 is set to 2 s.</p>',
      steps: ['1S1 port 2 → pilot 14 of the impulse valve 1V1; 1V1 drives the cylinder.', '1S2 (roller at 100 %) port 2 → pilot 12 of the time delay valve 1V2.', '1V2 port 2 → pilot 12 of 1V1. Supply 1V1, 1S1, 1S2 and 1V2 port 1.'],
      start() {
        const b = builder('Stamping press with dwell'); b.add('cyl', 320, 40, { name: '1A1' }); b.add('valve', 320, 170, { name: '1V1', ways: '52', L: 'pilot', R: 'pilot' });
        b.add('valve', 130, 310, push('1S1')); b.add('timer', 520, 310, { name: '1V2', t: 2 }); b.add('valve', 520, 440, { name: '1S2', ways: '32nc', L: 'roller', R: 'spring', cyl: '1A1', at: 100 }); b.add('supply', 320, 520); return b.done();
      },
      check(c) {
        const m = need(c, ['1A1', '1V1', '1S1', '1S2', '1V2']); if (m) return m;
        const r = rig(c); r.run(0.6);
        const out = [res(r.x('1A1') < 0.05, r.x('1A1') < 0.05 ? 'At rest the punch is up.' : 'The punch is not at rest before Start.')];
        r.hold('1S1'); r.run(0.3); r.hold('1S1', false);
        const t1 = r.until(() => r.x('1A1') > 0.95, 3);
        out.push(res(t1 != null, t1 != null ? 'One press of 1S1 brings the punch down.' : 'Pressing 1S1 does not extend the cylinder. Check 1S1 → 14 of 1V1 → port 4 → A.'));
        if (t1 == null) return out;
        const t2 = r.until(() => r.x('1A1') < 0.9, 6);
        out.push(res(t2 != null && t2 > 1.5 && t2 < 3, t2 == null ? 'The punch never returns. 1S2 must start the timer 1V2, and 1V2 must signal 12 of 1V1.' : t2 < 1.5 ? `The punch returns after only ${t2.toFixed(2)} s. The return signal must pass through the time delay valve.` : `It waits ${t2.toFixed(1)} s at the bottom, then returns.`));
        const t3 = r.until(() => r.x('1A1') < 0.05, 3);
        if (t2 != null) out.push(res(t3 != null, t3 != null ? 'Back at rest, ready for the next part.' : 'The punch does not return fully.'));
        return out;
      },
    },
    bending: {
      title: 'Bending machine (cascade, 2 groups)', machine: 'bending', seq: 'A+ B+ B- A-',
      brief: '<p>A sheet is clamped by A, bent by B, B returns and finally the clamp opens: <span class="seq">A+ B+ B− A−</span>. The power section, the memory valve 0V1 and the group lines are drawn. <b>You draw the signal lines.</b></p>',
      steps: ['Groups: I = A+ B+, II = B− A−.', 'Line I → pilot 14 of 1V1 (A+). Line II → pilot 12 of 2V1 (B−).', 'Roller a1 (1S2) fed by line I → 14 of 2V1 (B+). Roller b0 (2S1) fed by line II → 12 of 1V1 (A−).', 'b1 (2S2) fed by line I → 14 of 0V1 (switch to II). a0 (1S1) fed by line II → Start 0S1 → 12 of 0V1 (back to I).', 'Drop a line onto a group line to branch off it.'],
      start() { return stripCascade(C.build(C.parse('A+ B+ B- A-').moves)); },
      check: c => checkCascade(c, 'A+ B+ B- A-'),
    },
    drill: {
      title: 'Drilling station (cascade, 3 groups)', machine: 'drill', seq: 'A+ B+ B- A- C+ C-',
      brief: '<p>Clamp A, drill B down and up, unclamp, then eject with C: <span class="seq">A+ B+ B− A− C+ C−</span>. Work out the groups and the signal table first, then draw the signal lines.</p>',
      steps: ['Split into groups; you should get three.', 'Two memory valves, 0V1 and 0V2, are drawn. Line I and II come from 0V1, line III from 0V2.', 'Wire each movement following your signal table.', 'The sensor that ends group I pilots 14 of 0V1, the one that ends group II pilots 14 of 0V2, and the last one goes through Start to 12 of both memory valves.'],
      start() { return stripCascade(C.build(C.parse('A+ B+ B- A- C+ C-').moves)); },
      check: c => checkCascade(c, 'A+ B+ B- A- C+ C-'),
    },
    marking: {
      title: 'Final project: punching and marking station', machine: 'marking', seq: 'A+ B+ B- C+ C- A-',
      brief: '<p>Clamp A, punch with B, mark with C, unclamp: <span class="seq">A+ B+ B− C+ C− A−</span>. Only the power section and the memory valves are drawn. Draw everything else, group lines included.</p>',
      steps: ['Design on paper first: groups, lines, memory valves, signal table.', 'Draw the group lines from the memory valve outputs. Drop a line on empty sheet to start a junction.', 'Wire the sensors and pilots, then test with Start.'],
      start() { return stripCascade(C.build(C.parse('A+ B+ B- C+ C- A-').moves), { keepLines: false }); },
      check: c => checkCascade(c, 'A+ B+ B- C+ C- A-'),
    },
  };
  PL.benchRig = rig;
  PL.benchKit = { stripCascade, checkCascade };      // for Homework 7 (hw7.js), whose sequence comes from the student's digits
})();
