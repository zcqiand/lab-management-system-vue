<script setup lang="ts">
// @entry M01.F05.I03
// LoginPage — M01.F05.io（SSO OAuth 2.0 授权码流）纯 orchestrator，镜像 react 仓 /login。
//
// 对齐 nextjs 模型（2026-08-19 OAuth 2.0 收口）：登录全部委托 SaaS 多租户多应用身份平台走
// OAuth 2.0 授权码模式（RFC 6749），lab 后端 confidential client（持 client_secret）。
// 两分支：
//   1. URL 带 ?code=&state=（saas 已授权）→ 验 state（防 CSRF）→ POST /api/auth/sso/callback
//      换 lab 自家 JWT（grant_type=authorization_code，client_secret 仅后端持有，
//      saas token 不出 lab 后端）→ setSession 进业务页
//   2. 无回调参数 → 生成 state 存 sessionStorage → GET /api/auth/sso/authorize
//      （response_type=code, client_id, redirect_uri, state）→ window.location 跳 saas
// 旧的 ?token= shortcut 已删除：不符合 OAuth 2.0 + 首登缺 refreshToken 必抛错。

import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { FlaskConical } from "lucide-vue-next";
import { useAuthStore, setSession } from "@/state/auth";
import {
  getApiBaseUrl,
  getApiMode,
  getActiveBackend,
  setBackendOverride,
  KNOWN_BACKENDS,
  type BackendMode,
} from "@/api/backend-config";
import BackendSwitcher from "@/components/app/BackendSwitcher.vue";
import LanguageSwitcher from "@/components/app/LanguageSwitcher.vue";
import { env } from "@/lib/env";
import { authSsoAuthorize, authSsoCallback } from "@/api/endpoints/auth/auth";
import type { LoginResponse, OAuthGrantType, OAuthResponseType } from "@/api/endpoints/model";
import { isLocale, setLocale, withLocaleParam } from "@/i18n";
import { useI18n } from "@/i18n/use-i18n";

// OAuth 2.0 client_id：契约必填参数，但真 client_id 由 lab 后端 env 权威持有
// （springboot LAB_SAAS_CLIENT_ID；nextjs SAAS_OAUTH_CLIENT_ID），
// 前端传的值会被后端忽略，但 saas authorize 端点会查 oauth_client.client_id ——
// 2026-09-14 实测库值为字符串 'lab-management'（非 UUID；UUID 行 id 是历史残留，
// 按 UUID 发起 authorize 必 INVALID_CLIENT）。
// （2026-08-29 修 prod 401：lab-vue 之前硬编码 "lab" → 改 env 读；与 lab-nextjs 同款。）
// ADR-0019：删除 UUID 字面 fallback。dev 期 .env.local 显式声明
// VITE_SAAS_CLIENT_ID；prod 由 Dockerfile ENV / deploy 脚本注入。
// 空串视为「显式设空」（测试同源相对 URL 模式），只查 undefined throw。
const OAUTH_CLIENT_ID = (() => {
  const v = import.meta.env.VITE_SAAS_CLIENT_ID;
  if (v === undefined) {
    throw new Error(
      "VITE_SAAS_CLIENT_ID env is required (ADR-0019 禁 UUID 字面兜底). " +
        "Set in .env.local (dev) or Dockerfile ENV (prod).",
    );
  }
  return v;
})();
const SSO_STATE_STORAGE_KEY = "lab.sso.state";

// 生成 OAuth 2.0 state 字符串（防 CSRF，RFC 6749 §10.12）。
function generateOauthState(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// 计算 authorize/callback 的 redirect_uri：lab 自己绝对地址的 /login 路径
function computeRedirectUri(from: string | null): string {
  const callbackPath = from ? `/login?from=${encodeURIComponent(from)}` : "/login";
  if (typeof window === "undefined") return callbackPath;
  return `${window.location.origin}${callbackPath}`;
}

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();

// 状态以 key + params 存储：切换语言时在途状态文案也随 t() 重译。
interface LoginStatus {
  key: string;
  params?: Record<string, string | number>;
}
const status = ref<LoginStatus>({ key: "login.status.checking" });

const from = computed(() => (typeof route.query.from === "string" ? route.query.from : null));

/** 只允许站内路径，防 open redirect（镜像 react 仓 sanitize-redirect 语义） */
function sanitizeRedirect(target: string | null): string {
  if (target && target.startsWith("/") && !target.startsWith("//")) return target;
  return "/";
}

// ADR-0014：后端塌缩到单 URL 后不再有 backend 切换概念；SSO 是否可用仅取决于
// 是否配了后端（baseUrl 或 MSW），4-backend 时代的 aspnetcore=false 等特例已废。
const apiMode = getApiMode();
const baseUrl = getApiBaseUrl();
const ssoEnabled = true;

// 2026-08-29 修 prod 卡 "检查登录态...":
// main.ts fire-and-forget hydrateAuth(),onMounted 跑时 auth.authState 可能还是
// idle → 阶段 2 异步 (authSsoAuthorize) 200 → 跳 saas。但若 hydrateAuth 在
// onMounted 之后完成,state 变 ANON,LoginPage 不再重新触发 → 用户卡在登录页。
// 修: 把 SSO 跳转逻譬掐出成函数,onMounted 跑一次 + watch auth.authState
// 后续 state 变 idle→ANON 时再跑一次 (确保用户最终都会走完 OAuth)。
let ssoFlowStarted = false;
async function startSsoFlow(): Promise<void> {
  if (ssoFlowStarted) return;
  // 2026-08-29 watch bug fix: ssoFlowStarted = true 推迟到真正进入 anonymous 状态分支前。
  // 之前在 try 块开头立即设 true,state=idle 时 early return,guard 阻止后续 watch 重试
  // → 用户卡 '检查登录态...'。修: 把 ssoFlowStarted 设值挪到 anonymous 分支前。
  const st = auth.authState;
  // 已登录访问 /login → 直接回业务页
  if (st.kind === "authenticated") {
    void router.replace(sanitizeRedirect(from.value));
    return;
  }
  if (!ssoEnabled) {
    status.value = { key: "login.status.ssoDisabled", params: { backend: apiMode } };
    return;
  }
  if (st.kind !== "anonymous" && st.kind !== "idle") return;
  ssoFlowStarted = true;
  try {
    // 阶段 2 的 authorize 抽成局部函数（定义在分支前，回调分支的重走入口与
    // 流尾常规入口共用——1.C-5）：① 流尾无回调参数 ② backend 回传落地后重走。
    const runAuthorize = async (): Promise<void> => {
      status.value = { key: "login.status.redirecting", params: { backend: getApiMode() } };
      const fromParam = from.value;
      const csrfState = generateOauthState();
      sessionStorage.setItem(SSO_STATE_STORAGE_KEY, csrfState);
      try {
        const resp = await authSsoAuthorize({
          response_type: "code" satisfies OAuthResponseType,
          client_id: OAUTH_CLIENT_ID,
          redirect_uri: computeRedirectUri(fromParam),
          state: csrfState,
        });
        const data = resp.data as { authorizeUrl?: string };
        const url = data?.authorizeUrl;
        if (url) {
          window.location.href = withLocaleParam(url);
        } else {
          status.value = { key: "login.status.authorizeUrlMissing" };
          sessionStorage.removeItem(SSO_STATE_STORAGE_KEY);
        }
      } catch (err) {
        status.value = {
          key: "login.status.authorizeFailed",
          params: { message: (err as Error).message ?? "unknown" },
        };
        sessionStorage.removeItem(SSO_STATE_STORAGE_KEY);
        // 失败后允许重新触发 (清掉 guard)
        ssoFlowStarted = false;
      }
    };
    // 阶段 1：OAuth 2.0 授权码模式（RFC 6749 §4.1）
    // saas 回跳带 ?code=&state= → 验 state（防 CSRF）→ POST sso/callback 换 lab JWT
    const code = typeof route.query.code === "string" ? route.query.code : null;
    const stateParam = typeof route.query.state === "string" ? route.query.state : null;
    if (code && stateParam) {
      // 验 state：sessionStorage 存的 vs URL 回跳的必须一致（防 CSRF）
      const expectedState =
        typeof window !== "undefined" ? sessionStorage.getItem(SSO_STATE_STORAGE_KEY) : null;
      if (!expectedState || expectedState !== stateParam) {
        status.value = { key: "login.status.stateInvalid" };
        sessionStorage.removeItem(SSO_STATE_STORAGE_KEY);
        return;
      }
      // state 验证通过立即清掉（一次性）
      sessionStorage.removeItem(SSO_STATE_STORAGE_KEY);

      // 跳板回传的语言选择（2026-12-26 六语镜像波）：saas 登录页切换器选择随
      // OAuth 回跳以 ?locale=<code> 带回；state 校验通过后才落地（防伪造 URL
      // 翻语言偏好）；无效值忽略。
      const localeParam = typeof route.query.locale === "string" ? route.query.locale : null;
      if (isLocale(localeParam)) {
        setLocale(localeParam);
      }

      // 跳板回传的后端选择（2026-12-13 人裁 1.C-5：回传 backend 参数接线）：
      // saas 登录页切换器选择随 OAuth 回跳以 ?backend= 带回。state 校验通过后才
      // 落地（防伪造 URL 翻用户后端偏好）；无效 key 忽略；与当前同值不落覆盖
      // （无谓写入）。落地后基址变化：旧 code 只与旧后端的 authorize 配对
      // （cookie 按 host 共享不分端口），换 token 必 INVALID_GRANT——清残留
      // 并对新后端重走 authorize（正典镜像 lab-nextjs 记账链语义；runAuthorize
      // 调用时新鲜读模式，基址由 http-client 拦截器实时应用）。
      const backendParam = typeof route.query.backend === "string" ? route.query.backend : null;
      if (
        backendParam &&
        KNOWN_BACKENDS.some((b) => b.mode === backendParam) &&
        getActiveBackend().mode !== backendParam
      ) {
        setBackendOverride(backendParam as BackendMode);
        // 清残留（backend 同批清——落地即消费，残留 reload 会二次触发落地链）
        const restartQuery = { ...route.query };
        delete restartQuery.code;
        delete restartQuery.state;
        delete restartQuery.backend;
        delete restartQuery.locale;
        const restartSearch = new URLSearchParams(
          Object.entries(restartQuery).map(([k, v]) => [k, String(v)]),
        ).toString();
        window.history.replaceState(
          null,
          "",
          window.location.pathname + (restartSearch ? `?${restartSearch}` : ""),
        );
        status.value = {
          key: "login.status.backendChanged",
          params: { backend: backendParam },
        };
        await runAuthorize();
        return;
      }

      // 清掉 URL 上的 code/state（防 reload 重复触发阶段 1）
      const cleanUrl =
        window.location.pathname +
        (route.query.from ? `?from=${encodeURIComponent(String(route.query.from))}` : "");
      window.history.replaceState(null, "", cleanUrl);

      status.value = { key: "login.status.exchangingToken" };
      try {
        const resp = await authSsoCallback({
          grant_type: "authorization_code" satisfies OAuthGrantType,
          code,
          redirect_uri: computeRedirectUri(from.value),
          // RFC 6749 §4.1.4：state 必须回传（shared 契约 SsoCallbackRequest 必填，
          // 后端验 body.state == HttpOnly cookie 里的签名 state）
          state: stateParam,
        });
        const data = resp.data;
        if (data.token) {
          await setSession({
            accessToken: data.token,
            user: data.user,
            tenants: data.tenants,
            refreshToken: data.refreshToken,
          });
          void router.replace(sanitizeRedirect(from.value));
        } else {
          status.value = { key: "login.status.noToken" };
        }
      } catch (err) {
        status.value = {
          key: "login.status.exchangeFailed",
          params: { message: (err as Error).message ?? "unknown" },
        };
      }
      return;
    }

    // 阶段 2：无回调参数 → 调 authorize 让 saas 跳过来（authorize 体已抽 runAuthorize，
    // 定义在分支前）
    await runAuthorize();
  } catch {
    // 兜底: 任何未捕获的异常 → 重置 guard 允许下次重试
    ssoFlowStarted = false;
    throw new Error("sso flow uncaught");
  }
}

onMounted(() => {
  void startSsoFlow();
});

// hydrateAuth 完成后状态 idle → ANON 重新触发 (2026-08-29 修 prod 卡 "检查登录态...")
watch(
  () => auth.authState.kind,
  (kind) => {
    if (kind === "anonymous") void startSsoFlow();
  },
);
</script>

<template>
  <div class="bg-muted flex min-h-screen items-center justify-center p-4">
    <div class="bg-background w-full max-w-sm rounded-lg border p-8 shadow-sm">
      <div class="mb-6 flex flex-col items-center gap-2">
        <FlaskConical class="text-primary size-8" />
        <h1 class="text-center break-words text-xl font-semibold">{{ t("app.title") }}</h1>
        <p class="text-muted-foreground text-center text-sm break-words">
          {{ t("login.subtitle") }}
        </p>
        <div class="mt-1 w-full">
          <LanguageSwitcher />
        </div>
      </div>
      <p class="text-muted-foreground mb-4 text-sm break-words" data-testid="login-status">
        {{ t(status.key, status.params) }}
      </p>
      <p class="text-muted-foreground/70 text-xs break-words">
        {{ t("login.flowHint") }}
      </p>
      <p class="text-muted-foreground/70 text-xs break-words">
        {{ t("login.demoBackend") }}{{ apiMode
        }}{{ t("login.platformSuffix", { saasBaseUrl: env.saasBaseUrl }) }}
      </p>
      <!-- 1.B㉒（2026-12-09 人裁）：切换器只放登录界面（AppShell 内页挂载已撤） -->
      <div class="mt-4">
        <BackendSwitcher variant="plain" />
      </div>
    </div>
  </div>
</template>
