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
} = {}) {
  return portalMeFetch('installations', {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 25,
      ...(params.meternumber ? { meternumber: params.meternumber } : {}),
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
