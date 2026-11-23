import { getAeonApi } from '../config'
import { authFetch } from '../http'
import { checkFile as checkFileV1 } from './v1'

/** Aeon API v2. Uses AEON_API when set, otherwise statement-api via v1. */
export async function checkFile(file: File | Blob, options: { signal?: AbortSignal } = {}) {
  const base = getAeonApi()
  if (!base) return checkFileV1(file, options)

  const formData = new FormData()
  formData.append('file', file)

  return authFetch(`${base}/aeon/check`, {
    method: 'POST',
    body: formData,
    signal: options.signal,
  })
}
