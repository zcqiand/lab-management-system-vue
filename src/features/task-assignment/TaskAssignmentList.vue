<script setup lang="ts">
// M03.F02 任务分配 — 流程线第二环节（flowStatus='task_assignment'）
//
// 镜像 react 仓 src/features/task-assignment/TaskAssignmentList.tsx
//
// 功能 ID：
//   M03.F02.I01 任务分配队列（页面 @entry）
//   M03.F02.I01 安排按钮（data-fn，调 PUT /receipts/:id/task 更新 assignee + plannedDate）
//   M03.F02.I03 取消任务按钮（data-fn，调 PUT /receipts/:id/task assigneeName='' 清空分配）
import { computed, onMounted, ref } from "vue";
import { receiptsAssignTask, receiptsListReceipts } from "@/api/endpoints/receipts/receipts";
import type { SampleReceipt } from "@/api/endpoints/model";
import PageHeader from "@/components/app/PageHeader.vue";
import Button from "@/components/ui/Button.vue";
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
import { t } from "@/i18n";
import { flowStageLabel } from "@/lib/flow-labels";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
// 流程阶段显示名走 src/lib/flow-labels.ts 六语目录（R-C；本地 zh 字面 map 退役）

const items = ref<SampleReceipt[]>([]);
const keyword = ref("");
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && items.value.length === 0);
const assignTarget = ref<SampleReceipt | null>(null);
const assigneeName = ref("");
const plannedTestDate = ref("");
const saving = ref(false);

async function load(): Promise<void> {
  loading.value = true;
  try {
    const res = await receiptsListReceipts({
      page: 1,
      pageSize: 50,
      flowStatus: "task_assignment",
      ...(keyword.value ? { keyword: keyword.value } : {}),
    });
    items.value = Array.isArray(res.data?.items) ? res.data.items : [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
});

function openAssign(r: SampleReceipt): void {
  assignTarget.value = r;
  assigneeName.value = r.assigneeName ?? "";
  plannedTestDate.value = r.plannedTestDate ?? new Date().toISOString().slice(0, 10);
}

async function handleSave(): Promise<void> {
  // 局部名不用 t——script 作用域里 t 已被 i18n 翻译函数占用
  const target = assignTarget.value;
  if (!target) return;
  saving.value = true;
  try {
    await receiptsAssignTask(target.id, {
      assigneeName: assigneeName.value.trim(),
      assigneeId: assigneeName.value.trim() ? `u-${assigneeName.value.trim()}` : undefined,
      plannedTestDate: plannedTestDate.value,
    });
    assignTarget.value = null;
    await load();
  } catch (e) {
    if (typeof globalThis.alert === "function") globalThis.alert((e as Error).message);
  } finally {
    saving.value = false;
  }
}

// 任务取消——M03.F02.I03：清空 assigneeName/assigneeId/plannedTestDate，回到未分配态。
// 任务字段走契约专用端点 PUT /api/receipts/{id}/task（UpdateSampleReceiptRequest
// 不含 assignee* 字段）。2026-12-05 人裁回活（镜像 nextjs/react 同批）；
// 失败须有反馈（2026-12-05 人裁 UX 缺口：直动作失败无 catch 静默），行保持已安排态可重试。
async function handleCancelAssign(r: SampleReceipt): Promise<void> {
  try {
    await receiptsAssignTask(r.id, { assigneeName: "" });
    await load();
  } catch (e) {
    if (typeof globalThis.alert === "function") globalThis.alert((e as Error).message);
  }
}
</script>

<template>
  <!-- B6 加载态：首载未到齐整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else>
    <!-- @entry M03.F02.I01 任务分配队列页 -->
    <PageHeader :title="t('task.title')" description="为接样单指定检测人员与计划日期" />

    <div class="mb-4 flex gap-2">
      <Input
        v-model="keyword"
        placeholder="按委托书编号搜索"
        class="max-w-sm"
        @keyup.enter="load()"
      />
      <Button variant="outline" @click="load()">{{ t("common.search") }}</Button>
    </div>

    <!-- 2026-09-23 用户裁定：「待安排接样单（N）」标题条删除，表格直接落白卡 -->
    <div class="bg-white rounded shadow">
      <Table class="w-full text-sm">
        <TableHeader class="bg-muted text-xs uppercase text-muted-foreground">
          <TableRow>
            <TableHead class="px-4 py-2 text-left">委托书编号</TableHead>
            <TableHead class="px-4 py-2 text-left">工程名称</TableHead>
            <TableHead class="px-4 py-2 text-left">检测人员</TableHead>
            <TableHead class="px-4 py-2 text-left">计划日期</TableHead>
            <TableHead class="px-4 py-2 text-left">流程状态</TableHead>
            <TableHead class="px-4 py-2 text-right whitespace-nowrap">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="items.length === 0 && !loading">
            <TableCell colspan="6" class="px-4 py-8 text-center text-muted-foreground">
              （无待安排接样单）
            </TableCell>
          </TableRow>
          <TableRow v-for="r in items" :key="r.id" class="border-t hover:bg-muted">
            <TableCell class="px-4 py-2 font-mono text-xs">
              <router-link :to="`/receipts/${r.id}`" class="text-info hover:underline">
                {{ r.commissionCode }}
              </router-link>
            </TableCell>
            <TableCell class="px-4 py-2">{{ r.projectName ?? "—" }}</TableCell>
            <TableCell class="px-4 py-2">
              <span v-if="r.assigneeName">{{ r.assigneeName }}</span>
              <span v-else class="text-muted-foreground">{{ t("task.unassigned") }}</span>
            </TableCell>
            <TableCell class="px-4 py-2">{{ r.plannedTestDate ?? "—" }}</TableCell>
            <TableCell class="px-4 py-2 text-xs">
              {{ flowStageLabel(r.flowStatus) }}
            </TableCell>
            <TableCell class="px-4 py-2 text-right whitespace-nowrap">
              <Button variant="outline" size="sm" data-fn="M03.F02.I01" @click="openAssign(r)">
                {{ t("task.assign") }}
              </Button>
              <!-- @entry M03.F02.I03 任务取消（已安排的接样单「取消任务」按钮，清空 assignee + plannedTestDate） -->
              <Button
                v-if="r.assigneeName"
                variant="link"
                class="text-destructive hover:underline"
                data-fn="M03.F02.I03"
                @click="handleCancelAssign(r)"
              >
                {{ t("task.cancel") }}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <Dialog
      :open="assignTarget !== null"
      @update:open="
        (v: boolean) => {
          if (!v) assignTarget = null;
        }
      "
    >
      <DialogContent class="sm:max-w-md gap-0">
        <DialogHeader class="mb-3">
          <DialogTitle>
            {{ t("task.dialogTitle", { code: assignTarget?.commissionCode ?? "" }) }}
          </DialogTitle>
          <DialogDescription>指定检测人员与计划检测日期。</DialogDescription>
        </DialogHeader>
        <div class="space-y-3">
          <Label class="text-xs block"
            >{{ t("task.assignee") }} *
            <Input
              v-model="assigneeName"
              :placeholder="t('task.assigneePlaceholder')"
              class="mt-1"
            />
          </Label>
          <Label class="text-xs block"
            >{{ t("task.plannedDate") }} *
            <Input v-model="plannedTestDate" type="date" class="mt-1" />
          </Label>
        </div>
        <DialogFooter class="mt-4 justify-end gap-2">
          <Button variant="outline" @click="assignTarget = null">{{ t("common.cancel") }}</Button>
          <Button
            variant="default"
            class="bg-info hover:bg-info/90"
            :disabled="saving || !assigneeName.trim() || !plannedTestDate"
            data-fn="M03.F02.I02"
            @click="handleSave()"
          >
            {{ t("common.save") }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
