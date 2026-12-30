/* Tests and builds the app, then publishes dist/ as the gh-pages branch, which GitHub Pages serves.
   Run: npm run deploy. The branch holds only the built app, so it is replaced each time. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const run = (cmd, args, cwd) => execFileSync(cmd, args, { stdio: 'inherit', cwd });
const ask = (...args) => execFileSync('git', args).toString().trim();
const origin = ask('remote', 'get-url', 'origin'), name = ask('config', 'user.name'), email = ask('config', 'user.email'), from = ask('rev-parse', '--short', 'HEAD');
if (ask('status', '--porcelain')) { console.error('Commit your changes first, so the live app matches a commit.'); process.exit(1); }
run('npm', ['test']);
run('npm', ['run', 'build']);
fs.writeFileSync('dist/.nojekyll', '');
fs.rmSync('dist/.git', { recursive: true, force: true });
run('git', ['init', '-q', '-b', 'gh-pages'], 'dist');
run('git', ['add', '-A'], 'dist');
run('git', ['-c', 'user.name=' + name, '-c', 'user.email=' + email, 'commit', '-q', '-m', 'Publish ' + from], 'dist');
run('git', ['push', '-q', '--force', origin, 'gh-pages'], 'dist');
fs.rmSync('dist/.git', { recursive: true, force: true });
console.log('Published ' + from + '. The live page follows in a minute or two.');
