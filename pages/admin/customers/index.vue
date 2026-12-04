<template>
  <div class="customers-page flex flex-col min-h-0 overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
    <div class="customers-page-toolbar flex-shrink-0 z-20 pb-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100">
            <Icon name="lucide:users" class="h-5 w-5 text-violet-600" />
          </div>
          <div class="min-w-0">
            <h1 class="text-xl font-bold tracking-tight text-gray-900 leading-tight">
              Customers
            </h1>
            <p class="text-xs text-gray-500 mt-0.5 truncate">
              <template v-if="hasActiveFilter">Filtered results</template>
              <template v-else>Overview of customers</template>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center gap-2 rounded-lg border border-gray-200/80 bg-white/90 px-3 py-1.5 shadow-sm">
            <span class="text-[11px] font-medium uppercase tracking-wide text-gray-500">Total</span>
            <span class="text-base font-bold tabular-nums text-blue-600">{{ hasVendeaseToken ? total : '—' }}</span>
          </div>
          <div
            v-if="total > 0"
            class="inline-flex items-center gap-2 rounded-lg border border-gray-200/80 bg-white/90 px-3 py-1.5 shadow-sm"
          >
            <span class="text-[11px] font-medium uppercase tracking-wide text-gray-500">Showing</span>
            <span class="text-sm font-semibold tabular-nums text-gray-800">
              {{ rangeStart }}–{{ rangeEnd }}
            </span>
          </div>
          <Button
            size="sm"
            class="rounded-lg gap-1.5 bg-blue-600 hover:bg-blue-700"
            :disabled="!canWrite || !hasVendeaseToken"
            :title="canWrite ? 'Register customer' : 'Requires customers:write'"
            @click="openCreate"
          >
            Add customer
          </Button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="relative flex-1 min-w-[200px] max-w-md">
          <Icon name="lucide:search" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            v-model="searchQuery"
            type="text"
            placeholder="Search description, first name, or surname"
            class="pl-9 h-9 bg-white/80 border-gray-200 rounded-lg text-sm"
            @input="debouncedSearch"
          />
        </div>
        <Select v-model="groupFilter" @update:model-value="onGroupChange">
          <SelectTrigger class="w-[220px] h-9 rounded-lg bg-white/80 text-sm">
            <SelectValue placeholder="All groups" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All groups</SelectItem>
            <SelectItem value="none">No group</SelectItem>
            <SelectItem
              v-for="group in groups"
              :key="group.id"
              :value="group.id"
            >
              {{ group.description || group.id }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button
          v-if="hasActiveFilter"
          variant="outline"
          size="sm"
          class="rounded-lg"
          @click="clearFilters"
        >
          Clear
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="sm" class="rounded-lg gap-1.5">
              <Icon name="lucide:columns-3" class="w-4 h-4" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-48">
            <DropdownMenuItem
              v-for="col in toggleableColumns"
              :key="col.key"
              class="flex justify-between cursor-pointer"
              @click="toggleColumn(col.key)"
            >
              <span>{{ col.label }}</span>
              <Icon v-if="columnVisibility[col.key]" name="lucide:check" class="h-4 w-4" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Select v-model="pageSize" @update:model-value="onPageSizeChange">
          <SelectTrigger class="w-[72px] h-9 rounded-lg bg-white/80 text-sm">
            <SelectValue placeholder="Size" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="size in pageSizeSelect" :key="size" :value="size">
              {{ size }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p v-if="listError && hasVendeaseToken" class="mt-2 text-sm text-red-600">{{ listError }}</p>
      <AdminVendeaseAdminSessionBanner />
    </div>

    <MySkeletenCardList v-if="isLoading && hasVendeaseToken" class="flex-1 min-h-0 overflow-hidden" :columns="4" />

    <div
      v-else-if="hasVendeaseToken"
      class="customers-table-card flex-1 min-h-0 flex flex-col bg-white/80 backdrop-blur-sm border border-gray-200/80 shadow-lg rounded-xl overflow-hidden"
    >
      <div v-if="customers.length > 0" class="flex-1 min-h-0 overflow-auto custom-scrollbar">
        <table class="w-full">
          <thead class="sticky top-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10 border-b border-gray-200">
            <tr>
              <th
                v-if="isColumnVisible('description')"
                class="text-left py-2.5 px-4 font-semibold text-gray-700 text-sm"
              >
                Description
              </th>
              <th
                v-if="isColumnVisible('fullName')"
                class="text-left py-2.5 px-4 font-semibold text-gray-700 text-sm"
              >
                Full name
              </th>
              <th
                v-if="isColumnVisible('email')"
                class="text-left py-2.5 px-4 font-semibold text-gray-700 text-sm"
              >
                Email address
              </th>
              <th class="text-left py-2.5 px-4 font-semibold text-gray-700 text-sm w-28">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in customers"
              :key="row.id"
              class="border-b border-gray-100 hover:bg-blue-50/50 transition-all duration-200 group"
            >
              <td
                v-if="isColumnVisible('description')"
                class="py-2.5 px-4 text-sm font-medium text-gray-900"
              >
                {{ row.description || '—' }}
              </td>
              <td
                v-if="isColumnVisible('fullName')"
                class="py-2.5 px-4 text-sm text-gray-700"
              >
                {{ fullName(row) }}
              </td>
              <td
                v-if="isColumnVisible('email')"
                class="py-2.5 px-4 text-sm text-gray-700"
              >
                {{ row.emailaddress || '—' }}
              </td>
              <td class="py-2.5 px-4 text-sm">
                <div class="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="rounded-lg h-8 w-8 p-0 text-gray-500 hover:text-gray-800"
                    title="View"
                    @click="openView(row.id)"
                  >
                    <Icon name="lucide:eye" class="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    class="rounded-lg h-8 w-8 p-0 text-gray-500 hover:text-gray-800"
                    title="Edit"
                    :disabled="!canWrite || !hasVendeaseToken"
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

      <div v-else class="flex-1 min-h-0 flex items-center justify-center p-12 text-center text-gray-500">
        <div>
          <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Icon name="lucide:users" class="w-8 h-8 text-gray-400" />
          </div>
          <p class="text-gray-600 font-medium">
            {{ hasActiveFilter ? 'No customers match your filters' : 'No customers found' }}
          </p>
        </div>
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

    <CustomerMainInfoModal
      v-model:open="modalOpen"
      :customer-id="editingId"
      :mode="modalMode"
      :can-write="canWrite"
      @saved="onSaved"
      @forbidden="onForbidden"
    />
  </div>
</template>

<script setup>
import { debounce } from 'lodash'
import CustomerMainInfoModal from '~/components/admin/customers/CustomerMainInfoModal.vue'
import AdminVendeaseAdminSessionBanner from '~/components/admin/VendeaseAdminSessionBanner.vue'
import {
  fetchAllAdminCustomerGroups,
  listAdminCustomers,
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

const searchQuery = ref('')
const groupFilter = ref('__all__')
const groups = ref([])
const customers = ref([])
const total = ref(0)
const totalPages = ref(1)
const currentPage = ref(1)
const limit = ref(10)
const pageSize = ref(10)
const pageSizeSelect = [10, 25, 50, 100]
const isLoading = ref(true)
const listError = ref('')
const canWrite = ref(false)
const modalOpen = ref(false)
const editingId = ref(null)
const modalMode = ref('create')

const hasVendeaseToken = computed(() => Boolean(getVendeaseAccessToken()))
const hasActiveFilter = computed(
  () => Boolean(searchQuery.value.trim()) || groupFilter.value !== '__all__',
)

const toggleableColumns = [
  { key: 'description', label: 'Description' },
  { key: 'fullName', label: 'Full name' },
  { key: 'email', label: 'Email address' },
]

const columnVisibility = ref({
  description: true,
  fullName: true,
  email: true,
})

const rangeStart = computed(() => {
  if (total.value === 0) return 0
  return (currentPage.value - 1) * limit.value + 1
})

const rangeEnd = computed(() => {
  if (total.value === 0) return 0
  return Math.min(currentPage.value * limit.value, total.value)
})

function isColumnVisible(key) {
  return columnVisibility.value[key]
}

function toggleColumn(key) {
  columnVisibility.value[key] = !columnVisibility.value[key]
}

function fullName(row) {
  const parts = [row.firstname, row.surname].map((p) => String(p || '').trim()).filter(Boolean)
  return parts.length ? parts.join(' ') : '—'
}

async function fetchCustomers() {
  if (!isAdminSession()) {
    listError.value = 'Admin session required'
    customers.value = []
    total.value = 0
    isLoading.value = false
    return
  }

  if (!getVendeaseAccessToken()) {
    customers.value = []
    total.value = 0
    isLoading.value = false
    return
  }

  isLoading.value = true
  listError.value = ''
  try {
    const trimmed = searchQuery.value.trim()
    const response = await listAdminCustomers({
      page: currentPage.value,
      limit: Number(pageSize.value) || 10,
      ...(trimmed ? { q: trimmed } : {}),
      ...(groupFilter.value !== '__all__' ? { parentId: groupFilter.value } : {}),
    })
    customers.value = response.items
    total.value = response.total
    limit.value = response.limit
    totalPages.value = Math.max(1, Math.ceil(response.total / (response.limit || 1)))
    currentPage.value = response.page || currentPage.value
  } catch (error) {
    console.error('fetchCustomers', error)
    customers.value = []
    total.value = 0
    totalPages.value = 1
    listError.value = vendeaseErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchCustomers()
}, 300)

function clearFilters() {
  searchQuery.value = ''
  groupFilter.value = '__all__'
  currentPage.value = 1
  fetchCustomers()
}

function onGroupChange(value) {
  groupFilter.value = value == null || value === '' ? '__all__' : String(value)
  currentPage.value = 1
  fetchCustomers()
}

async function loadGroups() {
  if (!getVendeaseAccessToken()) return
  try {
    groups.value = await fetchAllAdminCustomerGroups()
  } catch (error) {
    console.error('loadGroups', error)
    groups.value = []
  }
}

function changePage(page) {
  if (page < 1) return
  if (totalPages.value > 0 && page > totalPages.value) return
  currentPage.value = page
  fetchCustomers()
}

function onPageSizeChange() {
  currentPage.value = 1
  fetchCustomers()
}

function openCreate() {
  if (!canWrite.value) return
  editingId.value = null
  modalMode.value = 'create'
  modalOpen.value = true
}

function openView(id) {
  editingId.value = id
  modalMode.value = 'view'
  modalOpen.value = true
}

function openEdit(id) {
  if (!canWrite.value) return
  editingId.value = id
  modalMode.value = 'edit'
  modalOpen.value = true
}

function onSaved() {
  fetchCustomers()
}

function onForbidden() {
  canWrite.value = false
}

async function resolveWriteAccess() {
  if (!getVendeaseAccessToken()) {
    canWrite.value = false
    return
  }
  try {
    canWrite.value = await hasCustomersWriteAccess()
  } catch (error) {
    console.error('resolveWriteAccess', error)
    canWrite.value = false
  }
}

onMounted(() => {
  resolveWriteAccess()
  loadGroups()
  fetchCustomers()
})
</script>

<style scoped>
.customers-page {
  height: calc(100vh - 3.25rem - 2rem);
  min-height: 0;
  max-height: calc(100vh - 3.25rem - 2rem);
}

.customers-page-toolbar {
  flex-shrink: 0;
}
</style>
