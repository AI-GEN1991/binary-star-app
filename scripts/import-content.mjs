/* Reads the worksheets, lectures and quizzes from the existing site and writes them as data for this app.
   Run again after adding lectures there:  npm run import -- ../site */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const site = path.resolve(process.argv[2] || '../site');
const out = path.resolve('src/data');
const read = (f) => fs.readFileSync(path.join(site, f), 'utf8');
const write = (f, v) => fs.writeFileSync(path.join(out, f), JSON.stringify(v, null, 1) + '\n');
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&rsquo;/g, '’').replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/&ndash;/g, '–').trim();
const pick = (s, re) => { const m = re.exec(s); return m ? text(m[1]) : ''; };

const html = read('index.html');
const modules = html.split('<details class="module"').slice(1).map((m) => m.split('</details>')[0]).map((m) => ({
  id: pick(m, /id="([^"]+)"/), title: pick(m, /<h2>([\s\S]*?)<\/h2>/), art: pick(m, /data-art="([^"]+)"/), hue: pick(m, /data-hue="([^"]+)"/),
  sheets: m.split('<li class="ws').slice(1).map((w) => ({
    id: pick(w, /id="([^"]+)"/), no: pick(w, /class="ws-no"[^>]*>([^<]+)/), title: pick(w, /<h3>([\s\S]*?)<\/h3>/), text: pick(w, /<p>([\s\S]*?)<\/p>/),
    pages: pick(w, /data-pages="([^"]+)"/).split('|').filter(Boolean), pdf: pick(w, /data-pdf="([^"]+)"/),
    videos: pick(w, /data-videos="([^"]+)"/).split('|').filter(Boolean).map((v) => { const k = v.indexOf('~'); return { id: v.slice(0, k), title: v.slice(k + 1) }; })
  }))
}));
const book = html.slice(html.indexOf('id="pbook-open"') - 200, html.indexOf('id="pbook-open"') + 9000);
write('worksheets.json', { modules, book: { title: pick(book, /data-heading="([^"]+)"/), pages: pick(book, /data-pages="([^"]+)"/).split('|'), pdf: pick(book, /data-pdf="([^"]*)"/), ratio: pick(book, /data-ratio="([^"]*)"/) } });

const win = {};
vm.runInNewContext(read('assets/lectures-data.js') + read('assets/quiz-data.js'), { window: win });
write('lectures.json', win.LECTURES);
write('quiz.json', { topics: win.QUIZ, byLecture: win.LECTURE_QUIZ });

// Ember and Pip: the layers inside each drawing
const inner = (from) => { const a = html.indexOf('<g ', html.indexOf(from)); return html.slice(a, html.indexOf('</svg>', a)); };
write('dragons.json', { ember: inner('id="gate"'), pip: inner('id="pip-art"') });

for (const d of ['pages', 'downloads']) fs.cpSync(path.join(site, d), path.join('public', d), { recursive: true });
for (const f of ['ember.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(site, 'assets', f), path.join('public', f));

const all = modules.flatMap((m) => m.sheets);
const missing = all.flatMap((w) => [...w.pages, w.pdf]).filter((f) => f && !fs.existsSync(path.join('public', f)));
console.log(modules.length + ' modules, ' + all.length + ' worksheets, ' + all.filter((w) => w.videos.length).length + ' with video, ' + Object.keys(win.LECTURES.v).length + ' lectures, ' +
  Object.values(win.QUIZ).flat().length + ' questions, missing files: ' + missing.length);
