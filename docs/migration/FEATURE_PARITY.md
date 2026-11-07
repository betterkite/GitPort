# GitPort v0.1 功能迁移与验收对照

参考仓库：`tiammomo/RepoSteward`。固定提交：`3b676d632fdc6a967bc64c217f0ea370c58a9ce5`。
目标仓库：`betterkite/GitPort`（私有）。本表分别记录功能实现、本地验收与发布验收。

机器可读的逐文件来源、SHA-256、目标路径和原测试方法清单见 `baseline-inventory.json`：
287 个受版本控制文件、857 个 Python 测试方法，另有前端测试。参考工作区的未跟踪文件、配置、数据库和缓存不属于迁移输入。

全部 287 个来源文件已迁入。878 项 Python 回归、15 项前端交互与 10 个浏览器流程已经通过，原 866 项运行时回归均保留。F01–F39 的本地能力验收由下表对应测试及发行检查覆盖，详细边界见 [ACCEPTANCE.md](ACCEPTANCE.md)。当前状态为 **本地验收通过 / 发布验收待完成**：最终提交仍需原生发布门禁、CI、tag 和 Release 核对。源码存在或测试名称相同不代替执行证据。
源路径以 `src/reposteward/` 为根，目标对应 `src/gitport/`；测试文件均在 `tests/`。

| 编号 | 原功能与源码依据 | GitPort 领域模块 | 使用入口 | 验收依据（迁移后执行） |
| --- | --- | --- | --- | --- |
| F01 | 项目、remote 身份和 clone/worktree 绑定：projects/registry.py、identity.py | projects | 项目空间；project link/list/inspect/unlink | test_projects.py；多 worktree 归组和绑定变化拒绝 |
| F02 | 路径/URL 导入、计划摘要、关联/克隆/关注远程：projects/imports.py、clone.py | projects | 项目导入；HTTP import commands | test_project_import.py、test_import_http.py；无覆盖、幂等与取消 |
| F03 | 显式工作区扫描、进度、恢复与来源新鲜度：projects/scans.py | projects | 项目空间扫描 | test_workspace_scans.py；扫描前后 HEAD 和过期状态 |
| F04 | 静态索引、项目导览、查询、聚焦与代码证据：projects/understanding.py、code_index.py、code_facts.py | projects | 代码理解；understand；MCP understanding | test_understanding.py；来源行号与过期证据 |
| F05 | 项目知识的候选、审阅、撤回、拒绝和适用性：projects/knowledge.py、knowledge_ledger.py | projects | knowledge；项目关联入口 | test_knowledge.py；证据变化后重新核对 |
| F06 | Issue 发现、排序、指派/贡献策略：github/discovery.py、workflows/policy.py | github、workflows | discover/list/gate | test_discovery.py、test_policy.py；硬门禁拒绝案例 |
| F07 | Issue 本地草稿、在线 Project、查重、安全检查、摘要与独立 promotion：github/issues.py、workflows/pipeline.py | github、workflows | issue draft/stage/review/promote | test_issues.py、test_issue_proposals.py；默认 distinct reviewer 和单维护者策略 |
| F08 | GitHub REST 读取、分页、条件查询、结构化同步：github/client.py、sync.py | github | 显式 GitHub 同步；HTTP、CLI | test_github.py、test_github_conditional.py、test_local_operations.py |
| F09 | Issue 到原生 run 的 prepare/adopt 流水线：workflows/pipeline.py、review.py | workflows | gate/prepare/adopt/inspect/logs | test_workflows.py、test_publication.py；精确快照验证 |
| F10 | 外部 Agent 任务、任务契约、预算与检查点：tasks/external.py、contract.py、intake.py | tasks | task start/current/context/checkpoint；任务详情 | test_external_tasks.py、test_task_contract.py；错误 Issue/工作区拒绝 |
| F11 | WorkItem 生命周期、反馈已读/已解决、完成/取消/替代：tasks/lifecycle.py、maintenance/feedback.py | tasks、maintenance | trace、task resolve-plan/resolve | test_task_lifecycle.py、test_lifecycle.py、test_feedback.py；终态审计 |
| F12 | Context Pack/Bundle 与 Checkpoint，历史版本严格读取：context/pack.py、core/protocol.py、schemas | context、schemas | context inspect/export/import；MCP context/checkpoint | test_context.py、test_protocol.py；历史 v1/v2/v3 契约与未知版本拒绝 |
| F13 | 上下文、完整 Harness 提示与修复预算：context/budget.py、prompt_budget.py、repair_prompt.py | context | 预算预览、context、prepare/repair | test_context_budget.py、test_task_contract.py；强制事实超预算失败 |
| F14 | 接续包保存、下载、接收确认和声明/证据区分：tasks/handoffs.py | tasks | 任务接续与验证 | test_task_handoffs.py、前端 task-actions.test.tsx；快照变化和历史包 |
| F15 | Codex CLI、可选 SDK 和 external-workspace Harness：agents | agents | prepare/repair/adopt；客户端接续 | test_harness.py、test_codex_sdk.py；能力声明、无凭据执行、无静默供应商回退 |
| F16 | 隔离依赖准备、离线验证、敏感路径/模板约束：verification/verifier.py | verification | verification request；Docker runner | test_verifier.py、test_env_template_booleans.py、test_verification_hosts.py；非 root、无凭据、离线测试 |
| F17 | 可信验证 profile、证据绑定和执行中断对账：verification/external.py、recovery.py、execution.py | verification | 验证与审阅依据；verification reconcile | test_external_verification.py、test_verification_recovery.py；未知结果不当作成功 |
| F18 | 持久异步操作、worker、租约、重试、取消：tasks/assistance_operations.py、local_operations.py、storage/local_queue.py | tasks、storage | operation；本地操作；MCP operation | test_assistance_operations.py、test_local_queue.py、test_local_operations.py、test_run_leases.py |
| F19 | 原生任务队列和批次合并计划：maintenance/batch.py、workflows/pipeline.py | maintenance、workflows | queue、batch | test_queue.py、test_batch.py；摘要、幂等与恢复 |
| F20 | 独立提交、最新 head/base、身份及容量复核：workflows/pipeline.py | workflows | submit；前端展示审阅依据 | test_publication.py、test_submission_capacity.py；环境开关与 reviewed-by |
| F21 | PR 增量反馈、repair 与同仓库维护者修复：maintenance/feedback.py、workflows/pipeline.py | maintenance、workflows | follow-up/repair；GitHub 维护 | test_repair.py、test_maintainer_repair.py；水位、精确 diff 和独立再提交 |
| F22 | CI failure evidence、日志脱敏、分类和 unknown：maintenance/ci.py | maintenance | ci diagnose；GitHub 维护 | test_ci.py、test_ci_pipeline.py；有界日志及授权不转发 |
| F23 | PR 组合、文件重叠、依赖与容量：maintenance/portfolio.py、portfolio_fetch.py、dependencies.py、capacity.py | maintenance | portfolio/dependency；维护总览 | test_portfolio.py、test_dependencies.py、test_capacity.py |
| F24 | 合并判定、owner attestation、精确执行与不确定结果对账：maintenance/merge.py | maintenance | merge-decision/merge-attest/merge | test_merge.py、test_merge_pipeline.py；所有硬门禁与无 admin bypass |
| F25 | 终态分支清理的 plan/apply 与独立审计：maintenance/branch_cleanup.py | maintenance | branch-cleanup | test_branch_cleanup.py、test_branch_cleanup_skill.py；SHA/默认/保护/共享/open PR 检查 |
| F26 | 多项目总览、inbox、来源时间与缺失事实：web/overview.py、inbox.py | web | 总览；overview/inbox | test_overview.py、test_inbox.py；读取不触发远端写入 |
| F27 | 用量采集、外部会话显式选段、成本与未知值：telemetry、tasks/usage.py | telemetry | usage；新增用量视图 | test_usage.py、test_external_usage.py、test_observability.py；价格生效日和缺失指标 |
| F28 | 显式 Skills 使用事件和效果证据：telemetry/skills.py | telemetry | skill-usage | test_skill_usage.py；无隐式跟踪与无虚构节约 |
| F29 | 确定性 benchmark 与 handoff 评测：evaluation、data | evaluation | benchmark | test_benchmark.py；机器可读报告和基线比较 |
| F30 | 安装、配置分层、运行位置与诊断：core/config.py、setup.py、runtime.py、doctor.py | core | init/repo/version/capabilities/doctor；设置 | test_config.py、test_setup.py、test_runtime.py、test_runtime_alignment.py |
| F31 | SQLite 台账、快照、备份/升级与缓存/工作区回收：storage | storage | state/storage；诊断 | test_store.py、test_storage.py、test_state_upgrade.py、test_workspace_storage.py；双库备份恢复 |
| F32 | CLI JSON envelope 和版本化响应：cli.py、core/api_contract.py | core、cli | gitport；--json-envelope | test_cli.py、test_api_contract.py；完整命令集对照 |
| F33 | 固定工作区 MCP 七类工具、配置预览与权限边界：integrations/mcp.py、mcp_config.py | integrations | MCP STDIO；集成配置 | test_mcp_bridge.py、test_integrations.py；不暴露发布/合并 |
| F34 | 四类插件技能、导出/诊断/安装预览、指令片段计划应用回退：plugins、integrations/clients.py | plugins、integrations | plugin、integration；集成配置 | test_plugin_bundle.py、test_plugin_diagnostics.py、test_integrations.py |
| F35 | A2A 1.0 限定项目理解报告与持久操作：integrations/a2a | integrations | a2a serve；A2A 客户端 | test_a2a.py；本机绑定、独立令牌、无流式/推送能力冒充 |
| F36 | FastAPI/OpenAPI、会话、同源与项目隔离：web/api、web/server.py、web/workbench.py | web | HTTP 工作台 | test_workbench*.py、test_local_http.py、test_api_contract.py；拒绝任意路径/执行 |
| F37 | React 路由、Query 状态、类型与资源完整性：frontend、hatch_build.py | frontend | 全部工作台页面 | 前端测试、test_frontend_build.py、test_package_layout.py；浏览器实际闭环 |
| F38 | 精确工作流修改审批：core/config.py、workflows/policy.py | core、workflows | trusted workflow grants | test_workflow_grants.py；绑定 repository/Issue/base/path/content |
| F39 | 发行版本、wheel/sdist、内置前端和 runner 数据：pyproject.toml、hatch_build.py、scripts/check_release.py | packaging | 安装包、v0.1.0 Release | test_release_check.py、test_runner_image.py、test_package_layout.py；干净安装与 tag 对应 |

## 已有能力的边界

- 代码理解主要覆盖 Python 静态结构、项目清单与文档，不宣称通用语言或运行时分析。
- Codex CLI/SDK 是当前内置 Harness；Claude Code、Copilot 的文件/MCP 接续不等于新增托管 Harness。
- MCP 有持久 operation，但尚无标准 MCP Tasks 扩展；不提供 GitHub 发布和合并工具。
- A2A 仅提供限定的项目理解报告，无流式、推送或自治代码交付。
- 工作台是本地单机入口，默认仅绑定 loopback；线上状态通过显式同步形成缓存。
- 治理 RFC、无人值守自治、新 Harness 和加密导出规划不计为现有已实现能力。

## v0.1 新交付与最终验收

| 编号 | 要求 | 验收证据 | 状态 |
| --- | --- | --- | --- |
| N01 | 独立 GitPort 命名、配置、状态、发行包和兼容说明 | 干净环境安装、旧数据未变化、命名扫描 | 本地验收通过 |
| N02 | 中文统一前端与响应式导航 | 桌面/窄屏截图、键盘操作、真实 API 交互 | 10 个浏览器流程通过 |
| N03 | 用量统计视图复用现有账本 | 有记录/缺记录/无定价/跨项目测试 | 本地 API 与浏览器验收通过 |
| N04 | 集成配置视图复用现有配置预览和能力查询 | 三客户端预览、未关联状态、插件诊断 CLI 入口 | 本地 API 与浏览器验收通过；未宣称实际客户端执行 |
| N05 | 全量回归、契约、生产构建和关键 E2E | 原始日志、快照摘要与报告随 CI/Release 归档 | 本地通过；最终提交复验由发布门禁与 CI 执行 |
| N06 | GitHub PR、CI、v0.1.0 tag/Release 和安装包 | 远端当前状态及制品摘要 | 待交付 |

每项的“已实现”和“已验证”分开记录；任何未验收条目都阻止将本 Goal 标记完成。
