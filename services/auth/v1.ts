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
