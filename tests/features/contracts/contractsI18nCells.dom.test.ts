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
import { DEFAULT_LOCALE, setLocale } from "@/i18n";
import ContractsList from "@/features/contracts/ContractsList.vue";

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
    // 专项下拉源软降级：空选项不拦主列表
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
});
