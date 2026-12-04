<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent
      class="max-w-4xl w-[calc(100vw-1.5rem)] sm:w-full p-0 gap-0 overflow-hidden flex flex-col max-h-[min(90dvh,900px)]"
    >
      <div class="px-6 pt-6 pb-0 flex-shrink-0">
        <DialogHeader class="space-y-1 pr-8">
          <DialogTitle class="text-xl">{{ modalTitle }}</DialogTitle>
          <DialogDescription class="text-sm text-gray-500">
            {{ headerSubtitle }}
          </DialogDescription>
        </DialogHeader>

        <div class="mt-4 flex gap-6 border-b border-gray-200 overflow-x-auto">
          <button
            type="button"
            class="pb-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap"
            :class="activeTab === 'main'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'"
            @click="activeTab = 'main'"
          >
            Main Info
          </button>
          <button
            type="button"
            class="pb-2 text-sm font-medium border-b-2 border-transparent text-gray-400 cursor-not-allowed -mb-px whitespace-nowrap"
            disabled
            title="Coming in a later ticket"
          >
            Business &amp; Banking
          </button>
          <button
            type="button"
            class="pb-2 text-sm font-medium border-b-2 border-transparent text-gray-400 cursor-not-allowed -mb-px whitespace-nowrap"
            disabled
            title="Coming in a later ticket"
          >
            Vend Options
          </button>
        </div>
      </div>

      <div v-if="loadingDetail" class="px-6 py-12 text-center text-sm text-gray-500 flex-1">
        Loading customer…
      </div>

      <form
        v-else
        class="flex flex-col flex-1 min-h-0"
        @submit.prevent="submit"
      >
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-5 space-y-5">
          <template v-if="activeTab === 'main'">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <!-- ACCOUNT -->
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Account</h3>
                <div class="space-y-1.5">
                  <Label>Description</Label>
                  <Input
                    v-model="form.description"
                    maxlength="50"
                    placeholder="Oakridge Estate Body Corporate"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Account number</Label>
                  <Input
                    v-model="form.accountnumber"
                    maxlength="20"
                    placeholder="OE-10042"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Account status</Label>
                  <Select v-model="form.accountstatus" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="opt in ACCOUNT_STATUS_OPTIONS"
                        :key="opt.value"
                        :value="String(opt.value)"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>
                    Customer group
                    <span v-if="!isEdit" class="text-red-500">*</span>
                  </Label>
                  <Select v-model="form.parentId" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue :placeholder="isEdit ? 'Optional (legacy empty OK)' : 'Select group'" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-if="isEdit" value="__none__">— None —</SelectItem>
                      <SelectItem
                        v-if="orphanParentOption"
                        :value="orphanParentOption"
                      >
                        {{ orphanParentOption }} (current)
                      </SelectItem>
                      <SelectItem
                        v-for="group in groups"
                        :key="group.id"
                        :value="group.id"
                      >
                        {{ group.description || group.id }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>Customer type</Label>
                  <Select v-model="form.customertype" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="opt in CUSTOMER_TYPE_OPTIONS"
                        :key="opt.value"
                        :value="String(opt.value)"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </section>

              <!-- CONTACT -->
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Contact</h3>
                <div class="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    v-model="form.emailaddress"
                    type="email"
                    maxlength="1024"
                    placeholder="Email"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Mobile</Label>
                  <Input
                    v-model="form.contactnumber0"
                    maxlength="15"
                    placeholder="Mobile"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Home</Label>
                  <Input
                    v-model="form.contactnumber1"
                    maxlength="15"
                    placeholder="Home"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Work</Label>
                  <Input
                    v-model="form.contactnumber2"
                    maxlength="15"
                    placeholder="Work"
                    :disabled="readOnly"
                  />
                </div>
              </section>

              <!-- PERSONAL -->
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Personal</h3>
                <div class="space-y-1.5">
                  <Label>Title</Label>
                  <Select v-model="form.title" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="Title" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="opt in TITLE_OPTIONS"
                        :key="opt.value"
                        :value="String(opt.value)"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>ID number</Label>
                  <Input
                    v-model="form.identitynumber"
                    maxlength="50"
                    placeholder="ID number"
                    autocomplete="off"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>First name</Label>
                  <Input
                    v-model="form.firstname"
                    maxlength="50"
                    placeholder="First name"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Surname</Label>
                  <Input
                    v-model="form.surname"
                    maxlength="50"
                    placeholder="Surname"
                    :disabled="readOnly"
                  />
                </div>
              </section>

              <!-- ADDRESS -->
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Address</h3>
                <div class="space-y-1.5">
                  <Label>Street address</Label>
                  <Input
                    v-model="form.address0"
                    maxlength="50"
                    placeholder="Street address"
                    :disabled="readOnly"
                  />
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1.5">
                    <Label>Suburb</Label>
                    <Input v-model="form.address1" maxlength="50" placeholder="Suburb" :disabled="readOnly" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>City</Label>
                    <Input v-model="form.address2" maxlength="50" placeholder="City" :disabled="readOnly" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Province</Label>
                    <Input v-model="form.address3" maxlength="50" placeholder="Province" :disabled="readOnly" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Postal code</Label>
                    <Input v-model="form.address4" maxlength="50" placeholder="Postal code" :disabled="readOnly" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Latitude</Label>
                    <Input v-model="form.latitude" type="number" step="any" :disabled="readOnly" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Longitude</Label>
                    <Input v-model="form.longitude" type="number" step="any" :disabled="readOnly" />
                  </div>
                </div>
              </section>
            </div>

            <!-- NOTES -->
            <section class="space-y-3">
              <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Notes</h3>
              <div class="space-y-1.5">
                <Label>Notes</Label>
                <textarea
                  v-model="form.notes"
                  maxlength="1024"
                  rows="3"
                  placeholder="Internal notes (not banking comments)"
                  class="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  :disabled="readOnly"
                />
              </div>
            </section>
          </template>

          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>

        <DialogFooter class="flex-shrink-0 gap-2 px-6 py-4 border-t border-gray-100 bg-white">
          <Button type="button" variant="outline" class="rounded-lg" :disabled="saving" @click="close">
            Cancel
          </Button>
          <Button
            v-if="!readOnly"
            type="submit"
            class="rounded-lg bg-blue-600 hover:bg-blue-700"
            :disabled="saving || !canWrite"
          >
            <Icon v-if="saving" name="lucide:loader-2" class="w-4 h-4 mr-2 animate-spin" />
            {{ isEdit ? 'Save changes' : 'Create customer' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup>
import {
  ACCOUNT_STATUS_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  TITLE_OPTIONS,
  createAdminCustomer,
  updateAdminCustomer,
  getAdminCustomer,
  fetchAllAdminCustomerGroups,
  vendeaseErrorStatus,
  vendeaseErrorMessage,
} from '~/services/customer'

const props = defineProps({
  open: { type: Boolean, default: false },
  customerId: { type: String, default: null },
  /** create | edit | view */
  mode: { type: String, default: 'create' },
  canWrite: { type: Boolean, default: true },
})

const emit = defineEmits(['update:open', 'saved', 'forbidden'])

const activeTab = ref('main')
const loadingDetail = ref(false)
const saving = ref(false)
const formError = ref('')
const groups = ref([])

const isEdit = computed(() => Boolean(props.customerId) && props.mode !== 'create')
const readOnly = computed(() => props.mode === 'view' || !props.canWrite)

const modalTitle = computed(() => {
  if (props.mode === 'view') return 'View customer'
  if (props.mode === 'edit' || props.customerId) return 'Edit customer'
  return 'Add customer'
})

const headerSubtitle = computed(() => {
  const description = String(form.description || '').trim()
  if (description) return description
  if (props.mode === 'create') return 'Register a new customer'
  return 'Customer details'
})

function emptyForm() {
  return {
    description: '',
    accountnumber: '',
    accountstatus: '0',
    parentId: '',
    customertype: '0',
    title: '0',
    firstname: '',
    surname: '',
    identitynumber: '',
    emailaddress: '',
    contactnumber0: '',
    contactnumber1: '',
    contactnumber2: '',
    address0: '',
    address1: '',
    address2: '',
    address3: '',
    address4: '',
    latitude: '0',
    longitude: '0',
    notes: '',
  }
}

const form = reactive(emptyForm())

const orphanParentOption = computed(() => {
  const id = form.parentId
  if (!id || id === '__none__') return null
  if (groups.value.some((g) => g.id === id)) return null
  return id
})

function resetForm() {
  Object.assign(form, emptyForm())
  formError.value = ''
  activeTab.value = 'main'
}

function str(value) {
  return value == null ? '' : String(value)
}

function applyDetail(detail) {
  form.description = str(detail.description)
  form.accountnumber = str(detail.accountnumber)
  form.accountstatus = String(detail.accountstatus ?? 0)
  form.parentId = detail.parentId ? String(detail.parentId) : '__none__'
  form.customertype = String(detail.customertype ?? 0)
  form.title = String(detail.title ?? 0)
  form.firstname = str(detail.firstname)
  form.surname = str(detail.surname)
  form.identitynumber = str(detail.identitynumber)
  form.emailaddress = str(detail.emailaddress)
  form.contactnumber0 = str(detail.contactnumber0)
  form.contactnumber1 = str(detail.contactnumber1)
  form.contactnumber2 = str(detail.contactnumber2)
  form.address0 = str(detail.address0)
  form.address1 = str(detail.address1)
  form.address2 = str(detail.address2)
  form.address3 = str(detail.address3)
  form.address4 = str(detail.address4)
  form.latitude = String(detail.latitude ?? 0)
  form.longitude = String(detail.longitude ?? 0)
  form.notes = str(detail.notes)
}

async function loadGroups() {
  try {
    groups.value = await fetchAllAdminCustomerGroups()
  } catch (error) {
    console.error('loadGroups', error)
    groups.value = []
  }
}

async function loadDetail() {
  if (!props.customerId) {
    resetForm()
    return
  }
  loadingDetail.value = true
  formError.value = ''
  try {
    const detail = await getAdminCustomer(props.customerId)
    applyDetail(detail)
  } catch (error) {
    console.error('loadDetail', error)
    formError.value = vendeaseErrorMessage(error)
  } finally {
    loadingDetail.value = false
  }
}

function onOpenChange(next) {
  emit('update:open', next)
}

function close() {
  emit('update:open', false)
}

function toNullableString(value) {
  const trimmed = String(value ?? '').trim()
  return trimmed === '' ? null : trimmed
}

function toNumberOrZero(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function buildPayload() {
  const parentRaw = form.parentId
  const parentId =
    !parentRaw || parentRaw === '__none__'
      ? null
      : parentRaw

  const payload = {
    description: toNullableString(form.description),
    accountnumber: toNullableString(form.accountnumber),
    accountstatus: Number(form.accountstatus) || 0,
    customertype: Number(form.customertype) || 0,
    title: Number(form.title) || 0,
    firstname: toNullableString(form.firstname),
    surname: toNullableString(form.surname),
    identitynumber: toNullableString(form.identitynumber),
    emailaddress: toNullableString(form.emailaddress),
    contactnumber0: toNullableString(form.contactnumber0),
    contactnumber1: toNullableString(form.contactnumber1),
    contactnumber2: toNullableString(form.contactnumber2),
    address0: toNullableString(form.address0),
    address1: toNullableString(form.address1),
    address2: toNullableString(form.address2),
    address3: toNullableString(form.address3),
    address4: toNullableString(form.address4),
    latitude: toNumberOrZero(form.latitude),
    longitude: toNumberOrZero(form.longitude),
    notes: toNullableString(form.notes),
  }

  if (!isEdit.value) {
    payload.parentId = parentId
  } else if (parentId) {
    payload.parentId = parentId
  }

  return payload
}

async function submit() {
  if (readOnly.value) return
  formError.value = ''
  if (!props.canWrite) {
    formError.value = 'Missing customers:write permission'
    return
  }

  if (!isEdit.value && (!form.parentId || form.parentId === '__none__')) {
    formError.value = 'Customer group is required'
    return
  }

  saving.value = true
  try {
    const payload = buildPayload()
    const saved = isEdit.value
      ? await updateAdminCustomer(props.customerId, payload)
      : await createAdminCustomer(payload)
    emit('saved', saved)
    close()
  } catch (error) {
    console.error('submit customer', error)
    const status = vendeaseErrorStatus(error)
    if (status === 403) {
      emit('forbidden')
      formError.value = 'Missing customers:write permission'
    } else {
      formError.value = vendeaseErrorMessage(error)
    }
  } finally {
    saving.value = false
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return
    resetForm()
    await Promise.all([loadGroups(), loadDetail()])
  },
)
</script>
