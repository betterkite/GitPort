import { Link, useSearchParams } from "react-router-dom";
import { useRead, type Project } from "../api/client";
import { Empty, Notice, ReadState } from "../components";

export function useReadProject() {
  const query = useRead("projects");
  const [params, setParams] = useSearchParams();
  const selected =
    params.get("project") ||
    query.data?.projects.find((p) => p.policy.task_access)?.id ||
    "";
  const project = query.data?.projects.find((p) => p.id === selected);
  return { query, params, setParams, selected, project };
}

export function ReadProjectPicker({
  selection,
}: {
  selection: ReturnType<typeof useReadProject>;
}) {
  const { query, selected, project, setParams } = selection;
  return (
    <>
      <ReadState query={query} />
      {query.data && query.data.projects.length > 0 && (
        <label className="field">
          当前项目
          <select
            value={selected}
            onChange={(e) => setParams({ project: e.target.value })}
          >
            {!project && <option value={selected}>请选择项目</option>}
            {query.data.projects.map((item: Project) => (
              <option key={item.id} value={item.id}>
                {item.repository}
                {item.policy.task_access ? "" : " · 待配置权限"}
              </option>
            ))}
          </select>
        </label>
      )}
      {query.data && !query.data.projects.length && (
        <Empty title="先添加一个项目">
          <Link to="/imports">导入项目</Link>
        </Empty>
      )}
      {query.data && query.data.projects.length > 0 && !project && (
        <Notice>所选项目不可用，请重新选择。</Notice>
      )}
      {project && !project.policy.task_access && (
        <Notice>此项目尚无已启用的仓库策略，请在设置中核对配置。</Notice>
      )}
      {!!query.data?.omitted && (
        <Notice>
          另有 {query.data.omitted} 个项目未展示，可通过 CLI 查询。
        </Notice>
      )}
    </>
  );
}
