<template>
  <div class="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    <div class="flex-1 p-6 lg:p-8 flex flex-col">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Complexes</h1>
        <p class="text-gray-600">Sites on this customer account</p>
      </div>

      <div class="mb-8 flex items-center gap-4">
        <div class="relative w-1/2">
          <div class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5">
            <Icon name="lucide:search" class="w-5 h-5" />
          </div>
          <Input
            v-model="search"
            type="text"
            placeholder="Search complexes..."
            class="pl-10 bg-white/80 backdrop-blur-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500 rounded-xl"
            @input="debouncedSearch"
          />
        </div>
        <Button
          v-if="isAdmin"
          class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!canWrite || !editorCustomerId"
          :title="canWrite ? 'Add complex' : 'Requires customers:write'"
          @click="openCreate"
        >
          <Icon name="lucide:plus" class="w-4 h-4" />
          Add Complex
        </Button>
      </div>

      <p v-if="listError" class="mb-4 text-sm text-red-600">{{ listError }}</p>

      <div class="bg-white/80 backdrop-blur-sm border-0 shadow-lg rounded-2xl overflow-hidden">
        <div class="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 p-6">
          <div class="flex justify-between items-center">
            <div>
              <h2 class="text-xl font-semibold text-gray-800">Complexes</h2>
              <p class="text-gray-600 text-sm">Sites linked to this customer</p>
            </div>
            <div class="text-right">
              <div class="text-sm text-gray-600">Total Records</div>
              <div class="text-2xl font-bold text-blue-600">{{ total }}</div>
              <div class="text-xs text-gray-500 mt-1">Currently Shown: {{ displayedComplexes.length }}</div>
            </div>
          </div>
        </div>

        <div class="overflow-auto custom-scrollbar" style="max-height: 600px;">
          <table class="w-full">
            <thead class="sticky top-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10 border-b border-gray-200">
              <tr>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Name</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Address</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Status</th>
                <th v-if="isAdmin" class="text-right py-4 px-6 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoading && !complexes.length">
                <td :colspan="isAdmin ? 4 : 3" class="py-10 px-6 text-sm text-gray-500 text-center">
                  Loading complexes…
                </td>
              </tr>
              <tr v-else-if="!displayedComplexes.length">
                <td :colspan="isAdmin ? 4 : 3" class="py-10 px-6 text-center text-gray-500">
                  <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Icon name="lucide:building-2" class="w-8 h-8 text-gray-400" />
                  </div>
                  <p class="text-gray-600 font-medium">
                    {{ search.trim() ? 'No complexes match your search' : 'No complexes found' }}
                  </p>
                </td>
              </tr>
              <tr
                v-for="row in displayedComplexes"
                :key="row.complexUniqueId"
                class="border-b border-gray-100 hover:bg-blue-50/50 transition-all duration-200 group"
              >
                <td class="py-4 px-6 text-sm font-medium text-gray-900 group-hover:text-gray-700">
                  {{ row.complexName }}
                </td>
                <td class="py-4 px-6 text-sm text-gray-700 group-hover:text-gray-700">
                  {{ addressOf(row) }}
                </td>
                <td class="py-4 px-6 text-sm text-gray-600 group-hover:text-gray-700">
                  {{ row.enabled === false ? 'Disabled' : 'Enabled' }}
                </td>
                <td v-if="isAdmin" class="py-4 px-6 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-8 w-8 p-0 text-blue-600"
                    :disabled="!canWrite || !editorCustomerId"
                    title="Edit complex"
                    @click="openEdit(row)"
                  >
                    <Icon name="lucide:pencil" class="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-if="hasMore"
          class="p-6 border-t border-gray-200 flex-shrink-0 bg-gradient-to-r from-gray-50 to-gray-100"
        >
          <div class="flex justify-center">
            <Button
              class="bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 px-6 py-2 disabled:opacity-50"
              :disabled="isLoadingMore"
              @click="loadMore"
            >
              <Icon v-if="isLoadingMore" name="lucide:loader-2" class="w-4 h-4 mr-2 animate-spin" />
              <Icon v-else name="lucide:plus" class="w-4 h-4 mr-2" />
              {{ isLoadingMore ? 'Loading...' : `Load More (${remaining} remaining)` }}
            </Button>
          </div>
        </div>
      </div>
    </div>

    <div class="w-64 bg-white/90 backdrop-blur-sm border-l border-gray-200 p-6 overflow-y-auto custom-scrollbar shadow-lg">
      <div class="mb-8">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Filters</h3>

        <div class="mb-4">
          <Label class="text-sm font-medium text-gray-700 mb-2 block">Status</Label>
          <Select v-model="statusDraft">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="enabled">Enabled</SelectItem>
              <SelectItem value="disabled">Disabled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="mb-6">
          <Label class="text-sm font-medium text-gray-700 mb-2 block">Load More Amount</Label>
          <Select v-model="pageSizeDraft">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="25 records" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">
                {{ size }} records
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="flex gap-2">
          <Button variant="outline" class="flex-1" @click="clearFilters">
            Clear
          </Button>
          <Button class="flex-1 bg-blue-600 hover:bg-blue-700" @click="applyFilters">
            Apply
          </Button>
        </div>
      </div>
    </div>

    <ComplexEditorModal
      v-model:open="modalOpen"
      :customer-id="editorCustomerId"
      :complex-id="editingId"
      :mode="modalMode"
      :can-write="canWrite"
      @saved="onSaved"
      @forbidden="canWrite = false"
    />
  </div>
</template>

<script setup>
import { debounce } from 'lodash'
import ComplexEditorModal from '~/components/admin/complexes/ComplexEditorModal.vue'
import { customerService, unwrapComplexList } from '~/services/customer'
import { hasCustomersWriteAccess } from '~/services/auth/v1'
import { getActAsCustomerPublicId, isAdminSession } from '~/services/auth/session'

definePageMeta({
  layout: 'my',
})

const route = useRoute()
const pageSizes = [25, 50, 100]

const complexes = ref([])
const search = ref('')
const page = ref(1)
const limit = ref(25)
const total = ref(0)
const isLoading = ref(false)
const isLoadingMore = ref(false)
const listError = ref('')
const statusFilter = ref('all')
const statusDraft = ref('all')
const pageSizeDraft = ref('25')
const isAdmin = ref(false)
const canWrite = ref(false)
const modalOpen = ref(false)
const editingId = ref(null)
const modalMode = ref('create')

const editorCustomerId = computed(() => {
  const actAs = getActAsCustomerPublicId()
  if (actAs) return actAs
  const routeId = route.params.customer_id
  return routeId == null ? '' : String(routeId)
})

const displayedComplexes = computed(() => {
  if (statusFilter.value === 'enabled') {
    return complexes.value.filter((row) => row.enabled !== false)
  }
  if (statusFilter.value === 'disabled') {
    return complexes.value.filter((row) => row.enabled === false)
  }
  return complexes.value
})

const hasMore = computed(() => complexes.value.length < total.value)
const remaining = computed(() => Math.max(0, total.value - complexes.value.length))

function addressOf(row) {
  const parts = [row.street, row.suburb, row.city, row.province, row.postalCode]
    .map((part) => (part == null ? '' : String(part).trim()))
    .filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

async function loadComplexes({ append = false } = {}) {
  const requestedPage = append ? page.value + 1 : 1
  if (append) isLoadingMore.value = true
  else isLoading.value = true
  listError.value = ''
  try {
    const result = await customerService.getMyComplexes({
      page: requestedPage,
      limit: limit.value,
      q: search.value.trim() || undefined,
    })
    const unwrapped = unwrapComplexList(result)
    complexes.value = append
      ? complexes.value.concat(unwrapped.items)
      : unwrapped.items
    page.value = requestedPage
    total.value = unwrapped.total
  } catch (error) {
    console.error('loadComplexes', error)
    listError.value = 'Could not load complexes'
    if (!append) {
      complexes.value = []
      total.value = 0
    }
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
  }
}

const debouncedSearch = debounce(() => {
  loadComplexes()
}, 300)

function loadMore() {
  loadComplexes({ append: true })
}

function applyFilters() {
  statusFilter.value = statusDraft.value
  const nextLimit = Number(pageSizeDraft.value) || 25
  if (nextLimit !== limit.value) {
    limit.value = nextLimit
    loadComplexes()
  }
}

function clearFilters() {
  search.value = ''
  statusDraft.value = 'all'
  statusFilter.value = 'all'
  pageSizeDraft.value = '25'
  limit.value = 25
  loadComplexes()
}

function openCreate() {
  editingId.value = null
  modalMode.value = 'create'
  modalOpen.value = true
}

function openEdit(row) {
  editingId.value = row.complexUniqueId
  modalMode.value = 'edit'
  modalOpen.value = true
}

function onSaved() {
  loadComplexes()
}

watch(() => route.params.customer_id, () => {
  search.value = ''
  loadComplexes()
})

onMounted(async () => {
  isAdmin.value = isAdminSession()
  if (isAdmin.value) {
    canWrite.value = await hasCustomersWriteAccess().catch(() => false)
  }
  await loadComplexes()
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 8px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 #f1f5f9;
}
</style>
