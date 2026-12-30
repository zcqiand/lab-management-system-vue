<script setup lang="ts">
// M03.F05/F06/F07/F08 报告 4 阶段页（vue 镜像 react 仓 Batch 2B-3）。
//
// 镜像 react 仓 src/features/reports/ReportPhasePage.tsx 简化版：
//   - 共享 ReportPhasePage（参数：stage + submitLabel + i01DataFn + i02DataFn）
//   - 4 个 page wrapper 各传一组 stage/submitLabel/data-fn
//   - 列表按 flowStatus={stage} 过滤接样单 + 多选 + 批量 submit 按钮
//   - 行内「退回」按钮 + 退回 Dialog（reason 可选）

import { computed, onMounted, ref } from "vue";
import {
  receiptsActFlowApprove,
  receiptsActFlowArchived,
  receiptsActFlowIssuance,
  receiptsActFlowReview,
  receiptsListReceipts,
} from "@/api/endpoints/receipts/receipts";
import type { ReceiptsListReceiptsParams, SampleReceipt } from "@/api/endpoints/model";
import { currentOperator } from "@/lib/flow-operator";
import PageHeader from "@/components/app/PageHeader.vue";
import Button from "@/components/ui/Button.vue";
import Checkbox from "@/components/ui/Checkbox.vue";
import Dialog from "@/components/ui/Dialog.vue";
import DialogContent from "@/components/ui/DialogContent.vue";
import DialogDescription from "@/components/ui/DialogDescription.vue";
import DialogFooter from "@/components/ui/DialogFooter.vue";
import DialogHeader from "@/components/ui/DialogHeader.vue";
import DialogTitle from "@/components/ui/DialogTitle.vue";
import Input from "@/components/ui/Input.vue";
import Label from "@/components/ui/Label.vue";
import Table from "@/components/ui/Table.vue";
import TableBody from "@/components/ui/TableBody.vue";
import TableCell from "@/components/ui/TableCell.vue";
import TableHead from "@/components/ui/TableHead.vue";
import TableHeader from "@/components/ui/TableHeader.vue";
import TableRow from "@/components/ui/TableRow.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { t, getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";
import { flowStageLabel } from "@/lib/flow-labels";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
type FlowStage = SampleReceipt["flowStatus"];

type PhaseStage = "review" | "approval" | "issuance" | "archived";

// ADR-0035 act 模式：每个阶段页提交/退回走自己的 stage act 端点。
const STAGE_ACT: Record<PhaseStage, typeof receiptsActFlowReview> = {
  review: receiptsActFlowReview,
  approval: receiptsActFlowApprove,
  issuance: receiptsActFlowIssuance,
  archived: receiptsActFlowArchived,
};

// 流程阶段显示名走 src/lib/flow-labels.ts 六语目录（R-C；本地 zh 字面 map 退役）

const PREV_STAGE: Record<PhaseStage, FlowStage> = {
  review: "data_entry",
  approval: "review",
  issuance: "approval",
  archived: "issuance",
};

const props = defineProps<{
  title: string;
  subtitle: string;
  stage: PhaseStage;
  submitLabel: string;
  i01DataFn: string;
  i02DataFn: string;
}>();

const rows = ref<SampleReceipt[]>([]);
const keyword = ref("");
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && rows.value.length === 0);
const selected = ref<Set<string>>(new Set());
const submitting = ref(false);
const returnTarget = ref<SampleReceipt | null>(null);
const returnReason = ref("");

const allSelected = () => rows.value.length > 0 && selected.value.size === rows.value.length;

function toggleAll(): void {
  if (allSelected()) {
    selected.value = new Set();
  } else {
    selected.value = new Set(rows.value.map((r) => r.id));
  }
}

function toggleOne(id: string): void {
  const next = new Set(selected.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected.value = next;
}

async function load(): Promise<void> {
  loading.value = true;
  try {
    const params: ReceiptsListReceiptsParams = {
      page: 1,
      pageSize: 50,
      flowStatus: props.stage,
    };
    if (keyword.value) params.keyword = keyword.value;
    const res = await receiptsListReceipts(params);
    rows.value = Array.isArray(res.data?.items) ? res.data.items : [];
    selected.value = new Set();
  } finally {
    loading.value = false;
  }
}

onMounted(() => void load());

async function batchSubmit(): Promise<void> {
  if (selected.value.size === 0) {
    if (typeof globalThis.alert === "function") globalThis.alert("请先选择接样单");
    return;
  }
  submitting.value = true;
  try {
    const res = await STAGE_ACT[props.stage]({
      ids: Array.from(selected.value),
      action: "submit",
      operator: currentOperator(),
    });
    const results = Array.isArray(res?.data) ? res.data : [];
    const failed = results.filter((r) => !r.ok);
    if (failed.length === 0) {
      // toast 替代品：直接 alert；Batch 2A 模板表达式作用域限制
      if (typeof globalThis.alert === "function")
        globalThis.alert(`${props.submitLabel}完成（${selected.value.size} 单）`);
    } else {
      if (typeof globalThis.alert === "function")
        globalThis.alert(`${failed.length} 单处理失败：${failed[0]?.message ?? ""}`);
    }
    await load();
  } catch (e) {
    if (typeof globalThis.alert === "function") globalThis.alert((e as Error).message);
  } finally {
    submitting.value = false;
  }
}

// 局部名不用 t——script 作用域里 t 已被 i18n 翻译函数占用
function openReturn(target: SampleReceipt): void {
  returnTarget.value = target;
  returnReason.value = "";
}

async function handleReturn(): Promise<void> {
  const r = returnTarget.value;
  if (!r) return;
  submitting.value = true;
  try {
    await STAGE_ACT[props.stage]({
      ids: [r.id],
      action: "return",
      operator: currentOperator(),
      reason: returnReason.value.trim() || undefined,
    });
    returnTarget.value = null;
    returnReason.value = "";
    await load();
  } catch (e) {
    if (typeof globalThis.alert === "function") globalThis.alert((e as Error).message);
  } finally {
    submitting.value = false;
  }
}

function alertError(msg: string): void {
  if (typeof globalThis.alert === "function") globalThis.alert(msg);
}
</script>

<template>
  <!-- B6 加载态：首载未到齐整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else>
    <PageHeader :title="title" :description="subtitle" />

    <div class="mb-4 flex gap-2">
      <Input
        v-model="keyword"
        placeholder="按委托书编号搜索"
        class="max-w-sm"
        @keyup.enter="load()"
      />
      <Button variant="outline" @click="load()">{{ t("common.search") }}</Button>
      <div class="ml-auto flex gap-2">
        <Button
          variant="outline"
          :disabled="submitting || selected.size === 0"
          :data-fn="i02DataFn"
          @click="batchSubmit()"
        >
          {{ submitLabel }}（{{ selected.size }}）
        </Button>
      </div>
    </div>

    <!-- 2026-09-23 用户裁定：「{{title}}（N）」标题条删除，表格直接落白卡 -->
    <div class="bg-white rounded shadow">
      <Table class="w-full text-sm">
        <TableHeader class="bg-muted text-xs uppercase text-muted-foreground">
          <TableRow>
            <TableHead class="px-4 py-2 text-left">
              <Checkbox
                :model-value="allSelected()"
                :aria-label="t('common.selectAll')"
                @update:model-value="toggleAll()"
              />
            </TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("flow.col.commissionCode") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">工程名称</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("flow.col.result") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">流程状态</TableHead>
            <TableHead class="px-4 py-2 text-right whitespace-nowrap">
              {{ t("common.actions") }}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="rows.length === 0 && !loading">
            <TableCell colspan="6" class="px-4 py-8 text-center text-muted-foreground"
              >（无数据）</TableCell
            >
          </TableRow>
          <TableRow
            v-for="r in rows"
            :key="r.id"
            :data-fn="i01DataFn"
            class="border-t hover:bg-muted"
          >
            <TableCell class="px-4 py-2">
              <Checkbox
                :model-value="selected.has(r.id)"
                :aria-label="`选择 ${r.commissionCode}`"
                @update:model-value="toggleOne(r.id)"
              />
            </TableCell>
            <TableCell class="px-4 py-2 font-mono text-xs">
              <router-link :to="`/receipts/${r.id}`" class="text-info hover:underline">
                {{ r.commissionCode }}
              </router-link>
            </TableCell>
            <TableCell class="px-4 py-2">
              {{ pickI18n(r.projectName, r.projectNameI18n, getLocale()) || "—" }}
            </TableCell>
            <TableCell class="px-4 py-2">
              {{
                r.result === "pass"
                  ? t("flow.result.pass")
                  : r.result === "fail"
                    ? t("flow.result.fail")
                    : "—"
              }}
            </TableCell>
            <TableCell class="px-4 py-2 text-xs">
              {{ flowStageLabel(r.flowStatus) }}
            </TableCell>
            <TableCell class="px-4 py-2 text-right whitespace-nowrap">
              <Button
                variant="link"
                class="text-destructive hover:underline text-xs"
                @click="openReturn(r)"
              >
                {{ t("flow.action.return") }}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <Dialog
      :open="returnTarget !== null"
      @update:open="
        (v: boolean) => {
          if (!v) returnTarget = null;
        }
      "
    >
      <DialogContent class="sm:max-w-md gap-0">
        <DialogHeader class="mb-3">
          <DialogTitle>退回 — {{ returnTarget?.commissionCode ?? "" }}</DialogTitle>
          <DialogDescription>
            退回后该接样单回到上一环节（{{ flowStageLabel(PREV_STAGE[stage]) }}）。
          </DialogDescription>
        </DialogHeader>
        <Label class="text-xs block mb-2"
          >退回原因（可选）
          <Input v-model="returnReason" placeholder="如：数据待补正" class="mt-1" />
        </Label>
        <DialogFooter class="mt-4 justify-end gap-2">
          <Button variant="outline" @click="returnTarget = null">{{ t("common.cancel") }}</Button>
          <Button
            variant="default"
            class="bg-destructive hover:bg-destructive/90"
            :disabled="submitting"
            @click="handleReturn()"
          >
            确认退回
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
