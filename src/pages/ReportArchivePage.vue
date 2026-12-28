<script setup lang="ts">
// M03.F08 报告归档 — page 包装（标题/提交键走六语目录，R-C；
// zh-CN report.archive.submit 本仓化=归档完成，见 inner-task-report-messages.ts）
import ReportPhasePage from "@/features/reports/ReportPhasePage.vue";
import { t } from "@/i18n";
</script>

<template>
  <!-- @entry M03.F08.I01 归档队列 -->
  <ReportPhasePage
    :title="t('report.archive.title')"
    subtitle="归档完成后进入已完成（flowStatus=archived）"
    stage="archived"
    :submit-label="t('report.archive.submit')"
    i01-data-fn="M03.F08.I01"
    i02-data-fn="M03.F08.I02"
  />
</template>
