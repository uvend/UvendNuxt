import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type InstallationTenant = {
  meterNumber: string
  installationId: string
  firstname: string | null
  surname: string | null
  emailaddress: string | null
}

export type InstallationTenantInput = {
  firstname?: string | null
  surname?: string | null
  emailaddress?: string | null
}

function tenantUrl(meterNumber: string) {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }
  return `${base}/installations/by-meter/${encodeURIComponent(meterNumber)}/tenant`
}

/**
 * Vendease GET /installations/by-meter/{meterNumber}/tenant
 * Not under /customers/me — Bearer only; no X-Act-As-Customer.
 */
export async function getTenantByMeter(meterNumber: string) {
  return vendeaseFetch<InstallationTenant>(tenantUrl(meterNumber), {
    method: 'GET',
  })
}

/**
 * Vendease PATCH /installations/by-meter/{meterNumber}/tenant
 * Admin needs installations:write. Customer may only update an owned meter.
 */
export async function updateTenantByMeter(
  meterNumber: string,
  body: InstallationTenantInput,
) {
  return vendeaseFetch<InstallationTenant>(tenantUrl(meterNumber), {
    method: 'PATCH',
    body,
  })
}
