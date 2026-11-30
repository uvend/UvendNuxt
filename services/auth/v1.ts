import { getVendUrl, getVendeaseUrl } from '../config'
import { plainFetch } from '../http'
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

/**
 * Customer-only vendease identity login. Do not send vend Basic here.
 * Body uses actor "customer"; JWT usertype is 10 on the issued token.
 */
export async function loginVendeaseCustomer(username: string, password: string) {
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
      actor: 'customer',
    },
  })

  const accessToken = extractVendeaseAccessToken(result)
  if (!accessToken) {
    throw new Error('Vendease login response is missing an access token')
  }

  return { result, accessToken }
}
