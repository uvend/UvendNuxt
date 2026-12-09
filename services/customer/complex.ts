import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type ComplexVend = {
  optionsOverride: boolean
  minElectricity: number
  minWater: number
  blockCreditTokenAsDebt: boolean
  vatIncluded: boolean
  rulesOverride: boolean
  freeTokens: number
  allowCreditByAdmin: boolean
}

export type AdminComplexListItem = {
  id: string
  parentId: string | null
  description: string | null
  firstname: string | null
  surname: string | null
  identitynumber: string | null
  enabled: boolean | null
  title: number | null
  email: string | null
  mobile: string | null
  home: string | null
  work: string | null
  street: string | null
  suburb: string | null
  city: string | null
  province: string | null
  postalCode: string | null
  notes: string | null
  latitude: number | null
  longitude: number | null
  bankingProfileNo: number
  electricityTariffId: string | null
  waterTariffId: string | null
  vend?: ComplexVend
  surchargeIds?: number[]
}

export type AdminComplexDetail = AdminComplexListItem

export type AdminComplexInput = {
  description?: string | null
  firstname?: string | null
  surname?: string | null
  identitynumber?: string | null
  enabled?: boolean | null
  title?: number | null
  email?: string | null
  mobile?: string | null
  home?: string | null
  work?: string | null
  street?: string | null
  suburb?: string | null
  city?: string | null
  province?: string | null
  postalCode?: string | null
  notes?: string | null
  latitude?: number | null
  longitude?: number | null
  bankingProfileNo?: number | null
  electricityTariffId?: string | number | null
  waterTariffId?: string | number | null
  vend?: ComplexVend
  surchargeIds?: number[]
}

export type AdminComplexGroupListItem = {
  id: string
  parentId: string | null
  description: string | null
  customparameters: string | null
  isdefaultchild: boolean | null
  row_creation_date: string | null
  complexCount?: number
  complexIds?: string[]
}

export type AdminComplexListQuery = {
  page?: number
  limit?: number
  q?: string
  sort?: string
}

export type AdminComplexGroupListQuery = {
  include?: 'complexCount' | 'complexIds'
}

export const DEFAULT_COMPLEX_SURCHARGE_ID = 13
export const MAX_COMPLEX_SURCHARGES = 10

export const FREE_TOKEN_OPTIONS = [
  { value: 0, label: 'Not allowed' },
  { value: 1, label: 'Unlimited' },
  { value: 2, label: 'Limited to system preset' },
] as const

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

function unwrapDetail<T extends Record<string, any>>(result: any): T {
  if (result?.data && typeof result.data === 'object' && !Array.isArray(result.data) && result.data.id) {
    return result.data as T
  }
  return result as T
}

function unwrapItems<T>(result: any): T[] {
  const root =
    result?.data && !Array.isArray(result.data) && Array.isArray(result.data.items)
      ? result.data
      : result
  return Array.isArray(root?.items) ? root.items : []
}

export function emptyComplexVend(): ComplexVend {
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

export function normalizeSurchargeIds(ids: unknown): { display: number[]; save: number[] } {
  const raw = Array.isArray(ids) ? ids : []
  const display: number[] = []
  const seen = new Set<number>()
  for (const entry of raw) {
    const n = Number(entry)
    if (!Number.isInteger(n) || n <= 0 || seen.has(n)) continue
    seen.add(n)
    display.push(n)
  }
  return {
    display,
    save: display.slice(0, MAX_COMPLEX_SURCHARGES),
  }
}

/** GET /customers/{id}/complexes */
export async function listAdminCustomerComplexes(
  customerId: string,
  params: AdminComplexListQuery = {},
) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/complexes`,
    {
      method: 'GET',
      query: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        ...(params.q ? { q: params.q } : {}),
        ...(params.sort ? { sort: params.sort } : {}),
      },
    },
  )
  return unwrapList<AdminComplexListItem>(result)
}

/** GET /customers/{id}/complexes/{complexId} */
export async function getAdminComplex(customerId: string, complexId: string) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/complexes/${encodeURIComponent(complexId)}`,
    { method: 'GET' },
  )
  return unwrapDetail<AdminComplexDetail>(result)
}

/** POST /customers/{id}/complex-groups/{complexGroupId}/complexes */
export async function createAdminComplex(
  customerId: string,
  complexGroupId: string,
  body: AdminComplexInput,
) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/complex-groups/${encodeURIComponent(complexGroupId)}/complexes`,
    {
      method: 'POST',
      body,
    },
  )
  return unwrapDetail<AdminComplexDetail>(result)
}

/** PATCH /customers/{id}/complexes/{complexId} */
export async function updateAdminComplex(
  customerId: string,
  complexId: string,
  body: AdminComplexInput,
) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/complexes/${encodeURIComponent(complexId)}`,
    {
      method: 'PATCH',
      body,
    },
  )
  return unwrapDetail<AdminComplexDetail>(result)
}

/** GET /customers/{id}/complex-groups */
export async function listAdminComplexGroups(
  customerId: string,
  params: AdminComplexGroupListQuery = {},
) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}/complex-groups`,
    {
      method: 'GET',
      query: {
        ...(params.include ? { include: params.include } : {}),
      },
    },
  )
  return unwrapItems<AdminComplexGroupListItem>(result)
}

export async function fetchAllAdminComplexGroups(customerId: string) {
  return listAdminComplexGroups(customerId)
}