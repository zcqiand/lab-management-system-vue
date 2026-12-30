// refdata-i18n en 残留收口①：能力页左树/筛选下拉/join 聚合列 i18n 接线 dom 测试。
// 镜像 nextjs 正典 a088eee capTreesJoinsI18n.dom.test.tsx（vue 段）：五语 tour
// 截图实付——objects/parameters 有 en 孪生的行在左树与筛选下拉仍渲染中文基列
// （treeGroups 派生裸 s.name/o.name）；join 聚合列（paramNamesOfObject/
// objectNamesOfParam）走 options 反查裸 .name，locale 盲。
// 本测试钉住：树分组/叶名、筛选下拉 option、join 聚合列均经 pickI18n 按 locale
// 取孪生值；缺键行回退基列不跨语言；zh-CN 基线不变。工程设施测试，不挂 fn ID。
// mock 形状照 refdataI18n.dom.test.ts 正典；下拉断言走 selectInteraction.ts
// openSelect 正典（reka-ui SelectPortal 内容渲染时才挂 option）。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { mountWithProviders } from "../../helper";
import { openSelect } from "../../selectInteraction";
import { DEFAULT_LOCALE, setLocale } from "@/i18n";
import InspectionCapabilityList from "@/features/inspection-capability/InspectionCapabilityList.vue";

// SP01 有 en 孪生；OBJ01 有 en 孪生；OBJ02 缺 en 键（回退基列不跨语言）
const SPECIALTIES = [
  {
    id: "SP01",
    code: "SP01",
    name: "建筑材料及构配件",
    nameI18n: { en: "Construction materials and components" },
    sortOrder: 1,
    enabled: true,
  },
];
const OBJECTS = [
  {
    id: "OBJ01",
    code: "OBJ01",
    name: "水泥",
    nameI18n: { en: "Cement" },
    inspectionSpecialtyCode: "SP01",
    sortOrder: 1,
    enabled: true,
  },
  {
    id: "OBJ02",
    code: "OBJ02",
    name: "未灌译文对象",
    sortOrder: 2,
    enabled: true,
  },
];
const PARAMETERS = [
  {
    id: "IP01",
    code: "IP01",
    name: "颗粒级配",
    nameI18n: { en: "particle grading" },
    unit: "%",
    unitI18n: { en: "%" },
    sourceType: "official",
    sortOrder: 1,
  },
];
const OBJ_PARAM_LINKS = [{ inspectionObjectCode: "OBJ01", inspectionParameterCode: "IP01" }];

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
    if (u.includes("/api/inspection/links/specialty-object")) return { data: wrap([]) } as never;
    if (u.includes("/api/inspection/objects")) return { data: wrap(OBJECTS) } as never;
    if (u.includes("/api/inspection/parameters")) return { data: wrap(PARAMETERS) } as never;
    if (u.includes("/api/inspection/links/object-parameter"))
      return { data: wrap(OBJ_PARAM_LINKS) } as never;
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

describe("能力页左树/筛选下拉/join 聚合列 i18n 接线（refdata-i18n en 残留收口①）", () => {
  it("objects 页 locale=en：树分组名/专项筛选 option/检测参数 join 列渲染英文孪生，缺键行回退基列", async () => {
    const wrapper = mountWithProviders(InspectionCapabilityList, {
      props: { resource: "objects" },
    });
    await flushPromises();

    setLocale("en");
    await nextTick();

    // 树分组名（specialtyOptions 派生）
    expect(wrapper.text()).toContain("Construction materials and components");
    // 专项筛选下拉 option（打开下拉后 portal 内容落 wrapper 子树）
    const spTrigger = wrapper.find('button[role="combobox"][aria-label="检测专项筛选"]');
    await openSelect(spTrigger.element);
    const options = wrapper.findAll('[role="option"]').map((o) => o.text());
    expect(options).toContain("Construction materials and components");
    expect(options).not.toContain("建筑材料及构配件");
    // 检测参数 join 列（objectParamLinks + parameterOptions 反查经 pickI18n）
    expect(wrapper.text()).toContain("particle grading");
    // 缺 en 键行：回退基列，不跨语言
    expect(wrapper.text()).toContain("未灌译文对象");
    expect(wrapper.text()).not.toContain("建筑材料及构配件");
    expect(wrapper.text()).not.toContain("颗粒级配");
  });

  it("parameters 页 locale=en：树分组/叶名、项目筛选 option、检测项目聚合列英文孪生，缺键叶回退基列", async () => {
    const wrapper = mountWithProviders(InspectionCapabilityList, {
      props: { resource: "parameters" },
    });
    await flushPromises();

    setLocale("en");
    await nextTick();

    // 树分组名 + 项目叶名（treeObjects 派生）
    expect(wrapper.text()).toContain("Construction materials and components");
    expect(wrapper.text()).toContain("Cement");
    // 项目筛选下拉 option
    const objTrigger = wrapper.find('button[role="combobox"][aria-label="检测项目筛选"]');
    await openSelect(objTrigger.element);
    const options = wrapper.findAll('[role="option"]').map((o) => o.text());
    expect(options).toContain("Cement");
    expect(options).not.toContain("水泥");
    // IP01 行检测项目聚合列（objectParamLinks + objectOptions 反查经 pickI18n）
    expect(wrapper.text()).toContain("particle grading");
    // 缺 en 键叶：回退基列，不跨语言
    expect(wrapper.text()).toContain("未灌译文对象");
    expect(wrapper.text()).not.toContain("建筑材料及构配件");
    expect(wrapper.text()).not.toContain("颗粒级配");
  });

  it("parameters 页 zh-CN：树与聚合列基列直出（孪生无 zh-CN 键天然回落）", async () => {
    const wrapper = mountWithProviders(InspectionCapabilityList, {
      props: { resource: "parameters" },
    });
    await flushPromises();

    expect(wrapper.text()).toContain("建筑材料及构配件");
    expect(wrapper.text()).toContain("水泥");
    expect(wrapper.text()).toContain("颗粒级配");
    expect(wrapper.text()).not.toContain("Construction materials and components");
    expect(wrapper.text()).not.toContain("Cement");
  });

  it("objects 页 locale=en：新建弹窗检测专项下拉 option 渲染英文孪生，基列不出现", async () => {
    const wrapper = mountWithProviders(InspectionCapabilityList, {
      props: { resource: "objects" },
    });
    await flushPromises();

    setLocale("en");
    await nextTick();

    // 开新建弹窗 → 打开检测专项编码下拉（__none__ sentinel 项文本=「未选择」）
    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建检测项目");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const combo = wrapper
      .findAll('button[role="combobox"]')
      .find((el) => el.text().includes("未选择"));
    expect(combo).toBeTruthy();
    await openSelect(combo!.element);
    const options = wrapper.findAll('[role="option"]').map((o) => o.text());
    expect(options.some((t) => t.includes("SP01") && t.includes("Construction materials"))).toBe(
      true,
    );
    expect(options.some((t) => t.includes("建筑材料及构配件"))).toBe(false);
  });
});
