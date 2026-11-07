import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useRead } from "./api/client";
import { Badge, Command, Empty, Notice, ReadState } from "./components";
import { Icon, type IconName } from "./icons";
import { OverviewPage } from "./pages/overview";
import { ProjectPage, ProjectsPage } from "./pages/projects";
import { TasksPage } from "./pages/tasks";
import { GitHubPage, OperationsPage } from "./pages/github";
import { ImportPage } from "./pages/imports";
import { SettingsPage } from "./pages/settings";
import { UsagePage } from "./pages/usage";
import { IntegrationsPage } from "./pages/integrations";

class PageBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Notice>
        页面暂不可用。
        <button onClick={() => this.setState({ failed: false })}>
          重新打开页面
        </button>
        <Link to="/settings">查看诊断</Link>
      </Notice>
    ) : (
      this.props.children
    );
  }
}

const navigation: { path: string; label: string; icon: IconName }[] = [
  { path: "/", label: "工作总览", icon: "overview" },
  { path: "/projects", label: "项目空间", icon: "projects" },
  { path: "/tasks", label: "开发任务", icon: "tasks" },
  { path: "/review", label: "验证与审阅", icon: "shield" },
  { path: "/github", label: "GitHub 维护", icon: "github" },
  { path: "/operations", label: "操作队列", icon: "queue" },
  { path: "/usage", label: "用量与成本", icon: "chart" },
  { path: "/integrations", label: "集成配置", icon: "plug" },
];

function sectionFor(path: string) {
  if (path.endsWith("/review")) return "/review";
  if (path.includes("/github")) return "/github";
  if (path.includes("/tasks")) return "/tasks";
  if (path.startsWith("/imports")) return "/projects";
  return (
    navigation.find((item) => item.path !== "/" && path.startsWith(item.path))
      ?.path || path
  );
}

function GitHubProjectsPage() {
  const query = useRead("projects");
  return (
    <>
      <header className="page-heading">
        <span className="eyebrow">GITHUB / 维护</span>
        <h1>GitHub 维护</h1>
        <p>选择项目，查看 Issue、PR 和 CI 的最近观测。</p>
      </header>
      <ReadState query={query} />
      <div className="project-grid">
        {query.data?.projects.map((project) => (
          <Link
            className="project-card"
            key={project.id}
            to={`/projects/${project.id}/github`}
          >
            <span className="project-emblem">
              <Icon name="github" size={24} />
            </span>
            <h2>{project.name}</h2>
            <p>{project.repository}</p>
            <span className="card-link">
              进入维护空间 <Icon name="arrow" />
            </span>
          </Link>
        ))}
      </div>
      {query.data && !query.data.projects.length && (
        <Empty title="先添加一个项目">
          <Link className="button primary" to="/imports">
            导入项目
          </Link>
        </Empty>
      )}
      {!!query.data?.omitted && (
        <Notice>
          另有 {query.data.omitted} 个项目未展示，可通过 CLI 查询。
        </Notice>
      )}
    </>
  );
}

export function App({ connected }: { connected: boolean }) {
  const cache = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const session = useRead("session", {}, connected);
  const projects = useRead("projects", {}, connected && Boolean(session.data));
  const section = sectionFor(location.pathname);
  const title =
    navigation.find((item) => item.path === section)?.label ||
    (section === "/settings" ? "设置与诊断" : "工作空间");
  useEffect(() => {
    document.title = `${title} · GitPort`;
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [title]);
  return (
    <div
      className="shell"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <a className="skip" href="#content">
        跳到主要内容
      </a>
      <aside
        className={`sidebar ${menuOpen ? "is-open" : ""}`}
        aria-label="工作空间导航"
      >
        <div className="brand-row">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark">
              <Icon name="branch" size={24} />
            </span>
            <div>
              GitPort<small>项目与开发工作台</small>
            </div>
          </Link>
          <button
            ref={menuButton}
            className="mobile-menu icon-button"
            aria-label={menuOpen ? "收起导航" : "展开导航"}
            aria-expanded={menuOpen}
            aria-controls="sidebar-content"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
        <div className="sidebar-body" id="sidebar-content">
          <p className="nav-caption">工作空间</p>
          <nav className="primary-nav" aria-label="主导航">
            {navigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={section === item.path ? "page" : undefined}
                className={section === item.path ? "selected" : ""}
                onClick={() => setMenuOpen(false)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
                {item.path === "/projects" && projects.data && (
                  <span className="nav-count">
                    {projects.data.projects.length}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="sidebar-projects">
            <div className="section-heading">
              <p className="nav-caption">最近项目</p>
              <Link to="/imports" aria-label="导入新项目">
                <Icon name="plus" size={16} />
              </Link>
            </div>
            {projects.data?.projects.slice(0, 5).map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="project-dot" />
                <div>
                  {project.name}
                  <small>{project.repository}</small>
                </div>
              </Link>
            ))}
            {projects.data && !projects.data.projects.length && (
              <p className="sidebar-empty">导入项目后，在这里快速访问。</p>
            )}
            {projects.error && (
              <Link to="/projects">项目暂不可用，前往重试</Link>
            )}
          </div>
          <div className="sidebar-bottom">
            <NavLink
              className={
                section === "/settings"
                  ? "settings-link selected"
                  : "settings-link"
              }
              to="/settings"
              onClick={() => setMenuOpen(false)}
            >
              <Icon name="settings" />
              设置与诊断
            </NavLink>
            <div className="local-note">
              <Icon name="shield" />
              <div>
                本地工作空间<small>项目上下文保存在你的本机</small>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <span>工作空间</span>
            <span aria-hidden="true">/</span>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <form
              className="workspace-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                navigate(`/projects?q=${encodeURIComponent(search)}`);
              }}
            >
              <Icon name="search" size={16} />
              <input
                ref={searchInput}
                aria-label="搜索项目"
                placeholder="搜索项目…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </form>
            <Badge
              value={
                session.error
                  ? "会话已失效"
                  : !connected
                    ? "等待连接"
                    : !session.data
                      ? "正在连接"
                      : session.data.capabilities.includes("manage_local")
                        ? "本地已连接"
                        : "只读会话"
              }
              tone={session.error ? "warn" : session.data ? "good" : ""}
            />
            <button
              className="icon-button"
              aria-label="重新读取本地数据"
              title="重新读取本地数据"
              onClick={() => cache.invalidateQueries()}
            >
              <Icon name="refresh" size={17} />
            </button>
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          {!connected ? (
            <Empty title="连接你的本地工作空间">
              使用终端打印的完整会话链接打开 GitPort。
              <Command value="gitport web" />
            </Empty>
          ) : session.error ? (
            <Notice>
              本机会话连接失败：{session.error.message}
              <Command value="gitport web" />
            </Notice>
          ) : !session.data ? (
            <ReadState query={session} />
          ) : (
            <PageBoundary key={location.pathname}>
              <Routes>
                <Route path="/" element={<OverviewPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/imports" element={<ImportPage />} />
                <Route path="/imports/:importId" element={<ImportPage />} />
                <Route path="/projects/:projectId" element={<ProjectPage />} />
                <Route
                  path="/projects/:projectId/workspaces/:workspaceId"
                  element={<ProjectPage />}
                />
                <Route
                  path="/projects/:projectId/tasks"
                  element={<TasksPage />}
                />
                <Route
                  path="/projects/:projectId/tasks/:runId"
                  element={<TasksPage />}
                />
                <Route
                  path="/projects/:projectId/tasks/:runId/review"
                  element={<TasksPage review />}
                />
                <Route
                  path="/projects/:projectId/github"
                  element={<GitHubPage />}
                />
                <Route
                  path="/projects/:projectId/review"
                  element={<TasksPage review />}
                />
                <Route path="/github" element={<GitHubProjectsPage />} />
                <Route path="/operations" element={<OperationsPage />} />
                <Route
                  path="/operations/:operationId"
                  element={<OperationsPage />}
                />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/review" element={<TasksPage review />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/usage" element={<UsagePage />} />
                <Route path="/integrations" element={<IntegrationsPage />} />
                <Route
                  path="*"
                  element={
                    <Empty title="没有这个页面">
                      <Link to="/">返回总览</Link>
                    </Empty>
                  }
                />
              </Routes>
            </PageBoundary>
          )}
        </main>
        <footer className="workspace-footer">
          <span>GitPort · 本地开发工作台</span>
          <span>数据以各页面的来源时间为准</span>
        </footer>
      </div>
    </div>
  );
}
