# PneuLab

A browser-based pneumatics trainer for drawing and simulating ISO 1219 circuits, plus **PneuLab Academy**, an interactive course that runs from first principles to the cascade method.
Both are original, clean-room programs. They were written from a list of features and contain no code, symbols, circuit files or text from any commercial simulator.

## Use it

Everything is in `dist/`, and each file works offline, so you can copy it to a USB stick, a shared drive or your LMS:

| File | What it is |
|---|---|
| `PneuLab-Academy.html` | The course: 24 lessons in 8 modules (0 to 7), with live circuit figures, quizzes, calculations and auto-checked workbench exercises. The full simulator is built in as the workbench. |
| `PneuLab-Teacher.html` | For the teacher of Robot Details and Mechanisms, Topic 7: the 90-minute class plan, the answers to Homework 7 for any digits, and a marking panel that reads the students' codes. |
| `PneuLab.html` | The simulator on its own. Its Exercises tab has a cascade generator: type a sequence such as `A+ B+ B- A-` and it draws the circuit. |

Student progress and workbench drawings are kept in each student's own browser.

## Course outline

0. **The theory:** the three drives, components and symbols, sequences and the cascade, every working formula on one page.
1. **Air at work:** applications, pressure and force, air supply.
2. **Components and symbols:** cylinders, reading valve symbols, flow, logic and timing valves.
3. **Basic circuits:** direct and indirect control, AND / OR, speed control, automatic return and time delays.
4. **Sequences:** notation and displacement-step diagrams, signal overlap.
5. **The cascade method:** one live line at a time, the six-step recipe, three groups and more, the cascade designer, final projects.
6. **Oil and electricity:** a hydraulic cylinder beside an air one (Rexroth CDT3, Festo DSBC), and choosing a drive for a job (with the Festo EPCO-40 electric cylinder).
7. **Homework 7:** each student's digits give one of four orders for a three-cylinder bush press; the student draws its cascade, sizes the cylinders from Festo's table, works out its air, and hands in a code.

Workbench exercises (each checked by running the student's circuit in the simulator): parcel stamp, bus door, OR bus door, two-hand press, slow-closing hopper gate, stamping press with dwell, bending machine (2-group cascade), drilling station (3-group cascade), punching and marking station (final project).

## Change it

The simulator source is in `src/`, the course in `tutorial/`:

| File | Contents |
|---|---|
| `src/core.js` | Drawing helpers, component registry, supply, logic and flow-control parts |
| `src/valves.js` | Directional valves (2/2 to 5/3), time delay valve, cylinders |
| `src/sim.js` | Physics: pressure network solver and piston motion |
| `src/render.js` | Line routing, symbol rendering, state diagram |
| `src/ui.js` | Editor: mouse handling, library, inspector, files |
| `src/examples.js` | The simulator's nine built-in example circuits |
| `src/cascade.js` | Sequence parsing, signal-overlap analysis, cascade grouping and the circuit generator |
| `tutorial/tut.html` | Course page layout and styles |
| `tutorial/player.js` | Live circuit figures and animated machine scenes |
| `tutorial/widgets.js`, `cascadew.js` | Quizzes, calculators, valve decoder, sequence and cascade widgets |
| `tutorial/bench.js` | Workbench exercises and their checkers |
| `tutorial/lessons0.js` to `lessons3.js`, `lessons6.js` | Lesson content: module 0 the theory, modules 1 to 5, module 6 oil and choosing a drive |
| `tutorial/widgets6.js` | Module 6 figures and the makers' data (Festo DSBC, Festo EPCO-40, Rexroth CDT3) |
| `tutorial/hw7.js` | Homework 7 (module 7): the bush press, its marking and its code |
| `tutorial/teacher7.html`, `teacher7.js` | The teacher's page for Robot Details Topic 7: class plan, Homework 7 answers, marking panel |
| `tutorial/tutmain.js` | Navigation, progress and the workbench overlay |

After editing, rebuild:

```bash
node build.js
```

Then run the checks in `test/` (Node.js only, no packages needed):

| Command | What it checks |
|---|---|
| `node test/simtest.js` | Runs the nine example circuits and prints times, pressures and the order of movements |
| `node test/cascadetest.js` | Generates and simulates cascades for 11 sequences (2 to 4 groups); exits with an error if any runs out of order |
| `node test/benchtest.js` | For every workbench exercise: the starting circuit fails, a reference solution passes, and typical wrong answers fail |
| `node test/hw7test.js` | Homework 7: all 100 digit pairs reach 10 points, the four orders run as cascades, partial circuits score in part, codes refuse tampering |
| `python test/uitest0.py`, `uitest7.py` | In a real browser (Playwright): every lesson opens without an error; Homework 7 end to end, through the workbench to the teacher's marking panel |

To add a lesson, push an object onto `PL.LESSONS` (see `lessons1.js`): `html` holds the text with `<div data-w="key"></div>` placeholders, and `w` maps each key to a widget type and its settings.

## Adding a component

Call `PL.def(type, {...})` with `params`, `dflt`, `ports`, `box` and `draw`, plus whichever simulation hooks it needs (`init`, `step`, `edges`, `dyn`, `after`, `press`). Then register it in the library with `PL.lib(category, label, type, presetParams)`. `core.js` has short examples, such as `check` and `throttle`.

## The model

Each connected set of lines is one air volume. Components connect volumes with flow conductances; cylinders add their chamber volumes and the air pushed out by the moving piston. Every 0.5 ms the engine solves `V·dp/dt = Σ g·Δp − (p+1)·dV/dt` implicitly, then integrates piston motion with friction and load. The numbers show the right trends but are not calibrated to any manufacturer's data.

The generated cascades reset all memory valves from the Start signal, which is one of several valid ways to wire a cascade.
