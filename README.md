# PneuLab

A browser-based pneumatics trainer for drawing and simulating ISO 1219 circuits, plus **PneuLab Academy**, an interactive course that runs from first principles to the cascade method.
Both are original, clean-room programs. They were written from a list of features and contain no code, symbols, circuit files or text from any commercial simulator.

## Use it

Everything is in `dist/`, and each file works offline, so you can copy it to a USB stick, a shared drive or your LMS:

| File | What it is |
|---|---|
| `PneuLab-Academy.html` | The course: 17 lessons in 5 modules, with live circuit figures, quizzes, calculations and auto-checked workbench exercises. The full simulator is built in as the workbench. |
| `PneuLab.html` | The simulator on its own. Its Exercises tab has a cascade generator: type a sequence such as `A+ B+ B- A-` and it draws the circuit. |

Student progress and workbench drawings are kept in each student's own browser.

## Course outline

1. **Air at work:** applications, pressure and force, air supply.
2. **Components and symbols:** cylinders, reading valve symbols, flow, logic and timing valves.
3. **Basic circuits:** direct and indirect control, AND / OR, speed control, automatic return and time delays.
4. **Sequences:** notation and displacement-step diagrams, signal overlap.
5. **The cascade method:** one live line at a time, the six-step recipe, three groups and more, the cascade designer, final projects.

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
| `tutorial/lessons1.js` to `lessons3.js` | Lesson content |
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

To add a lesson, push an object onto `PL.LESSONS` (see `lessons1.js`): `html` holds the text with `<div data-w="key"></div>` placeholders, and `w` maps each key to a widget type and its settings.

## Adding a component

Call `PL.def(type, {...})` with `params`, `dflt`, `ports`, `box` and `draw`, plus whichever simulation hooks it needs (`init`, `step`, `edges`, `dyn`, `after`, `press`). Then register it in the library with `PL.lib(category, label, type, presetParams)`. `core.js` has short examples, such as `check` and `throttle`.

## The model

Each connected set of lines is one air volume. Components connect volumes with flow conductances; cylinders add their chamber volumes and the air pushed out by the moving piston. Every 0.5 ms the engine solves `V·dp/dt = Σ g·Δp − (p+1)·dV/dt` implicitly, then integrates piston motion with friction and load. The numbers show the right trends but are not calibrated to any manufacturer's data.

The generated cascades reset all memory valves from the Start signal, which is one of several valid ways to wire a cascade.
