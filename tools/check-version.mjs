#!/usr/bin/env node
// Every place that names Motion Studio's version must agree with package.json:
//   node tools/check-version.mjs            versions only
//   node tools/check-version.mjs --release  also: no YOUR_GITHUB_USER / YOUR_NAME placeholder left, CHANGELOG has the version
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const want = json('package.json').version;
const found = {
  'skills/motion-studio/package.json': json('skills/motion-studio/package.json').version,
  '.claude-plugin/plugin.json': json('.claude-plugin/plugin.json').version,
  '.claude-plugin/marketplace.json': json('.claude-plugin/marketplace.json').plugins.find((p) => p.name === 'motion-studio')?.version,
  'install.sh': (read('install.sh').match(/^VERSION="([^"]+)"/m) || [])[1],
  'install.ps1': (read('install.ps1').match(/^\$version = '([^']+)'/m) || [])[1],
};
const bad = Object.entries(found).filter(([, v]) => v !== want).map(([f, v]) => `${f}: ${v ?? '(không thấy)'} (cần ${want})`);
if (process.argv.includes('--release')) {
  if (!new RegExp(`^## \\[?${want.replace(/\./g, '\\.')}\\]?`, 'm').test(read('CHANGELOG.md'))) bad.push(`CHANGELOG.md: chưa có mục ${want}`);
  for (const f of ['package.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'install.sh', 'install.ps1', 'README.md', 'installer/install.mjs']) {
    if (/YOUR_GITHUB_USER|YOUR_NAME/.test(read(f))) bad.push(`${f}: còn placeholder YOUR_GITHUB_USER / YOUR_NAME`);
  }
}
if (bad.length) { console.error('Lệch version:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`ok   version ${want} khớp ở ${Object.keys(found).length + 1} chỗ`);
