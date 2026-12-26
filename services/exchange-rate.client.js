const DomainError = require('./domain-error');
const cache = new Map();
const TTL = 10 * 60 * 1000;

async function getRate(currency = 'EUR') {
    if (currency !== 'EUR') throw new DomainError('ValidationError', 'Currency must be EUR.');
    const base = process.env.EXCHANGE_RATE_BASE_URL || 'https://open.er-api.com/v6/latest/';
    const key = base + currency;
    const stored = cache.get(key);
    if (stored && Date.now() - stored.time < TTL) return stored.data;
    try {
        const response = await fetch(new URL(currency, base.endsWith('/') ? base : base + '/'),
            { signal: AbortSignal.timeout(5000) });
        if (response.status === 404) throw new DomainError('NotFound', 'Exchange rate not found.');
        if (!response.ok) throw new DomainError('BadGateway', 'Exchange rate service failed.');
        const body = await response.json();
        if (body.result === 'error' && body['error-type'] === 'unsupported-code') {
            throw new DomainError('NotFound', 'Exchange rate not found.');
        }
        if (body.result !== 'success' || typeof body.rates?.KZT !== 'number' || !Number.isFinite(body.rates.KZT) || body.rates.KZT <= 0) {
            throw new DomainError('BadGateway', 'Invalid exchange rate response.');
        }
        const data = { currency: 'EUR', target: 'KZT', rate: body.rates.KZT, updatedAt: body.time_last_update_utc || null };
        cache.set(key, { time: Date.now(), data });
        return data;
    } catch (err) {
        if (err instanceof DomainError) throw err;
        if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new DomainError('GatewayTimeout', 'Exchange rate service timed out.');
        throw new DomainError('BadGateway', 'Exchange rate service is unavailable.');
    }
}

async function convert(amount, currency = 'EUR') {
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000000) {
        throw new DomainError('ValidationError', 'Enter a valid non-negative amount.');
    }
    const rate = await getRate(currency);
    return { ...rate, amount, amountKzt: Math.round(amount * rate.rate * 100) / 100 };
}
module.exports = { getRate, convert };
