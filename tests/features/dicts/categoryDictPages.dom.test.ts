// M04.F06-F09 型号/规格/等级/牌号维护 4 页 smoke（CategoryDictList 参数化）。
//
// 镜像 react 仓 tests/features/dicts/categoryDictPages.dom.test.tsx 12 个 fnTest。
// vue 仓不挂 msw（deps 未引入），用 vi.mock('axios') 拦截；fixture 数据走
// 内联字面量（与 react 仓 inspectionModels / inspectionBrands 同构）。
//
// helper.ts 把 <Teleport> 默认 stub 成 no-op；本文件 per-test 传
// `global: { stubs: { teleport: false } }` 覆盖，让 ConfirmDialog 内容渲染到
// wrapper，然后 wrapper.find('[data-testid=confirm-dialog]') 直接定位。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import type { VueWrapper } from "@vue/test-utils";
import { fnTest } from "../../fn";
import { mountWithProviders } from "../../helper";

const INSPECTION_OBJECTS = [
  { code: "P1", name: "水泥", sortOrder: 1 },
  { code: "P2", name: "钢筋（含焊接与机械连接）", sortOrder: 2 },
];

const INSPECTION_MODELS = [
  { id: "M1", code: "M1", name: "HRB400", inspectionObjectCode: "P2", sortOrder: 10, remark: "" },
  { id: "M2", code: "M2", name: "HRB500", inspectionObjectCode: "P2", sortOrder: 20, remark: "" },
];

const INSPECTION_BRANDS = [
  { id: "B1", code: "B1", name: "武钢", inspectionObjectCode: "P2", sortOrder: 10, remark: "" },
];

function wrap(arr: unknown[]): { items: unknown[]; page: number; pageSize: number; total: number } {
  return { items: arr, page: 1, pageSize: arr.length, total: arr.length };
}

// vi.mock 必须在 import 之上声明；axios 默认导出对象即可。
vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import axios from "axios";

// batch 2（1.B⑫ 镜像 nextjs 28fc8bb）fixtures：专项/关联/两级树计数
const INSPECTION_SPECIALTIES = [
  { code: "SP01", name: "水泥混凝土类", sortOrder: 1 },
  { code: "SP02", name: "零条目专项", sortOrder: 2 },
];
const SPECIALTY_OBJECT_LINKS = [
  { inspectionSpecialtyCode: "SP01", inspectionObjectCode: "P1" },
  { inspectionSpecialtyCode: "SP01", inspectionObjectCode: "P2" },
];
// 叶计数 fixture：P1=3 条、P2=2 条 → 树父 SP01=子叶之和 5、SP02=0 恒显
const INSPECTION_MODELS_T2 = [
  { id: "MA1", code: "MA1", name: "PMA-1", inspectionObjectCode: "P1", sortOrder: 10, remark: "" },
  { id: "MA2", code: "MA2", name: "PMA-2", inspectionObjectCode: "P1", sortOrder: 20, remark: "" },
  { id: "MA3", code: "MA3", name: "PMA-3", inspectionObjectCode: "P1", sortOrder: 30, remark: "" },
  { id: "MB1", code: "MB1", name: "PMB-1", inspectionObjectCode: "P2", sortOrder: 40, remark: "" },
  { id: "MB2", code: "MB2", name: "PMB-2", inspectionObjectCode: "P2", sortOrder: 50, remark: "" },
];
// 不切片钉 fixture：386 行 > 正典钉的 rules 切片阈值 200——fetchCounts 若带
// pageSize 会被切到 200，树计数读 200 ≠ 386 即红（react SEED 等级 386 同款）
const INSPECTION_GRADES_T2_386 = Array.from({ length: 386 }, (_, i) => ({
  id: `G${i + 1}`,
  code: `G${i + 1}`,
  name: `等级-${i + 1}`,
  inspectionObjectCode: "P1",
  sortOrder: i + 1,
  remark: "",
}));

/** axios.get 调用记录（不切片钉断言用） */
const GET_CALLS: Array<{ url: string; params: Record<string, unknown> | undefined }> = [];

interface AdapterOpts {
  models?: unknown[];
  grades?: unknown[];
  specialties?: unknown[];
  links?: unknown[];
  /** 模拟 rules catalog 真切片：带 pageSize 的调用只回前 pageSize 行 */
  sliceCatalog?: boolean;
}

function installAdapters(opts: AdapterOpts = {}): void {
  const models = opts.models ?? INSPECTION_MODELS;
  const grades = opts.grades ?? INSPECTION_MODELS;
  const specialties = opts.specialties ?? [];
  const links = opts.links ?? [];
  GET_CALLS.length = 0;
  vi.mocked(axios.get).mockImplementation(async (url: string, config?: unknown) => {
    const u = String(url);
    const params = (config as { params?: Record<string, unknown> } | undefined)?.params;
    GET_CALLS.push({ url: u, params });
    const sliced = (arr: unknown[]): unknown[] =>
      opts.sliceCatalog && typeof params?.pageSize === "number"
        ? arr.slice(0, params.pageSize)
        : arr;
    if (u.includes("/api/inspection/objects")) {
      return { data: wrap(INSPECTION_OBJECTS) } as never;
    }
    if (u.includes("/api/inspection/specialties")) {
      return { data: wrap(specialties) } as never;
    }
    if (u.includes("/api/inspection/links/specialty-object")) {
      return { data: wrap(links) } as never;
    }
    if (u.includes("/api/catalog/models")) {
      return { data: wrap(sliced(models)) } as never;
    }
    if (u.includes("/api/catalog/specs")) {
      return { data: wrap(sliced(models)) } as never;
    }
    if (u.includes("/api/catalog/grades")) {
      return { data: wrap(sliced(grades)) } as never;
    }
    if (u.includes("/api/catalog/brands")) {
      return { data: wrap(INSPECTION_BRANDS) } as never;
    }
    return { data: wrap([]) } as never;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  installAdapters();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** 复用的 mount 选项：业务组件需要 Teleport 子内容渲染到 wrapper
 *  把 <Teleport to="body"> 替换成 <div><slot /></div>，内容渲染到 wrapper 内
 *  （vue-test-utils 的 `false` 解 stub 在 Teleport 上无效，必须传自定义组件） */
const MOUNT_GLOBAL = {
  stubs: {
    teleport: { template: "<div data-teleport-stub><slot /></div>" },
  },
};

describe("M04.F06-F09 码表维护 4 页", () => {
  fnTest(
    ["M04.F06.I01"],
    "型号维护：渲染标题 + 检测项目树（vue 翻译 CategoryDictList 镜像 react）",
    async () => {
      const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
      const wrapper = mountWithProviders(CategoryDictList, {
        props: { endpoint: "/models", title: "型号维护", dataFn: "M04.F06.I01" },
        global: MOUNT_GLOBAL,
      });
      await flushPromises();
      await new Promise((r) => setTimeout(r, 50));
      await flushPromises();
      expect(wrapper.text()).toContain("型号维护");
      expect(wrapper.text()).toContain("水泥");
      expect(wrapper.text()).toContain("钢筋");
    },
  );

  fnTest(["M04.F07.I01"], "规格维护：渲染标题不炸", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/specifications", title: "规格维护", dataFn: "M04.F07.I01" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    expect(wrapper.text()).toContain("规格维护");
  });

  fnTest(["M04.F08.I01"], "等级维护：渲染标题不炸", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/grades", title: "等级维护", dataFn: "M04.F08.I01" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    expect(wrapper.text()).toContain("等级维护");
  });

  fnTest(["M04.F09.I01"], "牌号维护：渲染标题不炸", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/brands", title: "牌号维护", dataFn: "M04.F09.I01" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    expect(wrapper.text()).toContain("牌号维护");
  });

  fnTest(["M04.F06.I02"], "型号维护：新建按钮开弹窗（标题『新建型号』）", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/models", title: "型号维护", createDataFn: "M04.F06.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    createBtn!.element.click();
    await flushPromises();
    await new Promise((r) => setTimeout(r, 10));
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("新建型号");
  });

  fnTest(["M04.F06.I04"], "型号维护：行内删除按钮开确认弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/models", title: "型号维护", deleteDataFn: "M04.F06.I04" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const rebarBtn = wrapper.findAll("aside button").find((b) => b.text().includes("钢筋"));
    expect(rebarBtn).toBeTruthy();
    await rebarBtn!.trigger("click");
    await flushPromises();
    const delBtn = wrapper.findAll("button").find((b) => b.text() === "删除");
    expect(delBtn).toBeTruthy();
    await delBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("删除确认");
  });

  fnTest(["M04.F07.I02"], "规格维护：新建按钮开弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/specifications", title: "规格维护", createDataFn: "M04.F07.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("新建规格");
  });

  fnTest(["M04.F07.I04"], "规格维护：行内删除按钮开确认弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/specifications", title: "规格维护", deleteDataFn: "M04.F07.I04" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const rebarBtn = wrapper.findAll("aside button").find((b) => b.text().includes("钢筋"));
    expect(rebarBtn).toBeTruthy();
    await rebarBtn!.trigger("click");
    await flushPromises();
    const delBtn = wrapper.findAll("button").find((b) => b.text() === "删除");
    expect(delBtn).toBeTruthy();
    await delBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("删除确认");
  });

  fnTest(["M04.F08.I02"], "等级维护：新建按钮开弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/grades", title: "等级维护", createDataFn: "M04.F08.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("新建等级");
  });

  fnTest(["M04.F08.I04"], "等级维护：行内删除按钮开确认弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/grades", title: "等级维护", deleteDataFn: "M04.F08.I04" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const rebarBtn = wrapper.findAll("aside button").find((b) => b.text().includes("钢筋"));
    expect(rebarBtn).toBeTruthy();
    await rebarBtn!.trigger("click");
    await flushPromises();
    const delBtn = wrapper.findAll("button").find((b) => b.text() === "删除");
    expect(delBtn).toBeTruthy();
    await delBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("删除确认");
  });

  fnTest(["M04.F09.I02"], "牌号维护：新建按钮开弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/brands", title: "牌号维护", createDataFn: "M04.F09.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("新建牌号");
  });

  fnTest(["M04.F09.I03"], "牌号维护：行内删除按钮开确认弹窗", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/brands", title: "牌号维护", deleteDataFn: "M04.F09.I03" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();
    const rebarBtn = wrapper.findAll("aside button").find((b) => b.text().includes("钢筋"));
    expect(rebarBtn).toBeTruthy();
    await rebarBtn!.trigger("click");
    await flushPromises();
    const delBtn = wrapper.findAll("button").find((b) => b.text() === "删除");
    expect(delBtn).toBeTruthy();
    await delBtn!.trigger("click");
    await flushPromises();
    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain("删除确认");
  });
});
// Phase 1.2b Button 迁移回归锚（不挂功能 ID，工程设施测试）。
// 锁 3 件事：
//   1. <Button> 渲染 <button> 底层 —— 原有 findAll("button") / data-fn selector 零回归
//   2. $attrs 转发 —— data-fn 落到真实 <button>
//   3. link variant 不注入 size（无 h-8 / px-3），delete 用 text-destructive 设计 token
let lastWrapper: VueWrapper | null = null;
afterEach(() => {
  if (lastWrapper) {
    lastWrapper.unmount();
    lastWrapper = null;
  }
});

describe("Phase 1.2b — CategoryDictList <Button> 原语回归", () => {
  it("新建按钮：<Button variant=default> 渲染 <button>，CVA base inline-flex 活着，data-fn 落到真实 DOM", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    lastWrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/models", title: "型号维护", createDataFn: "M04.F06.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    const create = lastWrapper.find('button[data-fn="M04.F06.I02"]');
    expect(create.exists()).toBe(true);
    expect(create.classes()).toContain("inline-flex");
    // 调用方蓝色定制压过 CVA default 的 bg-primary（tailwind-merge）
    expect(create.classes()).toContain("bg-info");
    expect(create.classes()).not.toContain("bg-primary");
  });

  it("行内编辑/删除：<Button variant=link> 无 h-8/px-3，删除用 text-destructive token", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    lastWrapper = mountWithProviders(CategoryDictList, {
      props: {
        endpoint: "/models",
        title: "型号维护",
        editDataFn: "M04.F06.I02",
        deleteDataFn: "M04.F06.I04",
      },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    const rebarBtn = lastWrapper.findAll("aside button").find((b) => b.text().includes("钢筋"));
    expect(rebarBtn).toBeTruthy();
    await rebarBtn!.trigger("click");
    await flushPromises();

    const edit = lastWrapper.find('button[data-fn="M04.F06.I02"]');
    expect(edit.exists()).toBe(true);
    expect(edit.classes()).toContain("inline-flex");
    expect(edit.classes()).toContain("text-primary");
    expect(edit.classes()).not.toContain("h-8");
    expect(edit.classes()).not.toContain("px-3");

    const del = lastWrapper.find('button[data-fn="M04.F06.I04"]');
    expect(del.exists()).toBe(true);
    expect(del.classes()).toContain("text-destructive");
    expect(del.classes()).not.toContain("text-red-600");
    expect(del.classes()).not.toContain("h-8");
  });
});

// Phase 1.3b Input 迁移回归锚（不挂功能 ID，工程设施测试）。
// 锁：弹窗内 2 个 form <Input> 编码 + 名称 v-model 双向写回。
// （TypeSpec 迁移：契约 CreateCatalogEntryRequest.code 必填，新建表单补编码输入）
// 1.B⑫ batch 2（正典 28fc8bb）备注改 textarea 多行——Input 数 3→2，备注
// v-model 写回断言移到 textarea 形状钉（见 batch 2 describe）。
describe("Phase 1.3b — CategoryDictList 弹窗 <Input> 原语回归", () => {
  it("弹窗 2 个 form <Input>：编码 + 名称 v-model 双向写回（备注已改 textarea）", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    lastWrapper = mountWithProviders(CategoryDictList, {
      props: {
        endpoint: "/models",
        title: "型号维护",
        createDataFn: "M04.F06.I02",
      },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    // 开新建弹窗
    const createBtn = lastWrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();

    // 弹窗内的 2 个 <Input>：编码 + 名称（备注 textarea 化，不含 select 检测项目）
    const dialogInputs = lastWrapper.findAll('[data-teleport-stub] input:not([type="checkbox"])');
    expect(dialogInputs.length).toBe(2);

    // 第一个：编码（契约主键，新建必填）
    const codeInput = dialogInputs[0];
    expect(codeInput.classes()).toContain("h-9");
    await codeInput.setValue("HRB400E-CODE");
    expect((codeInput.element as HTMLInputElement).value).toBe("HRB400E-CODE");

    // 第二个：名称
    const nameInput = dialogInputs[1];
    await nameInput.setValue("HRB400E");
    expect((nameInput.element as HTMLInputElement).value).toBe("HRB400E");

    // 备注 v-model 写回（textarea 形状细节由 batch 2 形状钉承载）
    const remarkArea = lastWrapper.find("[data-teleport-stub] textarea");
    expect(remarkArea.exists()).toBe(true);
    await remarkArea.setValue("抗震钢筋");
    expect((remarkArea.element as HTMLTextAreaElement).value).toBe("抗震钢筋");
  });
});

// Phase 1.4 Label 迁移回归锚（不挂功能 ID，工程设施测试）。
// 锁：弹窗 4 个 <Label> 落成真实 <label>，调用方 text-xs 经 tailwind-merge
// 压过 Label 基类 text-sm（视觉不回归）。
// （TypeSpec 迁移：新建表单补「编码 *」label，3 → 4）
describe("Phase 1.4 — CategoryDictList 弹窗 <Label> 原语回归", () => {
  it("弹窗 4 个 <Label class=text-xs>：text-xs 压过基类 text-sm，font-medium 保留", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    lastWrapper = mountWithProviders(CategoryDictList, {
      props: {
        endpoint: "/models",
        title: "型号维护",
        createDataFn: "M04.F06.I02",
      },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await new Promise((r) => setTimeout(r, 50));
    await flushPromises();

    const createBtn = lastWrapper.findAll("button").find((b) => b.text() === "新建");
    await createBtn!.trigger("click");
    await flushPromises();

    const labels = lastWrapper.findAll("[data-teleport-stub] label");
    expect(labels.length).toBe(4);
    // 2026-11-02 批：code 留空走后端 coerce 生成（nextjs 同款），编码/名称去 * 必填标记
    expect(labels.map((l) => l.text())).toEqual(["检测项目", "编码", "名称", "备注"]);
    expect(labels[0].element.tagName).toBe("LABEL");
    // tailwind-merge：调用方 text-xs 压掉基类 text-sm
    expect(labels[0].classes()).toContain("text-xs");
    expect(labels[0].classes()).not.toContain("text-sm");
    // 基类其余部分活着
    expect(labels[0].classes()).toContain("font-medium");
    expect(labels[0].classes()).toContain("peer-disabled:opacity-70");
    // 调用方布局 class 仍在
    expect(labels[0].classes()).toContain("mb-1");
    expect(labels[0].classes()).toContain("block");
  });
});

// 1.B⑫ batch 1（镜像 lab-nextjs 5824aff 正典裁定，react a0f5d52 同款）：码表
// 四页摘开发期 hint 文案——生产界面不挂开发期导览；CategoryDictList 组件
// hint? 可选 prop 保留=组件能力不删（正典同款）。
// 工程钉不挂 fn ID（同正典纪律）。
describe("码表页不渲染开发期 hint 文案", () => {
  const CASES = [
    { endpoint: "/models", title: "型号维护", import: () => import("@/pages/ModelsPage.vue") },
    {
      endpoint: "/specifications",
      title: "规格维护",
      import: () => import("@/pages/SpecificationsPage.vue"),
    },
    { endpoint: "/grades", title: "等级维护", import: () => import("@/pages/GradesPage.vue") },
    { endpoint: "/brands", title: "牌号维护", import: () => import("@/pages/BrandsPage.vue") },
  ] as const;

  for (const c of CASES) {
    it(`${c.title}页不渲染「实体码表」hint`, async () => {
      const { default: Page } = await c.import();
      const wrapper = mountWithProviders(Page, { global: MOUNT_GLOBAL });
      await flushPromises();
      await new Promise((r) => setTimeout(r, 50));
      await flushPromises();
      expect(wrapper.text()).not.toMatch(/实体码表/);
    });
  }
});

// ———— batch 2：左树两级化（1.B⑫ 镜像 nextjs 28fc8bb，react c6bc081 同款回放） ————
// 树形/testid 同 react：tree-node-<code>/tree-count-<code>；父=专项（子叶计数之和）、
// 叶=项目（该项目当前码表条目数，来自全量拉一次不切片）；无关联项目落「未分类」
// 兜底组；零条目专项也上树且计数 0 恒显；折叠/展开徽标恒在。
// 锚纪律（react batch 2 B6 瞬窗在册指纹同款）：计数/叶断言全进 until 轮询包络，
// 裸断言禁跟在装载敏感点之后。
async function until(fn: () => boolean, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeoutMs) throw new Error("until timeout");
    await new Promise((r) => setTimeout(r, 25));
    await flushPromises();
  }
  await flushPromises();
}

const T2_OPTS = {
  models: INSPECTION_MODELS_T2,
  specialties: INSPECTION_SPECIALTIES,
  links: SPECIALTY_OBJECT_LINKS,
} as const;

describe("1.B⑫ batch 2 — 左树两级化", () => {
  fnTest(
    ["M04.F06.I01"],
    "两级树渲染计数与未分类缺位（专项父+项目叶+零条目专项恒显）",
    async () => {
      const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
      installAdapters({ ...T2_OPTS });
      const wrapper = mountWithProviders(CategoryDictList, {
        props: { endpoint: "/models", title: "型号维护", dataFn: "M04.F06.I01" },
        global: MOUNT_GLOBAL,
      });
      await flushPromises();

      // 计数进轮询包络（树源异步晚于树本体——装载窗指纹在案）
      await until(() => wrapper.find('[data-testid="tree-count-SP01"]').text() === "5");
      expect(wrapper.find('[data-testid="tree-node-SP01"]').text()).toContain("水泥混凝土类");
      expect(wrapper.find('[data-testid="tree-count-P1"]').text()).toBe("3");
      expect(wrapper.find('[data-testid="tree-count-P2"]').text()).toBe("2");
      // 零条目专项也上树且计数 0 恒显
      expect(wrapper.find('[data-testid="tree-count-SP02"]').text()).toBe("0");
      // 真关联全覆盖 → 「未分类」兜底组不得凭空出现
      expect(wrapper.find('[data-testid="tree-node-__unlinked"]').exists()).toBe(false);
    },
  );

  fnTest(
    ["M04.F08.I01"],
    "计数全量拉取不被切片截断（386 行>阈值 200，fetchCounts 禁带 pageSize）",
    async () => {
      const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
      installAdapters({
        grades: INSPECTION_GRADES_T2_386,
        specialties: INSPECTION_SPECIALTIES,
        links: SPECIALTY_OBJECT_LINKS,
        sliceCatalog: true,
      });
      const wrapper = mountWithProviders(CategoryDictList, {
        props: { endpoint: "/grades", title: "等级维护", dataFn: "M04.F08.I01" },
        global: MOUNT_GLOBAL,
      });
      await flushPromises();

      // 切片模拟下，fetchCounts 只有不带 pageSize 才拿得到 386 全量
      await until(() => wrapper.find('[data-testid="tree-count-P1"]').text() === "386");
      expect(wrapper.find('[data-testid="tree-count-SP01"]').text()).toBe("386");
    },
  );

  fnTest(
    ["M04.F06.I01"],
    "叶子点击选中切换列表（服务端 inspectionObjectCode 过滤语义）",
    async () => {
      const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
      installAdapters({ ...T2_OPTS });
      const wrapper = mountWithProviders(CategoryDictList, {
        props: { endpoint: "/models", title: "型号维护", dataFn: "M04.F06.I01" },
        global: MOUNT_GLOBAL,
      });
      await flushPromises();
      await until(() => wrapper.find('[data-testid="tree-node-P2"]').exists());

      await wrapper.find('[data-testid="tree-node-P2"]').trigger("click");
      await flushPromises();
      const p2Call = [...GET_CALLS].reverse().find((c) => c.url.includes("/api/catalog/models"));
      expect(p2Call?.params?.inspectionObjectCode).toBe("P2");
      await until(() => wrapper.text().includes("PMB-1"));

      await wrapper.find('[data-testid="tree-node-P1"]').trigger("click");
      await flushPromises();
      const p1Call = [...GET_CALLS].reverse().find((c) => c.url.includes("/api/catalog/models"));
      expect(p1Call?.params?.inspectionObjectCode).toBe("P1");
      await until(() => wrapper.text().includes("PMA-1"));
    },
  );

  fnTest(["M04.F06.I01"], "父节点折叠展开徽标恒在", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    installAdapters({ ...T2_OPTS });
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/models", title: "型号维护", dataFn: "M04.F06.I01" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await until(() => wrapper.find('[data-testid="tree-count-SP01"]').text() === "5");

    // 折叠：叶隐藏，父计数徽标恒在
    await wrapper.find('[data-testid="tree-node-SP01"]').trigger("click");
    await flushPromises();
    expect(wrapper.find('[data-testid="tree-node-P1"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="tree-count-SP01"]').text()).toBe("5");

    // 展开：叶回归
    await wrapper.find('[data-testid="tree-node-SP01"]').trigger("click");
    await flushPromises();
    expect(wrapper.find('[data-testid="tree-node-P1"]').exists()).toBe(true);
  });

  fnTest(["M04.F06.I02"], "新建弹窗形状钉（w-[768px]+备注 textarea rows=4）", async () => {
    const { default: CategoryDictList } = await import("@/features/dicts/CategoryDictList.vue");
    installAdapters({ ...T2_OPTS });
    const wrapper = mountWithProviders(CategoryDictList, {
      props: { endpoint: "/models", title: "型号维护", createDataFn: "M04.F06.I02" },
      global: MOUNT_GLOBAL,
    });
    await flushPromises();
    await until(() => wrapper.find('[data-testid="tree-node-P1"]').exists());

    const createBtn = wrapper.findAll("button").find((b) => b.text() === "新建");
    expect(createBtn).toBeTruthy();
    await createBtn!.trigger("click");
    await flushPromises();

    const dialog = wrapper.find('[data-testid="confirm-dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.classes()).toContain("w-[768px]");
    const remarkArea = dialog.find("textarea");
    expect(remarkArea.exists()).toBe(true);
    expect(remarkArea.attributes("rows")).toBe("4");
    expect(remarkArea.classes()).toContain("resize-y");
  });
});
