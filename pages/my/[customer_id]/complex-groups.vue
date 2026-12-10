<template>
  <div class="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    <div class="flex-1 p-6 lg:p-8 flex flex-col">
      <div class="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold text-gray-900 mb-2">Complex groups</h1>
          <p class="text-gray-600">Groups for this customer</p>
        </div>
        <Button
          v-if="isAdmin"
          class="bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
          @click="openAdd"
        >
          Add group
        </Button>
      </div>

      <p v-if="listError" class="mb-4 text-sm text-red-600">{{ listError }}</p>

      <div class="bg-white border-0 shadow-lg rounded-2xl overflow-hidden">
        <div class="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 p-6">
          <div class="flex justify-between items-center">
            <div>
              <h2 class="text-xl font-semibold text-gray-800">Group summary</h2>
              <p class="text-gray-600 text-sm">All complex groups</p>
            </div>
            <div class="text-right">
              <div class="text-sm text-gray-600">Total groups</div>
              <div class="text-2xl font-bold text-blue-600">{{ groups.length }}</div>
            </div>
          </div>
        </div>

        <div class="overflow-auto" style="max-height: 600px;">
          <table class="w-full">
            <thead class="sticky top-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10 border-b border-gray-200">
              <tr>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Description</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Default child</th>
                <th class="text-left py-4 px-6 font-semibold text-gray-700">Created</th>
                <th v-if="isAdmin" class="text-left py-4 px-6 font-semibold text-gray-700 w-28">Actions</th>
              </tr>
            </thead>
            <tbody v-if="isLoading">
              <tr>
                <td class="py-8 px-6 text-sm text-gray-500" :colspan="isAdmin ? 4 : 3">Loading groups…</td>
              </tr>
            </tbody>
            <tbody v-else-if="!groups.length">
              <tr>
                <td class="py-8 px-6 text-sm text-gray-500" :colspan="isAdmin ? 4 : 3">No complex groups</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr
                v-for="row in groups"
                :key="row.id"
                class="border-b border-gray-100"
              >
                <td class="py-4 px-6 text-sm font-medium text-gray-900">{{ row.description || '—' }}</td>
                <td class="py-4 px-6 text-sm text-gray-700">{{ row.isdefaultchild ? 'Yes' : 'No' }}</td>
                <td class="py-4 px-6 text-sm text-gray-600">{{ formatCreated(row.row_creation_date) }}</td>
                <td v-if="isAdmin" class="py-4 px-6">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    class="rounded-lg h-8 w-8 p-0 text-gray-500 hover:text-gray-800"
                    title="Edit"
                    @click="openEdit(row)"
                  >
                    <Icon name="lucide:pencil" class="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <Dialog v-model:open="dialogOpen">
      <DialogContent class="bg-white text-gray-900 border border-gray-200 rounded-lg shadow-lg sm:max-w-md">
        <DialogHeader>
          <DialogTitle class="text-lg font-semibold text-gray-900">
            {{ isEdit ? 'Edit complex group' : 'Add complex group' }}
          </DialogTitle>
        </DialogHeader>

        <form class="space-y-4" @submit.prevent="submit">
          <div>
            <p class="text-sm text-gray-500">Customer</p>
            <p class="text-sm font-medium text-gray-900 mt-1">{{ customerName || '—' }}</p>
          </div>

          <div>
            <Label for="complex-group-description" class="text-sm font-medium text-gray-900 mb-2 block">
              Description
            </Label>
            <Input
              id="complex-group-description"
              v-model="description"
              type="text"
              class="bg-white border-gray-200 rounded-xl"
              :disabled="saving"
            />
          </div>

          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>

          <DialogFooter class="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              class="rounded-xl"
              :disabled="saving"
              @click="dialogOpen = false"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              class="bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
              :disabled="saving"
            >
              {{ isEdit ? 'Save' : 'Add group' }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup>
import {
  listCustomerComplexGroups,
  createCustomerComplexGroup,
  updateCustomerComplexGroup,
  getCustomerDisplayName,
  vendeaseErrorMessage,
  vendeaseErrorStatus,
} from '~/services/customer'
import { isAdminSession } from '~/services/auth/session'

definePageMeta({
  layout: 'my',
})

const route = useRoute()
const isAdmin = computed(() => isAdminSession())
const customerId = computed(() => String(route.params.customer_id || ''))

const groups = ref([])
const customerName = ref('')
const isLoading = ref(true)
const listError = ref('')

const dialogOpen = ref(false)
const isEdit = ref(false)
const editingId = ref(null)
const description = ref('')
const formError = ref('')
const saving = ref(false)

function formatCreated(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-ZA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

async function loadGroups() {
  if (!customerId.value) {
    groups.value = []
    listError.value = 'Missing customer'
    isLoading.value = false
    return
  }

  isLoading.value = true
  listError.value = ''
  try {
    const [rows, name] = await Promise.all([
      listCustomerComplexGroups(customerId.value),
      getCustomerDisplayName(customerId.value).catch(() => ''),
    ])
    groups.value = rows
    customerName.value = name
  } catch (error) {
    console.error('list complex groups', error)
    groups.value = []
    listError.value = vendeaseErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

function openAdd() {
  isEdit.value = false
  editingId.value = null
  description.value = ''
  formError.value = ''
  dialogOpen.value = true
}

function openEdit(row) {
  isEdit.value = true
  editingId.value = row.id
  description.value = row.description || ''
  formError.value = ''
  dialogOpen.value = true
}

async function submit() {
  const value = description.value.trim()
  if (!value) {
    formError.value = 'Enter a description.'
    return
  }

  saving.value = true
  formError.value = ''
  try {
    if (isEdit.value) {
      await updateCustomerComplexGroup(customerId.value, editingId.value, value)
    } else {
      await createCustomerComplexGroup(customerId.value, value)
    }
    dialogOpen.value = false
    await loadGroups()
  } catch (error) {
    console.error('save complex group', error)
    if (vendeaseErrorStatus(error) === 403) {
      formError.value = 'This admin does not have customers:write.'
    } else {
      formError.value = vendeaseErrorMessage(error)
    }
  } finally {
    saving.value = false
  }
}

watch(customerId, () => {
  loadGroups()
})

onMounted(() => {
  loadGroups()
})
</script>
