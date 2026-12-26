const DomainError = require('./domain-error');
const cache = new Map();

async function search(q) {
    if (typeof q !== 'string' || q.trim().length < 2 || q.length > 100) {
        throw new DomainError('ValidationError', 'Enter a search query of 2–100 characters.');
    }
    const base = process.env.ARBEITNOW_BASE_URL || 'https://www.arbeitnow.com/api/job-board-api';
    const key = base + '|' + q.trim().toLowerCase();
    const stored = cache.get(key);
    if (stored && Date.now() - stored.time < 600000) return stored.data;
    try {
        const response = await fetch(base, { signal: AbortSignal.timeout(5000) });
        if (response.status === 404) throw new DomainError('NotFound', 'Job listings not found.');
        if (!response.ok) throw new DomainError('BadGateway', 'Job board service failed.');
        const payload = await response.json();
        if (!Array.isArray(payload.data)) throw new DomainError('BadGateway', 'Invalid job board response.');
        const data = payload.data.filter(job => typeof job.title === 'string' &&
            job.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 10).map(job => ({
            title: job.title, company: job.company_name, location: job.location,
            remote: !!job.remote, url: job.url, tags: Array.isArray(job.tags) ? job.tags : [],
            tagCount: Array.isArray(job.tags) ? job.tags.length : 0
        }));
        if (!data.length) throw new DomainError('NotFound', 'No matching jobs found.');
        cache.set(key, { time: Date.now(), data });
        return data;
    } catch (err) {
        if (err instanceof DomainError) throw err;
        if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new DomainError('GatewayTimeout', 'Job board service timed out.');
        throw new DomainError('BadGateway', 'Job board service is unavailable.');
    }
}
module.exports = { search };
