'use strict';
/* Built-in exercises. Every circuit is drawn on the 10 px grid; tubes join component ports. */
(function () {
  function builder() {
    const comps = [], tubes = [];
    let k = 0;
    const add = (type, x, y, p = {}, o = {}) => {
      const c = PL.newComp(type, x, y, p);
      c.id = 'c' + (++k); c.rot = o.rot || 0; c.flip = !!o.flip;
      comps.push(c); return c;
    };
    const tube = (a, pa, b, pb) => tubes.push({ id: 't' + (tubes.length + 1), a: { c: a.id, p: pa }, b: { c: b.id, p: pb } });
    const J = (x, y) => add('junction', x, y);
    const text = (x, y, t, size = 13) => add('text', x, y, { t, size });
    return { add, tube, J, text, done: title => ({ v: 1, title, comps, tubes }) };
  }
  const push = (name, extra = {}) => Object.assign({ name, ways: '32nc', L: 'push', R: 'spring' }, extra);
  const roller = (name, cyl, at) => ({ name, ways: '32nc', L: 'roller', R: 'spring', cyl, at });
  const impulse = name => ({ name, ways: '52', L: 'pilot', R: 'pilot', init: 'R' });

  const EX = PL.EXAMPLES = [];
  const ex = (title, level, goal, task, build) => EX.push({ id: 'ex' + (EX.length + 1), title, level, goal, task, build });

  ex('Direct control of a single-acting cylinder', 'Basics',
    'A 3/2-way pushbutton valve switches air straight to the cylinder.',
    ['Start the simulation and hold the pushbutton of 1S1. The cylinder extends; release it and the spring pushes the piston back.',
      'Watch the line colours: dark blue lines carry pressure, pale lines are vented.',
      'Try: lower the supply pressure to 1 bar. Why does the cylinder no longer extend fully against its spring?'],
    () => {
      const b = builder();
      const cyl = b.add('cyl', 300, 100, { name: '1A1', kind: 'single', bore: 25, rod: 8, stroke: 50 });
      const v = b.add('valve', 260, 220, push('1S1'));
      const s = b.add('supply', 250, 300);
      b.tube(v, '2', cyl, 'A'); b.tube(s, '1', v, '1');
      return b.done('Direct control of a single-acting cylinder');
    });

  ex('Indirect control of a double-acting cylinder', 'Basics',
    'A small signal valve pilots a larger 5/2-way valve that moves the cylinder.',
    ['Hold 1S1. Its signal reaches pilot port 14 of 1V1, the 5/2-way valve switches and air flows 1 → 4 into the cap end.',
      'Release 1S1. The spring returns 1V1, air flows 1 → 2 and the cylinder retracts while the cap end exhausts through 5.',
      'Why use two valves? The signal valve can be small and placed at the operator, the power valve near the cylinder.'],
    () => {
      const b = builder();
      const cyl = b.add('cyl', 300, 80, { name: '1A1' });
      const v = b.add('valve', 300, 200, { name: '1V1', ways: '52', L: 'pilot', R: 'spring' });
      const s1 = b.add('valve', 150, 300, push('1S1'));
      const sup = b.add('supply', 300, 390), j = b.J(300, 350);
      b.tube(v, '4', cyl, 'A'); b.tube(v, '2', cyl, 'B'); b.tube(s1, '2', v, '14');
      b.tube(sup, '1', j, '1'); b.tube(j, '1', v, '1'); b.tube(j, '1', s1, '1');
      return b.done('Indirect control of a double-acting cylinder');
    });

  function logicCircuit(type, title) {
    const b = builder();
    const cyl = b.add('cyl', 360, 20, { name: '1A1' });
    const v = b.add('valve', 360, 140, { name: '1V1', ways: '52', L: 'pilot', R: 'spring' });
    const lg = b.add(type, 180, 230, { qn: 500 });
    const s1 = b.add('valve', 100, 320, push('1S1')), s2 = b.add('valve', 260, 320, push('1S2'));
    const sup = b.add('supply', 360, 440), j1 = b.J(360, 380), j2 = b.J(250, 380);
    b.tube(v, '4', cyl, 'A'); b.tube(v, '2', cyl, 'B'); b.tube(lg, '2', v, '14');
    b.tube(s1, '2', lg, 'x'); b.tube(s2, '2', lg, 'y');
    b.tube(sup, '1', j1, '1'); b.tube(j1, '1', v, '1'); b.tube(j1, '1', j2, '1'); b.tube(j2, '1', s2, '1'); b.tube(j2, '1', s1, '1');
    return b.done(title);
  }
  ex('OR function: two control points', 'Logic',
    'A shuttle valve lets either of two pushbuttons extend the cylinder.',
    ['Press 1S1 or 1S2 (or both). Either signal switches 1V1.',
      'Look at the ball in the shuttle valve: it closes the input that is not pressurised, so the signal cannot escape through the exhaust of the other pushbutton valve.',
      'Try: replace the shuttle valve with a plain T-junction. What goes wrong?'],
    () => logicCircuit('or', 'OR function: two control points'));

  ex('AND function: two-hand operation', 'Logic',
    'A dual-pressure valve only passes a signal when both pushbuttons are pressed.',
    ['Press only 1S1: nothing happens. Shift-click 1S1 to keep it pressed, then press 1S2: the cylinder extends.',
      'This is the idea behind a two-hand safety control: the operator needs both hands on the buttons, away from the moving part.',
      'Real two-hand control blocks also check that both buttons are pressed within about 0.5 s. Discuss why.'],
    () => logicCircuit('and', 'AND function: two-hand operation'));

  ex('Speed control: meter-out throttling', 'Flow control',
    'One-way flow control valves set the extend and retract speed by throttling the exhaust air.',
    ['Switch the lever of 1V1 (it stays put thanks to the detent). Compare the speed with the opening of 1V2 and 1V3.',
      'Watch the right-hand gauge (rod side) while extending: the throttled exhaust air builds a back pressure there. This air cushion keeps the motion smooth, even with a varying load.',
      'Try: set an opening to 100 % and then to 5 %. Then flip a flow control valve (F key in Edit mode) so that it throttles the supply air instead (meter-in) and compare.'],
    () => {
      const b = builder();
      const cyl = b.add('cyl', 300, 30, { name: '1A1', load: 50 });
      const f1 = b.add('fcv', 250, 130, { open: 30 }), f2 = b.add('fcv', 350, 130, { open: 30 });
      const ja = b.J(250, 80), jb = b.J(350, 80);
      const ga = b.add('gauge', 180, 80, {}, { rot: 270 }), gb = b.add('gauge', 420, 80, {}, { rot: 90 });
      const v = b.add('valve', 300, 240, { name: '1V1', ways: '52', L: 'lever', R: 'spring' });
      const sup = b.add('supply', 300, 340);
      b.tube(f1, '2', ja, '1'); b.tube(ja, '1', cyl, 'A'); b.tube(f2, '2', jb, '1'); b.tube(jb, '1', cyl, 'B');
      b.tube(ja, '1', ga, '1'); b.tube(jb, '1', gb, '1');
      b.tube(v, '4', f1, '1'); b.tube(v, '2', f2, '1'); b.tube(sup, '1', v, '1');
      b.text(180, 160, '1V2'); b.text(380, 160, '1V3');
      return b.done('Speed control: meter-out throttling');
    });

  ex('Quick exhaust valve', 'Flow control',
    'Two identical cylinders, one with a quick exhaust valve. Compare how fast they return.',
    ['Hold 1S1 until both cylinders are out, then release it. One button pilots both valves 1V1 and 2V1, so both cylinders get the same command.',
      '1A1 returns much faster: its air escapes through the large exhaust port 3 right at the cylinder, instead of travelling back through the line and the small valve 1V1.',
      'Look at the state diagram below the drawing to compare the two return strokes.'],
    () => {
      const b = builder();
      const c1 = b.add('cyl', 260, 40, { name: '1A1', kind: 'single', bore: 50, rod: 16, stroke: 100 });
      const c2 = b.add('cyl', 520, 40, { name: '2A1', kind: 'single', bore: 50, rod: 16, stroke: 100 });
      const q = b.add('qev', 210, 110);
      const v1 = b.add('valve', 110, 220, { name: '1V1', ways: '32nc', L: 'pilot', R: 'spring' });
      const v2 = b.add('valve', 480, 220, { name: '2V1', ways: '32nc', L: 'pilot', R: 'spring' });
      const s = b.add('valve', 300, 330, push('1S1'));
      const sup = b.add('supply', 290, 450), js = b.J(290, 270), j0 = b.J(290, 400);
      b.tube(q, '2', c1, 'A'); b.tube(v1, '2', q, '1'); b.tube(v2, '2', c2, 'A');
      b.tube(s, '2', js, '1'); b.tube(js, '1', v1, '12'); b.tube(js, '1', v2, '12');
      b.tube(sup, '1', j0, '1'); b.tube(j0, '1', s, '1'); b.tube(j0, '1', v1, '1'); b.tube(j0, '1', v2, '1');
      return b.done('Quick exhaust valve');
    });

  ex('Automatic oscillation with limit valves', 'Sequences',
    'Roller lever valves at both ends of the stroke make the cylinder move back and forth on its own.',
    ['Turn on the start lever 1S3. 1S1 is pressed by the cam at the retracted end, so 14 of the impulse valve 1V1 gets air and the cylinder extends.',
      'At the end of the stroke the cam presses 1S2, which signals 12 and the cylinder returns. This repeats until you turn 1S3 off.',
      'The orange marks above the piston rod show where each roller valve sits. Change the cam position of 1S2 to 60 % and watch the stroke shorten.'],
    () => {
      const b = builder();
      const cyl = b.add('cyl', 300, 40, { name: '1A1' });
      const v = b.add('valve', 300, 170, impulse('1V1'));
      const s1 = b.add('valve', 130, 290, roller('1S1', '1A1', 0));
      const s2 = b.add('valve', 470, 290, roller('1S2', '1A1', 100));
      const s3 = b.add('valve', 130, 410, { name: '1S3', ways: '32nc', L: 'lever', R: 'spring' });
      const sup = b.add('supply', 300, 500), j = b.J(300, 460);
      b.tube(v, '4', cyl, 'A'); b.tube(v, '2', cyl, 'B');
      b.tube(s1, '2', v, '14'); b.tube(s2, '2', v, '12'); b.tube(s3, '2', s1, '1');
      b.tube(sup, '1', j, '1'); b.tube(j, '1', v, '1'); b.tube(j, '1', s3, '1'); b.tube(j, '1', s2, '1');
      return b.done('Automatic oscillation with limit valves');
    });

  ex('Time delay before return', 'Sequences',
    'The cylinder extends, waits a set time at the end position, then returns.',
    ['Press the start button 1S1. When the piston reaches 1S2, the time delay valve 1V2 starts counting.',
      'After the delay (3 s), 1V2 opens and signals 12 of 1V1: the cylinder returns. Change the delay time of 1V2, even while the simulation runs.',
      'A real pneumatic timer uses a throttle that slowly fills a small reservoir; the valve switches when the reservoir pressure is high enough.'],
    () => {
      const b = builder();
      const cyl = b.add('cyl', 300, 40, { name: '1A1' });
      const v = b.add('valve', 300, 170, impulse('1V1'));
      const s1 = b.add('valve', 130, 300, push('1S1'));
      const t = b.add('timer', 500, 300, { name: '1V2', t: 3 }, { flip: true });
      const s2 = b.add('valve', 690, 410, roller('1S2', '1A1', 100));
      const sup = b.add('supply', 300, 540);
      const j0 = b.J(300, 480), j1 = b.J(120, 480), j2 = b.J(510, 480), j3 = b.J(680, 480);
      b.tube(v, '4', cyl, 'A'); b.tube(v, '2', cyl, 'B');
      b.tube(s1, '2', v, '14'); b.tube(t, '2', v, '12'); b.tube(s2, '2', t, '12');
      b.tube(sup, '1', j0, '1'); b.tube(j0, '1', v, '1'); b.tube(j0, '1', j1, '1'); b.tube(j1, '1', s1, '1');
      b.tube(j0, '1', j2, '1'); b.tube(j2, '1', t, '1'); b.tube(j2, '1', j3, '1'); b.tube(j3, '1', s2, '1');
      return b.done('Time delay before return');
    });

  ex('Sequence A+ B+ A− B−', 'Sequences',
    'Two cylinders work in a fixed order. Each movement is started by a limit valve that confirms the previous one.',
    ['Press Start (1S3). Sequence: 1A1 extends (A+), then 2A1 extends (B+), then 1A1 retracts (A−), then 2A1 retracts (B−).',
      'Signal path: Start AND 2S1 (B home) → A+. 1S2 (A out) → B+. 2S2 (B out) → A−. 1S1 (A home) → B−.',
      'Open the state diagram and compare it with the sequence you would draw on paper. Then try to build A+ B+ B− A− and find out why it needs extra measures (signal overlap).'],
    () => {
      const b = builder();
      const A = b.add('cyl', 200, 40, { name: '1A1' }), B = b.add('cyl', 560, 40, { name: '2A1' });
      const v1 = b.add('valve', 200, 170, impulse('1V1')), v2 = b.add('valve', 560, 170, impulse('2V1'));
      const b0 = b.add('valve', 80, 320, roller('2S1', '2A1', 0));
      const st = b.add('valve', 80, 410, push('1S3'));
      const b1 = b.add('valve', 300, 320, roller('2S2', '2A1', 100));
      const a1 = b.add('valve', 470, 320, roller('1S2', '1A1', 100));
      const a0 = b.add('valve', 680, 320, roller('1S1', '1A1', 0));
      const sup = b.add('supply', 200, 540);
      const j0 = b.J(200, 480), jl = b.J(70, 480), j2 = b.J(290, 480), j3 = b.J(460, 480), j4 = b.J(560, 480), j5 = b.J(670, 480);
      b.tube(v1, '4', A, 'A'); b.tube(v1, '2', A, 'B'); b.tube(v2, '4', B, 'A'); b.tube(v2, '2', B, 'B');
      b.tube(b0, '2', v1, '14'); b.tube(st, '2', b0, '1'); b.tube(b1, '2', v1, '12');
      b.tube(a1, '2', v2, '14'); b.tube(a0, '2', v2, '12');
      b.tube(sup, '1', j0, '1'); b.tube(j0, '1', v1, '1'); b.tube(j0, '1', jl, '1'); b.tube(jl, '1', st, '1');
      b.tube(j0, '1', j2, '1'); b.tube(j2, '1', b1, '1'); b.tube(j2, '1', j3, '1'); b.tube(j3, '1', a1, '1');
      b.tube(j3, '1', j4, '1'); b.tube(j4, '1', v2, '1'); b.tube(j4, '1', j5, '1'); b.tube(j5, '1', a0, '1');
      return b.done('Sequence A+ B+ A− B−');
    });
})();
