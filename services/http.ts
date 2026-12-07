import useAuthFetch from '~/composables/useAuthFetch'
import { getVendeaseUrl } from './config'
import {
  clearVendeaseAccessToken,
  extractVendeaseAccessToken,
  extractVendeaseRefreshToken,
  getVendBasicCredentials,
  getVendeaseAccessExpiresAt,
  getVendeaseAccessToken,
  getVendeaseRefreshToken,
  setVendeaseAccessExpiresAt,
  setVendeaseAccessToken,
  setVendeaseRefreshToken,
} from './auth/session'

type FetchOptions = Record<string, any>

function mergeHeaders(base: Record<string, string>, options: FetchOptions) {
  return {
    ...base,
    ...(options.headers || {}),
  }
}

/** Authenticated fetch with vend Basic credentials (statement-api + general). */
export function authFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  return useAuthFetch<T>(url, options)
}

/**
 * Vend-host meter control only (GetMeterInfo / SetMeterBlockState / GetMeterTamperToken).
 * Always Basic from ValidateUser — never a vendease JWT.
 */
export function vendBasicFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  const credentials = getVendBasicCredentials()
  return $fetch<T>(url, {
    ...options,
    headers: mergeHeaders(
      {
        Authorization: credentials ? `Basic ${credentials}` : '',
      },
      options
    ),
  })
}

const REFRESH_SKEW_MS = 30_000
let refreshInFlight: Promise<boolean> | null = null

function httpStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null
  const record = error as { statusCode?: number; status?: number; response?: { status?: number } }
  const status = record.statusCode ?? record.status ?? record.response?.status
  return typeof status === 'number' ? status : null
}

function accessTokenExpiryMs(token: string): number | null {
  const payload = token.split('.')[1]
  if (!payload) return null
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    const json = JSON.parse(atob(padded)) as { exp?: unknown }
    return typeof json.exp === 'number' ? json.exp * 1000 : null
  } catch {
    return null
  }
}

function accessTokenIsDue(token: string | null): boolean {
  if (!token) return Boolean(getVendeaseRefreshToken())
  const expiry = accessTokenExpiryMs(token) ?? getVendeaseAccessExpiresAt()
  if (expiry == null) return false
  return expiry - Date.now() <= REFRESH_SKEW_MS
}

async function rotateVendeaseSession(): Promise<boolean> {
  const refreshToken = getVendeaseRefreshToken()
  const base = getVendeaseUrl()
  if (!refreshToken || !base) return false
  try {
    const result = await plainFetch<Record<string, unknown>>(`${base}/identity/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { refreshToken },
    })
    const accessToken = extractVendeaseAccessToken(result)
    const nextRefresh = extractVendeaseRefreshToken(result)
    if (!accessToken || !nextRefresh) return false
    setVendeaseAccessToken(accessToken)
    setVendeaseRefreshToken(nextRefresh)
    if (typeof result.expiresIn === 'number' && result.expiresIn > 0) {
      setVendeaseAccessExpiresAt(Date.now() + result.expiresIn * 1000)
    }
    return true
  } catch (error) {
    if (httpStatus(error) === 401) clearVendeaseAccessToken()
    return false
  }
}

/** One refresh at a time. A second call with the old refresh token revokes the session. */
function refreshVendeaseSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = rotateVendeaseSession().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

function redirectToLogin() {
  if (!import.meta.client) return
  if (window.location.pathname.startsWith('/login')) return
  window.location.assign('/login')
}

function sendVendease<T>(url: string, options: FetchOptions): Promise<T> {
  const { _vendeaseRetried: _ignored, ...request } = options
  const accessToken = getVendeaseAccessToken()
  return $fetch<T>(url, {
    ...request,
    headers: mergeHeaders(
      {
        Authorization: accessToken ? `Bearer ${accessToken}` : '',
        'Content-Type': 'application/json',
      },
      request
    ),
  })
}

/**
 * Vendease API client (identity /customers cutover). Authorization: Bearer only.
 * Never attach vend Basic here. A 401 rotates the refresh token once and retries.
 */
export async function vendeaseFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  const isRefresh = url.includes('/identity/auth/refresh')
  if (!isRefresh && accessTokenIsDue(getVendeaseAccessToken())) {
    await refreshVendeaseSession()
  }
  try {
    return await sendVendease<T>(url, options)
  } catch (error) {
    if (isRefresh || options._vendeaseRetried || httpStatus(error) !== 401) throw error
    const refreshed = await refreshVendeaseSession()
    if (!refreshed) {
      redirectToLogin()
      throw error
    }
    return sendVendease<T>(url, { ...options, _vendeaseRetried: true })
  }
}

/** Plain fetch with no auth headers. */
export function plainFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  return $fetch<T>(url, options)
}
