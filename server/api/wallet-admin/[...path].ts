import { handleWalletAdminRequest } from '../../utils/walletAdminProxy.mjs'

export default defineEventHandler(async (event) => {
    const authorization = getHeader(event, 'authorization') || ''
    const method = (event.method || 'GET').toUpperCase()

    const result = await handleWalletAdminRequest({
        authorization,
        method,
        pathParam: getRouterParam(event, 'path'),
        query: getQuery(event),
        body: method === 'POST' ? await readBody(event) : undefined,
        env: process.env,
        validateUser: async ({ url, authorization: authHeader }) => {
            return await $fetch(url, {
                headers: { Authorization: authHeader },
            })
        },
        walletFetch: async ({ url, method: requestMethod, query, body, headers }) => {
            return await $fetch(url, {
                method: requestMethod,
                query,
                body,
                headers,
            })
        },
    })

    if (result.statusCode !== 200) {
        if (result.statusCode === 502) {
            console.error('wallet admin proxy request failed', result.statusCode)
        }
        setResponseStatus(event, result.statusCode)
        return result.body
    }

    return result.body
})
