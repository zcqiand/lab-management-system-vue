<script setup lang="ts">
// 备注 Markdown + 公式渲染（1.B⑫ batch 3，镜像 react 仓
// src/components/app/markdown-remark.tsx，nextjs 正典同款形状）。
// react-markdown 是 React 专属 → vue 翻译走 markdown-it +
// @vscode/markdown-it-katex 承接（翻译规则先例：dnd-kit→vue-draggable-plus）；
// $...$ 行内 / $$...$$ 独立块。KaTeX CSS 组件内引入（vite 静态提升后仍是
// 全局一份，语义同 react 仓 main.tsx katex.min.css 全局入口）。
import { computed } from "vue";
import MarkdownIt from "markdown-it";
import katexPlugin from "@vscode/markdown-it-katex";
import "katex/dist/katex.min.css";

// remark 生态同坑在 markdown-it-katex 一样存在：单行 $$f=1$$ 会被当普通
// 文本——「整行以 $$ 起且以 $$ 止」预归一成多行围栏形（正典同款规则）。
function normalizeBlockMath(text: string): string {
  return text.replace(/^\$\$(.+)\$\$$/gm, (_m: string, inner: string) => `$$\n${inner}\n$$`);
}

// html:false（禁透传原始 HTML，与 react-markdown 默认 rehype-raw 关闭同语义）
const md = new MarkdownIt({ html: false, breaks: false, linkify: false });
md.use(katexPlugin);

const props = defineProps<{
  /** markdown 原文（含 $...$ / $$...$$ 公式） */
  text: string;
  /** 外层容器 class，默认 text-sm */
  className?: string;
}>();

const html = computed(() => md.render(normalizeBlockMath(props.text ?? "")));
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- markdown-it 渲染产物（html:false 已封原始 HTML 注入面），表格单元格富文本唯一可行形状 -->
  <div :class="className ?? 'text-sm'" v-html="html" />
</template>
