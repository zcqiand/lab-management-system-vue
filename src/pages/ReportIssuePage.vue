<script setup lang="ts">
// M03.F07 报告发放 — page 包装（标题/提交键走六语目录，R-C）
import ReportPhasePage from "@/features/reports/ReportPhasePage.vue";
import { t } from "@/i18n";
</script>

<template>
  <!-- @entry M03.F07.I01 发放队列 -->
  <ReportPhasePage
    :title="t('report.issue.title')"
    subtitle="发放后进入归档（flowStatus=issuance，提交时自动生成报告编号）"
    stage="issuance"
    :submit-label="t('report.issue.submit')"
    i01-data-fn="M03.F07.I01"
    i02-data-fn="M03.F07.I02"
  />
</template>
