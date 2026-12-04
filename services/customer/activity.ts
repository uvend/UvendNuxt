import { portalMeFetch } from './portal'

export type PortalActivityQuery = {
  startDate: string
  endDate: string
  page?: number
  limit?: number
  utilityType?: number | string
}

function toYmd(value: unknown): string {
  if (value == null) return ''
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10)
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function mapUtilityType(value: unknown): string {
  if (value === 1 || value === '1' || String(value).toLowerCase() === 'water') return 'Water'
  if (value === 2 || value === '2' || String(value).toLowerCase() === 'gas') return 'Gas'
  return 'Electricity'
}

/** Map a vendease activity row onto the portal table cell fields. */
export function mapPortalActivityRow(row: Record<string, any> = {}) {
  const meterNumber = row.meternumber ?? row.meterNumber ?? row.meter_number ?? ''
  const tendered = row.tenderedAmount ?? row.tenderedamount ?? row.amount ?? 0
  const commission = row.vendCommissionAmount ?? row.commissionAmount ?? 0
  const units = row.totalUnitsIssued ?? row.totalunitsissued ?? row.units ?? 0
  const at = row.at ?? row.transactionDate ?? row.row_creation_date ?? null
  const id =
    row.id
    ?? row.transactionUniqueId
    ?? row.uniqueidentification
    ?? `${meterNumber}-${at ?? ''}`

  return {
    ...row,
    meterNumber,
    complexName:
      row.complexName
      ?? row.complexname
      ?? row.complex
      ?? row.complexDescription
      ?? 'Unknown',
    address: row.address ?? row.address0 ?? 'N/A',
    utilityType: mapUtilityType(row.utilityType ?? row.utilitytype),
    managedTenderAmount: tendered,
    totalUnitsIssued: units,
    transactionDate: at,
    transactionID: id,
    transactionUniqueId: id,
    commissionAmount: commission,
    commissionAmountEx: commission,
    // Prefer meter number for portal meter links (ticket).
    meterinstallationuniqueid:
      row.meterinstallationuniqueid
      ?? row.installationUniqueId
      ?? meterNumber,
  }
}

export function unwrapActivityPage(result: any) {
  const root = result?.data && !Array.isArray(result.data) && (result.data.items || result.data.rows)
    ? result.data
    : result
  const rawItems = root?.items ?? root?.rows ?? root?.data ?? (Array.isArray(result) ? result : [])
  const items = (Array.isArray(rawItems) ? rawItems : []).map(mapPortalActivityRow)
  const page = Number(root?.page ?? result?.page ?? 1) || 1
  const limit = Number(root?.limit ?? result?.limit ?? items.length) || items.length || 25
  const total = Number(root?.total ?? root?.totalCount ?? result?.total ?? items.length) || items.length
  const hasMore = Boolean(
    root?.hasMore
    ?? result?.hasMore
    ?? (page * limit < total)
  )
  return { items, page, limit, total, hasMore }
}

function emptyUtilityBucket() {
  return { vendamount: 0, units: 0, tenderedamount: 0, totalunitsissued: 0 }
}

/** One utility bucket from either the legacy object or a vendease summary row. */
function amountAndUnits(hit: Record<string, any>) {
  const vendamount = Number(
    hit.vendamount ?? hit.vendAmount ?? hit.tenderedamount ?? hit.tenderedAmount ?? hit.amount ?? 0,
  ) || 0
  const units = Number(
    hit.units ?? hit.totalunitsissued ?? hit.totalUnitsIssued ?? hit.totalUnits ?? 0,
  ) || 0
  return {
    vendamount,
    units,
    tenderedamount: vendamount,
    totalunitsissued: units,
  }
}

function utilBucket(source: Record<string, any> | undefined, ...keys: string[]) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return emptyUtilityBucket()
  for (const key of keys) {
    const hit = source[key]
    if (hit && typeof hit === 'object') return amountAndUnits(hit)
  }
  return emptyUtilityBucket()
}

/**
 * Vendease `utilities` is an array of `{ utilitytype, tenderedamount, totalunitsissued }`.
 * 0 Electricity, 1 Water, 2 Gas. -1 is the all-utilities row and is not a card.
 */
function utilBucketFromList(rows: Record<string, any>[], typeCode: number, ...names: string[]) {
  const wanted = new Set(names.map((name) => name.toLowerCase()))
  const hit = rows.find((row) => {
    const type = row?.utilitytype ?? row?.utilityType ?? row?.name
    if (type === typeCode || String(type) === String(typeCode)) return true
    return wanted.has(String(type ?? '').toLowerCase())
  })
  return hit ? amountAndUnits(hit) : emptyUtilityBucket()
}

/** Normalize summary so dashboard KPIs can keep reading utilities.*.vendamount / units. */
export function unwrapActivitySummary(result: any) {
  if (!result || typeof result !== 'object') return {}
  let raw = result
  if (result.summary && typeof result.summary === 'object') raw = result.summary
  else if (result.data?.summary && typeof result.data.summary === 'object') raw = result.data.summary
  else if (result.data && typeof result.data === 'object' && !Array.isArray(result.data)) raw = result.data

  const utilitiesSrc = raw.utilities ?? raw.Utilities ?? {}
  const utilities = Array.isArray(utilitiesSrc)
    ? {
        water: utilBucketFromList(utilitiesSrc, 1, 'water'),
        electricity: utilBucketFromList(utilitiesSrc, 0, 'electricity'),
        gas: utilBucketFromList(utilitiesSrc, 2, 'gas'),
      }
    : {
        water: utilBucket(utilitiesSrc, 'water', 'Water', 'WATER'),
        electricity: utilBucket(utilitiesSrc, 'electricity', 'Electricity', 'ELECTRICITY'),
        gas: utilBucket(utilitiesSrc, 'gas', 'Gas', 'GAS'),
      }
  return {
    ...raw,
    vendRefund: raw.vendRefund ?? raw.vendrefund ?? raw.refund ?? 0,
    utilities,
  }
}

/** Vendease GET /customers/me/activity — flat page of vends. */
export async function getMyActivity(params: PortalActivityQuery) {
  return portalMeFetch('activity', {
    method: 'GET',
    query: {
      startDate: toYmd(params.startDate),
      endDate: toYmd(params.endDate),
      page: params.page ?? 1,
      limit: params.limit ?? 25,
      utilityType: params.utilityType ?? -1,
    },
  })
}

/** Vendease GET /customers/me/activity/summary — dashboard / statement KPI totals. */
export async function getMyActivitySummary(params: Omit<PortalActivityQuery, 'page' | 'limit'>) {
  return portalMeFetch('activity/summary', {
    method: 'GET',
    query: {
      startDate: toYmd(params.startDate),
      endDate: toYmd(params.endDate),
      utilityType: params.utilityType ?? -1,
    },
  })
}

/** Vendease GET /customers/me — portal customer profile (description, billing days, …). */
export async function getMe() {
  return portalMeFetch('', { method: 'GET' })
}

export type PortalComplexListQuery = {
  page?: number
  limit?: number
  q?: string
}

/** Vendease GET /customers/me/complexes — full complex list (independent of vend activity). */
export async function getMyComplexes(params: PortalComplexListQuery = {}) {
  return portalMeFetch('complexes', {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
      ...(params.q ? { q: params.q } : {}),
    },
  })
}

/** Normalize complexes list for portal dropdowns. */
export function unwrapComplexList(result: any) {
  const root =
    result?.data && !Array.isArray(result.data) && Array.isArray(result.data.items)
      ? result.data
      : result
  const rawItems = root?.items ?? (Array.isArray(result) ? result : [])
  const items = (Array.isArray(rawItems) ? rawItems : []).map((row: Record<string, any> = {}) => {
    const id = row.id ?? row.complexUniqueId ?? row.complexuniqueid ?? ''
    const name =
      row.description
      ?? row.complexName
      ?? row.complexDescription
      ?? row.name
      ?? 'Unknown'
    return {
      ...row,
      complexUniqueId: id == null || id === '' ? '' : String(id),
      complexName: String(name),
    }
  }).filter((row: { complexUniqueId: string }) => row.complexUniqueId)

  return {
    items,
    page: Number(root?.page ?? result?.page ?? 1) || 1,
    limit: Number(root?.limit ?? result?.limit ?? items.length) || items.length || 100,
    total: Number(root?.total ?? result?.total ?? items.length) || items.length,
  }
}

/**
 * Vendease GET /customers/me/complexes/{complexId}/activity/summary
 * — statement totals for one complex.
 */
export async function getMyComplexActivitySummary(
  complexId: string,
  params: Omit<PortalActivityQuery, 'page' | 'limit'>,
) {
  return portalMeFetch(`complexes/${encodeURIComponent(complexId)}/activity/summary`, {
    method: 'GET',
    query: {
      startDate: toYmd(params.startDate),
      endDate: toYmd(params.endDate),
      utilityType: params.utilityType ?? -1,
    },
  })
}

/**
 * Statement PDF via summary `format=pdf`.
 * Use only after side-by-side comparison vs uvend-statement-api passes.
 */
export async function getMyActivitySummaryPdf(params: {
  startDate: string
  endDate: string
  complexId?: string | null
  utilityType?: number | string
}) {
  const complexId = params.complexId && params.complexId !== 'ALL' ? String(params.complexId) : null
  const path = complexId
    ? `complexes/${encodeURIComponent(complexId)}/activity/summary`
    : 'activity/summary'

  return portalMeFetch(path, {
    method: 'GET',
    responseType: 'blob',
    query: {
      startDate: toYmd(params.startDate),
      endDate: toYmd(params.endDate),
      format: 'pdf',
      ...(params.utilityType != null ? { utilityType: params.utilityType } : {}),
    },
  })
}
