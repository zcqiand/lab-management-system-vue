// refdata-i18n Task 9 Step 3：参考数据域 pickI18n 展示接线 dom 测试（vue 仓）。
// 镜像 react 仓 refdataI18n.dom.test.tsx：vi.mock("axios") + mountWithProviders
// （仓内既有正典形状），mock 行带 nameI18n/remarkI18n（一行有 en、一行缺 en 键）
// + locale 切换断言：zh-CN 基列直出 → setLocale("en") 即变（en 命中行渲染英文、
// 缺 en 键行回退中文基列，不跨语言回退）。
// 双域覆盖：specialties（InspectionCapabilityList）+ brands（CategoryDictList）。
// 工程设施测试，不挂业务 fn ID（nextjs Task 5 同款裁定）。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { mountWithProviders } from "../../helper";
import { DEFAULT_LOCALE, setLocale } from "@/i18n";
import InspectionCapabilityList from "@/features/inspection-capability/InspectionCapabilityList.vue";
import CategoryDictList from "@/features/dicts/CategoryDictList.vue";

// SP01：基行有 en 孪生；SP99：i18n 只有 ja（缺 en 键 → 回退中文基列）
const SPECIALTIES = [
  {
    id: "SP01",
    code: "SP01",
    name: "建筑材料及构配件",
    nameI18n: { en: "Construction materials and components" },
    officialNo: "一",
    isOfficial: true,
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "SP99",
    code: "SP99",
    name: "未灌译文专项",
    nameI18n: { ja: "未翻訳専攻" },
    officialNo: "二",
    isOfficial: false,
    enabled: true,
    sortOrder: 2,
  },
];

// 左树默认选中第一个 object 才会触发牌号列表请求（selectedCode=null 早退）
const OBJECTS = [
  {
    id: "OBJ-P2",
    code: "OBJ-P2",
    name: "水泥及胶凝材料",
    inspectionSpecialtyCode: "SP01",
    sortOrder: 1,
    enabled: true,
  },
];

const SPECIALTIES_FOR_TREE = [
  {
    id: "SP01",
    code: "SP01",
    name: "建筑材料及构配件",
    sortOrder: 1,
  },
];

const BRANDS = [
  {
    id: "BR-01",
    code: "BR-01",
    name: "海螺",
    nameI18n: { en: "Conch" },
    remark: "水泥品牌",
    remarkI18n: { en: "Cement brand" },
    inspectionObjectCode: "OBJ-P2",
    sortOrder: 1,
  },
  {
    id: "BR-99",
    code: "BR-99",
    name: "未灌译文牌号",
    nameI18n: { ja: "未翻訳銘柄" },
    remark: "",
    inspectionObjectCode: "OBJ-P2",
    sortOrder: 2,
  },
];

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
    if (u.includes("/api/inspection/specialties")) return { data: wrap(SPECIALTIES) } as never;
    if (u.includes("/api/inspection/objects")) return { data: wrap(OBJECTS) } as never;
    if (u.includes("/api/catalog/brands")) return { data: wrap(BRANDS) } as never;
    // 树关联等其余请求走空兜底（canonical 同款）
    if (u.includes("/api/inspection/specialties"))
      return { data: wrap(SPECIALTIES_FOR_TREE) } as never;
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

describe("specialties 页 nameI18n 展示接线（refdata-i18n Task 9）", () => {
  it("zh-CN 基列直出 → setLocale(en) 即变：有 en 孪生渲染英文，缺 en 键回退中文基列", async () => {
    const wrapper = mountWithProviders(InspectionCapabilityList, {
      props: { resource: "specialties" },
    });
    await flushPromises();

    // zh-CN：基列直出（nameI18n 无 zh-CN 键，天然回落）
    expect(wrapper.text()).toContain("建筑材料及构配件");
    expect(wrapper.text()).not.toContain("Construction materials and components");

    // locale 切换即变（vue ref 内核渲染期读 getLocale 被追踪）
    setLocale("en");
    await nextTick();
    expect(wrapper.text()).toContain("Construction materials and components");
    expect(wrapper.text()).not.toContain("建筑材料及构配件");
    // 缺 en 键：回退中文基列（不跨语言落 ja）
    expect(wrapper.text()).toContain("未灌译文专项");
    expect(wrapper.text()).not.toContain("未翻訳専攻");
  });
});

describe("brands 页 nameI18n/remarkI18n 展示接线（refdata-i18n Task 9）", () => {
  it("zh-CN 基列直出 → setLocale(en) 即变：name/remark 双列取 en 孪生，缺键回退基列", async () => {
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/brands", title: "牌号维护" },
    });
    await flushPromises();

    expect(wrapper.text()).toContain("海螺");
    expect(wrapper.text()).not.toContain("Conch");

    setLocale("en");
    await nextTick();
    expect(wrapper.text()).toContain("Conch");
    expect(wrapper.text()).toContain("Cement brand");
    expect(wrapper.text()).not.toContain("海螺");
    // 缺 en 键：回退中文基列（不跨语言落 ja）
    expect(wrapper.text()).toContain("未灌译文牌号");
  });
});
