import { createService } from '../createService'
import * as v1 from './v1'
import * as v2 from './v2'

export const customerService = createService('customer', { v1, v2 })
export { portalMeFetch } from './portal'
export {
  getMe,
  getMyActivity,
  getMyActivitySummary,
  getMyActivitySummaryPdf,
  getMyComplexes,
  getMyComplexActivitySummary,
  mapPortalActivityRow,
  unwrapActivityPage,
  unwrapActivitySummary,
  unwrapComplexList,
} from './activity'
export {
  getMyInstallation,
  getMyInstallations,
  getMyComplex,
  getMyMeter,
  getMyMeters,
  getMyMeterActivity,
  getMyMeterActivitySummary,
  mapInstallationIdentity,
  resolveMeterRouteIdentity,
  fetchAllMyMeterActivity,
  unwrapMeterInventory,
  mapMeterInventoryItem,
  mapUtilityTypeLabel,
  fetchMyMeterInventory,
} from './meters'
export {
  listAdminCustomers,
  getAdminCustomer,
  createAdminCustomer,
  updateAdminCustomer,
  listAdminCustomerGroups,
  fetchAllAdminCustomerGroups,
  fetchAllAdminBanks,
  vendeaseErrorStatus,
  vendeaseErrorMessage,
} from './admin'
export {
  listAdminCustomerComplexes,
  getAdminComplex,
  createAdminComplex,
  updateAdminComplex,
  listAdminComplexGroups,
  fetchAllAdminComplexGroups,
  emptyComplexVend,
  normalizeSurchargeIds,
  DEFAULT_COMPLEX_SURCHARGE_ID,
  MAX_COMPLEX_SURCHARGES,
  FREE_TOKEN_OPTIONS,
} from './complex'
export type {
  AdminCustomerListQuery,
  AdminCustomerListItem,
  AdminCustomerDetail,
  AdminCustomerMainInfoInput,
  AdminCustomerGroupListItem,
} from './admin'
export type {
  ComplexVend,
  AdminComplexListItem,
  AdminComplexDetail,
  AdminComplexInput,
  AdminComplexGroupListItem,
  AdminComplexListQuery,
  AdminComplexGroupListQuery,
} from './complex'
export {
  listCustomerComplexGroups,
  createCustomerComplexGroup,
  updateCustomerComplexGroup,
  getCustomerDisplayName,
} from './complex-groups'
export type { CustomerComplexGroup } from './complex-groups'
export {
  ACCOUNT_STATUS_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  TITLE_OPTIONS,
  labelForAccountStatus,
  labelForCustomerType,
  labelForTitle,
} from './customer-enums'
