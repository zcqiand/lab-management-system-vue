// 计算方法列表「备注」列改名「说明」且 Markdown+公式经渲染非纯文本透传
// （1.B⑫ batch 3，镜像 lab-nextjs 5897007 正典，react 9a4324a 同款回放；
// 翻案 2026-11-18「列表不挂备注列」裁——用户原话「网格列表增加说明，即放
// 预览内容」为据。vue 翻译：markdown-it+katex 承接 react-markdown 形状，
// KaTeX CSS 组件内引入同 main.tsx 全局入口语义）。
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { fnTest } from "../../fn";
import { mountWithProviders } from "../../helper";

const CALC_RULES = [
  {
    id: "cr-OBJ-1-P-1",
    inspectionObjectCode: "OBJ-1",
    inspectionParameterCode: "P-1",
    testingStandardCode: "GB 175-2023",
    algorithmType: "compressive_strength",
    specimenCount: 3,
    remark: "强度取 **算术平均** $f_{cu} = \\frac{F}{A}$",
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

/** 列头/渲染轮询包络（异步装载窗同款锚纪律） */
async function until(fn: () => boolean, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeoutMs) throw new Error("until timeout");
    await new Promise((r) => setTimeout(r, 25));
    await flushPromises();
  }
  await flushPromises();
}

function installAdapters(): void {
  vi.mocked(axios.get).mockImplementation(async (url: string) => {
    const u = String(url);
    if (u.includes("/api/calculation-methods")) return { data: wrap(CALC_RULES) } as never;
    if (u.includes("/api/inspection/objects")) return { data: wrap([]) } as never;
    if (u.includes("/api/inspection/parameters")) return { data: wrap([]) } as never;
    if (u.includes("/api/inspection/standards")) return { data: wrap([]) } as never;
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

describe("M06.F05 计算方法说明列", () => {
  fnTest(["M06.F05.I01"], "备注列改名说明且公式经 KaTeX 渲染非纯文本透传", async () => {
    const { default: List } =
      await import("@/features/inspection-capability/CalculationMethodList.vue");
    const wrapper = mountWithProviders(List);
    await flushPromises();

    // 列头：备注 → 说明（正典形状）
    await until(() => wrapper.text().includes("计算方法维护"));
    const heads = wrapper.findAll("thead th, [role='columnheader']");
    expect(heads.map((h) => h.text())).toContain("说明");
    expect(heads.map((h) => h.text())).not.toContain("备注");

    // 公式渲染：KaTeX DOM 非纯文本透传（remark 含 $...$ 行内公式）
    await until(() => wrapper.find(".katex").exists());
  });
});
