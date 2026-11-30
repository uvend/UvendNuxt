import { createService } from '../createService'
import * as v1 from './v1'
import * as v2 from './v2'

export const authService = createService('auth', { v1, v2 })
export {
  VEND_BASIC_TOKEN_KEY,
  VENDEASE_ACCESS_TOKEN_KEY,
  getVendBasicCredentials,
  setVendBasicCredentials,
  getVendeaseAccessToken,
  setVendeaseAccessToken,
  clearVendeaseAccessToken,
  extractVendeaseAccessToken,
} from './session'
