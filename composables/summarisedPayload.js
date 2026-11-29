/** Normalises admin meter-statement responses (legacy uses `data`, Kenya admin uses `responseData`). */
export function summarisedPayload(result) {
    const raw = result?.data ?? result?.responseData ?? {}
    return normaliseSummarisedPayload(raw)
}

function normaliseSummarisedPayload(payload) {
    if (!payload || typeof payload !== 'object') return {}
    const out = { ...payload }

    if (Array.isArray(out.transactionData)) {
        out.transactionData = transactionArrayToLegacyMap(out.transactionData)
    } else if (out.transactionData && typeof out.transactionData === 'object') {
        // UAT statement-api often returns a meter map whose nested txns are still camelCase
        out.transactionData = normaliseTransactionDataMap(out.transactionData)
    }

    if (!out.summary && kenyaLooksLikeFlatTotals(out)) {
        out.summary = buildSummaryFromKenyaFlat(out)
    }

    return out
}

function normaliseTransactionDataMap(map) {
    const next = {}
    for (const [key, meterData] of Object.entries(map)) {
        if (!meterData || typeof meterData !== 'object') {
            next[key] = meterData
            continue
        }
        const txns = Array.isArray(meterData.transactions) ? meterData.transactions : []
        const needsNorm = txns.some(
            (t) =>
                t &&
                (t.meterNumber != null ||
                    t.tenderedAmount != null ||
                    t.utilityType != null ||
                    t.installationUniqueId != null ||
                    t.transactionDate != null)
        )
        if (!needsNorm) {
            next[key] = meterData
            continue
        }
        next[key] = {
            ...meterData,
            complexDescription:
                meterData.complexDescription ?? meterData.complexName ?? meterData.complexdescription,
            complexuniqueid:
                meterData.complexuniqueid ?? meterData.complexUniqueId ?? meterData.complexId,
            transactions: txns.map(kenyaRowToLegacyTxn),
        }
    }
    return next
}

function kenyaLooksLikeFlatTotals(p) {
    return (
        p.totalAmountTendered != null
        || p.transactionEntryCount != null
        || (Array.isArray(p.tokenStatistics) && p.tokenStatistics.length > 0)
    )
}

function transactionArrayToLegacyMap(rows) {
    const map = {}
    for (const row of rows) {
        const key = String(row.meterNumber ?? row.meternumber ?? 'unknown')
        if (!map[key]) map[key] = { transactions: [] }
        map[key].transactions.push(kenyaRowToLegacyTxn(row))
    }
    return map
}

function kenyaRowToLegacyTxn(row) {
    const util = String(row.utilityType ?? row.utilitytype ?? '').toLowerCase()
    const utilitytype =
        typeof row.utilitytype === 'number'
            ? row.utilitytype
            : util === 'water'
              ? 1
              : util === 'gas'
                ? 2
                : 0
    const addr = row.installationAdress ?? row.installationAddress
    const address0 = Array.isArray(addr) ? (addr[0] ?? '') : (addr ?? row.address0 ?? '')
    const num = (v) => {
        if (v == null || v === '') return 0
        const n = parseFloat(String(v).replace(/,/g, ''))
        return Number.isFinite(n) ? n : 0
    }
    return {
        ...row,
        meternumber: row.meternumber ?? row.meterNumber,
        meterinstallationuniqueid:
            row.meterinstallationuniqueid ?? row.installationUniqueId,
        installationUniqueId: row.installationUniqueId ?? row.meterinstallationuniqueid,
        complexDescription: row.complexDescription ?? row.complexName,
        complexuniqueid: row.complexuniqueid ?? row.complexUniqueId,
        address0,
        utilitytype,
        tenderedamount: num(row.tenderedamount ?? row.tenderedAmount),
        totalunitsissued: num(row.totalunitsissued ?? row.totalUnitsIssued),
        row_creation_date: row.row_creation_date ?? row.transactionDate,
        uniqueidentification: row.uniqueidentification ?? row.transactionUniqueId,
        vendCommissionAmount: num(row.vendCommissionAmount ?? row.commissionAmount),
    }
}

function buildSummaryFromKenyaFlat(p) {
    const num = (v) => {
        if (v == null || v === '') return 0
        const n = parseFloat(String(v).replace(/,/g, ''))
        return Number.isFinite(n) ? n : 0
    }
    const utilities = {}
    if (Array.isArray(p.tokenStatistics)) {
        for (const ts of p.tokenStatistics) {
            const ut = ts.utilityType || 'Any'
            utilities[ut] = { ...ts }
        }
    }
    return {
        managedTenredAmount: num(p.managedTenderAmount),
        nonManagedTenredAmount: num(p.nonManagedTenderAmount),
        tenderedamount: num(p.totalAmountTendered),
        surcharge0AmountInclVat: num(p.surchargeToServiceProvider),
        vendCommissionAmountIncVat: num(p.commissionAmount),
        vendRefund: num(p.amountPayableToCustomer),
        nonManagedTenderedAmountToVendor: num(p.nonManagedTenderAmount),
        grossvendamount: num(p.totalAmountTendered),
        vendamount: num(p.totalAmountTendered),
        vendCommission: { rate: num(p.commissionPercentage) },
        utilities
    }
}
