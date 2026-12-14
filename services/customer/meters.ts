import { portalMeFetch } from './portal'
import { mapPortalActivityRow, unwrapActivityPage, type PortalActivityQuery } from './activity'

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

function unwrapBody(result: any) {
  if (result?.data && typeof result.data === 'object' && !Array.isArray(result.data)) {
    return result.data
  }
  return result
}

/** Vendease GET /customers/me/installations/{installationId} */
export async function getMyInstallation(installationId: string) {
  return portalMeFetch(`installations/${encodeURIComponent(installationId)}`, {
    method: 'GET',
  })
}

/** Vendease GET /customers/me/installations (optional exact meternumber filter). */
export async function getMyInstallations(params: {
  page?: number
  limit?: number
  meternumber?: string
  q?: string
} = {}) {
  return portalMeFetch('installations', {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 25,
      ...(params.meternumber ? { meternumber: params.meternumber } : {}),
      ...(params.q ? { q: params.q } : {}),
    },
  })
}

/** Vendease GET /customers/me/complexes/{complexId} */
export async function getMyComplex(complexId: string) {
  return portalMeFetch(`complexes/${encodeURIComponent(complexId)}`, {
    method: 'GET',
  })
}

/** Vendease GET /customers/me/meters/{meternumber} — ownership / definition. */
export async function getMyMeter(meterNumber: string) {
  return portalMeFetch(`meters/${encodeURIComponent(meterNumber)}`, {
    method: 'GET',
  })
}

export type MeterInventoryQuery = {
  startDate: string
  endDate: string
  utilityType?: number | string
}

/**
 * Vendease GET /customers/me/meters — fleet inventory with lastActivityAt.
 * Distinct from GET /customers/me/meters/{meternumber}. Both dates required.
 */
export async function getMyMeters(params: MeterInventoryQuery) {
  const startDate = toYmd(params.startDate)
  const endDate = toYmd(params.endDate)
  if (!startDate || !endDate) {
    throw new Error('getMyMeters requires both startDate and endDate')
  }
  return portalMeFetch('meters', {
    method: 'GET',
    query: {
      startDate,
      endDate,
      ...(params.utilityType != null && params.utilityType !== -1 && params.utilityType !== '-1'
        ? { utilityType: params.utilityType }
        : {}),
    },
  })
}

export function mapUtilityTypeLabel(value: unknown): string {
  if (value === 1 || value === '1' || String(value).toLowerCase() === 'water') return 'Water'
  if (value === 2 || value === '2' || String(value).toLowerCase() === 'gas') return 'Gas'
  if (value === 0 || value === '0' || String(value).toLowerCase() === 'electricity') return 'Electricity'
  return 'Unknown'
}

/** Normalize inventory list payload to `{ items }`. */
export function unwrapMeterInventory(result: any) {
  const root = unwrapBody(result)
  const items = Array.isArray(root?.items)
    ? root.items
    : Array.isArray(root)
      ? root
      : Array.isArray(result?.items)
        ? result.items
        : []
  return { items }
}

export type MeterInventoryRow = {
  meterNumber: string
  installationUniqueId: string | null
  complexId: string | null
  complexName: string
  address: string
  address0: string | null
  utilityType: string
  utilityTypeCode: number | null
  lastActivityAt: string | null
  lastVendDate: Date | null
  daysSinceLastVend: number
  isActive: boolean
  is40DaysInactive: boolean
  /** Inventory has no period totals — kept for table columns. */
  totalUnitsIssued: number
  managedTenderAmount: string | number
}

/**
 * Map one inventory item and apply client active / 40-day rules from lastActivityAt.
 * null lastActivityAt → inactive (daysSince = Infinity).
 */
export function mapMeterInventoryItem(
  raw: Record<string, any> = {},
  options: { daysInactive?: number; daysPopup?: number; now?: Date } = {},
): MeterInventoryRow {
  const daysInactive = options.daysInactive ?? 30
  const daysPopup = options.daysPopup ?? 40
  const now = options.now ?? new Date()
  const lastActivityAt = raw.lastActivityAt ?? raw.last_activity_at ?? null
  const lastVendDate = lastActivityAt ? new Date(lastActivityAt) : null
  const lastTime = lastVendDate && !Number.isNaN(lastVendDate.getTime()) ? lastVendDate.getTime() : null
  const daysSince = lastTime == null
    ? Number.POSITIVE_INFINITY
    : (now.getTime() - lastTime) / (24 * 60 * 60 * 1000)

  const utilityRaw = raw.utilityType ?? raw.utilitytype
  const utilityTypeCode =
    utilityRaw === null || utilityRaw === undefined || utilityRaw === ''
      ? null
      : Number(utilityRaw)

  return {
    meterNumber: String(raw.meterNumber ?? raw.meternumber ?? ''),
    installationUniqueId: raw.installationId != null
      ? String(raw.installationId)
      : (raw.installationUniqueId != null ? String(raw.installationUniqueId) : null),
    complexId: raw.complexId != null ? String(raw.complexId) : null,
    complexName: raw.complexName ?? raw.complexname ?? 'N/A',
    address: raw.address0 ?? raw.address ?? 'N/A',
    address0: raw.address0 ?? null,
    utilityType: mapUtilityTypeLabel(utilityRaw),
    utilityTypeCode: Number.isFinite(utilityTypeCode as number) ? (utilityTypeCode as number) : null,
    lastActivityAt: lastActivityAt != null ? String(lastActivityAt) : null,
    lastVendDate,
    daysSinceLastVend: Number.isFinite(daysSince) ? Math.floor(daysSince) : 999,
    isActive: lastTime != null && daysSince <= daysInactive,
    is40DaysInactive: lastTime == null || daysSince >= daysPopup,
    totalUnitsIssued: 0,
    managedTenderAmount: 0,
  }
}

/** Fetch inventory and map rows with active/inactive flags. */
export async function fetchMyMeterInventory(
  params: MeterInventoryQuery,
  options: { daysInactive?: number; daysPopup?: number } = {},
) {
  const result = await getMyMeters(params)
  const { items } = unwrapMeterInventory(result)
  const now = new Date()
  return items.map((row: Record<string, any>) =>
    mapMeterInventoryItem(row, { ...options, now }),
  )
}

/** Vendease GET /customers/me/meters/{meternumber}/activity */
export async function getMyMeterActivity(
  meterNumber: string,
  params: PortalActivityQuery,
) {
  return portalMeFetch(`meters/${encodeURIComponent(meterNumber)}/activity`, {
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

/** Vendease GET /customers/me/meters/{meternumber}/activity/summary */
export async function getMyMeterActivitySummary(
  meterNumber: string,
  params: Omit<PortalActivityQuery, 'page' | 'limit'>,
) {
  return portalMeFetch(`meters/${encodeURIComponent(meterNumber)}/activity/summary`, {
    method: 'GET',
    query: {
      startDate: toYmd(params.startDate),
      endDate: toYmd(params.endDate),
      utilityType: params.utilityType ?? -1,
    },
  })
}

export type ResolvedMeterIdentity = {
  meterNumber: string
  complexName: string | null
  address: string | null
  installationId: string | null
  complexId: string | null
}

/** Normalize installation DTO fields used by the meter detail header. */
export function mapInstallationIdentity(raw: any): ResolvedMeterIdentity | null {
  const install = unwrapBody(raw)
  if (!install || typeof install !== 'object') return null
  const meter = String(install.meternumber ?? install.meterNumber ?? '').trim()
  if (!meter) return null
  return {
    meterNumber: meter,
    complexName: null,
    address: install.address0 ?? install.address ?? null,
    installationId: install.id ? String(install.id) : null,
    complexId: install.parentId ?? install.complexId ?? null,
  }
}

/**
 * Resolve route param: installation public id → installation DTO;
 * otherwise treat as meter number (dashboard / transactions links).
 */
export async function resolveMeterRouteIdentity(routeParam: string): Promise<ResolvedMeterIdentity> {
  const param = String(routeParam || '').trim()
  if (!param) {
    throw new Error('Missing meter route param')
  }

  try {
    const install = await getMyInstallation(param)
    const mapped = mapInstallationIdentity(install)
    if (mapped) {
      if (mapped.complexId) {
        try {
          const complex = unwrapBody(await getMyComplex(String(mapped.complexId)))
          mapped.complexName = complex?.description ?? complex?.complexName ?? null
        } catch {
          // Complex name is best-effort; meter number + address are enough to render.
        }
      }
      return mapped
    }
  } catch (err: any) {
    const status = err?.statusCode ?? err?.status ?? err?.response?.status
    if (status && status !== 404) throw err
  }

  // Meter-number path (dashboard / transactions). Confirm ownership via meters/{n}.
  await getMyMeter(param)
  const identity: ResolvedMeterIdentity = {
    meterNumber: param,
    complexName: null,
    address: null,
    installationId: null,
    complexId: null,
  }

  try {
    const list = unwrapBody(await getMyInstallations({ meternumber: param, limit: 1 }))
    const first = Array.isArray(list?.items) ? list.items[0] : null
    if (first) {
      const mapped = mapInstallationIdentity(first)
      if (mapped) {
        identity.installationId = mapped.installationId
        identity.address = mapped.address
        identity.complexId = mapped.complexId
        if (mapped.complexId) {
          try {
            const complex = unwrapBody(await getMyComplex(String(mapped.complexId)))
            identity.complexName = complex?.description ?? complex?.complexName ?? null
          } catch {
            /* ignore */
          }
        }
      }
    }
  } catch {
    /* header enrichment is optional once meter number is known */
  }

  return identity
}

/** Page through meter activity into the portal table row shape. */
export async function fetchAllMyMeterActivity(
  meterNumber: string,
  params: Omit<PortalActivityQuery, 'page' | 'limit'> & { limit?: number; maxPages?: number },
) {
  const limit = params.limit ?? 100
  const maxPages = params.maxPages ?? 20
  let page = 1
  let hasMore = true
  const items: ReturnType<typeof mapPortalActivityRow>[] = []

  while (hasMore && page <= maxPages) {
    const result = await getMyMeterActivity(meterNumber, {
      startDate: params.startDate,
      endDate: params.endDate,
      utilityType: params.utilityType,
      page,
      limit,
    })
    const unwrapped = unwrapActivityPage(result)
    items.push(...unwrapped.items)
    hasMore = unwrapped.hasMore
    page += 1
  }

  return items
}
