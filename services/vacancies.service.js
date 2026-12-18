const { randomUUID } = require('node:crypto');
const repository = require('../models/vacancies.repository');
const DomainError = require('./domain-error');
const { EMPLOYMENTS, today } = require('./vacancy-schema');

const SORT_FIELDS = ['title', 'company', 'salaryFrom', 'deadline', 'createdAt'];

function parseListQuery(query) {
    const fields = {};
    function choice(key, allowed, fallback) {
        const value = query[key];
        if (value === undefined || value === '') return fallback;
        if (typeof value !== 'string' || !allowed.includes(value)) {
            fields[key] = 'Choose one of: ' + allowed.join(', ') + '.';
            return fallback;
        }
        return value;
    }
    function positiveInteger(key, fallback, max) {
        const value = query[key];
        if (value === undefined) return fallback;
        const number = Number(value);
        if (typeof value !== 'string' || !/^\d+$/.test(value) ||
            !Number.isSafeInteger(number) || number < 1 || number > max) {
            fields[key] = 'Enter a whole number between 1 and ' + max + '.';
            return fallback;
        }
        return number;
    }

    let q = '';
    if (query.q !== undefined) {
        if (typeof query.q !== 'string' || query.q.length > 200) {
            fields.q = 'Search must be text of at most 200 characters.';
        } else q = query.q.trim();
    }
    const employment = choice('employment', EMPLOYMENTS, '');
    const sort = choice('sort', SORT_FIELDS, 'createdAt');
    const order = choice('order', ['asc', 'desc'], 'desc');
    // Empty sort/order are invalid if explicitly provided.
    if (query.sort === '') fields.sort = 'Choose a sort field.';
    if (query.order === '') fields.order = 'Choose a sort order.';
    const page = positiveInteger('page', 1, 1000000);
    const limit = positiveInteger('limit', 6, 100);
    if (Object.keys(fields).length) {
        throw new DomainError('ValidationError', 'Invalid list query.', fields);
    }
    return { q, employment, sort, order, page, limit };
}

async function list(query = {}) {
    const options = parseListQuery(query);
    const needle = options.q.toLowerCase();
    const items = (await repository.findAll()).filter(item =>
        (!needle || [item.title, item.company, item.city].some(
            field => field.toLowerCase().includes(needle)
        )) && (!options.employment || item.employment === options.employment)
    );
    items.sort((a, b) => {
        const first = a[options.sort];
        const second = b[options.sort];
        const result = typeof first === 'number'
            ? first - second : first.localeCompare(second);
        return options.order === 'asc' ? result : -result;
    });
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / options.limit));
    const offset = (options.page - 1) * options.limit;
    return { items, pageItems: items.slice(offset, offset + options.limit), total, pages, options };
}

function requireItem(item) {
    if (!item) throw new DomainError('NotFound', 'Vacancy not found.');
    return item;
}

async function findById(id) {
    return requireItem(await repository.findById(id));
}

function checkBusinessRules(values) {
    const fields = {};
    if (values.salaryTo < values.salaryFrom) {
        fields.salaryTo = 'Maximum salary must be greater than or equal to minimum salary.';
    }
    if (values.deadline <= today()) {
        fields.deadline = 'Application deadline must be in the future.';
    }
    if (Object.keys(fields).length) {
        throw new DomainError('ValidationError', 'Business rule violation.', fields);
    }
}

async function create(values) {
    checkBusinessRules(values);
    const now = new Date().toISOString();
    return repository.create({ ...values, id: randomUUID(), createdAt: now, updatedAt: now });
}

async function update(id, values) {
    checkBusinessRules(values);
    return requireItem(await repository.update(id, {
        ...values, updatedAt: new Date().toISOString()
    }));
}

async function remove(id) {
    requireItem(await repository.remove(id));
}

module.exports = { list, findById, create, update, remove, SORT_FIELDS };
