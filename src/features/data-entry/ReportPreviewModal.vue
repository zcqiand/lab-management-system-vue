<script lang="ts">
// 模块级导出（react 同名具名导出）：`<script setup>` 不允许值导出，
// 走并列普通 <script> 块（SFC 编译器合并进同一模块作用域）。
import { templatePathFor } from "./reportTemplateData";
import type { Sample } from "@/api/endpoints/model/sample";

/** 报告编号(RN) → 模板登记判定（有无 templatePath）。
 *  RN 主数据（templatePath）经 initReportTemplateData（SDK 取数）装载。
 *  未 init / 无 templatePath 的类别返回 null → 组件走「暂无报告模板」分支。 */
export function pickTemplateUrl(categoryCode: string): string | null {
  const fname = templatePathFor(categoryCode);
  return fname ? `/templates/${encodeURIComponent(fname)}` : null;
}

/**
 * 预览用：把首个样品的 `sampleName` 合成成 `${model} ${grade} ${brand}`，
 * 直接取 `Sample.model/grade/brand`（SampleManagerModal 已收集）。
 * 兼容：若 ext 仍残留旧 extFields 补录值（sampleModel/sampleGrade/sampleBrand），
 * 优先 ext（历史数据迁移期）。不改 DB；只改本次预览用的内存对象。
 */
export function applyComposedSampleName(samples: Sample[]): Sample[] {
  if (samples.length === 0) return samples;
  const s0 = samples[0]!;
  const ext = (s0 as unknown as { ext?: Record<string, string> }).ext ?? {};
  const model = ext.sampleModel ?? s0.model ?? "";
  const grade = ext.sampleGrade ?? s0.grade ?? "";
  const brand = ext.sampleBrand ?? s0.brand ?? "";
  const composed = [model, grade, brand].filter((p) => p.trim() !== "").join(" ");
  if (!composed) return samples;
  const updated: Sample = { ...s0, sampleName: composed } as Sample;
  return [updated, ...samples.slice(1)];
}
</script>

<script setup lang="ts">
// M03.F09.I03 报告预览弹窗——print 渲染服务直连唯一路径。
// （2026-12-03 镜像 lab-react ReportPreviewModal.tsx fc6c504「docx 兜底退役→print
// SPA 直连」批：docx-preview 本地管线已随 docx 资产整体退役，渲染唯一路径 =
// print 渲染服务 5215 跨域直连，print 侧 CORS 白名单放行本仓 origin（8a63d0d）。
// 与 nextjs 的差异仅在传输面：nextjs 走同源 /api/print 薄代理，本仓 SPA 直连
// （URL 前缀 env.printApiUrl），三步链与错误语义逐字对齐。）
//
// 渲染链（浏览器跨域直连三步）：
//   ① GET {print}/api/print/templates 清单反查 templateCode（manifest 无登记 → 显式
//      「模板未登记」，禁按数字前缀推导兜底——ADR-0019 同款 fail-fast 口径）
//   ② GET {print}/api/print/templates/{code}/schema 取 fieldKeys → flat 投影
//      （schema 键全集覆盖，400 FIELD_SCHEMA_MISMATCH 对称差在消费侧先清零）
//   ③ POST {print}/api/print/render {templateCode, fields} → application/pdf blob
// 错误面：print 不可达/5xx/体不可解析 → 显式「打印服务不可达」；print 语义错误体
//（{code,message}，401/403/400/404）message 原样上浮弹窗。
//
// 数据获取走 orval 具名函数（src/api/endpoints/*）——SSOT 是 shared TypeSpec。
import { ref, watch } from "vue";
import { samplesListSamples, samplesUpdateSampleExt } from "@/api/endpoints/samples/samples";
import { testRecordsListTestRecords } from "@/api/endpoints/test-records/test-records";
import type { SampleReceipt } from "@/api/endpoints/model/sampleReceipt";
// Sample / templatePathFor 已由并列普通 <script> 块导入（合并作用域，此处禁重复导入）
import type { TestRecord } from "@/api/endpoints/model/testRecord";
import type { ExtFieldDefLike } from "./SampleExtFieldsModal.vue";
import SampleExtFieldsModal from "./SampleExtFieldsModal.vue";
import {
  assembleReport,
  extFieldsFor,
  flattenForDocx,
  initReportTemplateData,
  resolveTemplateCode,
  type OrgInfo,
} from "./reportTemplateData";
import { PDF_TEMPLATES } from "@/data/templates/manifests";
import { ORG_INFO } from "./org-info";
import { useI18n } from "@/i18n/use-i18n";
import { env } from "@/lib/env";
import { TOKEN_STORAGE_KEYS } from "@/api/contracts";

/** 按样品归集检测记录——契约 list 端点只支持 sampleId/parameterCode 过滤
 * （无 receiptId 参数），对样品集合逐个取再合并。 */
async function recordsOfSamples(sampleIds: string[]): Promise<TestRecord[]> {
  const pages = await Promise.all(
    sampleIds.map((id) =>
      testRecordsListTestRecords({ sampleId: id, page: 1, pageSize: 200 }).catch(() => null),
    ),
  );
  return pages.flatMap((p) => p?.data?.items ?? []);
}

// —— PDF 分支（print 渲染服务，唯一渲染路径）——

const PRINT_SERVICE_UNREACHABLE = "打印服务不可达";

/** 带登录 token 的 print 直连 fetch（Bearer 与 axios 拦截器同源：契约 key lab.accessToken）。 */
function printFetch(url: string, init?: RequestInit): Promise<Response> {
  let token: string | null = null;
  try {
    token = localStorage.getItem(TOKEN_STORAGE_KEYS.accessToken);
  } catch {
    token = null;
  }
  return fetch(`${env.printApiUrl}${url}`, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string> | undefined),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

/** print 响应非 2xx → Error：5xx 或体不可解析 = 「打印服务不可达」；
 * print 语义错误体（{code,message}）message 原样上浮。 */
async function assertPrintOk(res: Response): Promise<void> {
  if (res.ok) return;
  let body: { message?: unknown } | null = null;
  try {
    body = (await res.json()) as { message?: unknown };
  } catch {
    body = null;
  }
  if (res.status >= 500 || !body || typeof body.message !== "string") {
    throw new Error(PRINT_SERVICE_UNREACHABLE);
  }
  throw new Error(body.message);
}

/** render 载荷三步链：manifest 反查 templateCode → schema fieldKeys → flat 投影 →
 *  POST render 成品 PDF Blob。取消语义：createObjectURL 归调用方在 isCancelled
 *  复核之后做——本函数只取字节，被取消的旧 run 不得产出 blob URL（竞态防覆盖）。
 *  isCancelled 贯穿全 await 链；中途取消返回 null。 */
async function renderPdfViaPrintService(opts: {
  basename: string;
  flat: Record<string, unknown>;
  locale: string;
  isCancelled: () => boolean;
}): Promise<Blob | null> {
  const manifestRes = await printFetch("/api/print/templates");
  await assertPrintOk(manifestRes);
  const manifest = (await manifestRes.json()) as Array<{ code: string; fileName: string }>;
  const templateCode = resolveTemplateCode(`${opts.basename}.docx`, manifest);
  if (!templateCode) throw new Error("模板未登记");
  if (opts.isCancelled()) return null;

  const schemaRes = await printFetch(
    `/api/print/templates/${encodeURIComponent(templateCode)}/schema`,
  );
  await assertPrintOk(schemaRes);
  const schema = (await schemaRes.json()) as { fieldKeys?: unknown };
  const fieldKeys = Array.isArray(schema.fieldKeys)
    ? schema.fieldKeys.filter((k: unknown): k is string => typeof k === "string")
    : [];

  // flat → fields 投影：schema 键全集覆盖（不多不少）；flat 缺键落空串
  //（flattenForDocx 的「—」兜底只在 flat 有键时生效）
  const fields: Record<string, string> = {};
  for (const key of fieldKeys) {
    const v = opts.flat[key];
    fields[key] = typeof v === "string" ? v : v === undefined || v === null ? "" : String(v);
  }

  const renderRes = await printFetch("/api/print/render", {
    method: "POST",
    // Accept-Language：print 侧按头选模板语种（四仓镜像批 2026-12-31，仅 render 带头）
    headers: { "Content-Type": "application/json", "Accept-Language": opts.locale },
    body: JSON.stringify({ templateCode, fields }),
  });
  await assertPrintOk(renderRes);
  if (opts.isCancelled()) return null;
  return renderRes.blob();
}

/** 模板登记面判定：RN templatePath 的 basename 在 PDF_TEMPLATES 登记（名单=
 * print 仓 TemplateRegistry 一一对应）→ 返回 basename，否则 null。
 * docx 退役后 null 不落 docx 分支，而是显式报错「模板未登记」。
 * watch 与 renderPreview 共用单一来源，避免两处各算一遍。 */
function registeredBasename(categoryCode: string): string | null {
  const fname = templatePathFor(categoryCode);
  const basename = fname ? fname.replace(/\.docx$/, "") : null;
  return basename && PDF_TEMPLATES.includes(basename) ? basename : null;
}

const props = defineProps<{
  open: boolean;
  receipt: SampleReceipt;
  onClose: () => void;
}>();

// 语种面（四仓镜像批 2026-12-31）：报告预览的 AL 头与 ORG_INFO 机构名随 UI 语种；
// locale 入 watch 源（弹窗开着切语种 → 预览整链重跑，对位 nextjs effect deps）。
const { locale } = useI18n();

// 弹窗开合受控由父组件的 `open` prop 决定；父组件的 `onClose` 是回调
//（旧版手写 overlay 时代形状，ReceiptDetail @close 转发）。
// open→false 时转发一次 onClose，保持与旧版受控语义一致。
watch(
  () => props.open,
  (v) => {
    if (!v) props.onClose();
  },
);

// —— 状态面（react useState 同款）——
// 打印专用 iframe（PDF 分支）：随 pdfUrl 挂载，打印钮分流到 contentWindow.print()
const printIframeRef = ref<HTMLIFrameElement | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const noTemplate = ref(false);
// PDF 分支产物 blob URL：iframe 展示；重渲染/关闭时 revoke 防泄漏
const pdfUrl = ref<string | null>(null);
let pdfUrlRef: string | null = null;
// 类别级扩展属性补录弹窗（M03.F01.I07）：当 reportName.extFields 非空且当前样品
// 未覆盖对应 key 时，先弹补录窗，提交后再渲染预览。
//（nextjs 已于 2026-12-01 退役补录窗；本仓镜像退役挂账 ext 维护对齐批，非本批面。）
const extModalOpen = ref(false);
const extDraftReady = ref<Record<string, string> | null>(null);
const extDraftSample = ref<Sample | null>(null);
const extDraftFields = ref<ExtFieldDefLike[]>([]);

function setPdfBlobUrl(url: string): void {
  if (pdfUrlRef) URL.revokeObjectURL(pdfUrlRef);
  pdfUrlRef = url;
  pdfUrl.value = url;
}

function revokePdfUrl(): void {
  if (pdfUrlRef) URL.revokeObjectURL(pdfUrlRef);
  pdfUrlRef = null;
  pdfUrl.value = null;
}

/** 预览渲染（print 渲染服务唯一路径，SPA 直连）。
 *  isCancelled：watch 重跑（切单据）后旧 run 的取消旗标。renderPreview
 *  内部多段 await（print 直连链）期间 watch 可能已重跑——cleanup 已 revoke 且
 *  新 run 在途，旧 run 完成后若仍 setPdfBlobUrl 会 revoke 掉新 run 的 blob 并把
 *  **错误单据**的预览静默展示。因此每个 await 之后、setPdfBlobUrl 之前都查取消；
 *  取消即静默 return（静默放弃属取消语义，非兜底）。 */
async function renderPreview(opts: {
  categoryCode: string;
  samples: Sample[];
  records: TestRecord[];
  org: OrgInfo | null;
  locale: string;
  receipt: SampleReceipt;
  setPdfBlobUrl: (url: string) => void;
  isCancelled: () => boolean;
}): Promise<void> {
  if (opts.isCancelled()) return;
  // 预览合成：模板（103/104/110 等）的「样品名称」cell 来自 sample.sampleName，
  // 但用户在样品管理里实际录入的是 型号 / 等级 / 牌号（sample.model/grade/brand），
  // 这两个字段对不上 → 预览跟数据录入「压根不匹配」。
  // 这里把首样品的 sampleName 合成成 `${model} ${grade} ${brand}`，
  // 优先取 sample.ext.sampleModel/sampleGrade/sampleBrand（extFields 补录的），
  // 再回退到 sample 内建字段，最后才用 sampleName 原值。
  // 不改 DB；只改本次预览用的内存对象。
  const displaySamples = applyComposedSampleName(opts.samples);
  const data = assembleReport({
    receipt: opts.receipt,
    samples: displaySamples,
    records: opts.records,
    org: opts.org,
  });
  const basename = registeredBasename(opts.categoryCode);
  // docx 退役（2026-12-03 镜像 nextjs「模板交给 print」裁定）：登记面外模板显式报错，
  // 禁静默降级——docx 文件已删，此路径无渲染手段（ADR-0019 同款 fail-fast 口径）。
  if (!basename) throw new Error("模板未登记");
  const flat = flattenForDocx(opts.categoryCode, basename, data, displaySamples, opts.records);
  // 成品 PDF 由 print 渲染服务产出，浏览器跨域直连取 blob；flat（数据装配单一
  // 来源）投影到 schema fieldKeys 后作 fields 载荷。
  const blob = await renderPdfViaPrintService({
    basename,
    flat: flat as Record<string, unknown>,
    locale: opts.locale,
    isCancelled: opts.isCancelled,
  });
  if (opts.isCancelled() || !blob) return;
  opts.setPdfBlobUrl(URL.createObjectURL(blob));
}

// —— 主装载链（react useEffect [open, receipt] 同款）：init 主数据 → 登记面判定 →
// 样品/记录取数 → ext 补录判定 → renderPreview。错误统一 catch 设 error 态
//（fail-fast，不吞）。blob URL 生命周期：watch 重跑（换单）或关闭/卸载时 revoke。 ——
watch(
  () => [props.open, props.receipt, locale.value] as const,
  (_v, _old, onCleanup) => {
    if (!props.open) return;
    let cancelled = false;
    onCleanup(() => {
      cancelled = true;
      revokePdfUrl();
    });
    const run = async () => {
      error.value = null;
      loading.value = true;
      try {
        // 模板链主数据（RN/参数/技术要求）SDK 装载后再取模板路径；
        // 失败走统一 catch 设 error 态（fail-fast，不吞）。
        await initReportTemplateData();
        // 登记面判定（与 renderPreview 共用 registeredBasename 单一来源）：
        // templatePath 无 → 「暂无报告模板」；有但 PDF_TEMPLATES 未登记 →
        // renderPreview 显式报「模板未登记」（docx 退役，无第三条路径）。
        const hasTemplate = pickTemplateUrl(props.receipt.categoryCode) !== null;
        if (!hasTemplate) {
          noTemplate.value = true;
          return;
        }
        noTemplate.value = false;
        // 样品并发拉取；检测记录按样品归集（见 recordsOfSamples）。
        // 机构信息（本地常量，契约无 org-info 端点——见 org-info.ts 头注释）：
        // 随 UI 语种取对应译名，模板机构栏不再留空（四仓镜像批 2026-12-31）。
        const org: OrgInfo = ORG_INFO[locale.value];
        const samples = await samplesListSamples({
          receiptId: props.receipt.id,
          page: 1,
          pageSize: 100,
        })
          .then((r) => r.data.items ?? [])
          .catch(() => [] as Sample[]);
        const records = await recordsOfSamples(samples.map((s) => s.id));

        // 类别级扩展属性补录决策：当前类别若有 extFields 且首个样品未覆盖，
        // 弹窗先开；保存后再继续渲染。
        const extFields = extFieldsFor(props.receipt.categoryCode);
        const firstSample = samples[0] ?? null;
        const needExt =
          extFields.length > 0 &&
          !!firstSample &&
          extFields.some(
            (f) => f.source !== "receipt" && !(firstSample.ext && firstSample.ext[f.key]),
          );
        if (needExt && firstSample) {
          extDraftFields.value = extFields;
          extDraftSample.value = firstSample;
          extDraftReady.value = firstSample.ext ?? {};
          extModalOpen.value = true;
          loading.value = false;
          return;
        }

        if (cancelled) return;
        await renderPreview({
          categoryCode: props.receipt.categoryCode,
          samples,
          records,
          org,
          locale: locale.value,
          receipt: props.receipt,
          setPdfBlobUrl,
          isCancelled: () => cancelled,
        });
      } catch (e: unknown) {
        if (!cancelled) error.value = e instanceof Error ? e.message : "预览失败";
      } finally {
        if (!cancelled) loading.value = false;
      }
    };
    void run();
  },
  { immediate: true },
);

// 补录提交：合并 ext → 调 PUT /api/samples/:id/ext → 用合并后的 samples 重新渲染。
async function handleExtSubmit(mergedExt: Record<string, string>): Promise<void> {
  const target = extDraftSample.value;
  if (!target) {
    extModalOpen.value = false;
    return;
  }
  try {
    loading.value = true;
    await samplesUpdateSampleExt(target.id, { ext: mergedExt });
    const updatedSamples: Sample[] = [{ ...target, ext: mergedExt }];
    // 重新拉一次该样品的 records（org 契约无端点——见主装载链注释）。
    const records = await recordsOfSamples(updatedSamples.map((s) => s.id));
    await renderPreview({
      categoryCode: props.receipt.categoryCode,
      samples: updatedSamples,
      records,
      org: ORG_INFO[locale.value],
      locale: locale.value,
      receipt: props.receipt,
      setPdfBlobUrl,
      isCancelled: () => false,
    });
    extModalOpen.value = false;
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : "保存补录失败";
  } finally {
    loading.value = false;
  }
}

// 打印分流：PDF 分支 → 打印专用 iframe 的 contentWindow.print()
//（iframe 随 pdfUrl 常驻挂载，点击时其文档早已加载完）。docx 退役后 PDF 是
// 唯一预览形态：pdfUrl 未就绪（加载中/报错）时打印钮无事可做，直接放弃
//（不降级整页 window.print——那会把弹窗外壳整页打出来）。
function handlePrint(): void {
  if (!pdfUrl.value) return;
  const win = printIframeRef.value?.contentWindow;
  // contentWindow 缺失是异常态（iframe 随 pdfUrl 常驻挂载）——报错并放弃，
  // 不静默降级 window.print()
  if (!win) {
    console.error(
      "打印分流失败：PDF 预览已就绪但打印 iframe 的 contentWindow 缺失，已放弃打印（不降级整页打印）",
      { pdfUrl: pdfUrl.value },
    );
    return;
  }
  win.print();
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 bg-black/40 flex items-center justify-center z-70 p-4"
    data-fn="M03.F09.I03"
  >
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[94vh] min-h-[70vh] flex flex-col"
    >
      <header class="flex items-center justify-between px-5 py-3 border-b">
        <h2 class="text-base font-semibold">
          报告预览{{ receipt.commissionCode ? ` — ${receipt.commissionCode}` : "" }}
        </h2>
        <button
          type="button"
          class="text-gray-400 hover:text-gray-600 text-xl leading-none"
          @click="onClose"
        >
          ×
        </button>
      </header>

      <div v-if="noTemplate" class="p-10 text-center text-gray-500">
        当前报告类别（{{ receipt.categoryCode || "—" }}）暂无报告模板。
        <br />
        模板版式与 AcroForm 域归 print 渲染服务登记面（PDF_TEMPLATES 与 print 仓 TemplateRegistry
        一一对应），增删模板先落 print 仓再回前端改名单。
      </div>
      <template v-else>
        <div v-if="error" class="px-5 py-2 text-sm text-red-600 bg-red-50">{{ error }}</div>

        <!-- PDF 预览数据区：docx 退役后只有 iframe 一个形态（加载态行内提示，
             报错态红条在门控外，报错态数据区无正文）。 -->
        <div class="relative flex-1 min-h-0">
          <div v-if="loading" class="text-sm text-gray-500 p-4">生成预览中...</div>
          <div v-if="!loading && pdfUrl" id="report-print-wrap" class="absolute inset-0 bg-white">
            <!-- 成品 PDF 直接 iframe 贴满数据区；wrapper 绝对定位 inset-0
                 填充包含块，不依赖百分比高度链。 -->
            <iframe
              :src="pdfUrl"
              title="报告预览 PDF"
              class="block"
              style="width: 100%; height: 100%; border: none"
            />
          </div>
          <!-- 非 loading 非 pdfUrl = 报错态：红条已在门控外展示，数据区无正文 -->
          <iframe
            v-if="pdfUrl"
            ref="printIframeRef"
            :src="pdfUrl"
            title="报告打印 PDF"
            aria-hidden="true"
            tabindex="-1"
            style="
              position: fixed;
              right: 0;
              bottom: 0;
              width: 1px;
              height: 1px;
              opacity: 0;
              border: none;
              visibility: hidden;
            "
          />
        </div>

        <footer class="flex items-center justify-end gap-2 px-5 py-3 border-t bg-gray-50">
          <button
            type="button"
            class="px-4 py-1.5 text-sm border rounded hover:bg-gray-100"
            @click="onClose"
          >
            关闭
          </button>
          <button
            type="button"
            class="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            @click="handlePrint"
          >
            打印
          </button>
        </footer>
      </template>
    </div>
    <SampleExtFieldsModal
      :open="extModalOpen"
      :ext-fields="extDraftFields"
      :initial-ext="extDraftReady ?? undefined"
      :on-submit="handleExtSubmit"
      :on-cancel="() => (extModalOpen = false)"
      :loading="loading"
    />
  </div>
</template>

<!-- 打印样式：A4 零边距，仅 #report-print-wrap 可见（react 同款全局 print CSS；
     SFC 顶层 style 块随组件模块注入——vue 模板内不允许 <style> 标签）。
     PDF 分支（唯一形态）：report-print-wrap = iframe 绝对定位 wrapper。 -->
<style>
@media print {
  @page {
    size: A4;
    margin: 0;
  }
  body * {
    visibility: hidden;
  }
  #report-print-wrap,
  #report-print-wrap * {
    visibility: visible;
  }
  #report-print-wrap {
    position: fixed;
    left: 0;
    top: 0;
    margin: 0;
    padding: 0;
    box-shadow: none !important;
  }
}
</style>
