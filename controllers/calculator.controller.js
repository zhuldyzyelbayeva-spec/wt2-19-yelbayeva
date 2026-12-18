const service = require('../services/calculator.service');
const DomainError = require('../services/domain-error');

async function page(req, res) {
    const raw = req.query.grossSalary;
    res.locals.calculatorForm = typeof raw === 'string' ? raw : '';
    const result = raw === undefined ? null : service.calculate(req.query).result;
    res.render('calculator', {
        title: 'Salary calculator', grossSalary: raw ?? '', result,
        history: await service.history(), errors: {}, message: ''
    });
}

async function submit(req, res) {
    const body = req.body || {};
    res.locals.calculatorForm = typeof body.grossSalary === 'string' ? body.grossSalary : '';
    await service.calculateAndSave(body);
    res.redirect(303, '/calculator?grossSalary=' + encodeURIComponent(body.grossSalary));
}

async function apiCalculate(req, res) {
    res.json(await service.calculateAndSave(req.method === 'GET' ? req.query : (req.body || {})));
}

async function apiHistory(req, res) {
    const raw = req.query.limit;
    const limit = raw === undefined ? 20 : Number(raw);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
        (raw !== undefined && (typeof raw !== 'string' || !/^\d+$/.test(raw)))) {
        throw new DomainError('ValidationError', 'Limit must be an integer between 1 and 100.');
    }
    res.json(await service.history(limit));
}

async function clearHistory(req, res) {
    await service.clearHistory();
    res.status(204).end();
}

async function csv(req, res) {
    res.attachment('history.csv').type('text/csv').send(await service.csv());
}

module.exports = { page, submit, apiCalculate, apiHistory, clearHistory, csv };
