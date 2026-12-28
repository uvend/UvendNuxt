const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

/** Routes the admin UI actually uses. Method must match. */
const ALLOWED_ROUTES = [
    { method: 'GET', pattern: /^accounts$/ },
    { method: 'GET', pattern: /^accounts\/search$/ },
    { method: 'GET', pattern: /^transactions$/ },
    { method: 'GET', pattern: /^accounts\/[^/]+$/ },
    { method: 'GET', pattern: /^accounts\/[^/]+\/meters$/ },
    { method: 'GET', pattern: /^accounts\/[^/]+\/meter\/valid$/ },
    { method: 'POST', pattern: /^accounts\/[^/]+\/meter$/ },
    { method: 'GET', pattern: /^accounts\/[^/]+\/transactions$/ },
    { method: 'GET', pattern: /^accounts\/[^/]+\/payments$/ },
]

export function adminPath(raw) {
    const joined = Array.isArray(raw) ? raw.join('/') : String(raw || '')
    let decoded = joined
    try {
        decoded = decodeURIComponent(joined)
    } catch {
        return null
    }
    const segments = decoded.split('/').filter(Boolean)
    if (segments.length === 0 || segments.some((segment) => !SAFE_SEGMENT.test(segment))) {
        return null
    }
    return segments.join('/')
}

export function isAllowedAdminRoute(method, path) {
    if (!path) {
        return false
    }
    const normalizedMethod = String(method || 'GET').toUpperCase()
    return ALLOWED_ROUTES.some(
        (route) => route.method === normalizedMethod && route.pattern.test(path)
    )
}

/**
 * Core wallet-admin proxy logic (testable without Nitro).
 * @returns {{ statusCode: number, body: any, forwardHeaders?: Record<string, string> }}
 */
export async function handleWalletAdminRequest({
    authorization = '',
    method = 'GET',
    pathParam,
    query,
    body,
    env = {},
    validateUser,
    walletFetch,
}) {
    if (!authorization.startsWith('Basic ') || authorization.length > 512) {
        return { statusCode: 401, body: { error: 'Unauthorized' } }
    }

    const normalizedMethod = String(method || 'GET').toUpperCase()
    if (normalizedMethod !== 'GET' && normalizedMethod !== 'POST') {
        return { statusCode: 405, body: { error: 'Method not allowed' } }
    }

    const vendUrl = String(env.VEND_URL || '').replace(/\/$/, '')
    const walletUrl = String(env.WALLET_API_URL || '').replace(/\/$/, '')
    const adminKey = String(env.WALLET_ADMIN_KEY || '')
    if (!vendUrl || !walletUrl || !adminKey) {
        return { statusCode: 401, body: { error: 'Unauthorized' } }
    }

    const path = adminPath(pathParam)
    if (!path || !isAllowedAdminRoute(normalizedMethod, path)) {
        return { statusCode: 404, body: { error: 'Not found' } }
    }

    let profile
    try {
        profile = await validateUser({
            url: `${vendUrl}/user/VendUserFunctions/ValidateUser`,
            authorization,
        })
    } catch {
        return { statusCode: 401, body: { error: 'Unauthorized' } }
    }

    if (profile?.userInfo?.userType !== 'Administration') {
        return { statusCode: 403, body: { error: 'Forbidden' } }
    }

    try {
        const data = await walletFetch({
            url: `${walletUrl}/admin/${path}`,
            method: normalizedMethod,
            query,
            body: normalizedMethod === 'POST' ? body : undefined,
            headers: {
                'X-Wallet-Admin-Key': adminKey,
            },
        })
        return { statusCode: 200, body: data }
    } catch (error) {
        const statusCode = Number(error?.statusCode || error?.response?.status || 0)
        if (statusCode >= 400 && statusCode < 500) {
            const upstreamBody = error?.data ?? error?.response?._data
            return {
                statusCode,
                body:
                    upstreamBody && typeof upstreamBody === 'object'
                        ? upstreamBody
                        : { error: error?.statusMessage || 'Request failed' },
            }
        }
        return { statusCode: 502, body: { error: 'Wallet admin request failed' } }
    }
}
