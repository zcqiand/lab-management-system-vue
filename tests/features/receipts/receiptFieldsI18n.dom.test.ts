// refdata-i18n en 残留收口③④：接样列表孪生列 + 接样单详情孪生字段接线 dom 测试。
// 镜像 nextjs 正典 a088eee flowColumnsI18n / ReceiptDetailPage 12 字段（vue 段）：
// 五语 tour 截图实付——接样列表 Test Category 列与详情页 clientUnit/buildingUnit/
// supervisorUnit/constructionUnit/witnessUnit/witness/inspector/samplingLocation/
// receivedBy/testCategory/sampleSource（vue 另有 projectName 字段）裸基列渲染。
// 结构差异注记：vue 无 nextjs FlowStagePage 的 receivedBy 列（本仓列表不展示该列），
// 也无样品轴详情面——正典⑤在 vue 无对应面可接。
// 本测试钉住：列表列与详情字段均经 pickI18n 按 locale 取孪生值，zh-CN 基线不变。
// 工程设施测试，不挂 fn ID。mock 形状照 receiptsList/receiptDetail dom 测试正典。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { mountWithProviders } from "../../helper";
import { openSelect } from "../../selectInteraction";
import { DEFAULT_LOCALE, setLocale } from "@/i18n";

const RECEIPT_ROW = {
  id: "RECEIPT-I18N",
  tenantId: "TENANT-001",
  contractId: "CONTRACT-I18N",
  commissionCode: "WT-I18N-001",
  commissionDate: "2026-07-01",
  categoryCode: "RN01",
  projectName: "工程项目甲",
  projectNameI18n: { en: "Project A" },
  clientUnit: "委托单位甲",
  clientUnitI18n: { en: "Client Unit A" },
  testCategory: "见证取样",
  testCategoryI18n: { en: "Witness sampling" },
  sampleSource: "施工送检",
  receivedBy: "收样员甲",
  receivedByI18n: { en: "Receiver A" },
  assigneeName: "检测员甲",
  assigneeNameI18n: { en: "Assignee A" },
  flowStatus: "receiving",
  flowHistory: [],
  createdAt: "2026-07-01T00:00:00Z",
  updatedAt: "2026-07-01T00:00:00Z",
};

// 新建/编辑弹窗合同下拉源（Contract.projectNameI18n 孪生面）
const CONTRACT = {
  id: "CONTRACT-I18N",
  tenantId: "TENANT-001",
  contractCode: "HT-I18N-001",
  projectName: "工程项目甲",
  projectNameI18n: { en: "Project A" },
  clientUnit: "委托单位甲",
  clientUnitI18n: { en: "Client Unit A" },
  constructionUnit: "施工单位甲",
  status: "active",
};

// 详情面：正典 12 字段 + vue 独有 projectName，全带 en 孪生
const RECEIPT_DETAIL = {
  ...RECEIPT_ROW,
  projectNameI18n: { en: "Project A" },
  clientUnitI18n: { en: "Client Unit A" },
  buildingUnit: "建设单位甲",
  buildingUnitI18n: { en: "Building Unit A" },
  supervisorUnit: "监理单位甲",
  supervisorUnitI18n: { en: "Supervisor Unit A" },
  constructionUnit: "施工单位甲",
  constructionUnitI18n: { en: "Construction Unit A" },
  witnessUnit: "见证单位甲",
  witnessUnitI18n: { en: "Witness Unit A" },
  witness: "见证人甲",
  witnessI18n: { en: "Witness A" },
  inspector: "送检人甲",
  inspectorI18n: { en: "Inspector A" },
  samplingLocation: "工地现场",
  samplingLocationI18n: { en: "Site" },
  sampleSourceI18n: { en: "Client delivered" },
  testCategoryI18n: { en: "Commissioned sampling" },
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
    if (u.includes("/api/receipts/RECEIPT-I18N")) return { data: RECEIPT_DETAIL } as never;
    if (u.includes("/api/receipts")) return { data: wrap([RECEIPT_ROW]) } as never;
    if (u.includes("/api/contracts")) return { data: wrap([CONTRACT]) } as never;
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

async function mountDetail() {
  const { default: ReceiptDetail } = await import("@/features/receipts/ReceiptDetail.vue");
  // 手动 router mount（receiptDetail.dom.test.ts 正典同款：helper 的 initialRoute
  // 对 onMounted 读 route.params 异步不安全）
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
  await router.push("/receipts/RECEIPT-I18N");
  await router.isReady();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return mount(ReceiptDetail, {
    global: {
      plugins: [router, [VueQueryPlugin, { queryClient }]],
      stubs: MOUNT_GLOBAL.stubs,
    },
  });
}

describe("接样列表孪生列接线（refdata-i18n en 残留收口③）", () => {
  it("locale=en：projectName/clientUnit/Test Category 列渲染英文孪生，基列不出现", async () => {
    const { default: ReceiptsList } = await import("@/features/receipts/ReceiptsList.vue");
    const wrapper = mountWithProviders(ReceiptsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    expect(wrapper.text()).toContain("Witness sampling");
    expect(wrapper.text()).toContain("Project A");
    expect(wrapper.text()).toContain("Client Unit A");
    expect(wrapper.text()).not.toContain("见证取样");
    expect(wrapper.text()).not.toContain("工程项目甲");
    expect(wrapper.text()).not.toContain("委托单位甲");
  });

  it("zh-CN：基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const { default: ReceiptsList } = await import("@/features/receipts/ReceiptsList.vue");
    const wrapper = mountWithProviders(ReceiptsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    expect(wrapper.text()).toContain("见证取样");
    expect(wrapper.text()).toContain("工程项目甲");
    expect(wrapper.text()).toContain("委托单位甲");
    expect(wrapper.text()).not.toContain("Witness sampling");
    expect(wrapper.text()).not.toContain("Project A");
  });

  it("locale=en：新建弹窗合同下拉 option 渲染英文孪生（合同 code + projectName 经 pickI18n）", async () => {
    const { default: ReceiptsList } = await import("@/features/receipts/ReceiptsList.vue");
    const wrapper = mountWithProviders(ReceiptsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    // 开新建弹窗 → 打开合同下拉 → 断言 option 文本（reka-ui portal 内容才挂 option）
    // en 下按钮文本走目录词，锚 data-fn 定位（locale 无关）
    const createBtn = wrapper.find('button[data-fn="M03.F01.I03"]');
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const contractTrigger = wrapper.find('button[role="combobox"][aria-label="所属合同 *"]');
    expect(contractTrigger.exists()).toBe(true);
    await openSelect(contractTrigger.element);
    const options = wrapper.findAll('[role="option"]').map((o) => o.text());
    expect(options.some((t) => t.includes("HT-I18N-001") && t.includes("Project A"))).toBe(true);
    expect(options.some((t) => t.includes("工程项目甲"))).toBe(false);
  });
});

describe("接样单详情孪生字段接线（refdata-i18n en 残留收口④）", () => {
  it("locale=en：详情 13 孪生字段渲染英文，基列不出现", async () => {
    const wrapper = await mountDetail();
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    setLocale("en");
    await nextTick();

    const text = wrapper.text();
    expect(text).toContain("Project A");
    expect(text).toContain("Client Unit A");
    expect(text).toContain("Building Unit A");
    expect(text).toContain("Supervisor Unit A");
    expect(text).toContain("Construction Unit A");
    expect(text).toContain("Witness Unit A");
    expect(text).toContain("Witness A");
    expect(text).toContain("Inspector A");
    expect(text).toContain("Site");
    expect(text).toContain("Receiver A");
    expect(text).toContain("Commissioned sampling");
    expect(text).toContain("Client delivered");
    expect(text).toContain("Assignee A");
    expect(text).not.toContain("工程项目甲");
    expect(text).not.toContain("委托单位甲");
    expect(text).not.toContain("见证人甲");
    expect(text).not.toContain("见证取样");
    expect(text).not.toContain("检测员甲");
  });

  it("zh-CN：基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const wrapper = await mountDetail();
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    const text = wrapper.text();
    expect(text).toContain("工程项目甲");
    expect(text).toContain("委托单位甲");
    expect(text).toContain("见证取样");
    expect(text).toContain("检测员甲");
    expect(text).not.toContain("Project A");
    expect(text).not.toContain("Client Unit A");
    expect(text).not.toContain("Assignee A");
  });
});
