import { useRead } from "../api/client";
import { Detail, Empty, Notice, ReadState, when } from "../components";
import { ReadProjectPicker, useReadProject } from "./read-project";

const metricLabels: Record<string, string> = {
  input_tokens: "输入 Token",
  cached_input_tokens: "缓存输入 Token",
  output_tokens: "输出 Token",
  reasoning_output_tokens: "推理输出 Token",
};
const groupLabels = {
  "pull-request": "PR",
  issue: "Issue",
  "work-item": "工作项",
  stage: "阶段",
  harness: "执行适配器",
  model: "模型",
  none: "不分组",
};
const reasonLabels: Record<string, string> = {
  price_not_configured: "未配置价格",
  metrics_missing: "指标不完整",
  inconsistent_metrics: "指标不一致",
};
const amount = (value: number | null | undefined) =>
  value == null ? "未知" : value.toLocaleString("zh-CN");

export function UsagePage() {
  const selection = useReadProject();
  const { params, setParams, project } = selection;
  const external = params.get("source") === "external";
  const filters = Object.fromEntries(
    [
      "issue_number",
      "pull_number",
      "run_stage",
      "harness",
      "model",
      "since",
      "until",
      "group_by",
    ].flatMap((name) => (params.get(name) ? [[name, params.get(name)!]] : [])),
  );
  const enabled = Boolean(project?.policy.task_access);
  const usage = useRead(
    "usage",
    { ...filters, project_id: project?.id || "" },
    enabled && !external,
  );
  const turns = useRead(
    "external-usage",
    {
      project_id: project?.id || "",
      ...(filters.issue_number ? { issue_number: filters.issue_number } : {}),
    },
    enabled && external,
  );
  const summary = usage.data?.summary;
  const externalSummary = turns.data?.summary;
  return (
    <>
      <header className="page-heading">
        <span className="eyebrow">USAGE / 用量</span>
        <h1>用量与成本</h1>
        <p>查看已记录的调用指标、覆盖情况与按配置价格计算的费用估算。</p>
      </header>
      <ReadProjectPicker selection={selection} />
      {enabled && (
        <>
          <div className="tabs" role="group" aria-label="用量来源">
            {[
              ["harness", "任务执行记录"],
              ["external", "外部客户端记录"],
            ].map(([source, label]) => (
              <button
                key={source}
                aria-pressed={external === (source === "external")}
                onClick={() =>
                  setParams({
                    project: project!.id,
                    source,
                    ...(filters.issue_number
                      ? { issue_number: filters.issue_number }
                      : {}),
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
          <form
            className="panel usage-filters"
            key={params.toString()}
            onSubmit={(event) => {
              event.preventDefault();
              const next = new URLSearchParams({
                project: project!.id,
                source: external ? "external" : "harness",
              });
              for (const [key, value] of new FormData(event.currentTarget))
                if (typeof value === "string" && value.trim())
                  next.set(key, value.trim());
              setParams(next);
            }}
          >
            <label className="field">
              Issue 编号
              <input
                name="issue_number"
                type="number"
                min="1"
                max="2147483647"
                defaultValue={filters.issue_number}
                placeholder="全部"
              />
            </label>
            {!external && (
              <>
                <label className="field">
                  PR 编号
                  <input
                    name="pull_number"
                    type="number"
                    min="1"
                    max="2147483647"
                    defaultValue={filters.pull_number}
                    placeholder="全部"
                  />
                </label>
                <label className="field">
                  阶段
                  <select
                    name="run_stage"
                    defaultValue={filters.run_stage || ""}
                  >
                    <option value="">全部</option>
                    <option value="prepare">准备</option>
                    <option value="repair">修复</option>
                    <option value="adopt">迁入</option>
                  </select>
                </label>
                <label className="field">
                  分组
                  <select
                    name="group_by"
                    defaultValue={filters.group_by || "pull-request"}
                  >
                    {Object.entries(groupLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  执行适配器
                  <input
                    name="harness"
                    maxLength={100}
                    defaultValue={filters.harness}
                    placeholder="全部"
                  />
                </label>
                <label className="field">
                  模型
                  <input
                    name="model"
                    maxLength={200}
                    defaultValue={filters.model}
                    placeholder="全部"
                  />
                </label>
                <label className="field">
                  开始日期（UTC）
                  <input
                    name="since"
                    type="date"
                    defaultValue={filters.since}
                  />
                </label>
                <label className="field">
                  结束日期（UTC，含当天）
                  <input
                    name="until"
                    type="date"
                    defaultValue={filters.until}
                  />
                </label>
              </>
            )}
            <div className="actions">
              <button className="primary" type="submit">
                应用筛选
              </button>
              <button
                type="button"
                onClick={() =>
                  setParams({
                    project: project!.id,
                    source: external ? "external" : "harness",
                  })
                }
              >
                清除筛选
              </button>
            </div>
          </form>
          {external ? (
            <>
              <p className="muted">
                仅包含明确选择并采集过的客户端回合，按 Issue
                筛选。刷新页面读取已有快照。
              </p>
              <ReadState query={turns} />
              {externalSummary && (
                <>
                  <div className="stats">
                    <div>
                      <span>已采集回合</span>
                      <strong>{externalSummary.turns}</strong>
                    </div>
                    <div>
                      <span>工作项</span>
                      <strong>{externalSummary.work_items}</strong>
                    </div>
                    <div>
                      <span>费用未知回合</span>
                      <strong>
                        {externalSummary.cost_estimate.unknown_turns}
                      </strong>
                    </div>
                  </div>
                  <div className="stats usage-metrics">
                    {Object.entries(metricLabels).map(([key, label]) => (
                      <div key={key}>
                        <span>{label}</span>
                        <strong>
                          {amount(externalSummary.metrics[key]?.value)}
                        </strong>
                        <small>
                          {externalSummary.metrics[key]?.known_turns ?? 0}{" "}
                          个回合有记录
                        </small>
                      </div>
                    ))}
                  </div>
                  <section className="panel">
                    <h2>费用估算</h2>
                    {Object.entries(
                      externalSummary.cost_estimate.by_currency,
                    ).map(([currency, value]) => (
                      <p key={currency}>
                        {currency} {value}
                      </p>
                    ))}
                    {!Object.keys(externalSummary.cost_estimate.by_currency)
                      .length && <p>暂无可计算的费用。</p>}
                    <p className="muted">
                      最后采集：{when(externalSummary.last_collected_at)}
                    </p>
                  </section>
                  {!externalSummary.turns && (
                    <Empty title="尚无外部客户端用量">
                      在任务命令行入口明确选择客户端回合并采集后，记录会出现在这里。
                    </Empty>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              <ReadState query={usage} />
              {summary && (
                <>
                  <div className="stats">
                    <div>
                      <span>执行次数</span>
                      <strong>{summary.runs}</strong>
                      <small>
                        {summary.ledger_runs} 条台账 · {summary.legacy_runs}{" "}
                        条兼容记录
                      </small>
                    </div>
                    <div>
                      <span>费用未知的执行</span>
                      <strong>{summary.unknown_cost_runs}</strong>
                      <small>不计入已知费用合计</small>
                    </div>
                    <div>
                      <span>已知费用估算</span>
                      <strong className="cost-value">
                        {Object.entries(summary.costs)
                          .map(
                            ([currency, cost]) => `${currency} ${cost.value}`,
                          )
                          .join(" / ") || "未知"}
                      </strong>
                      <small>按货币分别合计</small>
                    </div>
                  </div>
                  <div className="stats usage-metrics">
                    {Object.entries(metricLabels).map(([key, label]) => (
                      <div key={key}>
                        <span>{label}</span>
                        <strong>{amount(summary.metrics[key]?.value)}</strong>
                        <small>
                          {summary.metrics[key]?.known_runs ?? 0} 次有记录 ·{" "}
                          {summary.metrics[key]?.unknown_runs ?? 0} 次未知
                        </small>
                      </div>
                    ))}
                  </div>
                  {!!summary.unknown_cost_runs && (
                    <Notice>
                      {Object.entries(summary.unknown_cost_reasons)
                        .map(
                          ([key, count]) =>
                            `${reasonLabels[key] || key}：${count} 次`,
                        )
                        .join("；")}
                      。价格来自本地配置，估算不代表服务商账单。
                    </Notice>
                  )}
                  {!summary.runs ? (
                    <Empty title="没有符合筛选条件的用量记录">
                      调整筛选，或在任务运行并记录用量后重新读取。
                    </Empty>
                  ) : (
                    <section className="panel">
                      <h2>分组统计</h2>
                      {usage.data!.groups.length ? (
                        <div className="table-scroll">
                          <table>
                            <thead>
                              <tr>
                                <th>分组</th>
                                <th>执行</th>
                                <th>输入 Token</th>
                                <th>输出 Token</th>
                                <th>已知费用</th>
                                <th>费用未知</th>
                              </tr>
                            </thead>
                            <tbody>
                              {usage.data!.groups.map((group) => (
                                <tr key={group.key}>
                                  <td>
                                    {group.key === "unknown"
                                      ? "未知"
                                      : group.key}
                                  </td>
                                  <td>{group.summary.runs}</td>
                                  <td>
                                    {amount(
                                      group.summary.metrics.input_tokens?.value,
                                    )}
                                  </td>
                                  <td>
                                    {amount(
                                      group.summary.metrics.output_tokens
                                        ?.value,
                                    )}
                                  </td>
                                  <td>
                                    {Object.entries(group.summary.costs)
                                      .map(
                                        ([currency, cost]) =>
                                          `${currency} ${cost.value}`,
                                      )
                                      .join(" / ") || "未知"}
                                  </td>
                                  <td>{group.summary.unknown_cost_runs}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p>当前未分组。</p>
                      )}
                      {!!usage.data!.omitted_groups && (
                        <Notice>
                          另有 {usage.data!.omitted_groups}{" "}
                          组未展示；汇总仍包含全部符合条件的记录。请收窄筛选。
                        </Notice>
                      )}
                      <Detail
                        title="上下文预算、接续与指标明细"
                        value={summary}
                      />
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
