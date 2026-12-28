// LoginPage 六语切换（2026-12-26 镜像波，正典 lab-nextjs login-page-i18n.dom.test.tsx）。
// 切换器面不挂功能 ID（1.A⑯/1.B㉒ 人裁先例：dev 诊断工具）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia } from "pinia";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import LoginPage from "@/pages/LoginPage.vue";
import { __testReset } from "@/state/auth";
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, setLocale } from "@/i18n";

vi.mock("axios", () => ({
  default: {
    isAxiosError: (e: unknown) => e instanceof Error && "response" in (e as object),
    get: async () => {
      // 挂起 authorize：页面停留在「正在跳」状态，便于断言状态文案随语言切换
      return new Promise(() => {});
    },
    post: async () => {
      throw new Error("login i18n 测试不应触达 POST");
    },
    create: () => {
      throw new Error("login i18n 测试不应触达 axios.create");
    },
    interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
  },
}));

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
  return wrapper;
}

async function pickLanguage(wrapper: Awaited<ReturnType<typeof mountAt>>, code: string) {
  const root = wrapper.find('[data-testid="language-switcher"]');
  expect(root.exists()).toBe(true);
  const trigger = root.find("button");
  await trigger.trigger("click", { button: 0, ctrlKey: false });
  await flushPromises();
  const target = document.body.querySelector(
    `[data-testid="language-option-${code}"]`,
  ) as HTMLElement | null;
  expect(target).toBeTruthy();
  target!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flushPromises();
}

beforeEach(() => {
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

describe("LoginPage 六语切换器", () => {
  it("默认 zh-CN：中文标题/状态文案 + 切换器显示简体中文", async () => {
    const wrapper = await mountAt("/login");
    try {
      await vi.waitFor(() =>
        expect(wrapper.find('[data-testid="login-status"]').text()).toContain(
          "未登录，正在跳 SaaS 多租户多应用身份平台（backend=nextjs）…",
        ),
      );
      expect(wrapper.text()).toContain("建筑工程实验室管理系统");
      expect(wrapper.text()).toContain("SSO 登录（OAuth 2.0 授权码模式）");
      expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain("简体中文");
    } finally {
      wrapper.unmount();
    }
  });

  it("切到 English：标题/状态/后端切换器同步英文，localStorage 持久化 + html lang=en", async () => {
    const wrapper = await mountAt("/login");
    try {
      await vi.waitFor(() =>
        expect(wrapper.find('[data-testid="login-status"]').text()).toContain("未登录"),
      );
      await pickLanguage(wrapper, "en");
      await vi.waitFor(() =>
        expect(wrapper.text()).toContain("Construction Lab Management System"),
      );
      expect(wrapper.text()).toContain("SSO sign-in (OAuth 2.0 authorization code flow)");
      expect(wrapper.find('[data-testid="login-status"]').text()).toContain(
        "Not signed in, redirecting to SaaS multi-tenant multi-app identity platform (backend=nextjs)...",
      );
      expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
      expect(document.cookie).toContain("lab_locale=en");
      expect(document.documentElement.lang).toBe("en");
      expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain("English");
      expect(wrapper.find('[data-testid="language-switcher"] button').attributes("title")).toBe(
        "Language",
      );
    } finally {
      wrapper.unmount();
    }
  });

  it("切到 Deutsch：标题与带参数状态文案同步翻译", async () => {
    const wrapper = await mountAt("/login");
    try {
      await vi.waitFor(() =>
        expect(wrapper.find('[data-testid="login-status"]').text()).toContain("未登录"),
      );
      await pickLanguage(wrapper, "de");
      await vi.waitFor(() =>
        expect(wrapper.text()).toContain("Bauingenieur-Laborverwaltungssystem"),
      );
      expect(wrapper.find('[data-testid="login-status"]').text()).toContain(
        "Nicht angemeldet, Weiterleitung zur SaaS-Plattform für mehrere Mandanten und Apps (backend=nextjs)...",
      );
    } finally {
      wrapper.unmount();
    }
  });

  it("其余三语标题均可渲染（zh-TW / ja / es）", async () => {
    const wrapper = await mountAt("/login");
    try {
      const expected: Record<string, { title: string; name: string }> = {
        "zh-TW": { title: "建築工程實驗室管理系統", name: "繁體中文" },
        ja: { title: "建築工学実験室管理システム", name: "日本語" },
        es: {
          title: "Sistema de gestión de laboratorio de ingeniería civil",
          name: "Español",
        },
      };
      for (const [code, { title, name }] of Object.entries(expected)) {
        await pickLanguage(wrapper, code);
        await vi.waitFor(() => expect(wrapper.text()).toContain(title));
        expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain(name);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("切到 English 后后端切换器菜单标题同步翻译", async () => {
    const wrapper = await mountAt("/login");
    try {
      await vi.waitFor(() =>
        expect(wrapper.find('[data-testid="login-status"]').text()).toContain("未登录"),
      );
      await pickLanguage(wrapper, "en");
      const trigger = wrapper.find('[data-testid="backend-switcher-trigger"]');
      await vi.waitFor(() =>
        expect(trigger.attributes("title") ?? "").toContain("Current backend:"),
      );
      await trigger.trigger("click", { button: 0, ctrlKey: false });
      await flushPromises();
      expect(document.body.textContent ?? "").toContain("Backend (switch at runtime)");
    } finally {
      wrapper.unmount();
    }
  });

  it("localStorage 预存 lab.locale=ja → 首渲染恢复日语", async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "ja");
    const wrapper = await mountAt("/login");
    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain("建築工学実験室管理システム"));
      expect(document.documentElement.lang).toBe("ja");
    } finally {
      wrapper.unmount();
    }
  });

  it("state 校验失败的错误状态也随语言切换（预存 en）", async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    sessionStorage.setItem("lab.sso.state", "st-real");
    const wrapper = await mountAt("/login?code=cd-1&state=st-fake");
    try {
      await vi.waitFor(() =>
        expect(wrapper.text()).toContain(
          "State verification failed (session may have expired or been tampered with). Please sign in again.",
        ),
      );
    } finally {
      wrapper.unmount();
    }
  });
});
