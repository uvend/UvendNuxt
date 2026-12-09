import { getVendeaseUrl } from '../config'
import { vendeaseFetch } from '../http'

export type SurchargeCatalogItem = {
  id: number
  description: string | null
  beneficiary: number | null
  utilityType: number | null
  calculationMethod: number | null
  periodType: number | null
  value: number | null
  inceptionDate: string | null
  enabled: boolean | null
}

export const SURCHARGE_METHOD_PERCENT = 1
export const SURCHARGE_METHOD_FIXED = 2
export const PERIOD_MONTHLY = 1
export const PERIOD_EACH_TRANSACTION = 2

export const BENEFICIARY_OPTIONS = [
  { value: 0, label: 'Service provider', color: '#6366f1' },
  { value: 1, label: 'Customer', color: '#0ea5e9' },
] as const

export const UTILITY_OPTIONS = [
  { value: -1, label: 'Any', color: '#f97316' },
  { value: 0, label: 'Electricity', color: '#22c55e' },
  { value: 1, label: 'Water', color: '#3b82f6' },
  { value: 2, label: 'Gas', color: '#a855f7' },
] as const

export type SurchargeTreeNode = {
  key: string
  label: string
  color?: string
  selectedCount: number
  surchargeId?: number
  /** Highlighted in the complex levies tree. */
  selected?: boolean
  /** Already on the complex — picker rows are non-selectable. */
  added?: boolean
  children?: SurchargeTreeNode[]
}

export type AdminSurchargeListQuery = {
  page?: number
  limit?: number
  q?: string
}

const UNKNOWN_BENEFICIARY = 0
const UNKNOWN_UTILITY = -1

function vendeaseBase(): string {
  const base = getVendeaseUrl()
  if (!base) {
    throw new Error('VENDEASE_URL is not configured')
  }
  return base
}

function unwrapList<T>(result: any): { items: T[]; page: number; limit: number; total: number } {
  const root =
    result?.data && !Array.isArray(result.data) && Array.isArray(result.data.items)
      ? result.data
      : result
  const items = Array.isArray(root?.items) ? root.items : []
  return {
    items,
    page: Number(root?.page ?? result?.page ?? 1) || 1,
    limit: Number(root?.limit ?? result?.limit ?? items.length) || items.length || 20,
    total: Number(root?.total ?? result?.total ?? items.length) || items.length,
  }
}

function readField<T>(raw: Record<string, unknown>, ...keys: string[]): T | undefined {
  for (const key of keys) {
    if (key in raw) return raw[key] as T
  }
  return undefined
}

function readNumber(raw: Record<string, unknown>, ...keys: string[]): number | null {
  const value = readField<unknown>(raw, ...keys)
  if (value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function readBoolean(raw: Record<string, unknown>, ...keys: string[]): boolean | null {
  const value = readField<unknown>(raw, ...keys)
  if (value === null || value === undefined) return null
  return typeof value === 'boolean' ? value : null
}

function readString(raw: Record<string, unknown>, ...keys: string[]): string | null {
  const value = readField<unknown>(raw, ...keys)
  if (value === null || value === undefined) return null
  return typeof value === 'string' ? value : null
}

function formatInceptionDdMmYyyy(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const dd = String(date.getUTCDate()).padStart(2, '0')
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const yyyy = date.getUTCFullYear()
  return `${dd}-${mm}-${yyyy}`
}

function periodLabel(periodType: number | null): string {
  if (periodType === PERIOD_MONTHLY) return 'Once Monthly'
  if (periodType === PERIOD_EACH_TRANSACTION) return 'Each Transaction'
  return ''
}

function formatValue(item: SurchargeCatalogItem): string {
  if (item.value === null || item.value === undefined) return ''
  if (item.calculationMethod === SURCHARGE_METHOD_PERCENT) {
    return `${item.value.toFixed(2)}%`
  }
  return item.value.toFixed(2)
}

export function formatSurchargeLeafLabel(item: SurchargeCatalogItem): string {
  const description = (item.description ?? '').trim() || 'Surcharge'
  const valuePart = formatValue(item)
  const periodPart = periodLabel(item.periodType)
  const datePart = formatInceptionDdMmYyyy(item.inceptionDate)
  const inner = [valuePart, periodPart, datePart].filter(Boolean).join(' ')
  return `${description} (${inner} (ID:${item.id}))`
}

export function formatSurchargeLeafFallback(id: number): string {
  return `Surcharge (ID:${id})`
}

export function normalizeCatalogItem(raw: unknown): SurchargeCatalogItem | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const source = raw as Record<string, unknown>
  const id = readNumber(source, 'uniqueidentification', 'id')
  if (id === null || !Number.isInteger(id) || id <= 0) return null
  return {
    id,
    description: readString(source, 'description'),
    beneficiary: readNumber(source, 'beneficiary'),
    utilityType: readNumber(source, 'appliestoutilitytype', 'utilityType'),
    calculationMethod: readNumber(source, 'calculationmethod', 'calculationMethod'),
    periodType: readNumber(source, 'vendsurchargeperiodtype', 'periodType'),
    value: readNumber(source, 'surchargevalue', 'value'),
    inceptionDate: readString(source, 'inceptiondate', 'inceptionDate'),
    enabled: readBoolean(source, 'enabled'),
  }
}

/** GET /surcharges */
export async function listAdminSurcharges(params: AdminSurchargeListQuery = {}) {
  const result = await vendeaseFetch(`${vendeaseBase()}/surcharges`, {
    method: 'GET',
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
      ...(params.q ? { q: params.q } : {}),
    },
  })
  const page = unwrapList<unknown>(result)
  const items = page.items
    .map((row) => normalizeCatalogItem(row))
    .filter((row): row is SurchargeCatalogItem => row !== null)
  return { ...page, items }
}

export async function fetchAllAdminSurcharges(maxPages = 20) {
  const limit = 100
  let page = 1
  let total = Infinity
  const all: SurchargeCatalogItem[] = []
  while ((page - 1) * limit < total && page <= maxPages) {
    const batch = await listAdminSurcharges({ page, limit })
    all.push(...batch.items)
    total = batch.total
    if (!batch.items.length) break
    page += 1
  }
  return all
}

function beneficiaryLabel(value: number): string {
  return BENEFICIARY_OPTIONS.find((o) => o.value === value)?.label ?? `Beneficiary ${value}`
}

function attachSelectedCounts(node: SurchargeTreeNode): SurchargeTreeNode {
  if (node.surchargeId !== undefined) {
    return { ...node, selectedCount: node.selected ? 1 : 0 }
  }
  const children = node.children?.map((child) => attachSelectedCounts(child)) ?? []
  const selectedCount = children.reduce((sum, child) => sum + child.selectedCount, 0)
  return { ...node, children, selectedCount }
}

function emptyBranchForest(
  leavesByBranch: Map<string, SurchargeTreeNode[]>,
): SurchargeTreeNode[] {
  const branchKey = (beneficiary: number, utility: number) => `${beneficiary}:${utility}`
  for (const bucket of leavesByBranch.values()) {
    bucket.sort((a, b) => (a.surchargeId ?? 0) - (b.surchargeId ?? 0))
  }

  return BENEFICIARY_OPTIONS.map((beneficiary) => {
    const utilityChildren = UTILITY_OPTIONS.map((utility) => {
      const leaves = leavesByBranch.get(branchKey(beneficiary.value, utility.value)) ?? []
      return attachSelectedCounts({
        key: `utility:${beneficiary.value}:${utility.value}`,
        label: utility.label,
        color: utility.color,
        selectedCount: 0,
        children: leaves,
      })
    })
    return attachSelectedCounts({
      key: `beneficiary:${beneficiary.value}`,
      label: `${beneficiaryLabel(beneficiary.value)} as beneficiary`,
      color: beneficiary.color,
      selectedCount: 0,
      children: utilityChildren,
    })
  })
}

/** Levies tab: only surcharges already selected on the complex. */
export function buildSurchargeTree(
  selectedIds: number[],
  catalog: SurchargeCatalogItem[],
  highlightedId: number | null = null,
): SurchargeTreeNode[] {
  const selected = normalizeDistinctPositive(selectedIds)
  const catalogById = new Map(catalog.map((item) => [item.id, item]))
  const leavesByBranch = new Map<string, SurchargeTreeNode[]>()
  const branchKey = (beneficiary: number, utility: number) => `${beneficiary}:${utility}`

  for (const id of selected) {
    const item = catalogById.get(id)
    const beneficiary = item?.beneficiary ?? UNKNOWN_BENEFICIARY
    const utility =
      item?.utilityType === null || item?.utilityType === undefined
        ? UNKNOWN_UTILITY
        : item.utilityType
    const key = branchKey(beneficiary, utility)
    const bucket = leavesByBranch.get(key) ?? []
    bucket.push({
      key: `leaf:${id}`,
      label: item ? formatSurchargeLeafLabel(item) : formatSurchargeLeafFallback(id),
      surchargeId: id,
      selected: highlightedId === id,
      selectedCount: 1,
    })
    leavesByBranch.set(key, bucket)
  }

  return emptyBranchForest(leavesByBranch)
}

/** Catalog picker: full catalog (optionally filtered), with Added on selected ids. */
export function buildCatalogPickerTree(
  catalog: SurchargeCatalogItem[],
  selectedIds: number[],
  highlightedId: number | null = null,
): SurchargeTreeNode[] {
  const selectedSet = new Set(normalizeDistinctPositive(selectedIds))
  const leavesByBranch = new Map<string, SurchargeTreeNode[]>()
  const branchKey = (beneficiary: number, utility: number) => `${beneficiary}:${utility}`

  for (const item of catalog) {
    const beneficiary = item.beneficiary ?? UNKNOWN_BENEFICIARY
    const utility =
      item.utilityType === null || item.utilityType === undefined ? UNKNOWN_UTILITY : item.utilityType
    const key = branchKey(beneficiary, utility)
    const bucket = leavesByBranch.get(key) ?? []
    const added = selectedSet.has(item.id)
    bucket.push({
      key: `leaf:${item.id}`,
      label: formatSurchargeLeafLabel(item),
      surchargeId: item.id,
      selected: !added && highlightedId === item.id,
      added,
      // Branch counts in the picker are catalog size under that branch.
      selectedCount: 1,
    })
    leavesByBranch.set(key, bucket)
  }

  return emptyBranchForest(leavesByBranch)
}

function normalizeDistinctPositive(ids: unknown): number[] {
  const raw = Array.isArray(ids) ? ids : []
  const out: number[] = []
  const seen = new Set<number>()
  for (const entry of raw) {
    const n = Number(entry)
    if (!Number.isInteger(n) || n <= 0 || seen.has(n)) continue
    seen.add(n)
    out.push(n)
  }
  return out
}

export function filterCatalogForPicker(
  catalog: SurchargeCatalogItem[],
  searchQuery: string,
): SurchargeCatalogItem[] {
  const q = searchQuery.trim().toLowerCase()
  if (!q) return catalog
  return catalog.filter((item) => {
    const description = (item.description ?? '').toLowerCase()
    if (description.includes(q)) return true
    return String(item.id).includes(q)
  })
}

export function canAddSurcharge(selectedIds: number[]): boolean {
  return normalizeDistinctPositive(selectedIds).length < 10
}