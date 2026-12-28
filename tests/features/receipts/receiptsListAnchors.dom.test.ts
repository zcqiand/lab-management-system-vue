// ReceiptsList 页面锚位守卫（2026-12-05 人裁批 REQ-2026-043 锚位重排，镜像 nextjs
// receiptListAnchors.dom.test.tsx 同款，源码级断言）。
//
// 背景：接样页四锚原为错位挂法（新建→I02 详情 / 编辑→无锚 / 删除→I03 创建 /
// 提交→I04 更新 / 过滤器→M03.F03.I15 越界），人裁重排为语义对齐：新建=I03（创建
// 接口）、编辑=I04（更新接口）、删除=I05（删除接口）、过滤器=I11（接样三态过滤器
// 新树行；镜像 M03.F02.I04 / M03.F03.I15）。提交按钮不挂 ID（act 端点 I08 页面级
// 消费，nextjs/react FlowStagePage 同形不挂 data-fn）。
//
// DOM 渲染面由 receiptsList.dom.test.ts 分层覆盖，此处只锁源码锚位形状。
//
// 注意 I02（详情接口）不挂本页：真消费面=ReceiptDetail（M03.F09.I01 shared-with
// M03.F01.I02）；I06（流程历史接口）由详情页流程历史区块消费。
import { describe, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fnTest } from "../../fn";

function readSrc(rel: string): string {
  return readFileSync(resolve(process.cwd(), rel), "utf8");
}

const src = () => readSrc("src/features/receipts/ReceiptsList.vue");

describe("ReceiptsList 页面锚位（2026-12-05 REQ-2026-043 重排）", () => {
  // 2026-12-28 R-D1 i18n 波：按钮文案移入六语目录（t("receipts.new") 等），
  // 正则代理从 zh 字面量改为目录键调用——锁的语义不变（锚位旁边是对应按钮）。
  fnTest(["M03.F01.I03"], "toolbar 新建接样挂 I03（创建接口），旧 I02 假锚退役", () => {
    const s = src();
    expect(s).toMatch(/data-fn="M03\.F01\.I03"[\s\S]{0,300}receipts\.new/);
    expect(s).not.toMatch(/data-fn="M03\.F01\.I02"/);
  });

  fnTest(
    ["M03.F01.I04", "M03.F01.I05"],
    "行操作 编辑挂 I04（更新接口）/ 删除挂 I05（删除接口）",
    () => {
      const s = src();
      expect(s).toMatch(/data-fn="M03\.F01\.I04"[\s\S]{0,300}common\.edit/);
      expect(s).toMatch(/data-fn="M03\.F01\.I05"[\s\S]{0,300}common\.delete/);
    },
  );

  fnTest(["M03.F01.I11"], "三态过滤器挂 I11（新树行），越界锚 M03.F03.I15 退役", () => {
    const s = src();
    expect(s).toMatch(/data-fn="M03\.F01\.I11"/);
    expect(s).toMatch(/@entry M03\.F01\.I11/);
    expect(s).not.toMatch(/M03\.F03\.I15/);
    expect(s).not.toMatch(/M03\.F01\.I06/);
  });

  fnTest(
    ["M03.F01.I01"],
    "提交按钮不挂页面锚（act 端点 I08 页面级消费，peers 同形）；列表行锚 I01 保持",
    () => {
      const s = src();
      // 提交按钮 @click=handleSubmitReceipt 附近不再有 data-fn（旧 I04 假锚退役）
      expect(s).toMatch(/@click="handleSubmitReceipt\(r\.id\)"/);
      expect(s).not.toMatch(/data-fn="M03\.F01\.I04"[\s\S]{0,120}handleSubmitReceipt/);
      // 列表行 data-fn=I01 仍在
      expect(s).toMatch(/data-fn="M03\.F01\.I01"/);
    },
  );
});
