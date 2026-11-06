# GitPort v0.1 工作台截图

图片由 `scripts/browser_acceptance.cjs` 在真实本地 HTTP 服务上生成，桌面视口为
1440 × 1000，窄屏为 390 × 844；只读页面为 1200 × 900。使用 Chromium、中文字体及
减少动画设置。已人工检查布局、中文可读性和状态呈现。

`owner/repo`、临时路径与 Issue 是可复现的回归夹具，不代表用户的线上业务数据。
扫描、队列、接续包、确认记录和 SQLite 持久化使用实际服务；真实 GitHub 授权与
SSH 导入的单独主机验收见 [macOS 导入报告](../migration/MACOS_IMPORT.md)。

| 页面 | 截图 |
| --- | --- |
| 工作总览 | [桌面](overview-desktop.png) |
| 项目空间 | [桌面](projects-desktop.png) · [窄屏](projects-mobile.png) |
| 代码理解 | [导览与证据](code-guide-desktop.png) · [过期状态](stale-evidence.png) |
| 开发任务 | [任务详情](task-desktop.png) |
| 用量与成本 | [筛选与未知指标](usage-desktop.png) |
| 集成配置 | [Claude Code 预览](integrations-desktop.png) |
| 权限状态 | [只读导入](read-only-import.png) |
