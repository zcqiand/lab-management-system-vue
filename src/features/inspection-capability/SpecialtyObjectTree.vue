<script setup lang="ts">
// 左树导航组件（1.B⑫ batch 3，镜像 react 仓 SpecialtyObjectTree.tsx，
// nextjs 5897007 正典同款）：检测项目页=检测专项一级导航；检测参数页=
// 检测专项→检测项目两级树。树形/testid 同构 CategoryDictList 左树两级化
// 先例（tree-node-<code> / tree-count-<code>）；分组与计数由调用页派生
// （两页计数语义不同：项目页=关联项目数，参数页=挂链参数数）。交互：
// 点击节点过滤右侧网格（选中再点=清除）；父节点不做折叠展开（导航树
// 节点数少，全展开即可——折叠需求出现再补）。
export interface TreeLeaf {
  code: string;
  name: string;
  count: number;
}

export interface TreeGroup {
  code: string;
  name: string;
  /** 父节点计数（子叶之和，或专项一级时的直接计数） */
  total: number;
  leaves: TreeLeaf[];
}

interface Props {
  title: string;
  groups: TreeGroup[];
  emptyText: string;
  selectedSpecialty: string;
  selectedObject?: string;
  onSpecialty: (code: string) => void;
  onObject?: (code: string) => void;
}

withDefaults(defineProps<Props>(), {
  selectedObject: undefined,
  onObject: undefined,
});
</script>

<template>
  <aside class="flex min-h-0 flex-col overflow-hidden rounded bg-white shadow">
    <div class="shrink-0 border-b bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500">
      {{ title }}
    </div>
    <ul class="min-h-0 flex-1 overflow-y-auto">
      <li v-if="groups.length === 0" class="px-3 py-4 text-center text-sm text-gray-400">
        {{ emptyText }}
      </li>
      <li v-for="g in groups" :key="g.code">
        <button
          type="button"
          :data-testid="`tree-node-${g.code}`"
          class="flex w-full items-center gap-1 border-l-2 px-3 py-2 text-left text-sm font-medium"
          :class="
            selectedSpecialty === g.code && !selectedObject
              ? 'border-blue-600 bg-blue-50 text-blue-700'
              : 'border-transparent bg-gray-50 text-gray-800 hover:bg-gray-100'
          "
          @click="onSpecialty(g.code)"
        >
          <span class="truncate">{{ g.name }}</span>
          <span
            :data-testid="`tree-count-${g.code}`"
            class="ml-auto text-xs tabular-nums text-gray-400"
          >
            {{ g.total }}
          </span>
        </button>
        <ul v-if="g.leaves.length > 0">
          <li v-for="o in g.leaves" :key="`${g.code}-${o.code}`">
            <button
              type="button"
              :data-testid="`tree-node-${o.code}`"
              class="flex w-full items-center gap-1 border-l-2 py-2 pl-6 pr-3 text-left text-sm"
              :class="
                selectedObject === o.code
                  ? 'border-blue-600 bg-blue-50 font-medium text-blue-700'
                  : 'border-transparent text-gray-700 hover:bg-gray-50'
              "
              @click="onObject?.(o.code)"
            >
              <span class="truncate">{{ o.name }}</span>
              <span
                :data-testid="`tree-count-${o.code}`"
                class="ml-auto text-xs tabular-nums text-gray-400"
              >
                {{ o.count }}
              </span>
            </button>
          </li>
        </ul>
      </li>
    </ul>
  </aside>
</template>
