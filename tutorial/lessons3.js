'use strict';
/* Module 5: the cascade method. */
(function () {
  const lesson = o => PL.LESSONS.push(o);
  const C = PL.cascade;
  const build = s => () => C.build(C.parse(s).moves);

  /* ------------------------------------------------------------------ 5.1 */
  lesson({
    id: '5-1', mod: 5, title: 'One live line at a time', min: 18, you: 'understand the single idea behind the cascade',
    html: `<p class="lead">Signal overlap happens because an old sensor keeps sending its signal. The cascade method does not try to stop the sensor from being pressed. It takes away its air.</p>
<h2>The idea</h2>
<p>Instead of feeding every limit valve from the main supply, we split the sequence into <b>groups</b> and give each group its own supply line, called a <b>group line</b>. A memory valve makes sure that <b>only one group line has air at any moment</b>.</p>
<p>A limit valve on a vented line can be pressed as hard as you like: no air, no signal. Think of a building where only one floor has electricity at a time. Light switches on the dark floors do nothing, whatever position they are in.</p>
<div data-w="g"></div>
<p>For the bending machine the two groups are <b>I: A+ B+</b> and <b>II: B− A−</b>. Remember the two overlaps from the last lesson:</p>
<ul><li>At rest, <b>b0</b> orders A− while Start orders A+. In the cascade, b0 takes its air from line II. Pressing Start switches to line I, line II is vented, and the A− order disappears.</li>
<li>Later, <b>a1</b> still orders B+ when B− is due. But a1 takes its air from line I. Switching to line II vents it, and B− can happen.</li></ul>
<div data-w="lad"></div>
<div class="call key"><b class="h">Why it can never jam</b><p>The grouping rule says that a cylinder letter may appear only <b>once per group</b>. So a cylinder’s + and − commands always belong to <b>different groups</b>, and only one group’s line has air. When one command is active, its opposite is always sitting on a dead line.</p></div>
<h2>The switch between lines: a memory valve</h2>
<p>The 5/2 memory valve you already know is the perfect line switch. Its two outputs become line I and line II, and a short pulse at a pilot port moves the air from one line to the other. Try it:</p>
<div data-w="pl"></div>
<div data-w="q"></div>`,
    w: {
      g: ['groups', { seq: 'A+ B+ B- A-', title: 'Bending machine in two groups', cap: 'The cut goes where a letter would repeat: B appears again after B+.' }],
      lad: ['ladder', { seq: 'A+ B+ B- A-', title: 'Follow the air through one cycle' }],
      pl: ['player', { title: 'A memory valve switching two group lines', height: 330, hint: 'At rest line II has air, as in a machine that has just finished its last group. Click the button marked "to I", then "to II". Only one line ever has air, and the valve remembers its position after you let go.',
        circ: () => PL.mini('Line switch', (add, tube) => {
          const s = add('supply', 240, 380), m = add('valve', 240, 280, { name: '0V1', ways: '52', L: 'pilot', R: 'pilot', init: 'L' });
          const j1 = add('junction', 250, 200), j2 = add('junction', 230, 160), g1 = add('gauge', 340, 200, {}, 90), g2 = add('gauge', 340, 160, {}, 90);
          const b2 = add('valve', 110, 380, { name: 'to II', ways: '32nc', L: 'push', R: 'spring' }), b1 = add('valve', 400, 380, { name: 'to I', ways: '32nc', L: 'push', R: 'spring' });
          const s2 = add('supply', 100, 450), s1 = add('supply', 390, 450);
          add('text', 380, 205, { t: 'Line I', size: 13 }); add('text', 380, 165, { t: 'Line II', size: 13 });
          tube(s, '1', m, '1'); tube(m, '2', j1, '1'); tube(m, '4', j2, '1'); tube(j1, '1', g1, '1'); tube(j2, '1', g2, '1');
          tube(b2, '2', m, '14'); tube(b1, '2', m, '12'); tube(s2, '1', b2, '1'); tube(s1, '1', b1, '1');
        }) }],
      q: ['mcq', { id: '5-1', qs: [
        { q: 'In a cascade, where does a limit valve get its air from?', o: ['From the main supply, like every other valve', 'From its own group line', 'From the cylinder it senses, through the rod'], a: 1, ex: 'That is the whole trick: a sensor only works while its group line is live.' },
        { q: 'How many group lines have air at the same time?', o: ['All of them', 'Exactly one', 'Two: the current one and the next one'], a: 1, ex: 'The memory valves guarantee that exactly one line is live.' },
        { q: 'Why may a group not contain both A+ and A−?', o: ['The cylinder would need a bigger power valve to run', 'Both would be live at once: the overlap is back', 'The memory valve could not tell the two apart'], a: 1, ex: 'If both commands sat on the same live line, nothing would stop one from blocking the other.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 5.2 */
  lesson({
    id: '5-2', mod: 5, title: 'The cascade recipe in six steps', min: 30, you: 'design a complete two-group cascade',
    html: `<p class="lead">Here is the whole method as a recipe. We follow it once for the bending machine, <span class="seq">A+ B+ B− A−</span>. After that you can design any cascade on paper in a few minutes.</p>
<h2>Step 1 · Write the sequence</h2>
<p>Use the notation and check one thing: every cylinder starts retracted and is retracted again at the end of the cycle.</p>
<div data-w="sd"></div>
<h2>Step 2 · Split it into groups</h2>
<p>Go from left to right and cut <b>just before a letter would appear a second time</b> in the current group. This gives the fewest possible groups.</p>
<div data-w="g"></div>
<h2>Step 3 · Count what you need</h2>
<div class="formula">group lines = groups &nbsp;·&nbsp; memory valves = groups − 1<small>Bending machine: 2 lines (I, II) and 1 memory valve (0V1). Plus one power valve per cylinder, two roller valves per cylinder and a Start button.</small></div>
<h2>Step 4 · The first movement of each group comes straight from its line</h2>
<p>As soon as a line gets air, its first movement must start. So the line is piped directly to that power valve’s pilot: <b>line I → 14 of 1V1 (A+)</b> and <b>line II → 12 of 2V1 (B−)</b>.</p>
<h2>Step 5 · Every other movement is started by the sensor before it</h2>
<p>The sensor that confirms the previous movement starts the next one, and it takes its air from the <b>same line</b>: <b>a1 on line I → 14 of 2V1 (B+)</b> and <b>b0 on line II → 12 of 1V1 (A−)</b>.</p>
<h2>Step 6 · The last sensor of each group switches the line</h2>
<p>The sensor that confirms the last movement of a group does not start a cylinder. It switches the memory valve to the next line. For the last group it goes through the Start button, so that each press of Start gives exactly one cycle: <b>b1 on line I → 14 of 0V1 (to line II)</b> and <b>a0 on line II → Start → 12 of 0V1 (to line I)</b>.</p>
<div data-w="tab"></div>
<div class="call key"><b class="h">The table is the circuit</b><p>Every row of the signal table is one line in the drawing: a pipe from a group line, through a sensor (or directly), to a pilot port. Draw the table first and the circuit almost draws itself.</p></div>
<h2>The finished circuit</h2>
<p>Group lines I and II run across the bottom. The memory valve 0V1 below them decides which one has air. Each roller valve sits directly under the pilot port it drives.</p>
<div data-w="pl"></div>
<div class="call warn"><b class="h">The four classic mistakes</b><p><b>1.</b> Feeding a sensor from the main supply instead of its group line: the overlap comes straight back.</p><p><b>2.</b> Forgetting to put Start in series with the last sensor: the machine runs forever, or never starts.</p><p><b>3.</b> A group that contains the same letter twice.</p><p><b>4.</b> Wrong starting position of the memory valve: at rest the <b>last</b> line must have air, because the machine has just finished its last group.</p></div>
<h2>Practise</h2>
<div data-w="st"></div>
<div data-w="b"></div>`,
    w: {
      sd: ['seqdiag', { seq: 'A+ B+ B- A-', edit: false }],
      g: ['groups', { seq: 'A+ B+ B- A-', title: 'A+ B+ B− A− in groups', cap: 'Group I: A+ B+. B would repeat, so cut. Group II: B− A−.' }],
      tab: ['sigkey', { seq: 'A+ B+ B- A-', title: 'Signal table: bending machine', cap: 'Sensor names: a0 / a1 = A retracted / extended (1S1 / 1S2), b0 / b1 likewise (2S1 / 2S2).' }],
      pl: ['player', { circ: build('A+ B+ B- A-'), title: 'Cascade: bending machine', machine: 'bending', chart: true, height: 640, hint: 'Press Open large first to read the labels. Click 0S1 (Start, bottom right of the cascade block). Watch the two group lines: only one is ever dark blue. Slow it down with the speed menu to follow each signal.' }],
      st: ['sigtable', { id: '5-2', seq: 'A+ B+ C+ C- B- A-', title: 'Practice: a three-cylinder stack' }],
      b: ['bench', { id: 'bending' }],
    },
  });

  /* ------------------------------------------------------------------ 5.3 */
  lesson({
    id: '5-3', mod: 5, title: 'Three groups and more', min: 25, you: 'chain memory valves for any number of groups',
    html: `<p class="lead">Longer sequences need more groups. The recipe stays exactly the same; only the line switch grows into a chain of memory valves, the cascade that gives the method its name.</p>
<h2>Worked example: punching and marking station</h2>
<p>Clamp A, punch B, mark C, unclamp: <span class="seq">A+ B+ B− C+ C− A−</span>.</p>
<div data-w="g"></div>
<p>Three groups, so <b>three lines</b> and <b>two memory valves</b>.</p>
<h2>How two memory valves make three lines</h2>
<p>The lower valve <b>0V2</b> is fed from the main supply. One output is <b>line III</b>; the other output feeds the upper valve <b>0V1</b>, whose outputs are <b>lines I and II</b>.</p>
<ul><li>When 0V2 sends air to line III, 0V1 has no air at all, so lines I and II are both vented, whatever position 0V1 is in.</li>
<li>When 0V2 feeds 0V1, either line I or line II has air, depending on 0V1.</li></ul>
<p>So there is still only one live line. Each memory valve is fed by the one below it: air cascades down the chain.</p>
<div class="tw"><table class="t" style="max-width:640px"><tr><th>Switch</th><th>Sensor</th><th>Air from</th><th>Goes to</th></tr>
<tr><td>I → II</td><td class="mono">b1</td><td>line I</td><td>14 of 0V1</td></tr>
<tr><td>II → III</td><td class="mono">c1</td><td>line II</td><td>14 of 0V2</td></tr>
<tr><td>III → I</td><td class="mono">a0 + Start</td><td>line III</td><td>12 of 0V2 <b>and</b> 12 of 0V1</td></tr></table></div>
<p>The last switch must reset <b>both</b> valves, so that line I (not line II) comes back. In PneuLab’s drawings the Start signal does this for every memory valve at once. Other wirings exist; this one is easy to follow.</p>
<div data-w="lad"></div>
<div data-w="pl"></div>
<div class="call tip"><b class="h">General rule</b><p>n groups need n lines and n − 1 memory valves, chained so that the lowest one is fed by the main supply. Every extra group adds switching time and valves, so always use the fewest groups.</p></div>
<h2>Practise</h2>
<div data-w="gt"></div>
<div data-w="st"></div>
<div data-w="b"></div>`,
    w: {
      g: ['groups', { seq: 'A+ B+ B- C+ C- A-', title: 'A+ B+ B− C+ C− A− in groups', cap: 'Cut before the second B, and again before the second C.' }],
      lad: ['ladder', { seq: 'A+ B+ B- C+ C- A-', title: 'Three lines in action' }],
      pl: ['player', { circ: build('A+ B+ B- C+ C- A-'), title: 'Cascade: punching and marking station', machine: 'marking', chart: true, height: 680, hint: 'Press Open large first to read the labels. Press 0S1 (Start). Three group lines, two memory valves (0V1, 0V2). Use 0.25× speed to follow every step.' }],
      gt: ['grouping', { id: '5-3', seqs: ['A+ B+ B- A-', 'A+ B+ C+ C- B- A-', 'A+ A- B+ B-', 'A+ B+ B- C+ C- A-', 'A+ B+ A- C+ C- B-', 'A+ A- B+ B- C+ C-'] }],
      st: ['sigtable', { id: '5-3', seq: 'A+ B+ B- A- C+ C-', title: 'Practice: drilling station signal table' }],
      b: ['bench', { id: 'drill' }],
    },
  });

  /* ------------------------------------------------------------------ 5.4 */
  lesson({
    id: '5-4', mod: 5, title: 'The cascade designer', min: 20, you: 'check your own designs and explore new ones',
    html: `<p class="lead">This tool runs the six steps for any sequence of up to four cylinders, then draws and simulates the circuit. Use it to check your paper designs, not to replace them.</p>
<div data-w="d"></div>
<h2>Challenges</h2>
<ol><li>Find a three-cylinder sequence that needs only <b>two</b> groups.</li>
<li>Find a three-cylinder sequence that needs <b>four</b> groups. How many memory valves is that?</li>
<li>Take <span class="seq">A+ B+ A− B−</span>. It has no signal overlap at all. Does a cascade still work? Is it worth it?</li>
<li>Design the cascade for <span class="seq">A+ C+ B+ C− B− A−</span> on paper first, then compare.</li></ol>
<div class="call tip"><b class="h">Reading the drawing</b><p>The generated drawing always uses the same layout: cylinders at the top, power valves below, then two rows of roller valves, the group lines, and the memory valve staircase with Start at the bottom. Open any design in the workbench to change it, or to break it on purpose and see what goes wrong.</p></div>`,
    w: { d: ['designer', { id: '5-4' }] },
  });

  /* ------------------------------------------------------------------ 5.5 */
  lesson({
    id: '5-5', mod: 5, title: 'Cascade projects', min: 45, you: 'prove you can design a cascade from scratch',
    html: `<p class="lead">Time to put it all together. The final project gives you only the cylinders, valves and memory valves: you design and draw the whole signal side.</p>
<div data-w="b"></div>
<h2>Warm-up on paper</h2>
<div data-w="gt"></div>
<div data-w="st"></div>
<h2>The cascade method on one page</h2>
<div class="call key"><b class="h">Recipe</b>
<p><b>1.</b> Write the sequence; all cylinders start and end retracted.</p>
<p><b>2.</b> Cut into groups wherever a letter would repeat. Fewest groups possible.</p>
<p><b>3.</b> Lines = groups. Memory valves = groups − 1, chained, the lowest one fed from the main supply. At rest the last line has air.</p>
<p><b>4.</b> First movement of each group: piped straight from its line.</p>
<p><b>5.</b> Every other movement: started by the sensor of the movement before it, fed from the same line.</p>
<p><b>6.</b> Last sensor of each group: switches to the next line. For the last group, in series with Start, back to line I.</p></div>
<div class="tw"><table class="t"><tr><th>If the machine…</th><th>check…</th></tr>
<tr><td>moves before Start is pressed</td><td>Start in series with the last sensor; memory valve starting position (last line live)</td></tr>
<tr><td>stops at the beginning of a group</td><td>the sensor that switches into that group, and the memory valve pilot it drives</td></tr>
<tr><td>stops inside a group</td><td>the sensor before the missing movement: is port 1 fed from the right line?</td></tr>
<tr><td>runs forever</td><td>Start missing from the last switch, or a sensor fed from the main supply</td></tr></table></div>
<div class="call real"><b class="h">Beyond pneumatics</b><p>Groups, a single active step and transitions confirmed by sensors: this is exactly how PLC step sequences and GRAFCET charts work. What you learned here carries straight over to electro-pneumatics and PLC programming.</p></div>`,
    w: {
      b: ['bench', { id: 'marking' }],
      gt: ['grouping', { id: '5-5', title: 'Practice: harder groupings', seqs: ['A+ B+ C+ B- A- C-', 'A+ B+ B- C+ C- D+ D- A-', 'A+ C+ B+ C- B- A-', 'A+ B+ C+ D+ D- C- B- A-', 'A+ B+ A- B- C+ C-'] }],
      st: ['sigtable', { id: '5-5', seq: 'A+ B+ B- C+ C- D+ D- A-', title: 'Practice: four groups' }],
    },
  });
})();
