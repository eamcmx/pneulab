# PneuLab Academy, modules 1 to 6: expert review

9 November 2026, for Robot Details and Mechanisms Topic 7 (live on e.tsi 3952 since 8 November).

## What was covered

All 19 lessons from 1.1 to 6.2, 370 minutes as labelled:

- **Text:** read in full in the source (lessons1.js, lessons2.js, lessons3.js, lessons6.js), and every widget behind them read too (widgets.js, widgets6.js, cascadew.js, bench.js, src/cascade.js, src/examples.js).
- **Numbers:** every one recomputed.
- **Simulator claims:** every claim a hint makes about a live circuit was tested by running that circuit in PneuLab's own simulator.
- **Workbench checks:** all nine read for ways a wrong circuit could pass.
- **Module 6 maker values:** compared with the saved source notes (Mechanical Design References/Web pages/RDM_Topic7_drives_2026-11-04.md).
- **Quiz:** all 39 questions measured for answer length.
- **Pages:** every page rendered at 1280 px and looked at (40 tiles), then each changed spot looked at again after the fixes.

Not covered here: module 0, Homework 7 and the teacher page, which were checked when they were built (4 and 5 November). The one exception is the class plan, which is checked against these lessons below.

Each point is marked **error** (found in the source, now fixed) or **judgement** (left as it is, for Emmanuel to decide).

## Checked and right

- **Numbers.** Every number recomputes:
  - 1.2: the clamp 30.7 mm (next size 32), the retracting force 990 N (extending 1178 N), the lift 4.68 bar, the air 22.5 L/min.
  - 6.1: the 30 kN press on air needs a 252 mm bore; the CDT3-50 gives 31.41 kN, 11.8 l/min and 3.14 kW; the 22 mm rod's ring is 15.83 cm² and pulls 25.33 kN; the 63 mm bore gives 49.87 kN.
  - 6.2: 556 N on the DSBC-40 (754 N), and the 25 kN press needs a 44.6 mm bore, so the 50 mm CDT3.
  - Module 6's maker values match the saved notes.
- **Simulator claims.** Each live circuit does what its hint says:
  - 1.3: the regulated gauge reads 4.00 bar.
  - 3.3: the rod-side gauge holds 3.4 to 3.9 bar while the cylinder extends meter-out, and the cylinder with the quick exhaust returns in 0.78 s, the other in 2.61 s.
  - 3.4: the dwell is 3.2 s.
  - 4.2: the plain limit valves run A+ B+ A− B− and jam on A+ B+ B− A−.
  - Every cascade in 5.2 to 5.5 and every 5.4 challenge sequence runs one full cycle and stops at rest.
- **Workbench checks.** All nine fail a wrong circuit:
  - a T-junction in place of the shuttle valve (by the pilot pressure);
  - a reversed flow control valve;
  - a timer that is bypassed;
  - a sensor fed from the wrong line.
- **Subject matter.** What an engineer would check is right:
  - ISO 5599 port numbers, and 14 connecting 1 to 4;
  - meter-in for single-acting cylinders, meter-out as the standard;
  - two-hand control within about 0.5 s (EN ISO 13851);
  - the overlap analysis of X+ Y+ Y− X−;
  - the grouping rule, lines = groups and memory valves = groups − 1, the last line live at rest;
  - the three-group chain with Start resetting both memory valves;
  - the link to PLC step sequences and GRAFCET.

## Lesson by lesson

**1.1 Pneumatics around you.**
- *Error, fixed:* "The road ahead" listed modules 1 to 5 only. It now lists 0 to 7, with the theory, oil and electricity, and Homework 7.
- *Error, fixed:* in two of three questions the right answer was the longest option. All three now have wrong answers that a student could believe.
- *Judgement:* see robots and real parts below.

**1.2 Pressure and force.**
- *Error, fixed:* the force calculator's "retract … N" label ran off the drawing and showed only "ret:".
- *Error, fixed:* all three questions gave the answer away by length. They were rewritten, for example "About 5 bar (6 minus the atmosphere)" against "About 7 bar".
- *Judgement:* the free-air factor is (p + 1); Festo's tables use (p + 1.013)/1.013, within 1 %. This is consistent with module 0. No change.

**1.3 From compressor to cylinder.**
- *Error, fixed:* the gauge the hint tells students to watch had its reading under its own pipe. The gauge now stands upright with the reading clear.
- *Error, fixed:* all three questions gave the answer away by length.
- *Judgement:* the lesson is thin (108 words). Its facts sit in the supply chain's click texts, which a student may not open.

**2.1 Cylinders.**
- *Error, fixed:* question 3 asked "Why might a double-acting cylinder extend faster…" and then answered that it retracts faster. It now asks which stroke is usually faster, and explains why with speed = flow / area.
- *Error, fixed:* question 2 gave the answer away by length.

**2.2 Reading valve symbols.**
- *Error, fixed:* four of five questions gave the answer away by length, or by a tie for the longest.
- The quiz figures are small (92 px high) but readable. No change.

**2.3 Flow, logic and timing valves.**
- *Error, fixed:* the time delay valve's symbol in the table was squeezed into 70 px and could not be read. It now has 130 px.
- *Error, fixed:* two questions gave the answer away by length.

**3.1 Direct and indirect control.**
- *Error, fixed:* both questions gave the answer away by length. The first had only two options, and the right one was 81 characters against 28.

**3.2 AND and OR.**
- No quiz, but two truth tables and two auto-checked workbench exercises. No change.

**3.3 Controlling speed.**
- *Error, fixed:* both questions gave the answer away by length.

**3.4 Automatic return and time delays.**
- *Error, fixed:* both questions gave the answer away by length.

**4.1 Describing a sequence.**
- *Error, fixed:* the quiz's displacement-step diagram was drawn 92 px high, with labels of about 6 px. It is now 180 px high.

**4.2 Signal overlap.**
- *Error, fixed:* question 1 tied the right answer with a wrong one for the longest. The third option is now A+ B+ C+ A− B− C−, a longer sequence with no overlap.
- *Error, fixed:* question 2 gave the answer away by length.

**5.1 One live line at a time.**
- *Error, fixed:* the hint said to click "to II" first. At rest line II already has air, so that first click showed nothing. The hint now says so (as in a machine that has just finished its last group) and starts with "to I".
- *Error, fixed:* two questions gave the answer away by length.

**5.2 The cascade recipe and 5.3 Three groups.**
- The circuits are right, but in the lesson frame their labels are about 7 px. The hints now begin "Press Open large first".

**5.4 The cascade designer.**
- *Error, fixed:* a box headed "For teachers" sat on the student page. It is now "Reading the drawing", written to the student.

**5.5 Cascade projects.**
- No errors.

**6.1 Oil.**
- *Error, fixed:* the widget showed 31.42 kN beside the text's and Rexroth's 31.41 kN. It now rounds the areas to 0.01 cm² as Rexroth's table does. It shows 31.41, 25.33 and 49.87 kN.

**6.2 Choosing a drive.**
- No errors.

## The quiz as a whole

*Error, fixed:* in 26 of the 39 questions the right answer was the longest option, or tied for the longest. All 26 sit in modules 1 to 5, which predate the rule the RDM quizzes follow. Many wrong answers were also throwaways ("Gravity", "To make the air lighter"), so a student could pass without knowing the subject. All 26 were rewritten with wrong answers built from real misconceptions. Examples: gauge pressure read as absolute; force growing with the diameter instead of its square; feeding a sensor from the main supply. Now no right answer is the longest. The two questions whose options all have the same length (4.1) were left as they are.

## Judgements for Emmanuel (not changed)

1. **Real parts.** Modules 1 to 5 show only symbols and drawn machines, never a real component. Four or five maker photos would tie the symbols to the hardware students will meet: an ISO 15552 cylinder, a 5/2 valve on a valve terminal, a filter-regulator unit, a roller lever valve, and a robot's pneumatic gripper or vacuum cup.
   *Done 9 November, on his word:* six photos from the makers' own data sheets and catalogues, each with a caption that gives the part, one or two of its numbers and the document: Festo MS6-LFR in 1.3, DSBC-125-320 in 2.1 (its 7363 N checked as p · A), a VTUG valve terminal in 2.2 with a new paragraph "What the valves look like", a VMEF roller lever valve in 3.4, and a Festo DHPS-16-A gripper with a Schmalz SPB1 80 suction cup in 1.1. The PDFs and the values are saved in Mechanical Design References (note PneuLab_maker_photos_2026-11-09.md); tutorial/photos/make_photos.py cuts the pictures out of them.
2. **Robots.** Modules 1 to 5 never mention a robot. In robots, air mostly drives grippers, vacuum cups and tool changers, which is Topic 10's subject. One paragraph in 1.1 could say so and point to Topic 10.
   *Done 9 November, on his word:* a section "Air on a robot" in 1.1 (electric joints, air at the end of the arm, gripper, vacuum cup and ejector), with the gripper and cup photos, pointing to Topic 10, End of arm tooling and gripping devices. 1.1 keeps its 8 minute label while the timing question (point 3) is open; the new section adds about two minutes.
3. **Lesson times.** Timed from what is on each page, my estimates differ from the labels:

   | Lesson | Label (min) | From the page (min) |
   |---|---|---|
   | 1.3 | 12 | 8 |
   | 2.1 | 12 | 9 |
   | 2.3 | 12 | 9 |
   | 4.1 | 20 | 12 |
   | 4.2 | 22 | 15 |
   | 5.1 | 18 | 12 |
   | 5.3 | 25 | 40 (a three-group cascade on the workbench, a nine-row signal table and six groupings) |
   | 5.5 | 45 | 55 (the final project from scratch and a twelve-row signal table) |
   | 6.1, 6.2 | 15 each | 10 each |

   The other lessons match their labels. In total my estimate is about 340 minutes against the 370 labelled. These are estimates, so the labels are unchanged.
4. **The 20 November class plan.** The plan gives 25 minutes (0:40 to 1:05) to teach the six steps of 5.2 and have everyone draw the bending machine on the workbench. That is tight for students using the workbench editor for the first or second time. Two options: draw it together, projected, and leave the solo drawing for home; or give it the ten minutes of 4.1, whose notation the theory reading already covers.

## State

These fixes are committed in the PneuLab repo, the build passes every suite, and the PneuLab tests and the quiz-length check pass. On Emmanuel's go-ahead the build went to e.tsi on 9 November (`publish_academy_videos.py 7` in the RDM repo): tutorial 179771 and the hidden teacher sheet 179772 now serve these bytes, the two videos play, and the access rule and completion are unchanged. Later the same day points 1 and 2 above were done in the repo (0fef25d), and on his second go-ahead that build went to e.tsi too: 179771 serves content/5, 570 867 bytes, matching the build; all six photos load on the live page, the two videos play, the access rule (completion of 179449) and view completion are unchanged, and 179772 stays hidden. Points 3 and 4 are still open.
