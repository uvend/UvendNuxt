import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'
import {
  getActAsCustomerPublicId,
  isAdminSession,
} from '../auth/session'

type FetchOptions = Record<string, any>

const ACT_AS_HEADER = 'X-Act-As-Customer'

/**
 * Portal reads under vendease `/customers/me/**`.
 *
 * - Customer session: Bearer only (no customer id in path, no act-as header).
 * - Admin in a customer portal: same paths + X-Act-As-Customer = public id.
 *
 * Do not use for meter info / block / tamper (those stay on VEND_URL + Basic).
 * Do not put the numeric Vue route id in the path — MYV-92 removed path ids for portal reads.
 */
export async function portalMeFetch<T = any>(path: string = '', options: FetchOptions = {}): Promise<T> {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }

  const suffix = String(path || '').replace(/^\/+/, '')
  const url = suffix ? `${base}/customers/me/${suffix}` : `${base}/customers/me`

  const headers: Record<string, string> = { ...(options.headers || {}) }
  // Helper is the only place that may set act-as — strip any caller value first.
  delete headers[ACT_AS_HEADER]
  delete headers['x-act-as-customer']

  if (isAdminSession()) {
    const publicId = getActAsCustomerPublicId()
    if (publicId) {
      headers[ACT_AS_HEADER] = publicId
    }
  }

  return vendeaseFetch<T>(url, {
    ...options,
    headers,
  })
}
