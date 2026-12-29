<script setup lang="ts">
// CategoryDictList — react/src/features/dicts/CategoryDictList.tsx 的镜像
// （Sprint 2 Batch 1 — 基础数据 4 码表 M04.F06/F07/F08/F09）。
//
// 1.B⑫ batch 2（2026-12-09 人裁，镜像 nextjs 28fc8bb 正典，react c6bc081 同款
// 回放）：左树两级化——父节点=检测专项，叶子=检测项目（父子归属真源=
// specialty-object 关联表；无关联项目落「未分类」兜底组）；节点计数徽标
// （叶=该项目当前码表条目数，父=子叶之和；计数全量拉一次 catalog 列表
// **禁带 pageSize**——rules catalog 列表是 LIMIT/OFFSET 真切片，硬传 200
// 会把首屏之外的条目全部漏计）；折叠/展开（null=尚未初始化，首渲全展开）；
// 零条目专项也上树且计数 0 恒显；保存/删除后 fetchCounts 刷新；
// ConfirmDialog widthClass（备注 textarea rows=4 多行 + 弹窗 w-[768px] 加宽，
// 2026-12-02 用户指令形状）。
//
// 翻译规则（docs/conventions/sprint-roadmap.md「翻译规则」）4 条：
//   1. JSX → template 语法：className → class
//   2. hook → composition：useState → ref、useEffect → onMounted/watch
//   3. Context → Pinia store（本组件无 auth 依赖，跳过）
//   4. react-query → vue-query（本组件保持手动 fetch + axios，与 nextjs 仓
//      数据层 1:1；vue-query 适合 list 组件，本批暂不引入，避免新依赖）
//   5. data-fn / @entry / fnTest 完全不动（data-fn 属性挂 4 条 dataFn；
//      vue fnTest 用测试名 `[Mxx.Fyy.Izz] 描述` 形式，不挂 @entry）
//
// 与 nextjs 仓的差异（vue 仓减法）：
//   - 拖拽排序：本批不装 vue-draggable-plus（nextjs 用 @dnd-kit/sortable，
//     是 React 专用，vue 没有 1:1 对应；sortOrder 字段保留只读显示，
//     后续装 vue-draggable-plus 后再补 onDragEnd 持久化）
//   - 数据获取走全局 axios（http-client.ts 已装 baseUrl + Bearer 拦截器）
//   - 弹窗用 src/components/app/ConfirmDialog.vue 替代 react ConfirmModal
//
// 功能 ID 映射（与 nextjs 一致）：
//   M04.F06.I01 / I02 / I03  → models
//   M04.F07.I01 / I02 / I03  → specifications
//   M04.F08.I01 / I02 / I03  → grades
//   M04.F09.I01 / I02 / I03  → brands

import { computed, onMounted, ref, watch, watchEffect } from "vue";
import type { AxiosResponse } from "axios";
import {
  catalogCreateBrand,
  catalogCreateGrade,
  catalogCreateModel,
  catalogCreateSpec,
  catalogDeleteBrand,
  catalogDeleteGrade,
  catalogDeleteModel,
  catalogDeleteSpec,
  catalogListBrands,
  catalogListGrades,
  catalogListModels,
  catalogListSpecs,
  catalogUpdateBrand,
  catalogUpdateGrade,
  catalogUpdateModel,
  catalogUpdateSpec,
} from "@/api/endpoints/inspection-catalog/inspection-catalog";
import {
  inspectionDictionaryListObjects,
  inspectionDictionaryListSpecialties,
  inspectionDictionaryListSpecialtyObjectLinks,
} from "@/api/endpoints/inspection-dictionary/inspection-dictionary";
import type { InspectionModel, InspectionObject } from "@/api/endpoints/model";
import PageHeader from "@/components/app/PageHeader.vue";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Label from "@/components/ui/Label.vue";
import Select from "@/components/ui/Select.vue";
import SelectTrigger from "@/components/ui/SelectTrigger.vue";
import SelectContent from "@/components/ui/SelectContent.vue";
import SelectItem from "@/components/ui/SelectItem.vue";
import SelectValue from "@/components/ui/SelectValue.vue";
import { t, getLocale } from "@/i18n";
import { pickI18n } from "@/i18n/pick-i18n";

// endpoint → dict.entity.* 键（正典 react 同款映射；弹窗标题实体名来源）
const ENTITY_KEY = {
  "/models": "dict.entity.models",
  "/specifications": "dict.entity.specifications",
  "/grades": "dict.entity.grades",
  "/brands": "dict.entity.brands",
} as const;
import ConfirmDialog from "@/components/app/ConfirmDialog.vue";
import PageLoading from "@/components/app/PageLoading.vue";
import { unwrapListResponse } from "@/lib/responses";

// 类型走 orval 生成物（src/api/endpoints/model）——SSOT 是 shared TypeSpec。
// 契约：4 码表实体以 code 为主键（无 id），CreateCatalogEntryRequest.code 必填。
type DictItem = InspectionModel;

type CatalogListParams = {
  page?: number;
  pageSize?: number;
  inspectionObjectCode?: string;
  keyword?: string;
};

/** prop endpoint 值保持 /models 等字面量（测试与 4 个 page wrapper 共用），映射到 orval 具名函数 */
type CatalogResource = "/models" | "/specifications" | "/grades" | "/brands";

const CATALOG_API: Record<
  CatalogResource,
  {
    list: (params?: CatalogListParams) => Promise<AxiosResponse<{ items: unknown[] }>>;
    create: (body: {
      code: string;
      inspectionObjectCode?: string;
      name: string;
      remark?: string;
      sortOrder?: number;
    }) => Promise<AxiosResponse<unknown>>;
    update: (
      code: string,
      body: { inspectionObjectCode?: string; name?: string; remark?: string; sortOrder?: number },
    ) => Promise<AxiosResponse<unknown>>;
    remove: (code: string) => Promise<AxiosResponse<void>>;
  }
> = {
  "/models": {
    list: catalogListModels,
    create: catalogCreateModel,
    update: catalogUpdateModel,
    remove: catalogDeleteModel,
  },
  "/specifications": {
    list: catalogListSpecs,
    create: catalogCreateSpec,
    update: catalogUpdateSpec,
    remove: catalogDeleteSpec,
  },
  "/grades": {
    list: catalogListGrades,
    create: catalogCreateGrade,
    update: catalogUpdateGrade,
    remove: catalogDeleteGrade,
  },
  "/brands": {
    list: catalogListBrands,
    create: catalogCreateBrand,
    update: catalogUpdateBrand,
    remove: catalogDeleteBrand,
  },
};

/** 检测专项（树父节点；中文 UI「检测专项」，类型沿用契约命名） */
interface SpecialtyLite {
  code: string;
  name: string;
  sortOrder?: number;
}

/** 检测专项 ↔ 检测项目 关联行（树父子归属真源，M06.F02.I05） */
interface SpecialtyObjectLinkLite {
  inspectionSpecialtyCode: string;
  inspectionObjectCode: string;
}

/** 无关联归属的项目落的兜底分组编码（不会与真实专项 code 撞） */
const UNLINKED_GROUP = "__unlinked";

interface Props {
  /** 码表资源：/models /specifications /grades /brands */
  endpoint: CatalogResource;
  title: string;
  hint?: string;
  /** 功能 ID（用于 data-fn 入口标记），格式 Mxx.Fyy.Izz */
  dataFn?: string;
  /** 新建按钮 data-fn */
  createDataFn?: string;
  /** 编辑按钮 data-fn */
  editDataFn?: string;
  /** 删除按钮 data-fn */
  deleteDataFn?: string;
}

const props = defineProps<Props>();

const objects = ref<InspectionObject[]>([]);
const specialties = ref<SpecialtyLite[]>([]);
const links = ref<SpecialtyObjectLinkLite[]>([]);
// 展开集合（null=尚未初始化，首渲全展开）
const expanded = ref<Set<string> | null>(null);
// 节点计数（key=项目 code）：叶=该项目当前码表条目数，父=子叶之和。
// 计数来自全量拉一次 catalog 列表（契约语义「仅回显不切片」返回全量）
const counts = ref<Record<string, number>>({});
const selectedCode = ref<string | null>(null);
const list = ref<DictItem[]>([]);
// B6 加载态：首屏即视为加载中（首帧不渲染空壳；refetch 时列表保持旧数据，不回空页）
const loading = ref(true);
// B6 加载态：检测项目树未就绪也视为整页加载中（树与列表都到齐才出界面）
const objectsReady = ref(false);
// B6 加载态：首载未到齐前整页 PageLoading
const showPageLoading = computed(
  () => (loading.value || !objectsReady.value) && list.value.length === 0,
);
const errorMsg = ref<string | null>(null);

const formOpen = ref(false);
const editing = ref<DictItem | null>(null);
const formCode = ref("");
const formObject = ref("");
const formName = ref("");
const formRemark = ref("");
const saving = ref(false);
const deleteTarget = ref<DictItem | null>(null);
const deleting = ref(false);

const selectedObject = computed(
  () => objects.value.find((o) => o.code === selectedCode.value) ?? null,
);

const api = computed(() => CATALOG_API[props.endpoint]);

// 过期响应守卫计数器：fetchList 每次发起自增，响应只有 seq 等于当前值才允许写状态
// （树默认选中与用户点击两次 list 请求并发乱序——先发的旧选中响应后到会把新
// 选中行冲回旧值；react 正典 fetchSeq 同款）
const fetchSeq = ref(0);

async function fetchList(): Promise<void> {
  if (!selectedCode.value) {
    list.value = [];
    // B6 加载态：loading 初值改 true 后，无选中对象分支也必须落定，避免整页加载态卡死
    loading.value = false;
    return;
  }
  const seq = ++fetchSeq.value;
  loading.value = true;
  errorMsg.value = null;
  try {
    const res = await api.value.list({
      page: 1,
      pageSize: 200,
      inspectionObjectCode: selectedCode.value,
    });
    if (seq !== fetchSeq.value) return;
    const items = [...unwrapListResponse<DictItem>(res).items];
    items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    list.value = items;
  } catch (e) {
    if (seq !== fetchSeq.value) return;
    const msg =
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
      (e instanceof Error ? e.message : t("common.loadFailed"));
    errorMsg.value = msg;
  } finally {
    if (seq === fetchSeq.value) loading.value = false;
  }
}

// 节点计数：全量拉当前码表一次，按 inspectionObjectCode 归堆。
// 2026-12-02 用户报「数字统计不准确」修正（正典 28fc8bb）：禁带 pageSize——
// rules catalog 列表是 LIMIT/OFFSET 真切片（pageSize 缺省=total 才回全量），
// 硬传 200 会把首屏 200 行之外的条目全部漏计（等级 386 行实测截断）。
// 失败走软降级（无计数徽标），不拦列表主链路——计数是辅助信息非门控数据。
async function fetchCounts(): Promise<void> {
  try {
    const res = await api.value.list({ page: 1 });
    const next: Record<string, number> = {};
    for (const it of unwrapListResponse<DictItem>(res).items) {
      const oc = (it as DictItem & { inspectionObjectCode?: string }).inspectionObjectCode;
      if (oc) next[oc] = (next[oc] ?? 0) + 1;
    }
    counts.value = next;
  } catch {
    // 软降级：计数缺失不清空旧值（保存/删除后的 refetch 失败不应闪掉计数）
  }
}

onMounted(async () => {
  try {
    // 树三源并行：项目 / 专项 / 专项↔项目关联（正典 28fc8bb 同款）
    const [objRes, spRes, linkRes] = await Promise.all([
      inspectionDictionaryListObjects({ page: 1, pageSize: 200 }),
      inspectionDictionaryListSpecialties({ page: 1, pageSize: 200 }),
      inspectionDictionaryListSpecialtyObjectLinks(),
    ]);
    const items = [...unwrapListResponse<InspectionObject>(objRes).items];
    // 检测项目按 sortOrder 升序展示
    items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    objects.value = items;
    const sps = [...unwrapListResponse<SpecialtyLite>(spRes).items];
    sps.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    specialties.value = sps;
    links.value = [...unwrapListResponse<SpecialtyObjectLinkLite>(linkRes).items];
    // 默认选中第一个
    if (!selectedCode.value) selectedCode.value = items[0]?.code ?? null;
  } catch {
    /* 主表形状由 msw shape adapter 提供，失败静默 */
  } finally {
    // B6 加载态：树就绪即落定；树失败且无选中对象时也要解除整页门控
    objectsReady.value = true;
    if (!selectedCode.value) loading.value = false;
  }
  void fetchCounts();
});

watch(selectedCode, async () => {
  await fetchList();
});

// 树分组：父=专项（sortOrder 升序），叶=关联到该专项的项目（对象自身
// inspectionSpecialtyCode 兜底并入；跨专项多关联项目在每个父下都出现）。
// 无任何归属的项目落「未分类」兜底组（排末尾），节点不丢。
const groups = computed(() => {
  const bySp = new Map<string, InspectionObject[]>();
  const grouped = new Set<string>();
  for (const sp of specialties.value) bySp.set(sp.code, []);
  for (const o of objects.value) {
    const spCodes = new Set(
      links.value
        .filter((l) => l.inspectionObjectCode === o.code)
        .map((l) => l.inspectionSpecialtyCode),
    );
    if (!o.code || !spCodes.size) {
      // 关联表未覆盖时回退对象自带的专项字段
      const own = (o as InspectionObject & { inspectionSpecialtyCode?: string })
        .inspectionSpecialtyCode;
      if (own && bySp.has(own)) spCodes.add(own);
    }
    for (const sc of spCodes) {
      bySp.get(sc)!.push(o);
      grouped.add(o.code);
    }
  }
  const out: Array<{
    code: string;
    name: string;
    objects: InspectionObject[];
    total: number;
  }> = specialties.value.map((sp) => {
    const members = bySp.get(sp.code)!;
    return {
      code: sp.code,
      name: sp.name,
      objects: members,
      total: members.reduce((s, o) => s + (counts.value[o.code] ?? 0), 0),
    };
  });
  const unlinked = objects.value.filter((o) => !grouped.has(o.code));
  if (unlinked.length > 0) {
    out.push({
      code: UNLINKED_GROUP,
      name: t("dict.unlinked"),
      objects: unlinked,
      total: unlinked.reduce((s, o) => s + (counts.value[o.code] ?? 0), 0),
    });
  }
  return out;
});

// 展开集合初始化：首拿到分组即全展开（节点可见性与旧平铺行为等价）
watchEffect(() => {
  if (expanded.value === null && groups.value.length > 0) {
    expanded.value = new Set(groups.value.map((g) => g.code));
  }
});

function isOpen(code: string): boolean {
  return expanded.value === null || expanded.value.has(code);
}

function toggleGroup(code: string): void {
  const next = new Set(expanded.value ?? groups.value.map((g) => g.code));
  if (next.has(code)) next.delete(code);
  else next.add(code);
  expanded.value = next;
}

function openCreate(): void {
  editing.value = null;
  formCode.value = "";
  formObject.value = selectedCode.value ?? objects.value[0]?.code ?? "";
  formName.value = "";
  formRemark.value = "";
  formOpen.value = true;
}

function openEdit(item: DictItem): void {
  editing.value = item;
  formCode.value = item.code;
  formObject.value = item.inspectionObjectCode ?? "";
  formName.value = item.name;
  formRemark.value = item.remark ?? "";
  formOpen.value = true;
}

async function handleSave(): Promise<void> {
  // code 留空走后端 coerce 生成（nextjs 同款；契约 CreateCatalogEntryRequest
  // 的 code 必填由 coerce 兜住，弹窗不设前置守卫——三端 spec 不填代码字段）
  if (!formObject.value || !formName.value.trim()) return;
  saving.value = true;
  errorMsg.value = null;
  try {
    if (editing.value) {
      await api.value.update(editing.value.code, {
        inspectionObjectCode: formObject.value,
        name: formName.value.trim(),
        remark: formRemark.value,
      });
    } else {
      await api.value.create({
        code: formCode.value.trim(),
        inspectionObjectCode: formObject.value,
        name: formName.value.trim(),
        remark: formRemark.value,
      });
    }
    formOpen.value = false;
    await fetchList();
    await fetchCounts();
  } catch (e) {
    const msg =
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
      t("common.saveFailed");
    errorMsg.value = msg;
  } finally {
    saving.value = false;
  }
}

async function handleDelete(): Promise<void> {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await api.value.remove(deleteTarget.value.code);
    deleteTarget.value = null;
    await fetchList();
    await fetchCounts();
  } catch (e) {
    const msg =
      (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
      t("common.deleteFailed");
    errorMsg.value = msg;
  } finally {
    deleting.value = false;
  }
}

function dialogTitle(): string {
  // entity 走 dict.entity.*（endpoint 映射，正典同款）——不剥 title 后缀：
  // title 已六语化，en 下「Maintenance」剥不掉，剥法只对 zh 成立。
  return t(editing.value ? "dict.dialog.edit" : "dict.dialog.create", {
    entity: t(ENTITY_KEY[props.endpoint]),
  });
}
</script>

<template>
  <!-- B6 加载态：树 + 列表都到齐才出界面，不渲染空壳 -->
  <PageLoading v-if="showPageLoading" />
  <div v-else class="flex min-h-0 flex-1 flex-col" :data-fn="dataFn">
    <PageHeader :title="title" :description="hint" class="shrink-0">
      <template #actions>
        <Button
          :data-fn="createDataFn"
          :disabled="!selectedCode && objects.length === 0"
          class="bg-info hover:bg-info/90 disabled:cursor-not-allowed"
          @click="openCreate"
        >
          {{ t("common.new") }}
        </Button>
      </template>
    </PageHeader>

    <div
      v-if="errorMsg"
      role="alert"
      class="rounded bg-destructive/10 p-2 text-sm text-destructive"
    >
      {{ errorMsg }}
    </div>

    <div class="grid flex-1 min-h-0 grid-cols-[240px_1fr] gap-4">
      <!-- 左侧：检测专项→检测项目 两级树（1.B⑫ batch 2 镜像 nextjs 28fc8bb） -->
      <aside class="flex min-h-0 flex-col overflow-hidden rounded bg-white shadow">
        <div
          class="shrink-0 border-b bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground"
        >
          {{ t("dict.objectsHeader") }}
        </div>
        <ul class="min-h-0 flex-1 overflow-y-auto">
          <li
            v-if="groups.length === 0"
            class="px-3 py-4 text-center text-sm text-muted-foreground"
          >
            {{ t("dict.noObjects") }}
          </li>
          <li v-for="g in groups" :key="g.code">
            <button
              type="button"
              :data-testid="`tree-node-${g.code}`"
              class="flex w-full items-center gap-1 bg-muted px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted/70"
              @click="toggleGroup(g.code)"
            >
              <span class="text-muted-foreground">{{ isOpen(g.code) ? "▾" : "▸" }}</span>
              <span class="truncate">{{ g.name }}</span>
              <span
                :data-testid="`tree-count-${g.code}`"
                class="ml-auto text-xs tabular-nums text-muted-foreground"
              >
                {{ g.total }}
              </span>
            </button>
            <ul v-if="isOpen(g.code)">
              <li v-for="o in g.objects" :key="`${g.code}-${o.code}`">
                <button
                  type="button"
                  :data-testid="`tree-node-${o.code}`"
                  class="flex w-full items-center gap-1 border-l-2 py-2 pl-6 pr-3 text-left text-sm"
                  :class="
                    o.code === selectedCode
                      ? 'border-info bg-info/10 font-medium text-info'
                      : 'border-transparent text-foreground hover:bg-muted'
                  "
                  @click="selectedCode = o.code"
                >
                  <span class="truncate">{{ o.name }}</span>
                  <span
                    :data-testid="`tree-count-${o.code}`"
                    class="ml-auto text-xs tabular-nums text-muted-foreground"
                  >
                    {{ counts[o.code] ?? 0 }}
                  </span>
                </button>
              </li>
            </ul>
          </li>
        </ul>
      </aside>

      <!-- 右侧：可排序列表（拖拽功能 Sprint 后续迭代，sortOrder 字段保留只读） -->
      <section class="flex min-h-0 flex-col overflow-hidden rounded bg-white shadow">
        <div
          class="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground"
        >
          <span>
            <template v-if="selectedObject">
              <span class="text-muted-foreground">▸</span> {{ selectedObject.name }}
            </template>
            <template v-else>{{ t("dict.selectObject") }}</template>
          </span>
        </div>

        <div
          v-if="loading && list.length === 0"
          class="px-4 py-8 text-center text-sm text-muted-foreground"
        >
          {{ t("common.loadingDots") }}
        </div>
        <div
          v-else-if="!loading && list.length === 0"
          class="px-4 py-8 text-center text-sm text-muted-foreground"
        >
          {{ selectedCode ? t("dict.noData") : t("dict.selectObjectFirst") }}
        </div>

        <ul v-else :data-testid="`${endpoint}-list`" class="flex-1 overflow-y-auto">
          <li
            v-for="item in list"
            :key="item.code"
            :data-testid="`row-${item.code}`"
            class="flex items-center border-b bg-white px-3 py-2 text-sm last:border-b-0 hover:bg-muted"
          >
            <span
              :data-testid="`sort-${item.code}`"
              class="w-12 text-center text-xs tabular-nums text-muted-foreground"
            >
              {{ item.sortOrder ?? "-" }}
            </span>
            <span class="flex-1 truncate">{{
              /* refdata-i18n ①数据孪生消费点：name/remark 经 pickI18n 按 locale 取值 */
              pickI18n(item.name, item.nameI18n, getLocale())
            }}</span>
            <span class="flex-1 truncate text-xs text-muted-foreground">
              {{ item.remark ? pickI18n(item.remark, item.remarkI18n, getLocale()) : "" }}
            </span>
            <div class="space-x-2">
              <Button
                variant="link"
                :data-fn="editDataFn"
                class="text-primary hover:underline"
                @click="openEdit(item)"
              >
                {{ t("common.edit") }}
              </Button>
              <Button
                variant="link"
                :data-fn="deleteDataFn"
                class="text-destructive hover:underline"
                @click="deleteTarget = item"
              >
                {{ t("common.delete") }}
              </Button>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <ConfirmDialog
      :open="formOpen"
      :title="dialogTitle()"
      width-class="w-[768px]"
      :loading="saving"
      :confirm-text="t('common.save')"
      :danger="false"
      :onConfirm="handleSave"
      :onCancel="() => (formOpen = false)"
    >
      <div class="space-y-3 text-left text-sm">
        <div>
          <Label class="mb-1 block text-xs text-muted-foreground">
            {{ t("dict.objectField") }}
          </Label>
          <Select v-model="formObject" :disabled="!!editing">
            <SelectTrigger class="w-full rounded border px-2 py-1.5 disabled:bg-muted">
              <SelectValue placeholder="请选择检测项目" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="o in objects" :key="o.code" :value="o.code">
                {{ o.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label class="mb-1 block text-xs text-muted-foreground">{{ t("dict.code") }}</Label>
          <Input v-model="formCode" :disabled="!!editing" class="disabled:bg-muted" />
        </div>
        <div>
          <Label class="mb-1 block text-xs text-muted-foreground">{{ t("dict.name") }}</Label>
          <Input v-model="formName" />
        </div>
        <div>
          <Label class="mb-1 block text-xs text-muted-foreground">
            {{ t("dict.remark") }}
          </Label>
          <!-- 2026-12-02 用户指令「备注改成多行，对话框宽一点」（正典 28fc8bb）
              ——溯源备注长，input 换 textarea 多行 + 弹窗 w-[768px] 加宽 -->
          <textarea
            v-model="formRemark"
            rows="4"
            class="w-full resize-y rounded border px-2 py-1.5"
          />
        </div>
      </div>
    </ConfirmDialog>

    <ConfirmDialog
      :open="deleteTarget !== null"
      :title="t('dict.deleteTitle')"
      :message="t('dict.deleteMessage', { name: deleteTarget?.name ?? '' })"
      :loading="deleting"
      :onConfirm="handleDelete"
      :onCancel="() => (deleteTarget = null)"
    />
  </div>
</template>
