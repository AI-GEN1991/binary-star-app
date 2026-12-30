/* Reads the lectures and quizzes from the existing site and writes them as data for this app.
   Run again after adding lectures there:  npm run import -- ../site */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const site = path.resolve(process.argv[2] || '../site');
const out = path.resolve('src/data');
const read = (f) => fs.readFileSync(path.join(site, f), 'utf8');
const write = (f, v) => fs.writeFileSync(path.join(out, f), JSON.stringify(v, null, 1) + '\n');
const html = read('index.html');

const win = {};
vm.runInNewContext(read('assets/lectures-data.js') + read('assets/quiz-data.js'), { window: win });
write('lectures.json', win.LECTURES);
write('quiz.json', { topics: win.QUIZ, byLecture: win.LECTURE_QUIZ });

// Ember and Pip: the layers inside each drawing
const inner = (from) => { const a = html.indexOf('<g ', html.indexOf(from)); return html.slice(a, html.indexOf('</svg>', a)); };
write('dragons.json', { ember: inner('id="gate"'), pip: inner('id="pip-art"') });

for (const f of ['ember.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(site, 'assets', f), path.join('public', f));

console.log(Object.keys(win.LECTURES.v).length + ' lectures, ' + Object.values(win.QUIZ).flat().length + ' questions');
