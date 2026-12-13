// HTTP client — axios + 1:1 endpoint mapping via local orval codegen.
//
// 端点 1:1 映射由 src/api/endpoints/endpoints.ts 提供（orval 从
// ../lab-management-system-shared/generated/openapi/openapi.yaml 生成，
// 产物直接 import 全局 axios — 所以拦截器也装在全局 axios 上，与 react 仓同构）。
// 本文件做两件事：
//   1) 装 axios 拦截器：每次请求从部署期配置（VITE_API_BASE_URL）拿 baseUrl，
//      从 getToken callback 拿 token，写进 Authorization 头
//   2) 提供 ApiError 封装（错误统一走 toApiError）
//
// ADR-0014：runtime baseUrl 已废弃，改走 env-driven 单 URL。

import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { getApiBaseUrl } from "./backend-config";
import { resolveRulesBase } from "./rules-dispatch";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `API ${status}`);
    this.status = status;
    this.body = body;
  }
}

/** 从 axios 错误构造 ApiError（响应体里的 ErrorResponse 直接透传） */
export function toApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<unknown>;
    return new ApiError(axErr.response?.status ?? 0, axErr.response?.data ?? null, axErr.message);
  }
  if (err instanceof ApiError) return err;
  if (err instanceof Error) return new ApiError(0, null, err.message);
  return new ApiError(0, null, String(err));
}

/**
 * 注入运行时 baseUrl + Bearer token + 401 处理。
 * 在 main.ts 启动时调一次；getToken 用 callback 形式避免循环依赖。
 *
 * 幂等：拦截器只装一次（ref 单例），重复调用只刷新 getToken/onUnauthorized
 * 回调——避免拦截器叠加导致旧闭包里的过期 token 盖掉新 token。
 *
 * onUnauthorized：任一请求 401 时回调；tryRefresh：401 时单飞刷新入口
 * （成功回新 access token 则重放一次，_retry 防循环；失败落 onUnauthorized）。
 * 镜像 lab-react src/api/http-client.ts 同款（2026-11-24 refresh-token 链批）。
 */
type UnauthorizedHandler = () => void;
type TryRefresh = () => Promise<string | null>;
let currentGetToken: () => string | null = () => null;
let currentOnUnauthorized: UnauthorizedHandler | null = null;
let currentTryRefresh: TryRefresh | null = null;
let interceptorsInstalled = false;

// 单飞：并发 401 共享同一次 refresh
let refreshInflight: Promise<string | null> | null = null;

export function installHttpClient(
  getToken: () => string | null,
  onUnauthorized?: UnauthorizedHandler,
  tryRefresh?: TryRefresh,
): void {
  currentGetToken = getToken;
  if (onUnauthorized) currentOnUnauthorized = onUnauthorized;
  if (tryRefresh) currentTryRefresh = tryRefresh;
  if (interceptorsInstalled) return;
  interceptorsInstalled = true;

  axios.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    if (!config.baseURL) {
      // rules 域直连分流（REQ-2026-044 批②镜像 react 同款；前缀 SSOT 见
      // rules-dispatch.ts）——rules 域端点 baseURL 换 rules 服务，其余维持
      // nextjs 单 URL 链路。rules 侧 CORS 白名单放行本仓 origin。
      const rulesBase = resolveRulesBase(config.url ?? "");
      config.baseURL = rulesBase ?? getApiBaseUrl();
    }
    const token = currentGetToken();
    // _retry 的重放请求已由 401 handler 写入新 Authorization，
    // getToken 的旧 token 不再覆盖（getToken 返回 null 时也保留原头）。
    if (token && !(config as InternalAxiosRequestConfig & { _retry?: boolean })._retry) {
      config.headers.set("Authorization", `Bearer ${token}`);
    }
    // 跨源后端（aspnetcore/springboot）的 SSO state cookie 依赖 withCredentials：
    // cookie 是跨源 HttpOnly（lab-aspnetcore 域），XHR 默认不携带；
    // 后端 CORS 已配 AllowCredentials（labFrontend policy）。
    // 镜像 lab-react src/api/http-client.ts 同款。
    config.withCredentials = true;
    return config;
  });

  axios.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      const is401 =
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        currentOnUnauthorized !== null;
      if (!is401) return Promise.reject(error);

      const config = error.config as
        (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
      const url = config?.url ?? "";
      // refresh 端点自身 401：不重入，直接落 onUnauthorized。
      if (!currentTryRefresh || !config || url.includes("/api/auth/refresh") || config._retry) {
        currentOnUnauthorized?.();
        return Promise.reject(error);
      }

      // 单飞刷新：await 共享 inflight；null = 刷新失败 → 回匿名链路。
      const token = await (refreshInflight ??= currentTryRefresh().finally(() => {
        refreshInflight = null;
      }));
      if (token === null) {
        currentOnUnauthorized?.();
        return Promise.reject(error);
      }

      // 重放一次（_retry 防循环）；新 Authorization 覆盖旧头。
      config._retry = true;
      config.headers.set("Authorization", `Bearer ${token}`);
      return axios.request(config);
    },
  );
}

export { getApiBaseUrl, getApiMode } from "./backend-config";
