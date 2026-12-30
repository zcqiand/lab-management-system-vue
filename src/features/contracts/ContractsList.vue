<script setup lang="ts">
// M02.F01 合同管理 — 列表 + Dialog 弹窗（新建/编辑）+ 行内删除
//
// 镜像 react 仓 src/features/contracts/ContractsList.tsx（vue 翻译规则 4 条）：
//   1. JSX → template；className → class
//   2. useState → ref / useEffect → onMounted/watch
//   3. 数据获取走全局 axios（http-client.ts 已装 baseUrl + Bearer 拦截器）
//   4. 弹窗 ConfirmModal → ConfirmDialog（Teleport to body，1:1 API）
//
// 功能 ID：
//   M02.F01.I01 列表（行 data-fn）
//   M02.F01.I02 新建/编辑（按钮 data-fn + @entry）
//   M02.F01.I03 删除（按钮 data-fn）
import { computed, onMounted, reactive, ref } from "vue";
import {
  contractsCreateContract,
  contractsDeleteContract,
  contractsListContracts,
  contractsUpdateContract,
} from "@/api/endpoints/contracts/contracts";
import { inspectionDictionaryListSpecialties } from "@/api/endpoints/inspection-dictionary/inspection-dictionary";
import type {
  Contract,
  ContractStatus,
  ContractsListContractsParams,
  InspectionSpecialty,
} from "@/api/endpoints/model";
import { normalizeListResponse } from "@/lib/responses";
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
import SelectTrigger from "@/components/ui/SelectTrigger.vue";
import SelectContent from "@/components/ui/SelectContent.vue";
import SelectItem from "@/components/ui/SelectItem.vue";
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

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
type Mode = { kind: "idle" } | { kind: "create" } | { kind: "edit"; id: string };

type ContractBody = Omit<Contract, "id" | "tenantId" | "createdAt" | "updatedAt">;

const EMPTY_BODY: ContractBody = {
  contractCode: "",
  inspectionSpecialtyCode: "__none__",
  clientUnit: "",
  projectName: "",
  constructionUnit: "",
  witnessUnit: "",
  witness: "",
  status: "active",
};

// 检测专项下拉源（2026-12-12 用户裁定：文本框改下拉）——检测能力字典 specialties
// 全量（软降级：字典拉不到就空选项，不拦合同主列表）
const specialtyOptions = ref<InspectionSpecialty[]>([]);

async function loadSpecialtyOptions(): Promise<void> {
  try {
    const res = await inspectionDictionaryListSpecialties({ page: 1, pageSize: 100 });
    specialtyOptions.value = normalizeListResponse<InspectionSpecialty>(res.data).items;
  } catch {
    specialtyOptions.value = [];
  }
}

// __none__ 是 reka-ui SelectItem 替代 raw <option value=""> 的 sentinel（InspectionCapabilityList
// 同款）；提交时翻译回空串，wire 行为与旧文本框一致
function specialtyVal(v: string | undefined): string {
  return v && v !== "__none__" ? v : "";
}

const items = ref<Contract[]>([]);
// status "__all__" 是 reka-ui 替代 raw <select value=""> 的 sentinel（reka-ui
// SelectItem 不允许 value=""，保留给 placeholder；"__all__" 在 load() 里
// 翻译回空串才不下发给 API）
const status = ref<ContractStatus | "__all__">("__all__");
const keyword = ref("");
const mode = ref<Mode>({ kind: "idle" });
// B6 加载态：首屏即视为加载中（首帧不渲染空表壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
const deleteTarget = ref<Contract | null>(null);
// B6 加载态：首载未到齐前整页 PageLoading（列表为空且仍在加载才门控）
const showPageLoading = computed(() => loading.value && items.value.length === 0);
const form = reactive<ContractBody>({ ...EMPTY_BODY });

const editing = computed<Contract | null>(() => {
  if (mode.value.kind !== "edit") return null;
  const id = (mode.value as { kind: "edit"; id: string }).id;
  return items.value.find((c) => c.id === id) ?? null;
});

async function load(): Promise<void> {
  loading.value = true;
  try {
    // status.value === "__all__" 是 reka-ui 替代 raw <select value=""> 的 sentinel；
    // 空字符串 SelectItem 在 reka-ui 是禁用值（保留给 placeholder），所以走 __all__。
    const apiStatus = status.value === "__all__" ? "" : status.value;
    const params: ContractsListContractsParams = {
      ...(apiStatus ? { status: apiStatus } : {}),
      ...(keyword.value ? { keyword: keyword.value } : {}),
      page: 1,
      pageSize: 50,
    };
    const res = await contractsListContracts(params);
    items.value = Array.isArray(res.data?.items) ? res.data.items : [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void load();
  void loadSpecialtyOptions();
});

function openCreate(): void {
  Object.assign(form, EMPTY_BODY);
  mode.value = { kind: "create" };
}
function openEdit(c: Contract): void {
  Object.assign(form, {
    contractCode: c.contractCode,
    clientUnit: c.clientUnit,
    projectName: c.projectName,
    projectLocation: c.projectLocation,
    constructionUnit: c.constructionUnit,
    inspectionSpecialtyCode: c.inspectionSpecialtyCode || "__none__",
    buildingUnit: c.buildingUnit,
    supervisorUnit: c.supervisorUnit,
    inspectionPerson: c.inspectionPerson,
    inspectionPhone: c.inspectionPhone,
    witnessUnit: c.witnessUnit,
    witness: c.witness,
    witnessPhone: c.witnessPhone,
    contactPerson: c.contactPerson,
    contactPhone: c.contactPhone,
    entrustedDate: c.entrustedDate,
    status: c.status,
  });
  mode.value = { kind: "edit", id: c.id };
}
function closeDialog(): void {
  mode.value = { kind: "idle" };
}
function statusBadgeClass(s: Contract["status"]): string {
  return s === "active"
    ? "inline-block whitespace-nowrap rounded bg-success/10 px-2 py-0.5 text-xs text-success"
    : "inline-block whitespace-nowrap rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground";
}

// 暴露给 template 的告警通道（vue 模板表达式作用域不识别 window/globalThis）
function alertError(msg: string): void {
  globalThis.alert(msg);
}

async function submitForm(): Promise<void> {
  // __none__ sentinel 翻译后仅在真选中时下发——未选择=省键（undefined 序列化即无），
  // 不发显式空串：后端 FK 列空串必 500（2026-12-14 e2e vue 创建合同实证；
  // nextjs wire 同款为省键，REF 对齐）。
  const body: ContractBody = { ...form };
  const specialty = specialtyVal(form.inspectionSpecialtyCode);
  if (specialty) body.inspectionSpecialtyCode = specialty;
  else delete body.inspectionSpecialtyCode;
  try {
    if (mode.value.kind === "create") {
      await contractsCreateContract(body);
    } else if (mode.value.kind === "edit") {
      const id = (mode.value as { kind: "edit"; id: string }).id;
      await contractsUpdateContract(id, body);
    }
    closeDialog();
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
    <!-- 2026-09-23 用户裁定：眉行分组名（资料管理）删除，页头只留标题 + 描述 -->
    <PageHeader :title="t('contracts.title')" :description="t('contracts.subtitle')">
      <template #actions>
        <!-- @entry M02.F01.I02 新建合同按钮 -->
        <Button data-fn="M02.F01.I02" @click="openCreate">
          {{ t("contracts.new") }}
        </Button>
      </template>
    </PageHeader>

    <div class="mb-4 flex gap-2">
      <Select v-model="status">
        <!-- 2026-09-23 用户裁定：状态筛选不需要撑满，钉 w-36（弹窗表单内的
             状态 Select 仍 w-full 走栅格，不受影响） -->
        <SelectTrigger class="w-36 border rounded h-9 px-2 text-sm bg-white">
          <SelectValue :placeholder="t('contracts.filters.allStatuses')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">{{ t("contracts.filters.allStatuses") }}</SelectItem>
          <SelectItem value="active">{{ t("contracts.filters.active") }}</SelectItem>
          <SelectItem value="archived">{{ t("contracts.filters.archived") }}</SelectItem>
        </SelectContent>
      </Select>
      <Input
        v-model="keyword"
        class="max-w-sm"
        :placeholder="t('contracts.filters.searchPlaceholder')"
        @keydown.enter="load"
      />
      <Button variant="outline" @click="load">{{ t("common.search") }}</Button>
    </div>

    <Dialog
      :open="mode.kind === 'create' || mode.kind === 'edit'"
      @update:open="
        (v: boolean) => {
          if (!v) closeDialog();
        }
      "
    >
      <DialogContent class="max-w-2xl gap-0 p-0">
        <DialogHeader class="px-6 py-4 border-b">
          <DialogTitle>
            {{
              mode.kind === "create"
                ? t("contracts.createTitle")
                : t("contracts.editTitleWithCode", { code: editing?.contractCode ?? "" })
            }}
          </DialogTitle>
          <DialogDescription>
            {{ mode.kind === "create" ? t("contracts.createDesc") : t("contracts.editDesc") }}
          </DialogDescription>
        </DialogHeader>
        <div class="px-6 py-4 max-h-[60vh] overflow-y-auto">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>{{ t("contracts.field.code") }}</Label>
              <Input v-model="form.contractCode" />
            </div>
            <!-- 2026-12-12 用户裁定：签订日期紧跟合同编号，检测专项（下拉）再跟其后 -->
            <div>
              <Label>{{ t("contracts.field.entrustedDate") }}</Label>
              <Input v-model="form.entrustedDate" />
            </div>
            <div>
              <Label>{{ t("contracts.field.specialty") }}</Label>
              <Select v-model="form.inspectionSpecialtyCode">
                <SelectTrigger class="border rounded h-9 px-2 text-sm bg-white w-full">
                  <SelectValue :placeholder="t('contracts.field.notSelected')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{{ t("contracts.field.notSelected") }}</SelectItem>
                  <SelectItem v-for="s in specialtyOptions" :key="s.code" :value="s.code">
                    {{ s.code }} {{ pickI18n(s.name, s.nameI18n, getLocale()) }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{{ t("contracts.field.clientUnit") }}</Label>
              <Input v-model="form.clientUnit" />
            </div>
            <div>
              <Label>{{ t("contracts.field.projectName") }}</Label>
              <Input v-model="form.projectName" />
            </div>
            <div>
              <Label>{{ t("contracts.field.projectLocation") }}</Label>
              <Input v-model="form.projectLocation" />
            </div>
            <div>
              <Label>{{ t("contracts.field.constructionUnit") }}</Label>
              <Input v-model="form.constructionUnit" />
            </div>
            <div>
              <Label>{{ t("contracts.field.buildingUnit") }}</Label>
              <Input v-model="form.buildingUnit" />
            </div>
            <div>
              <Label>{{ t("contracts.field.supervisorUnit") }}</Label>
              <Input v-model="form.supervisorUnit" />
            </div>
            <div>
              <Label>{{ t("contracts.field.inspectionPerson") }}</Label>
              <Input v-model="form.inspectionPerson" />
            </div>
            <div>
              <Label>{{ t("contracts.field.inspectionPhone") }}</Label>
              <Input v-model="form.inspectionPhone" />
            </div>
            <div>
              <Label>{{ t("contracts.field.witnessUnit") }}</Label>
              <Input v-model="form.witnessUnit" />
            </div>
            <div>
              <Label>{{ t("contracts.field.witness") }}</Label>
              <Input v-model="form.witness" />
            </div>
            <div>
              <Label>{{ t("contracts.field.witnessPhone") }}</Label>
              <Input v-model="form.witnessPhone" />
            </div>
            <div>
              <Label>{{ t("contracts.field.contactPerson") }}</Label>
              <Input v-model="form.contactPerson" />
            </div>
            <div>
              <Label>{{ t("contracts.field.contactPhone") }}</Label>
              <Input v-model="form.contactPhone" />
            </div>
            <div>
              <Label>{{ t("common.status") }}</Label>
              <Select v-model="form.status">
                <SelectTrigger class="border rounded h-9 px-2 text-sm bg-white w-full">
                  <SelectValue placeholder="请选择状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{{ t("contracts.status.active") }}</SelectItem>
                  <SelectItem value="archived">{{ t("contracts.status.archived") }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter class="px-6 py-3 justify-end border-t">
          <!-- @entry M02.F01.I02 表单内保存 -->
          <Button data-fn="M02.F01.I02" @click="submitForm">
            {{ mode.kind === "create" ? t("common.create") : t("common.save") }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      :open="deleteTarget !== null"
      :title="t('contracts.deleteTitle')"
      :message="
        deleteTarget ? t('contracts.deleteConfirm', { code: deleteTarget.contractCode }) : ''
      "
      @confirm="
        async () => {
          if (!deleteTarget) return;
          // 局部名不用 t——模板作用域里 t 已被 i18n 翻译函数占用
          const target = deleteTarget;
          deleteTarget = null;
          try {
            await contractsDeleteContract(target.id);
            await load();
          } catch (e) {
            alertError((e as Error).message);
          }
        }
      "
      @cancel="deleteTarget = null"
    />

    <!-- 2026-09-23 用户裁定：「合同列表（N）」标题条删除，表格直接落在白卡上 -->
    <div class="mt-4 bg-white rounded-xl border shadow-sm">
      <Table class="w-full text-sm">
        <TableHeader class="bg-muted text-xs uppercase text-muted-foreground">
          <TableRow>
            <TableHead class="px-4 py-2 text-left">{{ t("contracts.col.code") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("contracts.col.projectName") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("contracts.col.clientUnit") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("contracts.col.witness") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("common.status") }}</TableHead>
            <TableHead class="px-4 py-2 text-left">{{ t("contracts.col.signedDate") }}</TableHead>
            <TableHead class="px-4 py-2 text-right whitespace-nowrap">
              {{ t("common.actions") }}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-if="items.length === 0 && !loading">
            <TableCell colspan="7" class="px-4 py-8 text-center text-muted-foreground">
              {{ t("contracts.noData") }}
            </TableCell>
          </TableRow>
          <TableRow
            v-for="c in items"
            :key="c.id"
            data-fn="M02.F01.I01"
            class="border-t hover:bg-muted"
          >
            <TableCell class="px-4 py-2 font-mono text-xs">{{ c.contractCode }}</TableCell>
            <!-- refdata-i18n 孪生消费点：三列经 pickI18n 按 locale 取值（缺键回基列） -->
            <TableCell class="px-4 py-2">
              {{ pickI18n(c.projectName, c.projectNameI18n, getLocale()) }}
            </TableCell>
            <TableCell class="px-4 py-2">
              {{ pickI18n(c.clientUnit, c.clientUnitI18n, getLocale()) }}
            </TableCell>
            <TableCell class="px-4 py-2">
              {{ pickI18n(c.witness, c.witnessI18n, getLocale()) }}
            </TableCell>
            <TableCell class="px-4 py-2">
              <span :class="statusBadgeClass(c.status)">
                {{
                  c.status === "active"
                    ? t("contracts.status.active")
                    : t("contracts.status.archived")
                }}
              </span>
            </TableCell>
            <TableCell class="px-4 py-2 text-xs whitespace-nowrap text-muted-foreground">
              {{ c.entrustedDate ?? "—" }}
            </TableCell>
            <TableCell class="px-4 py-2 text-right whitespace-nowrap">
              <Button size="sm" variant="outline" @click="openEdit(c)">
                {{ t("common.edit") }}
              </Button>
              <Button
                variant="link"
                class="ml-2 text-destructive hover:underline"
                data-fn="M02.F01.I03"
                @click="deleteTarget = c"
              >
                {{ t("common.delete") }}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
