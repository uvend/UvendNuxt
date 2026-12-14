import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'
import type { ComplexVend } from '../customer/complex'
import { getMyInstallations } from '../customer/meters'

export type InstallationVend = ComplexVend

export type InstallationMeterPanel = {
  meterNumber: string | null
  meterEncryptionDeviceType: number | null
  deviceProtocolType: number | null
  utilityType: number | null
  meterWarrantyState: number | null
  meterStatus: number | null
  supplyGroupCode: string | null
  keyRevisionNumber: number | null
  encryptionAlgorithm: number | null
  tariffIndex: number | null
  maximumPower: number | null
  dateUploaded: string | null
  lastKeyChange: string | null
}

export type InstallationDetail = {
  id: string
  parentId: string | null
  description: string | null
  firstname: string | null
  surname: string | null
  identitynumber: string | null
  emailaddress: string | null
  contactnumber0: string | null
  contactnumber1: string | null
  contactnumber2: string | null
  address0: string | null
  address1: string | null
  address2: string | null
  address3: string | null
  address4: string | null
  title: number | null
  notes: string | null
  latitude: number | null
  longitude: number | null
  blocked: boolean | null
  blockreason: string | null
  meternumber: string | null
  debtrepaymentpercentage: number | null
  meterinstallationdate: string | null
  meterinstallationnotes: string | null
  monthlyfreeunits: number | null
  monthlyfreeunitssource: number | null
  overrideparentsurcharges: boolean | null
  installationTariffId: string | null
  surchargeIds: number[]
  vend: InstallationVend
  meter: InstallationMeterPanel | null
}

export type InstallationListItem = {
  id: string
  parentId: string | null
  description: string | null
  firstname: string | null
  surname: string | null
  meternumber: string | null
  blocked: boolean | null
}

export const HOLDING_STOCK = 2
export const LOCATION_TARIFF = 'location'

const UTILITY_LABELS: Record<number, string> = {
  0: 'Electricity',
  1: 'Water',
  2: 'Gas',
}

const STATUS_LABELS: Record<number, string> = {
  [-1]: 'None',
  0: 'Installed',
  2: 'Holding stock',
  80: 'Redundant stock',
  90: 'Pending repair',
  99: 'Scrapped',
}

export function utilityLabel(value: number | null | undefined) {
  if (value == null) return '—'
  return UTILITY_LABELS[value] ?? String(value)
}

export function meterStatusLabel(value: number | null | undefined) {
  if (value == null) return '—'
  return STATUS_LABELS[value] ?? String(value)
}

export function powerLabel(utility: number | null | undefined) {
  return utility === 1 ? 'Maximum current (A)' : 'Maximum power (kW)'
}

export function emptyInstallationVend(): InstallationVend {
  return {
    optionsOverride: false,
    minElectricity: 0,
    minWater: 0,
    blockCreditTokenAsDebt: false,
    vatIncluded: true,
    rulesOverride: false,
    freeTokens: 0,
    allowCreditByAdmin: false,
  }
}

function vendeaseBase(): string {
  const base = getVendeaseUrl()
  if (!base) throw new Error('VENDEASE_URL is not configured')
  return base
}

function unwrapList<T>(result: any): { items: T[]; page: number; limit: number; total: number } {
  const root =
    result?.data && !Array.isArray(result.data) && Array.isArray(result.data.items)
      ? result.data
      : result
  const items = Array.isArray(root?.items) ? root.items : []
  return {
    items,
    page: Number(root?.page ?? 1) || 1,
    limit: Number(root?.limit ?? items.length) || items.length || 20,
    total: Number(root?.total ?? items.length) || items.length,
  }
}

function unwrapDetail<T>(result: any): T {
  if (result?.data && typeof result.data === 'object' && !Array.isArray(result.data) && result.data.id) {
    return result.data as T
  }
  return result as T
}

export async function listCustomerInstallations(
  customerId: string,
  params: { page?: number; limit?: number; q?: string } = {},
) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/installations`,
    {
      method: 'GET',
      query: {
        page: params.page ?? 1,
        limit: params.limit ?? 25,
        ...(params.q ? { q: params.q } : {}),
      },
    },
  )
  return unwrapList<InstallationListItem>(result)
}

export async function listPortalInstallations(params: {
  page?: number
  limit?: number
  q?: string
} = {}) {
  const result = await getMyInstallations(params)
  return unwrapList<InstallationListItem>(result)
}

export async function getInstallation(id: string) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/installations/${encodeURIComponent(id)}`,
    { method: 'GET' },
  )
  return unwrapDetail<InstallationDetail>(result)
}

export async function createInstallation(body: Record<string, unknown>) {
  const result = await vendeaseFetch(`${vendeaseBase()}/installations`, {
    method: 'POST',
    body,
  })
  return unwrapDetail<InstallationDetail>(result)
}

export async function updateInstallation(id: string, body: Record<string, unknown>) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/installations/${encodeURIComponent(id)}`,
    { method: 'PATCH', body },
  )
  return unwrapDetail<InstallationDetail>(result)
}

export async function findStockMeter(meterNumber: string): Promise<
  | { ok: true; meter: InstallationMeterPanel }
  | { ok: false; message: string }
> {
  const number = meterNumber.trim()
  if (!number) return { ok: false, message: 'Invalid Meter Number' }
  try {
    const result = await vendeaseFetch(
      `${vendeaseBase()}/meters/number/${encodeURIComponent(number)}`,
      { method: 'GET' },
    )
    const row = unwrapDetail<Record<string, any>>(result)
    if (Number(row.meterstatus) !== HOLDING_STOCK) {
      return { ok: false, message: 'Invalid Meter Number' }
    }
    const assigned = await vendeaseFetch(`${vendeaseBase()}/installations`, {
      method: 'GET',
      query: { meternumber: number, limit: 1, page: 1 },
    })
    if (unwrapList(assigned).total > 0) {
      return { ok: false, message: 'Invalid Meter Number' }
    }
    return {
      ok: true,
      meter: {
        meterNumber: row.meternumber ?? number,
        meterEncryptionDeviceType: row.meterencryptiondevicetype ?? null,
        deviceProtocolType: row.meterdeviceprotocoltype ?? null,
        utilityType: row.utilitytype ?? null,
        meterWarrantyState: 0,
        meterStatus: row.meterstatus ?? null,
        supplyGroupCode: row.supplygroupcode ?? null,
        keyRevisionNumber: row.keyrevisionnumber ?? null,
        encryptionAlgorithm: row.encryptionalgorithm ?? null,
        tariffIndex: row.tariffindex ?? null,
        maximumPower: row.maximumpower ?? null,
        dateUploaded: row.row_creation_date ?? null,
        lastKeyChange: null,
      },
    }
  } catch {
    return { ok: false, message: 'Invalid Meter Number' }
  }
}
