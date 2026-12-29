<script setup lang="ts">
// M06.F07 报告名称维护 — 列表 + Dialog 弹窗（基础信息）
//
// 镜像 react 仓 src/features/report-names/ReportNameList.tsx（vue 翻译规则 4 条）。
// 2026-11-10 人裁：InspectionReportName.extFields（含 ExtFieldDef 族）随契约退役——
// 样品信息扩展属性的采集结构移交 ReportNameInterface（schema 驱动，ParamInterface 同构），
// 本维护面不再含 extFields 编辑。
//
// 功能 ID：
//   M06.F07.I01 列表（行 data-fn + 新建/编辑按钮 data-fn）
//   M06.F07.I02 关联（F07↔标准/参数）→ 行内「关联」→ ReportNameLinkDialog
import { computed, onMounted, reactive, ref } from "vue";
import {
  reportNamesCreateReportName,
  reportNamesDeleteReportName,
  reportNamesListReportNames,
  reportNamesUpdateReportName,
} from "@/api/endpoints/report-names/report-names";
import type {
  CreateInspectionReportNameRequest,
  InspectionReportName,
  UpdateInspectionReportNameRequest,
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
import ReportNameLinkDialog from "@/features/report-names/ReportNameLinkDialog.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";
import { unwrapListResponse } from "@/lib/responses";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
// 契约：报告名称以 code 为主键（无 id），PUT/DELETE 均按 code 寻址。
type Mode = { kind: "idle" } | { kind: "create" } | { kind: "edit"; code: string };

interface FormState {
  code: string;
  name: string;
  fullName: string;
  templatePath: string;
  description: string;
  sortOrder: number;
}

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  fullName: "",
  templatePath: "",
  description: "",
  sortOrder: 0,
};

const items = ref<InspectionReportName[]>([]);
const keyword = ref("");
const mode = ref<Mode>({ kind: "idle" });
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
const deleteTarget = ref<InspectionReportName | null>(null);
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && items.value.length === 0);
// M06.F07.I02 报告名称↔标准/参数关联弹窗
const linking = ref<InspectionReportName | null>(null);
const form = reactive<FormState>({ ...EMPTY_FORM });

const editing = computed<InspectionReportName | null>(() => {
  if (mode.value.kind !== "edit") return null;
  const code = (mode.value as { kind: "edit"; code: string }).code;
  return items.value.find((r) => r.code === code) ?? null;
});

async function load(): Promise<void> {
  loading.value = true;
  try {
    const res = await reportNamesListReportNames({
      ...(keyword.value ? { keyword: keyword.value } : {}),
      page: 1,
      pageSize: 50,
    });
    const { items: listItems } = unwrapListResponse<InspectionReportName>(res);
    items.value = listItems;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
});

function openCreate(): void {
  Object.assign(form, EMPTY_FORM);
  mode.value = { kind: "create" };
}
function openEdit(r: InspectionReportName): void {
  Object.assign(form, {
    code: r.code,
    name: r.name,
    fullName: r.fullName ?? "",
    templatePath: r.templatePath ?? "",
    description: r.description ?? "",
    sortOrder: r.sortOrder,
  });
  mode.value = { kind: "edit", code: r.code };
}
function closeDialog(): void {
  mode.value = { kind: "idle" };
}

// 暴露给 template 的告警通道（vue 模板表达式作用域不识别 window/globalThis）
function alertError(msg: string): void {
  globalThis.alert(msg);
}

async function submitForm(): Promise<void> {
  try {
    if (mode.value.kind === "create") {
      const body: CreateInspectionReportNameRequest = {
        code: form.code,
        name: form.name,
        fullName: form.fullName || undefined,
        templatePath: form.templatePath || undefined,
        description: form.description || undefined,
        sortOrder: form.sortOrder,
      };
      await reportNamesCreateReportName(body);
    } else if (mode.value.kind === "edit") {
      const code = (mode.value as { kind: "edit"; code: string }).code;
      const body: UpdateInspectionReportNameRequest = {
        name: form.name,
        fullName: form.fullName || undefined,
        templatePath: form.templatePath || undefined,
        description: form.description || undefined,
        sortOrder: form.sortOrder,
      };
      await reportNamesUpdateReportName(code, body);
    }
    closeDialog();
    await load();
  } catch (e) {
    alertError((e as Error).message);
  }
}

async function handleDeleteConfirm(): Promise<void> {
  const t = deleteTarget.value;
  if (!t) return;
  deleteTarget.value = null;
  try {
    await reportNamesDeleteReportName(t.code);
    await load();
  } catch (e) {
    alertError((e as Error).message);
  }
}
</script>

<template>
  <!-- B6 加载态：首载未到齐整页 PageLoading，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else>
    <PageHeader title="报告名称维护" description="报告名称与关联维护">
      <template #actions>
        <!-- @entry M06.F07.I01 新建报告名称按钮 -->
        <Button data-fn="M06.F07.I01" @click="openCreate"> 新建报告名称 </Button>
      </template>
    </PageHeader>

    <div class="mb-4 flex gap-2">
      <Input
        v-model="keyword"
        class="max-w-sm"
        placeholder="按编码 / 名称搜索"
        @keydown.enter="load"
      />
      <Button variant="outline" @click="load"> 搜索 </Button>
    </div>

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
            {{ mode.kind === "create" ? "新建报告名称" : `编辑报告名称 ${editing?.code ?? ""}` }}
          </DialogTitle>
          <DialogDescription>创建一条报告名称记录。</DialogDescription>
        </DialogHeader>
        <div class="px-6 py-4 max-h-[60vh] overflow-y-auto">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>编码 *</Label>
              <Input v-model="form.code" />
            </div>
            <div>
              <Label>简称 *</Label>
              <Input v-model="form.name" />
            </div>
            <div>
              <Label>全称</Label>
              <Input v-model="form.fullName" />
            </div>
            <div>
              <Label>模板路径</Label>
              <Input v-model="form.templatePath" />
            </div>
            <div>
              <Label>排序</Label>
              <Input v-model.number="form.sortOrder" type="number" />
            </div>
            <div class="md:col-span-2">
              <Label>描述</Label>
              <Input v-model="form.description" />
            </div>
          </div>
        </div>
        <DialogFooter class="px-6 py-3 border-t">
          <!-- @entry M06.F07.I01 表单内保存 -->
          <Button data-fn="M06.F07.I01" @click="submitForm">
            {{ mode.kind === "create" ? "创建" : "保存" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      :open="deleteTarget !== null"
      title="删除报告名称"
      :message="deleteTarget ? `确认删除报告名称 ${deleteTarget.code}？此操作不可撤销。` : ''"
      @confirm="handleDeleteConfirm"
      @cancel="deleteTarget = null"
    />

    <!-- 2026-09-23 用户裁定：「报告名称列表（N）」标题条删除，表格直接落白卡 -->
    <div class="mt-4 bg-white rounded-xl border shadow-sm">
      <Table class="w-full text-sm">
        <TableHeader class="bg-muted text-xs uppercase text-muted-foreground">
          <TableRow>
            <TableHead class="px-4 py-2 text-left">编码</TableHead>
            <TableHead class="px-4 py-2 text-left">简称</TableHead>
            <TableHead class="px-4 py-2 text-left">全称</TableHead>
            <TableHead class="px-4 py-2 text-left">模板</TableHead>
            <TableHead class="px-4 py-2 text-left">排序</TableHead>
            <TableHead class="px-4 py-2 text-right whitespace-nowrap">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="items.length === 0 && !loading">
            <TableCell colspan="6" class="px-4 py-8 text-center text-muted-foreground">
              （无数据）
            </TableCell>
          </TableRow>
          <TableRow
            v-for="r in items"
            :key="r.code"
            data-fn="M06.F07.I01"
            class="border-t hover:bg-muted"
          >
            <TableCell class="px-4 py-2 font-mono text-xs">{{ r.code }}</TableCell>
            <TableCell class="px-4 py-2">{{
              /* refdata-i18n ①数据孪生消费点：name/fullName 经 pickI18n 按 locale 取值 */
              pickI18n(r.name, r.nameI18n, getLocale())
            }}</TableCell>
            <TableCell class="px-4 py-2">{{
              r.fullName ? pickI18n(r.fullName, r.fullNameI18n, getLocale()) : "—"
            }}</TableCell>
            <TableCell class="px-4 py-2 font-mono text-xs">{{ r.templatePath ?? "—" }}</TableCell>
            <TableCell class="px-4 py-2 text-xs text-muted-foreground">{{ r.sortOrder }}</TableCell>
            <TableCell class="px-4 py-2 text-right whitespace-nowrap">
              <Button size="sm" variant="outline" data-fn="M06.F07.I02" @click="linking = r">
                关联
              </Button>
              <Button size="sm" variant="outline" class="ml-2" @click="openEdit(r)"> 编辑 </Button>
              <Button
                variant="link"
                class="ml-2 text-destructive hover:underline"
                @click="deleteTarget = r"
              >
                删除
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- M06.F07.I02 报告名称↔标准/参数关联弹窗 -->
    <ReportNameLinkDialog
      v-if="linking"
      :open="linking !== null"
      :report-name-code="linking.code"
      :report-name-label="linking.name"
      @update:open="
        (v: boolean) => {
          if (!v) linking = null;
        }
      "
      @changed="load"
    />
  </div>
</template>
