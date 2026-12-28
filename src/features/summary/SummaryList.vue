<script setup lang="ts">
// M05.F01 报告汇总 + 仪表盘统计 — 列表页（镜像 react 仓，vue 翻译）。
//
// 数据：
//   - GET /api/summary        报告汇总表（按 categoryCode 过滤）
//   - GET /api/summary/stats  仪表盘统计
//
// 适配层：msw handlers-extra.ts summaryExtraHandlers 直接返回 REF 期望形状，
// 无需 installShapeAdapters 额外兜底。
import { computed, onMounted, ref, watch } from "vue";
import { summaryGetDashboardStats, summaryGetReportSummary } from "@/api/endpoints/summary/summary";
import type { DashboardStats, SummaryData } from "@/api/endpoints/model";
import PageHeader from "@/components/app/PageHeader.vue";
import Label from "@/components/ui/Label.vue";
import Select from "@/components/ui/Select.vue";
import SelectTrigger from "@/components/ui/SelectTrigger.vue";
import SelectContent from "@/components/ui/SelectContent.vue";
import SelectItem from "@/components/ui/SelectItem.vue";
import SelectValue from "@/components/ui/SelectValue.vue";
import Table from "@/components/ui/Table.vue";
import TableHeader from "@/components/ui/TableHeader.vue";
import TableBody from "@/components/ui/TableBody.vue";
import TableRow from "@/components/ui/TableRow.vue";
import TableHead from "@/components/ui/TableHead.vue";
import TableCell from "@/components/ui/TableCell.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { t } from "@/i18n";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。

// 六语目录（R-C）：computed 包裹使切语言即时重译
const STATUS_LABEL = computed<Record<string, string>>(() => ({
  receiving: t("dash.status.receiving"),
  task_assignment: t("dash.status.task_assignment"),
  data_entry: t("dash.status.data_entry"),
  review: t("dash.status.review"),
  approval: t("dash.status.approval"),
  issuance: t("dash.status.issuance"),
  archived: t("dash.status.archived"),
  completed: t("dash.status.completed"),
}));

// REQ-2026-020 I03/I04：与 react SummaryList 同款常量（key 顺序即漏斗段序）
const FUNNEL_LABELS = computed<
  Array<{ key: keyof DashboardStats["funnelByStage"]; label: string }>
>(() => [
  { key: "pending_collect", label: t("dash.stage.pending_collect") },
  { key: "received", label: t("dash.stage.received") },
  { key: "testing", label: t("dash.stage.testing") },
  { key: "reporting", label: t("dash.stage.reporting") },
  { key: "reviewing", label: t("dash.stage.reviewing") },
  { key: "issued", label: t("dash.stage.issued") },
]);

const MATERIAL_LABELS = computed<
  Array<{ key: keyof DashboardStats["qualifiedRateByMaterial"]; label: string }>
>(() => [
  { key: "concrete", label: t("dash.material.concrete") },
  { key: "rebar", label: t("dash.material.rebar") },
  { key: "sand", label: t("dash.material.sand") },
]);

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

// I04 漏斗合计（funnel-empty 与条形渲染的开关）——script 内 computed 取值需 .value
const funnelTotal = computed(() =>
  stats.value
    ? FUNNEL_LABELS.value.reduce((acc, s) => acc + (stats.value!.funnelByStage[s.key] ?? 0), 0)
    : 0,
);

const data = ref<SummaryData | null>(null);
const stats = ref<DashboardStats | null>(null);
// B6 加载态：首屏即视为加载中（汇总表 + 仪表盘统计两源到齐才出界面）
const loading = ref(true);
const error = ref<string | null>(null);
const categoryCode = ref("ALL");
// B6 加载态：两源任一未到即整页加载；出过数据后 refetch 不再整页回退（旧表保持可见）
const showPageLoading = computed(() => loading.value && !data.value && !error.value);

async function load(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const params =
      categoryCode.value && categoryCode.value !== "ALL"
        ? { categoryCode: categoryCode.value }
        : undefined;
    const [summaryRes, statsRes] = await Promise.all([
      summaryGetReportSummary(params),
      summaryGetDashboardStats().catch(() => ({ data: null as DashboardStats | null })),
    ]);
    data.value = summaryRes.data ?? null;
    stats.value = statsRes.data ?? null;
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : t("dash.summaryLoadFailed");
    data.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
});
watch(categoryCode, () => {
  void load();
});
</script>

<template>
  <!-- @entry M05.F01.I01 -->
  <!-- @entry M05.F01.I02 -->
  <!-- @entry M05.F01.I06 仪表盘统计基础端点 （ADR-0033 阶段二自后端仓 M05.F02.I01 改挂 F01） -->
  <!-- B6 加载态：两源到齐前整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else data-fn="M05.F01.I01" class="space-y-4">
    <PageHeader :title="t('dash.summaryTitle')" :description="t('dash.summaryDesc')" />
    <div>
      <div class="mb-3 flex items-end gap-3">
        <div>
          <Label for="categoryCode">{{ t("dash.categoryLabel") }}</Label>
          <Select v-model="categoryCode">
            <SelectTrigger id="categoryCode" class="border rounded h-9 px-2 text-sm bg-white w-48">
              <SelectValue placeholder="请选择类别" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{{ t("dash.category.all") }}</SelectItem>
              <SelectItem value="RC">{{ t("dash.category.rc") }}</SelectItem>
              <SelectItem value="ST">{{ t("dash.category.st") }}</SelectItem>
              <SelectItem value="MT">{{ t("dash.category.mt") }}</SelectItem>
              <SelectItem value="AD">{{ t("dash.category.ad") }}</SelectItem>
              <SelectItem value="ID">{{ t("dash.category.id") }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div v-if="error" role="alert" class="text-sm text-destructive bg-destructive/10 p-2 rounded">
        {{ error }}
      </div>

      <div
        v-if="!loading && data && data.rows.length === 0"
        class="text-sm text-muted-foreground text-center py-8"
      >
        {{ t("dash.noReports") }}
      </div>

      <Table v-else-if="data && data.rows.length > 0" class="w-full text-sm">
        <TableHeader class="bg-muted text-muted-foreground">
          <TableRow>
            <TableHead v-for="c in data.columns" :key="c.key" class="px-4 py-2 text-left">{{
              c.label
            }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="(row, idx) in data.rows" :key="idx" class="border-t hover:bg-muted">
            <TableCell v-for="c in data.columns" :key="c.key" class="px-4 py-2 align-top">
              <span
                v-if="c.key === 'flowStatus'"
                class="inline-flex items-center rounded border px-2 py-0.5 text-xs"
              >
                {{ STATUS_LABEL[String(row[c.key] ?? "")] ?? (String(row[c.key] ?? "") || "-") }}
              </span>
              <span
                v-else-if="c.key === 'result' && row[c.key] === 'qualified'"
                class="inline-flex items-center rounded bg-success/10 text-success px-2 py-0.5 text-xs"
                >{{ t("flow.result.pass") }}</span
              >
              <span
                v-else-if="c.key === 'result' && row[c.key] === 'unqualified'"
                class="inline-flex items-center rounded bg-destructive/10 text-destructive px-2 py-0.5 text-xs"
                >{{ t("flow.result.fail") }}</span
              >
              <span v-else>{{ String(row[c.key] ?? "-") }}</span>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <div class="mt-2 text-sm text-muted-foreground">
        <span v-if="data">
          {{ t("dash.totalLine", { count: data.rows.length, name: data.summaryName }) }}
        </span>
      </div>
    </div>

    <!-- @entry M05.F01.I02 仪表盘统计卡片 -->

    <div data-fn="M05.F01.I02" class="grid grid-cols-2 md:grid-cols-5 gap-3">
      <div class="rounded-xl border bg-card p-4">
        <div class="text-xs text-muted-foreground">{{ t("dash.contractCount") }}</div>
        <div class="text-3xl font-semibold">{{ stats?.contractCount ?? "-" }}</div>
      </div>
      <div class="rounded-xl border bg-card p-4">
        <div class="text-xs text-muted-foreground">{{ t("dash.receiptCount") }}</div>
        <div class="text-3xl font-semibold">{{ stats?.receiptCount ?? "-" }}</div>
      </div>
      <div class="rounded-xl border bg-card p-4">
        <div class="text-xs text-muted-foreground">{{ t("dash.sampleCount") }}</div>
        <div class="text-3xl font-semibold">{{ stats?.sampleCount ?? "-" }}</div>
      </div>
      <div class="rounded-xl border bg-card p-4">
        <div class="text-xs text-muted-foreground">{{ t("dash.pendingTaskCount") }}</div>
        <div class="text-3xl font-semibold text-warning">{{ stats?.pendingTaskCount ?? "-" }}</div>
      </div>
      <div class="rounded-xl border bg-card p-4">
        <div class="text-xs text-muted-foreground">{{ t("dash.byStatus") }}</div>
        <div class="text-sm space-y-1 pt-1">
          <div>{{ t("dash.draftCount", { count: stats?.reportCountByStatus.draft ?? 0 }) }}</div>
          <div>
            {{ t("dash.reviewingCount", { count: stats?.reportCountByStatus.reviewing ?? 0 }) }}
          </div>
          <div>{{ t("dash.issuedCount", { count: stats?.reportCountByStatus.issued ?? 0 }) }}</div>
        </div>
      </div>
    </div>

    <!-- @entry M05.F01.I03 核心指标卡（REQ-2026-020，镜像 react SummaryList 同名区块）-->
    <section data-fn="M05.F01.I03" data-testid="dashboard-metrics" class="space-y-3">
      <h2 class="text-base font-semibold">{{ t("dash.metricsTitle") }}</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div data-testid="metric-today-tests" class="rounded-xl border bg-card p-4">
          <div class="text-xs text-muted-foreground">{{ t("dash.todayTests") }}</div>
          <div class="text-2xl font-semibold tabular-nums pt-1">
            {{ stats?.todayTestCount ?? "—" }}
            <span class="text-sm font-normal text-muted-foreground ml-1">{{ t("dash.unit") }}</span>
          </div>
        </div>
        <div data-testid="metric-output" class="rounded-xl border bg-card p-4">
          <div class="text-xs text-muted-foreground">{{ t("dash.reportOutput") }}</div>
          <div v-if="stats" data-testid="metric-output-detail" class="text-sm space-y-1 pt-1">
            <div>
              {{ t("dash.generated") }}<b>{{ stats.reportOutputByStatus.generated }}</b>
            </div>
            <div>
              {{ t("dash.pendingReview") }}<b>{{ stats.reportOutputByStatus.pending }}</b>
            </div>
            <div>
              {{ t("dash.issued") }}<b>{{ stats.reportOutputByStatus.issued }}</b>
            </div>
          </div>
          <div v-else class="text-2xl font-semibold pt-1">—</div>
        </div>
        <div data-testid="metric-qualified-rate" class="rounded-xl border bg-card p-4">
          <div class="text-xs text-muted-foreground">{{ t("dash.qualifiedRate") }}</div>
          <ul v-if="stats" data-testid="metric-qualified-detail" class="text-sm space-y-1 pt-1">
            <li v-for="m in MATERIAL_LABELS" :key="m.key">
              {{ m.label }}：<b>{{ pct(stats.qualifiedRateByMaterial[m.key].rate) }}</b>
              <span class="text-xs text-muted-foreground ml-1">
                ({{ stats.qualifiedRateByMaterial[m.key].pass }}/{{
                  stats.qualifiedRateByMaterial[m.key].total
                }})
              </span>
            </li>
          </ul>
          <div v-else class="text-2xl font-semibold pt-1">—</div>
        </div>
      </div>
    </section>

    <!-- @entry M05.F01.I04 任务状态漏斗（REQ-2026-020，镜像 react SummaryList 同名区块）-->
    <section data-fn="M05.F01.I04" data-testid="dashboard-funnel" class="space-y-3">
      <h2 class="text-base font-semibold">{{ t("dash.funnelTitle") }}</h2>
      <div
        v-if="stats && funnelTotal > 0"
        data-testid="funnel-bars"
        class="rounded-xl border bg-card p-4 space-y-2"
      >
        <div
          v-for="(s, i) in FUNNEL_LABELS"
          :key="s.key"
          :data-testid="`funnel-stage-${s.key}`"
          class="flex items-center gap-3"
        >
          <div class="w-20 text-xs text-muted-foreground shrink-0">{{ s.label }}</div>
          <div class="flex-1 h-7 bg-muted rounded relative overflow-hidden">
            <div
              class="h-full bg-blue-500 transition-all"
              :style="{
                width: `${(
                  (stats.funnelByStage[s.key] * (100 - (i * 50) / (FUNNEL_LABELS.length - 1))) /
                  funnelTotal
                ).toFixed(2)}%`,
              }"
            />
            <div class="absolute inset-0 flex items-center justify-end pr-2 text-xs tabular-nums">
              {{ stats.funnelByStage[s.key] }} {{ t("dash.unit") }}
            </div>
          </div>
        </div>
        <div class="text-xs text-muted-foreground pt-1">
          {{ t("dash.total", { count: funnelTotal }) }}
        </div>
      </div>
      <div
        v-else-if="stats"
        data-testid="funnel-empty"
        class="text-sm text-muted-foreground rounded-xl border bg-card p-4"
      >
        {{ t("dash.noTasks") }}
      </div>
      <div v-else class="text-sm text-muted-foreground">{{ t("dash.loading") }}</div>
    </section>
  </div>
</template>
