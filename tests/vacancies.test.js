const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const request = require('supertest');
const express = require('express');

let tempDir;
let app;
let seed;
let fixture;

test.before(async () => {
    // Integration tests never change the submitted JSON data.
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'careerhub-test-'));
    fixture = path.join(tempDir, 'vacancies.json');
    process.env.VACANCIES_FILE = fixture;
    process.env.HISTORY_FILE = path.join(tempDir, 'history.json');
    seed = JSON.parse(await fs.readFile(path.join(__dirname, '../data/vacancies.json'), 'utf8'));
    await fs.writeFile(fixture, JSON.stringify(seed));
    await fs.writeFile(process.env.HISTORY_FILE, '[]');
    app = require('../app');
});

test.after(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
    delete process.env.VACANCIES_FILE;
    delete process.env.HISTORY_FILE;
});

function sample(overrides = {}) {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 30);
    return {
        title: 'Test Developer', company: 'Example Studio', city: 'Astana',
        employment: 'internship', salaryFrom: 100000, salaryTo: 200000,
        remote: 'true', deadline: deadline.toISOString().slice(0, 10), ...overrides
    };
}

test('GET /api/vacancies returns all 10 seed records as a JSON array', async () => {
    const res = await request(app).get('/api/vacancies').expect(200).expect('Content-Type', /json/);
    assert.equal(res.body.length, seed.length);
    assert.ok(res.body.some(item => item.company.includes('Zhuldyz Yelbayeva')));
    assert.ok(res.body.every(item => typeof item.remote === 'boolean' && item.id));
});

test('JSON search is case insensitive, enum filter and numeric sorting work together', async () => {
    const res = await request(app).get('/api/vacancies').query({
        q: 'ASTANA', employment: 'internship', sort: 'salaryFrom', order: 'asc'
    }).expect(200);
    assert.ok(res.body.length > 0);
    assert.ok(res.body.every(item => item.city.toLowerCase() === 'astana' && item.employment === 'internship'));
    assert.deepEqual(res.body.map(item => item.salaryFrom), res.body.map(item => item.salaryFrom).sort((a, b) => a - b));
});

test('Invalid list query options return 400 JSON and HTML', async () => {
    for (const query of ['sort=price', 'sort=', 'order=sideways', 'employment=contract',
        'page=0', 'limit=101', 'q=a&q=b']) {
        const res = await request(app).get('/api/vacancies?' + query).expect(400);
        assert.equal(res.body.error, 'ValidationError');
    }
    await request(app).get('/vacancies?sort=price').expect(400).expect('Content-Type', /html/);
});

test('GET one vacancy returns a matching JSON object; missing ID is 404', async () => {
    const res = await request(app).get('/api/vacancies/' + seed[0].id).expect(200);
    assert.equal(res.body.id, seed[0].id);
    const missing = await request(app).get('/api/vacancies/missing').expect(404);
    assert.deepEqual(missing.body, { error: 'NotFound', message: 'Vacancy not found.' });
});

test('Home, about, list, new, details and edit pages render', async () => {
    for (const url of ['/', '/about', '/vacancies', '/vacancies/new',
        '/vacancies/' + seed[0].id, '/vacancies/' + seed[0].id + '/edit']) {
        const res = await request(app).get(url).expect(200);
        assert.match(res.text, /Zhuldyz Yelbayeva/);
    }
});

test('Pagination returns correct subset and keeps current filters in links', async () => {
    const res = await request(app).get('/vacancies').query({
        q: 'a', sort: 'salaryFrom', order: 'asc', limit: 1, page: 2
    }).expect(200);
    assert.match(res.text, /Previous/);
    assert.match(res.text, /sort=salaryFrom/);
    assert.match(res.text, /q=a/);
    assert.match(res.text, /page=3/);
    const api = await request(app).get('/api/vacancies?page=2&limit=2').expect(200);
    assert.equal(api.body.length, 2);
});

test('Validator collects errors and re-renders create form with previous text', async () => {
    const res = await request(app).post('/vacancies').type('form').send(sample({
        title: 'x', salaryFrom: '-1', employment: 'invalid', deadline: '2027-02-30'
    })).expect(400);
    assert.match(res.text, /Use at least 2 characters/);
    assert.match(res.text, /Minimum is 0/);
    assert.match(res.text, /Choose a valid option/);
    assert.match(res.text, /Enter a real date/);
    assert.match(res.text, /value="Example Studio"/);
    assert.equal((await request(app).get('/api/vacancies')).body.length, seed.length);
});

test('Salary relationship and future deadline are enforced by service', async () => {
    const res = await request(app).post('/vacancies').type('form').send(sample({
        salaryFrom: 300000, salaryTo: 200000, deadline: '2000-01-01'
    })).expect(400);
    assert.match(res.text, /Maximum salary must be greater than or equal/);
    assert.match(res.text, /Application deadline must be in the future/);
});

test('Create, update and delete persist data, use 303 redirects and flash messages', async () => {
    const create = await request(app).post('/vacancies').type('form').send(sample()).expect(303);
    const detailPath = create.headers.location.split('?')[0];
    assert.match(create.headers.location, /\?msg=created$/);
    assert.match((await request(app).get(create.headers.location).expect(200)).text, /Vacancy created/);
    const id = detailPath.split('/').pop();
    const original = JSON.parse(await fs.readFile(fixture, 'utf8')).find(item => item.id === id);
    assert.match(id, /^[a-f0-9-]{36}$/);
    assert.equal(original.remote, true);
    assert.equal(original.salaryFrom, 100000);
    assert.equal(original.createdAt, original.updatedAt);

    const invalid = await request(app).post(detailPath).type('form').send(sample({ title: 'x' })).expect(400);
    assert.match(invalid.text, /Edit vacancy/);
    assert.match(invalid.text, /Use at least 2 characters/);

    const updated = await request(app).post(detailPath).type('form').send(sample({ title: 'Updated Developer', remote: 'false' })).expect(303);
    assert.match(updated.headers.location, /\?msg=updated$/);
    const updatedData = (await request(app).get('/api/vacancies/' + id).expect(200)).body;
    assert.equal(updatedData.id, id);
    assert.equal(updatedData.title, 'Updated Developer');
    assert.equal(updatedData.remote, false);
    assert.equal(updatedData.createdAt, original.createdAt);
    assert.ok(updatedData.updatedAt >= original.updatedAt);
    const deleted = await request(app).post(detailPath + '/delete').expect(303);
    assert.equal(deleted.headers.location, '/vacancies?msg=deleted');
    assert.match((await request(app).get(deleted.headers.location).expect(200)).text, /Vacancy deleted/);
    await request(app).get(detailPath).expect(404);
    await request(app).post(detailPath).type('form').send(sample()).expect(404);
    await request(app).post(detailPath + '/delete').expect(404);
});

test('XSS payload is saved as text and escaped in details, list and edit form', async () => {
    const payload = '<script>alert(1)</script>';
    const res = await request(app).post('/vacancies').type('form').send(sample({ title: payload })).expect(303);
    const detailPath = res.headers.location.split('?')[0];
    for (const url of [detailPath, detailPath + '/edit', '/vacancies?q=alert']) {
        const page = await request(app).get(url).expect(200);
        assert.match(page.text, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
        assert.doesNotMatch(page.text, /<script>alert\(1\)<\/script>/);
    }
    assert.equal((await request(app).get('/api' + detailPath).expect(200)).body.title, payload);
    await request(app).post(detailPath + '/delete').expect(303);
});

test('Unknown routes and read-only vacancy API produce appropriate 404 bodies', async () => {
    await request(app).get('/unknown').expect(404).expect('Content-Type', /html/);
    await request(app).get('/api/unknown').expect(404).expect('Content-Type', /json/);
    await request(app).post('/api/vacancies').send(sample()).expect(404);
    await request(app).get('/vacancies/missing/edit').expect(404);
});

test('A1 calculator JSON shape and computation are preserved', async () => {
    const res = await request(app).get('/api/calculate?grossSalary=300000').expect(200);
    assert.equal(res.body.input.grossSalary, 300000);
    assert.equal(res.body.result.netSalary, 240600);
    assert.equal(res.body.result.incomeTax, 23400);
    await request(app).get('/api/calculate?grossSalary=-1').expect(400);
    await request(app).get('/calculator?grossSalary=300000').expect(200);
    await request(app).get('/calculator?grossSalary=').expect(400);
});

test('Calculator POST redirects, history and CSV work', async () => {
    const res = await request(app).post('/calculator').type('form').send({ grossSalary: '500000' }).expect(303);
    assert.equal(res.headers.location, '/calculator?grossSalary=500000');
    const history = (await request(app).get('/api/history?limit=1').expect(200)).body;
    assert.equal(history[0].result.netSalary, 399000);
    await request(app).get('/api/history.csv').expect(200).expect('Content-Type', /csv/);
    await request(app).delete('/api/history').expect(204);
    assert.deepEqual((await request(app).get('/api/history')).body, []);
});

test('Reusable validator supports number, integer, strings, enum, date and boolean', async () => {
    const validate = require('../middlewares/validate');
    const miniApp = express();
    miniApp.use(express.json());
    miniApp.post('/test', validate({
        name: { type:'string', required:true, min:2, max:10 },
        price: { type:'number', required:true, min:0, max:100 },
        count: { type:'integer', required:true, min:1 },
        date: { type:'date', required:true },
        state: { type:'enum', values:['open'], required:true },
        active: { type:'boolean', required:true }
    }), (req,res) => res.json(req.validated));
    miniApp.use((err,req,res,next) => res.status(400).json(err.fields));
    const valid = await request(miniApp).post('/test').send({
        name:'  test ', price:'1.5', count:'3', date:'2028-02-29', state:'open', active:false
    }).expect(200);
    assert.deepEqual(valid.body, { name:'test', price:1.5, count:3, date:'2028-02-29', state:'open', active:false });
    const invalid = await request(miniApp).post('/test').send({
        name:['test'], price:true, count:'1.5', date:'2027-02-29', state:'bad', active:'maybe'
    }).expect(400);
    assert.equal(Object.keys(invalid.body).length, 6);
});

test('Malformed JSON receives 400, server failures receive generic 500 with no stack leak', async () => {
    const malformed = await request(app).post('/api/calculate').set('Content-Type','application/json').send('{').expect(400);
    assert.equal(malformed.body.error, 'ValidationError');
    await fs.rename(fixture, fixture + '.bak');
    try {
        const json = await request(app).get('/api/vacancies').expect(500);
        assert.equal(json.body.error, 'InternalServerError');
        assert.doesNotMatch(json.body.message, /ENOENT|vacancies.json/);
        const html = await request(app).get('/vacancies').expect(500);
        assert.match(html.text, /Something went wrong/);
        assert.doesNotMatch(html.text, /ENOENT/);
    } finally {
        await fs.rename(fixture + '.bak', fixture);
    }
});

test('Central handler preserves 409 Conflict for JSON and HTML', async () => {
    const miniApp = express();
    miniApp.get(['/api/conflict', '/conflict'], (req, res, next) => {
        const DomainError = require('../services/domain-error');
        next(new DomainError('Conflict', 'This operation conflicts with the current state.'));
    });
    miniApp.set('view engine', 'ejs');
    miniApp.set('views', path.join(__dirname, '../views'));
    miniApp.use(require('../middlewares/error-handler'));
    const json = await request(miniApp).get('/api/conflict').expect(409);
    assert.equal(json.body.error, 'Conflict');
    await request(miniApp).get('/conflict').expect(409).expect('Content-Type', /html/);
});
