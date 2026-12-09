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
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="pb-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap"
            :class="activeTab === tab.id
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <div v-if="loadingDetail" class="px-6 py-12 text-center text-sm text-gray-500 flex-1">
        Loading complex…
      </div>

      <form
        v-else
        class="flex flex-col flex-1 min-h-0"
        @submit.prevent="submit"
      >
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-5 space-y-5">
          <!-- MAIN INFO -->
          <template v-if="activeTab === 'main'">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Complex</h3>
                <div class="space-y-1.5">
                  <Label>Description</Label>
                  <Input
                    v-model="form.description"
                    maxlength="50"
                    placeholder="Riverside Complex"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Customer payment profile</Label>
                  <Select v-model="form.bankingProfileNo" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="Use default" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="-1">Use default</SelectItem>
                      <SelectItem
                        v-for="opt in paymentProfileOptions"
                        :key="opt.value"
                        :value="String(opt.value)"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>Default electricity tariff</Label>
                  <Select v-model="form.electricityTariffId" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">None</SelectItem>
                      <SelectItem
                        v-if="orphanElectricityTariff"
                        :value="orphanElectricityTariff"
                      >
                        {{ orphanElectricityTariff }} (current)
                      </SelectItem>
                      <SelectItem
                        v-for="tariff in electricityTariffs"
                        :key="tariff.id"
                        :value="tariff.id"
                      >
                        {{ tariff.description || tariff.id }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>Default water tariff</Label>
                  <Select v-model="form.waterTariffId" :disabled="readOnly">
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">None</SelectItem>
                      <SelectItem
                        v-if="orphanWaterTariff"
                        :value="orphanWaterTariff"
                      >
                        {{ orphanWaterTariff }} (current)
                      </SelectItem>
                      <SelectItem
                        v-for="tariff in waterTariffs"
                        :key="tariff.id"
                        :value="tariff.id"
                      >
                        {{ tariff.description || tariff.id }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label>
                    Complex group
                    <span v-if="!isEdit" class="text-red-500">*</span>
                  </Label>
                  <Select
                    v-model="form.complexGroupId"
                    :disabled="readOnly || isEdit"
                  >
                    <SelectTrigger>
                      <SelectValue :placeholder="isEdit ? 'Complex group' : 'Select group'" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-if="orphanGroupOption"
                        :value="orphanGroupOption"
                      >
                        {{ orphanGroupOption }} (current)
                      </SelectItem>
                      <SelectItem
                        v-for="group in complexGroups"
                        :key="group.id"
                        :value="group.id"
                      >
                        {{ group.description || group.id }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </section>

              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Contact</h3>
                <div class="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    v-model="form.email"
                    type="email"
                    maxlength="1024"
                    placeholder="Email"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Mobile</Label>
                  <Input
                    v-model="form.mobile"
                    maxlength="15"
                    placeholder="Mobile"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Home</Label>
                  <Input
                    v-model="form.home"
                    maxlength="15"
                    placeholder="Home"
                    :disabled="readOnly"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Work</Label>
                  <Input
                    v-model="form.work"
                    maxlength="15"
                    placeholder="Work"
                    :disabled="readOnly"
                  />
                </div>
              </section>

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

              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Address</h3>
                <div class="space-y-1.5">
                  <Label>Street address</Label>
                  <Input
                    v-model="form.street"
                    maxlength="50"
                    placeholder="Street address"
                    :disabled="readOnly"
                  />
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1.5">
                    <Label>Suburb</Label>
                    <Input
                      v-model="form.suburb"
                      maxlength="50"
                      placeholder="Suburb"
                      :disabled="readOnly"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>City</Label>
                    <Input
                      v-model="form.city"
                      maxlength="50"
                      placeholder="City"
                      :disabled="readOnly"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Province</Label>
                    <Input
                      v-model="form.province"
                      maxlength="50"
                      placeholder="Province"
                      :disabled="readOnly"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Postal code</Label>
                    <Input
                      v-model="form.postalCode"
                      maxlength="50"
                      placeholder="Postal code"
                      :disabled="readOnly"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Latitude</Label>
                    <Input
                      v-model="form.latitude"
                      type="number"
                      step="any"
                      :disabled="readOnly"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Longitude</Label>
                    <Input
                      v-model="form.longitude"
                      type="number"
                      step="any"
                      :disabled="readOnly"
                    />
                  </div>
                </div>
              </section>
            </div>

            <section class="space-y-3">
              <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Notes</h3>
              <textarea
                v-model="form.notes"
                maxlength="1024"
                rows="3"
                placeholder="Internal notes"
                class="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="readOnly"
              />
            </section>
          </template>

          <!-- VEND OPTIONS -->
          <template v-else-if="activeTab === 'vend'">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Vend options</h3>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    v-model="vend.optionsOverride"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300"
                    :disabled="readOnly"
                    @change="onOptionsOverrideChange"
                  />
                  Override customer
                </label>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1.5">
                    <Label>Min electricity purchase</Label>
                    <Input
                      v-model="vend.minElectricity"
                      type="number"
                      step="any"
                      :disabled="readOnly || !vend.optionsOverride"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Min water purchase</Label>
                    <Input
                      v-model="vend.minWater"
                      type="number"
                      step="any"
                      :disabled="readOnly || !vend.optionsOverride"
                    />
                  </div>
                </div>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    v-model="vend.blockCreditTokenAsDebt"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300"
                    :disabled="readOnly || !vend.optionsOverride"
                  />
                  Block credit token as debt
                </label>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    v-model="vend.vatIncluded"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300"
                    :disabled="readOnly || !vend.optionsOverride"
                  />
                  Vending service surcharge includes VAT
                </label>
              </section>

              <section class="space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Settings</h3>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    v-model="vend.rulesOverride"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300"
                    :disabled="readOnly"
                    @change="onRulesOverrideChange"
                  />
                  Override customer
                </label>
                <div class="space-y-1.5">
                  <Label>Free tokens</Label>
                  <Select
                    v-model="vend.freeTokens"
                    :disabled="readOnly || !vend.rulesOverride"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Free tokens" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="opt in FREE_TOKEN_OPTIONS"
                        :key="opt.value"
                        :value="String(opt.value)"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    v-model="vend.allowCreditByAdmin"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300"
                    :disabled="readOnly || !vend.rulesOverride"
                  />
                  Allow credit token by admin
                </label>
              </section>
            </div>
          </template>

          <!-- LEVIES -->
          <template v-else-if="activeTab === 'levies'">
            <div class="rounded-lg border border-rose-100 bg-rose-50/80 px-3 py-2 text-sm text-rose-800">
              These surcharges apply to every meter installation in this complex. An installation can override them.
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-[1fr_200px] gap-4 min-h-[280px]">
              <div class="rounded-lg border border-gray-200 bg-white p-2 overflow-y-auto max-h-[420px]">
                <SurchargeTree
                  :nodes="leviesTree"
                  @select="onLeviesSelect"
                />
              </div>

              <aside class="flex flex-col gap-3">
                <p class="text-[11px] text-gray-500">A maximum of 10 surcharges can be added.</p>
                <div class="rounded-lg border border-gray-200 bg-gray-50 px-3 py-4 text-center">
                  <div class="text-3xl font-semibold tabular-nums text-gray-900">
                    {{ surchargeIds.length }}
                  </div>
                  <div class="text-xs text-gray-500 mt-1">
                    Selected surcharge{{ surchargeIds.length === 1 ? '' : 's' }}.
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  class="rounded-lg w-full"
                  :disabled="readOnly || !canAddMore"
                  @click="pickerOpen = true"
                >
                  Add
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  class="rounded-lg w-full"
                  :disabled="readOnly || highlightedSurchargeId == null"
                  @click="removeHighlighted"
                >
                  Remove
                </Button>
                <p class="mt-auto text-xs text-red-600">Changes are saved with the complex.</p>
              </aside>
            </div>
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
            {{ isEdit ? 'Save changes' : 'Create complex' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>

  <SurchargePickerDialog
    v-model:open="pickerOpen"
    :catalog="catalog"
    :selected-ids="surchargeIds"
    @select="onPickerSelect"
  />
</template>

<script setup>
import SurchargeTree from '~/components/admin/complexes/SurchargeTree.vue'
import SurchargePickerDialog from '~/components/admin/complexes/SurchargePickerDialog.vue'
import {
  TITLE_OPTIONS,
  getAdminCustomer,
  getAdminComplex,
  createAdminComplex,
  updateAdminComplex,
  fetchAllAdminComplexGroups,
  emptyComplexVend,
  normalizeSurchargeIds,
  DEFAULT_COMPLEX_SURCHARGE_ID,
  MAX_COMPLEX_SURCHARGES,
  FREE_TOKEN_OPTIONS,
  vendeaseErrorStatus,
  vendeaseErrorMessage,
} from '~/services/customer'
import {
  draftsFromDetail,
  profileOptionLabel,
  vendDraftFromCustomParameters,
} from '~/services/customer/banking-vend'
import { fetchAllAdminTariffsByUtility } from '~/services/tariffs'
import {
  buildSurchargeTree,
  canAddSurcharge,
  fetchAllAdminSurcharges,
} from '~/services/surcharge'

const props = defineProps({
  open: { type: Boolean, default: false },
  customerId: { type: String, default: null },
  complexId: { type: String, default: null },
  /** Optional preselected group when creating. */
  complexGroupId: { type: String, default: null },
  /** create | edit */
  mode: { type: String, default: 'create' },
  canWrite: { type: Boolean, default: true },
})

const emit = defineEmits(['update:open', 'saved', 'forbidden'])

const tabs = [
  { id: 'main', label: 'Main Info' },
  { id: 'vend', label: 'Vend Options' },
  { id: 'levies', label: 'Levies' },
]

const activeTab = ref('main')
const loadingDetail = ref(false)
const saving = ref(false)
const formError = ref('')
const complexGroups = ref([])
const electricityTariffs = ref([])
const waterTariffs = ref([])
const catalog = ref([])
const paymentProfileOptions = ref([])
const groupLabelById = ref({})
const customerVend = reactive(emptyComplexVend())
const surchargeIds = ref([])
const highlightedSurchargeId = ref(null)
const pickerOpen = ref(false)
const groupName = ref('')

const isEdit = computed(() => Boolean(props.complexId) && props.mode !== 'create')
const readOnly = computed(() => !props.canWrite)
const canAddMore = computed(() => canAddSurcharge(surchargeIds.value))

const modalTitle = computed(() => (isEdit.value ? 'Edit Complex' : 'Add Complex'))

const headerSubtitle = computed(() => {
  const description = String(form.description || '').trim()
  const group =
    groupName.value ||
    groupLabelById.value[form.complexGroupId] ||
    complexGroups.value.find((g) => g.id === form.complexGroupId)?.description ||
    ''
  if (description && group) return `${description} · ${group}`
  if (description) return description
  if (props.mode === 'create') return 'Register a new complex'
  return 'Complex details'
})

const leviesTree = computed(() =>
  buildSurchargeTree(surchargeIds.value, catalog.value, highlightedSurchargeId.value),
)

function emptyForm() {
  return {
    description: '',
    bankingProfileNo: '-1',
    electricityTariffId: '__none__',
    waterTariffId: '__none__',
    complexGroupId: '',
    email: '',
    mobile: '',
    home: '',
    work: '',
    title: '0',
    identitynumber: '',
    firstname: '',
    surname: '',
    street: '',
    suburb: '',
    city: '',
    province: '',
    postalCode: '',
    latitude: '0',
    longitude: '0',
    notes: '',
  }
}

const form = reactive(emptyForm())

function emptyVendUi() {
  const base = emptyComplexVend()
  return {
    optionsOverride: base.optionsOverride,
    minElectricity: String(base.minElectricity),
    minWater: String(base.minWater),
    blockCreditTokenAsDebt: base.blockCreditTokenAsDebt,
    vatIncluded: base.vatIncluded,
    rulesOverride: base.rulesOverride,
    freeTokens: String(base.freeTokens),
    allowCreditByAdmin: base.allowCreditByAdmin,
  }
}

const vend = reactive(emptyVendUi())

const orphanGroupOption = computed(() => {
  const id = form.complexGroupId
  if (!id) return null
  if (complexGroups.value.some((g) => g.id === id)) return null
  return id
})

const orphanElectricityTariff = computed(() => {
  const id = form.electricityTariffId
  if (!id || id === '__none__') return null
  if (electricityTariffs.value.some((t) => t.id === id)) return null
  return id
})

const orphanWaterTariff = computed(() => {
  const id = form.waterTariffId
  if (!id || id === '__none__') return null
  if (waterTariffs.value.some((t) => t.id === id)) return null
  return id
})

function str(value) {
  return value == null ? '' : String(value)
}

function applyCustomerVend(detail) {
  const draft = vendDraftFromCustomParameters(detail?.customparameters)
  Object.assign(customerVend, {
    optionsOverride: false,
    minElectricity: Number(draft.minElectricity) || 0,
    minWater: Number(draft.minWater) || 0,
    blockCreditTokenAsDebt: draft.blockCreditTokenAsDebt === true,
    vatIncluded: draft.vatIncluded === true,
    rulesOverride: false,
    freeTokens: Number(draft.freeTokens) || 0,
    allowCreditByAdmin: draft.allowCreditByAdmin === true,
  })
}

function applyVendFromApi(apiVend) {
  const live = apiVend || emptyComplexVend()
  vend.optionsOverride = live.optionsOverride === true
  vend.rulesOverride = live.rulesOverride === true
  vend.minElectricity = String(live.minElectricity ?? customerVend.minElectricity)
  vend.minWater = String(live.minWater ?? customerVend.minWater)
  vend.blockCreditTokenAsDebt = live.blockCreditTokenAsDebt === true
  vend.vatIncluded = live.vatIncluded === true
  vend.freeTokens = String(live.freeTokens ?? 0)
  vend.allowCreditByAdmin = live.allowCreditByAdmin === true
}

function syncVendToCustomerSide(side) {
  if (side === 'options' || side === 'both') {
    vend.minElectricity = String(customerVend.minElectricity)
    vend.minWater = String(customerVend.minWater)
    vend.blockCreditTokenAsDebt = customerVend.blockCreditTokenAsDebt
    vend.vatIncluded = customerVend.vatIncluded
  }
  if (side === 'rules' || side === 'both') {
    vend.freeTokens = String(customerVend.freeTokens)
    vend.allowCreditByAdmin = customerVend.allowCreditByAdmin
  }
}

function onOptionsOverrideChange() {
  if (!vend.optionsOverride) syncVendToCustomerSide('options')
}

function onRulesOverrideChange() {
  if (!vend.rulesOverride) syncVendToCustomerSide('rules')
}

function applyPaymentProfiles(customer) {
  const { drafts } = draftsFromDetail(customer)
  paymentProfileOptions.value = drafts.map((draft, index) => ({
    value: index,
    label: profileOptionLabel(draft, index),
  }))
}

function applyDetail(detail) {
  form.description = str(detail.description)
  form.bankingProfileNo = String(detail.bankingProfileNo ?? -1)
  form.electricityTariffId = detail.electricityTariffId ? String(detail.electricityTariffId) : '__none__'
  form.waterTariffId = detail.waterTariffId ? String(detail.waterTariffId) : '__none__'
  form.complexGroupId = detail.parentId ? String(detail.parentId) : ''
  form.email = str(detail.email)
  form.mobile = str(detail.mobile)
  form.home = str(detail.home)
  form.work = str(detail.work)
  form.title = String(detail.title ?? 0)
  form.identitynumber = str(detail.identitynumber)
  form.firstname = str(detail.firstname)
  form.surname = str(detail.surname)
  form.street = str(detail.street)
  form.suburb = str(detail.suburb)
  form.city = str(detail.city)
  form.province = str(detail.province)
  form.postalCode = str(detail.postalCode)
  form.latitude = String(detail.latitude ?? 0)
  form.longitude = String(detail.longitude ?? 0)
  form.notes = str(detail.notes)
  groupName.value =
    groupLabelById.value[form.complexGroupId] ||
    complexGroups.value.find((g) => g.id === form.complexGroupId)?.description ||
    ''
  const normalized = normalizeSurchargeIds(detail.surchargeIds)
  surchargeIds.value = normalized.display
  highlightedSurchargeId.value = null
  applyVendFromApi(detail.vend)
}

function resetForm() {
  Object.assign(form, emptyForm())
  if (props.complexGroupId) form.complexGroupId = String(props.complexGroupId)
  Object.assign(vend, emptyVendUi())
  Object.assign(customerVend, emptyComplexVend())
  surchargeIds.value = isEdit.value ? [] : [DEFAULT_COMPLEX_SURCHARGE_ID]
  highlightedSurchargeId.value = null
  formError.value = ''
  activeTab.value = 'main'
  groupName.value = ''
}

async function loadGroups() {
  if (!props.customerId) {
    complexGroups.value = []
    return
  }
  try {
    complexGroups.value = await fetchAllAdminComplexGroups(props.customerId)
    const map = {}
    for (const group of complexGroups.value) {
      map[group.id] = group.description || group.id
    }
    groupLabelById.value = map
  } catch (error) {
    console.error('loadGroups', error)
    complexGroups.value = []
  }
}

async function loadTariffs() {
  try {
    const [electricity, water] = await Promise.all([
      fetchAllAdminTariffsByUtility(0),
      fetchAllAdminTariffsByUtility(1),
    ])
    electricityTariffs.value = electricity
    waterTariffs.value = water
  } catch (error) {
    console.error('loadTariffs', error)
    electricityTariffs.value = []
    waterTariffs.value = []
  }
}

async function loadCatalog() {
  try {
    catalog.value = await fetchAllAdminSurcharges()
  } catch (error) {
    console.error('loadCatalog', error)
    catalog.value = []
  }
}

async function loadCustomerContext() {
  if (!props.customerId) return
  try {
    const customer = await getAdminCustomer(props.customerId)
    applyCustomerVend(customer)
    applyPaymentProfiles(customer)
    if (!isEdit.value) syncVendToCustomerSide('both')
  } catch (error) {
    console.error('loadCustomerContext', error)
  }
}

async function loadDetail() {
  if (!isEdit.value || !props.customerId || !props.complexId) {
    resetForm()
    await loadCustomerContext()
    return
  }
  loadingDetail.value = true
  formError.value = ''
  try {
    await loadCustomerContext()
    const detail = await getAdminComplex(props.customerId, props.complexId)
    applyDetail(detail)
  } catch (error) {
    console.error('loadDetail', error)
    formError.value = vendeaseErrorMessage(error)
  } finally {
    loadingDetail.value = false
  }
}

function onLeviesSelect(node) {
  if (node?.surchargeId == null) return
  highlightedSurchargeId.value = node.surchargeId
}

function onPickerSelect(id) {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0) return
  if (surchargeIds.value.includes(n)) return
  if (!canAddSurcharge(surchargeIds.value)) {
    formError.value = `A maximum of ${MAX_COMPLEX_SURCHARGES} surcharges can be added`
    activeTab.value = 'levies'
    return
  }
  surchargeIds.value = [...surchargeIds.value, n]
  highlightedSurchargeId.value = n
}

function removeHighlighted() {
  if (highlightedSurchargeId.value == null) return
  surchargeIds.value = surchargeIds.value.filter((id) => id !== highlightedSurchargeId.value)
  highlightedSurchargeId.value = null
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
  const electricity =
    !form.electricityTariffId || form.electricityTariffId === '__none__'
      ? -1
      : form.electricityTariffId
  const water =
    !form.waterTariffId || form.waterTariffId === '__none__'
      ? -1
      : form.waterTariffId

  const freeTokens = Number(vend.freeTokens)
  if (![0, 1, 2].includes(freeTokens)) {
    activeTab.value = 'vend'
    return { ok: false, error: 'Free tokens must be Not allowed, Unlimited, or Limited to system preset' }
  }

  const minElectricity = Number(vend.minElectricity)
  const minWater = Number(vend.minWater)
  if (!Number.isFinite(minElectricity) || !Number.isFinite(minWater)) {
    activeTab.value = 'vend'
    return { ok: false, error: 'Minimum purchase values must be numbers' }
  }

  const { save } = normalizeSurchargeIds(surchargeIds.value)

  const payload = {
    description: toNullableString(form.description),
    firstname: toNullableString(form.firstname),
    surname: toNullableString(form.surname),
    identitynumber: toNullableString(form.identitynumber),
    title: Number(form.title) || 0,
    email: toNullableString(form.email),
    mobile: toNullableString(form.mobile),
    home: toNullableString(form.home),
    work: toNullableString(form.work),
    street: toNullableString(form.street),
    suburb: toNullableString(form.suburb),
    city: toNullableString(form.city),
    province: toNullableString(form.province),
    postalCode: toNullableString(form.postalCode),
    notes: toNullableString(form.notes),
    latitude: toNumberOrZero(form.latitude),
    longitude: toNumberOrZero(form.longitude),
    bankingProfileNo: Number(form.bankingProfileNo),
    electricityTariffId: electricity,
    waterTariffId: water,
    vend: {
      optionsOverride: vend.optionsOverride === true,
      minElectricity,
      minWater,
      blockCreditTokenAsDebt: vend.blockCreditTokenAsDebt === true,
      vatIncluded: vend.vatIncluded === true,
      rulesOverride: vend.rulesOverride === true,
      freeTokens,
      allowCreditByAdmin: vend.allowCreditByAdmin === true,
    },
    surchargeIds: save,
  }

  return { ok: true, payload }
}

async function submit() {
  if (readOnly.value) return
  formError.value = ''
  if (!props.canWrite) {
    formError.value = 'Missing customers:write permission'
    return
  }
  if (!props.customerId) {
    formError.value = 'Customer is required'
    return
  }
  if (!isEdit.value && !form.complexGroupId) {
    formError.value = 'Complex group is required'
    activeTab.value = 'main'
    return
  }

  const built = buildPayload()
  if (!built.ok) {
    formError.value = built.error
    return
  }

  saving.value = true
  try {
    const saved = isEdit.value
      ? await updateAdminComplex(props.customerId, props.complexId, built.payload)
      : await createAdminComplex(props.customerId, form.complexGroupId, built.payload)
    emit('saved', saved)
    close()
  } catch (error) {
    console.error('submit complex', error)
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
    loadingDetail.value = true
    try {
      await Promise.all([loadGroups(), loadTariffs(), loadCatalog()])
      await loadDetail()
    } finally {
      loadingDetail.value = false
    }
  },
)
</script>
