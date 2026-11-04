'use strict';
/* Module 0: the theory. The course's ideas, terms and working formulas in one place, before the lessons use them
   (for Robot Details and Mechanisms, Topic 7: "one theory part per topic", about 30 minutes, with its figures, no
   derivations). Each lesson names the module that works its idea out. Loaded before lessons1.js. */
(function () {
  PL.LESSONS = PL.LESSONS || [];
  const lesson = o => PL.LESSONS.push(o);
  const ex = i => () => PL.EXAMPLES[i].build();

  lesson({
    id: '0-1', mod: 0, title: 'Three ways to move a machine', min: 7, you: 'name the three drive technologies and work out a cylinder\'s force from its pressure and bore',
    html: `<p class="lead">A robot's joints are turned by electric motors. Its gripper often closes on compressed air, and the press beside it pushes with oil. Why three, and what does each one give?</p>
<div class="tw"><table class="t"><tr><th></th><th>Electric</th><th>Pneumatic (air)</th><th>Hydraulic (oil)</th></tr>
<tr><td>what moves</td><td>a motor's shaft, often through a reducer</td><td>a piston, pushed by air at about 6 bar</td><td>a piston, pushed by oil at 100 bar and more</td></tr>
<tr><td>best at</td><td>stopping anywhere, exactly</td><td>fast moves between two end stops</td><td>very large forces</td></tr>
<tr><td>weak at</td><td>large forces without a big reducer</td><td>stopping in the middle; energy cost</td><td>leaks, noise, a pump to run</td></tr></table></div>
<h2>Pressure makes force</h2>
<p>Pressure is force per area. On a piston of area A it gives a force:</p>
<div class="formula">F = p · A <small>with p in N/mm² (1 bar = 0.1 N/mm²) and A in mm², F comes out in N</small></div>
<p>A 50 mm piston has A = π · 50² / 4 = 1963 mm². At 6 bar, 0.6 N/mm²: F = 0.6 · 1963 = 1178 N, before friction. On the way back the rod takes up part of the area, so the cylinder pulls with less than it pushes (module 2).</p>
<div data-w="force"></div>
<p>Air is compressible: squeeze it to half its volume and its absolute pressure doubles, p₁ · V₁ = p₂ · V₂ (module 1). That makes air cylinders springy, and hard to stop half-way. Oil hardly compresses, so a hydraulic cylinder holds where it stops (module 6).</p>
<div data-w="q"></div>`,
    w: {
      force: ['force', {}],
      q: ['mcq', { id: '0-1', qs: [
        { q: 'A cylinder of 40 mm bore at 6 bar pushes with about...', o: ['754 N', '240 N, six times the bore', '7540 N, at 6 MPa'], a: 0, ex: 'A = π · 40² / 4 = 1257 mm²; 0.6 · 1257 = 754 N.' },
        { q: 'A machine must stop a load at any position and hold it there. The first choice is...', o: ['a standard air cylinder', 'an electric servo drive', 'a single-acting air cylinder with its spring'], a: 1, ex: 'Air is springy and stops best at end stops; a servo positions anywhere.' },
      ] }],
    },
  });

  lesson({
    id: '0-2', mod: 0, title: 'Components and their symbols', min: 8, you: 'read the ISO 1219 symbols of a pneumatic circuit and name what each part does',
    html: `<p class="lead">Every pneumatic circuit is drawn with the same small set of symbols. Learn to read them once and you can read any circuit.</p>
<div data-w="da"></div>
<h2>From the compressor to the cylinder</h2>
<p>A compressor fills a receiver; a dryer takes out the water; a <b>service unit</b> filters the air and regulates its pressure for the machine (module 1).</p>
<h2>Cylinders</h2>
<p>A <b>single-acting</b> cylinder is pushed out by air and returned by a spring. A <b>double-acting</b> one is pushed both ways by air, one chamber filling while the other empties (module 2).</p>
<h2>Valves: positions, ports and how they are worked</h2>
<ul>
<li>A valve's name counts its <b>ports</b>, then its <b>positions</b>: a 5/2 valve has 5 ports and 2 positions, each drawn as one square.</li>
<li>Ports are numbered: 1 the supply, 2 and 4 the outputs, 3 and 5 the exhausts; 12 and 14 are pilot signals that switch it.</li>
<li>It is worked by a push button, a lever, a roller that the machine itself presses, an air signal (pilot) or a spring that returns it.</li>
<li>A <b>one-way flow control</b> slows one direction; a <b>shuttle valve</b> gives OR, a <b>dual-pressure valve</b> AND; a <b>time-delay valve</b> waits before it signals (modules 2 and 3).</li>
</ul>
<div class="formula">a 5/2 valve: 5 ports, 2 positions <small>1 supply · 2, 4 outputs · 3, 5 exhausts · 12, 14 pilots</small></div>
<div data-w="q"></div>`,
    w: {
      da: ['player', { circ: ex(1), title: 'Double-acting cylinder', height: 340, hint: 'Hold 1S1: one chamber fills while the other one exhausts.' }],
      q: ['mcq', { id: '0-2', qs: [
        { q: 'A 3/2 valve has...', o: ['3 positions and 2 ports', '3 ports and 2 positions', '3 outputs and 2 exhausts'], a: 1, ex: 'Ports first, then positions: 3 ports, 2 squares.' },
        { q: 'Port 14 on a valve is...', o: ['a pilot signal that switches it', 'the supply from the service unit', 'an exhaust to the open air'], a: 0, ex: '1 is the supply, 2 and 4 outputs, 3 and 5 exhausts, 12 and 14 pilots.' },
      ] }],
    },
  });

  lesson({
    id: '0-3', mod: 0, title: 'Circuits, sequences and the cascade', min: 8, you: 'say how a circuit is controlled, how a sequence is written, and why the cascade method exists',
    html: `<p class="lead">One cylinder and one button is easy. A machine with three cylinders that must move in order, on their own, is where circuits go wrong. What are the ideas that keep them right?</p>
<h2>Control</h2>
<ul>
<li><b>Direct control</b>: the button feeds the cylinder itself. <b>Indirect control</b>: the button only signals a power valve, which feeds the cylinder; used for big cylinders and long lines (module 3).</li>
<li><b>Speed</b> is set by throttling the air leaving the cylinder, <b>meter-out</b>, which gives a steady speed.</li>
<li><b>Automatic return</b>: a roller valve at the end of the stroke signals the way back; a time-delay valve can hold the cylinder there first.</li>
</ul>
<div data-w="osc"></div>
<h2>Sequences</h2>
<p>A machine's cycle is written move by move: <b>A+ B+ B− A−</b> means cylinder A out, then B out, B back, A back. A <b>displacement-step diagram</b> draws it, one line per cylinder (module 4).</p>
<p><b>Signal overlap</b>: a signal is still on when the opposite move is wanted, so a valve is pushed both ways at once and the machine jams.</p>
<h2>The cascade method</h2>
<p>Split the sequence into <b>groups</b> in which no cylinder moves twice. Only one group's line has air at a time, so an old signal can never fight a new one (module 5):</p>
<div class="formula">group lines = groups · memory valves = groups − 1</div>
<div data-w="q"></div>`,
    w: {
      osc: ['player', { circ: ex(6), title: 'Oscillation with limit valves', chart: true, height: 420, hint: 'Switch on the start lever 1S3. The cylinder runs back and forth on its own until you switch it off.' }],
      q: ['mcq', { id: '0-3', qs: [
        { q: 'A+ B+ B− A− is split into cascade groups. How many?', o: ['two: A+ B+ / B− A−', 'four: one for each move', 'one: no cylinder repeats'], a: 0, ex: 'B would move twice in one group, so the groups are A+ B+ and B− A−: two lines, one memory valve.' },
        { q: 'Why is meter-out used for speed control?', o: ['It is the cheaper valve to buy', 'It gives a steady speed', 'It saves the most air'], a: 1, ex: 'Holding the air on the leaving side keeps the piston from jerking forward.' },
      ] }],
    },
  });

  lesson({
    id: '0-4', mod: 0, title: 'Oil and electricity, and the topic on one page', min: 7, you: 'say what changes with oil and with electric drives, and find every working formula of this course in one table',
    html: `<p class="lead">Pneumatics is one of three drives. What do the other two change, and where are all the formulas?</p>
<ul>
<li><b>Hydraulics</b> uses the same symbols at ten to fifty times the pressure: a pump makes the flow, a relief valve limits the pressure, and the oil goes back to a tank (module 6).</li>
<li><b>Electric drives</b> turn a motor; a reducer or a screw turns its fast, weak turn into a slow, strong movement (Topics 5 and 6 of Robot Details).</li>
<li><b>Choosing</b> one: the force and the stroke, the speed, where it must stop, how stiff it must hold, the energy it uses and where it works (module 6).</li>
</ul>
<h2>Every working formula</h2>
<div class="tw"><table class="t"><tr><th>What</th><th>Formula</th><th>Module</th></tr>
<tr><td>pressure and force</td><td>F = p · A; 1 bar = 0.1 N/mm²</td><td>1, 2</td></tr>
<tr><td>a piston's area, and its rod side</td><td>A = π d² / 4; A<sub>rod side</sub> = π (D² − d²) / 4</td><td>2</td></tr>
<tr><td>air squeezed or let out</td><td>p₁ · V₁ = p₂ · V₂, absolute pressures</td><td>1</td></tr>
<tr><td>a valve's name</td><td>ports / positions, e.g. 5/2</td><td>2</td></tr>
<tr><td>logic</td><td>shuttle valve = OR; dual-pressure valve = AND</td><td>3</td></tr>
<tr><td>the cascade</td><td>group lines = groups; memory valves = groups − 1</td><td>5</td></tr>
<tr><td>hydraulic flow and power</td><td>Q = A · v; P = p · Q</td><td>6</td></tr></table></div>
<div data-w="q"></div>`,
    w: {
      q: ['mcq', { id: '0-4', qs: [
        { q: 'What limits the pressure in a hydraulic circuit?', o: ['the size of the oil tank', 'a relief valve', 'the length of the hoses'], a: 1, ex: 'The pump keeps pushing flow; the relief valve opens back to the tank at its set pressure.' },
        { q: 'A cascade of three groups needs how many memory valves?', o: ['three', 'one for each cylinder', 'two'], a: 2, ex: 'memory valves = groups − 1 = 2.' },
      ] }],
    },
  });

  // the narrated explainer of module 0 (three.js, Gemini Pro voice Autonoe): his ask of 2026-11-04, a video per theory part
  lesson({
    id: '0-5', mod: 0, title: 'The theory, narrated', min: 6, you: 'follow the whole theory of pneumatics once more as one story, and find where each idea is worked out',
    html: `<p class="lead">You have read the four theory lessons. This video tells the same theory as one story, in about five minutes. The cylinders are cut open to show the force, and the circuits are drawn in the symbols of this course, moving as they work.</p>
<video class="vid" controls preload="metadata" playsinline src="rdm7_pneu_theory_three_720p.mp4" style="display:block;width:100%;max-width:960px;margin:12px auto;border-radius:12px;background:#15171c"></video>
<h2>Where each idea starts</h2>
<div class="tw"><table class="t"><tr><th>From</th><th>Idea</th><th>Read it in</th></tr>
<tr><td>0:05</td><td>three ways to move a machine: electric, air and oil</td><td>0.1</td></tr>
<tr><td>0:33</td><td>pressure makes force, the 50 mm piston, the rod side, and why air is springy</td><td>0.1</td></tr>
<tr><td>1:34</td><td>from the compressor to the cylinder; single-acting and double-acting cylinders</td><td>0.2</td></tr>
<tr><td>1:55</td><td>the 5/2 valve, how a valve is worked, and the logic valves</td><td>0.2</td></tr>
<tr><td>2:34</td><td>direct and indirect control, meter-out, and the way back</td><td>0.3</td></tr>
<tr><td>3:00</td><td>a sequence, signal overlap and the cascade</td><td>0.3</td></tr>
<tr><td>4:00</td><td>oil, flow and power, and choosing a drive</td><td>0.4</td></tr></table></div>
<p>Pause at 0:46, where the 50 mm piston pushes. What would a 63 mm piston push at the same 6 bar? Work it out, then check: A = π · 63² / 4 = 3117 mm², and F = 0.6 · 3117 = 1870 N.</p>`,
  });
})();
