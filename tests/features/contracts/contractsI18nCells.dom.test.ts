// refdata-i18n en 残留收口②：合同列表业务孪生列接线 dom 测试。
// 镜像 nextjs 正典 a088eee contractsI18nCells.dom.test.tsx（vue 段）：五语 tour
// 截图实付——contracts 页 projectName/clientUnit/witness 裸基列渲染（DB
// project_name_i18n/client_unit_i18n/witness_i18n 已有 en 数据）。
// 本测试钉住：三列均经 pickI18n 按 locale 取孪生值，缺键回退基列，zh-CN 基线。
// 工程设施测试，不挂 fn ID。mock 形状照 contractsList.dom.test.ts 正典。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { mountWithProviders } from "../../helper";
import { openSelect } from "../../selectInteraction";
import { DEFAULT_LOCALE, setLocale } from "@/i18n";
import ContractsList from "@/features/contracts/ContractsList.vue";

// 新建弹窗专项下拉源（InspectionSpecialty.nameI18n 孪生面）
const SPECIALTY = {
  id: "SP01",
  code: "SP01",
  name: "建筑材料及构配件",
  nameI18n: { en: "Construction materials and components" },
  sortOrder: 1,
  enabled: true,
};

const CONTRACT = {
  id: "CONTRACT-I18N",
  tenantId: "TENANT-001",
  contractCode: "HT-I18N-001",
  clientUnit: "委托单位甲",
  clientUnitI18n: { en: "Client Unit A" },
  projectName: "工程项目甲",
  projectNameI18n: { en: "Project A" },
  constructionUnit: "施工单位甲",
  witnessUnit: "见证单位甲",
  witness: "见证人甲",
  witnessI18n: { en: "Witness A" },
  status: "active",
  entrustedDate: "2026-06-01",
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
    if (u.includes("/api/contracts")) return { data: wrap([CONTRACT]) } as never;
    if (u.includes("/api/inspection/specialties")) return { data: wrap([SPECIALTY]) } as never;
    // 其余下拉源软降级：空选项不拦主列表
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

describe("合同列表孪生列接线（refdata-i18n en 残留收口②）", () => {
  it("locale=en：projectName/clientUnit/witness 渲染英文孪生，基列不出现", async () => {
    const wrapper = mountWithProviders(ContractsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    expect(wrapper.text()).toContain("Project A");
    expect(wrapper.text()).toContain("Client Unit A");
    expect(wrapper.text()).toContain("Witness A");
    expect(wrapper.text()).not.toContain("工程项目甲");
    expect(wrapper.text()).not.toContain("委托单位甲");
    expect(wrapper.text()).not.toContain("见证人甲");
  });

  it("zh-CN：基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const wrapper = mountWithProviders(ContractsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    expect(wrapper.text()).toContain("工程项目甲");
    expect(wrapper.text()).toContain("委托单位甲");
    expect(wrapper.text()).toContain("见证人甲");
    expect(wrapper.text()).not.toContain("Project A");
    expect(wrapper.text()).not.toContain("Client Unit A");
  });

  it("locale=en：新建弹窗检测专项下拉 option 渲染英文孪生，基列不出现", async () => {
    const wrapper = mountWithProviders(ContractsList, { global: MOUNT_GLOBAL });
    await flushPromises();

    setLocale("en");
    await nextTick();

    // 开新建弹窗 → 打开检测专项下拉（弹窗内第一个 combobox；「未选择」placeholder
    // 走目录词，en 下文本非字面量，故按 DOM 序定位——specialty 在 status 之前）
    // en 下按钮文本走目录词，锚 data-fn 定位（locale 无关）
    const createBtn = wrapper.find('button[data-fn="M02.F01.I02"]');
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    const combo = dialog.findAll('button[role="combobox"]')[0];
    expect(combo).toBeTruthy();
    await openSelect(combo!.element);
    const options = wrapper.findAll('[role="option"]').map((o) => o.text());
    expect(options.some((t) => t.includes("SP01") && t.includes("Construction materials"))).toBe(
      true,
    );
    expect(options.some((t) => t.includes("建筑材料及构配件"))).toBe(false);
  });
});
