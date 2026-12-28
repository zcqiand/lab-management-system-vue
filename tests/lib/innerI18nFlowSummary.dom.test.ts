// 六语内页波 R-C（2026-12-28，Phase 1 UI chrome）：流程/任务/报告四页/汇总页
// 词条与接线。工程设施测试（不挂功能 ID）：默认 zh-CN 保持既有字面量；
// 切 en 后即时重译。镜像 lab-react tests/lib/innerI18nFlowSummary.dom.test.tsx
// （词条正典 lab-nextjs inner-*-messages.ts；本仓差异见 catalog 内注记）。
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import ReportReviewPage from "@/pages/ReportReviewPage.vue";
import SummaryList from "@/features/summary/SummaryList.vue";
import TaskAssignmentList from "@/features/task-assignment/TaskAssignmentList.vue";
import { mountWithProviders } from "../helper";
import { DEFAULT_LOCALE, setLocale, t } from "@/i18n";
import { flowStageLabel } from "@/lib/flow-labels";

vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import axios, { type AxiosRequestConfig } from "axios";

function wrap(arr: unknown[]): { items: unknown[]; page: number; pageSize: number; total: number } {
  return { items: arr, page: 1, pageSize: arr.length, total: arr.length };
}

// 任务分配页 fixture 行（1 行：安排按钮开弹窗 + 待安排占位）
const TASK_ROW = {
  id: "r-1",
  commissionCode: "WT-2026-002",
  projectName: "项目A",
  flowStatus: "task_assignment",
  result: null,
  assigneeName: "",
  plannedTestDate: null,
};

const SUMMARY = {
  summaryName: "汇总",
  columns: [
    { key: "commissionCode", label: "委托编号" },
    { key: "flowStatus", label: "流程状态" },
  ],
  rows: [],
};

const STATS = {
  contractCount: 4,
  receiptCount: 5,
  sampleCount: 6,
  pendingTaskCount: 7,
  reportCountByStatus: { draft: 1, reviewing: 2, issued: 3 },
  todayTestCount: 8,
  reportOutputByStatus: { generated: 1, pending: 2, issued: 3 },
  qualifiedRateByMaterial: {
    concrete: { rate: 0.9, pass: 9, total: 10 },
    rebar: { rate: 0.8, pass: 8, total: 10 },
    sand: { rate: 0.7, pass: 7, total: 10 },
  },
  funnelByStage: {
    pending_collect: 1,
    received: 2,
    testing: 3,
    reporting: 4,
    reviewing: 5,
    issued: 6,
  },
};

// 数据面：报告 4 阶段队列空（空态 + 表头断言）；任务分配队列 1 行；
// summary/stats 满形状（仪表盘卡片 + 漏斗 + 核心指标全穿透）。
beforeEach(async () => {
  vi.mocked(axios.get).mockImplementation(async (url: string, config?: AxiosRequestConfig) => {
    const u = String(url);
    if (u.includes("/api/summary/stats")) {
      return { data: STATS } as never;
    }
    if (u.includes("/api/summary")) {
      return { data: SUMMARY } as never;
    }
    if (u.includes("/api/receipts")) {
      // orval 生成物走 axios.get(url, { params })——flowStatus 在 config.params
      const flow = (config?.params as { flowStatus?: string } | undefined)?.flowStatus;
      const items = flow === "task_assignment" ? [TASK_ROW] : [];
      return { data: wrap(items) } as never;
    }
    return { data: wrap([]) } as never;
  });
  vi.mocked(axios.post).mockImplementation(async () => ({ data: [] }) as never);
  vi.mocked(axios.put).mockImplementation(async () => ({ data: {} }) as never);
  setLocale(DEFAULT_LOCALE);
});

/** 装载节奏：flush + 50ms 定窗 + flush（既有 dict/contracts 测试同款） */
async function settle(): Promise<void> {
  await flushPromises();
  await new Promise((r) => setTimeout(r, 50));
  await flushPromises();
}

function mountPage(component: unknown) {
  return mountWithProviders(component as never, { attachTo: document.body });
}

describe("六语内页波 R-C：词目录", () => {
  it("flow/task/report/dash 键 zh-CN 原字面量且 en 可用", () => {
    expect(t("flow.stage.receiving")).toBe("接样中");
    expect(t("flow.stage.completed")).toBe("已归档");
    expect(t("flow.result.pass")).toBe("合格");
    expect(t("flow.result.fail")).toBe("不合格");
    expect(t("flow.emptyStage", { stage: "接样中" })).toBe("暂无「接样中」环节的单据");
    expect(t("flow.actionNotice", { action: "提交", count: 1 })).toBe("已提交 1 条");
    expect(t("flow.submitted.desc", { stage: "批准中" })).toBe(
      "已提交至「批准中」且未被处理的单据，可由提交人主动撤回",
    );
    expect(t("flow.batchWithdraw", { count: 2 })).toBe("批量撤回（2）");
    expect(t("flow.col.commissionCode")).toBe("委托书编号");
    expect(t("flow.col.result")).toBe("检测结果");
    expect(t("flow.action.return")).toBe("退回");
    // vue 仓既有字面量是「任务分配」（PageHeader title，既有 dom 测试钉住），
    // react 正典是「任务安排」（弹窗标题走 task.dialogTitle 不变）——
    // 方案 A zh-CN 本仓化，其余五语保持正典。
    expect(t("task.title")).toBe("任务分配");
    expect(t("task.dialogTitle", { code: "WT-1" })).toBe("任务安排 — WT-1");
    expect(t("task.assignee")).toBe("检测人员");
    expect(t("task.plannedDate")).toBe("计划检测日期");
    expect(t("task.unassigned")).toBe("待安排");
    expect(t("task.assigneePlaceholder")).toBe("如：张三");
    expect(t("task.assign")).toBe("安排");
    expect(t("task.cancel")).toBe("取消任务");
    expect(t("report.review.title")).toBe("报告审核");
    expect(t("report.review.submit")).toBe("审核通过");
    expect(t("report.approve.title")).toBe("报告批准");
    // vue 仓既有字面量是「归档完成」（归档页 submit-label，既有 dom 测试钉住），
    // react 正典是「归档」——方案 A zh-CN 本仓化。
    expect(t("report.archive.title")).toBe("报告归档");
    expect(t("report.archive.submit")).toBe("归档完成");
    expect(t("dash.summaryTitle")).toBe("报告汇总");
    // vue 仓既有字面量（PageHeader description），react 正典是
    // 「M05.F01 报告汇总表（按报告类别 categoryCode 过滤）」——本仓化。
    expect(t("dash.summaryDesc")).toBe("按报告类别汇总报告产出与结论");
    expect(t("dash.categoryLabel")).toBe("报告类别");
    expect(t("dash.category.rc")).toBe("建材检测（RC）");
    expect(t("dash.contractCount")).toBe("合同数");
    expect(t("dash.byStatus")).toBe("按状态分布");
    expect(t("dash.draftCount", { count: 1 })).toBe("草稿：1");
    expect(t("dash.metricsTitle")).toBe("核心指标");
    expect(t("dash.todayTests")).toBe("今日试验总数");
    expect(t("dash.qualifiedRate")).toBe("检测合格率");
    expect(t("dash.funnelTitle")).toBe("试验任务状态");
    expect(t("dash.total", { count: 3 })).toBe("合计 3 项");
    expect(t("dash.totalLine", { count: 2, name: "汇总" })).toBe("共 2 条 — 汇总");
    expect(t("dash.noTasks")).toBe("当前无任务");
    expect(flowStageLabel("receiving")).toBe("接样中");
    expect(flowStageLabel("task_assignment")).toBe("分配中");

    setLocale("en");
    expect(t("flow.stage.receiving")).toBe("Receiving");
    expect(t("flow.result.pass")).toBe("Pass");
    expect(t("flow.actionNotice", { action: "Submit", count: 1 })).toBe("Submit 1 item(s)");
    expect(t("task.title")).toBe("Task Assignment");
    expect(t("task.dialogTitle", { code: "WT-1" })).toBe("Task Assignment — WT-1");
    expect(t("task.assignee")).toBe("Assignee");
    expect(t("task.plannedDate")).toBe("Planned Test Date");
    expect(t("task.unassigned")).toBe("Unassigned");
    expect(t("task.assigneePlaceholder")).toBe("e.g. Zhang San");
    expect(t("report.review.title")).toBe("Report Review");
    expect(t("report.review.submit")).toBe("Approve");
    expect(t("report.archive.title")).toBe("Report Archiving");
    expect(t("report.archive.submit")).toBe("Archive");
    expect(t("dash.summaryTitle")).toBe("Report Summary");
    expect(t("dash.categoryLabel")).toBe("Report Category");
    expect(t("dash.contractCount")).toBe("Contracts");
    expect(t("dash.draftCount", { count: 1 })).toBe("Draft: 1");
    expect(t("dash.total", { count: 3 })).toBe("Total 3 items");
    expect(flowStageLabel("receiving")).toBe("Receiving");
    expect(flowStageLabel("task_assignment")).toBe("Assigning");
  });
});

describe("六语内页波 R-C：报告 4 阶段页（共享 ReportPhasePage）", () => {
  it("zh-CN 默认面保持既有字面量（报告审核页）", async () => {
    const page = mountPage(ReportReviewPage);
    await settle();
    expect(page.find("h1").text()).toBe("报告审核");
    expect(page.find('input[placeholder="按委托书编号搜索"]').exists()).toBe(true);
    expect(page.text()).toContain("搜索");
    expect(page.text()).toContain("审核通过（0）");
    expect(page.text()).toContain("（无数据）");
    const heads = page.findAll('[role="columnheader"]').map((h) => h.text());
    expect(heads).toContain("委托书编号");
    expect(heads).toContain("工程名称");
    expect(heads).toContain("检测结果");
    expect(heads).toContain("流程状态");
    expect(heads).toContain("操作");
    page.unmount();
    document.body.innerHTML = "";
  });

  it("en 下报告审核页走六语目录（标题/搜索/批量按钮/表头）", async () => {
    setLocale("en");
    const page = mountPage(ReportReviewPage);
    await settle();
    expect(page.find("h1").text()).toBe("Report Review");
    // 未接词条的字面量（占位符/工程名称/流程状态）保持原样
    expect(page.find('input[placeholder="按委托书编号搜索"]').exists()).toBe(true);
    expect(page.text()).toContain("Search");
    // 批量按钮：vue 模板是全角括号字面量（react 正典批量键不接于此，仅 submitLabel 目录化）
    expect(page.text()).toContain("Approve（0）");
    const heads = page.findAll('[role="columnheader"]').map((h) => h.text());
    expect(heads).toContain("Commission Code");
    expect(heads).toContain("Result");
    expect(heads).toContain("Actions");
    // 全选 checkbox aria-label 走目录
    const selectAll = page.find('[aria-label="Select all"]');
    expect(selectAll.exists()).toBe(true);
    page.unmount();
    document.body.innerHTML = "";
  });
});

describe("六语内页波 R-C：任务分配页", () => {
  it("zh-CN 默认面保持既有字面量（标题/待安排/弹窗）", async () => {
    const page = mountPage(TaskAssignmentList);
    await settle();
    expect(page.find("h1").text()).toBe("任务分配");
    expect(page.text()).toContain("待安排");
    expect(page.text()).toContain("分配中");
    // 弹窗：安排按钮开弹窗，标题/标签走目录
    await page.find('button[data-fn="M03.F02.I01"]').trigger("click");
    await settle();
    expect(page.text()).toContain("任务安排 — WT-2026-002");
    const labels = page.findAll("[data-teleport-stub] label");
    expect(labels.length).toBe(2);
    expect(labels[0].text()).toContain("检测人员 *");
    expect(labels[1].text()).toContain("计划检测日期 *");
    expect(page.find('input[placeholder="如：张三"]').exists()).toBe(true);
    page.unmount();
    document.body.innerHTML = "";
  });

  it("en 下任务分配页走六语目录（标题/待安排/弹窗/占位符）", async () => {
    setLocale("en");
    const page = mountPage(TaskAssignmentList);
    await settle();
    expect(page.find("h1").text()).toBe("Task Assignment");
    expect(page.text()).toContain("Unassigned");
    expect(page.text()).toContain("Assigning");
    await page.find('button[data-fn="M03.F02.I01"]').trigger("click");
    await settle();
    expect(page.text()).toContain("Task Assignment — WT-2026-002");
    const labels = page.findAll("[data-teleport-stub] label");
    expect(labels[0].text()).toContain("Assignee *");
    expect(labels[1].text()).toContain("Planned Test Date *");
    expect(page.find('input[placeholder="e.g. Zhang San"]').exists()).toBe(true);
    page.unmount();
    document.body.innerHTML = "";
  });
});

describe("六语内页波 R-C：汇总/仪表盘页", () => {
  it("zh-CN 默认面保持既有字面量", async () => {
    const page = mountPage(SummaryList);
    await settle();
    expect(page.find("h1").text()).toBe("报告汇总");
    expect(page.text()).toContain("报告类别");
    expect(page.text()).toContain("建材检测（RC）");
    expect(page.text()).toContain("暂无报告");
    expect(page.text()).toContain("合同数");
    expect(page.text()).toContain("接样数");
    expect(page.text()).toContain("样品数");
    expect(page.text()).toContain("待办任务");
    expect(page.text()).toContain("按状态分布");
    expect(page.text()).toContain("草稿：1");
    expect(page.text()).toContain("核心指标");
    expect(page.text()).toContain("今日试验总数");
    expect(page.text()).toContain("报告产出量");
    expect(page.text()).toContain("检测合格率");
    expect(page.text()).toContain("试验任务状态");
    expect(page.text()).toContain("待取样");
    expect(page.text()).toContain("合计 21 项");
    page.unmount();
    document.body.innerHTML = "";
  });

  it("en 下汇总页与仪表盘走六语目录", async () => {
    setLocale("en");
    const page = mountPage(SummaryList);
    await settle();
    expect(page.find("h1").text()).toBe("Report Summary");
    expect(page.text()).toContain("Report Category");
    expect(page.text()).toContain("Building Materials (RC)");
    expect(page.text()).toContain("No reports");
    expect(page.text()).toContain("Contracts");
    expect(page.text()).toContain("Receipts");
    expect(page.text()).toContain("Pending Tasks");
    expect(page.text()).toContain("By Status");
    expect(page.text()).toContain("Draft: 1");
    expect(page.text()).toContain("Key Metrics");
    expect(page.text()).toContain("Tests Today");
    expect(page.text()).toContain("Reports Produced");
    expect(page.text()).toContain("Pass Rate");
    expect(page.text()).toContain("Test Task Status");
    expect(page.text()).toContain("Pending Sampling");
    expect(page.text()).toContain("Total 21 items");
    page.unmount();
    document.body.innerHTML = "";
  });
});
