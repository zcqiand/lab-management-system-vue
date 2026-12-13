import { defineConfig } from "orval";

// orval config (in vue 仓) — generates TS api-client from shared's OpenAPI.yaml.
//
// Source contract lives in shared 仓 at ../lab-management-system-shared/generated/openapi/openapi.yaml.
// This file is owned by vue 仓; other frontends (react / nextjs) have their own copy.
// NOTE: vue 仓用 client: "vue-query"（不是 "react-query"），产出 @tanstack/vue-query 的 useQuery 等 hooks + 具名函数。
//
// Architecture (spec §2.1, saas-react PR #8 pilot):
// - mode: "tags-split" — 按 shared tsp 的 @tag 拆成多文件，schemas 抽到 model/ 子目录
// - target: 目录（不是文件）—— orval tags-split 必须 dir，不能 file
//
// 此文件 owned by vue 仓；其他前端（react / nextjs）有自己独立副本。
export default defineConfig({
  lab: {
    input: {
      target: "../lab-management-system-shared/generated/openapi/openapi.yaml",
      // frontend-bind-meta 是 shared 仓的 emit-only 锚点（把 8 个契约 schema 拉进
      // components.schemas），后端不实现该端点 — exclude 掉，避免生成一个调用必
      // 404 的 stub。8 个契约类型仍写进 model/，入口在 src/api/contracts.ts。
      // 注意：filters 必须在 input:{target,filters} 对象形式里，写在顶层静默无效（v7.21 实测）。
      filters: {
        mode: "exclude",
        tags: ["frontend-bind-meta"],
      },
    },
    output: {
      mode: "tags-split",
      target: "./src/api/endpoints",
      schemas: "./src/api/endpoints/model",
      // clean：生成前清空目标目录（2026-09-17 SSOT 清理）——tags-split 不会删除
      // 已从契约移除的 tag 旧目录/旧模型，残留死 hooks 固化进仓库。整个 endpoints/
      // 目录 must stay orval-owned：手写文件一律放 src/api/ 下，不得混入。
      clean: ["./src/api/endpoints"],
      client: "vue-query",
      override: {
        useDates: false,
        query: {
          useQuery: true,
          useInfinite: false,
          signal: true,
        },
      },
    },
  },
  // REQ-2026-044 批②（ADR-0061 2026-12-13 人裁）：M06/M04 域 SSOT 迁 rules 仓，
  // 生成源切换双 entry——本 entry 后跑（clean 只挂 lab entry，本 entry 追加写），
  // 产出 M06/M04 tag 目录，tag/operationId 与旧 shared 生成物同形状，业务 import
  // 零改动（react/angular 同构已验字节全等）。
  labRules: {
    input: {
      target: "../lab-management-system-rules/generated/openapi/openapi.yaml",
      filters: {
        mode: "exclude",
        tags: ["frontend-bind-meta"],
      },
    },
    output: {
      mode: "tags-split",
      target: "./src/api/endpoints",
      schemas: "./src/api/endpoints/model",
      client: "vue-query",
      override: {
        useDates: false,
        query: {
          useQuery: true,
          useInfinite: false,
          signal: true,
        },
      },
    },
  },
});