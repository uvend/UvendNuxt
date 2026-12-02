import { createService } from '../createService'
import * as v1 from './v1'
import * as v2 from './v2'

export const authService = createService('auth', { v1, v2 })
export {
  VEND_BASIC_TOKEN_KEY,
  VENDEASE_ACCESS_TOKEN_KEY,
  ACT_AS_CUSTOMER_PUBLIC_ID_KEY,
  LAST_ACT_AS_CUSTOMER_PUBLIC_ID_KEY,
  getVendBasicCredentials,
  setVendBasicCredentials,
  getVendeaseAccessToken,
  setVendeaseAccessToken,
  clearVendeaseAccessToken,
  markVendeaseAdminLoginFailed,
  isVendeaseAdminLoginFailed,
  setVendeaseAdminVendOnly,
  isVendeaseAdminVendOnly,
  clearVendeaseAdminLoginFailure,
  extractVendeaseAccessToken,
  isAdminSession,
  getActAsCustomerPublicId,
  setActAsCustomerPublicId,
  clearActAsCustomerPublicId,
  getLastActAsCustomerPublicId,
  setLastActAsCustomerPublicId,
  clearLastActAsCustomerPublicId,
  resolveCustomerPublicId,
} from './session'
