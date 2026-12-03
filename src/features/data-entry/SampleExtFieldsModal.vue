<script setup lang="ts">
// 类别级扩展属性补录弹窗（M03.F01.I07）——镜像 lab-react
// src/features/data-entry/SampleExtFieldsModal.tsx（print 直连批 fc6c504 后形状）。
//
// 触发条件：当前接样单的 categoryCode 对应的 InspectionReportName.extFields 非空。
// （2026-11-10 人裁：来源改为报告名称界面 schema 的 fields，由 schema 形状
// { field, label, type: input/number/select, required?, options? } 映射——
// orval ExtFieldDef 已随契约退役）。type 可省 → 按 text 渲染。
// 录入位置：仅 Sample.ext（本次实现）。后续若 extField.source === 'receipt'，
// 走 SampleReceipt 上的预留字段，下个 PR 接入。
//
// UI：每行 label + 对应控件（text/number/date/select）。
// 必填项未填 → 阻止提交（红框 + 错误文案）。
import { computed, reactive, ref, watch } from "vue";

/**
 * 扩展属性补录的字段定义（react 同名类型——reportTemplateData / 补录判定共用）。
 */
export interface ExtFieldDefLike {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "select";
  required?: boolean;
  options?: string[];
  tag?: string;
  /** 录入位置（原 ExtFieldDefSource；'receipt'=走接样单字段，本版仍只落 Sample.ext）。 */
  source?: string;
}

const props = withDefaults(
  defineProps<{
    open: boolean;
    /** 当前报告类别的 ext 字段定义。空数组 → 弹窗直接关闭（防御分支）。 */
    extFields: ExtFieldDefLike[];
    /** 当前样品的 ext 现状（首次进入时填进表单），可能为空对象。 */
    initialExt?: Record<string, string>;
    /** 模板中的占位符 tag → 字段 key 映射（extField.tag ?? extField.key）。补录说明用。 */
    tagByKey?: Record<string, string>;
    /** 提交回调：返回合并后的 ext，调用方负责持久化（如 PUT /api/samples/:id/ext）。 */
    onSubmit: (mergedExt: Record<string, string>) => void | Promise<void>;
    onCancel: () => void;
    loading?: boolean;
  }>(),
  { loading: false },
);

const draft = reactive<Record<string, string>>({});
const errors = ref<Record<string, string>>({});

// 打开时用 initialExt 同步；extFields 列表变化时也重置，避免陈旧 key 残留。
watch(
  () => [props.open, props.extFields, props.initialExt] as const,
  () => {
    if (!props.open) return;
    const next: Record<string, string> = {};
    for (const f of props.extFields) next[f.key] = props.initialExt?.[f.key] ?? "";
    Object.keys(draft).forEach((k) => delete draft[k]);
    Object.assign(draft, next);
    errors.value = {};
  },
  { immediate: true },
);

const title = computed(() => {
  if (props.extFields.length === 0) return "类别参数补录";
  return `类别参数补录（${props.extFields.length} 项）`;
});

function validate(): boolean {
  const next: Record<string, string> = {};
  for (const f of props.extFields) {
    if (!f.required) continue;
    const v = (draft[f.key] ?? "").trim();
    if (!v) next[f.key] = "必填";
  }
  errors.value = next;
  return Object.keys(next).length === 0;
}

async function handleSubmit(): Promise<void> {
  if (!validate()) return;
  const merged: Record<string, string> = { ...(props.initialExt ?? {}) };
  for (const f of props.extFields) {
    const v = (draft[f.key] ?? "").trim();
    if (v) merged[f.key] = v;
  }
  await props.onSubmit(merged);
}
</script>

<template>
  <!-- 防御：调用方应在 extFields 为空时直接不渲染弹窗。 -->
  <div
    v-if="open && extFields.length === 0"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
    data-fn="M03.F01.I07"
  >
    <div class="bg-white rounded-lg shadow-xl w-96 max-w-[90vw] p-5">
      <p class="text-sm text-gray-600">当前报告类别没有需要补录的扩展属性。</p>
      <div class="flex justify-end mt-3">
        <button
          type="button"
          class="px-3 py-1.5 text-sm border rounded hover:bg-gray-100"
          @click="onCancel"
        >
          关闭
        </button>
      </div>
    </div>
  </div>
  <div
    v-else-if="open"
    class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40"
    data-fn="M03.F01.I07"
    aria-modal="true"
    role="dialog"
    :aria-label="title"
  >
    <form
      class="bg-white rounded-lg shadow-xl w-md max-w-[92vw] max-h-[85vh] flex flex-col"
      @submit.prevent="handleSubmit"
    >
      <div class="px-6 py-4 border-b border-gray-200">
        <h3 class="text-lg font-semibold">{{ title }}</h3>
        <p class="text-xs text-gray-500 mt-1">
          补录结果会持久化到当前样品的扩展属性，下次预览自动带入。
        </p>
      </div>

      <div class="px-6 py-4 space-y-3 overflow-y-auto flex-1">
        <template v-for="f in extFields" :key="f.key">
          <div>
            <label :for="`ext-field-${f.key}`" class="block text-sm font-medium mb-1 text-gray-700">
              {{ f.label }}
              <span v-if="f.required" class="text-red-500 ml-0.5">*</span>
              <span v-if="tagByKey?.[f.key]" class="ml-2 font-mono text-[10px] text-gray-400">
                {{ `{${tagByKey[f.key]}` }}
              </span>
              <span v-else class="ml-2 font-mono text-[10px] text-gray-400">
                {{ `{${f.tag ?? f.key}` }}
              </span>
            </label>
            <select
              v-if="(f.type ?? 'text') === 'select'"
              :id="`ext-field-${f.key}`"
              :value="draft[f.key] ?? ''"
              class="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              @change="(e) => (draft[f.key] = (e.target as HTMLSelectElement).value)"
            >
              <option value="">请选择</option>
              <option v-for="opt in f.options ?? []" :key="opt" :value="opt">{{ opt }}</option>
            </select>
            <input
              v-else-if="f.type === 'number'"
              :id="`ext-field-${f.key}`"
              v-model="draft[f.key]"
              type="number"
              inputmode="decimal"
              class="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              v-else-if="f.type === 'date'"
              :id="`ext-field-${f.key}`"
              v-model="draft[f.key]"
              type="date"
              class="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              v-else
              :id="`ext-field-${f.key}`"
              v-model="draft[f.key]"
              type="text"
              class="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p v-if="errors[f.key]" class="text-xs text-red-500 mt-1">{{ errors[f.key] }}</p>
          </div>
        </template>
      </div>

      <div class="px-6 py-3 flex justify-end gap-2 border-t border-gray-200">
        <button
          type="button"
          :disabled="loading"
          class="px-4 py-2 text-sm rounded border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          @click="onCancel"
        >
          取消
        </button>
        <button
          type="button"
          :disabled="loading"
          class="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          @click="handleSubmit"
        >
          {{ loading ? "保存中…" : "保存并预览" }}
        </button>
      </div>
    </form>
  </div>
</template>
