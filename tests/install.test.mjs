import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SKILL, sandbox, node, libSays } from './helpers.mjs';

const install = (args, env, cwd) => node([join(ROOT, 'installer', 'install.mjs'), '--skip-setup', ...args], { env, cwd });

test('copies the skill next to the user skills, as a user install', (t) => {
  const s = sandbox(t);
  const r = install([], s.env);
  assert.equal(r.status, 0, r.out);
  const target = join(s.claude, 'skills', 'motion-studio');
  assert.ok(existsSync(join(target, 'SKILL.md')));
  assert.ok(existsSync(join(target, 'scripts', 'setup.mjs')));
  assert.ok(!lstatSync(target).isSymbolicLink());
  assert.equal(libSays(target, 'm.installMode()', s.env), 'user');
  assert.equal(libSays(target, 'm.styleLib()', s.env), join(s.data, 'styles'));
});

test('moves saved looks and the private Node.js out of a 0.x copy before replacing it', (t) => {
  const s = sandbox(t);
  const old = join(s.claude, 'skills', 'motion-studio');
  mkdirSync(join(old, 'styles', 'my-look'), { recursive: true });
  writeFileSync(join(old, 'styles', 'my-look', 'FRAME.md'), '---\nname: my look\n---\n');
  mkdirSync(join(old, '.tools', 'node', 'bin'), { recursive: true });
  writeFileSync(join(old, '.tools', 'node', 'bin', 'node'), '');
  const r = install([], s.env);
  assert.equal(r.status, 0, r.out);
  assert.ok(existsSync(join(s.data, 'styles', 'my-look', 'FRAME.md')));
  assert.ok(existsSync(join(s.data, 'node', 'bin', 'node')));
  assert.ok(!existsSync(join(old, 'styles')));
});

test('--link links to the clone, and a rerun keeps the link', (t) => {
  const s = sandbox(t);
  assert.equal(install(['--link'], s.env).status, 0);
  const target = join(s.claude, 'skills', 'motion-studio');
  assert.ok(lstatSync(target).isSymbolicLink());
  assert.equal(realpathSync(target), realpathSync(SKILL));
  const again = install(['--link'], s.env);
  assert.equal(again.status, 0, again.out);
  assert.match(again.out, /đã trỏ tới/);
});

test('refuses to replace a link to somewhere else without --force', (t) => {
  const s = sandbox(t);
  const elsewhere = join(s.dir, 'elsewhere');
  mkdirSync(elsewhere, { recursive: true });
  mkdirSync(join(s.claude, 'skills'), { recursive: true });
  symlinkSync(elsewhere, join(s.claude, 'skills', 'motion-studio'), 'dir');
  assert.notEqual(install([], s.env).status, 0);
  const forced = install(['--force'], s.env);
  assert.equal(forced.status, 0, forced.out);
  assert.ok(!lstatSync(join(s.claude, 'skills', 'motion-studio')).isSymbolicLink());
  assert.ok(existsSync(elsewhere));
});

test('--project installs into the current folder', (t) => {
  const s = sandbox(t);
  const proj = join(s.dir, 'Videos');
  mkdirSync(proj);
  const r = install(['--project'], s.env, proj);
  assert.equal(r.status, 0, r.out);
  const target = join(proj, '.claude', 'skills', 'motion-studio');
  assert.ok(existsSync(join(target, 'SKILL.md')));
  assert.equal(libSays(target, 'm.installMode()', s.env), 'project');
  assert.equal(libSays(target, 'm.styleLib()', s.env), join(realpathSync(proj), 'styles'));
});

test('the repo itself reads as a plugin', (t) => {
  const s = sandbox(t);
  assert.equal(libSays(SKILL, 'm.installMode()', s.env), 'plugin');
  assert.equal(libSays(SKILL, 'm.styleLib()', s.env), join(s.data, 'styles'));
});

test('setup --check reports a fresh install as not ready, without writing anything', (t) => {
  const s = sandbox(t);
  const r = node([join(SKILL, 'scripts', 'setup.mjs'), '--check'], { env: s.env });
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /chưa sẵn sàng \(plugin\)/);
  assert.ok(!existsSync(s.data));
});

test('rejects unknown options', (t) => {
  const s = sandbox(t);
  assert.notEqual(install(['--nope'], s.env).status, 0);
});
