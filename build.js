// Bundles the simulator and the course into self-contained files in dist/
//   PneuLab.html            the simulator (standalone, with document skeleton)
//   PneuLab-Academy.html    the course, with the simulator embedded as its workbench
//   PneuLab-Teacher.html    the teacher's page for Robot Details Topic 7: class plan, Homework 7 answers, marking panel
//   *.artifact.html         the same pages without a skeleton, for publishing as claude.ai artifacts
// Usage: node build.js
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'src'), tut = path.join(__dirname, 'tutorial'), out = path.join(__dirname, 'dist');
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const scripts = list => '<script>\n' + list.map(([d, f]) => `// ---- ${f}\n` + read(d, f)).join('\n') + '\n</script>';
const skeleton = html => '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
  html.replace(/(<\/style>\s*)/, '$1</head>\n<body>\n') + '\n</body>\n</html>\n';
const ENGINE = ['core.js', 'valves.js', 'sim.js', 'render.js'].map(f => [src, f]);

// simulator
let sim = read(src, 'index.html').replace(/<!--SCRIPTS-->[\s\S]*<!--\/SCRIPTS-->/, () =>
  scripts([...ENGINE, [src, 'ui.js'], [src, 'examples.js'], [src, 'cascade.js'], [src, 'main.js']]));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'PneuLab.artifact.html'), sim);
const simDoc = skeleton(sim);
fs.writeFileSync(path.join(out, 'PneuLab.html'), simDoc);

// course: the workbench is the simulator page, loaded into an iframe from this string
const embedded = simDoc.replace('<script>', '<script>window.PL_EMBED = 1;</script>\n<script>');
const embedJs = `PL.PNEULAB_HTML = ${JSON.stringify(embedded).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--')};`;
// the makers' photos (tutorial/photos/*.webp, cut from their data sheets by make_photos.py), inlined so the page stays one
// file; every photo a lesson names must exist, and every photo must be used
const PH = path.join(tut, 'photos'), photos = fs.readdirSync(PH).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
const named = new Set(['lessons0.js', 'lessons1.js', 'lessons2.js', 'lessons3.js', 'lessons6.js'].flatMap(f => read(tut, f).split('\n')
  .filter(l => l.includes("['photo'")).flatMap(l => [...l.matchAll(/\['([a-z0-9_]+)', '/g)].map(m => m[1]))));
for (const n of named) if (!photos.includes(n)) throw new Error('a lesson names a missing photo: ' + n);
for (const n of photos) if (!named.has(n)) throw new Error('photo not used by any lesson: ' + n);
const photosJs = 'PL.IMG = {\n' + photos.map(n => `  ${n}: "data:image/webp;base64,${fs.readFileSync(path.join(PH, n + '.webp')).toString('base64')}"`).join(',\n') + '\n};';
let course = read(tut, 'tut.html').replace('<!--SCRIPTS-->', () =>
  scripts([...ENGINE, [src, 'examples.js'], [src, 'cascade.js'], [tut, 'player.js'], [tut, 'widgets.js'], [tut, 'widgets6.js'], [tut, 'cascadew.js'], [tut, 'bench.js'],
    [tut, 'lessons0.js'], [tut, 'lessons1.js'], [tut, 'lessons2.js'], [tut, 'lessons3.js'], [tut, 'lessons6.js'], [tut, 'hw7.js']]) + '\n<script>\n' + photosJs + '\n' + embedJs + '\n</script>\n' + scripts([[tut, 'tutmain.js']]));
fs.writeFileSync(path.join(out, 'PneuLab-Academy.artifact.html'), course);
fs.writeFileSync(path.join(out, 'PneuLab-Academy.html'), skeleton(course));
// teacher's page: the course's head and styles, its own body, and the same Homework 7 code the students run
const tutHtml = read(tut, 'tut.html'), head = tutHtml.slice(0, tutHtml.indexOf('</style>') + 8).replace(/<title>[^<]*<\/title>/, '<title>PneuLab Teacher, Topic 7</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="Robot Details and Mechanisms, Topic 7: the class plan, the Homework 7 answers and the marking panel.">');
const teacher = head + '\n' + read(tut, 'teacher7.html').replace('<!--SCRIPTS-->', () => scripts([...ENGINE, [src, 'cascade.js'], [tut, 'player.js'], [tut, 'widgets.js'], [tut, 'widgets6.js'], [tut, 'bench.js'], [tut, 'hw7.js'], [tut, 'teacher7.js']]));
fs.writeFileSync(path.join(out, 'PneuLab-Teacher.artifact.html'), teacher);
fs.writeFileSync(path.join(out, 'PneuLab-Teacher.html'), skeleton(teacher));
for (const f of ['PneuLab.html', 'PneuLab-Academy.html', 'PneuLab-Teacher.html']) console.log('built', f, fs.statSync(path.join(out, f)).size, 'bytes');
// the narrated theory video of module 0: the 720p web copy made in the MSESR videos folder, copied next to the course page,
// which plays it by its name (on e.tsi it goes into the same File resource); kept out of git (.gitignore: dist/*.mp4)
const VIDS = 'C:/Users/eamer/Documents/MSESR-build/data/lectures/_v3/M-407-01/session-03-v5/videos/narrated/web';
for (const v of new Set((read(tut, 'lessons0.js').match(/rdm\d+_\w+_three_720p\.mp4/g) || []))) {
  if (!fs.existsSync(path.join(VIDS, v))) throw new Error('missing video: ' + v + ' (looked in ' + VIDS + ')');
  fs.copyFileSync(path.join(VIDS, v), path.join(out, v)); console.log('video', v, (fs.statSync(path.join(out, v)).size / 1048576).toFixed(1), 'MB');
}
