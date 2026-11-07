import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App } from "./app";
import { ProjectsPage } from "./pages/projects";
import { TasksPage } from "./pages/tasks";

const mocks = vi.hoisted(() => ({
  fixtures: {} as Record<string, unknown>,
  errors: {} as Record<string, Error>,
  command: vi.fn(),
  refetch: vi.fn(),
}));
vi.mock("./api/client", () => ({
  command: mocks.command,
  read: vi.fn(),
  useRead: (name: string, _params?: unknown, enabled = true) => ({
    data: enabled && !mocks.errors[name] ? mocks.fixtures[name] : undefined,
    isPending: false,
    isFetching: false,
    error: enabled ? mocks.errors[name] || null : null,
    refetch: mocks.refetch,
  }),
}));
function show(path: string, app = false) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        {app ? (
          <App connected />
        ) : (
          <Routes>
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId/tasks" element={<TasksPage />} />
            <Route path="/review" element={<TasksPage review />} />
            <Route
              path="/projects/:projectId/review"
              element={<TasksPage review />}
            />
          </Routes>
        )}
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  mocks.command.mockReset();
  mocks.refetch.mockReset();
  mocks.errors = {};
  mocks.fixtures = {
    session: { capabilities: ["read_local", "manage_local"] },
    projects: {
      omitted: 0,
      projects: [
        {
          id: "one",
          name: "GitPort",
          repository: "betterkite/GitPort",
          purpose: "maintain",
          workspace_count: 2,
          missing_workspaces: 0,
          policy: { mode: "maintainer", task_access: true },
        },
        {
          id: "two",
          name: "Reference",
          repository: "upstream/reference",
          purpose: "watch",
          workspace_count: 0,
          missing_workspaces: 0,
          policy: { mode: "unconfigured", task_access: false },
        },
      ],
    },
    tasks: {
      omitted: 0,
      tasks: [
        { id: "run-a", status: "running" },
        { id: "run-b", status: "failed" },
      ],
      work_items: [
        {
          id: "work-a",
          title: "保留协议兼容",
          issue_number: 1,
          attempts: [
            {
              id: "run-a",
              status: "running",
              stage: "external",
              updated_at: "2026-11-06T10:00:00Z",
            },
          ],
        },
        {
          id: "work-b",
          title: "更新前端",
          issue_number: 2,
          attempts: [
            {
              id: "run-b",
              status: "failed",
              stage: "verification",
              updated_at: "2026-11-06T10:00:00Z",
            },
          ],
        },
      ],
    },
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("workspace navigation and scoped filtering", () => {
  it("restores the project query from its URL and combines it with purpose", () => {
    show("/projects?q=gitport");
    expect(screen.getByLabelText("查找项目").getAttribute("value")).toBe(
      "gitport",
    );
    expect(screen.getByRole("heading", { name: "GitPort" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Reference" })).toBeNull();
    fireEvent.change(screen.getByLabelText("按项目用途筛选"), {
      target: { value: "watch" },
    });
    expect(screen.getByText("没有匹配的项目")).toBeTruthy();
    fireEvent.click(screen.getByText("清除筛选"));
    expect(screen.getByRole("heading", { name: "Reference" })).toBeTruthy();
    expect(mocks.command).not.toHaveBeenCalled();
  });
  it("filters grouped attempts without treating a failed attempt as a failed work item", () => {
    show("/projects/one/tasks?q=更新");
    expect(screen.getByRole("heading", { name: "更新前端" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "保留协议兼容" })).toBeNull();
    fireEvent.change(screen.getByLabelText("按任务状态筛选"), {
      target: { value: "running" },
    });
    expect(screen.getByText("没有匹配的任务")).toBeTruthy();
    fireEvent.click(screen.getByText("清除筛选"));
    expect(screen.getByRole("heading", { name: "保留协议兼容" })).toBeTruthy();
  });
  it("keeps the evidence entry on review routes after selecting a project", () => {
    show("/review");
    expect(screen.getByRole("heading", { name: "验证与审阅" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /外部 Agent/ }).getAttribute("href"),
    ).toBe("/projects/one/tasks/run-a/review");
  });
  it("supports keyboard search and closes mobile navigation with Escape", () => {
    show("/projects", true);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(screen.getByLabelText("搜索项目"));
    const menu = screen.getByRole("button", { name: "展开导航" });
    fireEvent.click(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menu);
    const navigation = screen.getByRole("navigation", { name: "主导航" });
    expect(
      within(navigation)
        .getByRole("link", { name: "验证与审阅" })
        .getAttribute("href"),
    ).toBe("/review");
  });
  it("hides workflow controls when the session is expired", () => {
    mocks.errors.session = new Error("session expired");
    show("/imports", true);
    expect(screen.getByText(/本机会话连接失败/)).toBeTruthy();
    expect(screen.queryByLabelText("仓库链接")).toBeNull();
    expect(mocks.command).not.toHaveBeenCalled();
  });
  it("keeps project read failures distinct from an empty workspace and offers retry", () => {
    mocks.errors.projects = new Error("无法读取项目");
    show("/projects");
    expect(screen.queryByText("从一个项目开始")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "重新读取" }));
    expect(mocks.refetch).toHaveBeenCalledOnce();
  });
});
