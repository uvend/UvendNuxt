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
  getMyMeterActivity,
  getMyMeterActivitySummary,
  mapInstallationIdentity,
  resolveMeterRouteIdentity,
  fetchAllMyMeterActivity,
} from './meters'
