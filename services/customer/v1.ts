import { getAdminAuth, getApiUrl, getCustomerApi } from '../config'
import { authFetch, plainFetch } from '../http'

function customerApiBase(): string {
  let baseUrl = getCustomerApi()
  if (!baseUrl) {
    throw new Error('CUSTOMER_API is not configured')
  }

  // If the URL contains two domains concatenated, extract the first one
  if (baseUrl.includes('https://') && baseUrl.indexOf('https://', 8) !== -1) {
    baseUrl = baseUrl.substring(0, baseUrl.indexOf('https://', 8))
  }

  if (!baseUrl.endsWith('/')) {
    baseUrl += '/'
  }

  return baseUrl
}

export async function listCustomers(params: {
  page?: number
  limit?: number
  search?: string
} = {}) {
  const response: any = await authFetch(`${customerApiBase()}customer`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
      search: params.search ?? '',
    },
  })

  // CUSTOMER_API returns { status: 'success', data: [{ uniqueidentification, ... }] }.
  // Also accept { items: [...] } / bare arrays; always expose `items` with a stable `id`.
  const rows: any[] = Array.isArray(response)
    ? response
    : Array.isArray(response?.items)
      ? response.items
      : Array.isArray(response?.data)
        ? response.data
        : []

  const items = rows.map((row) => ({
    ...row,
    id: row?.id ?? row?.uniqueidentification ?? row?.uniqueIdentification,
  }))

  return { ...(response && !Array.isArray(response) ? response : {}), items }
}

export async function getCustomerMeterInstallationList(customerUnique: string | number) {
  return authFetch(`${getApiUrl()}/AdminSystem/Customer/GetCustomerMeterInstallationList`, {
    method: 'GET',
    params: {
      CustomerUnique: customerUnique,
    },
    headers: {
      Authorization: `Basic ${getAdminAuth()}`,
    },
  })
}

export async function getMeterTenant(meterNumber: string) {
  return plainFetch(`${customerApiBase()}meter/${encodeURIComponent(meterNumber)}/tenant`, {
    method: 'GET',
  })
}

export async function updateMeterTenant(
  meterNumber: string,
  body: { firstname?: string; emailaddress?: string }
) {
  return plainFetch(`${customerApiBase()}meter/${encodeURIComponent(meterNumber)}/tenant`, {
    method: 'PATCH',
    body,
  })
}
