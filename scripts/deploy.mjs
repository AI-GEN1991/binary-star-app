/* Tests and builds the app, then publishes dist/ as the gh-pages branch, which GitHub Pages serves.
   Run: npm run deploy. The branch holds only the built app, so it is replaced each time;
   only the files of the version before stay one round longer, for tabs that are still open on it. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const run = (cmd, args, cwd) => execFileSync(cmd, args, { stdio: 'inherit', cwd });
const ask = (...args) => execFileSync('git', args).toString().trim();
const origin = ask('remote', 'get-url', 'origin'), name = ask('config', 'user.name'), email = ask('config', 'user.email'), from = ask('rev-parse', '--short', 'HEAD');
if (ask('status', '--porcelain')) { console.error('Commit your changes first, so the live app matches a commit.'); process.exit(1); }
run('npm', ['test']);
run('npm', ['run', 'build']);
fs.writeFileSync('dist/.nojekyll', '');
const own = fs.readdirSync('dist/assets'), old = fs.mkdtempSync(path.join(os.tmpdir(), 'live-'));
fs.writeFileSync('dist/files.json', JSON.stringify(own));
if (execFileSync('git', ['ls-remote', '--heads', origin, 'gh-pages']).length) {
  run('git', ['clone', '-q', '--depth', '1', '--branch', 'gh-pages', origin, old]);
  const list = path.join(old, 'files.json'), before = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : fs.readdirSync(path.join(old, 'assets'));
  for (const f of before) if (!own.includes(f)) fs.copyFileSync(path.join(old, 'assets', path.basename(f)), path.join('dist/assets', path.basename(f)));
}
fs.rmSync(old, { recursive: true, force: true });
fs.rmSync('dist/.git', { recursive: true, force: true });
run('git', ['init', '-q', '-b', 'gh-pages'], 'dist');
run('git', ['add', '-A'], 'dist');
run('git', ['-c', 'user.name=' + name, '-c', 'user.email=' + email, 'commit', '-q', '-m', 'Publish ' + from], 'dist');
run('git', ['push', '-q', '--force', origin, 'gh-pages'], 'dist');
fs.rmSync('dist/.git', { recursive: true, force: true });
console.log('Published ' + from + '. The live page follows in a minute or two.');
