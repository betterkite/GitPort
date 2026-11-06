# GitPort v0.1 功能验收报告

验收窗口：2026-11-06 至 2026-11-07（Asia/Shanghai）。
固定来源：RepoSteward `3b676d632fdc6a967bc64c217f0ea370c58a9ce5`。
版本采用一个汇总 PR；本地验收通过不代表远端 CI、合并、tag 或 Release 已完成。
远端发布状态以 `betterkite/GitPort` 的版本 PR、CI 和 Releases 为准。

## 覆盖与回归

| 检查 | 结果与证据 |
| --- | --- |
| 逐文件迁移 | 287 个原文件映射完整；8 个历史 schema 字节不变 |
| 原接口 | 108 个 CLI 命令、27 个原 HTTP 操作、7 个 MCP 工具均保留；新增 3 个有界只读 HTTP 查询 |
| Python | 878 项回归通过，包含全部 866 项原运行时测试；无删除或降低原断言 |
| 前端 | TypeScript、ESLint、15 项交互测试、Vite 生产构建通过 |
| 浏览器 | 10 个真实 HTTP / SQLite 业务流程通过，见下表与截图 |
| 发行 | wheel、sdist、档案内容比对、从 sdist 构建 wheel、CLI 与 benchmark 通过 |
| 独立安装 | 无网络的全新 venv 安装 wheel；在无 Node、无已有状态的环境检查入口、包位置和内置页面 |
| 实机导入 | macOS 主机使用真实 GitHub REST 与 SSH 完成私有仓库克隆、登记及幂等重放 |

F01–F39 的具体模块、使用入口和回归文件见 [功能对照表](FEATURE_PARITY.md)。
`scripts/check_parity.py` 仅核对清单，不把源码存在或名称相同当作行为验收。
新增回归覆盖满容量检查点发布与重复执行、用量/集成的只读和项目边界、macOS 原子导入。

## 浏览器闭环

| 流程 | 核验内容 |
| --- | --- |
| 会话与总览 | 同源会话、连接状态、读取真实后端 |
| 项目查找 | 搜索、空结果、URL 筛选、刷新恢复 |
| 扫描与代码 | 预览范围、确认扫描、持久队列、刷新恢复、源码依据 |
| 任务接续 | 保存接续包、显式接收确认、重新加载后记录仍在 |
| 页面直达 | 验证审阅与 GitHub 项目选择路由 |
| 用量 | 筛选、刷新恢复、无结果、未知费用和独立外部回合视图 |
| 集成 | 切换客户端、配置片段变化、刷新恢复、不写客户端指引 |
| 窄屏与键盘 | 折叠菜单、Escape、Ctrl/Cmd+K、无横向溢出 |
| 证据新鲜度 | 改动源码后显示过期，不隐式扫描 |
| 只读权限 | 只读会话禁用本地变更入口 |

[截图与说明](../screenshots/README.md)保留用于验收的实际页面。
浏览器夹具只替代初始 GitHub Issue 事实，HTTP、任务、扫描和持久化未模拟。
它不证明真实客户端执行或 GitHub 授权导入；后者由[独立实机记录](MACOS_IMPORT.md)覆盖。
工作台也对实际 GitPort 项目读取了任务、用量和集成接口，均返回有效契约数据。

## 环境、证据与复现

依赖准备使用 `docker/Dockerfile.verify` 与 `docker/Dockerfile.browser`。
检查阶段采用非 root、只读根文件系统、无网络、移除全部 capabilities、
`no-new-privileges`、受限 CPU/内存/PID、临时工作区；不挂载主机凭据或 SSH agent。
浏览器工具只存在于验收镜像，日常 wheel 不依赖 Node 或 Playwright。

`scripts/verify_distribution.py` 生成 `verification.json`，记录源树 SHA-256、
是否保持不变、各命令退出码、耗时和日志摘要。`browser-verification.json` 记录同一
源树摘要、前端输入摘要、Chromium 版本及每个流程结果。CI 使用实际提交标识并归档
日志、截图、benchmark、wheel 与 sdist；最终发布附带这些原始记录与制品 SHA-256。

## 保留边界与发布状态

- MCP 保留七类有作用域的工具，没有把持久 operation 冒充标准 MCP Tasks。
- Codex、Claude Code、Copilot 的配置预览不等于客户端已连接或实际执行过任务。
- A2A 保留项目理解报告范围，不增加流式、推送或自治发布。
- 估算费用保留缺价格、缺指标和分币种语义，不自动采集用户的其他会话。
- GitHub 发布、合并和分支清理仍走独立门禁。最终版本有工作流变更，需精确授权。
- GitHub CI、统一合并、签名 `v0.1.0` tag 与 Release 尚待发布阶段核实；在此之前 Goal 不算交付完成。
