/** Dual-session keys: vend Basic for VEND_URL / statement; vendease JWT for vendease APIs. */

export const VEND_BASIC_TOKEN_KEY = 'token'
export const VENDEASE_ACCESS_TOKEN_KEY = 'vendeaseToken'
export const VENDEASE_REFRESH_TOKEN_KEY = 'vendeaseRefreshToken'
export const VENDEASE_ACCESS_EXPIRES_AT_KEY = 'vendeaseAccessExpiresAt'
/** Admin-only: vendease public customer id for X-Act-As-Customer while in the portal. */
export const ACT_AS_CUSTOMER_PUBLIC_ID_KEY = 'actAsCustomerPublicId'
/** Remembered when leaving portal so "Back to Customer" can restore act-as. */
export const LAST_ACT_AS_CUSTOMER_PUBLIC_ID_KEY = 'lastActAsCustomerPublicId'

export function getVendBasicCredentials(): string | null {
  if (!import.meta.client) return null
  return localStorage.getItem(VEND_BASIC_TOKEN_KEY)
}

/** Persist ValidateUser Basic credentials. Used by useAuthFetch and vend meter-control calls. */
export function setVendBasicCredentials(credentials: string) {
  localStorage.setItem(VEND_BASIC_TOKEN_KEY, credentials)
}

export function getVendeaseAccessToken(): string | null {
  if (!import.meta.client) return null
  return localStorage.getItem(VENDEASE_ACCESS_TOKEN_KEY)
}

export function setVendeaseAccessToken(token: string) {
  localStorage.setItem(VENDEASE_ACCESS_TOKEN_KEY, token)
}

export function clearVendeaseAccessToken() {
  localStorage.removeItem(VENDEASE_ACCESS_TOKEN_KEY)
  localStorage.removeItem(VENDEASE_REFRESH_TOKEN_KEY)
  localStorage.removeItem(VENDEASE_ACCESS_EXPIRES_AT_KEY)
}

export function getVendeaseRefreshToken(): string | null {
  if (!import.meta.client) return null
  return localStorage.getItem(VENDEASE_REFRESH_TOKEN_KEY)
}

export function setVendeaseRefreshToken(token: string) {
  localStorage.setItem(VENDEASE_REFRESH_TOKEN_KEY, token)
}

/** Access-token expiry in epoch milliseconds, when login or refresh reported `expiresIn`. */
export function getVendeaseAccessExpiresAt(): number | null {
  if (!import.meta.client) return null
  const raw = localStorage.getItem(VENDEASE_ACCESS_EXPIRES_AT_KEY)
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : null
}

export function setVendeaseAccessExpiresAt(expiresAtMs: number) {
  localStorage.setItem(VENDEASE_ACCESS_EXPIRES_AT_KEY, String(expiresAtMs))
}

export function extractVendeaseRefreshToken(result: Record<string, unknown> | null | undefined): string | null {
  if (!result || typeof result !== 'object') return null
  const candidates = [result.refreshToken, result.refresh_token]
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

/** Store the access token, rotating refresh token, and expiry from a login or refresh body. */
export function storeVendeaseSession(result: Record<string, unknown> | null | undefined) {
  const accessToken = extractVendeaseAccessToken(result)
  if (!accessToken) return false
  setVendeaseAccessToken(accessToken)
  const refreshToken = extractVendeaseRefreshToken(result)
  if (refreshToken) setVendeaseRefreshToken(refreshToken)
  const expiresIn = result?.expiresIn
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) {
    setVendeaseAccessExpiresAt(Date.now() + expiresIn * 1000)
  }
  return true
}

const VENDEASE_ADMIN_LOGIN_FAILED_KEY = 'vendeaseAdminLoginFailed'
const VENDEASE_ADMIN_VEND_ONLY_KEY = 'vendeaseAdminVendOnly'

function sessionGet(key: string): string | null {
  if (!import.meta.client) return null
  return sessionStorage.getItem(key)
}

/** Remember a failed admin vendease login for the banner on `/` and `/admin/customers`. */
export function markVendeaseAdminLoginFailed() {
  sessionStorage.setItem(VENDEASE_ADMIN_LOGIN_FAILED_KEY, '1')
  sessionStorage.removeItem(VENDEASE_ADMIN_VEND_ONLY_KEY)
}

export function isVendeaseAdminLoginFailed(): boolean {
  return sessionGet(VENDEASE_ADMIN_LOGIN_FAILED_KEY) === '1'
}

/** Admin chose to keep using vend Basic pages without a vendease Bearer. */
export function setVendeaseAdminVendOnly() {
  sessionStorage.setItem(VENDEASE_ADMIN_VEND_ONLY_KEY, '1')
}

export function isVendeaseAdminVendOnly(): boolean {
  return sessionGet(VENDEASE_ADMIN_VEND_ONLY_KEY) === '1'
}

/** Clear failure and vend-only flags after a vendease admin token is stored. */
export function clearVendeaseAdminLoginFailure() {
  if (!import.meta.client) return
  sessionStorage.removeItem(VENDEASE_ADMIN_LOGIN_FAILED_KEY)
  sessionStorage.removeItem(VENDEASE_ADMIN_VEND_ONLY_KEY)
}

/** Pull access token from vendease login payloads (token / accessToken / access_token). */
export function extractVendeaseAccessToken(result: Record<string, unknown> | null | undefined): string | null {
  if (!result || typeof result !== 'object') return null
  const candidates = [result.accessToken, result.token, result.access_token]
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

export function isAdminSession(): boolean {
  if (!import.meta.client) return false
  return localStorage.getItem('customer') === 'admin'
}

export function getActAsCustomerPublicId(): string | null {
  if (!import.meta.client) return null
  const value = localStorage.getItem(ACT_AS_CUSTOMER_PUBLIC_ID_KEY)
  return value && value.trim() ? value.trim() : null
}

/** Set while an admin is viewing a customer portal. Not used for real customer sessions. */
export function setActAsCustomerPublicId(publicId: string) {
  localStorage.setItem(ACT_AS_CUSTOMER_PUBLIC_ID_KEY, String(publicId))
}

export function clearActAsCustomerPublicId() {
  localStorage.removeItem(ACT_AS_CUSTOMER_PUBLIC_ID_KEY)
}

export function getLastActAsCustomerPublicId(): string | null {
  if (!import.meta.client) return null
  const value = localStorage.getItem(LAST_ACT_AS_CUSTOMER_PUBLIC_ID_KEY)
  return value && value.trim() ? value.trim() : null
}

export function setLastActAsCustomerPublicId(publicId: string) {
  localStorage.setItem(LAST_ACT_AS_CUSTOMER_PUBLIC_ID_KEY, String(publicId))
}

export function clearLastActAsCustomerPublicId() {
  localStorage.removeItem(LAST_ACT_AS_CUSTOMER_PUBLIC_ID_KEY)
}

/**
 * Resolve vendease public id from a customer list/search row.
 * Route `/my/:customer_id` may still be numeric and is not assumed to be this value.
 */
export function resolveCustomerPublicId(customer: Record<string, unknown> | null | undefined): string | null {
  if (!customer || typeof customer !== 'object') return null
  const candidates = [
    customer.publicId,
    customer.public_id,
    customer.publicUniqueId,
    customer.uniqueIdentification,
    customer.id,
  ]
  for (const value of candidates) {
    if (value == null || value === '') continue
    return String(value)
  }
  return null
}
