// Writes src/licences.json from the licence files of the shipped dependencies,
// including their transitive runtime dependencies. Run after changing packages.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));

const entries = [];
for (const [path, info] of Object.entries(lock.packages)) {
  if (!path || info.dev) continue;
  const dir = join(root, path);
  if (!existsSync(join(dir, 'package.json'))) continue;
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f) && /^[^.]*(\.(md|txt))?$/i.test(f));
  entries.push({
    name: pkg.name,
    version: pkg.version,
    licence: typeof pkg.license === 'string' ? pkg.license : 'see package',
    text: file ? readFileSync(join(dir, file), 'utf8').trim() : '',
  });
}
entries.unshift({
  name: 'sudoku-apps (original foundation of this game)',
  version: '',
  licence: 'MIT',
  text: readFileSync(join(root, 'LICENSE'), 'utf8').trim(),
});
entries.push({
  name: 'Fraunces typeface',
  version: '',
  licence: 'OFL-1.1',
  text: 'Copyright 2018 The Fraunces Project Authors. Licensed under the SIL Open Font License, Version 1.1. https://openfontlicense.org',
});
writeFileSync(join(root, 'src', 'licences.json'), JSON.stringify(entries));
console.log(`${entries.length} licence entries`);
