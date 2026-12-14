<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <DialogContent class="max-w-4xl w-[calc(100vw-1.5rem)] sm:w-full p-0 gap-0 overflow-hidden flex flex-col max-h-[min(90dvh,900px)]">
      <div class="px-6 pt-6 pb-0 flex-shrink-0">
        <DialogHeader class="space-y-1 pr-8">
          <DialogTitle class="text-xl">{{ isEdit ? 'Edit installation' : 'New installation' }}</DialogTitle>
          <DialogDescription class="text-sm text-gray-500">
            Main settings for this meter installation
          </DialogDescription>
        </DialogHeader>
        <div class="mt-4 flex gap-6 border-b border-gray-200 overflow-x-auto">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="pb-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap"
            :class="activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <div v-if="loadingDetail" class="px-6 py-12 text-center text-sm text-gray-500 flex-1">
        Loading installation…
      </div>

      <form v-else class="flex flex-col flex-1 min-h-0" @submit.prevent="submit">
        <div class="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
          <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label>Complex</Label>
              <select
                v-model="complexId"
                class="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                :disabled="readOnly || isEdit"
                @change="refreshPreset"
              >
                <option value="">Select a complex</option>
                <option v-for="complex in complexes" :key="complex.id" :value="complex.id">
                  {{ complex.description || complex.id }}
                </option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>Meter number</Label>
              <div class="flex gap-2">
                <Input v-model="meterQuery" :disabled="readOnly" placeholder="Meter number" @input="onMeterTyping" />
                <Button type="button" variant="outline" :disabled="readOnly || finding" @click="findMeter">
                  {{ finding ? 'Finding…' : 'Find' }}
                </Button>
              </div>
              <p v-if="meterHint" class="text-xs text-gray-500">{{ meterHint }}</p>
              <p v-if="meterMessage" class="text-sm" :class="meterOk ? 'text-green-700' : 'text-red-600'">
                {{ meterMessage }}
              </p>
            </div>
          </section>

          <section v-if="meter" class="rounded-xl border p-4 text-sm" :class="meter.utilityType === 1 ? 'border-sky-200 bg-sky-50' : 'border-emerald-200 bg-emerald-50'">
            <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
              <p><span class="text-gray-500">Number</span><br>{{ meter.meterNumber || '—' }}</p>
              <p><span class="text-gray-500">Encryption</span><br>{{ label(ENCRYPTION, meter.meterEncryptionDeviceType) }}</p>
              <p><span class="text-gray-500">Protocol</span><br>{{ label(PROTOCOL, meter.deviceProtocolType) }}</p>
              <p><span class="text-gray-500">Utility</span><br>{{ utilityLabel(meter.utilityType) }}</p>
              <p><span class="text-gray-500">Warranty</span><br>{{ label(WARRANTY, meter.meterWarrantyState) }}</p>
              <p><span class="text-gray-500">Status</span><br>{{ meterStatusLabel(meter.meterStatus) }}</p>
              <p><span class="text-gray-500">Supplier group</span><br>{{ meter.supplyGroupCode || '—' }}</p>
              <p><span class="text-gray-500">Key revision</span><br>{{ show(meter.keyRevisionNumber) }}</p>
              <p><span class="text-gray-500">Algorithm</span><br>{{ show(meter.encryptionAlgorithm) }}</p>
              <p><span class="text-gray-500">Tariff index</span><br>{{ show(meter.tariffIndex) }}</p>
              <p><span class="text-gray-500">{{ powerLabel(meter.utilityType) }}</span><br>{{ show(meter.maximumPower) }}</p>
              <p><span class="text-gray-500">Date uploaded</span><br>{{ formatWhen(meter.dateUploaded) }}</p>
              <p><span class="text-gray-500">Last key change</span><br>{{ formatWhen(meter.lastKeyChange) }}</p>
            </div>
          </section>

          <section v-if="meter" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-1.5 md:col-span-2 text-sm text-gray-600">
              <p>Customer: {{ customerName || '—' }}</p>
              <p>Complex: {{ selectedComplexName }}</p>
              <p>Preset tariff: {{ presetTariffName }}</p>
            </div>
            <div class="space-y-1.5">
              <Label>Installation {{ utilityLabel(meter.utilityType) }} tariff</Label>
              <select v-model="installationTariffId" class="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" :disabled="readOnly">
                <option :value="LOCATION_TARIFF">Use location specific tariff</option>
                <option v-for="tariff in tariffs" :key="tariff.id" :value="tariff.id">
                  {{ tariff.description || tariff.id }}
                </option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>Free units</Label>
              <select v-model.number="monthlyFreeUnitsSource" class="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" :disabled="readOnly">
                <option :value="0">Free units from tariff (if set)</option>
                <option :value="1">Free units from this installation</option>
                <option :value="-1">None</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>Overriding free {{ utilityLabel(meter.utilityType).toLowerCase() }} units</Label>
              <Input v-model.number="monthlyFreeUnits" type="number" min="0" step="any" placeholder="0" :disabled="readOnly" />
            </div>
            <div class="space-y-1.5">
              <label class="flex items-center gap-2 text-sm text-gray-700 h-10">
                <input v-model="blocked" type="checkbox" class="h-4 w-4" :disabled="readOnly" />
                Block for credit vending
              </label>
              <Input v-model="blockReason" maxlength="255" placeholder="Block reason" :disabled="readOnly || !blocked" />
            </div>
          </section>

          <template v-if="activeTab === 'residence'">
            <div class="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" :disabled="readOnly" @click="copyFrom('customer')">
                Copy customer contact
              </Button>
              <Button type="button" variant="outline" size="sm" :disabled="readOnly || !complexId" @click="copyFrom('complex')">
                Copy complex contact
              </Button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div class="space-y-1.5">
                <Label>Title</Label>
                <select v-model.number="form.title" class="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" :disabled="readOnly">
                  <option v-for="option in TITLE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <Label>First name</Label>
                <Input v-model="form.firstname" maxlength="50" placeholder="First name" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Surname</Label>
                <Input v-model="form.surname" maxlength="50" placeholder="Surname" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Identity number</Label>
                <Input v-model="form.identitynumber" maxlength="50" placeholder="ID number" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <Label>Email</Label>
                <Input v-model="form.emailaddress" maxlength="1024" placeholder="Email" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Mobile</Label>
                <Input v-model="form.contactnumber0" maxlength="15" placeholder="Mobile" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Home</Label>
                <Input v-model="form.contactnumber1" maxlength="15" placeholder="Home" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Work</Label>
                <Input v-model="form.contactnumber2" maxlength="15" placeholder="Work" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <Label>Street</Label>
                <Input v-model="form.address0" maxlength="50" placeholder="Street address" :disabled="readOnly" />
              </div>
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
                <Input v-model.number="form.latitude" type="number" step="any" placeholder="0" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Longitude</Label>
                <Input v-model.number="form.longitude" type="number" step="any" placeholder="0" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5">
                <Label>Debt repayment %</Label>
                <Input v-model.number="form.debtrepaymentpercentage" type="number" min="0" max="100" step="any" placeholder="15" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5 md:col-span-3">
                <Label>Notes</Label>
                <textarea v-model="form.notes" maxlength="1024" rows="3" placeholder="Internal notes" class="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground" :disabled="readOnly" />
              </div>
            </div>
          </template>

          <template v-else-if="activeTab === 'installation'">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="space-y-1.5">
                <Label>Installation date</Label>
                <Input v-model="installationDate" type="date" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <Label>Installer notes</Label>
                <textarea v-model="installerNotes" maxlength="512" rows="3" placeholder="Installer notes" class="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground" :disabled="readOnly" />
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <Label>Journal remarks</Label>
                <Input v-model="journalRemarks" maxlength="255" :disabled="readOnly" placeholder="Saved only when the meter number changes" />
              </div>
            </div>
          </template>

          <template v-else-if="activeTab === 'vend'">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section class="space-y-3">
                <label class="flex items-center gap-2 text-sm">
                  <input v-model="vend.optionsOverride" type="checkbox" class="h-4 w-4" :disabled="readOnly" />
                  Override customer &amp; complex
                </label>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1.5">
                    <Label>Min electricity</Label>
                    <Input v-model="vend.minElectricity" type="number" step="any" placeholder="0" :disabled="readOnly || !vend.optionsOverride" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Min water</Label>
                    <Input v-model="vend.minWater" type="number" step="any" placeholder="0" :disabled="readOnly || !vend.optionsOverride" />
                  </div>
                </div>
                <label class="flex items-center gap-2 text-sm">
                  <input v-model="vend.vatIncluded" type="checkbox" class="h-4 w-4" :disabled="readOnly || !vend.optionsOverride" />
                  VAT included
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input v-model="vend.blockCreditTokenAsDebt" type="checkbox" class="h-4 w-4" :disabled="readOnly || !vend.optionsOverride" />
                  Block credit token as debt
                </label>
              </section>
              <section class="space-y-3">
                <label class="flex items-center gap-2 text-sm">
                  <input v-model="vend.rulesOverride" type="checkbox" class="h-4 w-4" :disabled="readOnly" />
                  Override rules
                </label>
                <div class="space-y-1.5">
                  <Label>Free tokens</Label>
                  <select v-model.number="vend.freeTokens" class="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" :disabled="readOnly || !vend.rulesOverride">
                    <option v-for="option in FREE_TOKEN_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
                  </select>
                </div>
                <label class="flex items-center gap-2 text-sm">
                  <input v-model="vend.allowCreditByAdmin" type="checkbox" class="h-4 w-4" :disabled="readOnly || !vend.rulesOverride" />
                  Allow credit by admin
                </label>
              </section>
            </div>
          </template>

          <template v-else-if="activeTab === 'levies'">
            <label class="flex items-center gap-2 text-sm">
              <input v-model="overrideParentSurcharges" type="checkbox" class="h-4 w-4" :disabled="readOnly" />
              Override complex settings
            </label>
            <div class="flex gap-2">
              <Button type="button" variant="outline" size="sm" :disabled="readOnly || !overrideParentSurcharges" @click="pickerOpen = true">
                Add
              </Button>
              <Button type="button" variant="outline" size="sm" :disabled="readOnly || highlightedSurchargeId == null" @click="removeHighlighted">
                Remove
              </Button>
            </div>
            <SurchargeTree :nodes="levyTree" @select="onLevySelect" />
          </template>
        </div>

        <div class="px-6 pb-2">
          <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
        </div>
        <DialogFooter class="flex-shrink-0 gap-2 px-6 py-4 border-t bg-white">
          <Button type="button" variant="outline" :disabled="saving" @click="close">Cancel</Button>
          <Button v-if="!readOnly" type="submit" class="bg-blue-600 hover:bg-blue-700" :disabled="saving || !canWrite">
            {{ saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create installation' }}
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
import { TITLE_OPTIONS } from '~/services/customer/customer-enums'
import { FREE_TOKEN_OPTIONS } from '~/services/customer/complex'
import { getAdminCustomer } from '~/services/customer/admin'
import { getAdminComplex, listAdminCustomerComplexes } from '~/services/customer/complex'
import { vendeaseErrorMessage } from '~/services/customer/admin'
import { fetchAllAdminTariffsByUtility } from '~/services/tariffs/admin'
import { buildSurchargeTree, canAddSurcharge, fetchAllAdminSurcharges } from '~/services/surcharge/catalog'
import { MAX_COMPLEX_SURCHARGES } from '~/services/customer/complex'
import {
  LOCATION_TARIFF,
  createInstallation,
  emptyInstallationVend,
  findStockMeter,
  getInstallation,
  meterStatusLabel,
  powerLabel,
  updateInstallation,
  utilityLabel,
} from '~/services/installations/editor'

const ENCRYPTION = { 0: 'STS Type', 1: 'JFJ Device' }
const PROTOCOL = { 0: 'None', 1: 'Laison', 2: 'Stron', 3: 'Riecktron', 4: 'VeryCo' }
const WARRANTY = { 0: 'Unknown', 1: 'Under warranty', 2: 'Out of warranty' }

const props = defineProps({
  open: { type: Boolean, default: false },
  customerId: { type: String, default: '' },
  installationId: { type: String, default: '' },
  mode: { type: String, default: 'create' },
  canWrite: { type: Boolean, default: false },
})

const emit = defineEmits(['update:open', 'saved', 'forbidden'])

const tabs = [
  { id: 'residence', label: 'Residence' },
  { id: 'installation', label: 'Installation' },
  { id: 'vend', label: 'Vend' },
  { id: 'levies', label: 'Levies' },
]

const activeTab = ref('residence')
const loadingDetail = ref(false)
const saving = ref(false)
const finding = ref(false)
const formError = ref('')
const complexes = ref([])
const complexId = ref('')
const customerName = ref('')
const customerContact = ref(null)
const complexContact = ref(null)
const presetTariffName = ref('—')
const tariffs = ref([])
const meter = ref(null)
const meterQuery = ref('')
const meterHint = ref('')
const meterMessage = ref('')
const meterOk = ref(false)
const originalMeter = ref('')
const installationTariffId = ref(LOCATION_TARIFF)
const monthlyFreeUnitsSource = ref(0)
const monthlyFreeUnits = ref(0)
const blocked = ref(false)
const blockReason = ref('')
const installationDate = ref('')
const installerNotes = ref('')
const journalRemarks = ref('')
const vend = reactive(emptyInstallationVend())
const overrideParentSurcharges = ref(false)
const surchargeIds = ref([])
const catalog = ref([])
const highlightedSurchargeId = ref(null)
const pickerOpen = ref(false)

const form = reactive({
  title: 0,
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
  latitude: 0,
  longitude: 0,
  debtrepaymentpercentage: 15,
  notes: '',
})

const isEdit = computed(() => props.mode === 'edit')
const readOnly = computed(() => !props.canWrite)
const selectedComplexName = computed(() => {
  const row = complexes.value.find((item) => item.id === complexId.value)
  return row?.description || complexId.value || '—'
})
const levyTree = computed(() => buildSurchargeTree(surchargeIds.value, catalog.value, highlightedSurchargeId.value))

function label(map, value) {
  if (value == null || value === '') return '—'
  return map[value] ?? String(value)
}
function show(value) {
  return value == null || value === '' ? '—' : String(value)
}
function formatWhen(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}
function blank(value) {
  return value == null ? '' : String(value)
}
function todayYmd() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
function onMeterTyping() {
  const digits = meterQuery.value.replace(/\D/g, '')
  meterHint.value = digits ? `${digits.length} Numbers entered` : ''
  meterMessage.value = ''
  meterOk.value = false
}

function resetForm() {
  activeTab.value = 'residence'
  formError.value = ''
  complexId.value = ''
  meter.value = null
  meterQuery.value = ''
  meterHint.value = ''
  meterMessage.value = ''
  meterOk.value = false
  originalMeter.value = ''
  installationTariffId.value = LOCATION_TARIFF
  monthlyFreeUnitsSource.value = 0
  monthlyFreeUnits.value = 0
  blocked.value = false
  blockReason.value = ''
  installationDate.value = todayYmd()
  installerNotes.value = ''
  journalRemarks.value = ''
  Object.assign(vend, emptyInstallationVend())
  overrideParentSurcharges.value = false
  surchargeIds.value = []
  highlightedSurchargeId.value = null
  Object.assign(form, {
    title: 0,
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
    latitude: 0,
    longitude: 0,
    debtrepaymentpercentage: 15,
    notes: '',
  })
}

function applyContact(source) {
  if (!source) return
  form.firstname = blank(source.firstname)
  form.surname = blank(source.surname)
  form.identitynumber = blank(source.identitynumber)
  form.emailaddress = blank(source.emailaddress ?? source.email)
  form.contactnumber0 = blank(source.contactnumber0 ?? source.mobile)
  form.contactnumber1 = blank(source.contactnumber1 ?? source.home)
  form.contactnumber2 = blank(source.contactnumber2 ?? source.work)
  form.address0 = blank(source.address0 ?? source.street)
  form.address1 = blank(source.address1 ?? source.suburb)
  form.address2 = blank(source.address2 ?? source.city)
  form.address3 = blank(source.address3 ?? source.province)
  form.address4 = blank(source.address4 ?? source.postalCode)
  form.title = Number(source.title ?? 0) || 0
}

function copyFrom(which) {
  applyContact(which === 'customer' ? customerContact.value : complexContact.value)
}

async function loadComplexes() {
  if (!props.customerId) {
    complexes.value = []
    return
  }
  const all = []
  let page = 1
  let total = Infinity
  while ((page - 1) * 100 < total && page <= 20) {
    const batch = await listAdminCustomerComplexes(props.customerId, { page, limit: 100 })
    all.push(...batch.items)
    total = batch.total
    if (!batch.items.length) break
    page += 1
  }
  complexes.value = all
}

async function loadTariffs(utility) {
  if (utility !== 0 && utility !== 1 && utility !== 2) {
    tariffs.value = []
    return
  }
  tariffs.value = await fetchAllAdminTariffsByUtility(utility)
}

async function refreshPreset() {
  presetTariffName.value = '—'
  complexContact.value = null
  if (!props.customerId || !complexId.value || !meter.value) return
  try {
    const detail = await getAdminComplex(props.customerId, complexId.value)
    complexContact.value = detail
    const utility = meter.value.utilityType
    const tariffId = utility === 1 ? detail.waterTariffId : utility === 0 ? detail.electricityTariffId : null
    if (!tariffId) {
      presetTariffName.value = 'Use location specific tariff'
      return
    }
    const match = tariffs.value.find((item) => item.id === tariffId)
    presetTariffName.value = match?.description || 'Use location specific tariff'
  } catch (error) {
    console.error('refreshPreset', error)
  }
}

async function findMeter() {
  finding.value = true
  meterMessage.value = ''
  try {
    const found = await findStockMeter(meterQuery.value)
    meterOk.value = found.ok
    meterMessage.value = found.ok ? 'Meter Number is Ok' : found.message
    if (!found.ok) return
    meter.value = found.meter
    installationTariffId.value = LOCATION_TARIFF
    await loadTariffs(found.meter.utilityType)
    await refreshPreset()
  } finally {
    finding.value = false
  }
}

function applyDetail(detail) {
  complexId.value = detail.parentId || ''
  originalMeter.value = detail.meternumber || ''
  meterQuery.value = detail.meternumber || ''
  meter.value = detail.meter
  meterOk.value = Boolean(detail.meter)
  meterMessage.value = detail.meter ? 'Meter Number is Ok' : ''
  installationTariffId.value = detail.installationTariffId || LOCATION_TARIFF
  monthlyFreeUnitsSource.value = detail.monthlyfreeunitssource ?? 0
  monthlyFreeUnits.value = detail.monthlyfreeunits ?? 0
  blocked.value = Boolean(detail.blocked)
  blockReason.value = blank(detail.blockreason)
  installationDate.value = detail.meterinstallationdate
    ? String(detail.meterinstallationdate).slice(0, 10)
    : todayYmd()
  installerNotes.value = blank(detail.meterinstallationnotes)
  overrideParentSurcharges.value = Boolean(detail.overrideparentsurcharges)
  surchargeIds.value = Array.isArray(detail.surchargeIds) ? [...detail.surchargeIds] : []
  Object.assign(vend, detail.vend || emptyInstallationVend())
  vend.minElectricity = String(vend.minElectricity ?? 0)
  vend.minWater = String(vend.minWater ?? 0)
  applyContact(detail)
  form.latitude = detail.latitude ?? 0
  form.longitude = detail.longitude ?? 0
  form.debtrepaymentpercentage = detail.debtrepaymentpercentage ?? 15
  form.notes = blank(detail.notes)
}

async function loadOpen() {
  resetForm()
  if (!props.open || !props.customerId) return
  loadingDetail.value = true
  try {
    const customer = await getAdminCustomer(props.customerId)
    customerName.value = customer.description || ''
    customerContact.value = customer
    await loadComplexes()
    catalog.value = await fetchAllAdminSurcharges().catch(() => [])
    if (isEdit.value && props.installationId) {
      const detail = await getInstallation(props.installationId)
      applyDetail(detail)
      if (detail.meter?.utilityType != null) await loadTariffs(detail.meter.utilityType)
      await refreshPreset()
    }
  } catch (error) {
    console.error('loadOpen', error)
    formError.value = vendeaseErrorMessage(error)
  } finally {
    loadingDetail.value = false
  }
}

function onLevySelect(node) {
  if (node?.surchargeId == null) return
  highlightedSurchargeId.value = node.surchargeId
}

function onPickerSelect(id) {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || surchargeIds.value.includes(n)) return
  if (!canAddSurcharge(surchargeIds.value)) {
    formError.value = `A maximum of ${MAX_COMPLEX_SURCHARGES} surcharges can be added`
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

function nullable(value) {
  const text = String(value ?? '').trim()
  return text === '' ? null : text
}

async function submit() {
  formError.value = ''
  if (!props.canWrite) {
    formError.value = 'Missing installations:write permission'
    return
  }
  if (!isEdit.value && !complexId.value) {
    formError.value = 'Select a complex'
    return
  }
  if (!meter.value?.meterNumber) {
    formError.value = 'Select a meter from stock'
    return
  }
  const minElectricity = Number(vend.minElectricity)
  const minWater = Number(vend.minWater)
  if (!Number.isFinite(minElectricity) || !Number.isFinite(minWater)) {
    formError.value = 'Vend minimums must be numbers'
    return
  }
  const body = {
    firstname: nullable(form.firstname),
    surname: nullable(form.surname),
    identitynumber: nullable(form.identitynumber),
    emailaddress: nullable(form.emailaddress),
    contactnumber0: nullable(form.contactnumber0),
    contactnumber1: nullable(form.contactnumber1),
    contactnumber2: nullable(form.contactnumber2),
    address0: nullable(form.address0),
    address1: nullable(form.address1),
    address2: nullable(form.address2),
    address3: nullable(form.address3),
    address4: nullable(form.address4),
    title: Number(form.title) || 0,
    latitude: Number(form.latitude) || 0,
    longitude: Number(form.longitude) || 0,
    debtRepaymentPercentage: Number(form.debtrepaymentpercentage),
    notes: nullable(form.notes),
    installationDate: installationDate.value ? new Date(installationDate.value).toISOString() : null,
    installerNotes: nullable(installerNotes.value),
    meterNumber: meter.value.meterNumber,
    installationTariffId: installationTariffId.value === LOCATION_TARIFF ? null : installationTariffId.value,
    monthlyFreeUnitsSource: Number(monthlyFreeUnitsSource.value),
    monthlyFreeUnits: Number(monthlyFreeUnits.value) || 0,
    blocked: blocked.value,
    blockreason: nullable(blockReason.value),
    vend: {
      optionsOverride: Boolean(vend.optionsOverride),
      minElectricity,
      minWater,
      blockCreditTokenAsDebt: Boolean(vend.blockCreditTokenAsDebt),
      vatIncluded: Boolean(vend.vatIncluded),
      rulesOverride: Boolean(vend.rulesOverride),
      freeTokens: Number(vend.freeTokens) || 0,
      allowCreditByAdmin: Boolean(vend.allowCreditByAdmin),
    },
    overrideParentSurcharges: overrideParentSurcharges.value,
    surchargeIds: [...surchargeIds.value],
  }
  if (!isEdit.value) body.complex = complexId.value
  const nextMeter = meter.value.meterNumber
  if (journalRemarks.value.trim() && nextMeter !== originalMeter.value) {
    body.journalRemarks = journalRemarks.value.trim()
  }
  saving.value = true
  try {
    if (isEdit.value) await updateInstallation(props.installationId, body)
    else await createInstallation(body)
    emit('saved')
    close()
  } catch (error) {
    const status = error?.statusCode ?? error?.status ?? error?.response?.status
    if (status === 403) {
      emit('forbidden')
      formError.value = 'Missing installations:write permission'
      return
    }
    formError.value = vendeaseErrorMessage(error)
  } finally {
    saving.value = false
  }
}

watch(() => props.open, (open) => {
  if (open) loadOpen()
})
</script>
