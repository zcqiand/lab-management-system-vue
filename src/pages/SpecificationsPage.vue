<script setup lang="ts">
// M04.F07 规格维护 — CategoryDictList endpoint=/specifications（Sprint 2 Batch 1）
// 六语内页波 R-B：标题走 dict.* 目录（zh-CN 与既有字面量逐字一致）。
import { t } from "@/i18n";
import CategoryDictList from "@/features/dicts/CategoryDictList.vue";
</script>

<template>
  <CategoryDictList
    endpoint="/specifications"
    :title="t('dict.specifications.title')"
    data-fn="M04.F07.I01"
    create-data-fn="M04.F07.I02"
    edit-data-fn="M04.F07.I03"
    delete-data-fn="M04.F07.I04"
  />
</template>
