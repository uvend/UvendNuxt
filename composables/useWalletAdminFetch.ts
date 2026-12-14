export default async function fetch<T>(path: string, options: any = {}): Promise<T | any> {
    const token = localStorage.getItem('token')
    if (!token) {
        return { error: 'Unauthorized', statusCode: 401 }
    }

    const suffix = String(path || '').replace(/^\/+/, '')
    const { params, headers, ...rest } = options

    try {
        return await $fetch<T>(`/api/wallet-admin/${suffix}`, {
            ...rest,
            query: params ?? rest.query,
            headers: {
                Authorization: `Basic ${token}`,
                ...headers,
            },
        })
    } catch (error: any) {
        const statusCode = error?.statusCode || error?.response?.status || 500
        const data = error?.data
        const message = typeof data?.error === 'string' ? data.error : 'Wallet admin request failed'
        return {
            error: message,
            statusCode,
            statusText: error?.statusMessage,
        }
    }
}
