// 六语内页波 R-B（2026-12-28，Phase 1 UI chrome）：字典维护页/合同页词条与接线。
// 工程设施测试（不挂功能 ID）：默认 zh-CN 保持既有字面量；切 en 后即时重译。
// 镜像 lab-react tests/lib/innerI18nDictContracts.dom.test.tsx（词条正典
// lab-nextjs inner-*-messages.ts；本仓差异见 catalog 内注记）。
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import BrandsPage from "@/pages/BrandsPage.vue";
import ContractsList from "@/features/contracts/ContractsList.vue";
import { mountWithProviders } from "../helper";
import { DEFAULT_LOCALE, setLocale, t } from "@/i18n";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import axios from "axios";

function wrap(arr: unknown[]): { items: unknown[]; page: number; pageSize: number; total: number } {
  return { items: arr, page: 1, pageSize: arr.length, total: arr.length };
}

const INSPECTION_OBJECTS = [{ code: "P1", name: "水泥", sortOrder: 1 }];

// 数据面：objects 供 1 条（objects 空 ⇒ 新建按钮 disabled）；专项/关联/catalog
// 列表/contracts 列表全空——词条/接线断言不依赖数据行。
beforeEach(async () => {
  vi.mocked(axios.get).mockImplementation(async (url: string) => {
    const u = String(url);
    if (u.includes("/api/inspection/objects")) {
      return { data: wrap(INSPECTION_OBJECTS) } as never;
    }
    return { data: wrap([]) } as never;
  });
  vi.mocked(axios.post).mockImplementation(async () => ({ data: {} }) as never);
  setLocale(DEFAULT_LOCALE);
});

/** 装载节奏：flush + 50ms 定窗 + flush（既有 dict/contracts 测试同款） */
async function settle(): Promise<void> {
  await flushPromises();
  await new Promise((r) => setTimeout(r, 50));
  await flushPromises();
}

function mountDict(component: unknown) {
  return mountWithProviders(component as never, { attachTo: document.body });
}

describe("六语内页波 R-B：词目录", () => {
  it("dict/contracts 键 zh-CN 原字面量且 en 可用", () => {
    expect(t("dict.brands.title")).toBe("牌号维护");
    expect(t("dict.models.title")).toBe("型号维护");
    expect(t("dict.specifications.title")).toBe("规格维护");
    expect(t("dict.grades.title")).toBe("等级维护");
    expect(t("dict.entity.brands")).toBe("牌号");
    expect(t("dict.dialog.create", { entity: "牌号" })).toBe("新建牌号");
    expect(t("dict.dialog.edit", { entity: "牌号" })).toBe("编辑牌号");
    expect(t("dict.objectsHeader")).toBe("检测项目");
    expect(t("dict.noObjects")).toBe("暂无检测项目");
    expect(t("dict.unlinked")).toBe("未分类");
    expect(t("dict.noData")).toBe("暂无数据");
    expect(t("dict.selectObject")).toBe("请选择左侧检测项目");
    expect(t("dict.selectObjectFirst")).toBe("请先选择左侧检测项目");
    expect(t("dict.deleteTitle")).toBe("删除确认");
    expect(t("dict.deleteMessage", { name: "X" })).toBe("确定删除「X」？");
    expect(t("dict.code")).toBe("编码");
    expect(t("dict.name")).toBe("名称");
    expect(t("dict.remark")).toBe("备注");

    expect(t("contracts.title")).toBe("合同管理");
    // vue 仓既有字面量（PageHeader description），与 react 的
    // 「M02.F01 合同 CRUD 与工程信息维护」不同——方案 A zh-CN 本仓化。
    expect(t("contracts.subtitle")).toBe("委托合同登记与工程信息维护");
    expect(t("contracts.new")).toBe("新建合同");
    expect(t("contracts.createTitle")).toBe("新建合同");
    expect(t("contracts.createDesc")).toBe("创建一条合同记录（带 * 字段必填）。");
    expect(t("contracts.editTitleWithCode", { code: "C-1" })).toBe("编辑合同 C-1");
    expect(t("contracts.editDesc")).toBe("修改合同字段后保存。");
    expect(t("contracts.deleteTitle")).toBe("删除合同");
    expect(t("contracts.deleteConfirm", { code: "C-1" })).toBe(
      "确认删除合同 C-1？此操作不可撤销。",
    );
    expect(t("contracts.filters.allStatuses")).toBe("全部状态");
    expect(t("contracts.filters.active")).toBe("在用");
    expect(t("contracts.filters.archived")).toBe("已归档");
    expect(t("contracts.filters.searchPlaceholder")).toBe("按合同编号 / 项目名称搜索");
    expect(t("contracts.col.code")).toBe("合同编号");
    expect(t("contracts.col.projectName")).toBe("项目名称");
    expect(t("contracts.col.clientUnit")).toBe("委托单位");
    expect(t("contracts.col.witness")).toBe("见证人");
    expect(t("contracts.col.signedDate")).toBe("签订日期");
    expect(t("contracts.noData")).toBe("（无数据）");
    expect(t("contracts.field.code")).toBe("合同编号 *");
    expect(t("contracts.field.entrustedDate")).toBe("签订日期 (YYYY-MM-DD)");
    expect(t("contracts.field.specialty")).toBe("检测专项");
    expect(t("contracts.field.notSelected")).toBe("未选择");
    expect(t("contracts.field.clientUnit")).toBe("委托单位 *");
    expect(t("contracts.field.projectName")).toBe("项目名称 *");
    expect(t("contracts.field.projectLocation")).toBe("项目地点");
    expect(t("contracts.field.constructionUnit")).toBe("施工单位 *");
    expect(t("contracts.field.buildingUnit")).toBe("建设单位");
    expect(t("contracts.field.supervisorUnit")).toBe("监理单位");
    // vue 仓既有字面量是「送检人 / 送检人电话」，react 正典是「检测人 / 检测人
    // 电话」——方案 A zh-CN 本仓化，其余五语保持正典。
    expect(t("contracts.field.inspectionPerson")).toBe("送检人");
    expect(t("contracts.field.inspectionPhone")).toBe("送检人电话");
    expect(t("contracts.field.witnessUnit")).toBe("见证单位 *");
    expect(t("contracts.field.witness")).toBe("见证人 *");
    expect(t("contracts.field.witnessPhone")).toBe("见证人电话");
    expect(t("contracts.field.contactPerson")).toBe("联系人");
    expect(t("contracts.field.contactPhone")).toBe("联系人电话");
    expect(t("contracts.status.active")).toBe("在用");
    expect(t("contracts.status.archived")).toBe("已归档");

    setLocale("en");
    expect(t("dict.brands.title")).toBe("Brand Maintenance");
    expect(t("dict.entity.brands")).toBe("Brand");
    expect(t("dict.dialog.create", { entity: "Brand" })).toBe("Create Brand");
    expect(t("dict.objectsHeader")).toBe("Test Items");
    expect(t("dict.unlinked")).toBe("Uncategorized");
    expect(t("dict.code")).toBe("Code");
    expect(t("dict.deleteMessage", { name: "X" })).toBe('Delete "X"?');
    expect(t("contracts.title")).toBe("Contract Management");
    expect(t("contracts.subtitle")).toBe(
      "M02.F01 Contract CRUD and project information maintenance",
    );
    expect(t("contracts.deleteTitle")).toBe("Delete Contract");
    expect(t("contracts.deleteConfirm", { code: "C-1" })).toBe(
      "Delete contract C-1? This action cannot be undone.",
    );
    expect(t("contracts.field.inspectionPerson")).toBe("Inspector");
    expect(t("contracts.field.inspectionPhone")).toBe("Inspector Phone");
    expect(t("contracts.filters.allStatuses")).toBe("All statuses");
    expect(t("contracts.noData")).toBe("(No data)");
  });
});

describe("六语内页波 R-B：组件", () => {
  it("zh-CN 默认面保持既有字面量（牌号页 + 合同页）", async () => {
    const page = mountDict(BrandsPage);
    await settle();
    expect(page.find("h1").text()).toBe("牌号维护");
    expect(page.text()).toContain("检测项目");
    expect(page.text()).toContain("未分类");
    expect(page.text()).toContain("水泥");
    // 新建弹窗：标题 + 表单标签
    const newButton = page.findAll("button").find((b) => b.text().trim() === "新建");
    expect(newButton).toBeTruthy();
    await newButton!.trigger("click");
    await settle();
    expect(page.text()).toContain("新建牌号");
    expect(page.text()).toContain("编码");
    expect(page.text()).toContain("名称");
    expect(page.text()).toContain("备注");
    page.unmount();
    document.body.innerHTML = "";

    const contracts = mountDict(ContractsList);
    await settle();
    expect(contracts.find("h1").text()).toBe("合同管理");
    expect(contracts.text()).toContain("委托合同登记与工程信息维护");
    expect(contracts.text()).toContain("新建合同");
    expect(contracts.text()).toContain("全部状态");
    expect(contracts.text()).toContain("搜索");
    expect(contracts.text()).toContain("合同编号");
    expect(contracts.text()).toContain("项目名称");
    expect(contracts.text()).toContain("签订日期");
    expect(contracts.text()).toContain("（无数据）");
    contracts.unmount();
    document.body.innerHTML = "";
  });

  it("en 下牌号页与合同页走六语目录", async () => {
    setLocale("en");
    const page = mountDict(BrandsPage);
    await settle();
    expect(page.find("h1").text()).toBe("Brand Maintenance");
    expect(page.text()).toContain("Test Items");
    expect(page.text()).toContain("Uncategorized");
    const newButton = page.findAll("button").find((b) => b.text().trim() === "New");
    expect(newButton).toBeTruthy();
    await newButton!.trigger("click");
    await settle();
    expect(page.text()).toContain("Create Brand");
    expect(page.text()).toContain("Code");
    expect(page.text()).toContain("Name");
    expect(page.text()).toContain("Remark");
    page.unmount();
    document.body.innerHTML = "";

    const contracts = mountDict(ContractsList);
    await settle();
    expect(contracts.find("h1").text()).toBe("Contract Management");
    expect(contracts.text()).toContain("New Contract");
    expect(contracts.text()).toContain("All statuses");
    expect(contracts.text()).toContain("Search");
    expect(contracts.text()).toContain("Contract Code");
    expect(contracts.text()).toContain("Project Name");
    expect(contracts.text()).toContain("Signing Date");
    expect(contracts.text()).toContain("(No data)");
    contracts.unmount();
    document.body.innerHTML = "";
  });
});
