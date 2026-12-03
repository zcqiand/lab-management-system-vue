// SampleExtFieldsModal <button> 原语回归（print 直连批 2026-12-03 镜像 react fc6c504
// 后形状：手写 overlay + raw button，react 同款 2 按钮——react 现行版 header 无 ×）。
//
// SampleExtFieldsModal.vue（2 buttons，全部 raw <button>）：
//   - 取消（footer 左）
//   - 保存并预览（footer 右，bg-blue-600；loading 时禁用并显示「保存中…」）
//
// ReportPreviewModal 的按钮/打印分流回归已由 pdfPreviewModal.dom.test.ts
// （print 直连 8 例）接管——本文件不再重复挂 ReportPreviewModal。
//
// 不挂功能 ID（regression-anchor 模式 — Phase 1.2b hotfix 教训）。
import { describe, it, expect, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import type { VueWrapper } from "@vue/test-utils";
import { mountWithProviders } from "../../helper";

let lastWrapper: VueWrapper | null = null;
afterEach(() => {
  if (lastWrapper) {
    lastWrapper.unmount();
    lastWrapper = null;
  }
});

describe("SampleExtFieldsModal <button> 原语回归（print 直连批后形状）", () => {
  async function mountModal(props?: Record<string, unknown>): Promise<VueWrapper> {
    const { default: Modal } = await import("@/features/data-entry/SampleExtFieldsModal.vue");
    lastWrapper = mountWithProviders(Modal, {
      props: {
        open: true,
        extFields: [{ key: "k1", label: "扩展字段1" }],
        initialExt: {},
        onSubmit: () => {},
        onCancel: () => {},
        ...props,
      },
    });
    await flushPromises();
    return lastWrapper;
  }

  it("弹窗打开：取消 / 保存并预览 两个 raw button 都在（react 现行版无 header ×）", async () => {
    const w = await mountModal();

    const buttons = w.findAll("button");
    expect(buttons.length).toBe(2);
    const cancelBtn = buttons.find((b) => b.text() === "取消");
    const submitBtn = buttons.find((b) => b.text() === "保存并预览");
    expect(cancelBtn).toBeTruthy();
    expect(submitBtn).toBeTruthy();
    // 全部 raw button（无 CVA base class——print 直连批后 react 同款）
    for (const b of [cancelBtn!, submitBtn!]) {
      expect(b.classes()).not.toContain("inline-flex");
    }
    // 取消带 border；保存并预览 bg-blue-600
    expect(cancelBtn!.classes()).toContain("border");
    expect(submitBtn!.classes()).toContain("bg-blue-600");
  });

  it("loading 时取消/保存并预览禁用，文案切「保存中…」", async () => {
    const w = await mountModal({ loading: true });

    const cancelBtn = w.findAll("button").find((b) => b.text() === "取消");
    const submitBtn = w.findAll("button").find((b) => b.text() === "保存中…");
    expect(cancelBtn).toBeTruthy();
    expect(submitBtn).toBeTruthy();
    expect(cancelBtn!.attributes("disabled")).toBeDefined();
    expect(submitBtn!.attributes("disabled")).toBeDefined();
  });

  it("必填项未填提交：阻止 onSubmit（红字「必填」）", async () => {
    let submitted = 0;
    const w = await mountModal({
      extFields: [{ key: "k1", label: "必填字段", required: true }],
      onSubmit: () => {
        submitted++;
      },
    });

    const submitBtn = w.findAll("button").find((b) => b.text() === "保存并预览");
    await submitBtn!.trigger("click");
    await flushPromises();

    expect(submitted).toBe(0);
    expect(w.text()).toContain("必填");
  });

  it("必填项填值提交：onSubmit 收到合并后的 ext", async () => {
    let merged: Record<string, string> | null = null;
    const w = await mountModal({
      extFields: [{ key: "k1", label: "必填字段", required: true }],
      onSubmit: (next: Record<string, string>) => {
        merged = next;
      },
    });

    const input = w.find('input[type="text"]');
    await input.setValue("值A");
    const submitBtn = w.findAll("button").find((b) => b.text() === "保存并预览");
    await submitBtn!.trigger("click");
    await flushPromises();

    expect(merged).not.toBeNull();
    expect(merged!["k1"]).toBe("值A");
  });

  it("空 extFields：走防御分支（「没有需要补录的扩展属性」+ 关闭钮）", async () => {
    const w = await mountModal({ extFields: [] });

    expect(w.text()).toContain("没有需要补录的扩展属性");
    const closeBtn = w.findAll("button").find((b) => b.text() === "关闭");
    expect(closeBtn).toBeTruthy();
  });
});
