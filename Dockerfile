# ===== lab-management-system-vue — Vite SPA production image =====
# Multi-stage: build with node:24-alpine, serve with nginx:alpine.
# 容器内监听 :80;VPS nginx 反代到 host :5203 (lab 家族 X03 段，ADR-0018; lab-vue.xiangru.uk)。
#
# 与 nextjs 姊妹仓差异:那边 SSR + Node runtime,这里静态 SPA + nginx:alpine。
# 参考 output/ecommerce-oms/frontend/Dockerfile (单 stage 简化版);
#       本仓改 multi-stage 缩 runtime 镜像 (nginx:alpine ~40MB)。

# ---------- Stage 1: builder ----------
FROM node:24-alpine AS builder
WORKDIR /app

# 硬约束:npm 依赖一律走 npmmirror (suite root CLAUDE.md §2)
RUN npm config set registry https://registry.npmmirror.com

# alpine 默认无 git / ca-certificates,装上以 clone sibling (gen:shared)
RUN apk add --no-cache git ca-certificates

# 拉 sibling 仓（gen:shared 需要；msw file: 依赖已移除 -- ADR-0012 运行时 import 清零）
RUN git clone --depth 1 https://github.com/zcqiand/lab-management-system-shared.git ../lab-management-system-shared

# rules sibling（REQ-2026-044 批② labRules orval entry 读
# ../lab-management-system-rules/generated/openapi/openapi.yaml——生成物已入库，
# clone 即得。v0.3.59 首航实锤漏 clone=Docker build orval ENOENT deploy 红）
RUN git clone --depth 1 https://github.com/zcqiand/lab-management-system-rules.git ../lab-management-system-rules

COPY package.json package-lock.json ./
# 用 npm install 不是 npm ci（历史遗留：曾引用 file:../lab-management-system-msw 导致
# lockfile 版本漂移；该依赖已移除，保留 npm install 行为不变）
# (file path 版本),旧 lockfile 锁了 0.1.0 → npm ci 严格不匹配。
# npm install 按 package.json + sibling 实际版本安装,自动重写 lockfile。
# --legacy-peer-deps 兼容某些宽松 peer 依赖。
RUN npm install --legacy-peer-deps --no-audit --no-fund

COPY . .
# VITE_* build-time 烘焙(2026-08-28 起 .env.production gitignored,Docker build
# context 里没有它):prod 值在此显式声明,语义与原 .env.production 完全一致。
# 跨仓约定:vue→aspnetcore :5000(react→springboot)。公开 URL 非 secret。
ENV VITE_API_BASE_URL=https://lab-aspnetcore.xiangru.uk
ENV VITE_SAAS_BASE_URL=https://saas-vue.xiangru.uk
ENV VITE_API_MODE=aspnetcore
# V014/V015 seed 后 saas apps.client_id=固定 UUID;前端必须发同一值(后端不验证,
# saas-aspnetcore authorize 端点会查 apps 表,字符串 miss 返 401)。与 lab-nextjs 一致。
ENV VITE_SAAS_CLIENT_ID=lab-management
# print 渲染服务直连（2026-12-03 SPA 直连批镜像 react fc6c504）：src/lib/env.ts:27
# printApiUrl 消费 VITE_PRINT_API_URL。**必须随 env 契约扩键同批补烘**——漏烘=
# prod 包落 env.ts localhost:5215 兜底（用户浏览器不可达，报告预览 Failed to
# fetch；react ab0c272 前科第二犯同款）。print CORS 白名单已放行本域（8a63d0d）。
ENV VITE_PRINT_API_URL=https://lab-print.xiangru.uk
# rules 服务直连（REQ-2026-044 批②：M06/M04 域收敛 rules，镜像 react 同款补烘——
# src/lib/env.ts rulesApiUrl 消费 VITE_LAB_RULES_API_URL。**必须随 env 契约扩键
# 同批补烘**（同上 print 前科纪律）：漏烘=prod 包落 localhost:5214 兜底，M06/M04
# 全域 Failed to fetch。rules CORS 白名单随批② Task 17 放行本域。
ENV VITE_LAB_RULES_API_URL=https://lab-rules.xiangru.uk
# prebuild hook (gen:shared) 自动跑;需要 ../lab-management-system-shared 存在
# CI 通过 git clone ../lab-management-system-shared 提供;本地 docker build 用户自负责
RUN npm run build

# ---------- Stage 2: runtime ----------
FROM nginx:alpine AS runtime

# 复制 Vite 产物 + 自定义 SPA fallback nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# 健康检查 (nginx:alpine 自带 wget)
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]