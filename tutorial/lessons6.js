'use strict';
/* Module 6: oil and electricity, and choosing a drive (for Robot Details and Mechanisms, Topic 7: his decision of
   2026-10-31, "one short lesson each" for hydraulics and for choosing a drive technology). The numbers are the
   makers': Bosch Rexroth CDT3 (RE 17049/07.17), Festo DSBC (catalogue 2012/09, p. 7), Festo EPCO-40-150-5P-ST-E
   (data sheet 1472505). Saved in Mechanical Design References/Web pages. */
(function () {
  const lesson = o => PL.LESSONS.push(o);

  lesson({
    id: '6-1', mod: 6, title: 'Oil: the same symbols, much more force', min: 15, you: 'say what a hydraulic circuit adds to a pneumatic one, and work out a hydraulic cylinder\'s force, flow and power',
    html: `<p class="lead">A press must push 30 kN. With air at 6 bar, 0.6 N/mm², the piston would need 30 000 / 0.6 = 50 000 mm², a bore of about 250 mm. What does oil change?</p>
<div data-w="hyd"></div>
<h2>What a hydraulic circuit has</h2>
<ul>
<li>A <b>pump</b> makes the flow. It does not set the pressure: the load does.</li>
<li>So a <b>relief valve</b> must open back to the tank at its set pressure, or the pump would burst something. It sets the largest force.</li>
<li>The <b>directional valves</b> are drawn as in pneumatics, squares and arrows; the oil goes back to a <b>tank</b> instead of out to the open air, through a filter.</li>
<li>Oil hardly compresses, so a cylinder whose valve closes holds where it stopped.</li>
</ul>
<h2>The numbers: a real hydraulic cylinder</h2>
<p>Bosch Rexroth's CDT3 cylinders are rated for <b>160 bar</b>, 16 N/mm² (RE 17049, p. 2). Its 50 mm piston:</p>
<div class="formula">F = p · A = 16 · 1963 = 31 400 N = 31.4 kN <small>Rexroth's table: A₁ = 19.63 cm², 31.41 kN at 160 bar (p. 6)</small></div>
<p>The same bore on air, a Festo DSBC-50 at 6 bar, pushes 1178 N (Festo, p. 7): oil gives 27 times the force from the same size. Moving it costs a flow, and the flow costs power:</p>
<div class="formula">Q = A · v = 19.63 cm² · 10 cm/s = 196 cm³/s = 11.8 l/min <small>Rexroth's table: 11.8 l/min at 0.1 m/s</small></div>
<div class="formula">P = p · Q = 16 000 000 Pa · 0.000196 m³/s = 3140 W <small>the pump's power, before its own losses</small></div>
<p>On the way back the rod takes up part of the area: with a 22 mm rod the ring is 15.83 cm², so the cylinder pulls with 25.33 kN (Rexroth, p. 6).</p>
<div data-w="calc"></div>
<div data-w="q"></div>`,
    w: {
      hyd: ['hyd', {}],
      calc: ['num', { id: 'hyd63', title: 'Calculate', ctx: 'A Rexroth CDT3 cylinder with a 63 mm piston works at 160 bar.', q: 'What force does it push with?', ans: 49.87, unit: 'kN', dp: 2, tol: 0.005,
        hint: '160 bar is 16 N/mm². A = π d² / 4.', sol: 'A = π · 63² / 4 = 3117 mm²; F = 16 · 3117 = 49 876 N = <b>49.87 kN</b>, as in Rexroth\'s table.' }],
      q: ['mcq', { id: '6-1', qs: [
        { q: 'What sets the largest force a hydraulic cylinder can push with?', o: ['the size of the pump', 'the relief valve\'s setting', 'the length of the cylinder\'s stroke'], a: 1, ex: 'F = p · A, and the relief valve caps p.' },
        { q: 'The same cylinder must move twice as fast. The pump must give...', o: ['twice the pressure', 'twice the flow', 'the same flow, through a smaller valve'], a: 1, ex: 'Q = A · v: twice the speed, twice the flow, and twice the power at the same pressure.' },
      ] }],
    },
  });

  lesson({
    id: '6-2', mod: 6, title: 'Choosing a drive for a job', min: 15, you: 'choose between an air, an electric and a hydraulic cylinder for a job, from the makers\' data',
    html: `<p class="lead">Three jobs on one production line: push boxes off a conveyor, place a camera at eight points, and press bearings into their housings. Which drive for each?</p>
<h2>The questions to ask</h2>
<ol>
<li><b>How much force</b>, and over what stroke?</li>
<li><b>Where must it stop:</b> only at its two ends, or anywhere?</li>
<li><b>How exactly</b>, and how stiffly must it hold there?</li>
<li><b>How fast and how often</b>, and what does the energy cost?</li>
<li><b>Where does it work:</b> clean rooms, food, outdoors?</li>
</ol>
<h2>Three real products</h2>
<div class="tw"><table class="t"><tr><th></th><th>Festo DSBC-50 (air)</th><th>Festo EPCO-40 (electric)</th><th>Rexroth CDT3, 50 mm (oil)</th></tr>
<tr><td>force</td><td>1178 N out, 990 N back, at 6 bar</td><td>650 N, its largest feed force</td><td>31.41 kN out, 25.33 kN back, at 160 bar</td></tr>
<tr><td>where it stops</td><td>at its two end stops</td><td>anywhere, repeating to ±0.02 mm</td><td>anywhere its valve closes</td></tr>
<tr><td>speed</td><td>fast, set by throttling the exhaust</td><td>0.18 m/s at most</td><td>11.8 l/min of oil for 0.1 m/s</td></tr>
<tr><td>what it needs</td><td>compressed air</td><td>24 V, a stepper motor and its controller</td><td>a pump, a tank, filters, hoses</td></tr></table></div>
<p class="cap">Festo DSBC catalogue p. 7; Festo data sheet 1472505 (EPCO-40-150-5P-ST-E, being replaced: Festo lists it until 2025); Rexroth RE 17049 pp. 2 and 6.</p>
<div data-w="pick"></div>
<h2>The three jobs</h2>
<ul>
<li><b>Push boxes off a conveyor</b>, 500 N, between two end stops, 40 times a minute: <b>air</b>. 500 N with 10 % for friction needs 556 N: a DSBC-40, 754 N.</li>
<li><b>Place a camera at eight points</b> to ±0.05 mm, 200 N: <b>electric</b>. Eight positions rule out air; the EPCO-40 repeats to ±0.02 mm and pushes 650 N.</li>
<li><b>Press bearings in</b> with 25 kN: <b>oil</b>. At 160 bar that needs 25 000 / 16 = 1563 mm², a bore of 45 mm: the 50 mm CDT3.</li>
</ul>
<div data-w="q"></div>`,
    w: {
      pick: ['drivepick', {}],
      q: ['mcq', { id: '6-2', qs: [
        { q: 'A gripper must close on a part with 300 N, fully open or fully shut, 30 times a minute. The first choice is...', o: ['an air cylinder', 'a hydraulic cylinder, for the force', 'an electric cylinder, for the precision'], a: 0, ex: 'Two positions, a small force, fast and often: air.' },
        { q: 'A machine must hold a heavy part still in mid-stroke for minutes. Which drive holds most stiffly there?', o: ['air, which is springy', 'oil, which hardly compresses', 'a single-acting air cylinder with a spring'], a: 1, ex: 'Oil hardly compresses: with its valve closed, the cylinder stays where it stopped.' },
        { q: 'Why does the electric cylinder drop out for the bearing press?', o: ['its 650 N is far below 25 kN', 'it cannot stop at the end of its stroke', 'it uses too much air'], a: 0, ex: 'Its largest feed force is 650 N (Festo data sheet).' },
      ] }],
    },
  });
})();
