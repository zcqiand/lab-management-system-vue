// 1.C-5 接收端钉——OAuth 回跳 ?backend= 参数落地（2026-12-13 人裁，正典镜像
// lab-nextjs login/page.tsx 接收端：state 校验通过后才落地，防伪造 URL 翻用户
// 后端偏好；无效 key 忽略；基址变化时清残留对新后端重走 SSO）。
//
// mock 面与 loginPageSso.dom.test.ts 同款：axios vi.mock 可编程队列；
// LoginPage 走真 backend-config（localStorage lab.backend.override）。基址应用
// 在 http-client 拦截器（调用时实时读），mock 层不显式——重走断言钉在
// 「覆盖已落地 + authorize 已再发 + callback 未发」。
// 切换器面不挂功能 ID（1.A⑯ 人裁先例：dev 诊断工具）。
import { describe, beforeEach, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia } from "pinia";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import LoginPage from "@/pages/LoginPage.vue";
import { __testReset } from "@/state/auth";

type MockResponse = { status: number; data: unknown };
const queue: MockResponse[] = [];
const calls: { method: string; url: string; body?: unknown }[] = [];

vi.mock("axios", () => ({
  default: {
    isAxiosError: (e: unknown) => e instanceof Error && "response" in (e as object),
    get: async (url: string) => {
      calls.push({ method: "GET", url });
      const r = queue.shift();
      if (!r || r.status >= 400) {
        throw Object.assign(new Error(`HTTP ${r?.status ?? "no-mock"}`), { response: r });
      }
      return { status: r.status, data: r.data };
    },
    post: async (url: string, body?: unknown) => {
      calls.push({ method: "POST", url, body });
      const r = queue.shift();
      if (!r || r.status >= 400) {
        throw Object.assign(new Error(`HTTP ${r?.status ?? "no-mock"}`), { response: r });
      }
      return { status: r.status, data: r.data };
    },
    create: () => {
      throw new Error("backend-param test 不应触达 axios.create");
    },
    interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
  },
}));

const OVERRIDE_KEY = "lab.backend.override";

const USER = { id: "u1", username: "admin" };
const LOGIN_OK = {
  token: "sso-jwt-1",
  refreshToken: "rt-1",
  user: USER,
  tenants: [{ tenantId: "t-a", code: "ACME", name: "甲公司", roleIds: [] }],
};

// jsdom href 赋值拦截（react 姊妹仓同款 Proxy）
function interceptLocationHref(): { assigned: () => string; restore: () => void } {
  const original = window.location;
  let assignedHref = "";
  Object.defineProperty(window, "location", {
    configurable: true,
    get() {
      return new Proxy(original, {
        set(target, prop, value) {
          if (prop === "href") {
            assignedHref = String(value);
            return true;
          }
          return Reflect.set(target, prop, value);
        },
      });
    },
  });
  return {
    assigned: () => assignedHref,
    restore: () =>
      Object.defineProperty(window, "location", { configurable: true, value: original }),
  };
}

/** LoginPage 消费 useRoute/useRouter —— 建真 router 推到目标路径再裸 mount */
async function mountAt(path: string) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/login", component: LoginPage },
      { path: "/", component: { template: '<div data-testid="home">业务页</div>' } },
    ],
  });
  router.push(path);
  await router.isReady();
  return mount(LoginPage, {
    global: {
      plugins: [
        pinia,
        router,
        [
          VueQueryPlugin,
          { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        ],
      ],
    },
    attachTo: document.body,
  });
}

beforeEach(() => {
  queue.length = 0;
  calls.length = 0;
  // __testReset 内部用 auth store——组件外调用须先有 active pinia
  setActivePinia(createPinia());
  __testReset();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/login");
});

describe("OAuth 回跳 backend 参数接收端（state 通过后才落地）", () => {
  it("backend=当前后端（nextjs 默认）→ 不改覆盖，照常换 token", async () => {
    sessionStorage.setItem("lab.sso.state", "s-1");
    queue.push({ status: 200, data: LOGIN_OK });
    const wrapper = await mountAt("/login?code=c-1&state=s-1&backend=nextjs");
    try {
      await vi.waitFor(
        () => {
          expect(calls.some((c) => c.url.includes("/sso/callback"))).toBe(true);
        },
        { timeout: 10_000 },
      );
      // 同值不写覆盖（无谓写入钉）
      expect(localStorage.getItem(OVERRIDE_KEY)).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("backend=aspnetcore（≠当前）→ 落地覆盖 + 重走 authorize，不换旧 code 的 token", async () => {
    sessionStorage.setItem("lab.sso.state", "s-1");
    const loc = interceptLocationHref();
    // 重走 authorize 的响应（authorizeUrl 形状）
    queue.push({ status: 200, data: { authorizeUrl: "http://localhost:5101/oauth/authorize" } });
    const wrapper = await mountAt("/login?code=c-1&state=s-1&backend=aspnetcore");
    try {
      await vi.waitFor(
        () => {
          expect(localStorage.getItem(OVERRIDE_KEY)).toBe("aspnetcore");
        },
        { timeout: 10_000 },
      );
      await vi.waitFor(() => {
        expect(calls.some((c) => c.url.includes("/sso/authorize"))).toBe(true);
      });
      // callback 未发（旧 code 只与旧后端 authorize 配对）
      expect(calls.some((c) => c.url.includes("/sso/callback"))).toBe(false);
    } finally {
      loc.restore();
      wrapper.unmount();
    }
  });

  it("无效 backend key → 忽略，照常换 token", async () => {
    sessionStorage.setItem("lab.sso.state", "s-1");
    queue.push({ status: 200, data: LOGIN_OK });
    const wrapper = await mountAt("/login?code=c-1&state=s-1&backend=no-such-backend");
    try {
      await vi.waitFor(
        () => {
          expect(calls.some((c) => c.url.includes("/sso/callback"))).toBe(true);
        },
        { timeout: 10_000 },
      );
      expect(localStorage.getItem(OVERRIDE_KEY)).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("state 校验失败 → backend 不落地（防伪造 URL 翻用户偏好）", async () => {
    sessionStorage.setItem("lab.sso.state", "s-1");
    const wrapper = await mountAt("/login?code=c-1&state=evil&backend=aspnetcore");
    try {
      await vi.waitFor(
        () => {
          expect(wrapper.find('[data-testid="login-status"]').text()).toContain("state 校验失败");
        },
        { timeout: 10_000 },
      );
      expect(localStorage.getItem(OVERRIDE_KEY)).toBeNull();
      expect(calls.length).toBe(0);
    } finally {
      wrapper.unmount();
    }
  });
});
