import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type CustomerComplexGroup = {
  id: string
  parentId: string | null
  description: string | null
  isdefaultchild: boolean | null
  row_creation_date: string | null
}

function vendeaseBase(): string {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }
  return base
}

function customerPath(customerId: string): string {
  return `${vendeaseBase()}/customers/${encodeURIComponent(customerId)}`
}

function unwrapBody(result: any) {
  if (result?.data && typeof result.data === 'object' && !Array.isArray(result.data)) {
    return result.data
  }
  return result
}

function mapGroup(raw: Record<string, any> = {}): CustomerComplexGroup {
  return {
    id: String(raw.id ?? ''),
    parentId: raw.parentId == null ? null : String(raw.parentId),
    description: raw.description == null ? null : String(raw.description),
    isdefaultchild: raw.isdefaultchild == null ? null : Boolean(raw.isdefaultchild),
    row_creation_date: raw.row_creation_date == null ? null : String(raw.row_creation_date),
  }
}

/** GET /customers/{id}/complex-groups */
export async function listCustomerComplexGroups(customerId: string) {
  const result = await vendeaseFetch(`${customerPath(customerId)}/complex-groups`, {
    method: 'GET',
  })
  const root = unwrapBody(result)
  const items = Array.isArray(root?.items) ? root.items : []
  return items.map((row: Record<string, any>) => mapGroup(row))
}

/** POST /customers/{id}/complex-groups — body is description only. */
export async function createCustomerComplexGroup(customerId: string, description: string) {
  const result = await vendeaseFetch(`${customerPath(customerId)}/complex-groups`, {
    method: 'POST',
    body: { description },
  })
  return mapGroup(unwrapBody(result))
}

/** PATCH /customers/{id}/complex-groups/{complexGroupId} — description only. */
export async function updateCustomerComplexGroup(
  customerId: string,
  complexGroupId: string,
  description: string,
) {
  const result = await vendeaseFetch(
    `${customerPath(customerId)}/complex-groups/${encodeURIComponent(complexGroupId)}`,
    {
      method: 'PATCH',
      body: { description },
    },
  )
  return mapGroup(unwrapBody(result))
}

/** Customer display name for the add/edit dialog. */
export async function getCustomerDisplayName(customerId: string) {
  const result = await vendeaseFetch(customerPath(customerId), { method: 'GET' })
  const body = unwrapBody(result)
  const name = body?.description ?? body?.name
  return name == null || String(name).trim() === '' ? '' : String(name).trim()
}
