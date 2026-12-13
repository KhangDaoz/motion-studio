# Motion Studio (repo của skill)

Repo này là một Claude Code plugin; skill nằm ở `skills/motion-studio/`. README.md có cấu trúc và lệnh.

- HyperFrames được ghim ở `hyperframesVersion` trong `skills/motion-studio/package.json` (0.8.181). Không nâng cấp nếu
  chưa thử lại toàn bộ quy trình: bản mới làm việc khác (3 storyline và SPEC thay cho brief).
- Không ghi dữ liệu người dùng vào thư mục skill: plugin update và lệnh cài lại đều thay nó. Dùng `dataDir()`
  (`~/.motion-studio`) trong `lib.mjs`.
- Ba kiểu cài (plugin, user, project) do `installMode()` trong `lib.mjs` quyết định; sửa đường dẫn thì kiểm cả ba.
- Chữ người dùng đọc thì viết tiếng Việt; tên lệnh, file, đường dẫn giữ nguyên.
- Version ghi ở 6 chỗ; `npm run check` phải qua. Test chạy với `CLAUDE_CONFIG_DIR` và `MOTION_STUDIO_HOME` tạm, không đụng
  `~/.claude` thật.
- Trước khi commit: `npm test`, `npm run check`, `claude plugin validate .`.
