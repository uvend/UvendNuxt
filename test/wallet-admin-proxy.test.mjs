import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
    adminPath,
    handleWalletAdminRequest,
    isAllowedAdminRoute,
} from '../server/utils/walletAdminProxy.mjs'

const ENV = {
    VEND_URL: 'https://vend.example',
    WALLET_API_URL: 'https://wallet.example',
    WALLET_ADMIN_KEY: 'test-admin-key',
}

describe('wallet admin path allowlist', () => {
    it('accepts used admin routes and rejects others', () => {
        assert.equal(isAllowedAdminRoute('GET', 'accounts'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/search'), true)
        assert.equal(isAllowedAdminRoute('GET', 'transactions'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123/meters'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123/meter/valid'), true)
        assert.equal(isAllowedAdminRoute('POST', 'accounts/123/meter'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123/transactions'), true)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123/payments'), true)

        assert.equal(isAllowedAdminRoute('POST', 'accounts'), false)
        assert.equal(isAllowedAdminRoute('GET', 'accounts/123/meter'), false)
        assert.equal(isAllowedAdminRoute('DELETE', 'accounts/123'), false)
        assert.equal(isAllowedAdminRoute('GET', 'secrets'), false)
        assert.equal(adminPath('../etc/passwd'), null)
    })
})

describe('wallet admin proxy handler', () => {
    it('returns 401 when Authorization is missing', async () => {
        const result = await handleWalletAdminRequest({
            authorization: '',
            method: 'GET',
            pathParam: 'accounts',
            env: ENV,
            validateUser: async () => {
                throw new Error('should not run')
            },
            walletFetch: async () => {
                throw new Error('should not run')
            },
        })
        assert.equal(result.statusCode, 401)
        assert.deepEqual(result.body, { error: 'Unauthorized' })
    })

    it('returns 403 for a customer login', async () => {
        const result = await handleWalletAdminRequest({
            authorization: 'Basic customer-token',
            method: 'GET',
            pathParam: 'accounts',
            env: ENV,
            validateUser: async () => ({ userInfo: { userType: 'Customer' } }),
            walletFetch: async () => {
                throw new Error('should not run')
            },
        })
        assert.equal(result.statusCode, 403)
        assert.deepEqual(result.body, { error: 'Forbidden' })
    })

    it('forwards Administration requests with the admin key', async () => {
        let forwarded
        const result = await handleWalletAdminRequest({
            authorization: 'Basic admin-token',
            method: 'GET',
            pathParam: 'accounts',
            query: { page: '1' },
            env: ENV,
            validateUser: async () => ({ userInfo: { userType: 'Administration' } }),
            walletFetch: async (request) => {
                forwarded = request
                return { accounts: [] }
            },
        })
        assert.equal(result.statusCode, 200)
        assert.deepEqual(result.body, { accounts: [] })
        assert.equal(forwarded.url, 'https://wallet.example/admin/accounts')
        assert.equal(forwarded.headers['X-Wallet-Admin-Key'], 'test-admin-key')
        assert.deepEqual(forwarded.query, { page: '1' })
    })

    it('returns 404 for a disallowed path', async () => {
        const result = await handleWalletAdminRequest({
            authorization: 'Basic admin-token',
            method: 'GET',
            pathParam: 'future-admin-route',
            env: ENV,
            validateUser: async () => ({ userInfo: { userType: 'Administration' } }),
            walletFetch: async () => {
                throw new Error('should not run')
            },
        })
        assert.equal(result.statusCode, 404)
        assert.deepEqual(result.body, { error: 'Not found' })
    })

    it('passes through upstream 4xx responses', async () => {
        const result = await handleWalletAdminRequest({
            authorization: 'Basic admin-token',
            method: 'GET',
            pathParam: 'accounts/missing',
            env: ENV,
            validateUser: async () => ({ userInfo: { userType: 'Administration' } }),
            walletFetch: async () => {
                const error = new Error('Not found')
                error.statusCode = 404
                error.data = { error: 'Account not found' }
                throw error
            },
        })
        assert.equal(result.statusCode, 404)
        assert.deepEqual(result.body, { error: 'Account not found' })
    })
})
