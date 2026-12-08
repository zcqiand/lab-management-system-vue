// 检测项目/检测参数两页左树导航（1.B⑫ batch 3，镜像 lab-nextjs 5897007 正典，
// react 9a4324a 同款回放；vue 仓 axios mock 基座同 categoryDictPages 先例）：
//   - objects 页左侧挂检测专项一级导航+计数（计数=该专项关联项目数；点击专项
//     经服务端 inspectionSpecialtyCode 过滤网格，再点已选中=清除回全部）；
//   - parameters 页左侧挂检测专项→检测项目两级树+节点计数（叶计数=该项目挂链
//     参数数【link 行去重】、父=子叶之和；无关联且无自带专项字段的项目落
//     「未分类」兜底组；点击经客户端 junction 反查过滤网格，页脚=过滤后行数）。
//     objects 页不设未分类：该页网格是服务端真切片（PAGE_SIZE=50），未关联
//     项目无服务端过滤参数=假导航（正典同款挂账另裁）。
// 树形/testid 同构 CategoryDictList 两级树先例（tree-node-<code>/tree-count-<code>）；
// 挂页面既有数据 fn 锚（M06.F02.I01 / M06.F03.I01），不新造树 ID。
// 锚纪律（B6 瞬窗/树源装载窗指纹同款）：计数断言全进 until 轮询包络。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { fnTest } from "../../fn";
import { mountWithProviders } from "../../helper";

// ———— fixtures（种子派生语义缩小版：SP01 两成员 P1/P2、SP07 一成员 P9、
// SP02 零条目恒显、P0 无归属落未分类） ————
const SPECIALTIES = [
  { code: "SP01", name: "水泥混凝土类", sortOrder: 1 },
  { code: "SP02", name: "零条目专项", sortOrder: 2 },
  { code: "SP07", name: "切换锚专项", sortOrder: 7 },
];
const OBJECTS = [
  { code: "P1", name: "水泥", inspectionSpecialtyCode: "SP01", sortOrder: 1 },
  { code: "P2", name: "钢筋", inspectionSpecialtyCode: "SP01", sortOrder: 2 },
  { code: "P9", name: "沥青", inspectionSpecialtyCode: "SP07", sortOrder: 9 },
  { code: "P0", name: "无归属项目", sortOrder: 0 },
];
const PARAMETERS = [
  { code: "IP-1", name: "强度", sourceType: "official", sortOrder: 1 },
  { code: "IP-2", name: "抗折", sourceType: "official", sortOrder: 2 },
  { code: "IP-9", name: "针入度", sourceType: "official", sortOrder: 9 },
  { code: "IP-3", name: "细度", sourceType: "custom", sortOrder: 3 },
];
const SPECIALTY_OBJECT_LINKS = [
  { inspectionSpecialtyCode: "SP01", inspectionObjectCode: "P1" },
  { inspectionSpecialtyCode: "SP01", inspectionObjectCode: "P2" },
  { inspectionSpecialtyCode: "SP07", inspectionObjectCode: "P9" },
];
// 叶计数语义：link 行去重——P1→{IP-1,IP-2}=2、P2→{IP-1}=1（IP-1 跨对象共享）
// → SP01 树父=子叶之和 3；页脚并集去重=2（两语义正典分立，react 实录在案）
const OBJECT_PARAM_LINKS = [
  { inspectionObjectCode: "P1", inspectionParameterCode: "IP-1" },
  { inspectionObjectCode: "P1", inspectionParameterCode: "IP-2" },
  { inspectionObjectCode: "P2", inspectionParameterCode: "IP-1" },
  { inspectionObjectCode: "P9", inspectionParameterCode: "IP-9" },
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

/** objects 列表 mock 服务端过滤（inspectionSpecialtyCode 语义）——adapter 收 params */
function installAdapters(): void {
  vi.mocked(axios.get).mockImplementation(async (url: string, config?: unknown) => {
    const u = String(url);
    const params = (config as { params?: Record<string, unknown> } | undefined)?.params;
    if (u.includes("/api/inspection/specialties")) {
      return { data: wrap(SPECIALTIES) } as never;
    }
    if (u.includes("/api/inspection/objects")) {
      const sc = params?.inspectionSpecialtyCode as string | undefined;
      const items = sc ? OBJECTS.filter((o) => o.inspectionSpecialtyCode === sc) : OBJECTS;
      return { data: wrap(items) } as never;
    }
    if (u.includes("/api/inspection/parameters")) {
      return { data: wrap(PARAMETERS) } as never;
    }
    if (u.includes("/api/inspection/standards")) {
      return { data: wrap([]) } as never;
    }
    if (u.includes("/api/inspection/links/specialty-object")) {
      return { data: wrap(SPECIALTY_OBJECT_LINKS) } as never;
    }
    if (u.includes("/api/inspection/links/object-parameter")) {
      return { data: wrap(OBJECT_PARAM_LINKS) } as never;
    }
    return { data: wrap([]) } as never;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  installAdapters();
});

afterEach(() => {
  vi.clearAllMocks();
});

/** 计数/行断言轮询包络（树源异步晚于树本体——装载窗指纹在案） */
async function until(fn: () => boolean, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeoutMs) throw new Error("until timeout");
    await new Promise((r) => setTimeout(r, 25));
    await flushPromises();
  }
  await flushPromises();
}

describe("检测项目页左树（检测专项导航+计数）", () => {
  fnTest(
    ["M06.F02.I01"],
    "专项导航树渲染计数过滤与清除（服务端 inspectionSpecialtyCode 语义）",
    async () => {
      const { default: List } =
        await import("@/features/inspection-capability/InspectionCapabilityList.vue");
      const wrapper = mountWithProviders(List, { props: { resource: "objects" } });
      await flushPromises();

      // 专项节点+计数（计数=关联项目数）；objects 页不设未分类组
      await until(() => wrapper.find('[data-testid="tree-count-SP01"]').text() === "2");
      expect(wrapper.find('[data-testid="tree-node-SP01"]').text()).toContain("水泥混凝土类");
      expect(wrapper.find('[data-testid="tree-count-SP07"]').text()).toBe("1");
      expect(wrapper.find('[data-testid="tree-node-__unlinked"]').exists()).toBe(false);

      // 点击专项 → 网格过滤到该专项项目（编辑按钮 aria-label=编辑 <code>）
      await wrapper.find('[data-testid="tree-node-SP01"]').trigger("click");
      await until(() => wrapper.find('[aria-label="编辑 P1"]').exists());
      expect(wrapper.find('[aria-label="编辑 P2"]').exists()).toBe(true);

      // 切换到 SP07 → SP01 行滤出
      await wrapper.find('[data-testid="tree-node-SP07"]').trigger("click");
      await until(() => wrapper.find('[aria-label="编辑 P9"]').exists());
      expect(wrapper.find('[aria-label="编辑 P1"]').exists()).toBe(false);

      // 再点已选中专项 → 清除回全部
      await wrapper.find('[data-testid="tree-node-SP07"]').trigger("click");
      await until(() => wrapper.find('[aria-label="编辑 P1"]').exists());
    },
  );
});

describe("检测参数页左树（专项→项目两级+节点计数）", () => {
  fnTest(["M06.F03.I01"], "两级树计数叶过滤专项两跳与未分类（页脚=过滤后行数）", async () => {
    const { default: List } =
      await import("@/features/inspection-capability/InspectionCapabilityList.vue");
    const wrapper = mountWithProviders(List, { props: { resource: "parameters" } });
    await flushPromises();

    // 叶计数=挂链参数数（去重）；父=子叶之和；零条目专项恒显；未分类组在
    await until(() => wrapper.find('[data-testid="tree-count-P1"]').text() === "2");
    expect(wrapper.find('[data-testid="tree-count-SP01"]').text()).toBe("3");
    expect(wrapper.find('[data-testid="tree-count-P9"]').text()).toBe("1");
    expect(wrapper.find('[data-testid="tree-count-SP07"]').text()).toBe("1");
    expect(wrapper.find('[data-testid="tree-count-SP02"]').text()).toBe("0");
    expect(wrapper.find('[data-testid="tree-node-__unlinked"]').exists()).toBe(true);

    // 点击专项父 → 两跳连通参数过滤（页脚=连通并集去重 2：IP-1/IP-2）
    await wrapper.find('[data-testid="tree-node-SP01"]').trigger("click");
    await until(() => wrapper.text().includes("共 2 条"));

    // 切换到 SP07 → 连通集翻转（IP-9 一条）
    await wrapper.find('[data-testid="tree-node-SP07"]').trigger("click");
    await until(() => wrapper.text().includes("共 1 条"));

    // 再点已选中专项 → 清除回全量（4）
    await wrapper.find('[data-testid="tree-node-SP07"]').trigger("click");
    await until(() => wrapper.text().includes("共 4 条"));

    // 点击项目叶 → 该项目挂链参数（IP-1/IP-2 两行）
    await wrapper.find('[data-testid="tree-node-P1"]').trigger("click");
    await until(() => wrapper.text().includes("共 2 条"));
    expect(wrapper.find('[aria-label="编辑 IP-1"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="编辑 IP-2"]').exists()).toBe(true);
  });
});
