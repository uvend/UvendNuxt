const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

function deny(event: Parameters<typeof setResponseStatus>[0], statusCode: number, error: string) {
    setResponseStatus(event, statusCode, error)
    return { error }
}

function adminPath(raw: string | string[] | undefined): string | null {
    const joined = Array.isArray(raw) ? raw.join('/') : String(raw || '')
    let decoded = joined
    try {
        decoded = decodeURIComponent(joined)
    } catch {
        return null
    }
    const segments = decoded.split('/')
    if (segments.length === 0 || segments.some((segment) => !SAFE_SEGMENT.test(segment))) {
        return null
    }
    return segments.join('/')
}

export default defineEventHandler(async (event) => {
    const authorization = getHeader(event, 'authorization') || ''
    if (!authorization.startsWith('Basic ') || authorization.length > 512) {
        return deny(event, 401, 'Unauthorized')
    }

    const method = (event.method || 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'POST') {
        return deny(event, 405, 'Method not allowed')
    }

    const vendUrl = (process.env.VEND_URL || '').replace(/\/$/, '')
    const walletUrl = (process.env.WALLET_API_URL || '').replace(/\/$/, '')
    const adminKey = process.env.WALLET_ADMIN_KEY || ''
    if (!vendUrl || !walletUrl || !adminKey) {
        console.error('wallet admin proxy is not configured')
        return deny(event, 401, 'Unauthorized')
    }

    const path = adminPath(getRouterParam(event, 'path'))
    if (!path) {
        return deny(event, 404, 'Not found')
    }

    let profile: { userInfo?: { userType?: string } } | null = null
    try {
        profile = await $fetch(`${vendUrl}/user/VendUserFunctions/ValidateUser`, {
            headers: { Authorization: authorization },
        })
    } catch {
        return deny(event, 401, 'Unauthorized')
    }

    if (profile?.userInfo?.userType !== 'Administration') {
        return deny(event, 403, 'Forbidden')
    }

    try {
        return await $fetch(`${walletUrl}/admin/${path}`, {
            method,
            query: getQuery(event),
            body: method === 'POST' ? await readBody(event) : undefined,
            headers: {
                'X-Wallet-Admin-Key': adminKey,
            },
        })
    } catch (error: any) {
        console.error('wallet admin proxy request failed', error?.statusCode || error?.response?.status || 502)
        return deny(event, 502, 'Wallet admin request failed')
    }
})
