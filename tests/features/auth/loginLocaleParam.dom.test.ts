// LoginPage SSO 回跳 locale 参数接收端 + authorize 发起端 locale 随行
// （2026-12-26 六语镜像波，正典 lab-nextjs login-page-locale-param.dom.test.tsx）。
// saas 登录页语言选择随 OAuth 回跳以 ?locale=<code> 带回；lab 在 state 校验通过后
// 落地 lab.locale（与 ?backend= 同款防伪造姿态：state 不通过不落地）。
// 注意：测试标题不带 M/F/I 字面（fnReporter 正则会误吸作 functional coverage）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia } from "pinia";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import LoginPage from "@/pages/LoginPage.vue";
import { __testReset } from "@/state/auth";
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, setLocale } from "@/i18n";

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
      throw new Error("locale-param test 不应触达 axios.create");
    },
    interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
  },
}));

const USER = { id: "u1", username: "admin" };
const LOGIN_OK = {
  token: "sso-jwt-1",
  refreshToken: "rt-1",
  user: USER,
  tenants: [],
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
  const wrapper = mount(LoginPage, {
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
  await flushPromises();
  return { wrapper, router };
}

beforeEach(() => {
  queue.length = 0;
  calls.length = 0;
  setLocale(DEFAULT_LOCALE);
  setActivePinia(createPinia());
  __testReset();
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = "lab_locale=; max-age=0; path=/";
  document.documentElement.lang = "zh-CN";
  document.body.innerHTML = "";
  window.history.replaceState({}, "", "/login");
});

afterEach(() => {
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = "lab_locale=; max-age=0; path=/";
  document.documentElement.lang = "zh-CN";
  document.body.innerHTML = "";
});

describe("LoginPage SSO locale 参数（六语随行 + 回跳接收）", () => {
  it("回跳 ?locale=en（state 匹配）→ 落地 lab.locale + html lang=en + URL 清参", async () => {
    sessionStorage.setItem("lab.sso.state", "st-1");
    queue.push({ status: 200, data: LOGIN_OK });
    const { wrapper } = await mountAt("/login?code=cd-1&state=st-1&locale=en");
    try {
      await vi.waitFor(() => expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en"));
      await vi.waitFor(() => expect(calls.some((c) => c.url.includes("/sso/callback"))).toBe(true));
      expect(document.documentElement.lang).toBe("en");
      expect(window.location.search).not.toContain("locale=");
    } finally {
      wrapper.unmount();
    }
  });

  it("非法 locale 参数忽略，不写 localStorage", async () => {
    sessionStorage.setItem("lab.sso.state", "st-1");
    queue.push({ status: 200, data: LOGIN_OK });
    const { wrapper } = await mountAt("/login?code=cd-1&state=st-1&locale=bogus");
    try {
      await vi.waitFor(() => expect(calls.some((c) => c.url.includes("/sso/callback"))).toBe(true));
      expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("state 不匹配时 ?locale= 不落地（防伪造 URL 翻语言偏好）", async () => {
    sessionStorage.setItem("lab.sso.state", "st-real");
    const { wrapper } = await mountAt("/login?code=cd-1&state=st-fake&locale=en");
    try {
      await vi.waitFor(() =>
        expect(wrapper.find('[data-testid="login-status"]').text()).toContain("state 校验失败"),
      );
      expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
      expect(calls.length).toBe(0);
    } finally {
      wrapper.unmount();
    }
  });

  it("非默认语言发起 authorize → 跳转 URL 带 ?locale=ja 并保留原参数", async () => {
    setLocale("ja");
    queue.push({
      status: 200,
      data: { authorizeUrl: "http://saas:5101/login?client_id=lab&state=st-1" },
    });
    const loc = interceptLocationHref();
    try {
      const { wrapper } = await mountAt("/login");
      try {
        await vi.waitFor(() => {
          const url = new URL(loc.assigned());
          expect(url.searchParams.get("locale")).toBe("ja");
          expect(url.searchParams.get("client_id")).toBe("lab");
          expect(url.searchParams.get("state")).not.toBeNull();
        });
      } finally {
        wrapper.unmount();
      }
    } finally {
      loc.restore();
    }
  });

  it("默认 zh-CN 发起 authorize → 跳转 URL 不带 locale 键", async () => {
    queue.push({
      status: 200,
      data: { authorizeUrl: "http://saas:5101/login?client_id=lab&state=st-1" },
    });
    const loc = interceptLocationHref();
    try {
      const { wrapper } = await mountAt("/login");
      try {
        await vi.waitFor(() => {
          expect(loc.assigned()).toBe("http://saas:5101/login?client_id=lab&state=st-1");
        });
      } finally {
        wrapper.unmount();
      }
    } finally {
      loc.restore();
    }
  });
});
