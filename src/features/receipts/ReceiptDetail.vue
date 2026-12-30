<script setup lang="ts">
// M03.F09 接样单详情 — /receipts/:id 详情页（流程历史时间线 + 报告预览 Batch 2B-2 升级版）
//
// 镜像 react 仓 src/features/receipts/ReceiptDetail.tsx
//
// 功能 ID：
//   M03.F09.I01 接样单详情页
//   M03.F09.I02 流程历史时间线
//   M03.F09.I03 报告预览按钮（Batch 2B-2 升级为 ReportPreviewModal 真组件）
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { receiptsGetReceipt } from "@/api/endpoints/receipts/receipts";
import type { SampleReceipt } from "@/api/endpoints/model";
import Button from "@/components/ui/Button.vue";
import ReportPreviewModal from "@/features/data-entry/ReportPreviewModal.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { t, getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";
import { flowStageLabel } from "@/lib/flow-labels";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
// 流程阶段显示名走 src/lib/flow-labels.ts 六语目录（R-D1；本地 zh 字面 map 退役）

const route = useRoute();
const router = useRouter();
const receipt = ref<SampleReceipt | null>(null);
// B6 加载态：首屏即视为加载中（首帧不渲染详情壳；refetch 时详情保持旧数据）
const loading = ref(true);
const error = ref<string | null>(null);
const previewOpen = ref(false);

const id = computed(() => String(route.params.id ?? ""));

async function fetchReceipt(): Promise<void> {
  if (!id.value) {
    // B6 修复 R1：loading 初值 true，id 缺失早退也必须落定，否则整页永久 PageLoading
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = null;
  try {
    const res = await receiptsGetReceipt(id.value);
    receipt.value = res.data;
  } catch (e) {
    error.value = e instanceof Error ? e.message : t("receiptDetail.loadFailed");
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void fetchReceipt();
});
watch(id, () => void fetchReceipt());

const history = computed(() =>
  [...(receipt.value?.flowHistory ?? [])].sort((a, b) => b.at.localeCompare(a.at)),
);

function alertError(msg: string): void {
  if (typeof globalThis.alert === "function") globalThis.alert(msg);
}
</script>

<template>
  <div class="space-y-4">
    <!-- B6 加载态：详情未到齐整页 PageLoading（替换原纯文本加载行） -->
    <PageLoading v-if="loading" />
    <div v-else-if="error" class="p-8 text-destructive">{{ error }}</div>
    <template v-else-if="receipt">
      <!-- @entry M03.F09.I01 接样单详情页 -->
      <div class="bg-white rounded shadow p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-base font-semibold text-foreground">
            {{ t("receiptDetail.pageTitle", { code: receipt.commissionCode }) }}
          </h3>
          <div class="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              data-fn="M03.F09.I03"
              class="text-primary"
              @click="previewOpen = true"
            >
              {{ t("receiptDetail.preview") }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              class="text-muted-foreground"
              @click="router.back()"
            >
              {{ t("receiptDetail.back") }}
            </Button>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.commissionCode") }}</span
            >{{ receipt.commissionCode }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.commissionDate") }}</span
            >{{ receipt.commissionDate }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.projectName") }}</span
            >{{ pickI18n(receipt.projectName, receipt.projectNameI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.clientUnit") }}</span
            >{{ pickI18n(receipt.clientUnit, receipt.clientUnitI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.buildingUnit") }}</span
            >{{ pickI18n(receipt.buildingUnit, receipt.buildingUnitI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.supervisorUnit") }}</span
            >{{ pickI18n(receipt.supervisorUnit, receipt.supervisorUnitI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.constructionUnit") }}</span
            >{{
              pickI18n(receipt.constructionUnit, receipt.constructionUnitI18n, getLocale()) || "—"
            }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.witnessUnit") }}</span
            >{{ pickI18n(receipt.witnessUnit, receipt.witnessUnitI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.witness") }}</span
            >{{ pickI18n(receipt.witness, receipt.witnessI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.inspector") }}</span
            >{{ pickI18n(receipt.inspector, receipt.inspectorI18n, getLocale()) || "—" }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.samplingLocation") }}</span
            >{{
              pickI18n(receipt.samplingLocation, receipt.samplingLocationI18n, getLocale()) || "—"
            }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.receivedBy") }}</span
            >{{ pickI18n(receipt.receivedBy, receipt.receivedByI18n, getLocale()) }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.reportCategory") }}</span
            >{{ receipt.categoryCode }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.testCategory") }}</span
            >{{ pickI18n(receipt.testCategory, receipt.testCategoryI18n, getLocale()) }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.sampleSource") }}</span
            >{{ pickI18n(receipt.sampleSource, receipt.sampleSourceI18n, getLocale()) }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.contractId") }}</span
            >{{ receipt.contractId }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.flowStatus") }}</span>
            {{ flowStageLabel(receipt.flowStatus) }}
          </div>
          <div>
            <span class="text-muted-foreground">{{ t("receiptDetail.result") }}</span>
            {{
              receipt.result === "pass"
                ? t("flow.result.pass")
                : receipt.result === "fail"
                  ? t("flow.result.fail")
                  : "—"
            }}
          </div>
          <div v-if="receipt.assigneeName">
            <span class="text-muted-foreground">{{ t("receiptDetail.assignee") }}</span
            >{{ pickI18n(receipt.assigneeName, receipt.assigneeNameI18n, getLocale()) }}
          </div>
          <div v-if="receipt.plannedTestDate">
            <span class="text-muted-foreground">{{ t("receiptDetail.plannedTestDate") }}</span
            >{{ receipt.plannedTestDate }}
          </div>
          <div v-if="receipt.reportCode">
            <span class="text-muted-foreground">{{ t("receiptDetail.reportCode") }}</span
            >{{ receipt.reportCode }}
          </div>
        </div>
      </div>

      <!-- @entry M03.F09.I02 流程历史时间线（按 at 倒序） -->
      <div data-fn="M03.F09.I02" class="bg-white rounded shadow p-4">
        <h3 class="text-base font-semibold mb-3">{{ t("receiptDetail.flowHistory") }}</h3>
        <div v-if="history.length === 0" class="py-4 text-center text-sm text-muted-foreground">
          {{ t("receiptDetail.flowHistoryEmpty") }}
        </div>
        <ol v-else class="space-y-2">
          <li
            v-for="(h, i) in history"
            :key="i"
            class="flex items-center gap-3 border-l-2 border pl-3"
          >
            <span class="text-xs text-muted-foreground">{{ h.at }}</span>
            <span class="font-medium">
              {{
                h.action === "submit"
                  ? t("flow.action.submit")
                  : h.action === "return"
                    ? t("flow.action.return")
                    : t("flow.action.withdraw")
              }}
            </span>
            <span class="text-sm text-muted-foreground">
              {{ flowStageLabel(h.from) }} → {{ flowStageLabel(h.to) }}
            </span>
            <span class="text-xs text-muted-foreground"
              >{{ t("receiptDetail.operator") }}{{ h.operator }}</span
            >
            <span v-if="h.reason" class="text-xs text-muted-foreground"
              >{{ t("receiptDetail.reason") }}{{ h.reason }}</span
            >
          </li>
        </ol>
      </div>

      <ReportPreviewModal :open="previewOpen" :receipt="receipt" @close="previewOpen = false" />
    </template>
  </div>
</template>
