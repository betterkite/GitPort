import { useRead } from "../api/client";
import {
  Badge,
  Command,
  Detail,
  Empty,
  Notice,
  ReadState,
} from "../components";
import { ReadProjectPicker, useReadProject } from "./read-project";

export function IntegrationsPage() {
  const selection = useReadProject();
  const { project, params, setParams } = selection;
  const workspaces = project?.workspaces || [];
  const binding = params.get("workspace") || workspaces[0]?.id || "";
  const client = params.get("client") || "codex";
  const query = useRead(
    "integrations",
    { project_id: project?.id || "", binding_id: binding, client },
    Boolean(project?.policy.task_access && binding),
  );
  const data = query.data;
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set("project", project!.id);
    next.set(key, value);
    setParams(next);
  };
  return (
    <>
      <header className="page-heading">
        <span className="eyebrow">INTEGRATIONS / 集成</span>
        <h1>集成配置</h1>
        <p>为当前工作区预览客户端接入配置，核对已安装的指引与协议能力。</p>
      </header>
      <ReadProjectPicker selection={selection} />
      {project?.policy.task_access && (
        <>
          {!workspaces.length ? (
            <Empty title="尚无关联工作区">
              请先在项目空间关联一个本地工作区。
            </Empty>
          ) : (
            <>
              <div className="toolbar integration-selectors">
                <label className="field">
                  工作区
                  <select
                    aria-label="工作区"
                    value={binding}
                    onChange={(e) => update("workspace", e.target.value)}
                  >
                    {!workspaces.some((w) => w.id === binding) && (
                      <option value={binding}>所选工作区不可用</option>
                    )}
                    {workspaces.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.root}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  客户端
                  <select
                    aria-label="客户端"
                    value={client}
                    onChange={(e) => update("client", e.target.value)}
                  >
                    <option value="codex">Codex</option>
                    <option value="claude-code">Claude Code</option>
                    <option value="copilot-vscode">Copilot / VS Code</option>
                  </select>
                </label>
              </div>
              <ReadState query={query} />
              {data && (
                <>
                  <section className="panel">
                    <div className="section-heading">
                      <h2>MCP 配置预览</h2>
                      <Badge
                        value={
                          data.mcp.dependency_available
                            ? "服务依赖已安装"
                            : "需要安装 MCP 依赖"
                        }
                        tone={data.mcp.dependency_available ? "good" : "warn"}
                      />
                    </div>
                    <p className="muted">范围：{data.workspace}</p>
                    <Notice>
                      此预览尚未写入客户端配置，也未验证客户端连接。请将配置保存到当前客户端的用户设置中。
                    </Notice>
                    <Command value={data.mcp.fragment} />
                    <p>
                      配置格式：{data.mcp.format.toUpperCase()} · 支持{" "}
                      {data.mcp.tools.length} 个工具
                    </p>
                    <Detail title="查看工具列表与配置依据" value={data.mcp} />
                    <Command value={data.commands.mcp} />
                  </section>
                  <section className="panel">
                    <h2>工作区指引</h2>
                    <p>
                      {data.instructions.clients.length
                        ? `已管理的客户端：${data.instructions.clients.join("、")}`
                        : "尚未安装客户端指引片段。"}
                    </p>
                    <div className="actions">
                      {Object.entries(data.instructions.health).map(
                        ([name, health]) => (
                          <Badge
                            key={name}
                            value={`${name} · ${health === "ok" ? "内容一致" : "内容已变化"}`}
                            tone={health === "ok" ? "good" : "warn"}
                          />
                        ),
                      )}
                    </div>
                    {data.instructions.pending_plan && (
                      <Notice>存在未完成的指引变更，请先通过 CLI 恢复。</Notice>
                    )}
                    <p>在终端预览安装计划，审阅后按计划摘要执行。</p>
                    <Command value={data.commands.plan} />
                    <Detail
                      title="查看指引来源和健康状态"
                      value={data.instructions}
                    />
                  </section>
                  <section className="panel">
                    <h2>Skills 与插件包</h2>
                    <p>
                      插件包含项目理解、任务接续、变更验证和 PR
                      跟进技能。以下命令预览导出文件与工作区绑定，导出需使用返回的计划摘要。
                    </p>
                    <Command value={data.commands.plugin_plan} />
                  </section>
                  <section className="panel">
                    <div className="section-heading">
                      <h2>A2A 项目报告</h2>
                      <Badge
                        value={
                          data.a2a.dependency_available
                            ? "服务依赖已安装"
                            : "需要安装 A2A 依赖"
                        }
                      />
                    </div>
                    <p>
                      提供绑定工作区的项目理解报告；当前不支持流式响应和推送通知。启动需要独立的本地令牌文件。
                    </p>
                    <Command value={data.commands.a2a_help} />
                    <Detail title="查看当前协议能力" value={data.a2a} />
                  </section>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
