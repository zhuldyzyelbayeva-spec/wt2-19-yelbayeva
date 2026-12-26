const applications = require('../models/applications.repository');
const reports = require('../models/reports.repository');
const exchange = require('../services/exchange-rate.client');
const arbeitnow = require('../services/arbeitnow.client');
const DomainError = require('../services/domain-error');

const applicationSchema = {
    candidateEmail: { type: 'string', required: true, min: 3, max: 254 },
    status: { type: 'enum', values: ['pending'] }
};

function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function listApplications(req, res) {
    const { status } = req.query;
    const allowedStatuses = ['pending', 'accepted', 'rejected', 'withdrawn'];

    if (status !== undefined && !allowedStatuses.includes(status)) {
        throw new DomainError('ValidationError', 'Invalid application status.');
    }

    res.json(await applications.list(req.item.id, status));
}

async function createApplication(req, res) {
    const email = req.validated.candidateEmail.toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new DomainError('ValidationError', 'Enter a valid email.');
    }

    const created = await applications.create(req.item.id, email);
    res.status(201).json(created);
}

async function report(req, res) {
    const { from, to } = req.query;

    if ((from !== undefined && !validDate(from)) ||
        (to !== undefined && !validDate(to)) ||
        (from && to && from > to)) {
        throw new DomainError('ValidationError', 'Use a valid date range (YYYY-MM-DD).');
    }

    res.json(await reports.applicationsByCompany(from, to));
}

async function rate(req, res) {
    const { q = 'EUR', amount = '1' } = req.query;

    if (typeof amount !== 'string' || !/^\d+(\.\d{1,2})?$/.test(amount)) {
        throw new DomainError('ValidationError', 'Invalid amount.');
    }

    res.json(await exchange.convert(Number(amount), q));
}

async function jobs(req, res) {
    res.json(await arbeitnow.search(req.query.q));
}

async function show(req, res) {
    const item = req.item;

    if (req.query.include !== undefined && req.query.include !== 'external') {
        throw new DomainError('ValidationError', 'include must be external.');
    }

    if (req.query.include === 'external' && item.currency === 'EUR') {
        const rate = await exchange.getRate();

        return res.json({
            ...item,
            external: {
                ...rate,
                salaryFromKzt: Math.round(item.salaryFrom * rate.rate * 100) / 100,
                salaryToKzt: Math.round(item.salaryTo * rate.rate * 100) / 100
            }
        });
    }

    res.json(item);
}

module.exports = {
    listApplications,
    createApplication,
    applicationSchema,
    report,
    rate,
    jobs,
    show
};