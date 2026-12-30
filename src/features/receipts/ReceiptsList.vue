<script setup lang="ts">
// M03.F01 接样管理 — 列表 + flowStatus 三态过滤 + 新建/编辑/删除/提交
//
// 镜像 react 仓 src/features/receipts/ReceiptsList.tsx（vue 翻译规则 4 条）：
//   1. JSX → template；className → class
//   2. useState → ref / useEffect → onMounted/watch
//   3. 数据获取走全局 axios（http-client.ts 已装 baseUrl + Bearer 拦截器）
//   4. 弹窗 ConfirmModal → ConfirmDialog（Teleport to body，1:1 API）
//
// 功能 ID（2026-12-05 REQ-2026-043 锚位重排：新建=I03 创建 / 编辑=I04 更新 /
// 删除=I05 删除 / 过滤器=I11 新树行；提交按钮不挂页面锚——act 端点 M03.F01.I08
// 页面级消费，nextjs/react FlowStagePage 同形不挂 data-fn）：
//   M03.F01.I01 列表（行 data-fn）
//   M03.F01.I03 新建（按钮 data-fn + @entry）
//   M03.F01.I04 编辑（按钮 data-fn）
//   M03.F01.I05 删除（按钮 data-fn）
//   M03.F01.I11 三态过滤器（Select data-fn + @entry）
import { computed, onMounted, reactive, ref } from "vue";
import {
  receiptsActFlowReceiving,
  receiptsCreateReceipt,
  receiptsDeleteReceipt,
  receiptsListReceipts,
  receiptsUpdateReceipt,
} from "@/api/endpoints/receipts/receipts";
import type {
  Contract,
  InspectionReportName,
  ReceiptsListReceiptsParams,
  SampleReceipt,
} from "@/api/endpoints/model";
import { contractsListContracts } from "@/api/endpoints/contracts/contracts";
import { reportNamesListReportNames } from "@/api/endpoints/report-names/report-names";
import { currentOperator } from "@/lib/flow-operator";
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
import Select from "@/components/ui/Select.vue";
import SelectContent from "@/components/ui/SelectContent.vue";
import SelectItem from "@/components/ui/SelectItem.vue";
import SelectTrigger from "@/components/ui/SelectTrigger.vue";
import SelectValue from "@/components/ui/SelectValue.vue";
import Table from "@/components/ui/Table.vue";
import TableBody from "@/components/ui/TableBody.vue";
import TableCell from "@/components/ui/TableCell.vue";
import TableHead from "@/components/ui/TableHead.vue";
import TableHeader from "@/components/ui/TableHeader.vue";
import TableRow from "@/components/ui/TableRow.vue";
import ConfirmDialog from "@/components/app/ConfirmDialog.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { t, getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";
import { flowStageLabel } from "@/lib/flow-labels";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
// 流程阶段显示名走 src/lib/flow-labels.ts 六语目录（R-D1；本地 zh 字面 map 退役）

type Mode = { kind: "idle" } | { kind: "create" } | { kind: "edit"; id: string };
type FlowFilter = "__all__" | "receiving" | "submitted";

type ReceiptBody = {
  contractId: string;
  commissionCode: string;
  commissionDate: string;
  projectName: string;
  clientUnit: string;
  testCategory: string;
  sampleSource: string;
  categoryCode: string;
};

// 两个弹窗（新建 / 编辑）共用的下拉选项，避免 6 处字面量各自漂移。
const TEST_CATEGORIES = ["委托检验", "监督检验", "仲裁检验"] as const;
const SAMPLE_SOURCES = ["施工送检", "监督抽检", "委托送样"] as const;

const EMPTY_BODY: ReceiptBody = {
  contractId: "",
  commissionCode: "",
  commissionDate: "",
  projectName: "",
  clientUnit: "",
  testCategory: "委托检验",
  sampleSource: "施工送检",
  categoryCode: "",
};

const items = ref<SampleReceipt[]>([]);
// 合同下拉选项（创建接样必选合同——契约 contractId FK 校验，占位字面量必 400）
const contracts = ref<Contract[]>([]);
// 报告名称下拉（categoryCode FK→inspection_report_names.code，自由文本必 400）
const reportNames = ref<InspectionReportName[]>([]);
// flowFilter "__all__" 是 reka-ui 替代 raw <select value=""> 的 sentinel（reka-ui
// SelectItem 不允许 value=""，保留给 placeholder）；load() 只认 receiving /
// submitted，所以 "__all__" 天然翻译成「不下发 flowStatus」。
const flowFilter = ref<FlowFilter>("__all__");
const keyword = ref("");
const mode = ref<Mode>({ kind: "idle" });
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
const deleteTarget = ref<SampleReceipt | null>(null);
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && items.value.length === 0);
const submitting = ref<string | null>(null);
const form = reactive<ReceiptBody>({ ...EMPTY_BODY });

const editing = computed<SampleReceipt | null>(() => {
  if (mode.value.kind !== "edit") return null;
  const id = (mode.value as { kind: "edit"; id: string }).id;
  return items.value.find((r) => r.id === id) ?? null;
});

async function load(): Promise<void> {
  loading.value = true;
  try {
    const params: ReceiptsListReceiptsParams = { page: 1, pageSize: 50 };
    if (flowFilter.value === "receiving") params.flowStatus = "receiving";
    if (flowFilter.value === "submitted") params.flowStatus = "task_assignment";
    if (keyword.value) params.keyword = keyword.value;
    const res = await receiptsListReceipts(params);
    items.value = Array.isArray(res.data?.items) ? res.data.items : [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
  contractsListContracts({ page: 1, pageSize: 200 })
    .then((res) => {
      contracts.value = Array.isArray(res.data?.items) ? res.data.items : [];
    })
    .catch(() => {
      contracts.value = [];
    });
  reportNamesListReportNames({ page: 1, pageSize: 200 })
    .then((res) => {
      reportNames.value = Array.isArray(res.data?.items) ? res.data.items : [];
    })
    .catch(() => {
      reportNames.value = [];
    });
});

function openCreate(): void {
  Object.assign(form, EMPTY_BODY);
  mode.value = { kind: "create" };
}
function openEdit(r: SampleReceipt): void {
  Object.assign(form, {
    contractId: r.contractId,
    commissionCode: r.commissionCode,
    commissionDate: r.commissionDate,
    projectName: r.projectName ?? "",
    clientUnit: r.clientUnit ?? "",
    testCategory: r.testCategory,
    sampleSource: r.sampleSource,
    categoryCode: r.categoryCode,
  });
  mode.value = { kind: "edit", id: r.id };
}

async function handleSubmit(): Promise<void> {
  if (!editing.value) return;
  const r = editing.value;
  mode.value = { kind: "idle" };
  try {
    await receiptsUpdateReceipt(r.id, form);
    await load();
  } catch (e) {
    alertError((e as Error).message);
  }
}

async function handleCreate(): Promise<void> {
  if (!form.contractId) {
    alertError("请选择合同");
    return;
  }
  if (!form.categoryCode) {
    alertError("请选择报告名称");
    return;
  }
  mode.value = { kind: "idle" };
  try {
    await receiptsCreateReceipt({
      ...form,
      receivedBy: currentOperator(),
    });
    await load();
  } catch (e) {
    alertError((e as Error).message);
  }
}

async function handleSubmitReceipt(id: string): Promise<void> {
  submitting.value = id;
  try {
    // ADR-0035 act 模式：receiving 行的提交走 POST /api/receipts/receiving/act
    const res = await receiptsActFlowReceiving({
      ids: [id],
      action: "submit",
      operator: currentOperator(),
    });
    const results = Array.isArray(res?.data) ? res.data : [];
    const r = results[0];
    if (r?.ok) {
      await load();
    } else {
      alertError(r?.message ?? "提交失败");
    }
  } catch (e) {
    alertError((e as Error).message);
  } finally {
    submitting.value = null;
  }
}

async function handleDeleteConfirm(): Promise<void> {
  // 局部名不用 t——script 作用域里 t 已被 i18n 翻译函数占用
  const target = deleteTarget.value;
  if (!target) return;
  deleteTarget.value = null;
  try {
    await receiptsDeleteReceipt(target.id);
    await load();
  } catch (e) {
    alertError((e as Error).message);
  }
}

function alertError(msg: string): void {
  // 模板作用域不识别 window.alert；用代理函数
  if (typeof globalThis.alert === "function") globalThis.alert(msg);
}
</script>

<template>
  <!-- B6 加载态：首载未到齐整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else>
    <!-- @entry M03.F01.I01 接样管理列表页 -->
    <PageHeader :title="t('receipts.title')" description="接样单登记、提交与流程推进">
      <template #actions>
        <!-- @entry M03.F01.I03 新建接样按钮（创建接口，REQ-2026-043 重排） -->
        <Button
          variant="default"
          class="bg-info hover:bg-info/90"
          data-fn="M03.F01.I03"
          @click="openCreate"
        >
          {{ t("receipts.new") }}
        </Button>
      </template>
    </PageHeader>

    <div class="mb-4 flex gap-2">
      <!-- @entry M03.F01.I11 三态过滤器（REQ-2026-043 新树行，接样页语义正主；越界旧锚退役） -->
      <Select v-model="flowFilter" data-fn="M03.F01.I11">
        <SelectTrigger aria-label="流程状态筛选" class="w-40">
          <SelectValue placeholder="全部状态" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">全部状态</SelectItem>
          <SelectItem value="receiving">{{ t("flow.stage.receiving") }}</SelectItem>
          <SelectItem value="submitted">{{ t("receipts.submitted") }}</SelectItem>
        </SelectContent>
      </Select>
      <Input
        v-model="keyword"
        placeholder="按委托书编号搜索"
        class="max-w-sm"
        @keyup.enter="load()"
      />
      <Button variant="outline" size="sm" @click="load()">{{ t("common.search") }}</Button>
    </div>

    <!-- 2026-09-23 用户裁定：「接样列表（N）」标题条删除，表格直接落白卡 -->
    <div class="bg-white rounded shadow">
      <Table class="w-full text-sm">
        <TableHeader class="bg-muted text-xs uppercase text-muted-foreground">
          <TableRow>
            <TableHead class="px-4 py-2 text-left">{{ t("flow.col.commissionCode") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">工程名称</TableHead>
            <TableHead class="px-4 py-2 text-left">委托单位</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("flow.col.testCategory") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">流程状态</TableHead>
            <TableHead class="px-4 py-2 text-left">创建时间</TableHead>
            <TableHead class="px-4 py-2 text-right">{{ t("common.actions") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="items.length === 0 && !loading">
            <TableCell colspan="7" class="px-4 py-8 text-center text-muted-foreground"
              >（无数据）</TableCell
            >
          </TableRow>
          <TableRow
            v-for="r in items"
            :key="r.id"
            data-fn="M03.F01.I01"
            class="border-t hover:bg-muted"
          >
            <TableCell class="px-4 py-2 font-mono text-xs">
              <router-link :to="`/receipts/${r.id}`" class="text-info hover:underline">
                {{ r.commissionCode }}
              </router-link>
            </TableCell>
            <TableCell class="px-4 py-2">
              {{ pickI18n(r.projectName, r.projectNameI18n, getLocale()) || "—" }}
            </TableCell>
            <TableCell class="px-4 py-2">
              {{ pickI18n(r.clientUnit, r.clientUnitI18n, getLocale()) || "—" }}
            </TableCell>
            <!-- refdata-i18n 孪生消费点：Test Category 列经 pickI18n 按 locale 取值 -->
            <TableCell class="px-4 py-2">
              {{ pickI18n(r.testCategory, r.testCategoryI18n, getLocale()) }}
            </TableCell>
            <TableCell class="px-4 py-2">
              <span
                class="inline-block rounded px-2 py-0.5 text-xs"
                :class="{
                  'bg-info/10 text-info': r.flowStatus === 'receiving',
                  'bg-success/10 text-success': r.flowStatus === 'completed',
                  'bg-muted text-muted-foreground':
                    r.flowStatus !== 'receiving' && r.flowStatus !== 'completed',
                }"
              >
                {{ flowStageLabel(r.flowStatus) }}
              </span>
            </TableCell>
            <TableCell class="px-4 py-2 text-xs whitespace-nowrap text-muted-foreground">
              {{ (r.createdAt ?? "").slice(0, 10) }}
            </TableCell>
            <TableCell class="space-x-1 px-4 py-2 text-right whitespace-nowrap">
              <!-- 提交调 /api/receipts/receiving/act（M03.F01.I08 页面级消费），不挂页面锚 -->
              <Button
                v-if="r.flowStatus === 'receiving'"
                size="sm"
                variant="outline"
                :disabled="submitting === r.id"
                @click="handleSubmitReceipt(r.id)"
              >
                {{ t("common.submit") }}
              </Button>
              <Button size="sm" variant="outline" data-fn="M03.F01.I04" @click="openEdit(r)">
                {{ t("common.edit") }}
              </Button>
              <Button
                v-if="r.flowStatus === 'receiving'"
                variant="link"
                class="text-destructive hover:underline"
                data-fn="M03.F01.I05"
                @click="deleteTarget = r"
              >
                {{ t("common.delete") }}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- 新建 Dialog -->
    <Dialog
      :open="mode.kind === 'create'"
      @update:open="
        (v: boolean) => {
          if (!v) mode = { kind: 'idle' };
        }
      "
    >
      <DialogContent class="sm:max-w-xl gap-0 p-6">
        <DialogHeader class="gap-1.5 mb-3">
          <DialogTitle>{{ t("receipts.new") }}</DialogTitle>
          <DialogDescription>录入委托书基础信息（带 * 字段必填）。</DialogDescription>
        </DialogHeader>
        <div class="grid grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
          <div>
            <Label for="receipt-create-contract" class="text-xs">所属合同 *</Label>
            <Select v-model="form.contractId">
              <SelectTrigger
                id="receipt-create-contract"
                aria-label="所属合同 *"
                class="w-full mt-1"
              >
                <SelectValue placeholder="请选择合同" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in contracts" :key="c.id" :value="c.id">
                  {{ c.contractCode }}　{{
                    pickI18n(c.projectName, c.projectNameI18n, getLocale())
                  }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-create-code" class="text-xs">委托书编号 *</Label>
            <Input id="receipt-create-code" v-model="form.commissionCode" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-create-date" class="text-xs">委托日期 *</Label>
            <Input
              id="receipt-create-date"
              v-model="form.commissionDate"
              type="date"
              class="w-full mt-1"
            />
          </div>
          <div>
            <Label for="receipt-create-project" class="text-xs">工程名称 *</Label>
            <Input id="receipt-create-project" v-model="form.projectName" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-create-client" class="text-xs">委托单位 *</Label>
            <Input id="receipt-create-client" v-model="form.clientUnit" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-create-category" class="text-xs">检测类别 *</Label>
            <Select v-model="form.testCategory">
              <SelectTrigger id="receipt-create-category" aria-label="检测类别" class="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in TEST_CATEGORIES" :key="c" :value="c">{{ c }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-create-source" class="text-xs">样品来源 *</Label>
            <Select v-model="form.sampleSource">
              <SelectTrigger id="receipt-create-source" aria-label="样品来源" class="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="s in SAMPLE_SOURCES" :key="s" :value="s">{{ s }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-create-report-code" class="text-xs">报告名称 *</Label>
            <Select v-model="form.categoryCode">
              <SelectTrigger
                id="receipt-create-report-code"
                aria-label="报告名称 *"
                class="w-full mt-1"
              >
                <SelectValue placeholder="请选择报告名称" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="r in reportNames" :key="r.code" :value="r.code">
                  {{ r.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter class="mt-4 gap-2">
          <Button variant="outline" @click="mode = { kind: 'idle' }">取消</Button>
          <Button variant="default" class="bg-info hover:bg-info/90" @click="handleCreate()">
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 编辑 Dialog -->
    <Dialog
      :open="mode.kind === 'edit'"
      @update:open="
        (v: boolean) => {
          if (!v) mode = { kind: 'idle' };
        }
      "
    >
      <DialogContent class="sm:max-w-xl gap-0 p-6">
        <DialogHeader class="gap-1.5 mb-3">
          <DialogTitle>编辑接样 — {{ editing?.commissionCode ?? "" }}</DialogTitle>
          <DialogDescription>修改接样字段后保存。</DialogDescription>
        </DialogHeader>
        <div class="grid grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
          <div>
            <Label for="receipt-edit-contract" class="text-xs">所属合同</Label>
            <Select v-model="form.contractId" disabled>
              <SelectTrigger id="receipt-edit-contract" aria-label="所属合同" class="w-full mt-1">
                <SelectValue placeholder="请选择合同" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in contracts" :key="c.id" :value="c.id">
                  {{ c.contractCode }}　{{
                    pickI18n(c.projectName, c.projectNameI18n, getLocale())
                  }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-edit-code" class="text-xs">委托书编号 *</Label>
            <Input id="receipt-edit-code" v-model="form.commissionCode" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-edit-date" class="text-xs">委托日期 *</Label>
            <Input
              id="receipt-edit-date"
              v-model="form.commissionDate"
              type="date"
              class="w-full mt-1"
            />
          </div>
          <div>
            <Label for="receipt-edit-project" class="text-xs">工程名称 *</Label>
            <Input id="receipt-edit-project" v-model="form.projectName" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-edit-client" class="text-xs">委托单位 *</Label>
            <Input id="receipt-edit-client" v-model="form.clientUnit" class="w-full mt-1" />
          </div>
          <div>
            <Label for="receipt-edit-category" class="text-xs">检测类别 *</Label>
            <Select v-model="form.testCategory">
              <SelectTrigger id="receipt-edit-category" aria-label="检测类别" class="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in TEST_CATEGORIES" :key="c" :value="c">{{ c }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-edit-source" class="text-xs">样品来源 *</Label>
            <Select v-model="form.sampleSource">
              <SelectTrigger id="receipt-edit-source" aria-label="样品来源" class="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="s in SAMPLE_SOURCES" :key="s" :value="s">{{ s }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label for="receipt-edit-report-code" class="text-xs">报告名称 *</Label>
            <Select v-model="form.categoryCode">
              <SelectTrigger
                id="receipt-edit-report-code"
                aria-label="报告名称 *"
                class="w-full mt-1"
              >
                <SelectValue placeholder="请选择报告名称" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="r in reportNames" :key="r.code" :value="r.code">
                  {{ r.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter class="mt-4 gap-2">
          <Button variant="outline" @click="mode = { kind: 'idle' }">取消</Button>
          <Button variant="default" class="bg-info hover:bg-info/90" @click="handleSubmit()">
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      :open="deleteTarget !== null"
      :title="t('receipts.deleteTitle')"
      :message="
        deleteTarget ? t('receipts.deleteConfirm', { code: deleteTarget.commissionCode }) : ''
      "
      @confirm="handleDeleteConfirm()"
      @cancel="deleteTarget = null"
    />
  </div>
</template>
