const service = require('../services/vacancies.service');
const { EMPLOYMENTS, vacancySchema, tomorrow } = require('../services/vacancy-schema');

function isApi(req) {
    return req.baseUrl.toLowerCase() === '/api';
}

function formData(item, mode, raw = item) {
    const values = {};
    for (const field of Object.keys(vacancySchema)) {
        const value = raw[field];
        values[field] = ['string', 'number', 'boolean'].includes(typeof value) ? value : '';
    }
    return {
        title: mode === 'edit' ? 'Edit vacancy' : 'Create vacancy',
        action: mode === 'edit' ? '/vacancies/' + item.id : '/vacancies',
        mode, values, schema: vacancySchema, employments: EMPLOYMENTS, minDeadline: tomorrow(),
        errors: {}, message: ''
    };
}

function prepareForm(mode) {
    return (req, res, next) => {
        res.locals.form = formData(req.item || {}, mode, req.body || {});
        next();
    };
}

async function list(req, res) {
    const result = await service.list(req.query);
    if (isApi(req)) {
        return res.json(req.query.page !== undefined || req.query.limit !== undefined
            ? result.pageItems : result.items);
    }
    const { options } = result;
    function pageLink(page) {
        return '/vacancies?' + new URLSearchParams({ ...options, page }).toString();
    }
    const messages = { deleted: 'Vacancy deleted.' };
    res.render('vacancies/list', {
        title: 'Find vacancies', ...result, employments: EMPLOYMENTS,
        sortFields: service.SORT_FIELDS, message: typeof req.query.msg === 'string' && Object.hasOwn(messages, req.query.msg) ? messages[req.query.msg] : '',
        previous: options.page > 1 ? pageLink(options.page - 1) : null,
        next: options.page < result.pages ? pageLink(options.page + 1) : null
    });
}

function show(req, res) {
    if (isApi(req)) return res.json(req.item);
    const messages = { created: 'Vacancy created.', updated: 'Vacancy updated.' };
    res.render('vacancies/show', {
        title: req.item.title, item: req.item, message: typeof req.query.msg === 'string' && Object.hasOwn(messages, req.query.msg) ? messages[req.query.msg] : ''
    });
}

function newForm(req, res) {
    res.render('vacancies/form', formData({ employment: 'full-time', remote: false }, 'new'));
}

function editForm(req, res) {
    res.render('vacancies/form', formData(req.item, 'edit'));
}

async function create(req, res) {
    const item = await service.create(req.validated);
    res.redirect(303, '/vacancies/' + item.id + '?msg=created');
}

async function update(req, res) {
    const item = await service.update(req.item.id, req.validated);
    res.redirect(303, '/vacancies/' + item.id + '?msg=updated');
}

async function remove(req, res) {
    await service.remove(req.item.id);
    res.redirect(303, '/vacancies?msg=deleted');
}

module.exports = { list, show, newForm, editForm, create, update, remove, prepareForm };
