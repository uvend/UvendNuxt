<template>
  <div>
    <button
      type="button"
      class="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left transition-colors"
      :class="rowClass"
      :disabled="isAddedLeaf"
      @click="onClick"
    >
      <span class="w-4 shrink-0 flex items-center justify-center">
        <Icon
          v-if="hasChildren"
          :name="isOpen ? 'lucide:chevron-down' : 'lucide:chevron-right'"
          class="h-3.5 w-3.5 text-gray-400"
        />
      </span>
      <span
        class="flex-1 min-w-0 truncate"
        :style="branchColor ? { color: branchColor } : undefined"
        :class="isLeaf ? 'text-gray-800' : 'font-medium'"
      >
        <template v-if="isLeaf">{{ node.label }}</template>
        <template v-else>{{ node.label }} ({{ node.selectedCount }})</template>
      </span>
      <span
        v-if="isAddedLeaf"
        class="shrink-0 text-[11px] font-medium uppercase tracking-wide text-gray-400"
      >
        Added
      </span>
    </button>

    <div v-if="hasChildren && isOpen" class="ml-3 border-l border-gray-100 pl-1">
      <SurchargeTreeNodeRow
        v-for="child in node.children"
        :key="child.key"
        :node="child"
        :depth="depth + 1"
        :expanded="expanded"
        @toggle="$emit('toggle', $event)"
        @select="$emit('select', $event)"
      />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'SurchargeTreeNodeRow' })

const props = defineProps({
  node: { type: Object, required: true },
  depth: { type: Number, default: 0 },
  expanded: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['toggle', 'select'])

const hasChildren = computed(() => Array.isArray(props.node.children) && props.node.children.length > 0)
const isLeaf = computed(() => props.node.surchargeId != null)
const isAddedLeaf = computed(() => isLeaf.value && props.node.added === true)
const isOpen = computed(() => props.expanded[props.node.key] !== false)
const branchColor = computed(() => (!isLeaf.value && props.node.color ? props.node.color : undefined))

const rowClass = computed(() => {
  if (isAddedLeaf.value) return 'opacity-50 cursor-not-allowed'
  if (isLeaf.value && props.node.selected) return 'bg-blue-50 text-blue-900'
  if (isLeaf.value) return 'hover:bg-gray-50 cursor-pointer'
  return 'hover:bg-gray-50 cursor-pointer'
})

function onClick() {
  if (hasChildren.value) {
    emit('toggle', props.node.key)
    return
  }
  if (isAddedLeaf.value) return
  if (isLeaf.value) emit('select', props.node)
}
</script>
