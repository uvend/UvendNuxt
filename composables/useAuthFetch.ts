import { getVendBasicCredentials } from '~/services/auth/session'

/**
 * Default authenticated fetch for statement-api and other Basic consumers.
 * Uses ValidateUser Basic credentials from localStorage (`token`).
 * Do not use this for vendease routes — use vendeaseFetch (Bearer) instead.
 */
export default function fetch<T>(url: string, options: any = {}) {
  const token = getVendBasicCredentials()
  return $fetch<T>(url, {
    ...options,
    headers: {
      Authorization: token ? `Basic ${token}` : '',
      ...options.headers,
    },
  })
}
