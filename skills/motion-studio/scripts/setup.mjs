#!/usr/bin/env node
// One-time setup. install.sh, install.ps1 and npx run it after putting the skill in place; the plugin install runs it
// on first use through setup.sh (which brings a private Node.js when the computer has none):
//   bash <skill>/scripts/setup.sh [--update] [--check]      or, with Node.js 22+ already there: node <skill>/scripts/setup.mjs
//   --update  fetches HyperFrames' pinned skills again
//   --check   changes nothing: says whether this install is ready (exit 0) or what's missing (exit 1)
// Three kinds of install (lib.mjs `installMode`): plugin, user (next to the user's other skills) and project (a
// videos folder's .claude/skills). Downloads and saved looks go into the data folder (~/.motion-studio), outside the
// skill, in every mode; a project install keeps its looks in its own styles/.
// Steps:
//   1. checks Node (HyperFrames needs 22 or newer)
//   2. installs FFmpeg and FFprobe from npm into the data folder's runtime/ (no system install)
//   3. installs HyperFrames' skills next to the user's skills (a project's .claude/skills for a project install), from
//      the release this skill pins (package.json "hyperframesVersion"), with every `npx hyperframes` in them rewritten
//      to that version (--update fetches them again)
//   4. settings: the data folder's env.sh (our FFmpeg and FFprobe for HyperFrames, no skill installs or update nags),
//      which the SessionStart hook (scripts/session-env.sh) loads with a private Node.js first on PATH and
//      `npx hyperframes` kept on the pinned version. A plugin declares that hook itself; a user or project install
//      gets it, and the same `env`, in Claude Code's settings
//   5. the style library; looks saved inside an older copy of the skill move to the data folder; project install: videos/
//   6. runs HyperFrames' doctor, says what's ready, and records the install in the data folder's install.json
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { SKILL, root, hfSkill, mediaTools, hfEnv, run, installMode, claudeDir, styleLib, privateNode, listDirs, HF, hfCli, dataDir, runtimeDir, VERSION } from './lib.mjs';

const update = process.argv.includes('--update');
const MODE = installMode();
const USER = MODE !== 'project';
const DATA = dataDir();
const installRecord = join(DATA, 'install.json');
const settingsFile = join(claudeDir(), 'settings.json');
const ourHook = (g) => (g.hooks || []).some((h) => /session-env\.sh|# motion-studio:/.test(String(h.command || '')));

// --check: is everything in place? Nothing is downloaded or written.
if (process.argv.includes('--check')) {
  const missing = [];
  if (Number(process.versions.node.split('.')[0]) < 22) missing.push(`Node.js 22 trở lên (đang có ${process.versions.node})`);
  const t = mediaTools();
  if (!t.ffmpeg || !t.ffprobe) missing.push('FFmpeg và FFprobe');
  if (!hfSkill('hyperframes')) missing.push('skill của HyperFrames');
  let rec = null;
  try { rec = JSON.parse(readFileSync(installRecord, 'utf8')); } catch {}
  if (!rec) missing.push('setup chưa chạy xong lần nào');
  else if (rec.version !== VERSION || rec.hyperframes !== HF) missing.push(`setup đã chạy cho bản ${rec.version} (HyperFrames ${rec.hyperframes}), giờ là ${VERSION} (HyperFrames ${HF})`);
  if (MODE !== 'plugin') {
    let s = {};
    try { s = JSON.parse(readFileSync(settingsFile, 'utf8')); } catch {}
    if (!(s.hooks?.SessionStart || []).some(ourHook)) missing.push(`hook SessionStart trong ${settingsFile}`);
  }
  if (missing.length) { console.log(`chưa sẵn sàng (${MODE}): ${missing.join('; ')}`); process.exit(1); }
  console.log(`sẵn sàng: Motion Studio ${VERSION}, cài kiểu ${MODE}, HyperFrames ${HF}`);
  process.exit(0);
}
const ROOT = root();
const CLAUDE = claudeDir();
const say = (...a) => console.log(...a);
let problems = 0;
const ok = (what, detail = '') => say(`ok   ${what}${detail ? ': ' + detail : ''}`);
const no = (what, fix) => { problems++; say(`LỖI  ${what}: ${fix}`); };

if (!USER && resolve(ROOT) === resolve(homedir())) {
  console.error('Lệnh này sẽ cài vào cả thư mục home của bạn. Hãy tạo một thư mục riêng cho video (ví dụ Videos), mở Claude Code trong thư mục đó, rồi chạy setup từ đó.');
  process.exit(1);
}
say(MODE === 'plugin' ? `Đang cài đặt Motion Studio ${VERSION} (plugin)\n` : USER ? `Đang cài đặt Motion Studio ${VERSION} cùng chỗ với các skill khác của bạn (${join(CLAUDE, 'skills')})\n` : `Đang cài đặt Motion Studio ${VERSION} vào ${ROOT}\n`);

// 1. Node
const major = Number(process.versions.node.split('.')[0]);
if (major >= 22) ok('Node.js', `${process.versions.node}${privateNode() ? ` (bản riêng của Motion Studio, trong ${join(DATA, 'node')})` : ''}`);
else { no('Node.js', `bản ${process.versions.node} đã cũ, HyperFrames cần bản 22 trở lên. Hãy chạy "bash ${join(SKILL, 'scripts', 'setup.sh')}": nó sẽ tải 1 bản Node.js 22 riêng cho Motion Studio.`); process.exit(1); }

// 2. FFmpeg and FFprobe, into the data folder's runtime/ (the skill's package.json says which)
const RUNTIME = runtimeDir();
const deps = JSON.parse(readFileSync(join(SKILL, 'package.json'), 'utf8')).dependencies || {};
const runtimePkg = JSON.stringify({ name: 'motion-studio-runtime', private: true, description: 'Installed by Motion Studio setup.mjs', dependencies: deps }, null, 2) + '\n';
const runtimeFile = join(RUNTIME, 'package.json');
const depsChanged = !existsSync(runtimeFile) || readFileSync(runtimeFile, 'utf8') !== runtimePkg;
let tools = mediaTools();
if (depsChanged || !tools.ffmpeg || !tools.ffprobe) {
  say('đang cài FFmpeg và FFprobe (qua npm, khoảng 80 MB, chỉ một lần)...');
  mkdirSync(RUNTIME, { recursive: true });
  writeFileSync(runtimeFile, runtimePkg);
  run('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock'], { cwd: RUNTIME });
  tools = mediaTools();
}
tools.ffmpeg ? ok('FFmpeg', RUNTIME) : no('FFmpeg', `npm không tải về được; hãy chạy "npm install" trong ${RUNTIME} và kiểm tra mạng hoặc proxy`);
tools.ffprobe ? ok('FFprobe', RUNTIME) : no('FFprobe', `npm không tải về được; hãy chạy "npm install" trong ${RUNTIME}`);

// 3. HyperFrames' skills, next to this one: fetched into a scratch folder (the skills tool only writes to the folder
// it runs in), then copied over, so it never touches other agents' folders
const target = join(CLAUDE, 'skills');
if (update || !existsSync(join(target, 'hyperframes', 'SKILL.md'))) {
  say(`đang ${update ? 'cập nhật' : 'cài'} các skill của HyperFrames vào ${target}...`);
  const tmp = join(DATA, 'tmp', 'hf-skills');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const r = run('npx', ['-y', 'skills@1.7.2', 'add', `https://github.com/heygen-com/hyperframes/tree/v${HF}`, '--skill', '*', '--agent', 'claude-code', '--yes', '--copy'], { cwd: tmp, capture: true });
  const got = listDirs(join(tmp, '.claude', 'skills')).filter((d) => d !== 'motion-studio');
  for (const d of got) pinCli(join(tmp, '.claude', 'skills', d));
  if (r.status !== 0 || !got.length) no('Skill của HyperFrames', `cài không thành công: ${r.out.trim().split('\n').slice(-2).join(' ')}`);
  else {
    mkdirSync(target, { recursive: true });
    for (const d of got) {
      rmSync(join(target, d), { recursive: true, force: true });
      cpSync(join(tmp, '.claude', 'skills', d), join(target, d), { recursive: true });
    }
  }
  rmSync(tmp, { recursive: true, force: true });
}
hfSkill('hyperframes') ? ok('Skill của HyperFrames', target) : no('Skill của HyperFrames', 'cài xong nhưng không tìm thấy');

// every `npx hyperframes` (and `hyperframes@latest`) in HyperFrames' skills names the pinned version instead
function pinCli(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { pinCli(p); continue; }
    if (!/\.(md|txt|sh|json|ya?ml)$/i.test(name)) continue;
    const text = readFileSync(p, 'utf8');
    const next = text
      .replace(/hyperframes@latest\b/g, hfCli)
      .replace(/\bnpx (-y |--yes )?hyperframes(?=[\s`'")\],;]|$)/gm, (_, y) => `npx ${y || ''}${hfCli}`);
    if (next !== text) writeFileSync(p, next);
  }
}

// 4. settings: FFmpeg paths, no global skill installs, and the session hook
const hfVars = { HYPERFRAMES_SKIP_SKILLS: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1', ...(tools.ffmpeg ? { HYPERFRAMES_FFMPEG_PATH: tools.ffmpeg } : {}), ...(tools.ffprobe ? { HYPERFRAMES_FFPROBE_PATH: tools.ffprobe } : {}) };
const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
mkdirSync(DATA, { recursive: true });
writeFileSync(join(DATA, 'env.sh'), '# written by Motion Studio setup.mjs; session-env.sh loads it at the start of every Claude Code session\n' + Object.entries(hfVars).map(([k, v]) => `export ${k}=${shq(v)}\n`).join(''));
let settings = {};
let readable = true;
if (MODE === 'plugin') ok('Cài đặt', `plugin tự nạp hook SessionStart; biến môi trường cho HyperFrames ở ${join(DATA, 'env.sh')}`);
else if (existsSync(settingsFile)) {
  try { settings = JSON.parse(readFileSync(settingsFile, 'utf8')); } catch { readable = false; }
}
if (MODE === 'plugin') { /* nothing to write: see above */ }
else if (!readable) no('Cài đặt', `${settingsFile} không đọc được (không phải JSON hợp lệ), nên mình không sửa nó. Hãy sửa file đó rồi chạy lại setup.`);
else {
  // a user install edits Claude Code's own user settings: keep a copy of them as they were, once
  const backup = `${settingsFile}.before-motion-studio`;
  if (USER && existsSync(settingsFile) && !existsSync(backup)) copyFileSync(settingsFile, backup);
  settings.env = { ...(settings.env || {}), ...hfVars };
  // the session hook (Git Bash on Windows wants /c/... paths); replaces any earlier Motion Studio hook
  let hook = join(SKILL, 'scripts', 'session-env.sh');
  if (process.platform === 'win32') hook = hook.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`).replace(/\\/g, '/');
  settings.hooks = settings.hooks || {};
  settings.hooks.SessionStart = [...(settings.hooks.SessionStart || []).filter((g) => !ourHook(g)), { hooks: [{ type: 'command', command: `bash "${hook}"` }] }];
  mkdirSync(CLAUDE, { recursive: true });
  writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + '\n');
  ok('Cài đặt', `${settingsFile} (đường dẫn FFmpeg, HyperFrames ${HF}${privateNode() ? ', Node.js của Motion Studio cho mọi lệnh' : ''})`);
}

// 5. folders
const lib = styleLib();
mkdirSync(lib, { recursive: true });
// looks saved by an older Motion Studio (0.x kept them inside the skill folder) move to the library
const legacy = join(SKILL, 'styles');
if (USER && existsSync(legacy)) {
  const moved = listDirs(legacy).filter((d) => !existsSync(join(lib, d)));
  for (const d of moved) cpSync(join(legacy, d), join(lib, d), { recursive: true });
  if (moved.length) ok('Phong cách cũ', `đã chuyển ${moved.length} phong cách sang ${lib}`);
}
const readme = join(lib, 'README.md');
if (!existsSync(readme)) writeFileSync(readme, '# Phong cách của bạn\n\nMỗi phong cách bạn tạo từ ảnh, website, hay video tham khảo là một thư mục ở đây, gồm file `FRAME.md` (phong cách,\ntheo định dạng của HyperFrames) và các ảnh tham khảo. Trang `gallery.html` hiện chúng cạnh các phong cách có sẵn.\n');
if (!USER) mkdirSync(join(ROOT, 'videos'), { recursive: true });
ok('Thư mục', USER ? `phong cách của bạn: ${lib}; mỗi video là 1 thư mục trong videos/ ở thư mục bạn đang làm việc` : 'styles/ (phong cách của bạn), videos/ (mỗi video một thư mục)');

// 6. HyperFrames' doctor, with our environment
say('\nđang kiểm tra HyperFrames (lần đầu sẽ tải về một bản Chrome chạy ngầm, hơi lâu)...');
const d = run('npx', ['-y', hfCli, 'doctor'], { env: hfEnv(), capture: true, cwd: USER ? DATA : ROOT });
const lines = d.out.split('\n').map((l) => l.replace(/\x1b\[[0-9;]*m/g, ''));
for (const want of ['Version', 'Node.js', 'FFmpeg', 'FFprobe', 'Chrome']) {
  const l = lines.find((x) => new RegExp(`^\\s*[✓✗]\\s+${want.replace('.', '\\.')}\\b`).test(x));
  if (!l) { no(`HyperFrames ${want}`, 'không thấy trong kết quả của "npx hyperframes doctor"'); continue; }
  const good = l.trim().startsWith('✓');
  const detail = l.replace(/^\s*[✓✗]\s+\S+(\.\S+)?\s*/, '').trim();
  good ? ok(`HyperFrames ${want}`, detail.slice(0, 70)) : no(`HyperFrames ${want}`, detail);
}

say(`\nLưu ý: HyperFrames có gửi dữ liệu sử dụng ẩn danh. Muốn tắt thì chạy: npx ${hfCli} telemetry disable`);
say(problems ? `\nCòn ${problems} chỗ cần sửa ở trên, sửa xong hãy chạy lại setup.` : `\nXong. Hãy mở một phiên Claude Code mới${USER ? '' : ' trong thư mục này'} để nạp các skill và cài đặt mới, rồi nhờ Claude làm video.`);
if (!problems) writeFileSync(installRecord, JSON.stringify({ version: VERSION, hyperframes: HF, mode: MODE, skill: SKILL, at: new Date().toISOString() }, null, 2) + '\n');
process.exitCode = problems ? 1 : 0;
