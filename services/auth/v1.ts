import { getVendUrl, getVendeaseUrl } from '../config'
import { plainFetch, vendeaseFetch } from '../http'
import { extractVendeaseAccessToken } from './session'

export async function validateUser(username: string, password: string) {
  const credentials = btoa(`${username}:${password}`)
  const result = await plainFetch(`${getVendUrl()}/user/VendUserFunctions/ValidateUser`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
  })
  return { result, credentials }
}

/** Vendease admin login usernames must end with `@admin` (case-insensitive). */
export function toAdminVendeaseUsername(username: string): string {
  const trimmed = String(username || '').trim()
  if (!trimmed) return trimmed
  if (trimmed.toLowerCase().endsWith('@admin')) return trimmed
  return `${trimmed}@admin`
}

async function loginVendease(username: string, password: string) {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }

  const result = await plainFetch<Record<string, unknown>>(`${base}/identity/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: {
      username,
      password,
    },
  })

  const accessToken = extractVendeaseAccessToken(result)
  if (!accessToken) {
    throw new Error('Vendease login response is missing an access token')
  }

  return { result, accessToken }
}

/**
 * Customer vendease identity login. Do not send vend Basic here.
 * Bare username (no `@admin`) maps to customerusers.
 */
export async function loginVendeaseCustomer(username: string, password: string) {
  return loginVendease(username, password)
}

/**
 * Admin vendease identity login for `/customers` admin APIs.
 * Ensures username ends with `@admin` so auth resolves the AdminUser store.
 */
export async function loginVendeaseAdmin(username: string, password: string) {
  return loginVendease(toAdminVendeaseUsername(username), password)
}

/** Current vendease session (`GET /identity/auth/me`). */
export async function getVendeaseMe() {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }
  return vendeaseFetch<Record<string, unknown>>(`${base}/identity/auth/me`, {
    method: 'GET',
  })
}

const CUSTOMERS_WRITE = 'customers:write'
const INSTALLATIONS_WRITE = 'installations:write'

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

function codeOn(record: Record<string, unknown>): string {
  const direct = record.code ?? record.roleCode ?? record.permissionCode ?? record.permission
  if (typeof direct === 'string' && direct.trim()) return direct.trim()
  const nested = asRecord(record.role)
  const nestedCode = nested?.code
  return typeof nestedCode === 'string' ? nestedCode.trim() : ''
}

function stringCodes(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const codes = value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      const record = asRecord(item)
      return record ? codeOn(record) : ''
    })
    .filter(Boolean)
  return codes
}

/** Permission codes already embedded on GET /admin-users/{id}/roles items. */
function permissionCodesOnAssignments(payload: unknown): string[] {
  const body = sessionBody(payload)
  const items = body?.items
  if (!Array.isArray(items)) return []
  const codes: string[] = []
  for (const item of items) {
    const role = asRecord(asRecord(item)?.role)
    const nested = stringCodes(role?.permissionCodes) ?? stringCodes(role?.permissions)
    if (nested) codes.push(...nested)
  }
  return codes
}

function sessionBody(payload: unknown): Record<string, unknown> | null {
  const root = asRecord(payload)
  if (!root) return null
  return asRecord(root.data) ?? root
}

function permissionCodesFrom(payload: unknown): string[] | null {
  const root = asRecord(payload)
  const body = sessionBody(payload)
  if (!body) return null
  const user = asRecord(body.user) ?? asRecord(body.userInfo) ?? asRecord(root?.user)
  return (
    stringCodes(body.permissionCodes) ??
    stringCodes(body.permissions) ??
    stringCodes(user?.permissionCodes) ??
    stringCodes(user?.permissions) ??
    null
  )
}

function roleCodesFrom(payload: unknown): string[] | null {
  const root = asRecord(payload)
  const body = sessionBody(payload)
  if (!body) return null
  const user = asRecord(body.user) ?? asRecord(body.userInfo) ?? asRecord(root?.user)
  const lists = [body.roles, body.roleCodes, body.items, user?.roles, user?.roleCodes, root?.roles, root?.items]
  for (const list of lists) {
    const codes = stringCodes(list)
    if (codes && codes.length) return codes
  }
  return null
}

function adminUserIds(payload: unknown): string[] {
  const root = asRecord(payload)
  const body = sessionBody(payload)
  if (!body) return []
  const user = asRecord(body.user) ?? asRecord(body.userInfo) ?? asRecord(body.adminUser) ?? asRecord(root?.user)
  const candidates = [user?.publicId, user?.id, body.publicId, body.id, body.sub, user?.userId]
  const ids: string[] = []
  for (const value of candidates) {
    if (value == null || value === '') continue
    const id = String(value).trim()
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}

function httpStatus(error: unknown): number | null {
  const status = (error as any)?.statusCode ?? (error as any)?.status ?? (error as any)?.response?.status
  return typeof status === 'number' ? status : null
}

/**
 * Whether the current admin Bearer includes a write permission.
 *
 * Probe: permission codes on `GET /identity/auth/me` when the session includes them.
 * Otherwise role codes on that payload, or `GET /identity/admin-users/{id}/roles`
 * plus `GET /identity/roles/{roleCode}` permission codes.
 * Seeded `admin_super` includes the write codes. Seeded `admin_readonly` does not.
 *
 * Fallback: if the session has no codes and those role routes 403/404, writes stay
 * off so a readonly admin never fires a write. A later 403 on save still disables
 * Add/Edit when a probe was too generous.
 */
async function hasPermissionCode(permission: string): Promise<boolean> {
  const base = getVendeaseUrl()
  if (!base) return false

  const me = await getVendeaseMe()
  const direct = permissionCodesFrom(me)
  if (direct) return direct.includes(permission)

  let roles = roleCodesFrom(me)
  let assignedPermissions: string[] = []
  if (!roles) {
    const assigned = await loadAssignedRoles(base, adminUserIds(me))
    roles = assigned.roles
    assignedPermissions = assigned.permissions
  }
  if (roles.includes('admin_super')) return true
  if (assignedPermissions.includes(permission)) return true

  for (const code of roles) {
    if (code === 'admin_readonly') continue
    const permissions = await loadRolePermissionCodes(base, code)
    if (permissions?.includes(permission)) return true
  }
  return false
}

export async function hasCustomersWriteAccess(): Promise<boolean> {
  return hasPermissionCode(CUSTOMERS_WRITE)
}

export async function hasInstallationsWriteAccess(): Promise<boolean> {
  return hasPermissionCode(INSTALLATIONS_WRITE)
}

async function loadAssignedRoles(
  base: string,
  userIds: string[],
): Promise<{ roles: string[]; permissions: string[] }> {
  for (const userId of userIds) {
    try {
      const assigned = await vendeaseFetch(
        `${base}/identity/admin-users/${encodeURIComponent(userId)}/roles`,
        { method: 'GET' },
      )
      const roles = roleCodesFrom(assigned) ?? []
      const permissions = permissionCodesOnAssignments(assigned)
      if (roles.length || permissions.length) return { roles, permissions }
    } catch (error) {
      const status = httpStatus(error)
      if (status === 404) continue
      if (status === 403) return { roles: [], permissions: [] }
      throw error
    }
  }
  return { roles: [], permissions: [] }
}

async function loadRolePermissionCodes(base: string, roleCode: string): Promise<string[] | null> {
  try {
    const role = await vendeaseFetch(
      `${base}/identity/roles/${encodeURIComponent(roleCode)}`,
      { method: 'GET' },
    )
    return permissionCodesFrom(role)
  } catch (error) {
    const status = httpStatus(error)
    if (status === 403 || status === 404) return null
    throw error
  }
}
