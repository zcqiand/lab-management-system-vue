# Construction Engineering Laboratory Management System · Vue Frontend

English | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

The Vue frontend of the Construction Engineering Laboratory Management System — mirrors the react repo implementation (Vite + Pinia + shadcn-vue), frontend only.

This repo is the runnable companion project of Case 1 "Construction Engineering Laboratory Management System" (chapters 34-38) of "Vue: From Basics to Real-World Projects" (Amazon ebook), and serves as the **source of truth** for the manuscript's code blocks.

## Quick Start

```bash
npm install        # install dependencies
npm test           # full test suite (runs without Key / Docker / network)
npm run dev        # local development (Vite)
npm run build      # production build
```

The above covers this frontend repo; to run the full business chain end to end, you also need to start the companion backend and database as described in each chapter (see chapter 34).

## Features

- The react repo implements first and the vue repo translates; no backend routes are implemented (no mock layer — in dev, BackendSwitcher connects directly to the three real backends: nextjs :5201 / aspnetcore :5204 / springboot :5205)
- orval reads the shared repo's OpenAPI and generates `src/api/endpoints/` (vue-query client)
- shadcn-vue + Tailwind v4; env-driven single URL (ADR-0014)

## Tech Stack

| Technology | Version |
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

> Dependency versions match the `version_lock` in `version-lock.json`; do not introduce libraries outside the lock.

## Companion Books and Chapter Mapping

> When this case repo is later bound to other books, add a new book subsection under this section.

### "Vue: From Basics to Real-World Projects" (Amazon ebook)

- Manuscript baseline: tag `v0.3.40-20260925` (frozen; the code listings in the text follow this)
- Manuscript location: Case 1 "Construction Engineering Laboratory Management System", covering chapters 34-38

| Chapter | Topic | Corresponding Source Files |
| :--- | :--- | :--- |
| 34 | Case 1: project kickoff and architecture design | `src/main.ts`, `src/router.ts`, `src/components/app/AppShell.vue` |
| 35 | Case 1: authentication and permission module | `src/pages/LoginPage.vue`, `src/state/auth.ts`, `src/state/require-auth.ts` |
| 36 | Case 1: data management and business modules | `src/features/contracts/ContractsList.vue`, `src/features/data-entry/DataEntryPage.vue`, `src/features/inspection-capability/InspectionCapabilityList.vue` |
| 37 | Case 1: process engine and state machine | `src/features/task-assignment/TaskAssignmentList.vue`, `src/features/reports/ReportPhasePage.vue`, `src/features/receipts/ReceiptDetail.vue` |
| 38 | Case 1: testing and delivery | `tests/`, `vitest.config.ts`, `nginx.conf`, `Dockerfile`, `.github/workflows/ci.yml` |

## Quick Links

- [CLAUDE.md](CLAUDE.md) — development conventions and coding standards
- [System Architecture](docs/ARCHITECTURE.md) — structure / boundaries / data flow / decisions
- [Function Spec](docs/functions/function-tree.md) — function names, descriptions, and acceptance criteria
- [Future Development Plan](PLAN.md) — todos and iteration direction
- [Changelog](CHANGELOG.md) — version change history
