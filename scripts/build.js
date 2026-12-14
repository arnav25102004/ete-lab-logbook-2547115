'use strict';
// Build step: syntax-check every source file, then copy src/ and public/ into dist/.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}

const jsFiles = walk(path.join(root, 'src')).filter((f) => f.endsWith('.js'));
for (const f of jsFiles) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
  console.log('syntax ok:', path.relative(root, f));
}
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'src'), path.join(dist, 'src'), { recursive: true });
fs.cpSync(path.join(root, 'public'), path.join(dist, 'public'), { recursive: true });
fs.writeFileSync(path.join(dist, 'BUILD.json'), JSON.stringify({ version: require('../package.json').version, builtAt: new Date().toISOString(), files: jsFiles.length }, null, 2));
console.log(`Build successful: ${jsFiles.length} files checked, output in dist/`);
