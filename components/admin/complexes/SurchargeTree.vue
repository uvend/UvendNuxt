<template>
  <div class="text-sm">
    <SurchargeTreeNodeRow
      v-for="node in nodes"
      :key="node.key"
      :node="node"
      :depth="0"
      :expanded="expanded"
      @toggle="toggle"
      @select="onSelect"
    />
  </div>
</template>

<script setup>
import SurchargeTreeNodeRow from '~/components/admin/complexes/SurchargeTreeNodeRow.vue'

const props = defineProps({
  nodes: { type: Array, default: () => [] },
  /** Expand all branches by default when the tree remounts. */
  defaultExpanded: { type: Boolean, default: true },
})

const emit = defineEmits(['select'])

const expanded = ref({})

function ensureExpandedDefaults(nodes, map) {
  for (const node of nodes || []) {
    if (node.children?.length) {
      if (!(node.key in map)) map[node.key] = props.defaultExpanded
      ensureExpandedDefaults(node.children, map)
    }
  }
}

watch(
  () => props.nodes,
  (nodes) => {
    const next = { ...expanded.value }
    ensureExpandedDefaults(nodes, next)
    expanded.value = next
  },
  { immediate: true, deep: true },
)

function toggle(key) {
  expanded.value = { ...expanded.value, [key]: !expanded.value[key] }
}

function onSelect(node) {
  emit('select', node)
}
</script>
