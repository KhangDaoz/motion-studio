import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL = join(ROOT, 'skills', 'motion-studio');

// a throwaway home: CLAUDE_CONFIG_DIR and MOTION_STUDIO_HOME point inside it, so nothing touches the real ~/.claude
export function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'motion-studio-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, CLAUDE_CONFIG_DIR: join(dir, 'claude'), MOTION_STUDIO_HOME: join(dir, 'data') };
  return { dir, env, claude: env.CLAUDE_CONFIG_DIR, data: env.MOTION_STUDIO_HOME };
}

export function node(args, { env = process.env, cwd = ROOT } = {}) {
  const r = spawnSync(process.execPath, args, { env, cwd, encoding: 'utf8' });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

// what lib.mjs says from a given copy of the skill
export function libSays(skillDir, expr, env) {
  const url = pathToFileURL(join(skillDir, 'scripts', 'lib.mjs')).href;
  return node(['--input-type=module', '-e', `const m = await import(${JSON.stringify(url)}); console.log(${expr});`], { env }).out.trim();
}
