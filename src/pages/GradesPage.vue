<script setup lang="ts">
// M04.F08 等级维护 — CategoryDictList endpoint=/grades（Sprint 2 Batch 1）
import CategoryDictList from "@/features/dicts/CategoryDictList.vue";
</script>

<template>
  <CategoryDictList
    endpoint="/grades"
    title="等级维护"
    data-fn="M04.F08.I01"
    create-data-fn="M04.F08.I02"
    edit-data-fn="M04.F08.I03"
    delete-data-fn="M04.F08.I04"
  />
</template>
