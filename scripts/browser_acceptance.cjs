/* Offline browser acceptance against the real loopback service and SQLite state. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { createInterface } = require("node:readline");
const { chromium } = require("playwright");

const artifacts = "/artifacts";
assert.notEqual(process.getuid(), 0, "browser checks require a non-root user");
for (const name of ["GH_TOKEN", "GITHUB_TOKEN", "SSH_AUTH_SOCK"])
  assert.ok(!process.env[name], "credentials must not enter browser checks");
fs.mkdirSync(path.join(artifacts, "screenshots"), { recursive: true });
const service = spawn(
  "/workspace/.venv/bin/python",
  ["scripts/browser_fixture.py"],
  {
    cwd: "/workspace",
    stdio: ["ignore", "pipe", "pipe"],
  },
);
let serviceErrors = "";
service.stderr.on("data", (chunk) => {
  serviceErrors += chunk.toString();
});
const lines = createInterface({ input: service.stdout });
const checks = [];
let browser;
let failure;
let activePage;
let browserVersion = "";
const source = spawnSync(
  "/workspace/.venv/bin/python",
  [
    "-c",
    "from pathlib import Path; import runpy; print(runpy.run_path('scripts/verify_distribution.py')['source_digest'](Path.cwd()))",
  ],
  { cwd: "/workspace", encoding: "utf8" },
);
assert.equal(source.status, 0, "source identity must be available");
const sourceDigest = source.stdout.trim();

async function step(name, action) {
  const start = Date.now();
  await action();
  checks.push({ name, passed: true, milliseconds: Date.now() - start });
  console.log("passed:", name);
}
async function visible(locator) {
  await locator.waitFor({ state: "visible", timeout: 20000 });
}
async function screenshot(page, name) {
  await page.screenshot({
    path: path.join(artifacts, "screenshots", name + ".png"),
  });
}
async function main() {
  const state = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("fixture did not start: " + serviceErrors)),
      30000,
    );
    lines.once("line", (line) => {
      clearTimeout(timer);
      try {
        resolve(JSON.parse(line));
      } catch (error) {
        reject(error);
      }
    });
    service.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error("fixture exited " + code + ": " + serviceErrors));
    });
  });
  browser = await chromium.launch({ headless: true });
  browserVersion = browser.version();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    locale: "zh-CN",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  activePage = page;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const origin = new URL(state.url).origin;
  await step("session and overview", async () => {
    await page.goto(state.url);
    await visible(page.getByRole("heading", { name: "工作总览" }));
    await visible(page.getByText("本地已连接", { exact: true }));
    await visible(page.locator(".stats"));
    await screenshot(page, "overview-desktop");
  });
  await step("project filters and direct-page reload", async () => {
    await page.goto(origin + "/projects");
    await visible(page.getByRole("heading", { name: "项目空间" }));
    await visible(page.locator(".project-card"));
    await screenshot(page, "projects-desktop");
    await page.getByLabel("查找项目").fill("no-such-project");
    await visible(page.getByText("没有匹配的项目", { exact: true }));
    await page.reload();
    assert.equal(
      await page.getByLabel("查找项目").inputValue(),
      "no-such-project",
    );
    await page.getByRole("button", { name: "清除筛选" }).click();
    await visible(page.locator(".project-card"));
  });
  await step("scan preview, durable operation and code evidence", async () => {
    await page.goto(origin + "/projects/" + state.project_id);
    await page.getByRole("button", { name: "预览扫描范围" }).click();
    await page.getByRole("button", { name: "确认扫描工作区" }).click();
    await visible(page.getByText("已完成", { exact: true }).first());
    await page.reload();
    await visible(page.getByText("已完成", { exact: true }).first());
    await page.getByRole("link", { name: "查看工作区导览" }).click();
    await visible(page.getByText("当前有效", { exact: true }));
    await page.getByRole("button", { name: "查看代码依据" }).first().click();
    await visible(page.locator(".evidence pre").first());
    await screenshot(page, "code-guide-desktop");
  });
  await step(
    "task handoff write, explicit acknowledgement and persistence",
    async () => {
      await page.goto(
        origin + `/projects/${state.project_id}/tasks/${state.run_id}`,
      );
      await visible(
        page.getByRole("heading", { name: "开发任务", exact: true }),
      );
      await page.getByRole("button", { name: "生成并保存接续包" }).click();
      await visible(page.getByText(/尚未确认客户端接收/));
      await page.getByRole("button", { name: "我已将此包交给客户端" }).click();
      await visible(page.getByText(/使用人已确认交给客户端/));
      await page.reload();
      await visible(page.getByText(/使用人已确认交给客户端/));
      await screenshot(page, "task-desktop");
    },
  );
  await step("review and GitHub entry deep links", async () => {
    await page.goto(origin + `/projects/${state.project_id}/review`);
    await visible(
      page.getByRole("heading", { name: "验证与审阅", exact: true }),
    );
    await page.goto(origin + "/github");
    await visible(
      page.getByRole("heading", { name: "GitHub 维护", exact: true }),
    );
    await visible(page.locator(".project-card"));
  });
  await step(
    "usage filters persist and unknown cost stays explicit",
    async () => {
      await page.goto(origin + "/usage?project=" + state.project_id);
      await visible(
        page.getByRole("heading", { name: "用量与成本", exact: true }),
      );
      await visible(page.getByText("费用未知的执行", { exact: true }));
      await visible(page.getByText(/未配置价格/));
      await screenshot(page, "usage-desktop");
      await page.getByLabel("Issue 编号").fill("999");
      await page.getByRole("button", { name: "应用筛选" }).click();
      await visible(
        page.getByText("没有符合筛选条件的用量记录", { exact: true }),
      );
      await page.reload();
      assert.equal(await page.getByLabel("Issue 编号").inputValue(), "999");
      await page
        .getByRole("button", { name: "外部客户端记录", exact: true })
        .click();
      await visible(page.getByText("尚无外部客户端用量", { exact: true }));
    },
  );
  await step(
    "integration preview changes client without writing settings",
    async () => {
      await page.goto(origin + "/integrations?project=" + state.project_id);
      await visible(
        page.getByRole("heading", { name: "集成配置", exact: true }),
      );
      await visible(
        page
          .locator(".command code")
          .filter({ hasText: "[mcp_servers.gitport]" }),
      );
      await page
        .getByLabel("客户端", { exact: true })
        .selectOption("claude-code");
      await visible(
        page.locator(".command code").filter({ hasText: "mcpServers" }),
      );
      await page.reload();
      assert.equal(
        await page.getByLabel("客户端", { exact: true }).inputValue(),
        "claude-code",
      );
      await visible(
        page.locator(".command code").filter({ hasText: "mcpServers" }),
      );
      assert.equal(
        fs.existsSync(path.join(state.workspace, ".agents/gitport-context.md")),
        false,
      );
      assert.equal(
        fs.existsSync(path.join(state.workspace, "CLAUDE.md")),
        false,
      );
      await screenshot(page, "integrations-desktop");
    },
  );
  await step(
    "mobile navigation, keyboard and no horizontal overflow",
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(origin + "/projects");
      await visible(page.locator(".project-card"));
      await page.getByRole("button", { name: "展开导航" }).click();
      await visible(page.getByRole("navigation", { name: "主导航" }));
      await page.keyboard.press("Escape");
      assert.equal(
        await page
          .getByRole("button", { name: "展开导航" })
          .getAttribute("aria-expanded"),
        "false",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      );
      await screenshot(page, "projects-mobile");
      await page.keyboard.press("Control+k");
      assert.equal(
        await page
          .getByLabel("搜索项目")
          .evaluate((element) => document.activeElement === element),
        true,
      );
    },
  );
  await step(
    "changed source is shown as stale without an implicit scan",
    async () => {
      fs.appendFileSync(
        path.join(state.workspace, "app.py"),
        "\n# changed during acceptance\n",
      );
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(origin + "/projects/" + state.project_id);
      await visible(page.getByText("已过期", { exact: true }));
      await screenshot(page, "stale-evidence");
    },
  );
  await step("read-only session keeps mutation controls disabled", async () => {
    const readOnly = await browser.newContext({
      viewport: { width: 1200, height: 900 },
      locale: "zh-CN",
    });
    const view = await readOnly.newPage();
    await view.goto(state.read_only_url);
    await visible(view.getByText("只读会话", { exact: true }));
    await view.goto(new URL(state.read_only_url).origin + "/imports");
    await visible(view.getByText(/当前会话仅允许读取/));
    assert.equal(
      await view
        .getByRole("button", { name: "识别项目", exact: true })
        .isDisabled(),
      true,
    );
    await screenshot(view, "read-only-import");
    await readOnly.close();
  });
  assert.deepEqual(errors, [], "browser runtime errors");
  await context.close();
}

main()
  .catch((error) => {
    failure = String(error.stack || error);
    console.error(failure);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (failure && activePage && !activePage.isClosed()) {
      try {
        await screenshot(activePage, "failure");
      } catch {
        /* preserve the primary failure */
      }
    }
    if (browser) await browser.close();
    service.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => service.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 10000)),
    ]);
    if (service.exitCode === null) service.kill("SIGKILL");
    lines.close();
    fs.writeFileSync(
      path.join(artifacts, "browser-verification.json"),
      JSON.stringify(
        {
          passed: !failure,
          source_tree_digest: sourceDigest,
          browser_version: browserVersion,
          frontend_inputs_digest: JSON.parse(
            fs.readFileSync("/workspace/frontend/dist/assets.json", "utf8"),
          ).inputs_digest,
          checks,
          failure,
          service_errors: serviceErrors,
          boundary:
            "Real loopback HTTP, SQLite and local operations. Initial GitHub Issue facts are regression fixtures; no GitHub credentials or network are used.",
          limits: [
            "Does not verify authenticated GitHub import or a real coding client.",
          ],
          public_write: false,
        },
        null,
        2,
      ) + "\n",
    );
  });
