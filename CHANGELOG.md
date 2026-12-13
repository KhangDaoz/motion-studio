# Changelog

## [1.0.1] - 2026-12-14

### Thêm
- File LICENSE (MIT), trường `license` trong package.json và plugin.json.

## [1.0.0] - 2026-12-14

Bản phát hành đầu tiên dưới dạng plugin. Trước đó (0.x) skill được phát hành bằng file zip.

### Thêm
- Cài bằng plugin Claude Code (`.claude-plugin/plugin.json`, `marketplace.json`); hook SessionStart do plugin khai báo,
  không sửa `settings.json`.
- Cài bằng `install.sh` (Mac, Linux, Git Bash), `install.ps1` (Windows PowerShell) và `npx`, cùng đi qua
  `installer/install.mjs`. Tuỳ chọn `--link` (git clone), `--project`, `--update`, `--skip-setup`, `--force`.
- `setup.mjs --check`: báo đã sẵn sàng hay còn thiếu gì, không cài gì. SKILL.md bước 0 dùng nó.
- `scripts/setup.sh`: tìm hoặc tải Node.js 22 rồi chạy setup (plugin dùng ở lần đầu).
- Test (`npm test`) và `tools/check-version.mjs`.

### Đổi
- Node.js riêng, FFmpeg/FFprobe và thư viện phong cách chuyển ra `~/.motion-studio` (`MOTION_STUDIO_HOME`), tách khỏi
  thư mục skill, để cập nhật không làm mất dữ liệu. Lệnh cài tự chuyển phong cách và Node.js từ bản 0.x sang.
- Cấu trúc repo: skill nằm ở `skills/motion-studio/`.
- `scripts/install.sh` cũ tách thành `scripts/node.sh` (chỉ lo Node.js) và `scripts/setup.sh`.

### Sửa
- Frontmatter của SKILL.md không parse được (dấu `"` trong description bọc `"..."`), nên skill mất metadata khi chạy.
- Bỏ tham chiếu tới `references/sound.md` không tồn tại trong `sound.js`.

### Bỏ
- Cài bằng file zip và `INSTALL.md`.
