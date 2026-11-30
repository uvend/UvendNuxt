/** Dual-session keys: vend Basic for VEND_URL / statement; vendease JWT for vendease APIs. */

export const VEND_BASIC_TOKEN_KEY = 'token'
export const VENDEASE_ACCESS_TOKEN_KEY = 'vendeaseToken'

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
