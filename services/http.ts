import useAuthFetch from '~/composables/useAuthFetch'
import { getVendBasicCredentials, getVendeaseAccessToken } from './auth/session'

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

/**
 * Vendease API client (identity /customers cutover). Authorization: Bearer only.
 * Never attach vend Basic here.
 */
export function vendeaseFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  const accessToken = getVendeaseAccessToken()
  return $fetch<T>(url, {
    ...options,
    headers: mergeHeaders(
      {
        Authorization: accessToken ? `Bearer ${accessToken}` : '',
        'Content-Type': 'application/json',
      },
      options
    ),
  })
}

/** Plain fetch with no auth headers. */
export function plainFetch<T = any>(url: string, options: FetchOptions = {}): Promise<T> {
  return $fetch<T>(url, options)
}
