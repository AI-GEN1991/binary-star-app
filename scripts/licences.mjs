/* Writes public/licences.txt: the licences of the fonts and code that ship with the app. Runs before every build. */
import { readFileSync, writeFileSync } from 'node:fs';
const PARTS = [['Bricolage Grotesque (font)', '@fontsource-variable/bricolage-grotesque'], ['Figtree (font)', '@fontsource-variable/figtree'], ['React', 'react'], ['React DOM', 'react-dom'], ['Scheduler (part of React)', 'scheduler'], ['idb (part of Firebase)', 'idb'], ['tslib (part of Firebase)', 'tslib', 'LICENSE.txt']];
const text = PARTS.map(([name, pack, file = 'LICENSE']) => `${name}\n${'='.repeat(name.length)}\n\n${readFileSync(new URL(`../node_modules/${pack}/${file}`, import.meta.url), 'utf8').trim()}\n`).join('\n\n')
  // Firebase names the Apache licence in its files but ships no copy of the text; TypeScript ships the same standard text
  + `\n\nFirebase JavaScript SDK\n=======================\n\nCopyright Google LLC\n\n${readFileSync(new URL('../node_modules/typescript/LICENSE', import.meta.url), 'utf8').trim()}\n`;
writeFileSync(new URL('../public/licences.txt', import.meta.url), `Binary Star uses these fonts and code from other people. Thank you to their makers.\n\n\n${text}`);
