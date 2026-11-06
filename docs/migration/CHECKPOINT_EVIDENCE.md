# 检查点容量与来源

GitPort 保留历史 Checkpoint v1 的 128 条 evidence 上限，schema 文件与参考版本一致。
初始 ready/failed 检查点的 `evidence_manifest` 仍按原规范对完整标准化证据列表计算摘要，
完整文件列表和验证结果保留在对应 run details。

发布或记录 PR 反馈需要追加证据时，如果前序检查点已经满额，新的检查点优先保留提交、
PR 身份、失败信号及验证记录，为新事实和 `checkpoint_evidence_manifest` 留出位置。
新摘要的 `digest` 是完整前序检查点的 SHA-256；序列化规则为 UTF-8 JSON、键排序、
无额外分隔空白、保留非 ASCII 字符。`locator` 使用
`run:<run_id>:checkpoints:sha256:<digest>`，指向该 run 的追加式 checkpoints 台账。
前序检查点本身及其已有 manifest 均保留，不能把有界展示当作完整原始证据。

审计时从备份或只读台账选择此 run 的 checkpoints payload，按上述规则重新计算摘要，
匹配 locator 后可恢复前序全部条目及来源链。完整来源依赖本地台账或一致性备份；
只导出最新检查点不会自动嵌入全部历史条目。

当提交已经记录为 submitted 且含同一 PR 身份时，再次 finalization 不追加重复检查点；
远端写入恢复继续由原 publication intent/result 和新鲜事实核对控制。
回归在真实 SQLite 台账验证满容量发布、摘要一致性和重复恢复，并在提交边界确认
重复执行只创建一个 PR、不重复 push。连续反馈更新也保留提交、PR 和失败状态。
