// refdata-i18n en 残留收口收尾（98c316c 镜像批补笔）：报告阶段列表/数据录入列表
// 孪生列接线 dom 测试。sweep 实付——ReportPhasePage projectName 列与 DataEntryPage
// projectName/assigneeName 列裸基列渲染（SampleReceipt 生成 DTO 自带
// projectNameI18n/assigneeNameI18n 孪生，渲染点未接 pickI18n）。
// 本测试钉住：en 孪生命中+基列不出现+zh-CN 基线。工程设施测试，不挂 fn ID。
// mock 形状照 reportPhasePage/dataEntryPage dom 测试正典。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { mountWithProviders } from "../../helper";
import { DEFAULT_LOCALE, setLocale } from "@/i18n";

const RECEIPT_ROW = {
  id: "RECEIPT-PHASE",
  tenantId: "TENANT-001",
  contractId: "CONTRACT-001",
  commissionCode: "WT-PHASE-001",
  commissionDate: "2026-07-01",
  categoryCode: "RN01",
  projectName: "工程项目甲",
  projectNameI18n: { en: "Project A" },
  assigneeName: "检测员甲",
  assigneeNameI18n: { en: "Assignee A" },
  flowStatus: "review",
  result: "pass",
  flowHistory: [],
  createdAt: "2026-07-01T00:00:00Z",
  updatedAt: "2026-07-01T00:00:00Z",
};

function wrap(arr: unknown[]): { items: unknown[]; page: number; pageSize: number; total: number } {
  return { items: arr, page: 1, pageSize: arr.length, total: arr.length };
}

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import axios from "axios";

function installAdapters(): void {
  vi.mocked(axios.get).mockImplementation(async (url: string) => {
    const u = String(url);
    if (u.includes("/api/receipts")) return { data: wrap([RECEIPT_ROW]) } as never;
    return { data: wrap([]) } as never;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  installAdapters();
  setLocale(DEFAULT_LOCALE);
});

afterEach(() => {
  vi.clearAllMocks();
  setLocale(DEFAULT_LOCALE);
});

const MOUNT_GLOBAL = {
  stubs: {
    teleport: { template: "<div data-teleport-stub><slot /></div>" },
  },
};

describe("报告阶段列表孪生列接线（refdata-i18n en 残留收口收尾）", () => {
  it("locale=en：projectName 列渲染英文孪生，基列不出现", async () => {
    const { default: ReportReviewPage } = await import("@/pages/ReportReviewPage.vue");
    const wrapper = mountWithProviders(ReportReviewPage, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    expect(wrapper.text()).toContain("Project A");
    expect(wrapper.text()).not.toContain("工程项目甲");
  });

  it("zh-CN：基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const { default: ReportReviewPage } = await import("@/pages/ReportReviewPage.vue");
    const wrapper = mountWithProviders(ReportReviewPage, { global: MOUNT_GLOBAL });
    await flushPromises();

    expect(wrapper.text()).toContain("工程项目甲");
    expect(wrapper.text()).not.toContain("Project A");
  });
});

describe("数据录入列表孪生列接线（refdata-i18n en 残留收口收尾）", () => {
  it("locale=en：projectName/assigneeName 列渲染英文孪生，基列不出现", async () => {
    const { default: DataEntryPage } = await import("@/features/data-entry/DataEntryPage.vue");
    const wrapper = mountWithProviders(DataEntryPage, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    expect(wrapper.text()).toContain("Project A");
    expect(wrapper.text()).toContain("Assignee A");
    expect(wrapper.text()).not.toContain("工程项目甲");
    expect(wrapper.text()).not.toContain("检测员甲");
  });

  it("zh-CN：基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const { default: DataEntryPage } = await import("@/features/data-entry/DataEntryPage.vue");
    const wrapper = mountWithProviders(DataEntryPage, { global: MOUNT_GLOBAL });
    await flushPromises();

    expect(wrapper.text()).toContain("工程项目甲");
    expect(wrapper.text()).toContain("检测员甲");
    expect(wrapper.text()).not.toContain("Project A");
    expect(wrapper.text()).not.toContain("Assignee A");
  });
});
