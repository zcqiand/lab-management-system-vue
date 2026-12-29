<script setup lang="ts">
// M06.F05 计算方法维护 — 列表 + Dialog 弹窗（镜像 react 仓）。
//
// 2026-11-17 人裁（specimen_count 迁移 Phase 3）：specimenCount 随契约删列退役——
// 组数由参数界面 schema rows 驱动，本维护面不再采集/展示。
//
// 契约复合主键：PUT/DELETE /api/calculation-methods/{inspectionObjectCode}/{inspectionParameterCode}。
// 契约 list 无 keyword/page 参数（只支持按两个主键维度过滤）→ 搜索框走客户端过滤（GAP 见迁移报告）。
import { computed, onMounted, reactive, ref } from "vue";
import {
  calculationMethodsCreateCalculationMethod,
  calculationMethodsDeleteCalculationMethod,
  calculationMethodsListCalculationMethods,
  calculationMethodsUpdateCalculationMethod,
} from "@/api/endpoints/calculation-methods/calculation-methods";
import {
  inspectionDictionaryListObjects,
  inspectionDictionaryListParameters,
  inspectionDictionaryListStandards,
} from "@/api/endpoints/inspection-dictionary/inspection-dictionary";
import type {
  CalculationMethod,
  CreateCalculationMethodRequest,
  UpdateCalculationMethodRequest,
} from "@/api/endpoints/model";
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
import ConfirmDialog from "@/components/app/ConfirmDialog.vue";
import Select from "@/components/ui/Select.vue";
import SelectContent from "@/components/ui/SelectContent.vue";
import SelectItem from "@/components/ui/SelectItem.vue";
import SelectTrigger from "@/components/ui/SelectTrigger.vue";
import SelectValue from "@/components/ui/SelectValue.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";
import MarkdownRemark from "@/components/app/MarkdownRemark.vue";

// @entry M06.F05.I01
// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
type CalcRule = CalculationMethod;

/** 行主键：契约无 id，用复合主键串 */
function rowKey(row: CalcRule): string {
  return `${row.inspectionObjectCode}/${row.inspectionParameterCode}`;
}

interface Opt {
  code: string;
  name: string;
  /** refdata-i18n ①数据孪生：五语译文（可空=未灌） */
  nameI18n?: Record<string, string>;
}

const ALGORITHMS: Array<{ value: string; label: string }> = [
  { value: "simple_avg", label: "简单平均" },
  { value: "compressive_strength", label: "抗压强度" },
  { value: "flexural_strength", label: "抗折强度" },
  { value: "steel_tensile", label: "钢材拉伸" },
  { value: "formula", label: "公式计算" },
  { value: "manual", label: "人工判定" },
];
const ALGO_LABEL = Object.fromEntries(ALGORITHMS.map((a) => [a.value, a.label]));

const EMPTY_FORM: Record<string, string> = {
  inspectionObjectCode: "",
  inspectionParameterCode: "",
  testingStandardCode: "",
  algorithmType: "manual",
  roundingRule: "",
  remark: "",
};

const allItems = ref<CalcRule[]>([]);
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
const error = ref<string | null>(null);
const objects = ref<Opt[]>([]);
const parameters = ref<Opt[]>([]);
const standards = ref<Opt[]>([]);
const keyword = ref("");

// 契约 list 端点无 keyword 参数 → 搜索框客户端过滤（GAP 见迁移报告）
const items = computed<CalcRule[]>(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return allItems.value;
  return allItems.value.filter(
    (r) =>
      r.inspectionObjectCode.toLowerCase().includes(kw) ||
      r.inspectionParameterCode.toLowerCase().includes(kw) ||
      (r.remark ?? "").toLowerCase().includes(kw),
  );
});

// refdata-i18n ①数据孪生消费点：反查名经 pickI18n 按当前 locale 取值
function objectNameOf(code: string): string | undefined {
  const o = objects.value.find((o) => o.code === code);
  return o ? pickI18n(o.name, o.nameI18n, getLocale()) : undefined;
}
function parameterNameOf(code: string): string | undefined {
  const p = parameters.value.find((p) => p.code === code);
  return p ? pickI18n(p.name, p.nameI18n, getLocale()) : undefined;
}

type Mode = { kind: "idle" } | { kind: "create" } | { kind: "edit"; item: CalcRule };
const mode = ref<Mode>({ kind: "idle" });
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && items.value.length === 0);
const form = reactive<Record<string, string>>({ ...EMPTY_FORM });
const saveError = ref<string | null>(null);
const deleteTarget = ref<CalcRule | null>(null);
const deleteError = ref<string | null>(null);
const deleting = ref(false);

async function load(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const res = await calculationMethodsListCalculationMethods();
    // 契约 200 是裸数组；测试/部分后端回 Page 形状，双形状兜住
    const data = res.data as unknown as CalcRule[] | { items?: CalcRule[] } | undefined;
    allItems.value = Array.isArray(data) ? data : (data?.items ?? []);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "加载失败";
    allItems.value = [];
  } finally {
    loading.value = false;
  }
}

async function loadOptions(): Promise<void> {
  const [oRes, pRes, sRes] = await Promise.all([
    inspectionDictionaryListObjects({ page: 1, pageSize: 200 }).catch(
      () => ({ data: { items: [] } }) as never,
    ),
    inspectionDictionaryListParameters({ page: 1, pageSize: 200 }).catch(
      () => ({ data: { items: [] } }) as never,
    ),
    inspectionDictionaryListStandards({ page: 1, pageSize: 200 }).catch(
      () => ({ data: { items: [] } }) as never,
    ),
  ]);
  objects.value = Array.isArray((oRes.data as { items?: Opt[] })?.items)
    ? (oRes.data as { items: Opt[] }).items
    : [];
  parameters.value = Array.isArray((pRes.data as { items?: Opt[] })?.items)
    ? (pRes.data as { items: Opt[] }).items
    : [];
  standards.value = Array.isArray((sRes.data as { items?: Opt[] })?.items)
    ? (sRes.data as { items: Opt[] }).items
    : [];
}

onMounted(async () => {
  await Promise.all([load(), loadOptions()]);
});

function openCreate(): void {
  Object.assign(form, EMPTY_FORM);
  saveError.value = null;
  mode.value = { kind: "create" };
}
function openEdit(row: CalcRule): void {
  Object.assign(form, {
    inspectionObjectCode: row.inspectionObjectCode,
    inspectionParameterCode: row.inspectionParameterCode,
    testingStandardCode: row.testingStandardCode ?? "",
    algorithmType: row.algorithmType,
    roundingRule: row.roundingRule ?? "",
    remark: row.remark ?? "",
  });
  saveError.value = null;
  mode.value = { kind: "edit", item: row };
}
function closeDialog(): void {
  mode.value = { kind: "idle" };
}
function alertError(msg: string): void {
  globalThis.alert(msg);
}

async function submitForm(): Promise<void> {
  saveError.value = null;
  // __none__ 是 reka-ui SelectItem 替代 raw <option value=""> 的 sentinel（reka-ui
  // SelectItem 显式禁止空字符串 value），翻译回空串让后端字段缺失
  const objVal = form.inspectionObjectCode;
  const paramVal = form.inspectionParameterCode;
  const stdVal = form.testingStandardCode;
  const algo = form.algorithmType as CalcRule["algorithmType"];
  try {
    if (mode.value.kind === "create") {
      const payload: CreateCalculationMethodRequest = {
        inspectionObjectCode: objVal && objVal !== "__none__" ? objVal : "",
        inspectionParameterCode: paramVal && paramVal !== "__none__" ? paramVal : "",
        testingStandardCode: stdVal && stdVal !== "__none__" ? stdVal : undefined,
        algorithmType: algo,
        roundingRule: form.roundingRule || undefined,
        remark: form.remark || undefined,
      };
      await calculationMethodsCreateCalculationMethod(payload);
    } else if (mode.value.kind === "edit") {
      const t = mode.value.item;
      const payload: UpdateCalculationMethodRequest = {
        testingStandardCode: stdVal && stdVal !== "__none__" ? stdVal : undefined,
        algorithmType: algo,
        roundingRule: form.roundingRule || undefined,
        remark: form.remark || undefined,
      };
      // 契约复合主键寻址：/{inspectionObjectCode}/{inspectionParameterCode}
      await calculationMethodsUpdateCalculationMethod(
        t.inspectionObjectCode,
        t.inspectionParameterCode,
        payload,
      );
    }
    closeDialog();
    await load();
  } catch (e: unknown) {
    const msg =
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "保存失败";
    saveError.value = msg;
  }
}

function startDelete(row: CalcRule): void {
  deleteTarget.value = row;
  deleteError.value = null;
}
async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) return;
  deleting.value = true;
  deleteError.value = null;
  try {
    await calculationMethodsDeleteCalculationMethod(
      deleteTarget.value.inspectionObjectCode,
      deleteTarget.value.inspectionParameterCode,
    );
    deleteTarget.value = null;
    await load();
  } catch (e: unknown) {
    const msg =
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "删除失败";
    deleteError.value = msg;
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <!-- @entry M06.F05.I01 计算方法维护列表 -->
  <!-- B6 加载态：首载未到齐整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else data-fn="M06.F05.I01" class="space-y-4">
    <PageHeader title="计算方法维护" description="算法类型与修约规则（按检测项目 + 检测参数）">
      <template #actions>
        <Button data-fn="M06.F05.I01" @click="openCreate"> 新建计算方法 </Button>
      </template>
    </PageHeader>

    <div class="flex gap-2">
      <Input v-model="keyword" class="max-w-sm" placeholder="搜索项目/参数" />
    </div>

    <div v-if="error" role="alert" class="text-sm text-destructive bg-destructive/10 p-2 rounded">
      {{ error }}
    </div>

    <div
      v-if="!loading && items.length === 0"
      class="text-sm text-muted-foreground text-center py-8"
    >
      暂无计算方法
    </div>

    <Table v-else class="w-full text-sm bg-white rounded shadow overflow-hidden">
      <TableHeader class="bg-muted text-muted-foreground">
        <TableRow>
          <TableHead class="px-4 py-2 text-left">检测项目</TableHead>
          <TableHead class="px-4 py-2 text-left">检测参数</TableHead>
          <TableHead class="px-4 py-2 text-left">判定标准</TableHead>
          <TableHead class="px-4 py-2 text-left">算法类型</TableHead>
          <!-- 1.B⑫ batch 3（镜像 nextjs 5897007 / react 9a4324a）「网格列表增加说明，
               即放预览内容」：备注 Markdown 以预览内容上列（MarkdownRemark 行内
               公式，同编辑弹窗预览面）——翻案 2026-11-18「列表不挂备注列」裁
               （用户原话为据） -->
          <TableHead class="px-4 py-2 text-left">说明</TableHead>
          <TableHead class="px-4 py-2 text-left w-32">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in items" :key="rowKey(row)" class="border-t hover:bg-muted">
          <TableCell class="px-4 py-2 align-top">
            <div class="font-mono text-xs">{{ row.inspectionObjectCode }}</div>
            <div
              v-if="objectNameOf(row.inspectionObjectCode)"
              class="text-xs text-muted-foreground"
            >
              {{ objectNameOf(row.inspectionObjectCode) }}
            </div>
          </TableCell>
          <TableCell class="px-4 py-2 align-top">
            <div class="font-mono text-xs">{{ row.inspectionParameterCode }}</div>
            <div
              v-if="parameterNameOf(row.inspectionParameterCode)"
              class="text-xs text-muted-foreground"
            >
              {{ parameterNameOf(row.inspectionParameterCode) }}
            </div>
          </TableCell>
          <TableCell class="px-4 py-2 font-mono text-xs">{{
            row.testingStandardCode ?? "-"
          }}</TableCell>
          <TableCell class="px-4 py-2">
            <span class="inline-flex items-center rounded border px-2 py-0.5 text-xs">{{
              ALGO_LABEL[row.algorithmType] ?? row.algorithmType
            }}</span>
          </TableCell>
          <TableCell class="px-4 py-2">
            <MarkdownRemark
              :text="row.remark ? pickI18n(row.remark, row.remarkI18n, getLocale()) : ''"
              class-name="text-sm"
            />
          </TableCell>
          <TableCell class="px-4 py-2 text-xs whitespace-nowrap">
            <Button
              variant="link"
              class="text-primary hover:underline mr-3"
              data-fn="M06.F05.I01"
              :aria-label="`编辑 ${rowKey(row)}`"
              @click="openEdit(row)"
            >
              编辑
            </Button>
            <Button
              variant="link"
              class="text-destructive hover:underline"
              data-fn="M06.F05.I01"
              :aria-label="`删除 ${rowKey(row)}`"
              @click="startDelete(row)"
            >
              删除
            </Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>

    <div class="text-sm text-muted-foreground">共 {{ items.length }} 条</div>

    <Dialog
      :open="mode.kind === 'create' || mode.kind === 'edit'"
      @update:open="
        (v: boolean) => {
          if (!v) closeDialog();
        }
      "
    >
      <DialogContent class="max-w-xl gap-0 p-0">
        <DialogHeader class="px-6 py-4 border-b">
          <DialogTitle>
            {{ mode.kind === "create" ? "新建计算方法" : "编辑计算方法" }}
          </DialogTitle>
          <DialogDescription>复合主键：检测项目 + 检测参数</DialogDescription>
        </DialogHeader>
        <div class="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-3 text-sm">
          <div v-if="saveError" role="alert" class="text-destructive bg-destructive/10 p-2 rounded">
            {{ saveError }}
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <Label for="inspectionObjectCode">检测项目</Label>
              <Select v-model="form.inspectionObjectCode">
                <SelectTrigger id="inspectionObjectCode" class="w-full">
                  <SelectValue placeholder="未选择" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">未选择</SelectItem>
                  <SelectItem v-for="o in objects" :key="o.code" :value="o.code">
                    {{ o.code }} {{ o.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label for="inspectionParameterCode">检测参数</Label>
              <Select v-model="form.inspectionParameterCode">
                <SelectTrigger id="inspectionParameterCode" class="w-full">
                  <SelectValue placeholder="未选择" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">未选择</SelectItem>
                  <SelectItem v-for="p in parameters" :key="p.code" :value="p.code">
                    {{ p.code }} {{ p.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label for="testingStandardCode">判定标准（可选）</Label>
            <Select v-model="form.testingStandardCode">
              <SelectTrigger id="testingStandardCode" class="w-full">
                <SelectValue placeholder="不指定" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">不指定</SelectItem>
                <SelectItem v-for="s in standards" :key="s.code" :value="s.code">
                  {{ s.code }} {{ s.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <Label for="algorithmType">算法类型</Label>
              <Select v-model="form.algorithmType">
                <SelectTrigger id="algorithmType" class="w-full">
                  <SelectValue placeholder="选择算法类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="a in ALGORITHMS" :key="a.value" :value="a.value">
                    {{ a.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>修约规则</Label>
              <Input v-model="form.roundingRule" placeholder="如 修约到 0.1" />
            </div>
          </div>
          <div>
            <Label>备注</Label>
            <Input v-model="form.remark" />
          </div>
        </div>
        <DialogFooter class="px-6 py-3 gap-2 border-t">
          <Button variant="outline" @click="closeDialog"> 取消 </Button>
          <Button data-fn="M06.F05.I01" @click="submitForm"> 保存 </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      :open="deleteTarget !== null"
      title="删除计算方法"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="deleteTarget = null"
    >
      <p>
        确定删除
        <span class="font-mono">
          {{ deleteTarget?.inspectionObjectCode }} /
          {{ deleteTarget?.inspectionParameterCode }} </span
        >？
      </p>
      <p v-if="deleteError" role="alert" class="mt-2 text-destructive">{{ deleteError }}</p>
    </ConfirmDialog>
  </div>
</template>
