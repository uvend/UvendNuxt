<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent
      class="max-w-2xl w-[calc(100vw-1.5rem)] sm:w-full p-0 gap-0 overflow-hidden flex flex-col max-h-[min(85dvh,720px)]"
    >
      <div class="px-6 pt-6 pb-0 flex-shrink-0">
        <DialogHeader class="space-y-1 pr-8">
          <DialogTitle class="text-xl">Select surcharge</DialogTitle>
          <DialogDescription class="text-sm text-gray-500">
            Add one catalog surcharge to this complex.
          </DialogDescription>
        </DialogHeader>

        <div class="relative mt-4 mb-3">
          <Icon name="lucide:search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            v-model="searchQuery"
            type="text"
            placeholder="Search surcharges"
            class="pl-9 h-9"
          />
        </div>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-2">
        <p v-if="!filteredCatalog.length" class="px-2 py-8 text-center text-sm text-gray-500">
          No surcharges match your search.
        </p>
        <SurchargeTree
          v-else
          :nodes="pickerTree"
          @select="onSelectLeaf"
        />
      </div>

      <DialogFooter class="flex-shrink-0 gap-2 px-6 py-4 border-t border-gray-100 bg-white">
        <Button type="button" variant="outline" class="rounded-lg" @click="close">
          Cancel
        </Button>
        <Button
          type="button"
          class="rounded-lg bg-blue-600 hover:bg-blue-700"
          :disabled="highlightedId == null"
          @click="confirm"
        >
          Select surcharge
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup>
import SurchargeTree from '~/components/admin/complexes/SurchargeTree.vue'
import {
  buildCatalogPickerTree,
  filterCatalogForPicker,
} from '~/services/surcharge'

const props = defineProps({
  open: { type: Boolean, default: false },
  catalog: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:open', 'select'])

const searchQuery = ref('')
const highlightedId = ref(null)

const filteredCatalog = computed(() =>
  filterCatalogForPicker(props.catalog, searchQuery.value),
)

const pickerTree = computed(() =>
  buildCatalogPickerTree(filteredCatalog.value, props.selectedIds, highlightedId.value),
)

function onSelectLeaf(node) {
  if (node?.surchargeId == null || node.added) return
  highlightedId.value = node.surchargeId
}

function onOpenChange(next) {
  emit('update:open', next)
}

function close() {
  emit('update:open', false)
}

function confirm() {
  if (highlightedId.value == null) return
  emit('select', highlightedId.value)
  close()
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    searchQuery.value = ''
    highlightedId.value = null
  },
)
</script>
