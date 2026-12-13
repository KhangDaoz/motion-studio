#!/usr/bin/env node
// Puts the motion-studio skill next to the user's other skills, then runs its setup. install.sh and install.ps1 end
// here, and so does npx:
//   npx @khangda01808/motion-studio [--update]
//   node installer/install.mjs [--link] [--project] [--update] [--skip-setup] [--force]
//   --link        link ~/.claude/skills/motion-studio to this copy instead of copying it (a git clone: `git pull` updates it)
//   --project     install into the current folder's .claude/skills, for this folder only
//   --update      also fetch HyperFrames' pinned skills again
//   --skip-setup  only put the skill in place
//   --force       replace ~/.claude/skills/motion-studio even when it is a link to somewhere else
// Downloads and saved looks live in ~/.motion-studio (MOTION_STUDIO_HOME), never in the skill folder, so replacing
// the skill loses nothing. An older copy that kept them inside (Motion Studio 0.x) has them moved out first.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const known = ['--link', '--project', '--update', '--skip-setup', '--force'];
const unknown = args.filter((a) => !known.includes(a));
if (unknown.length) { console.error(`LỖI  Không hiểu tuỳ chọn: ${unknown.join(' ')}. Có: ${known.join(' ')}`); process.exit(1); }
if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error(`LỖI  Motion Studio cần Node.js 22 trở lên (đang có ${process.versions.node}). Hãy cài bằng install.sh hoặc install.ps1: chúng tự tải 1 bản Node.js 22 riêng.`);
  process.exit(1);
}

const real = (p) => { try { return realpathSync(p); } catch { return null; } };
const SRC = real(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'motion-studio'));
if (!SRC || !existsSync(join(SRC, 'SKILL.md'))) { console.error('LỖI  Không thấy skills/motion-studio/SKILL.md cạnh installer/: bản tải về bị thiếu file.'); process.exit(1); }
const claude = resolve(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'));
const data = resolve(process.env.MOTION_STUDIO_HOME || join(homedir(), '.motion-studio'));
const project = has('--project');
const link = has('--link');
if (project && resolve(process.cwd()) === resolve(homedir())) {
  console.error('LỖI  --project sẽ cài vào cả thư mục home của bạn. Hãy mở một thư mục riêng cho video (ví dụ Videos) rồi chạy lại từ đó.');
  process.exit(1);
}
const skills = project ? join(process.cwd(), '.claude', 'skills') : join(claude, 'skills');
const target = join(skills, 'motion-studio');
const say = (...a) => console.log(...a);

let st = null;
try { st = lstatSync(target); } catch {}
let place = true;
if (st?.isSymbolicLink()) {
  const to = real(target) || resolve(skills, readlinkSync(target));
  if (link && to === SRC) { place = false; say(`ok   ${target} đã trỏ tới ${SRC}`); }
  else if (!has('--force')) {
    console.error(`LỖI  ${target} đang là link tới ${to}. Nếu muốn thay nó, hãy chạy lại với --force.`);
    process.exit(1);
  } else rmSync(target, { force: true, recursive: false });
} else if (st?.isDirectory()) {
  if (real(target) === SRC) { console.error(`LỖI  Đang chạy từ chính ${target}: hãy chạy từ bản tải về hoặc git clone.`); process.exit(1); }
  if (!project) migrate(target);
  rmSync(target, { recursive: true, force: true });
} else if (st) { console.error(`LỖI  ${target} không phải thư mục: hãy xoá hoặc đổi tên nó rồi chạy lại.`); process.exit(1); }

if (place) {
  mkdirSync(skills, { recursive: true });
  if (link) symlinkSync(SRC, target, process.platform === 'win32' ? 'junction' : 'dir');
  else cpSync(SRC, target, { recursive: true, filter: (p) => !['node_modules', '.tools', 'styles'].includes(relative(SRC, p).split(sep)[0]) });
  say(`ok   Skill motion-studio: ${target}${link ? ` (link tới ${SRC})` : ''}`);
}

if (has('--skip-setup')) process.exit(0);
const env = { ...process.env, PATH: `${dirname(process.execPath)}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH || ''}` };
const r = spawnSync(process.execPath, [join(target, 'scripts', 'setup.mjs'), ...(has('--update') ? ['--update'] : [])], { stdio: 'inherit', env });
process.exit(r.status ?? 1);

// An older copy (0.x) kept the user's saved looks in styles/ and a private Node.js in .tools/node: move them to the
// data folder before the copy is replaced.
function migrate(old) {
  const oldStyles = join(old, 'styles');
  if (existsSync(oldStyles)) {
    const lib = join(data, 'styles');
    mkdirSync(lib, { recursive: true });
    let n = 0;
    for (const d of readdirSync(oldStyles)) {
      if (d.startsWith('.') || !statSync(join(oldStyles, d)).isDirectory() || existsSync(join(lib, d))) continue;
      cpSync(join(oldStyles, d), join(lib, d), { recursive: true });
      n++;
    }
    if (n) say(`ok   Đã chuyển ${n} phong cách bạn lưu sang ${lib}`);
  }
  const oldNode = join(old, '.tools', 'node');
  const node = join(data, 'node');
  if (existsSync(oldNode) && !existsSync(node)) {
    mkdirSync(data, { recursive: true });
    try { renameSync(oldNode, node); } catch { cpSync(oldNode, node, { recursive: true }); }
    say(`ok   Đã chuyển Node.js riêng sang ${node}`);
  }
}
