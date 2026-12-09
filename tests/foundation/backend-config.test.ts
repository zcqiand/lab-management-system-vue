// backend-config 运行时后端选择（2026-09-23 用户裁定恢复，收窄 ADR-0014）。
//
// 语义：KNOWN_BACKENDS 注册表（nextjs/aspnetcore/springboot，msw 已删）是唯一
// 合法集合；localStorage 覆盖（lab.backend.override）优先于 env 缺省；
// 未知 mode 写覆盖必须 throw（防 localStorage 手改残留脏值静默失效）。

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  KNOWN_BACKENDS,
  DEFAULT_BACKEND_KEY,
  knownBackendsFor,
  clearBackendOverride,
  getActiveBackend,
  getApiBaseUrl,
  getApiMode,
  setBackendOverride,
} from "@/api/backend-config";
import { env } from "@/lib/env";

beforeEach(() => {
  localStorage.clear();
});

describe("backend-config 运行时后端选择", () => {
  it("注册表 = 七真后端 dev 表（2026-12-04 人裁扩容，原三栈；msw 仓 2026-09-17 已删不在列）", () => {
    expect(KNOWN_BACKENDS.map((b) => b.mode)).toEqual([
      "nextjs",
      "aspnetcore",
      "springboot",
      "rails",
      "fastapi",
      "laravel",
      "go",
    ]);
    expect(KNOWN_BACKENDS.map((b) => b.baseUrl)).toEqual([
      "http://localhost:5201",
      "http://localhost:5204",
      "http://localhost:5205",
      "http://localhost:5206",
      "http://localhost:5207",
      "http://localhost:5210",
      "http://localhost:5211",
    ]);
  });

  it("knownBackendsFor(true) = prod 域名表（2026-12-04 人裁：prod 切换器显示家族域名 lab-<stack>.xiangru.uk，禁 localhost）", () => {
    expect(knownBackendsFor(true).map((b) => [b.mode, b.baseUrl])).toEqual([
      ["nextjs", "https://lab-nextjs.xiangru.uk"],
      ["aspnetcore", "https://lab-aspnetcore.xiangru.uk"],
      ["springboot", "https://lab-springboot.xiangru.uk"],
      ["rails", "https://lab-rails.xiangru.uk"],
      ["fastapi", "https://lab-fastapi.xiangru.uk"],
      ["laravel", "https://lab-laravel.xiangru.uk"],
      ["go", "https://lab-go.xiangru.uk"],
    ]);
  });

  it("knownBackendsFor(false) = dev localhost 表（5200 段端口 SSOT，multi-repo-family §6）", () => {
    expect(knownBackendsFor(false).map((b) => [b.mode, b.baseUrl])).toEqual(
      KNOWN_BACKENDS.map((b) => [b.mode, b.baseUrl]),
    );
  });

  it("注册表=全契约管理面七栈；ktor 契约缺面/django 无 prod 部署/rules 五域服务/print 渲染器不入列（2026-12-04 人裁+prod 探针在案）", () => {
    const modes = knownBackendsFor(true).map((b) => b.mode);
    expect(modes).not.toContain("kotlin");
    expect(modes).not.toContain("django");
    expect(modes).not.toContain("rules");
    expect(modes).not.toContain("print");
  });

  it("无覆盖时回落活动后端（浏览器档=DEFAULT nextjs 归一，1.C-4；getApiBaseUrl/getApiMode 读同一活动后端）", () => {
    const active = getActiveBackend();
    expect(getApiBaseUrl()).toBe(active.baseUrl);
    expect(getApiMode()).toBe(active.mode);
  });

  it("setBackendOverride 写覆盖 → 活动/URL/mode 全部落被选后端 + localStorage 持久化", () => {
    setBackendOverride("springboot");
    expect(localStorage.getItem("lab.backend.override")).toBe("springboot");
    expect(getApiBaseUrl()).toBe("http://localhost:5205");
    expect(getApiMode()).toBe("springboot");

    setBackendOverride("aspnetcore");
    expect(getApiBaseUrl()).toBe("http://localhost:5204");
    expect(getApiMode()).toBe("aspnetcore");
  });

  it("clearBackendOverride 移除覆盖 → 回落活动后端（浏览器=DEFAULT nextjs，1.C-4）", () => {
    setBackendOverride("springboot");
    clearBackendOverride();
    expect(localStorage.getItem("lab.backend.override")).toBeNull();
    expect(getApiMode()).toBe("nextjs");
    expect(getApiBaseUrl()).toBe("http://localhost:5201");
  });

  it("未知 mode throw（注册表外不落盘）", () => {
    expect(() => setBackendOverride("msw" as Parameters<typeof setBackendOverride>[0])).toThrow();
    expect(localStorage.getItem("lab.backend.override")).toBeNull();
  });
});

// 1.C-4（2026-12-09 人裁）：真默认 nextjs——浏览器无覆盖/无效覆盖归一 DEFAULT
//（「env 默认」档退役）；SSR（无 window）保持 env 派生语义。
// 本仓 vitest 全 jsdom（window 常在）=浏览器档天然成立；SSR 档用 stubGlobal 模拟。
describe("1.C-4 真默认 nextjs 归一", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("DEFAULT_BACKEND_KEY = nextjs（真默认，1.C-4）", () => {
    expect(DEFAULT_BACKEND_KEY).toBe("nextjs");
  });

  it("浏览器无覆盖 → 归一 nextjs（dev 表 localhost:5201），env 派生不再兜底", () => {
    const active = getActiveBackend();
    expect(active.mode).toBe("nextjs");
    expect(active.baseUrl).toBe("http://localhost:5201");
  });

  it("浏览器无效覆盖（跨构建遗留）→ 归一 nextjs", () => {
    localStorage.setItem("lab.backend.override", "legacy-nginx");
    expect(getActiveBackend().mode).toBe("nextjs");
    expect(getActiveBackend().baseUrl).toBe("http://localhost:5201");
  });

  it("SSR（无 window）→ env 派生保持（.env.test: msw-http/空串）——服务端语义不归一", () => {
    vi.stubGlobal("window", undefined);
    const active = getActiveBackend();
    expect(active.mode).toBe(env.apiMode);
    expect(active.baseUrl).toBe(env.apiBaseUrl);
  });
});
