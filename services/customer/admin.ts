import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type AdminCustomerListQuery = {
  page?: number
  limit?: number
  q?: string
  qField?: string
  sort?: string
  /** Public customer-group id, or `none` for customers with no parent. */
  parentId?: string
}

export type AdminCustomerListItem = {
  id: string
  parentId: string | null
  description: string | null
  firstname: string | null
  surname: string | null
  /** Present on GET /customers items. Null when the customer has no email. */
  emailaddress: string | null
}

export type AdminCustomerDetail = AdminCustomerListItem & {
  title: number | null
  identitynumber: string | null
  customertype: number | null
  accountstatus: number | null
  accountnumber: string | null
  emailaddress: string | null
  contactnumber0: string | null
  contactnumber1: string | null
  contactnumber2: string | null
  contactnumber3: string | null
  address0: string | null
  address1: string | null
  address2: string | null
  address3: string | null
  address4: string | null
  notes: string | null
  latitude: number | null
  longitude: number | null
  [key: string]: unknown
}

/** Main Info fields sent on create / patch (no contactnumber3). */
export type AdminCustomerMainInfoInput = {
  parentId?: string | null
  description?: string | null
  accountnumber?: string | null
  accountstatus?: number | null
  customertype?: number | null
  title?: number | null
  firstname?: string | null
  surname?: string | null
  identitynumber?: string | null
  emailaddress?: string | null
  contactnumber0?: string | null
  contactnumber1?: string | null
  contactnumber2?: string | null
  address0?: string | null
  address1?: string | null
  address2?: string | null
  address3?: string | null
  address4?: string | null
  latitude?: number | null
  longitude?: number | null
  notes?: string | null
  bankingprofiles?: Record<string, unknown>[] | null
  customparameters?: string | null
}

export type AdminCustomerGroupListItem = {
  id: string
  parentId: string | null
  description: string | null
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

function unwrapDetail<T extends Record<string, any>>(result: any): T {
  if (result?.data && typeof result.data === 'object' && !Array.isArray(result.data) && result.data.id) {
    return result.data as T
  }
  return result as T
}

/** GET /customers — admin paginated list. */
export async function listAdminCustomers(params: AdminCustomerListQuery = {}) {
  const result = await vendeaseFetch(`${vendeaseBase()}/customers`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      ...(params.q ? { q: params.q } : {}),
      ...(params.qField ? { qField: params.qField } : {}),
      ...(params.sort ? { sort: params.sort } : {}),
      ...(params.parentId ? { parentId: params.parentId } : {}),
    },
  })
  return unwrapList<AdminCustomerListItem>(result)
}

/** GET /customers/{id} */
export async function getAdminCustomer(id: string) {
  const result = await vendeaseFetch(`${vendeaseBase()}/customers/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
  return unwrapDetail<AdminCustomerDetail>(result)
}

/** POST /customers — requires parentId. */
export async function createAdminCustomer(body: AdminCustomerMainInfoInput) {
  const result = await vendeaseFetch(`${vendeaseBase()}/customers`, {
    method: 'POST',
    body,
  })
  return unwrapDetail<AdminCustomerDetail>(result)
}

/** PATCH /customers/{id} */
export async function updateAdminCustomer(id: string, body: AdminCustomerMainInfoInput) {
  const result = await vendeaseFetch(
    `${vendeaseBase()}/customers/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body,
    },
  )
  return unwrapDetail<AdminCustomerDetail>(result)
}

/** GET /customer-groups — parentId picker. */
export async function listAdminCustomerGroups(params: { page?: number; limit?: number } = {}) {
  const result = await vendeaseFetch(`${vendeaseBase()}/customer-groups`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    },
  })
  return unwrapList<AdminCustomerGroupListItem>(result)
}

export type AdminBankListItem = {
  id: string
  description: string | null
  bankbranchcode: string | null
}

/** GET /banking/banks — catalog for the payment-profile bank select. */
export async function listAdminBanks(params: { page?: number; limit?: number } = {}) {
  const result = await vendeaseFetch(`${vendeaseBase()}/banking/banks`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    },
  })
  return unwrapList<AdminBankListItem>(result)
}

/** Fetch the bank catalog (capped pages). */
export async function fetchAllAdminBanks(maxPages = 20) {
  const limit = 100
  let page = 1
  let total = Infinity
  const all: AdminBankListItem[] = []
  while ((page - 1) * limit < total && page <= maxPages) {
    const batch = await listAdminBanks({ page, limit })
    all.push(...batch.items)
    total = batch.total
    if (!batch.items.length) break
    page += 1
  }
  return all
}

/** Fetch all customer groups (capped pages) for the group select. */
export async function fetchAllAdminCustomerGroups(maxPages = 20) {
  const limit = 100
  let page = 1
  let total = Infinity
  const all: AdminCustomerGroupListItem[] = []
  while ((page - 1) * limit < total && page <= maxPages) {
    const batch = await listAdminCustomerGroups({ page, limit })
    all.push(...batch.items)
    total = batch.total
    if (!batch.items.length) break
    page += 1
  }
  return all
}

/** Map FetchError-ish status from $fetch failures. */
export function vendeaseErrorStatus(error: unknown): number | null {
  const status = (error as any)?.statusCode ?? (error as any)?.status ?? (error as any)?.response?.status
  return typeof status === 'number' ? status : null
}

export function vendeaseErrorMessage(error: unknown): string {
  const data = (error as any)?.data ?? (error as any)?.response?._data
  if (typeof data?.error === 'string' && data.error.trim()) return data.error
  if (typeof data?.message === 'string' && data.message.trim()) return data.message
  if (typeof (error as any)?.message === 'string') return (error as any).message
  return 'Request failed'
}
