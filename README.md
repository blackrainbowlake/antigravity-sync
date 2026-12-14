# Antigravity Sync (Plugins & Skills)

跨电脑异地同步 Antigravity 的 **全局插件（`~/.gemini/config/plugins/`）**、**全局 Skills（`~/.agents/skills/`）** 以及配套全局 CLI 依赖清单（`deps.json`）。

> **安全说明**：同步脚本会自动忽略嵌套 `.git`、`node_modules`、日志文件、SQLite 数据库与 `.env`，**绝不触碰** `~/.gemini/config/config.json` 或登录凭据。

## 首次绑定私有仓库（当前电脑）

1. 在 GitHub 新建一个 **Private（私有）** 空仓库（例如 `antigravity-sync`）。
2. 在本目录执行：
   ```powershell
   cd "$env:USERPROFILE\.antigravity-sync"
   git remote add origin https://github.com/<你的用户名>/antigravity-sync.git
   .\sync.ps1 push
   ```

## 日常同步

- **在当前电脑装完新插件/改完配置后推送**：
  ```powershell
  # Windows
  powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.antigravity-sync\sync.ps1" push
  # macOS / Linux
  ~/.antigravity-sync/sync.sh push
  ```

- **在另一台电脑拉取更新**：
  ```powershell
  # Windows
  powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.antigravity-sync\sync.ps1" pull
  # macOS / Linux
  ~/.antigravity-sync/sync.sh pull
  ```

## 新电脑首次还原（一键拉取 + 补齐全局 CLI）

```powershell
# Windows (PowerShell)
git clone https://github.com/<你的用户名>/antigravity-sync.git "$env:USERPROFILE\.antigravity-sync"
powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.antigravity-sync\sync.ps1" pull -InstallDeps -ChinaMirror
```

```bash
# macOS / Linux
git clone https://github.com/<你的用户名>/antigravity-sync.git ~/.antigravity-sync
~/.antigravity-sync/sync.sh pull --install-deps --china-mirror
```
