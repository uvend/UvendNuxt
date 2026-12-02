/** Legacy AdminSystem int maps for customer Main Info (not in vendease enums.ts). */

export const ACCOUNT_STATUS_OPTIONS = [
  { value: 0, label: 'Active' },
  { value: 1, label: 'Deactivated' },
  { value: 2, label: 'Blocked' },
] as const

export const CUSTOMER_TYPE_OPTIONS = [
  { value: 0, label: 'Property Administrator' },
  { value: 1, label: 'Meter Device Reseller' },
] as const

export const TITLE_OPTIONS = [
  { value: 0, label: 'None' },
  { value: 1, label: 'MR' },
  { value: 2, label: 'MRS' },
  { value: 3, label: 'MISS' },
  { value: 4, label: 'DR' },
  { value: 5, label: 'PROF' },
] as const

export function labelForAccountStatus(value: unknown): string {
  const n = Number(value)
  return ACCOUNT_STATUS_OPTIONS.find((o) => o.value === n)?.label ?? String(value ?? '—')
}

export function labelForCustomerType(value: unknown): string {
  const n = Number(value)
  return CUSTOMER_TYPE_OPTIONS.find((o) => o.value === n)?.label ?? String(value ?? '—')
}

export function labelForTitle(value: unknown): string {
  const n = Number(value)
  return TITLE_OPTIONS.find((o) => o.value === n)?.label ?? String(value ?? '—')
}
