<template>
  <div class="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    <div class="flex-1 p-6 lg:p-8 flex flex-col">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Installations</h1>
        <p class="text-gray-600">Meters installed on this customer account</p>
      </div>

      <div class="mb-8 flex items-center gap-4">
        <div class="relative w-1/2">
          <div class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5">
            <Icon name="lucide:search" class="w-5 h-5" />
          </div>
          <Input
            v-model="search"
            type="text"
            placeholder="Search installations..."
            class="pl-10 bg-white/80 backdrop-blur-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500 rounded-xl"
            @input="debouncedSearch"
          />
        </div>
        <Button
          v-if="isAdmin"
          class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm disabled:opacity-50"
          :disabled="!canWrite || !editorCustomerId"
          :title="canWrite ? 'Add installation' : 'Requires installations:write'"
          @click="openCreate"
        >
          <Icon name="lucide:plus" class="w-4 h-4" />
          Add Installation
        </Button>
      </div>

      <p v-if="listError" class="mb-4 text-sm text-red-600">{{ listError }}</p>

      <div class="bg-white/80 backdrop-blur-sm border-0 shadow-lg rounded-2xl overflow-hidden">
        <div class="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 p-6">
          <div class="flex justify-between items-center">
            <div>
              <h2 class="text-xl font-semibold text-gray-800">Installations</h2>
              <p class="text-gray-600 text-sm">Meters linked to this customer</p>
            </div>
            <div class="text-right">
              <div class="text-sm text-gray-600">Total Records</div>
              <div class="text-2xl font-bold text-blue-600">{{ total }}</div>
              <div class="text-xs text-gray-500 mt-1">Currently Shown: {{ displayed.length }}</div>
            </div>
          </div>
        </div>

        <div class="overflow-auto custom-scrollbar" style="max-height: 600px;">
          <table class="w-full">
            <thead class="sticky top-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10 border-b border-gray-200">
              <tr>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Name</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Complex</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Meter</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Status</th>
                <th v-if="isAdmin" class="text-right py-4 px-6 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoading && !rows.length">
                <td :colspan="isAdmin ? 5 : 4" class="py-10 px-6 text-sm text-gray-500 text-center">Loading installations…</td>
              </tr>
              <tr v-else-if="!displayed.length">
                <td :colspan="isAdmin ? 5 : 4" class="py-10 px-6 text-center text-gray-500">
                  <p class="text-gray-600 font-medium">
                    {{ search.trim() ? 'No installations match your search' : 'No installations found' }}
                  </p>
                </td>
              </tr>
              <tr v-for="row in displayed" :key="row.id" class="border-b border-gray-100 hover:bg-blue-50/50">
                <td class="py-4 px-6 text-sm font-medium text-gray-900">{{ nameOf(row) }}</td>
                <td class="py-4 px-6 text-sm text-gray-700">{{ complexName(row.parentId) }}</td>
                <td class="py-4 px-6 text-sm text-gray-700">{{ row.meternumber || '—' }}</td>
                <td class="py-4 px-6 text-sm text-gray-600">{{ row.blocked ? 'Blocked' : 'Active' }}</td>
                <td v-if="isAdmin" class="py-4 px-6 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-8 w-8 p-0 text-blue-600"
                    :disabled="!canWrite || !editorCustomerId"
                    title="Edit installation"
                    @click="openEdit(row)"
                  >
                    <Icon name="lucide:pencil" class="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="hasMore" class="p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
          <div class="flex justify-center">
            <Button class="bg-blue-600 hover:bg-blue-700 text-white rounded-xl" :disabled="isLoadingMore" @click="loadMore">
              {{ isLoadingMore ? 'Loading...' : `Load More (${remaining} remaining)` }}
            </Button>
          </div>
        </div>
      </div>
    </div>

    <div class="w-64 bg-white/90 border-l border-gray-200 p-6 overflow-y-auto shadow-lg">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Filters</h3>
      <div class="mb-4">
        <Label class="text-sm font-medium text-gray-700 mb-2 block">Status</Label>
        <Select v-model="statusDraft">
          <SelectTrigger class="w-full"><SelectValue placeholder="All" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="mb-6">
        <Label class="text-sm font-medium text-gray-700 mb-2 block">Load More Amount</Label>
        <Select v-model="pageSizeDraft">
          <SelectTrigger class="w-full"><SelectValue placeholder="25 records" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">{{ size }} records</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" class="flex-1" @click="clearFilters">Clear</Button>
        <Button class="flex-1 bg-blue-600 hover:bg-blue-700" @click="applyFilters">Apply</Button>
      </div>
    </div>

    <InstallationEditorModal
      v-if="isAdmin"
      v-model:open="modalOpen"
      :customer-id="editorCustomerId"
      :installation-id="editingId"
      :mode="modalMode"
      :can-write="canWrite"
      @saved="onSaved"
      @forbidden="canWrite = false"
    />
  </div>
</template>

<script setup>
import { debounce } from 'lodash'
import InstallationEditorModal from '~/components/admin/installations/InstallationEditorModal.vue'
import { customerService, unwrapComplexList } from '~/services/customer'
import { listPortalInstallations } from '~/services/installations/editor'
import { hasInstallationsWriteAccess } from '~/services/auth/v1'
import { getActAsCustomerPublicId, isAdminSession } from '~/services/auth/session'

definePageMeta({ layout: 'my' })

const route = useRoute()
const pageSizes = [25, 50, 100]
const rows = ref([])
const complexLabels = ref({})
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
const editingId = ref('')
const modalMode = ref('create')

const editorCustomerId = computed(() => {
  const actAs = getActAsCustomerPublicId()
  if (actAs) return actAs
  const routeId = route.params.customer_id
  return routeId == null ? '' : String(routeId)
})

const displayed = computed(() => {
  if (statusFilter.value === 'active') return rows.value.filter((row) => !row.blocked)
  if (statusFilter.value === 'blocked') return rows.value.filter((row) => row.blocked)
  return rows.value
})
const hasMore = computed(() => rows.value.length < total.value)
const remaining = computed(() => Math.max(0, total.value - rows.value.length))

function nameOf(row) {
  const person = [row.firstname, row.surname].filter(Boolean).join(' ')
  return row.description || person || row.meternumber || 'Installation'
}
function complexName(parentId) {
  if (!parentId) return '—'
  return complexLabels.value[parentId] || parentId
}

async function loadComplexLabels() {
  try {
    const result = await customerService.getMyComplexes({ page: 1, limit: 100 })
    const map = {}
    for (const row of unwrapComplexList(result).items) {
      map[row.complexUniqueId] = row.complexName || row.complexUniqueId
    }
    complexLabels.value = map
  } catch (error) {
    console.error('loadComplexLabels', error)
    complexLabels.value = {}
  }
}

async function loadRows({ append = false } = {}) {
  const requestedPage = append ? page.value + 1 : 1
  if (append) isLoadingMore.value = true
  else isLoading.value = true
  listError.value = ''
  try {
    const unwrapped = await listPortalInstallations({
      page: requestedPage,
      limit: limit.value,
      q: search.value.trim() || undefined,
    })
    rows.value = append ? rows.value.concat(unwrapped.items) : unwrapped.items
    page.value = requestedPage
    total.value = unwrapped.total
  } catch (error) {
    console.error('loadRows', error)
    listError.value = 'Could not load installations'
    if (!append) {
      rows.value = []
      total.value = 0
    }
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
  }
}

const debouncedSearch = debounce(() => loadRows(), 300)
function loadMore() { loadRows({ append: true }) }
function applyFilters() {
  statusFilter.value = statusDraft.value
  const nextLimit = Number(pageSizeDraft.value) || 25
  if (nextLimit !== limit.value) {
    limit.value = nextLimit
    loadRows()
  }
}
function clearFilters() {
  search.value = ''
  statusDraft.value = 'all'
  statusFilter.value = 'all'
  pageSizeDraft.value = '25'
  limit.value = 25
  loadRows()
}
function openCreate() {
  editingId.value = ''
  modalMode.value = 'create'
  modalOpen.value = true
}
function openEdit(row) {
  editingId.value = row.id
  modalMode.value = 'edit'
  modalOpen.value = true
}
function onSaved() { loadRows() }

watch(() => route.params.customer_id, () => {
  search.value = ''
  loadComplexLabels()
  loadRows()
})

onMounted(async () => {
  isAdmin.value = isAdminSession()
  if (isAdmin.value) canWrite.value = await hasInstallationsWriteAccess().catch(() => false)
  await Promise.all([loadComplexLabels(), loadRows()])
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 8px; }
.custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
.custom-scrollbar { scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
</style>
