// 六语内页波 R-D1（2026-12-28，Phase 1 UI chrome）：接样列表/详情页词条与接线。
// 工程设施测试（不挂功能 ID）：默认 zh-CN 保持既有字面量；切 en 后即时重译。
// 镜像 lab-react tests/lib/innerI18nReceipts.dom.test.tsx
// （词条正典 lab-nextjs inner-*-messages.ts；本仓差异见 catalog 内注记）。
// 本仓化差异（react ReceiptsList 是 FlowStagePage 形态、vue 是自有表格+弹窗，
// react ReceiptFormModal 表单标签未接线 → vue 弹窗表单同样不接）：
//   receipts.deleteTitle=删除接样（react 正典=删除确认）、
//   receipts.deleteConfirm=确认删除接样单 {code}？…（react 正典=确定删除接样「{code}」？…）
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import ReceiptsList from "@/features/receipts/ReceiptsList.vue";
import ReceiptDetail from "@/features/receipts/ReceiptDetail.vue";
import { mountWithProviders } from "../helper";
import { DEFAULT_LOCALE, setLocale, t } from "@/i18n";
import axios, { type AxiosRequestConfig } from "axios";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

function wrapList(arr: unknown[]): {
  items: unknown[];
  page: number;
  pageSize: number;
  total: number;
} {
  return { items: arr, page: 1, pageSize: arr.length, total: arr.length };
}

// 接样 fixture（1 行 receiving，带 2 条流程历史供详情时间线断言）
const RECEIPT_ROW = {
  id: "rc-en-01",
  commissionCode: "WS-EN-001",
  commissionDate: "2026-12-01",
  projectName: "项目A",
  clientUnit: "甲方单位",
  categoryCode: "steel",
  contractId: "c-1",
  testCategory: "委托检验",
  receivedBy: "实验员",
  sampleSource: "施工送检",
  flowStatus: "receiving",
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  flowHistory: [
    {
      action: "return",
      from: "task_assignment",
      to: "receiving",
      at: "2026-12-02T10:00:00Z",
      operator: "alice",
      reason: "资料不全",
    },
    {
      action: "submit",
      from: "receiving",
      to: "task_assignment",
      at: "2026-12-01T10:00:00Z",
      operator: "bob",
    },
  ],
};

// 数据面：列表回 1 行 receiving；详情按 id 回 fixture；合同/报告名称下拉回空。
beforeEach(async () => {
  vi.mocked(axios.get).mockImplementation(async (url: string, config?: AxiosRequestConfig) => {
    const u = String(url);
    if (u.includes("/api/receipts/rc-en-01")) {
      return { data: RECEIPT_ROW } as never;
    }
    if (u.includes("/api/receipts")) {
      // orval 生成物走 axios.get(url, { params })——flowStatus 在 config.params
      const flow = (config?.params as { flowStatus?: string } | undefined)?.flowStatus;
      return { data: wrapList(flow === "task_assignment" ? [] : [RECEIPT_ROW]) } as never;
    }
    return { data: wrapList([]) } as never;
  });
  vi.mocked(axios.post).mockImplementation(async () => ({ data: [] }) as never);
  vi.mocked(axios.put).mockImplementation(async () => ({ data: {} }) as never);
  setLocale(DEFAULT_LOCALE);
});

/** 装载节奏：flush + 50ms 定窗 + flush（既有 dict/contracts/flow 测试同款） */
async function settle(): Promise<void> {
  await flushPromises();
  await new Promise((r) => setTimeout(r, 50));
  await flushPromises();
}

function mountPage(component: unknown) {
  return mountWithProviders(component as never, { attachTo: document.body });
}

describe("六语内页波 R-D1：词目录", () => {
  it("receipts/receiptDetail 键 zh-CN 原字面量且 en 可用", () => {
    expect(t("receipts.title")).toBe("接样管理");
    expect(t("receipts.new")).toBe("新建接样");
    expect(t("receipts.submitted")).toBe("已提交");
    // vue 仓既有字面量（ConfirmDialog title/message），react 正典是
    // 「删除确认」/「确定删除接样「{code}」？…」——方案 A zh-CN 本仓化。
    expect(t("receipts.deleteTitle")).toBe("删除接样");
    expect(t("receipts.deleteConfirm", { code: "WS-1" })).toBe(
      "确认删除接样单 WS-1？其下样品与检测记录将一并删除。",
    );
    expect(t("receipts.contractsLoadFailed", { message: "x" })).toBe("合同列表加载失败：x");
    expect(t("receipt.retest.none")).toBe("无");
    expect(t("receipt.retest.double")).toBe("双倍复验");
    expect(t("receipt.retest.original")).toBe("原样复验");
    expect(t("receiptDetail.pageTitle", { code: "C1" })).toBe("接样单详情 — C1");
    expect(t("receiptDetail.preview")).toBe("报告预览");
    expect(t("receiptDetail.back")).toBe("返回");
    expect(t("receiptDetail.flowHistory")).toBe("流程历史");
    expect(t("receiptDetail.flowHistoryEmpty")).toBe("（暂无流程操作记录）");
    expect(t("receiptDetail.loadFailed")).toBe("加载失败");
    expect(t("receiptDetail.commissionCode")).toBe("委托书编号：");
    expect(t("receiptDetail.flowStatus")).toBe("流程状态：");
    expect(t("receiptDetail.operator")).toBe("操作人：");
    expect(t("receiptDetail.reason")).toBe("备注：");

    setLocale("en");
    expect(t("receipts.title")).toBe("Receipt Management");
    expect(t("receipts.new")).toBe("New Receipt");
    expect(t("receipts.submitted")).toBe("Submitted");
    expect(t("receipts.saveFailed", { message: "x" })).toBe("Save failed: x");
    expect(t("receipts.deleteFailed", { message: "x" })).toBe("Delete failed: x");
    expect(t("receipts.deleteTitle")).toBe("Confirm Deletion");
    expect(t("receipts.deleteConfirm", { code: "WS-1" })).toBe(
      'Delete receipt "WS-1"? Its samples and test records will also be deleted.',
    );
    expect(t("receipts.contractsLoadFailed", { message: "x" })).toBe("Failed to load contracts: x");
    expect(t("receipt.retest.none")).toBe("None");
    expect(t("receipt.retest.double")).toBe("Double Retest");
    expect(t("receipt.retest.original")).toBe("Original Retest");
    expect(t("receiptDetail.pageTitle", { code: "C1" })).toBe("Receipt Detail — C1");
    expect(t("receiptDetail.preview")).toBe("Report Preview");
    expect(t("receiptDetail.back")).toBe("Back");
    expect(t("receiptDetail.flowHistory")).toBe("Flow History");
    expect(t("receiptDetail.testData")).toBe("Test Data");
    expect(t("receiptDetail.noTestRecords")).toBe("(No test records)");
    // en 尾随空格约定（react 正典同款）：与操作人/备注名拼接后成完整句
    expect(t("receiptDetail.operator") + "alice").toBe("Operator: alice");
    expect(t("receiptDetail.reason") + "资料不全").toBe("Remark: 资料不全");
  });
});

describe("六语内页波 R-D1：接样管理列表", () => {
  it("zh-CN 默认面保持既有字面量（标题/徽章/删除确认弹窗）", async () => {
    const page = mountPage(ReceiptsList);
    await settle();
    expect(page.text()).toContain("接样管理");
    expect(page.text()).toContain("WS-EN-001");
    expect(page.text()).toContain("接样中");
    // 删除按钮（receiving 行）开确认弹窗：标题/消息走目录（本仓化字面量）
    const delBtn = page.findAll("button").find((b) => b.text() === "删除");
    expect(delBtn).toBeTruthy();
    await delBtn!.trigger("click");
    await settle();
    const dialog = page.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("删除接样");
    expect(dialog.text()).toContain("确认删除接样单 WS-EN-001？其下样品与检测记录将一并删除。");
    page.unmount();
    document.body.innerHTML = "";
  });

  it("en 下标题/新建按钮/行操作即时重译", async () => {
    setLocale("en");
    const page = mountPage(ReceiptsList);
    await settle();
    expect(page.text()).toContain("Receipt Management");
    expect(page.text()).toContain("WS-EN-001");
    const newBtn = page.findAll("button").find((b) => b.text() === "New Receipt");
    expect(newBtn).toBeTruthy();
    // receiving 行三操作按钮（提交/编辑/删除）全部目录化
    expect(page.findAll("button").find((b) => b.text() === "Submit")).toBeTruthy();
    expect(page.findAll("button").find((b) => b.text() === "Edit")).toBeTruthy();
    expect(page.findAll("button").find((b) => b.text() === "Delete")).toBeTruthy();
    page.unmount();
    document.body.innerHTML = "";
  });
});

describe("六语内页波 R-D1：接样单详情", () => {
  it("zh-CN 默认面保持既有字面量（标题/字段/时间线）", async () => {
    const page = await mountDetail();
    await settle();
    expect(page.text()).toContain("接样单详情 — WS-EN-001");
    expect(page.text()).toContain("委托书编号：WS-EN-001");
    expect(page.text()).toContain("流程历史");
    expect(page.text()).toContain("报告预览");
    expect(page.text()).toContain("返回");
    // 时间线按 at 倒序：return（12-02）在前，submit（12-01）在后
    expect(page.text()).toContain("操作人：alice");
    expect(page.text()).toContain("备注：资料不全");
    expect(page.text()).toContain("分配中 → 接样中");
    page.unmount();
    document.body.innerHTML = "";
  });

  it("en 下标题/字段标签/时间线即时重译", async () => {
    setLocale("en");
    const page = await mountDetail();
    await settle();
    expect(page.text()).toContain("Receipt Detail — WS-EN-001");
    expect(page.text()).toContain("Commission Code:WS-EN-001");
    expect(page.text()).toContain("Flow History");
    expect(page.text()).toContain("Report Preview");
    expect(page.text()).toContain("Back");
    expect(page.text()).toContain("Submit");
    expect(page.text()).toContain("Return");
    expect(page.text()).toContain("Operator: alice");
    expect(page.text()).toContain("Remark: 资料不全");
    expect(page.text()).toContain("Assigning → Receiving");
    expect(page.text()).toContain("Receiving → Assigning");
    page.unmount();
    document.body.innerHTML = "";
  });
});

/** 详情页挂载：helper 的 initialRoute push 异步未就绪会导致 route.params 空，
 * 沿用既有 receiptDetail.dom.test.ts 的手动 router 模式 + ReportPreviewModal stub。 */
async function mountDetail() {
  const { mount } = await import("@vue/test-utils");
  const { createPinia, setActivePinia } = await import("pinia");
  const { createRouter, createMemoryHistory } = await import("vue-router");
  const { VueQueryPlugin, QueryClient } = await import("@tanstack/vue-query");
  setActivePinia(createPinia());
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div />" } },
      { path: "/receipts/:id", component: ReceiptDetail },
    ],
  });
  await router.push("/receipts/rc-en-01");
  await router.isReady();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return mount(ReceiptDetail, {
    attachTo: document.body,
    global: {
      plugins: [router, [VueQueryPlugin, { queryClient }]],
      stubs: {
        teleport: { template: "<div data-teleport-stub><slot /></div>" },
        ReportPreviewModal: true,
      },
    },
  });
}
