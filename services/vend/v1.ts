import { getVendOperatorId, getVendTerminalId, getVendUrl } from '../config'
import { authFetch, vendBasicFetch } from '../http'

function apiUserParams() {
  return {
    'ApiUserParams.TerminalID': getVendTerminalId(),
    'ApiUserParams.OperatorID': getVendOperatorId(),
    'ApiUserParams.RequestID': new Date(),
  }
}

/** Kept for admin/legacy paths; customer history must keep using statement-api (not this). */
export async function getMeterReport(params: Record<string, any>) {
  return authFetch(`${getVendUrl()}/MeterVend/GetMeterReport`, {
    method: 'GET',
    params,
  })
}

/** Vend host + Basic from ValidateUser — vendease JWT is not accepted here. */
export async function getMeterInfo(meterNumber: string) {
  return vendBasicFetch(`${getVendUrl()}/MeterVend/GetMeterInfo`, {
    method: 'GET',
    params: {
      MeterNumber: meterNumber,
      ...apiUserParams(),
    },
  })
}

export async function setMeterBlockState(meterNumber: string, block: boolean) {
  return vendBasicFetch(`${getVendUrl()}/MeterVend/SetMeterBlockState`, {
    method: 'GET',
    params: {
      Block: block,
      MeterNumber: meterNumber,
      ...apiUserParams(),
    },
  })
}

export async function getMeterTamperToken(meterNumber: string) {
  return vendBasicFetch(`${getVendUrl()}/MeterVend/GetMeterTamperToken`, {
    method: 'GET',
    params: {
      MeterNumber: meterNumber,
      ...apiUserParams(),
    },
  })
}
