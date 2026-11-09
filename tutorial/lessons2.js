'use strict';
/* Modules 3 and 4: basic circuits, sequences and signal overlap. */
(function () {
  const lesson = o => PL.LESSONS.push(o);
  const ex = i => () => PL.EXAMPLES[i].build();
  const C = PL.cascade;

  /* ------------------------------------------------------------------ 3.1 */
  lesson({
    id: '3-1', mod: 3, title: 'Direct and indirect control', min: 18, you: 'build your first two circuits',
    html: `<p class="lead">The simplest circuit connects a hand valve straight to the cylinder. Real machines put a power valve in between. Knowing when to use which is your first design decision.</p>
<h2>Direct control</h2>
<p>The operator’s valve feeds the cylinder itself. It is simple, but the hand valve must pass the full air flow, and long lines from the operator to the cylinder make the movement sluggish.</p>
<h2>Indirect control</h2>
<p>A small <b>signal valve</b> at the operator sends a pilot signal to a <b>power valve</b> next to the cylinder. The power valve is large enough for the flow, the signal line can be thin and long, and the same signal can be combined with others (AND, OR, sensors).</p>
<div data-w="pl"></div>
<h2>How circuit diagrams are arranged</h2>
<p>Circuit diagrams are drawn so that the signal flows <b>from bottom to top</b>, the same way in every drawing:</p>
<div class="tw"><table class="t" style="max-width:560px"><tr><th>Level</th><th>Contains</th></tr><tr><td>Top</td><td>Actuators: cylinders</td></tr><tr><td></td><td>Power valves</td></tr><tr><td></td><td>Signal processing: logic valves, memory valves</td></tr><tr><td></td><td>Signal input: pushbuttons, limit valves</td></tr><tr><td>Bottom</td><td>Energy supply</td></tr></table></div>
<p>Limit valves are drawn at the bottom with the signal inputs, even though on the machine they sit next to the cylinder. A label and a mark on the cylinder show where each one really is.</p>
<div data-w="b1"></div>
<div data-w="b2"></div>
<div data-w="q"></div>`,
    w: {
      pl: ['player', { circ: ex(1), title: 'Indirect control: bus door', machine: 'door', height: 360, hint: 'Hold 1S1: its signal reaches pilot 14 of the power valve 1V1, which switches and opens the door.' }],
      b1: ['bench', { id: 'direct' }],
      b2: ['bench', { id: 'indirect' }],
      q: ['mcq', { id: '3-1', qs: [
        { q: 'A large cylinder is 15 m away from the operator. Which control do you choose?', o: ['Direct: one valve, so it is cheaper and simpler', 'Indirect: signal valve here, power valve there', 'Direct, with a bigger hand valve for the flow'], a: 1, ex: 'Long, thick power lines are slow and wasteful. A thin signal line and a power valve close to the cylinder is the standard solution.' },
        { q: 'In a circuit diagram, where do you find the limit valves?', o: ['Next to the cylinder they sense, as on the machine', 'At the bottom, with the signal inputs', 'At the top, beside the cylinders'], a: 1, ex: 'Diagrams are organised by signal flow, not by physical position. A mark on the cylinder shows where each limit valve really sits.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 3.2 */
  lesson({
    id: '3-2', mod: 3, title: 'AND and OR', min: 18, you: 'combine signals with logic valves',
    html: `<p class="lead">Two small valves turn pneumatics into a logic system: the shuttle valve (OR) and the dual-pressure valve (AND).</p>
<h2>OR: either signal is enough</h2>
<div data-w="t1"></div>
<div data-w="p1"></div>
<h2>AND: both signals are needed</h2>
<div data-w="t2"></div>
<div data-w="p2"></div>
<div class="call warn"><b class="h">Safety</b><p>The AND circuit shows the idea behind two-hand control. Certified two-hand control units go further: they also require both buttons to be pressed almost at the same time (within about half a second), so a button cannot be taped down.</p></div>
<div class="call tip"><b class="h">Without a logic valve</b><p>Two limit valves connected <b>in series</b> (the output of one feeds port 1 of the next) also make an AND: air only gets through when both are operated. You will use this trick for the Start button of every cascade.</p></div>
<div data-w="b1"></div>
<div data-w="b2"></div>`,
    w: {
      t1: ['truth', { gate: 'or', id: 'or' }],
      p1: ['player', { circ: ex(2), title: 'OR with a shuttle valve', machine: 'door', height: 380, hint: 'Press 1S1 or 1S2. Watch the ball in the shuttle valve move to seal the input that is not used.' }],
      t2: ['truth', { gate: 'and', id: 'and' }],
      p2: ['player', { circ: ex(3), title: 'AND with a dual-pressure valve', machine: 'press', height: 380, hint: 'Shift-click 1S1 to keep it pressed, then press 1S2. Only both together move the press.' }],
      b1: ['bench', { id: 'or' }],
      b2: ['bench', { id: 'and' }],
    },
  });

  /* ------------------------------------------------------------------ 3.3 */
  lesson({
    id: '3-3', mod: 3, title: 'Controlling speed', min: 20, you: 'set cylinder speed the professional way',
    html: `<p class="lead">A cylinder runs as fast as air can get in and out. To slow it down, you restrict that air with a one-way flow control valve. The question is which air: incoming or outgoing.</p>
<div class="grid2"><div><h3>Meter-in</h3><p>Throttle the air going <b>into</b> the cylinder. The exhaust side is free, so there is no air cushion: the motion tends to be jerky and a pulling load can run away.</p><p>Used for <b>single-acting</b> cylinders (they have only one line) and small cylinders.</p></div>
<div><h3>Meter-out</h3><p>Throttle the air coming <b>out</b> of the cylinder. Back pressure builds up on the exhaust side and holds the piston between two air springs: smooth and stiff, even with changing loads.</p><p>The standard for <b>double-acting</b> cylinders.</p></div></div>
<div data-w="p1"></div>
<div class="call key"><b class="h">Key idea</b><p>Mount the one-way flow control valve so that air flows <b>freely into</b> the cylinder (through the check valve) and is <b>throttled on its way out</b>. That is meter-out.</p></div>
<h2>Faster: the quick exhaust valve</h2>
<p>Sometimes the problem is the opposite: a long exhaust path through a small valve makes the return stroke slow. A quick exhaust valve right at the cylinder lets the air escape on the spot.</p>
<div data-w="p2"></div>
<div data-w="b1"></div>
<div data-w="q"></div>`,
    w: {
      p1: ['player', { circ: ex(4), title: 'Meter-out with pressure gauges', machine: 'gate', height: 400, hint: 'Click the lever of 1V1 to switch it. Watch the gauges: while extending, the rod side (right) still holds pressure because its air is throttled on the way out.' }],
      p2: ['player', { circ: ex(5), title: 'Quick exhaust valve comparison', chart: true, height: 380, hint: 'Hold 1S1 until both cylinders are out, then release. The chart below shows 1A1 (with quick exhaust) returning first.' }],
      b1: ['bench', { id: 'meterout' }],
      q: ['mcq', { id: '3-3', qs: [
        { q: 'A double-acting cylinder must extend slowly and smoothly. Where does the throttle go?', o: ['In the line to A, throttling the air going into the cap side', 'In the line to B, on the air leaving the rod side', 'At the supply, throttling all the air into the valve'], a: 1, ex: 'Meter-out: when extending, the air leaves through port B. Throttle it there.' },
        { q: 'Why is meter-out smoother?', o: ['Less air is used, so the pressure stays steadier', 'Air presses on both sides of the piston', 'The valve can be larger, so the flow is smoother'], a: 1, ex: 'With air pressure on both sides, load changes are absorbed by the air cushion instead of making the piston jump.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 3.4 */
  lesson({
    id: '3-4', mod: 3, title: 'Automatic return and time delays', min: 22, you: 'let the machine react to its own movements',
    html: `<p class="lead">So far a person pressed every button. Now the machine starts to watch itself: limit valves report where the cylinder is, and memory valves remember what was ordered.</p>
<h2>Limit valves</h2>
<p>A <b>roller lever valve</b> sits at a cylinder end position. When the cam on the piston rod rolls over it, it switches and gives a signal. In this course they are named after the end they sense: <b>a0</b> = A retracted, <b>a1</b> = A extended (labels 1S1 and 1S2 in the drawing).</p>
<div data-w="rl"></div>
<h2>Memory valves</h2>
<p>A limit valve’s signal disappears as soon as the cylinder moves away. The <b>5/2 memory valve</b> (pilots on both sides, no spring) keeps the last command: a short pulse at 14 extends the cylinder, and it stays out until a pulse at 12 arrives.</p>
<div data-w="p1"></div>
<h2>Adding a pause</h2>
<p>Put a time delay valve between the end-position sensor and the return command, and the cylinder waits at the end of its stroke: useful for pressing, gluing or cooling.</p>
<div data-w="p2"></div>
<div class="call warn"><b class="h">Watch out</b><p>An impulse valve that gets air on 12 and 14 at the same time does nothing: it stays in its old position. In the oscillation circuit this never happens because a0 and a1 cannot be pressed at once. With two or more cylinders it can, and that is the subject of the next module.</p></div>
<div data-w="b1"></div>
<div data-w="q"></div>`,
    w: {
      rl: ['photo', { title: 'A real limit valve', items: [['roller_vmef', '<b>Festo VMEF roller lever valve.</b> The cam presses the roller, the lever pushes the valve stem and the valve switches; a spring sets it back when the cam has passed. Festo makes it as a 3/2 or a 5/2 valve, and also with an idle-return lever that switches in one direction only (lesson 4.2 explains why to avoid those). Festo catalogue VMEF, 2025/10, p. 2.']] }],
      p1: ['player', { circ: ex(6), title: 'Oscillation with limit valves', chart: true, height: 420, hint: 'Shift-click (or click) the start lever 1S3. The cylinder runs back and forth on its own until you switch 1S3 off.' }],
      p2: ['player', { circ: ex(7), title: 'Return after a delay', machine: 'press', chart: true, height: 420, hint: 'Press 1S1. The timer 1V2 starts when the piston reaches 1S2; after 3 s the cylinder returns.' }],
      b1: ['bench', { id: 'dwell' }],
      q: ['mcq', { id: '3-4', qs: [
        { q: 'What does the label a1 mean?', o: ['The first valve of cylinder A, in chain 1', 'The sensor pressed when A is extended', 'The supply line of group 1 for cylinder A'], a: 1, ex: 'a0 and a1 are the end-position sensors of cylinder A: retracted and extended.' },
        { q: 'Why does an automatic cycle need a memory (impulse) valve?', o: ['To store enough air for the next stroke of the cylinder', 'A limit valve’s signal ends once the cylinder moves', 'To make the cylinder move faster than a spring valve'], a: 1, ex: 'The memory valve turns a short pulse into a lasting command.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 4.1 */
  lesson({
    id: '4-1', mod: 4, title: 'Describing a sequence', min: 20, you: 'write and draw a machine’s motion sequence',
    html: `<p class="lead">Before you design the control of a machine, you need a precise description of what it should do. Engineers use three equivalent forms.</p>
<h2>1 · In words</h2>
<p><i>“The sheet is clamped. Then the bending cylinder bends the edge up and returns. Finally the clamp releases the sheet.”</i></p>
<h2>2 · As a short notation</h2>
<p>Each cylinder gets a letter. <b>+</b> means extend, <b>−</b> means retract. The bending machine becomes <span class="seq">A+ B+ B− A−</span>. Movements written one after another happen one after another.</p>
<h2>3 · As a displacement-step diagram</h2>
<p>One row per cylinder, one column per step. A rising line is an extension, a falling line a retraction. Type any sequence to draw it:</p>
<div data-w="sd"></div>
<div class="call tip"><b class="h">Read across the columns</b><p>Each vertical grid line is a moment where something has just finished. The sensor that confirms it (a1, b0…) is the natural trigger for the next step. That observation is the start of every sequence control.</p></div>
<h2>Your turn</h2>
<div data-w="w1"></div>
<div data-w="w2"></div>
<div data-w="q"></div>`,
    w: {
      sd: ['seqdiag', { seq: 'A+ B+ B- A-', cap: 'Try A+ B+ C+ C− B− A−, or a sequence of your own.' }],
      w1: ['seqwrite', { id: 'drill', machine: 'drill', ans: 'A+ B+ B- A- C+ C-', story: '<p><b>Drilling station.</b> Cylinder A clamps the part against a stop. Cylinder B lowers the drill and raises it again. Then the clamp opens and cylinder C pushes the finished part off the table and returns.</p><p>Write the sequence.</p>' }],
      w2: ['seqwrite', { id: 'marking', machine: 'marking', ans: 'A+ B+ B- C+ C- A-', story: '<p><b>Punching and marking station.</b> A clamps the strip. B punches a hole and returns. C stamps a mark and returns. Then A releases the strip.</p><p>Write the sequence.</p>' }],
      q: ['mcq', { id: '4-1', qs: [
        { q: 'Which sequence does this diagram show?', fig: () => PL.stepDiagram(C.parse('A+ B+ A- B-').moves), o: ['A+ B+ B− A−', 'A+ B+ A− B−', 'A+ A− B+ B−'], a: 1, ex: 'Step 1 A rises, step 2 B rises, step 3 A falls, step 4 B falls.' },
        { q: 'After B+ in A+ B+ B− A−, which sensor reports that B has arrived?', o: ['b0', 'b1', 'a1'], a: 1, ex: 'B is now extended: b1 is pressed.' },
      ] }],
    },
  });

  /* ------------------------------------------------------------------ 4.2 */
  lesson({
    id: '4-2', mod: 4, title: 'Signal overlap: why machines jam', min: 22, you: 'spot signal overlap before it bites',
    html: `<p class="lead">The obvious way to automate a sequence is: let each limit valve start the next movement. For <span class="seq">A+ B+ A− B−</span> this works perfectly. For the bending machine, <span class="seq">A+ B+ B− A−</span>, it does not move at all. Let us find out why.</p>
<h2>The obvious circuit</h2>
<p>Each movement is triggered by the sensor of the previous one, and the Start button sits in series with the sensor of the last movement:</p>
<div class="tw"><table class="t" style="max-width:560px"><tr><th>Movement</th><th>A+</th><th>B+</th><th>B−</th><th>A−</th></tr><tr><td>started by</td><td class="mono">a0 + Start</td><td class="mono">a1</td><td class="mono">b1</td><td class="mono">b0</td></tr></table></div>
<p>Now look at power valve 1V1. Its pilot 14 (A+) gets air from Start, and its pilot 12 (A−) gets air from <b>b0</b>. But at rest cylinder B is retracted, so <b>b0 is pressed all the time</b>. When Start is pressed, 1V1 receives both signals at once and stays where it is. Nothing moves.</p>
<div data-w="p1"></div>
<p>The same thing happens again later: B− should be started by b1, but a1 is still pressed and still holds 2V1 at B+.</p>
<div class="call key"><b class="h">Signal overlap</b><p>A signal overlap exists when a power valve should switch, but the signal for the <i>opposite</i> movement is still present. The opposite signal comes from a sensor that is still pressed because its cylinder has not moved since.</p></div>
<h2>Check any sequence</h2>
<div data-w="ov"></div>
<h2>Ways out</h2>
<ul><li><b>Idle-return roller valves</b> only give a short pulse when the cam passes in one direction. Cheap, but they cannot confirm an end position and are unreliable at high speed. Avoid them in new designs.</li>
<li><b>The cascade method</b>: memory valves switch the air supply of the sensors on and off in groups, so an old signal simply loses its air. Purely pneumatic and systematic. This is the next module.</li>
<li><b>Step sequencers</b> (shift-register modules) give each step its own memory: more valves, very clear.</li>
<li><b>A PLC</b> with electrically operated valves. Industry’s usual answer today, and the logic you learn with the cascade method (steps, transitions, interlocks) carries straight over to PLC step sequences and GRAFCET.</li></ul>
<div data-w="q"></div>`,
    w: {
      p1: ['player', { circ: () => C.build(C.parse('A+ B+ B- A-').moves, { mode: 'naive' }), title: 'Plain limit valves: A+ B+ B− A−', machine: 'bending', height: 460, hint: 'Press 0S1 (Start). Nothing happens: look at 1V1. Pilot 12 already has air from b0 (2S1), so the start signal at 14 cannot switch it.' }],
      ov: ['overlap', { seq: 'A+ B+ B- A-' }],
      q: ['mcq', { id: '4-2', qs: [
        { q: 'Which of these sequences has signal overlap with plain limit valves?', o: ['A+ B+ A− B−', 'A+ B+ B− A−', 'A+ B+ C+ A− B− C−'], a: 1, ex: 'Use the checker above: A+ B+ B− A− is blocked twice, at A+ (by b0) and at B− (by a1).' },
        { q: 'What does a jammed impulse valve do when it gets air on both 12 and 14?', o: ['It switches back and forth between the two', 'It stays in its last position', 'It vents both outputs, so the cylinder floats'], a: 1, ex: 'Equal pilot forces on both sides: the spool stays where it is.' },
        { q: 'A sequence of the form X+ Y+ Y− X− (one cylinder inside another)…', o: ['always has signal overlap', 'never has signal overlap', 'only overlaps at high speed'], a: 0, ex: 'Y− is ordered by y1 while x1, which ordered Y+, is still pressed. And at rest y0 is pressed, which orders X− while Start orders X+. The nested pattern always overlaps.' },
      ] }],
    },
  });
})();
