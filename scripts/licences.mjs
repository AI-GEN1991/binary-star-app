/* Writes public/licences.txt: the licences of the fonts and code that ship with the app. Runs before every build. */
import { readFileSync, writeFileSync } from 'node:fs';
const PARTS = [['Bricolage Grotesque (font)', '@fontsource-variable/bricolage-grotesque'], ['Figtree (font)', '@fontsource-variable/figtree'], ['React', 'react'], ['React DOM', 'react-dom'], ['Scheduler (part of React)', 'scheduler']];
const text = PARTS.map(([name, pack]) => `${name}\n${'='.repeat(name.length)}\n\n${readFileSync(new URL(`../node_modules/${pack}/LICENSE`, import.meta.url), 'utf8').trim()}\n`).join('\n\n');
writeFileSync(new URL('../public/licences.txt', import.meta.url), `Binary Star uses these fonts and code from other people. Thank you to their makers.\n\n\n${text}`);
