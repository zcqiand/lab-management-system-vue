# 建築エンジニアリング実験室管理システム · Vue フロントエンド

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | 日本語

建築エンジニアリング実験室管理システムの Vue フロントエンド —— react リポジトリの実装をミラーリングします（Vite + Pinia + shadcn-vue）、フロントエンドのみ。

本リポジトリは『Vue 基礎から実プロジェクトまで』（Amazon 電子書籍）のケース 1「建築エンジニアリング実験室管理システム」（第 34-38 章）の実行可能な関連プロジェクトであり、原稿コードブロックの **source of truth** です。

## クイックスタート

```bash
npm install        # 依存をインストール
npm test           # 全テスト実行（Key / Docker / ネットワーク不要で動作）
npm run dev        # ローカル開発（Vite）
npm run build      # 本番ビルド
```

上記は本フロントエンドリポジトリの範囲です。業務チェーン全体を通しで動かすには、各章の説明に従って関連バックエンドとデータベースも起動する必要があります（第 34 章参照）。

## 機能

- react リポジトリが先に実装し、vue リポジトリが翻訳します。バックエンド route は実装しません（モック層なし。dev では BackendSwitcher が 3 つの実バックエンドに直結: nextjs :5201 / aspnetcore :5204 / springboot :5205）
- orval が shared リポジトリの OpenAPI を読み、`src/api/endpoints/` を生成します（vue-query クライアント）
- shadcn-vue + Tailwind v4。env 駆動の単一 URL（ADR-0014）

## 技術スタック

| 技術 | バージョン |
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

> 依存バージョンは `version-lock.json` の `version_lock` と一致させており、lock 外のライブラリは導入しません。

## 関連書籍と章マッピング

> 同じケースリポジトリに今後他の書籍が紐付く場合は、このセクションの下に書籍小節を追加します。

### 『Vue 基礎から実プロジェクトまで』（Amazon 電子書籍）

- 原稿の基準: タグ `v0.3.40-20260925`（凍結。本文コードリストはこれに準拠）
- 原稿の位置づけ: ケース 1「建築エンジニアリング実験室管理システム」、第 34-38 章をカバー

| 章 | トピック | 対応ソースファイル |
| :--- | :--- | :--- |
| 34 | ケース 1: プロジェクト立ち上げとアーキテクチャ設計 | `src/main.ts`、`src/router.ts`、`src/components/app/AppShell.vue` |
| 35 | ケース 1: 認証と権限モジュール | `src/pages/LoginPage.vue`、`src/state/auth.ts`、`src/state/require-auth.ts` |
| 36 | ケース 1: データ管理と業務モジュール | `src/features/contracts/ContractsList.vue`、`src/features/data-entry/DataEntryPage.vue`、`src/features/inspection-capability/InspectionCapabilityList.vue` |
| 37 | ケース 1: プロセスエンジンとステートマシン | `src/features/task-assignment/TaskAssignmentList.vue`、`src/features/reports/ReportPhasePage.vue`、`src/features/receipts/ReceiptDetail.vue` |
| 38 | ケース 1: テストと納品 | `tests/`、`vitest.config.ts`、`nginx.conf`、`Dockerfile`、`.github/workflows/ci.yml` |

## クイックリンク

- [CLAUDE.md](CLAUDE.md) — 開発規約とコーディング規範
- [システムアーキテクチャ](docs/ARCHITECTURE.md) — 構造 / 境界 / データフロー / 意思決定
- [機能仕様](docs/functions/function-tree.md) — 機能名・説明・受入基準
- [今後の開発計画](PLAN.md) — TODO とイテレーション方針
- [更新履歴](CHANGELOG.md) — バージョン変更履歴
