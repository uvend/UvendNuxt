<template>
  <div class="complexes-page flex flex-col min-h-0 overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
    <div class="flex-shrink-0 z-20 pb-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100">
            <Icon name="lucide:building-2" class="h-5 w-5 text-sky-600" />
          </div>
          <div class="min-w-0">
            <h1 class="text-xl font-bold tracking-tight text-gray-900 leading-tight">
              Complexes
            </h1>
            <p class="text-xs text-gray-500 mt-0.5 truncate">
              Manage complexes and their details.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center gap-2 rounded-lg border border-gray-200/80 bg-white/90 px-3 py-1.5 shadow-sm">
            <span class="text-[11px] font-medium uppercase tracking-wide text-gray-500">Total</span>
            <span class="text-base font-bold tabular-nums text-blue-600">
              {{ hasVendeaseToken && customerId ? total : '—' }}
            </span>
          </div>
          <Button
            size="sm"
            class="rounded-lg gap-1.5 bg-blue-600 hover:bg-blue-700"
            :disabled="!canWrite || !hasVendeaseToken || !customerId"
            :title="canWrite ? 'Add complex' : 'Requires customers:write'"
            @click="openCreate"
          >
            <Icon name="lucide:plus" class="w-4 h-4" />
            Add Complex
          </Button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Select v-model="customerId" @update:model-value="onCustomerChange">
          <SelectTrigger class="w-[260px] h-9 rounded-lg bg-white/80 text-sm">
            <SelectValue placeholder="Select customer" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="customer in customers"
              :key="customer.id"
              :value="customer.id"
            >
              {{ customer.description || customer.id }}
            </SelectItem>
          </SelectContent>
        </Select>

        <div class="relative flex-1 min-w-[200px] max-w-md">
          <Icon name="lucide:search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            v-model="searchQuery"
            type="text"
            placeholder="Search complexes"
            class="pl-9 h-9 bg-white/80 border-gray-200 rounded-lg text-sm"
            :disabled="!customerId"
            @input="debouncedSearch"
          />
        </div>
      </div>

      <p v-if="listError && hasVendeaseToken" class="mt-2 text-sm text-red-600">{{ listError }}</p>
      <AdminVendeaseAdminSessionBanner />
    </div>

    <MySkeletenCardList v-if="isLoading && hasVendeaseToken && customerId" class="flex-1 min-h-0 overflow-hidden" :columns="4" />

    <div
      v-else-if="!customerId"
      class="flex-1 min-h-0 flex items-center justify-center p-12 text-center text-gray-500"
    >
      <div>
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Icon name="lucide:building-2" class="w-8 h-8 text-gray-400" />
        </div>
        <p class="text-gray-600 font-medium">Select a customer to view complexes</p>
      </div>
    </div>

    <div
      v-else-if="complexes.length"
      class="flex-1 min-h-0 overflow-auto rounded-xl border border-gray-200/80 bg-white/80 shadow-sm"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50/90 sticky top-0 z-10">
            <tr class="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
              <th class="px-4 py-3 font-semibold">Name</th>
              <th class="px-4 py-3 font-semibold">Group</th>
              <th class="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in complexes"
              :key="row.id"
              class="border-b border-gray-100 hover:bg-gray-50/80"
            >
              <td class="px-4 py-3 font-medium text-gray-900">
                {{ row.description || '—' }}
              </td>
              <td class="px-4 py-3 text-gray-600">
                {{ groupLabel(row.parentId) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-8 w-8 p-0 text-blue-600"
                    :disabled="!hasVendeaseToken"
                    title="Edit complex"
                    @click="openEdit(row.id)"
                  >
                    <Icon name="lucide:pencil" class="w-4 h-4" />
                  </Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="total > 0"
        class="flex-shrink-0 px-4 py-2 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 bg-gray-50"
      >
        <p class="text-xs text-gray-600">
          Page {{ currentPage }} of {{ totalPages || 1 }} · {{ limit }} per page
        </p>
        <div class="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            class="rounded-lg h-8"
            :disabled="currentPage <= 1"
            @click="changePage(currentPage - 1)"
          >
            <Icon name="lucide:chevron-left" class="w-4 h-4" />
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            class="rounded-lg h-8"
            :disabled="currentPage >= totalPages"
            @click="changePage(currentPage + 1)"
          >
            Next
            <Icon name="lucide:chevron-right" class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>

    <div
      v-else
      class="flex-1 min-h-0 flex items-center justify-center p-12 text-center text-gray-500"
    >
      <div>
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Icon name="lucide:building-2" class="w-8 h-8 text-gray-400" />
        </div>
        <p class="text-gray-600 font-medium">
          {{ searchQuery.trim() ? 'No complexes match your search' : 'No complexes found' }}
        </p>
      </div>
    </div>

    <ComplexEditorModal
      v-model:open="modalOpen"
      :customer-id="customerId"
      :complex-id="editingId"
      :mode="modalMode"
      :can-write="canWrite"
      @saved="onSaved"
      @forbidden="onForbidden"
    />
  </div>
</template>

<script setup>
import { debounce } from 'lodash'
import ComplexEditorModal from '~/components/admin/complexes/ComplexEditorModal.vue'
import AdminVendeaseAdminSessionBanner from '~/components/admin/VendeaseAdminSessionBanner.vue'
import {
  listAdminCustomers,
  listAdminCustomerComplexes,
  fetchAllAdminComplexGroups,
  vendeaseErrorMessage,
} from '~/services/customer'
import { hasCustomersWriteAccess } from '~/services/auth/v1'
import {
  getVendeaseAccessToken,
  isAdminSession,
} from '~/services/auth/session'

definePageMeta({
  layout: 'account',
})

const customerId = ref('')
const customers = ref([])
const complexes = ref([])
const groupLabels = ref({})
const searchQuery = ref('')
const total = ref(0)
const totalPages = ref(1)
const currentPage = ref(1)
const limit = ref(20)
const isLoading = ref(false)
const listError = ref('')
const canWrite = ref(false)
const modalOpen = ref(false)
const editingId = ref(null)
const modalMode = ref('create')

const hasVendeaseToken = computed(() => Boolean(getVendeaseAccessToken()))

function groupLabel(parentId) {
  if (!parentId) return '—'
  return groupLabels.value[parentId] || parentId
}

async function loadCustomers() {
  try {
    const all = []
    let page = 1
    let totalCount = Infinity
    while ((page - 1) * 100 < totalCount && page <= 20) {
      const batch = await listAdminCustomers({ page, limit: 100 })
      all.push(...batch.items)
      totalCount = batch.total
      if (!batch.items.length) break
      page += 1
    }
    customers.value = all
  } catch (error) {
    console.error('loadCustomers', error)
    customers.value = []
  }
}

async function loadGroups() {
  if (!customerId.value) {
    groupLabels.value = {}
    return
  }
  try {
    const groups = await fetchAllAdminComplexGroups(customerId.value)
    const map = {}
    for (const group of groups) {
      map[group.id] = group.description || group.id
    }
    groupLabels.value = map
  } catch (error) {
    console.error('loadGroups', error)
    groupLabels.value = {}
  }
}

async function fetchComplexes() {
  if (!isAdminSession()) {
    listError.value = 'Admin session required'
    complexes.value = []
    total.value = 0
    isLoading.value = false
    return
  }

  if (!getVendeaseAccessToken() || !customerId.value) {
    complexes.value = []
    total.value = 0
    isLoading.value = false
    return
  }

  isLoading.value = true
  listError.value = ''
  try {
    const result = await listAdminCustomerComplexes(customerId.value, {
      page: currentPage.value,
      limit: limit.value,
      q: searchQuery.value.trim() || undefined,
    })
    complexes.value = result.items
    total.value = result.total
    totalPages.value = Math.max(1, Math.ceil(result.total / (result.limit || limit.value)))
  } catch (error) {
    console.error('fetchComplexes', error)
    listError.value = vendeaseErrorMessage(error)
    complexes.value = []
    total.value = 0
  } finally {
    isLoading.value = false
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchComplexes()
}, 300)

function onCustomerChange() {
  currentPage.value = 1
  searchQuery.value = ''
  loadGroups().then(fetchComplexes)
}

function changePage(page) {
  currentPage.value = page
  fetchComplexes()
}

function openCreate() {
  editingId.value = null
  modalMode.value = 'create'
  modalOpen.value = true
}

function openEdit(id) {
  editingId.value = id
  modalMode.value = 'edit'
  modalOpen.value = true
}

function onSaved() {
  fetchComplexes()
}

function onForbidden() {
  canWrite.value = false
}

onMounted(async () => {
  canWrite.value = await hasCustomersWriteAccess().catch(() => false)
  await loadCustomers()
})
</script>
