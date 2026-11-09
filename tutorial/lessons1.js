'use strict';
/* Modules 1 and 2: air at work, components and symbols. */
(function () {
  PL.MODULES = [
    { id: 0, title: 'The theory' },
    { id: 1, title: 'Air at work' },
    { id: 2, title: 'Components and symbols' },
    { id: 3, title: 'Basic circuits' },
    { id: 4, title: 'Sequences' },
    { id: 5, title: 'The cascade method' },
    { id: 6, title: 'Oil and electricity: choosing a drive' },
    { id: 7, title: 'Homework 7' },
  ];
  PL.LESSONS = PL.LESSONS || [];            // module 0 (lessons0.js) comes first
  const lesson = o => PL.LESSONS.push(o);
  const ex = i => () => { const x = PL.EXAMPLES[i]; return x.build(); };
  PL.mini = function (title, fn) {   // small builder for lesson circuits
    const comps = [], tubes = []; let k = 0;
    const add = (type, x, y, p = {}, rot = 0) => { const c = PL.newComp(type, x, y, p); c.id = 'c' + (++k); c.rot = rot; comps.push(c); return c; };
    const tube = (a, pa, b, pb) => tubes.push({ id: 't' + (tubes.length + 1), a: { c: a.id, p: pa }, b: { c: b.id, p: pb } });
    fn(add, tube);
    return { v: 1, title, comps, tubes };
  };

  /* ------------------------------------------------------------------ 1.1 */
  lesson({
    id: '1-1', mod: 1, title: 'Pneumatics around you', min: 8, you: 'see where compressed air is used and why',
    html: `<p class="lead">A bus door hisses open. A parcel gets its date stamp. A car body is clamped for welding. In each case compressed air is doing the work. This course takes you from what pressure is, all the way to designing automatic machines with the cascade method.</p>
<div data-w="gal"></div>
<h2>Why engineers choose air</h2>
<p>Pneumatics is one of three ways to make things move in a machine. Each has its place:</p>
<div class="tw"><table class="t"><tr><th></th><th>Pneumatics (air)</th><th>Hydraulics (oil)</th><th>Electric drives</th></tr>
<tr><td>Typical force</td><td>small to medium, up to a few kN</td><td>very large</td><td>medium to large</td></tr>
<tr><td>Speed</td><td>fast, simple to adjust</td><td>slower</td><td>fully programmable</td></tr>
<tr><td>Positioning</td><td>best between two end stops</td><td>good</td><td>very precise</td></tr>
<tr><td>Overload</td><td>harmless, it just stalls</td><td>needs a relief valve</td><td>needs current limiting</td></tr>
<tr><td>Cleanliness</td><td>exhaust is air</td><td>oil can leak</td><td>clean</td></tr>
<tr><td>Energy efficiency</td><td>low: compressing air is costly</td><td>medium</td><td>high</td></tr>
<tr><td>Component cost</td><td>low</td><td>high</td><td>medium to high</td></tr></table></div>
<div class="call key"><b class="h">Key idea</b><p>Air is the first choice for fast, repeated movements between two end positions: clamp, push, lift, eject, open, close. Not for heavy loads or for stopping accurately in mid-stroke.</p></div>
<h2>Air on a robot</h2>
<p>The joints of an industrial robot are driven by electric motors, because they must stop anywhere along a path, and air does that badly. Air works at the end of the arm. A <b>parallel gripper</b> closes two jaws with one small piston. A <b>vacuum cup</b> holds a box or a sheet by suction; an <b>ejector</b>, a small nozzle that makes vacuum from compressed air, feeds it. Both make one quick movement between two states, open or closed, held or let go, and that is the job air does best. The robot controller switches their valves like any other output.</p>
<div data-w="rob"></div>
<p>Topic 10, End of arm tooling and gripping devices, sizes grippers and suction cups for real loads. It builds on this topic: the gripping force is pressure times piston area, valves switch the gripper, and every stroke costs air.</p>
<h2>How this course works</h2>
<ul><li><b>Every drawing is alive.</b> Circuit figures run a real simulation: click a valve to operate it, watch the pressure spread through the lines.</li>
<li><b>Practise as you go.</b> Questions and calculations give instant feedback.</li>
<li><b>Build real circuits.</b> In workbench exercises you draw the circuit yourself, and <i>Check my circuit</i> tests it.</li>
<li><b>Your progress stays in this browser.</b> The tick marks in the lesson list show what you have done.</li></ul>
<h2>The road ahead</h2>
<ol start="0"><li><b>The theory.</b> The whole topic on four pages, with every working formula: read it first.</li>
<li><b>Air at work.</b> Pressure, force and how compressed air is made and cleaned.</li>
<li><b>Components and symbols.</b> Cylinders, valves and how to read their ISO 1219 symbols.</li>
<li><b>Basic circuits.</b> Direct and indirect control, logic, speed control and timing.</li>
<li><b>Sequences.</b> Describing a machine’s cycle and the trap of signal overlap.</li>
<li><b>The cascade method.</b> A reliable recipe for designing any multi-cylinder sequence.</li>
<li><b>Oil and electricity.</b> A hydraulic cylinder beside an air one, and how to choose a drive for a job.</li>
<li><b>Homework 7.</b> The control and the cylinders of a bush press, checked on the workbench.</li></ol>
<div data-w="q"></div>`,
    w: {
      gal: ['gallery', { title: 'Pneumatics at work', items: [['bending', 'Clamp, then bend a metal sheet.'], ['lift', 'Lift a box and push it onto a higher conveyor.'], ['door', 'Open and close the doors of a bus or train.'], ['press', 'Stamp, punch or press a part.']] }],
      rob: ['photo', { title: 'At the end of a robot arm', items: [['gripper_dhps16', '<b>Festo DHPS-16-A parallel gripper.</b> One double-acting piston moves both jaws, 5 mm each. At 6 bar it closes with 190 N in total and can close in 41 ms. Festo data sheet 1254043.'], ['cup_spb1', '<b>Schmalz SPB1 80 bellows suction cup</b>, from below and from the side. At −0.6 bar of vacuum it holds a dry, smooth, flat part with 166 N, before any safety factor. Schmalz data sheet 10.01.06.03071.']] }],
      q: ['mcq', { id: '1-1', qs: [
        { q: 'A machine must hold a part at exactly 37.5 mm, then at 81.2 mm, then at 12.0 mm. Which drive suits it best?', o: ['A standard pneumatic cylinder', 'An electric servo drive', 'A single-acting cylinder with a stronger spring'], a: 1, ex: 'Pneumatic cylinders are made to run between two end stops. Accurate positions in mid-stroke call for an electric servo drive.' },
        { q: 'What happens when a pneumatic cylinder is overloaded?', o: ['The pressure rises until a pipe bursts', 'It stalls without damage', 'The compressor stops to protect the cylinder'], a: 1, ex: 'Air is compressible and the pressure is limited by the regulator, so an overloaded cylinder simply stops. This is one reason air is popular for clamping.' },
        { q: 'What is the main drawback of compressed air as an energy carrier?', o: ['Its exhaust leaves oil mist on every product', 'Making it costs a lot of electrical energy', 'Stored air is as dangerous as stored fuel'], a: 1, ex: 'Compressing air turns much of the electrical energy into heat. Pneumatics is cheap to build but comparatively expensive to run, which is why leaks matter.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 1.2 */
  lesson({
    id: '1-2', mod: 1, title: 'Pressure and force', min: 20, you: 'calculate cylinder forces and air consumption',
    html: `<p class="lead">A cylinder is a force converter: air pressure acting on the piston area becomes a push. One formula carries you a long way.</p>
<h2>Pressure is force per area</h2>
<div class="formula">p = F / A &nbsp; ⇔ &nbsp; F = p · A<small>p in pascal (Pa = N/m²), F in newton (N), A in square metres (m²)</small></div>
<p>The pascal is tiny, so pneumatics uses the <b>bar</b>:</p>
<div class="tw"><table class="t" style="max-width:520px"><tr><th>Unit</th><th>Value</th></tr><tr><td>1 bar</td><td>100 000 Pa = 0.1 MPa ≈ 14.5 psi</td></tr><tr><td>Atmosphere at sea level</td><td>about 1.013 bar (absolute)</td></tr><tr><td>Typical factory air</td><td>6 bar (gauge)</td></tr></table></div>
<div class="call warn"><b class="h">Gauge or absolute?</b><p>A pressure gauge shows 0 bar when it is open to the air around us. That is <b>gauge pressure</b>, and it is what “6 bar” means on a machine. <b>Absolute pressure</b> counts from a perfect vacuum, so 6 bar gauge ≈ 7 bar absolute. Use gauge pressure for forces and absolute pressure for gas laws.</p></div>
<h2>Cylinder forces</h2>
<p>When extending, air pushes on the full piston area <i>A = π·D²/4</i>. When retracting, it pushes on the ring around the rod, <i>A − a</i>, so the retracting force is always smaller. Seal friction eats roughly 10 % of the theoretical force.</p>
<div data-w="force"></div>
<div data-w="n1"></div>
<div data-w="n2"></div>
<div data-w="n3"></div>
<h2>How much air does it use?</h2>
<p>Air is compressible. Boyle’s law says that at constant temperature the product of absolute pressure and volume stays the same:</p>
<div class="formula">p₁ · V₁ = p₂ · V₂ &nbsp; <small>(absolute pressures)</small></div>
<p>To fill a cylinder at 6 bar gauge (7 bar absolute), the compressor must draw in 7 times the cylinder volume of <i>free air</i>. That is why compressor capacity is given in litres of free air per minute.</p>
<div data-w="air"></div>
<div data-w="n4"></div>
<div data-w="q"></div>`,
    w: {
      force: ['force', {}],
      n1: ['num', { id: 'clamp', title: 'Size a clamp', ctx: 'A clamping cylinder must press a wooden part with at least <b>400 N</b>. Factory air is <b>6 bar</b>, and you allow 10 % for friction.', q: 'What is the smallest piston diameter that will do?', unit: 'mm', ans: 30.7, tol: 0.03, dp: 1, hint: 'Effective force = 0.9 · p · A. Solve for A, then D = √(4A/π). Use p = 6 × 10⁵ Pa.', sol: 'A = F / (0.9 · p) = 400 / (0.9 × 600 000) = 7.41 × 10⁻⁴ m².<br>D = √(4A/π) = 0.0307 m = <b>30.7 mm</b>. In practice you choose the next standard size: <b>32 mm</b>.' }],
      n2: ['num', { id: 'retract', title: 'Retracting force', ctx: 'A cylinder has a <b>50 mm</b> piston and a <b>20 mm</b> rod. It works at <b>6 bar</b>.', q: 'What is the theoretical retracting force?', unit: 'N', ans: 990, tol: 0.03, hint: 'The air pushes on the ring area: A − a = π/4 · (D² − d²).', sol: 'A − a = π/4 · (0.050² − 0.020²) = 1.649 × 10⁻³ m².<br>F = 600 000 × 1.649 × 10⁻³ ≈ <b>990 N</b>, compared with 1 178 N when extending.' }],
      n3: ['num', { id: 'lift', title: 'Lifting a load', ctx: 'A vertical cylinder with a <b>40 mm</b> piston must lift a <b>60 kg</b> box (ignore friction).', q: 'What gauge pressure is needed at least?', unit: 'bar', ans: 4.68, tol: 0.03, dp: 2, hint: 'Weight F = m · g with g = 9.81 m/s². Then p = F / A, and 1 bar = 100 000 Pa.', sol: 'F = 60 × 9.81 = 588.6 N. A = π/4 × 0.040² = 1.257 × 10⁻³ m².<br>p = 588.6 / 1.257 × 10⁻³ = 468 400 Pa = <b>4.68 bar</b>. With friction and a safety margin, 6 bar is a sensible supply.' }],
      air: ['air', {}],
      n4: ['num', { id: 'consumption', title: 'Air consumption', ctx: 'A double-acting cylinder (<b>32 mm</b> piston, <b>100 mm</b> stroke) makes <b>20</b> cycles per minute at <b>6 bar</b>. Ignore the rod volume.', q: 'How much free air does it use per minute?', unit: 'L/min', ans: 22.5, tol: 0.04, dp: 1, hint: 'Work in decimetres so volumes come out in litres. Two strokes per cycle, times (p + 1).', sol: 'A = π/4 × 0.32² = 0.0804 dm². One stroke: 0.0804 × 1.0 dm = 0.0804 L.<br>Per cycle: 2 × 0.0804 × (6 + 1) = 1.126 L of free air. Per minute: 1.126 × 20 = <b>22.5 L/min</b>.' }],
      q: ['mcq', { id: '1-2', qs: [
        { q: 'A gauge on the supply line shows 6 bar. What is the absolute pressure?', o: ['About 5 bar (6 minus the atmosphere)', 'About 7 bar', 'Still 6 bar: gauge and absolute agree'], a: 1, ex: 'Absolute = gauge + atmospheric ≈ 6 + 1 = 7 bar.' },
        { q: 'Why is the retracting force of a double-acting cylinder smaller than its extending force?', o: ['The exhaust air on the other side pushes back harder', 'The rod takes up part of the piston area', 'The seals rub harder when the rod moves inwards'], a: 1, ex: 'On the rod side, the air only acts on the ring between the rod and the cylinder wall.' },
        { q: 'You double the piston diameter. The force at the same pressure becomes…', o: ['twice as large, like the diameter', 'four times as large', 'the same: only the pressure sets the force'], a: 1, ex: 'Area grows with D², so doubling D multiplies the area and the force by four.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 1.3 */
  lesson({
    id: '1-3', mod: 1, title: 'From compressor to cylinder', min: 12, you: 'follow the air from the compressor to the machine',
    html: `<p class="lead">Before air can do useful work it must be compressed, cooled, dried, stored, distributed and finally regulated at the machine.</p>
<div data-w="sup"></div>
<h2>The service unit at every machine</h2>
<p>Line pressure goes up and down as machines start and stop. The <b>service unit</b> (filter and regulator, sometimes a lubricator) cleans the air and holds a steady working pressure. In circuit diagrams it is often drawn as one simplified box with a gauge.</p>
<div data-w="su"></div>
<div data-w="pl"></div>
<div class="call real"><b class="h">In the real world</b><p>Leaks are expensive: the compressor keeps running to replace air that hisses away. Many plants run leak hunts with ultrasonic detectors. Silencers on valve exhausts keep the noise down, and you should never point compressed air at a person.</p></div>
<div data-w="q"></div>`,
    w: {
      sup: ['supply', {}],
      su: ['photo', { title: 'A real service unit', items: [['service_ms6lfr', '<b>Festo MS6-LFR filter regulators</b>, two versions. A filter and a regulator in one body: the bowl at the bottom catches the water and dirt the filter takes out (5 or 40 µm) and drains it, by hand or automatically. The black knob sets the output pressure, 0.3 to 16 bar for this size. Festo data sheet 526490.']] }],
      pl: ['player', { title: 'Pressure regulation', height: 320, hint: 'The supply delivers 8 bar, the service unit is set to 4 bar. Hold the pushbutton and watch the gauge. Try changing the regulated pressure: open the Simulator and build it yourself.',
        circ: () => PL.mini('Pressure regulation', (add, tube) => {
          const s = add('supply', 40, 360, { p: 8 }), su = add('service', 110, 300, { p: 4 });
          const v = add('valve', 210, 250, { name: '1S1', ways: '32nc', L: 'push', R: 'spring' }), c = add('cyl', 250, 100, { name: '1A1', kind: 'single', bore: 25, rod: 8, stroke: 50 });
          const j2 = add('junction', 200, 170), g = add('gauge', 300, 150);     // upright, its reading clear of the pipe
          tube(s, '1', su, '1'); tube(su, '2', v, '1'); tube(v, '2', j2, '1'); tube(j2, '1', c, 'A'); tube(j2, '1', g, '1');
        }) }],
      q: ['mcq', { id: '1-3', qs: [
        { q: 'Why does a compressed air network need a dryer?', o: ['Dry air is lighter, so it flows faster in the pipes', 'Water would condense in pipes and valves', 'Moist air cannot be compressed above about 6 bar'], a: 1, ex: 'Compressed air holds water vapour. When it cools in the pipes, the water condenses unless it has been removed: pipes rust and valves stick.' },
        { q: 'What does the pressure regulator in a service unit do?', o: ['It holds a steady working pressure', 'It raises the pressure when a heavy load needs it', 'It stores air for the peaks of demand at the machine'], a: 0, ex: 'The regulator reduces the higher, fluctuating line pressure to a stable working pressure.' },
        { q: 'Where is condensate collected?', o: ['At the highest point, where the warm air rises', 'At low points and in the receiver', 'In the cylinders, which blow it out with the exhaust'], a: 1, ex: 'Water runs downhill: pipes slope towards drain points, where it is drained, and branches leave the main line from the top.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 2.1 */
  lesson({
    id: '2-1', mod: 2, title: 'Cylinders', min: 12, you: 'choose between single- and double-acting cylinders',
    html: `<p class="lead">Cylinders are the muscles of a pneumatic machine. Two basic types cover most jobs.</p>
<div class="grid2"><div><h3>Single-acting</h3><ul><li>One air port. Air pushes the piston out, a spring pushes it back.</li><li>Uses air in one direction only.</li><li>The spring costs force and limits the stroke.</li><li>Typical uses: clamping, ejecting, stamping.</li></ul></div>
<div><h3>Double-acting</h3><ul><li>Two ports: A (cap end) and B (rod end).</li><li>Force in both directions; any stroke length.</li><li>Retracting force is lower (rod area).</li><li>The workhorse of automation.</li></ul></div></div>
<div data-w="real"></div>
<div data-w="sa"></div>
<div data-w="da"></div>
<h2>Names in a circuit diagram</h2>
<p>Every component gets a label. The first digit is the <b>control chain</b> (one per cylinder), the letter is the <b>kind</b> of part:</p>
<div class="tw"><table class="t"><tr><th>Label</th><th>Meaning</th></tr><tr><td class="mono">1A1</td><td>Actuator (cylinder) of chain 1</td></tr><tr><td class="mono">1V1</td><td>Valve controlling it (power valve)</td></tr><tr><td class="mono">1S1, 1S2</td><td>Signal elements: push buttons, limit valves</td></tr><tr><td class="mono">0Z1, 0V1</td><td>Chain 0: energy supply and shared parts</td></tr></table></div>
<p>When we talk about sequences we also call the cylinders simply A, B, C… and their end positions a0 (retracted) and a1 (extended).</p>
<div class="call tip"><b class="h">Practical tip</b><p>End-position cushioning slows the piston in the last few millimetres so it does not hammer against the end cap. Fast or heavy loads always need it.</p></div>
<div data-w="q"></div>`,
    w: {
      real: ['photo', { title: 'A real double-acting cylinder', items: [['cyl_dsbc125', '<b>Festo DSBC-125-320</b>, a double-acting cylinder to ISO 15552: 125 mm piston, 320 mm stroke, cushioning adjustable at both ends. ISO 15552 fixes the mounting dimensions, so cylinders from different makers fit the same brackets. Festo gives 7363 N advancing at 6 bar, which is p · A = 0.6 N/mm² × 12&nbsp;272 mm². Festo data sheet 8165674.']] }],
      sa: ['player', { circ: ex(0), title: 'Single-acting cylinder', height: 300, hint: 'Hold 1S1 to extend; release to let the spring return the piston. Dark blue = pressure.' }],
      da: ['player', { circ: ex(1), title: 'Double-acting cylinder', height: 340, hint: 'Hold 1S1. Notice how one chamber fills while the other one exhausts.' }],
      q: ['mcq', { id: '2-1', qs: [
        { q: 'A cylinder must push a part out of a press with a short stroke. Air consumption should be low. Best choice?', o: ['Single-acting', 'Double-acting', 'Either; there is no difference'], a: 0, ex: 'Short stroke, force in one direction only: a single-acting cylinder is simpler and uses less air.' },
        { q: 'What does the label 2V1 tell you?', o: ['The second valve in chain 1, after 1V1', 'Valve 1 of chain 2: it drives 2A1', 'A valve with two ports, in position 1'], a: 1, ex: 'Digit = chain (cylinder 2), letter V = valve, last digit = its number in that chain.' },
        { q: 'A double-acting cylinder gets the same air flow in both directions. Which stroke is usually faster?', o: ['Extending: the full piston area gives more force', 'Retracting: the rod side holds less air to fill', 'Neither: the same flow gives the same speed'], a: 1, ex: 'Speed is flow divided by area. The rod takes up part of the area on the rod side, so that chamber fills sooner and the cylinder often retracts faster, though with less force.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 2.2 */
  const fig = (p, pos) => () => PL.valveSvg(p, pos == null ? PL.normalPos(PL.newComp('valve', 0, 0, p)) : pos, 0.6);
  lesson({
    id: '2-2', mod: 2, title: 'Reading valve symbols', min: 18, you: 'read any directional valve symbol (ISO 1219)',
    html: `<p class="lead">Valve symbols look cryptic at first, but they follow six simple rules. Once you know them, you can read any valve.</p>
<ol><li><b>Each square is one switching position.</b> Two squares: two positions.</li>
<li><b>Count the ports on one square.</b> “5/2” means 5 ports, 2 positions.</li>
<li><b>Arrows show flow paths</b> in that position; a <b>T</b> is a closed port.</li>
<li><b>The lines leading out are drawn on the normal position</b>, the square the valve sits in when nobody touches it.</li>
<li><b>Actuators sit at the ends.</b> Each one pushes the valve into the square next to it: pushbutton, lever, roller, air pilot or spring.</li>
<li><b>Port numbers</b> follow ISO 5599: 1 = supply, 2 and 4 = outputs, 3 and 5 = exhaust (a small triangle when open to the air), 12 and 14 = pilot ports. A signal at 14 connects 1 to 4.</li></ol>
<p>Picture the symbol as a slide: when the valve is operated, the boxes shift sideways so that the other square lines up with the ports. In PneuLab you can see this happen.</p>
<div data-w="dec"></div>
<div class="call key"><b class="h">Key idea</b><p>A valve with an actuator on both sides and no spring is a <b>memory valve</b> (also called an impulse valve). It stays in its last position after the signal disappears. Memory valves are the building block of every automatic sequence in this course.</p></div>
<h2>What the valves look like</h2>
<p>In a modern machine most valves sit side by side on a <b>valve terminal</b>. The rail under them brings the supply 1 and takes the exhausts 3 and 5 for all of them, and each valve has its own outputs 2 and 4. A manual override on each valve lets you switch it by hand while you test the machine. In this course every valve is switched by air or by hand; on a terminal like this one a PLC switches them through solenoids. The symbols and the port numbers are the same, and the circuit diagram still draws each valve as its own symbol.</p>
<div data-w="vt"></div>
<div data-w="q"></div>`,
    w: {
      dec: ['decoder', {}],
      vt: ['photo', { title: 'A real valve terminal', items: [['terminal_vtug', '<b>Festo VTUG valve terminal</b> with VUVG solenoid valves. Each valve has its outputs 2 and 4 in the blue push-in fittings on its front. The left end has the supply connection and two white exhaust silencers, and the multi-pin plug carries the electrical signals. Up to 24 valves fit on one terminal. Festo catalogue VUVG-F1A/VTUG-F1A, 2025/09, p. 2.']] }],
      q: ['mcq', { id: '2-2', qs: [
        { q: 'What is this valve?', fig: fig({ ways: '32nc', L: 'push', R: 'spring' }), o: ['3/2 normally closed, pushbutton', '3/2 normally open, pushbutton, spring return', '2/2 normally closed, pushbutton, spring return'], a: 0, ex: '3 ports, 2 squares; in the normal (right) square port 1 is blocked and 2 vents to 3: normally closed. A spring pushes it back when the button is released.' },
        { q: 'And this one?', fig: fig({ ways: '52', L: 'pilot', R: 'pilot' }), o: ['5/2 air-piloted, spring return', '5/2 memory (impulse) valve', '5/3 valve'], a: 1, ex: 'Pilots on both sides and no spring: it keeps its position. That is a memory valve.' },
        { q: 'In this 5/2 valve, which ports are connected when pilot 14 gets air?', fig: fig({ ways: '52', L: 'pilot', R: 'spring' }), o: ['1 → 2 and 4 → 5', '1 → 4 and 2 → 3', 'All ports closed until 12 gets air too'], a: 1, ex: 'The pilot number tells you: 14 connects 1 to 4. At the same time, output 2 exhausts through 3.' },
        { q: 'What does the small triangle at port 3 mean?', o: ['A pressure source feeding the valve', 'An exhaust to the open air', 'A pilot port for a remote signal'], a: 1, ex: 'A plain triangle at a port means the air escapes to the atmosphere there, often through a silencer.' },
        { q: 'What does this valve do in its centre position?', fig: fig({ ways: '53c', L: 'pilot', R: 'pilot' }, 1), o: ['All ports closed: the cylinder stops', 'Both outputs exhausted: the cylinder floats', 'Supply to both outputs: the cylinder creeps out'], a: 0, ex: 'A 5/3 closed-centre valve traps the air in both chambers, so the cylinder stops where it is (roughly; air is compressible).' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 2.3 */
  const ic = (t, p) => `<span style="display:inline-block;width:${t === 'timer' ? 130 : 70}px;vertical-align:middle">${PL.icon(t, p)}</span>`;   // the timer symbol is wide
  lesson({
    id: '2-3', mod: 2, title: 'Flow, logic and timing valves', min: 12, you: 'recognise the helpers that make circuits smart',
    html: `<p class="lead">Besides directional valves, a handful of small helpers control how much air flows, combine signals and create delays.</p>
<div class="tw wide"><table class="t"><tr><th style="width:84px">Symbol</th><th>Name</th><th>What it does</th><th>Used for</th></tr>
<tr><td data-ic="check"></td><td>Check valve</td><td>Lets air pass one way only (1 → 2). Reverse flow pushes the ball onto its seat.</td><td>Holding pressure, bypassing throttles</td></tr>
<tr><td data-ic="throttle"></td><td>Throttle valve</td><td>An adjustable restriction in both directions.</td><td>Slowing down, delays with a reservoir</td></tr>
<tr><td data-ic="fcv"></td><td>One-way flow control</td><td>Throttle with a check valve in parallel: free flow one way, throttled the other.</td><td>Setting cylinder speed</td></tr>
<tr><td data-ic="or"></td><td>Shuttle valve</td><td>Passes the input that has pressure, and seals the other: logical OR.</td><td>Operating from two places</td></tr>
<tr><td data-ic="and"></td><td>Dual-pressure valve</td><td>Gives an output only when both inputs have pressure: logical AND.</td><td>Two-hand safety, interlocks</td></tr>
<tr><td data-ic="qev"></td><td>Quick exhaust valve</td><td>Dumps air straight to atmosphere near the cylinder.</td><td>Faster return strokes</td></tr>
<tr><td data-ic="timer"></td><td>Time delay valve</td><td>A 3/2 valve that switches a set time after its pilot signal arrives.</td><td>Dwell times, delayed starts</td></tr></table></div>
<h2>How a pneumatic delay works</h2>
<p>A throttle lets air into a reservoir slowly, so its pressure rises gradually. A pressure-operated valve switches once a threshold is reached. Try it: the smaller the throttle opening, the longer the delay.</p>
<div data-w="pl"></div>
<div data-w="q"></div>`,
    w: {
      pl: ['player', { title: 'Throttle and reservoir', height: 330, hint: 'Shift-click the lever valve 1S1 to switch it on. The gauge climbs slowly because the throttle limits the flow into the reservoir. Then switch it off and watch the reservoir empty.',
        circ: () => PL.mini('Throttle and reservoir', (add, tube) => {
          const s = add('supply', 120, 330), v = add('valve', 130, 250, { name: '1S1', ways: '32nc', L: 'lever', R: 'spring' });
          const th = add('throttle', 120, 170, { open: 12 }), j = add('junction', 120, 110), r = add('reservoir', 230, 160, { v: 0.5 }), g = add('gauge', 40, 110, {}, 270);
          tube(s, '1', v, '1'); tube(v, '2', th, '1'); tube(th, '2', j, '1'); tube(j, '1', r, '1'); tube(j, '1', g, '1');
        }) }],
      q: ['mcq', { id: '2-3', qs: [
        { q: 'A door must open from inside OR from the driver’s seat. Which valve joins the two signals?', o: ['Dual-pressure valve', 'Shuttle valve', 'Check valve'], a: 1, ex: 'The shuttle valve is the OR element and seals the unused input.' },
        { q: 'Why not simply join two signal lines with a T-junction?', o: ['It works the same, just without the extra part', 'It leaks out of the other valve’s exhaust', 'T-junctions are not allowed by ISO 1219'], a: 1, ex: 'The unpressed 3/2 valve connects its output to its exhaust, so the signal leaks away. The shuttle valve prevents this.' },
        { q: 'Which element sets the speed of a cylinder in one direction only?', o: ['Throttle valve, set to a small opening', 'One-way flow control valve', 'Quick exhaust valve at the cylinder'], a: 1, ex: 'The check valve lets air through freely one way, so only the other direction is throttled.' },
      ] }],
    },
  });
  // fill the symbol column of the table above once it is on the page
  const icons = { check: ['check'], throttle: ['throttle'], fcv: ['fcv'], or: ['or'], and: ['and'], qev: ['qev'], timer: ['timer', { ways: '32nc' }] };
  const L23 = PL.LESSONS[PL.LESSONS.length - 1];
  L23.w._icons = ['icons', { icons }];
  L23.html = L23.html.replace('<h2>How a pneumatic delay', '<div data-w="_icons" hidden></div><h2>How a pneumatic delay');
  PL.W.icons = function (el, cfg) {
    el.remove();
    document.querySelectorAll('[data-ic]').forEach(td => { const [t, p] = cfg.icons[td.dataset.ic]; td.innerHTML = ic(t, p); });
  };
})();
