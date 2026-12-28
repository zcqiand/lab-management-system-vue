<script setup lang="ts">
// M03.F05 报告审核 — page 包装（标题/提交键走六语目录，R-C）
import ReportPhasePage from "@/features/reports/ReportPhasePage.vue";
import { t } from "@/i18n";
</script>

<template>
  <!-- @entry M03.F05.I01 审核队列 -->
  <ReportPhasePage
    :title="t('report.review.title')"
    subtitle="审核通过后进入报告批准（flowStatus=review）"
    stage="review"
    :submit-label="t('report.review.submit')"
    i01-data-fn="M03.F05.I01"
    i02-data-fn="M03.F05.I02"
  />
</template>
