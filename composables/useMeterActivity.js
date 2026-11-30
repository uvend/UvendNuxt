import { fetchMyMeterInventory } from '~/services/customer'

/**
 * Shared meter fleet status (lastActivityAt → 30/40 day inactive).
 * Dashboard popup and meters index both call fetchAndCompute (5 min cache).
 */
export function useMeterActivity() {
    const metersWithLastVend = useState('metersWithLastVend', () => [])
    const inactive40Days = useState('inactive40Days', () => [])
    const lastFetch = useState('meterActivityLastFetch', () => null)
    const lastFetchCustomerId = useState('meterActivityLastCustomerId', () => null)
    const CACHE_MS = 5 * 60 * 1000 // 5 min cache

    const DAYS_INACTIVE = 30
    const DAYS_POPUP = 40
    const LOOKBACK_DAYS = 90

    function inventoryWindow() {
        const today = new Date()
        const start = new Date(today)
        start.setDate(today.getDate() - LOOKBACK_DAYS)
        const ymd = (d) => {
            const y = d.getFullYear()
            const m = String(d.getMonth() + 1).padStart(2, '0')
            const day = String(d.getDate()).padStart(2, '0')
            return `${y}-${m}-${day}`
        }
        return { startDate: ymd(start), endDate: ymd(today) }
    }

    async function fetchAndCompute(customerId, force = false) {
        if (!customerId) return
        const now = Date.now()
        const sameCustomer = String(lastFetchCustomerId.value) === String(customerId)
        if (
            !force
            && sameCustomer
            && lastFetch.value
            && now - lastFetch.value < CACHE_MS
        ) {
            return
        }

        try {
            const { startDate, endDate } = inventoryWindow()
            // customerId is for cache scoping only — /customers/me resolves context from JWT / act-as.
            const list = await fetchMyMeterInventory(
                { startDate, endDate },
                { daysInactive: DAYS_INACTIVE, daysPopup: DAYS_POPUP },
            )

            lastFetch.value = now
            lastFetchCustomerId.value = customerId
            metersWithLastVend.value = list
            inactive40Days.value = list.filter((m) => m.is40DaysInactive)
        } catch (e) {
            console.error('useMeterActivity fetch failed', e)
            metersWithLastVend.value = []
            inactive40Days.value = []
        }
    }

    return {
        metersWithLastVend,
        inactive40Days,
        fetchAndCompute,
        DAYS_INACTIVE,
        DAYS_POPUP,
        LOOKBACK_DAYS,
    }
}
