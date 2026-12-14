import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type AdminTariffListQuery = {
  page?: number
  limit?: number
  q?: string
  utilitytype?: 0 | 1 | 2 | -1
}

export type AdminTariffListItem = {
  id: string
  parentId: string | null
  description: string | null
  customparameters: string | null
  utilitytype: number | null
  isdefaultchild: boolean | null
  [key: string]: unknown
}

function vendeaseBase(): string {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }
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
    page: Number(root?.page ?? result?.page ?? 1) || 1,
    limit: Number(root?.limit ?? result?.limit ?? items.length) || items.length || 20,
    total: Number(root?.total ?? result?.total ?? items.length) || items.length,
  }
}

/** GET /tariffs */
export async function listAdminTariffs(params: AdminTariffListQuery = {}) {
  const result = await vendeaseFetch(`${vendeaseBase()}/tariffs`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
      ...(params.q ? { q: params.q } : {}),
      ...(params.utilitytype !== undefined ? { utilitytype: params.utilitytype } : {}),
    },
  })
  return unwrapList<AdminTariffListItem>(result)
}

export async function fetchAllAdminTariffsByUtility(utilitytype: 0 | 1 | 2, maxPages = 20) {
  const limit = 100
  let page = 1
  let total = Infinity
  const all: AdminTariffListItem[] = []
  while ((page - 1) * limit < total && page <= maxPages) {
    const batch = await listAdminTariffs({ page, limit, utilitytype })
    all.push(...batch.items)
    total = batch.total
    if (!batch.items.length) break
    page += 1
  }
  return all
}