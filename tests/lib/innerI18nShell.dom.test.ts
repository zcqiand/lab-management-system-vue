// 六语内页波 R-A（2026-12-28，Phase 1 UI chrome）：壳层/共享组件词条与接线。
// 工程设施测试（不挂功能 ID）：默认 zh-CN 保持既有字面量；切 en 后即时重译。
// 镜像 lab-react tests/lib/innerI18nShell.dom.test.tsx（R-A 同构；词条正典
// lab-nextjs inner-*-messages.ts，补键 totalCountSep/pageNotFound/menuLoading
// 随 react 镜像源）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import PageLoading from "@/components/app/PageLoading.vue";
import ConfirmDialog from "@/components/app/ConfirmDialog.vue";
import SidebarNav from "@/components/app/SidebarNav.vue";
import { mountWithProviders } from "../helper";
import { DEFAULT_LOCALE, setLocale, t } from "@/i18n";
import type { MenuNode } from "@/composables/use-backend-menus";

const leafNode: MenuNode = {
  id: "l1",
  appId: "app",
  code: "dash",
  name: "仪表盘",
  path: "/dash",
  type: "page",
  sortOrder: 2,
  children: [],
};
const groupNode: MenuNode = {
  id: "g1",
  appId: "app",
  code: "overview",
  name: "总览",
  type: "group",
  sortOrder: 1,
  children: [leafNode],
};

beforeEach(() => {
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  document.body.innerHTML = "";
});

afterEach(() => {
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  document.body.innerHTML = "";
});

describe("六语内页波 R-A：词目录", () => {
  it("common/shell 键 zh-CN 原字面量且 en 可用", () => {
    expect(t("common.save")).toBe("保存");
    expect(t("common.confirm")).toBe("确认");
    expect(t("common.cancel")).toBe("取消");
    expect(t("common.processing")).toBe("处理中...");
    expect(t("common.loading")).toBe("加载中…");
    expect(t("common.loadingDots")).toBe("加载中...");
    expect(t("common.close")).toBe("关闭");
    expect(t("common.noData")).toBe("暂无数据");
    expect(t("common.previousPage")).toBe("上一页");
    expect(t("common.nextPage")).toBe("下一页");
    expect(t("common.refreshData")).toBe("刷新数据");
    expect(t("common.restore")).toBe("恢复");
    expect(t("common.maximize")).toBe("最大化");
    expect(t("common.print")).toBe("打印");
    expect(t("common.pageNotFound")).toBe("页面不存在");
    expect(t("common.totalCount", { total: 5 })).toBe("共 5 条");
    expect(t("common.totalCountSep", { total: 5 })).toBe("共 5 条 · ");
    expect(t("common.pageOf", { page: 1, totalPages: 3 })).toBe("第 1 / 3 页");

    expect(t("shell.menuLoadError.title")).toBe("菜单加载失败");
    expect(t("shell.menuLoadError.desc")).toBe(
      "后端 /api/auth/menus miss（503 MENUS_UNAVAILABLE）；demo 兜底已删除，请重登或联系管理员。",
    );
    expect(t("shell.menuLoading")).toBe("菜单加载中…");
    // vue 仓既有字面量是「退出登录」（appShellLogout.dom.test.ts 钉住），与
    // react/nextjs 的「登出」不同——方案 A zh-CN 本仓化，见 inner-shell-messages。
    expect(t("shell.logout")).toBe("退出登录");
    expect(t("sidebar.mainNav")).toBe("主导航");
    expect(t("sidebar.menuTree")).toBe("菜单树");
    expect(t("sidebar.expandMenu")).toBe("展开菜单");
    expect(t("sidebar.collapseMenu")).toBe("收起菜单");
    expect(t("sidebar.menuLoading")).toBe("（菜单加载中）");
    expect(t("sidebar.noMenus")).toBe("（无菜单）");
    expect(t("sidebar.groupTitle", { name: "总览", count: 3 })).toBe("总览 · 3 项");
    expect(t("sidebar.expandGroup", { name: "总览" })).toBe("展开「总览」");
    expect(t("sidebar.collapseGroup", { name: "总览" })).toBe("收起「总览」");
    expect(t("tenant.notFound")).toBe("该租户不存在或你不是其成员");
    expect(t("tenant.switchFailed", { message: "boom" })).toBe("切换失败：boom");
    expect(t("tenant.select")).toBe("选择租户");
    expect(t("tenant.switch")).toBe("切换租户");

    setLocale("en");
    expect(t("common.confirm")).toBe("Confirm");
    expect(t("common.cancel")).toBe("Cancel");
    expect(t("common.noData")).toBe("No data");
    expect(t("common.previousPage")).toBe("Previous");
    expect(t("common.nextPage")).toBe("Next");
    expect(t("common.refreshData")).toBe("Refresh data");
    expect(t("common.pageOf", { page: 1, totalPages: 3 })).toBe("Page 1 / 3");
    expect(t("shell.menuLoadError.title")).toBe("Failed to load menu");
    expect(t("shell.logout")).toBe("Sign out");
    expect(t("sidebar.mainNav")).toBe("Main navigation");
    expect(t("sidebar.menuLoading")).toBe("(Loading menu)");
    expect(t("sidebar.expandGroup", { name: "Overview" })).toBe('Expand "Overview"');
    expect(t("tenant.select")).toBe("Select tenant");
    expect(t("tenant.notFound")).toBe("This tenant does not exist or you are not a member");
    expect(t("common.pageNotFound")).toBe("Page not found");
  });
});

describe("六语内页波 R-A：组件", () => {
  it("zh-CN 默认面保持既有字面量（PageLoading/ConfirmDialog/SidebarNav）", async () => {
    const loading = mount(PageLoading);
    expect(loading.text()).toContain("加载中…");
    loading.unmount();

    const dialog = mountWithProviders(ConfirmDialog, {
      attachTo: document.body,
      props: {
        open: true,
        title: "删除",
        message: "确认？",
        onConfirm: () => {},
        onCancel: () => {},
      },
    });
    expect(dialog.find('[data-fn="confirm-dialog-confirm"]').text()).toBe("确认");
    expect(dialog.find('[data-fn="confirm-dialog-cancel"]').text()).toBe("取消");
    dialog.unmount();
    document.body.innerHTML = "";

    const nav = mountWithProviders(SidebarNav, {
      attachTo: document.body,
      props: { menus: null, appCode: "test-app", appName: "测试应用" },
    });
    expect(nav.attributes("aria-label")).toBe("主导航");
    expect(nav.find("nav").attributes("aria-label")).toBe("菜单树");
    expect(nav.find('[data-testid="sidebar-menus-loading"]').text()).toBe("（菜单加载中）");
    expect(nav.find('[data-testid="sidebar-toggle"]').attributes("title")).toBe("收起菜单");
    nav.unmount();

    const emptyNav = mountWithProviders(SidebarNav, {
      attachTo: document.body,
      props: { menus: [], appCode: "test-app" },
    });
    expect(emptyNav.text()).toContain("（无菜单）");
    emptyNav.unmount();

    const groupedNav = mountWithProviders(SidebarNav, {
      attachTo: document.body,
      props: { menus: [groupNode], appCode: "test-app" },
    });
    const toggle = groupedNav.find('[data-testid="sidebar-group-toggle-overview"]');
    expect(toggle.attributes("title")).toBe("收起「总览」");
    expect(toggle.text()).toContain("1");
    groupedNav.unmount();
  });

  it("en 下共享组件走六语目录", async () => {
    setLocale("en");
    const loading = mount(PageLoading);
    expect(loading.text()).toContain("Loading…");
    loading.unmount();

    const dialog = mountWithProviders(ConfirmDialog, {
      attachTo: document.body,
      props: {
        open: true,
        title: "Delete",
        message: "Sure?",
        onConfirm: () => {},
        onCancel: () => {},
      },
    });
    expect(dialog.find('[data-fn="confirm-dialog-confirm"]').text()).toBe("Confirm");
    expect(dialog.find('[data-fn="confirm-dialog-cancel"]').text()).toBe("Cancel");
    dialog.unmount();
    document.body.innerHTML = "";

    const nav = mountWithProviders(SidebarNav, {
      attachTo: document.body,
      props: { menus: null, appCode: "test-app" },
    });
    expect(nav.attributes("aria-label")).toBe("Main navigation");
    expect(nav.find('[data-testid="sidebar-menus-loading"]').text()).toBe("(Loading menu)");
    expect(nav.find('[data-testid="sidebar-toggle"]').attributes("title")).toBe("Collapse menu");
    nav.unmount();

    const groupedNav = mountWithProviders(SidebarNav, {
      attachTo: document.body,
      props: { menus: [groupNode], appCode: "test-app" },
    });
    expect(
      groupedNav.find('[data-testid="sidebar-group-toggle-overview"]').attributes("title"),
    ).toBe('Collapse "总览"');
    groupedNav.unmount();
  });

  it("挂载后切语言即时重译（ref 驱动响应式）", async () => {
    const loading = mount(PageLoading);
    expect(loading.text()).toContain("加载中…");
    setLocale("en");
    await vi.waitFor(() => expect(loading.text()).toContain("Loading…"));
    loading.unmount();
  });
});
