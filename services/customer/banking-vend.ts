/** Banking profiles and vend-options JSON for the admin customer modal. */

export const PROFILE_COUNT = 6
export const NONE_BANK = '__none__'
export const PK_BANK_PREFIX = '__pk:'

export const PAYMENT_PROFILE_USE_OPTIONS = [
  { value: '0', label: 'Bulk Bank Payments' },
  { value: '1', label: 'Manual Bank Payment' },
  { value: '2', label: 'Third Party Payment' },
  { value: '3', label: 'Commission Collection Only' },
  { value: '4', label: 'Block due to Faulty Info' },
  { value: '5', label: 'Not Used' },
] as const

export const BANK_ACCOUNT_TYPE_OPTIONS = [
  { value: '0', label: 'Cheque/Current' },
  { value: '1', label: 'Savings' },
] as const

const STRING_LIMITS = {
  BankAccountName: 30,
  BankAccountNumber: 50,
  BankBranchCode: 10,
  PaymentReference: 50,
  CompanyRegistrationNumber: 30,
  VatRegistrationNumber: 30,
  BankComments: 255,
} as const

export type ProfileDraft = {
  ProfileName: string
  bankChoice: string
  BankAccountName: string
  BankAccountNumber: string
  BankBranchCode: string
  BankAccountType: string
  PaymentReference: string
  PaymentProfileUse: string
  CommissionPercentage: string
  BillingStartDayOfMonth: string
  CommissionIncludedInBulkPayment: boolean
  CompanyRegistrationNumber: string
  VatRegistrationNumber: string
  BankComments: string
  BankAccountCrc: number
  loadedAccountNumber: string
}

export type VendDraft = {
  minElectricity: string
  minWater: string
  blockCreditTokenAsDebt: boolean
  vatIncluded: boolean
  allowCreditByAdmin: boolean
  freeTokens: string
}

type ProfileResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; error: string }

function str(value: unknown) {
  return value == null ? '' : String(value)
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function emptyProfileDraft(): ProfileDraft {
  return {
    ProfileName: '',
    bankChoice: NONE_BANK,
    BankAccountName: '',
    BankAccountNumber: '',
    BankBranchCode: '',
    BankAccountType: '0',
    PaymentReference: '',
    PaymentProfileUse: '0',
    CommissionPercentage: '0',
    BillingStartDayOfMonth: '26',
    CommissionIncludedInBulkPayment: false,
    CompanyRegistrationNumber: '',
    VatRegistrationNumber: '',
    BankComments: '',
    BankAccountCrc: 0,
    loadedAccountNumber: '',
  }
}

/** Six slots. Profile 0 starts as the Oakridge-style Default profile. */
export function createProfileDrafts(): ProfileDraft[] {
  return Array.from({ length: PROFILE_COUNT }, (_, index) => {
    const draft = emptyProfileDraft()
    if (index === 0) draft.ProfileName = 'Default'
    return draft
  })
}

export function emptyVendDraft(): VendDraft {
  return {
    minElectricity: '0',
    minWater: '0',
    blockCreditTokenAsDebt: false,
    vatIncluded: true,
    allowCreditByAdmin: false,
    freeTokens: '0',
  }
}

export function profileOptionLabel(draft: ProfileDraft, index: number) {
  const name = draft.ProfileName.trim()
  return name ? `(${index}) ${name}` : `(${index})`
}

export function isSavedBankChoice(choice: string) {
  return choice.startsWith(PK_BANK_PREFIX)
}

function draftFromProfile(
  profile: Record<string, unknown>,
  publicIdByPk: Record<number, string>,
): ProfileDraft {
  const pk = Number(profile.BankUniqueID)
  let bankChoice = NONE_BANK
  if (Number.isInteger(pk) && pk > 0) {
    bankChoice = publicIdByPk[pk] || `${PK_BANK_PREFIX}${pk}`
  }
  const accountNumber = str(profile.BankAccountNumber)
  return {
    ProfileName: str(profile.ProfileName),
    bankChoice,
    BankAccountName: str(profile.BankAccountName),
    BankAccountNumber: accountNumber,
    BankBranchCode: str(profile.BankBranchCode),
    BankAccountType: String(profile.BankAccountType ?? 0),
    PaymentReference: str(profile.PaymentReference),
    PaymentProfileUse: String(profile.PaymentProfileUse ?? 0),
    CommissionPercentage: String(profile.CommissionPercentage ?? 0),
    BillingStartDayOfMonth: String(profile.BillingStartDayOfMonth ?? 26),
    CommissionIncludedInBulkPayment: profile.CommissionIncludedInBulkPayment === true,
    CompanyRegistrationNumber: str(profile.CompanyRegistrationNumber),
    VatRegistrationNumber: str(profile.VatRegistrationNumber),
    BankComments: str(profile.BankComments),
    BankAccountCrc: Number.isInteger(profile.BankAccountCrc) ? Number(profile.BankAccountCrc) : 0,
    loadedAccountNumber: accountNumber,
  }
}

/**
 * Load six drafts. Profile 0's public `bankId` is the only catalog id the
 * customer payload names; other positive BankUniqueIDs stay as saved-bank choices.
 */
export function draftsFromDetail(detail: Record<string, unknown> | null | undefined): {
  drafts: ProfileDraft[]
  pkByPublicId: Record<string, number>
} {
  const raw = detail?.bankingprofiles
  const profiles = Array.isArray(raw) && raw.length === PROFILE_COUNT ? raw : null
  const pkByPublicId: Record<string, number> = {}
  const publicIdByPk: Record<number, string> = {}
  const bankId = typeof detail?.bankId === 'string' ? detail.bankId : ''
  const profile0Pk = Number(profiles?.[0]?.BankUniqueID)
  if (bankId && Number.isInteger(profile0Pk) && profile0Pk > 0) {
    pkByPublicId[bankId] = profile0Pk
    publicIdByPk[profile0Pk] = bankId
  }

  if (!profiles) {
    const drafts = createProfileDrafts()
    if (detail) {
      const accountNumber = str(detail.bankaccountnumber)
      drafts[0] = {
        ...drafts[0],
        bankChoice: bankId || NONE_BANK,
        BankAccountName: str(detail.bankaccountname),
        BankAccountNumber: accountNumber,
        BankBranchCode: str(detail.bankbranchcode),
        BankAccountType: String(detail.bankaccounttype ?? 0),
        PaymentReference: str(detail.paymentreference),
        PaymentProfileUse: String(detail.paymentprofileuse ?? 0),
        CommissionPercentage: String(detail.commissionpercentage ?? 0),
        BillingStartDayOfMonth: String(detail.billingstartdayofmonth ?? 26),
        CommissionIncludedInBulkPayment: detail.commissionincludedinbulkpayment === true,
        CompanyRegistrationNumber: str(detail.companyregistrationnumber),
        VatRegistrationNumber: str(detail.vatregistrationnumber),
        BankComments: str(detail.bankcomments),
        loadedAccountNumber: accountNumber,
      }
    }
    return { drafts, pkByPublicId }
  }

  return {
    drafts: profiles.map((profile) =>
      draftFromProfile(
        profile && typeof profile === 'object' ? (profile as Record<string, unknown>) : {},
        publicIdByPk,
      ),
    ),
    pkByPublicId,
  }
}

function integerField(label: string, raw: string, fallback: number) {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: true as const, value: fallback }
  const value = Number(trimmed)
  if (!Number.isInteger(value)) {
    return { ok: false as const, error: `${label} must be a whole number` }
  }
  return { ok: true as const, value }
}

function resolveBankUniqueId(
  choice: string,
  pkByPublicId: Record<string, number>,
): number | string {
  if (!choice || choice === NONE_BANK) return -1
  if (choice.startsWith(PK_BANK_PREFIX)) {
    const pk = Number(choice.slice(PK_BANK_PREFIX.length))
    return Number.isInteger(pk) ? pk : -1
  }
  if (Object.prototype.hasOwnProperty.call(pkByPublicId, choice)) {
    return pkByPublicId[choice]!
  }
  return choice
}

export function draftToProfile(
  draft: ProfileDraft,
  index: number,
  pkByPublicId: Record<string, number>,
): ProfileResult {
  const where = `Profile ${index}`
  for (const field of Object.keys(STRING_LIMITS) as (keyof typeof STRING_LIMITS)[]) {
    if (draft[field].length > STRING_LIMITS[field]) {
      return {
        ok: false,
        error: `${where}: ${field} must be ${STRING_LIMITS[field]} characters or fewer`,
      }
    }
  }

  const accountType = integerField('Bank account type', draft.BankAccountType, 0)
  if (!accountType.ok) return { ok: false, error: `${where}: ${accountType.error}` }
  const profileUse = integerField('Payment profile usage', draft.PaymentProfileUse, 0)
  if (!profileUse.ok) return { ok: false, error: `${where}: ${profileUse.error}` }
  const billingDay = integerField('Billing start day', draft.BillingStartDayOfMonth, 26)
  if (!billingDay.ok) return { ok: false, error: `${where}: ${billingDay.error}` }

  const commissionRaw = draft.CommissionPercentage.trim()
  const commission = commissionRaw === '' ? 0 : Number(commissionRaw)
  if (!Number.isFinite(commission)) {
    return { ok: false, error: `${where}: Commission % must be a number` }
  }

  const accountNumber = draft.BankAccountNumber
  const crc =
    accountNumber === ''
      ? 0
      : accountNumber === draft.loadedAccountNumber
        ? draft.BankAccountCrc
        : 0

  return {
    ok: true,
    value: {
      ProfileNumber: index,
      ProfileName: draft.ProfileName,
      BankUniqueID: resolveBankUniqueId(draft.bankChoice, pkByPublicId),
      BankAccountName: draft.BankAccountName,
      BankAccountNumber: accountNumber,
      BankBranchCode: draft.BankBranchCode,
      BankAccountType: accountType.value,
      PaymentReference: draft.PaymentReference,
      PaymentProfileUse: profileUse.value,
      CommissionPercentage: commission,
      BillingStartDayOfMonth: billingDay.value,
      CommissionIncludedInBulkPayment: draft.CommissionIncludedInBulkPayment === true,
      CompanyRegistrationNumber: draft.CompanyRegistrationNumber,
      VatRegistrationNumber: draft.VatRegistrationNumber,
      BankComments: draft.BankComments,
      HasValidBankDetails: accountNumber.trim() !== '',
      BankAccountCrc: crc,
    },
  }
}

function finiteNumber(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

/** Empty, missing, and unreadable JSON use the new-customer defaults (VAT on). */
export function vendDraftFromCustomParameters(raw: unknown): VendDraft {
  const defaults = emptyVendDraft()
  if (typeof raw !== 'string' || raw.trim() === '') return defaults

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return defaults
  }
  const root = asRecord(parsed)
  if (!root) return defaults

  const options = asRecord(root.Options) ?? {}
  const rules = asRecord(root.RuleExceptions) ?? {}
  const modern = root.Options != null || root.RuleExceptions != null
  const legacy =
    Object.prototype.hasOwnProperty.call(root, 'AllowCreditVendingByAdmin') ||
    Object.prototype.hasOwnProperty.call(root, 'BlockCreditTokenAsDebt')
  if (!modern && !legacy) return defaults

  const allow =
    rules.AllowCreditTokensViaAdmin ??
    rules.AllowCreditVendingByAdmin ??
    root.AllowCreditVendingByAdmin
  const block = options.BlockCreditTokenAsDebt ?? root.BlockCreditTokenAsDebt
  const vatPresent = Object.prototype.hasOwnProperty.call(
    options,
    'VendingServiceSurchargeIncludesVAT',
  )

  return {
    minElectricity: String(finiteNumber(options.MinimumVendingValueForElectricity, 0)),
    minWater: String(finiteNumber(options.MinimumVendingValueForWater, 0)),
    blockCreditTokenAsDebt: block === true,
    vatIncluded: vatPresent ? options.VendingServiceSurchargeIncludesVAT === true : false,
    allowCreditByAdmin: allow === true,
    freeTokens: String(finiteNumber(rules.FreeTokenOption, 0)),
  }
}

/** Always the modern shape. The legacy AllowCreditVendingByAdmin key is not written. */
export function customParametersFromVendDraft(draft: VendDraft): { ok: true; value: string } | { ok: false; error: string } {
  const electricity = finiteNumber(draft.minElectricity, NaN)
  const water = finiteNumber(draft.minWater, NaN)
  const freeTokens = finiteNumber(draft.freeTokens, NaN)
  if (!Number.isFinite(electricity)) {
    return { ok: false, error: 'Min electricity purchase must be a number' }
  }
  if (!Number.isFinite(water)) {
    return { ok: false, error: 'Min water purchase must be a number' }
  }
  if (!Number.isFinite(freeTokens)) {
    return { ok: false, error: 'Free tokens must be a number' }
  }

  const value = JSON.stringify({
    Options: {
      MinimumVendingValueForElectricity: electricity,
      MinimumVendingValueForWater: water,
      BlockCreditTokenAsDebt: draft.blockCreditTokenAsDebt === true,
      VendingServiceSurchargeIncludesVAT: draft.vatIncluded === true,
      ObjectType: 2,
    },
    RuleExceptions: {
      AllowCreditTokensViaAdmin: draft.allowCreditByAdmin === true,
      FreeTokenOption: freeTokens,
      ObjectType: 2,
    },
  })
  if (value.length > 1024) {
    return { ok: false, error: 'Vend options must be 1024 characters or fewer' }
  }
  return { ok: true, value }
}

export function copyDraft(draft: ProfileDraft): ProfileDraft {
  return clone(draft)
}
