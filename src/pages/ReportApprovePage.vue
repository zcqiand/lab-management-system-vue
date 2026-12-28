<script setup lang="ts">
// M03.F06 报告批准 — page 包装（标题/提交键走六语目录，R-C）
import ReportPhasePage from "@/features/reports/ReportPhasePage.vue";
import { t } from "@/i18n";
</script>

<template>
  <!-- @entry M03.F06.I01 批准队列 -->
  <ReportPhasePage
    :title="t('report.approve.title')"
    subtitle="批准后进入报告发放（flowStatus=approval）"
    stage="approval"
    :submit-label="t('report.approve.submit')"
    i01-data-fn="M03.F06.I01"
    i02-data-fn="M03.F06.I02"
  />
</template>
