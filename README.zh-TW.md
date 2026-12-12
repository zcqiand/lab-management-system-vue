# 建築工程實驗室管理系統 · Vue 前端

[English](README.md) | [简体中文](README.zh-CN.md) | 繁體中文 | [日本語](README.ja.md)

建築工程實驗室管理系統的 Vue 前端 —— 映象 react 倉實現（Vite + Pinia + shadcn-vue），前端 only。

本倉為《Vue從入門到專案實踐》（亞馬遜電子書）案例一「建築工程實驗室管理系統」（第 34-38 章）的可執行配套工程，是書稿程式碼塊的 **source of truth**。

## 快速開始

```bash
npm install        # 安装依赖
npm test           # 全量测试（无 Key / 无 Docker / 无网可跑）
npm run dev        # 本地开发（Vite）
npm run build      # 生产构建
```

以上為前端本倉；完整跑通業務鏈路還需按各章說明啟動配套後端與資料庫（見第 34 章）。

## 功能特性

- react 倉先實現、vue 倉翻譯；不實現後端 route（無 mock 層，dev 由 BackendSwitcher 直連三真後端：nextjs :5201 / aspnetcore :5204 / springboot :5205）
- orval 讀 shared 倉 OpenAPI 生成 `src/api/endpoints/`（vue-query client）
- shadcn-vue + Tailwind v4；env 驅動單 URL（ADR-0014）

## 技術棧

| 技術 | 版本 |
| :--- | :--- |
| Vue | ^3.5.0 |
| Vue Router | ^4.5.0 |
| Pinia | ^2.3.0 |
| @tanstack/vue-query | ^5.62.0 |
| orval | ^7.5.0 |
| TypeScript | ^5.7.0 |
| Vite | ^6.0.0 |
| Vitest | ^2.1.0 |
| Tailwind CSS | ^4.3.3 |

> 依賴版本與 `version-lock.json` 的 `version_lock` 一致，不引入 lock 外的庫。

## 配套書籍及章節對映

> 同一案例倉後續接入其他書籍時，在此節下新增書籍小節。

### 《Vue從入門到專案實踐》（亞馬遜電子書）

- 書稿基線：tag `v0.3.40-20260925`（凍結，正文程式碼清單以此為準）
- 書稿定位：案例一「建築工程實驗室管理系統」，覆蓋第 34-38 章

| 章 | 主題 | 對應原始檔 |
| :--- | :--- | :--- |
| 34 | 案例一：專案立項與架構設計 | `src/main.ts`、`src/router.ts`、`src/components/app/AppShell.vue` |
| 35 | 案例一：認證與許可權模組 | `src/pages/LoginPage.vue`、`src/state/auth.ts`、`src/state/require-auth.ts` |
| 36 | 案例一：資料管理與業務模組 | `src/features/contracts/ContractsList.vue`、`src/features/data-entry/DataEntryPage.vue`、`src/features/inspection-capability/InspectionCapabilityList.vue` |
| 37 | 案例一：流程引擎與狀態機 | `src/features/task-assignment/TaskAssignmentList.vue`、`src/features/reports/ReportPhasePage.vue`、`src/features/receipts/ReceiptDetail.vue` |
| 38 | 案例一：測試與交付 | `tests/`、`vitest.config.ts`、`nginx.conf`、`Dockerfile`、`.github/workflows/ci.yml` |

## 快速連結

- [CLAUDE.md](CLAUDE.md) — 開發約定與編碼規範
- [系統架構.md](docs/ARCHITECTURE.md) — 結構 / 邊界 / 資料流 / 決策
- [功能規格.md](docs/functions/function-tree.md) — 功能名稱、描述與驗收標準
- [未來開發計劃](PLAN.md) — 待辦與迭代方向
- [更新日誌](CHANGELOG.md) — 版本變更記錄
