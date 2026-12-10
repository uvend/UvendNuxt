<template>
  <div class="space-y-6">
    <div class="text-center">
      <h2 class="text-3xl font-bold text-gray-900">Meter & Unit Details</h2>
      <p class="mt-2 text-sm text-gray-600">Add your utility meters and tenant information</p>
    </div>

    <p v-if="loading" class="text-sm text-gray-600">Loading meters…</p>
    <p v-if="loadError" class="text-sm text-red-600">{{ loadError }}</p>
    <p v-if="errors.meters" class="text-sm text-red-500 flex items-center gap-1">
      <AlertCircle class="h-4 w-4" />
      {{ errors.meters }}
    </p>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- Existing Meters List -->
      <div v-if="meters.length > 0" class="space-y-4">
        <div v-for="(meter, index) in meters" :key="index" class="p-6 border rounded-lg space-y-6 bg-white shadow-sm">
          <div class="flex justify-between items-center border-b pb-4">
            <h3 class="text-lg font-semibold">Meter {{ index + 1 }}</h3>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              @click="removeMeter(index)"
            >
              <XIcon class="h-4 w-4" />
            </Button>
          </div>

          <!-- Meter Information -->
          <div class="space-y-6">
            <h4 class="font-medium text-gray-700">Meter Information</h4>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label :for="'meterNumber-' + index">Meter Number</Label>
                <Input
                  :id="'meterNumber-' + index"
                  v-model="meter.meterNumber"
                  type="text"
                  required
                  placeholder="Enter meter number"
                  :class="{ 'border-red-500': errors[`meters.${index}.meterNumber`] }"
                  @input="handleDataChange"
                />
                <span v-if="errors[`meters.${index}.meterNumber`]" class="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle class="h-4 w-4" />
                  {{ errors[`meters.${index}.meterNumber`] }}
                </span>
              </div>

              <div class="space-y-2">
                <Label :for="'utilityType-' + index">Utility Type</Label>
                <Select
                  v-model="meter.utilityType"
                  :class="{ 'border-red-500': errors[`meters.${index}.utilityType`] }"
                  @update:model-value="handleDataChange"
                >
                  <SelectTrigger :id="'utilityType-' + index">
                    <SelectValue placeholder="Select utility type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="electricity">Electricity</SelectItem>
                    <SelectItem value="water">Water</SelectItem>
                    <SelectItem value="gas">Gas</SelectItem>
                  </SelectContent>
                </Select>
                <span v-if="errors[`meters.${index}.utilityType`]" class="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle class="h-4 w-4" />
                  {{ errors[`meters.${index}.utilityType`] }}
                </span>
              </div>
            </div>

            <div class="space-y-2">
              <Label :for="'location-' + index">Meter Location</Label>
              <Input
                :id="'location-' + index"
                v-model="meter.location"
                type="text"
                required
                placeholder="e.g., Main Building Basement, Unit 101"
                :class="{ 'border-red-500': errors[`meters.${index}.location`] }"
                @input="handleDataChange"
              />
              <span v-if="errors[`meters.${index}.location`]" class="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle class="h-4 w-4" />
                {{ errors[`meters.${index}.location`] }}
              </span>
            </div>

            <div class="flex items-center space-x-2">
              <Checkbox
                :id="'isActive-' + index"
                v-model="meter.isActive"
                @update:checked="handleDataChange"
              />
              <Label :for="'isActive-' + index">Meter is currently active</Label>
            </div>

            <div v-if="meter.tenantFromAccount" class="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <p class="font-medium text-gray-800">Tenant on this meter</p>
              <p v-if="meter.tenantFromAccount.name" class="mt-1">{{ meter.tenantFromAccount.name }}</p>
              <p v-if="meter.tenantFromAccount.email">{{ meter.tenantFromAccount.email }}</p>
            </div>
          </div>

          <!-- Unit Details -->
          <div class="space-y-6 pt-6 border-t">
            <h4 class="font-medium text-gray-700">Unit Details</h4>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <Label :for="'unitNumber-' + index">Unit Number</Label>
                <Input
                  :id="'unitNumber-' + index"
                  v-model="meter.unit.unitNumber"
                  type="text"
                  required
                  placeholder="e.g., Unit 101"
                  :class="{ 'border-red-500': errors[`meters.${index}.unit.unitNumber`] }"
                  @input="handleDataChange"
                />
                <span v-if="errors[`meters.${index}.unit.unitNumber`]" class="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle class="h-4 w-4" />
                  {{ errors[`meters.${index}.unit.unitNumber`] }}
                </span>
              </div>

              <div class="space-y-2">
                <Label :for="'unitType-' + index">Unit Type</Label>
                <Select
                  v-model="meter.unit.unitType"
                  :class="{ 'border-red-500': errors[`meters.${index}.unit.unitType`] }"
                  @update:model-value="handleDataChange"
                >
                  <SelectTrigger :id="'unitType-' + index">
                    <SelectValue placeholder="Select unit type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="residential">Residential</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="industrial">Industrial</SelectItem>
                  </SelectContent>
                </Select>
                <span v-if="errors[`meters.${index}.unit.unitType`]" class="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle class="h-4 w-4" />
                  {{ errors[`meters.${index}.unit.unitType`] }}
                </span>
              </div>
            </div>
          </div>

          <!-- Tenant Information -->
          <div class="space-y-6 pt-6 border-t">
            <div class="flex items-center justify-between">
              <h4 class="font-medium text-gray-700">Tenant Information</h4>
              <div class="flex items-center space-x-2">
                <Checkbox
                  :id="'hasTenant-' + index"
                  v-model="meter.unit.hasTenant"
                  @update:checked="handleDataChange"
                />
                <Label :for="'hasTenant-' + index">Unit has current tenant</Label>
              </div>
            </div>

            <div v-if="meter.unit.hasTenant" class="space-y-4">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="space-y-2">
                  <Label :for="'tenantName-' + index">Tenant Name</Label>
                  <Input
                    :id="'tenantName-' + index"
                    v-model="meter.unit.tenant.name"
                    type="text"
                    required
                    placeholder="Enter tenant's full name"
                    :class="{ 'border-red-500': errors[`meters.${index}.unit.tenant.name`] }"
                    @input="handleDataChange"
                  />
                  <span v-if="errors[`meters.${index}.unit.tenant.name`]" class="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle class="h-4 w-4" />
                    {{ errors[`meters.${index}.unit.tenant.name`] }}
                  </span>
                </div>

                <div class="space-y-2">
                  <Label :for="'tenantPhone-' + index">Phone Number</Label>
                  <Input
                    :id="'tenantPhone-' + index"
                    v-model="meter.unit.tenant.phone"
                    type="tel"
                    required
                    placeholder="Enter tenant's phone number"
                    :class="{ 'border-red-500': errors[`meters.${index}.unit.tenant.phone`] }"
                    @input="handleDataChange"
                  />
                  <span v-if="errors[`meters.${index}.unit.tenant.phone`]" class="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle class="h-4 w-4" />
                    {{ errors[`meters.${index}.unit.tenant.phone`] }}
                  </span>
                </div>
              </div>

              <div class="space-y-2">
                <Label :for="'tenantEmail-' + index">Email Address</Label>
                <Input
                  :id="'tenantEmail-' + index"
                  v-model="meter.unit.tenant.email"
                  type="email"
                  required
                  placeholder="Enter tenant's email address"
                  :class="{ 'border-red-500': errors[`meters.${index}.unit.tenant.email`] }"
                  @input="handleDataChange"
                />
                <span v-if="errors[`meters.${index}.unit.tenant.email`]" class="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle class="h-4 w-4" />
                  {{ errors[`meters.${index}.unit.tenant.email`] }}
                </span>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="space-y-2">
                  <Label :for="'leaseStart-' + index">Lease Start Date</Label>
                  <Input
                    :id="'leaseStart-' + index"
                    v-model="meter.unit.tenant.leaseStart"
                    type="date"
                    required
                    :class="{ 'border-red-500': errors[`meters.${index}.unit.tenant.leaseStart`] }"
                    @input="handleDataChange"
                  />
                  <span v-if="errors[`meters.${index}.unit.tenant.leaseStart`]" class="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle class="h-4 w-4" />
                    {{ errors[`meters.${index}.unit.tenant.leaseStart`] }}
                  </span>
                </div>

                <div class="space-y-2">
                  <Label :for="'leaseEnd-' + index">Lease End Date</Label>
                  <Input
                    :id="'leaseEnd-' + index"
                    v-model="meter.unit.tenant.leaseEnd"
                    type="date"
                    required
                    :class="{ 'border-red-500': errors[`meters.${index}.unit.tenant.leaseEnd`] }"
                    @input="handleDataChange"
                  />
                  <span v-if="errors[`meters.${index}.unit.tenant.leaseEnd`]" class="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle class="h-4 w-4" />
                    {{ errors[`meters.${index}.unit.tenant.leaseEnd`] }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Add New Meter Button -->
      <Button
        type="button"
        variant="outline"
        class="w-full"
        @click="addMeter"
      >
        <PlusIcon class="h-4 w-4 mr-2" />
        Add New Meter & Unit
      </Button>
    </form>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { XIcon, PlusIcon, AlertCircle } from 'lucide-vue-next'
import { fetchMyMeterInventory } from '~/services/customer'
import { getTenantByMeter } from '~/services/installations'
import { getVendeaseAccessToken } from '~/services/auth/session'
import { Label } from '~/components/ui/label'
import { Input } from '~/components/ui/input'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'

const emit = defineEmits(['dataChange'])

const props = defineProps({
  registrationData: {
    type: Object,
    required: true
  }
})

const meters = ref([])
const errors = ref({})
const loading = ref(false)
const loadError = ref('')

const emptyMeter = () => ({
  meterNumber: '',
  utilityType: '',
  location: '',
  isActive: true,
  tenantFromAccount: null,
  unit: {
    unitNumber: '',
    unitType: '',
    hasTenant: false,
    tenant: {
      name: '',
      phone: '',
      email: '',
      leaseStart: '',
      leaseEnd: ''
    }
  }
})

const collectErrors = (list) => {
  const next = {}

  if (!list.length) {
    next.meters = 'At least one meter is required'
  }

  list.forEach((meter, index) => {
    if (!meter.meterNumber) {
      next[`meters.${index}.meterNumber`] = 'Meter number is required'
    }
    if (!meter.utilityType) {
      next[`meters.${index}.utilityType`] = 'Utility type is required'
    }
    if (!meter.location) {
      next[`meters.${index}.location`] = 'Location is required'
    }
    if (!meter.unit?.unitNumber) {
      next[`meters.${index}.unit.unitNumber`] = 'Unit number is required'
    }
    if (!meter.unit?.unitType) {
      next[`meters.${index}.unit.unitType`] = 'Unit type is required'
    }

    if (meter.unit?.hasTenant) {
      if (!meter.unit.tenant?.name) {
        next[`meters.${index}.unit.tenant.name`] = 'Tenant name is required'
      }
      if (!meter.unit.tenant?.phone) {
        next[`meters.${index}.unit.tenant.phone`] = 'Phone number is required'
      }
      if (!meter.unit.tenant?.email) {
        next[`meters.${index}.unit.tenant.email`] = 'Email is required'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(meter.unit.tenant.email)) {
        next[`meters.${index}.unit.tenant.email`] = 'Please enter a valid email address'
      }
      if (!meter.unit.tenant?.leaseStart) {
        next[`meters.${index}.unit.tenant.leaseStart`] = 'Lease start date is required'
      }
      if (!meter.unit.tenant?.leaseEnd) {
        next[`meters.${index}.unit.tenant.leaseEnd`] = 'Lease end date is required'
      }
      if (meter.unit.tenant?.leaseStart && meter.unit.tenant?.leaseEnd &&
          new Date(meter.unit.tenant.leaseStart) > new Date(meter.unit.tenant.leaseEnd)) {
        next[`meters.${index}.unit.tenant.leaseEnd`] = 'Lease end date must be after start date'
      }
    }
  })

  return next
}

// Initialize form data from props if available
watch(() => props.registrationData?.meters, (newValue) => {
  if (newValue && newValue.length > 0) {
    meters.value = newValue.map((meter) => ({ ...emptyMeter(), ...meter, unit: { ...emptyMeter().unit, ...(meter.unit || {}) } }))
  }
}, { immediate: true })

watch(meters, (list) => {
  if (loading.value) return
  errors.value = collectErrors(list)
}, { deep: true })

const ymd = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const utilityValue = (label) => {
  const value = String(label || '').toLowerCase()
  if (value === 'electricity' || value === 'water' || value === 'gas') return value
  return ''
}

const meterFromInventory = (row, tenant) => {
  const address = row.address && row.address !== 'N/A' ? row.address : ''
  const address0 = row.address0 || address
  const location = address0 || (row.complexName && row.complexName !== 'N/A' ? row.complexName : '')
  const name = [tenant?.firstname, tenant?.surname].filter(Boolean).join(' ').trim()
  const email = tenant?.emailaddress || ''
  return {
    ...emptyMeter(),
    meterNumber: row.meterNumber || '',
    utilityType: utilityValue(row.utilityType),
    location,
    isActive: Boolean(row.isActive),
    tenantFromAccount: name || email ? { name, email } : null,
    unit: {
      ...emptyMeter().unit,
      unitNumber: address0 || location,
      unitType: 'residential'
    }
  }
}

const loadExistingMeters = async () => {
  if (meters.value.length > 0 || !getVendeaseAccessToken()) return
  loading.value = true
  loadError.value = ''
  try {
    const today = new Date()
    const start = new Date(today)
    start.setDate(today.getDate() - 90)
    const list = await fetchMyMeterInventory({
      startDate: ymd(start),
      endDate: ymd(today)
    })
    const mapped = await Promise.all((list || []).map(async (row) => {
      if (!row?.meterNumber) return null
      let tenant = null
      try {
        tenant = await getTenantByMeter(row.meterNumber)
      } catch {
        tenant = null
      }
      return meterFromInventory(row, tenant)
    }))
    const next = mapped.filter((meter) => meter && meter.meterNumber)
    if (next.length) {
      meters.value = next
      handleDataChange()
    }
  } catch (error) {
    console.error('loadExistingMeters', error)
    loadError.value = 'Existing meters could not be loaded. You can still add them below.'
  } finally {
    loading.value = false
    if (meters.value.length) {
      errors.value = collectErrors(meters.value)
    }
  }
}

onMounted(loadExistingMeters)

const addMeter = () => {
  meters.value.push(emptyMeter())
  handleDataChange()
}

const removeMeter = (index) => {
  meters.value.splice(index, 1)
  handleDataChange()
}

const handleDataChange = () => {
  // Emit the data to parent
  emit('dataChange', [...meters.value])
}

const validateForm = () => {
  if (loading.value) return false
  errors.value = collectErrors(meters.value)
  return Object.keys(errors.value).length === 0
}

const handleSubmit = () => {
  if (validateForm()) {
    handleDataChange()
    return true
  }
  return false
}

defineExpose({
  validate: validateForm,
  getData: () => meters.value,
  submit: handleSubmit
})
</script> 