// M01.F04.I01 fnTest — useBackendMenus 动态菜单下发（GET /api/auth/menus）。
//
// 2026-08-25 起（ADR-0009）菜单数据源从 saas /api/saas/me/menus 切到 lab
// 后端 /api/auth/menus（orval authGetMenus；springboot 侧 saas 快照缓存 →
// miss 503，2026-08-27 起 demo 兜底删除）。镜像 react backend-menus.dom.test.tsx 三条链路：
//   1. 拉取成功 → 契约 MenuNode 适配为本地渲染树 → AppShell 平铺渲染
//   2. 请求失败 → 抛错上抛（不静默回退静态 FALLBACK_NAV；demo 兜底删除语义对齐）
//   3. hook 确实走 /api/auth/menus 端点（防回退到旧 saas 路径）
// axios 在 orval 生成层被 vi.mock 拦截（appShellLogout.dom.test 同款队列模式）。

import { describe, beforeEach, expect, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { fnTest } from "../../fn";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia, getActivePinia } from "pinia";
import AppShell from "@/components/app/AppShell.vue";
import { __testActions, __testReset } from "@/state/auth";

// -- axios mock：可编程响应队列 ----------------------------------------------------

type MockResponse = { status: number; data: unknown };
const queue: MockResponse[] = [];
const calls: { method: string; url: string; acceptLanguage?: unknown }[] = [];

vi.mock("axios", () => ({
  default: {
    isAxiosError: (e: unknown) => e instanceof Error && "response" in (e as object),
    get: async (url: string, config?: { headers?: Record<string, unknown> }) => {
      calls.push({
        method: "GET",
        url,
        acceptLanguage: config?.headers?.["Accept-Language"],
      });
      const r = queue.shift();
      if (!r || r.status >= 400) {
        throw Object.assign(new Error(`HTTP ${r?.status ?? "no-mock"}`), { response: r });
      }
      return { status: r.status, data: r.data };
    },
    // POST 必须放行：toAuthenticated() 走 __testActions.login() → axios.post。
    // 这里记录但不消费队列（login+permissions 在 toAuthenticated 内部 push）。
    post: async (url: string) => {
      calls.push({ method: "POST", url });
      const r = queue.shift();
      if (!r || r.status >= 400) {
        throw Object.assign(new Error(`HTTP ${r?.status ?? "no-mock"}`), { response: r });
      }
      return { status: r.status, data: r.data };
    },
    create: () => {
      throw new Error("menus 测试不应触达 axios.create");
    },
    interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
  },
}));

import { useBackendMenus, type MenuNode } from "@/composables/use-backend-menus";
import { setLocale } from "@/i18n/index";

// -- fixtures：契约形状（shared tsp MenuNode{id,label,path?,icon?,children?}）---

// auth fixtures — AppShell 自从把 useRequireAuth 提升到这里（M01.F04.I03），
// 未登录会被守卫拦到 /login，AppShell 不渲染任何 UI。
// 测试前必须先推 authenticated（axios mock 队列先 push login + permissions），
// 否则 mountShell 会渲染空。镜像 appShellLogout.dom.test.ts toAuthenticated()。
const USER = { id: "u1", username: "admin" };
const TENANT_A = { tenantId: "t-a", code: "ACME", name: "甲公司", roleIds: [] };

async function toAuthenticated(): Promise<void> {
  queue.push(
    { status: 200, data: { token: "t1", refreshToken: "r1", user: USER, tenants: [TENANT_A] } },
    { status: 200, data: { permissions: [] } },
  );
  const resp = await __testActions.login({ username: "admin", password: "x" });
  expect("code" in resp && resp.code ? false : true).toBe(true);
}

const CONTRACT_MENUS = [
  {
    id: "overview",
    label: "总览",
    icon: "LayoutDashboard",
    children: [
      // 「独有菜单X/Y」是本测试独有标签（FALLBACK_NAV 里没有），
      // 用于区分「后端树渲染」与「静态回退渲染」。
      { id: "dashboard", label: "独有菜单X", path: "/dashboard", icon: "Gauge" },
      { id: "reports", label: "独有菜单Y", path: "/report-review" },
    ],
  },
];

/** 挂 AppShell（真 router + 已激活 pinia）。菜单 hook 在 onMounted 拉取。
 *  initial 默认 "/"；传深层路径用于暴露相对 path 解析 bug（见 saas 快照用例）。 */
async function mountShell(initial = "/") {
  const pinia = getActivePinia()!;
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/",
        component: AppShell,
        children: [
          { path: "", component: { template: '<div data-testid="home">业务页</div>' } },
          {
            path: "receipts/:id",
            component: { template: '<div data-testid="receipt-detail">详情</div>' },
          },
        ],
      },
      { path: "/login", component: { template: '<div data-testid="login-page">login</div>' } },
    ],
  });
  router.push(initial);
  await router.isReady();
  const wrapper = mount(AppShell, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return wrapper;
}

beforeEach(() => {
  queue.length = 0;
  calls.length = 0;
  const pinia = createPinia();
  setActivePinia(pinia);
  __testReset();
  localStorage.clear();
  setLocale("zh-CN");
});

describe("M01.F04.I01 useBackendMenus", () => {
  fnTest(
    ["M01.F04.I01"],
    "成功：/api/auth/menus 契约树 → AppShell 分组侧栏渲染（镜像 react）",
    async () => {
      await toAuthenticated();
      queue.push({ status: 200, data: CONTRACT_MENUS });
      const wrapper = await mountShell();

      // 2026-09-23 镜像 react 深色侧栏重设计：分组头「总览」渲染（旧平铺决策
      // 作废），叶子「独有菜单X/Y」照常渲染
      expect(wrapper.text()).toContain("总览");
      expect(wrapper.text()).toContain("独有菜单X");
      expect(wrapper.text()).toContain("独有菜单Y");
      // 端点正确（防回退到旧 saas 路径）
      expect(calls).toContainEqual({ method: "GET", url: "/api/auth/menus" });
      expect(calls.some((c) => c.url.includes("/api/saas/"))).toBe(false);
    },
  );

  fnTest(["M01.F04.I01"], "失败：抛错上抛，AppShell 渲染错误态（demo 兜底删除）", async () => {
    await toAuthenticated();
    queue.push({ status: 500, data: { message: "boom" } });
    const wrapper = await mountShell();

    // 错误态（不再是 FALLBACK_NAV 的「型号维护」等静态叶子）
    expect(wrapper.text()).toContain("菜单加载失败");
    expect(wrapper.text()).toMatch(/HTTP 500/);
    // 静态 FALLBACK_NAV 不应漏出
    expect(wrapper.text()).not.toContain("型号维护");
    // 后端树的叶子不应出现
    expect(wrapper.text()).not.toContain("独有菜单X");
  });

  // 2026-08-27 path 归一化：saas 快照 path 无前导斜杠（"models"），demo 兜底
  // 树 path 带斜杠（"/catalog/models"）。两条数据链都要归一化成 router 真实
  // 路由（"/models"），否则 router-link 相对路径跳转 + 选中态全失效。
  fnTest(["M01.F04.I01"], "saas 快照 path（无斜杠）归一化为绝对路由", async () => {
    await toAuthenticated();
    queue.push({
      status: 200,
      data: [
        {
          id: "grp-biz",
          label: "实验过程管理",
          children: [
            { id: "m-receipts", label: "接样管理", path: "receipts" },
            { id: "m-task", label: "任务安排", path: "task-assignment" },
          ],
        },
      ],
    });
    // 挂在深层路由（/receipts/123）：相对 path "receipts" 在这里会被 router-link
    // 解析成 /receipts/receipts —— 归一化层必须在路由深度下依然产出绝对路径。
    const wrapper = await mountShell("/receipts/123");

    const links = wrapper.findAll("a").filter((a) => a.attributes("href"));
    const hrefs = links.map((a) => a.attributes("href"));
    expect(hrefs).toContain("/receipts");
    expect(hrefs).toContain("/task-assignment");
    // 不允许裸相对 path 漏出（"receipts" 无斜杠 → router-link 相对解析 bug）
    expect(hrefs).not.toContain("receipts");
    expect(hrefs).not.toContain("task-assignment");
    expect(hrefs).not.toContain("/receipts/receipts");
  });

  fnTest(["M01.F04.I01"], "demo 兜底旧 path 别名映射到真实路由", async () => {
    await toAuthenticated();
    queue.push({
      status: 200,
      data: [
        {
          id: "menu-m03",
          label: "试验过程",
          children: [
            { id: "menu-receipts", label: "接样管理", path: "/receipts" },
            { id: "menu-task", label: "任务分配", path: "/receipts?stage=task_assignment" },
          ],
        },
        {
          id: "menu-m04",
          label: "基础数据",
          children: [
            { id: "menu-models", label: "型号维护", path: "/catalog/models" },
            { id: "menu-dashboard", label: "工作台", path: "/dashboard" },
          ],
        },
      ],
    });
    const wrapper = await mountShell();

    const hrefs = wrapper
      .findAll("a")
      .filter((a) => a.attributes("href"))
      .map((a) => a.attributes("href"));
    // /catalog/models → /models（demo 树前缀别名）
    expect(hrefs).toContain("/models");
    // /receipts?stage=task_assignment → /task-assignment（demo 树 query-stage 别名）
    expect(hrefs).toContain("/task-assignment");
    // /dashboard → /（demo 树工作台别名）
    expect(hrefs).toContain("/");
    // 旧 path 不允许漏出到 DOM
    expect(hrefs).not.toContain("/catalog/models");
    expect(hrefs).not.toContain("/receipts?stage=task_assignment");
    expect(hrefs).not.toContain("/dashboard");
  });

  // B 案镜像波（2026-12-29，正典=lab-nextjs menus route Accept-Language 选键，
  // react 仓同批）：非 default locale 请求透传 Accept-Language，后端按首主子
  // 标签选 en 孪生树；默认 zh-CN 不带头（请求形状不变）。
  fnTest(
    ["M01.F04.I01"],
    "en locale：请求携带 Accept-Language: en（后端选 en 孪生树）",
    async () => {
      setLocale("en");
      await toAuthenticated();
      queue.push({ status: 200, data: CONTRACT_MENUS });
      await mountShell();

      const menusCall = calls.find((c) => c.method === "GET" && c.url === "/api/auth/menus");
      expect(menusCall?.acceptLanguage).toBe("en");
    },
  );

  fnTest(
    ["M01.F04.I01"],
    "默认 zh-CN：不带 Accept-Language 头（请求形状不变，默认无头全兼容）",
    async () => {
      await toAuthenticated();
      queue.push({ status: 200, data: CONTRACT_MENUS });
      await mountShell();

      const menusCall = calls.find((c) => c.method === "GET" && c.url === "/api/auth/menus");
      expect(menusCall?.acceptLanguage).toBeUndefined();
    },
  );
});
