<script setup lang="ts">
// M04.F08 等级维护 — CategoryDictList endpoint=/grades（Sprint 2 Batch 1）
// 六语内页波 R-B：标题走 dict.* 目录（zh-CN 与既有字面量逐字一致）。
import { t } from "@/i18n";
import CategoryDictList from "@/features/dicts/CategoryDictList.vue";
</script>

<template>
  <CategoryDictList
    endpoint="/grades"
    :title="t('dict.grades.title')"
    data-fn="M04.F08.I01"
    create-data-fn="M04.F08.I02"
    edit-data-fn="M04.F08.I03"
    delete-data-fn="M04.F08.I04"
  />
</template>
