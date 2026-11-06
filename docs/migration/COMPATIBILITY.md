# 配置、状态与协议兼容策略

GitPort 由 RepoSteward 提交 `3b676d632fdc6a967bc64c217f0ea370c58a9ce5` 派生。
新产品的 Python 包、发行包、CLI 和默认插件名均为 `gitport`。
这是独立安装，不会替换已有 `reposteward` 可执行文件。

## 本机目录

在普通 POSIX 环境下，新用户配置为 `~/.config/gitport/config.toml`，
状态根目录为 `~/.local/state/gitport`，临时工作区位于 `~/.local/share/gitport/workspaces`。
XDG 覆盖、GitHub host/login 命名空间与 Windows LOCALAPPDATA 规则继续有效。
数据库名为 `gitport.sqlite3` 和 `projects.sqlite3`。初始化不会读取旧用户配置或迁移旧数据库。

项目策略优先查找 `.gitport.toml` / `gitport.toml`，兼容读取旧的
`.reposteward.toml` / `reposteward.toml` / `starfix.toml`。这些仍是低信任项目层，
不能覆盖可信用户层的账号、状态位置、Harness executable、Runner 或审阅策略。
旧项目策略名称兼容不意味着接管 RepoSteward 的用户配置、历史状态或发布授权。

新产品公开写入开关使用 `GITPORT_ENABLE_*`；`REPOSTEWARD_ENABLE_*`
不会自动授权 GitPort。迁移命令前必须显式选择新命令和新开关，原有身份、摘要、
独立调用和审阅门禁照常适用。原基线的 `STARFIX_ENABLE_SUBMIT` 别名继续兼容，
只作用于 submit 的开关判断，不替代身份、验证或审阅门禁；新配置统一使用 GitPort 名称。
默认禁止路径同时保护新旧本机配置与状态目录。

## 接续协议

Context Pack/Bundle 的 v1、v2、v3 和 Checkpoint v1 保留原有严格语义，
历史 schema 资源按原始内容分发。`urn:reposteward:schema:*`、
`reposteward_checkpoint` 和 provenance 的 `generator: reposteward`
属于协议中的稳定值，不按产品品牌替换。

这允许继续核对旧 Bundle 的内容摘要与来源；导入不会改写历史生成者，也不会把旧验证
证据当作新代码的验证。未知字段、未知未来版本、摘要冲突和身份关联错配仍会被拒绝。
GitPort 的产品身份由发行包、CLI、插件元数据和运行诊断表达。

## 已有用户的迁移路径

1. 保留 RepoSteward 原安装与状态，先完成其 `state plan` / 备份与恢复演练。
2. 使用 `gitport init` 创建独立用户配置；按原策略填写账号、验证 profiles、审阅和限额。
   不从仓库内容推断可信权限，也不复制账号凭据到配置。
3. 用 `gitport project link` 关联已有 clone/worktree。已有源码保持原位置，重新扫描获得
   当前代码导览和新运行时证据。
4. 用旧 CLI 导出任务 Bundle，再通过新 CLI 的 `context import` 显式导入。
   旧验证和任务进展保留来源等级，按新工作区快照重新验证。
5. 为 GitPort 单独导出插件、预览并应用客户端配置。旧插件仍绑定旧安装，必须明确停用或保留；
   切换工作目录不等于切换插件作用域。若需要撤回旧指令片段，使用原 RepoSteward 的 revert。

直接复制整个 SQLite 台账不是已验证的一键迁移方式：旧数据库可能含绝对路径、原 Harness
会话和执行回执，不能仅重命名数据库就把它们当作 GitPort 的当前执行状态。
需要保留完整历史时，旧安装作为可查询档案；跨产品迁移能力以功能验收报告记录的实际结果为准。

## 历史文档

原始变更日志保存在 `UPSTREAM_CHANGELOG.md`，上游 Issue/PR 链接仍指向 RepoSteward。
上游客户端试点与治理 RFC 不证明 GitPort 已完成相同实机验证或启用自治能力。
GitPort 自己的发布记录、截图和验证报告必须来自新的实际执行。
