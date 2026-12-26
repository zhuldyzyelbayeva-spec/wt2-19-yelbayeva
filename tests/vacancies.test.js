const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const url = process.env.TEST_DATABASE_URL;
if (!url) {
    test('PostgreSQL integration suite (set TEST_DATABASE_URL to run)', { skip: true }, () => {});
} else {
    process.env.DATABASE_URL = url;
    let app, pool, tempDir;
    const seedId = '5ad4a47a-3e13-4a65-bfbf-e12bc053becf';
    const eurId = '5a03fb7f-2018-4639-ab0b-c5f2a7ba856b';
    const missingId = '00000000-0000-4000-8000-000000000000';
    let createdId;
    const sample = () => ({
        title: 'Test Developer ' + Date.now(), company: 'Integration Test Studio', city: 'Astana',
        employment: 'internship', salaryFrom: 100000, salaryTo: 180000,
        remote: true, currency: 'KZT', deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0,10)
    });
    test.before(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'careerhub-a3-'));
        process.env.HISTORY_FILE = path.join(tempDir, 'history.json');
        await fs.writeFile(process.env.HISTORY_FILE, '[]');
        pool = require('../db/pool');
        await require('../db/setup')();
        app = require('../app');
    });
    test.after(async () => {
        if (pool) {
            if (createdId) {
                await pool.query('DELETE FROM applications WHERE vacancy_id=$1', [createdId]);
                await pool.query('DELETE FROM vacancies WHERE id=$1', [createdId]);
            }
            await pool.query("DELETE FROM companies WHERE name='Integration Test Studio' AND NOT EXISTS(SELECT 1 FROM vacancies WHERE company_id=companies.id)");
            await pool.end();
        }
        if (tempDir) await fs.rm(tempDir, { recursive: true, force: true });
    });
    test('Seed, SQL search/filter, whitelist and pagination', async () => {
        const list = await request(app).get('/api/vacancies?limit=50').expect(200);
        assert.ok(list.body.meta.total >= 10);
        assert.ok(list.body.data.some(x => x.company.includes('Zhuldyz Yelbayeva')));
        const filtered = await request(app).get('/api/vacancies?q=ASTANA&employment=internship&sort=salaryFrom&order=asc&limit=2').expect(200);
        assert.ok(filtered.body.data.length);
        assert.ok(filtered.body.data.every(x => x.city === 'Astana' && x.employment === 'internship'));
        for (const q of ['sort=invalid','limit=51','page=0','order=invalid']) await request(app).get('/api/vacancies?'+q).expect(400);
        const injection = await request(app).get('/api/vacancies').query({q:"' OR 1=1 --"}).expect(200);
        assert.equal(injection.body.meta.total, 0);
    });
    test('GET details with JOIN, children, bad UUID and missing UUID', async () => {
        const detail = (await request(app).get('/api/vacancies/'+seedId).expect(200)).body;
        assert.equal(detail.id, seedId);
        assert.equal(detail.applications.length, detail.applicationCount);
        assert.ok(detail.applications.length >= 2);
        const children = await request(app).get('/api/vacancies/'+seedId+'/applications').expect(200);
        assert.equal(children.body.length, detail.applications.length);
        await request(app).get('/api/vacancies/not-a-uuid').expect(400);
        await request(app).get('/api/vacancies/'+missingId).expect(404);
    });
    test('Create, update, duplicate, transaction rollback and referenced deletion', async () => {
        const input = sample();
        await request(app).post('/api/vacancies').send({...input, salaryTo:-1}).expect(400);
        const creation = await request(app).post('/api/vacancies').send(input).expect(201);
        createdId = creation.body.id;
        assert.equal(creation.headers.location, '/api/vacancies/'+createdId);
        await request(app).post('/api/vacancies').send(input).expect(409);
        const updated = await request(app).put('/api/vacancies/'+createdId).send({...input, title:input.title+' Updated'}).expect(200);
        assert.equal(updated.body.title,input.title+' Updated');
        const route = '/api/vacancies/'+createdId+'/applications';
        await request(app).post(route).send({candidateEmail:'bad'}).expect(400);
        const first = await request(app).post(route).send({candidateEmail:'test@example.com'}).expect(201);
        assert.equal(first.body.status,'pending');
        const before = (await request(app).get('/api/vacancies/'+createdId).expect(200)).body;
        await request(app).post(route).send({candidateEmail:'TEST@example.com'}).expect(409);
        const after = (await request(app).get('/api/vacancies/'+createdId).expect(200)).body;
        assert.equal(before.applicationCount,1);
        assert.equal(after.applicationCount,1);
        assert.equal(after.applications.length,1);
        await request(app).delete('/api/vacancies/'+createdId).expect(409);
        const disposable = await request(app).post('/api/vacancies').send({...sample(),title:'Disposable '+Date.now()}).expect(201);
        await request(app).delete('/api/vacancies/'+disposable.body.id).expect(204);
        await request(app).get('/api/vacancies/'+disposable.body.id).expect(404);
    });
    test('PUT without currency preserves EUR and explicit currency change still works', async () => {
        const input = {...sample(), title: 'Currency regression ' + Date.now(), currency: 'EUR', salaryFrom: 1000, salaryTo: 1500};
        const created = await request(app).post('/api/vacancies').send(input).expect(201);
        const route = '/api/vacancies/' + created.body.id;
        const { currency, ...withoutCurrency } = input;
        try {
            const updated = await request(app).put(route).send(withoutCurrency).expect(200);
            assert.equal(updated.body.currency, 'EUR');
            assert.equal(updated.body.salaryFrom, 1000);
            assert.equal((await request(app).get(route).expect(200)).body.currency, 'EUR');
            const explicit = await request(app).put(route).send({...withoutCurrency, currency:'KZT'}).expect(200);
            assert.equal(explicit.body.currency, 'KZT');
        } finally { await request(app).delete(route).expect(204); }
    });
    test('Null character search and body return 400, not 500', async () => {
        const response = await request(app).get('/api/vacancies?q=%00').expect(400);
        assert.equal(response.body.error, 'ValidationError');
        assert.equal((await request(app).post('/api/vacancies').send({...sample(),title:'bad\0title'}).expect(400)).body.error, 'ValidationError');
    });
    test('New applications cannot be created as accepted, rejected or withdrawn', async () => {
        const input = {...sample(),title:'Status regression '+Date.now()};
        const created = await request(app).post('/api/vacancies').send(input).expect(201);
        const id = created.body.id;
        const route = '/api/vacancies/'+id+'/applications';
        try {
            for (const status of ['accepted','rejected','withdrawn']) {
                await request(app).post(route).send({candidateEmail:'status@example.com',status}).expect(400);
            }
            assert.equal((await request(app).get('/api/vacancies/'+id).expect(200)).body.applicationCount,0);
            const pending = await request(app).post(route).send({candidateEmail:'status@example.com',status:'pending'}).expect(201);
            assert.equal(pending.body.status,'pending');
        } finally {
            await pool.query('DELETE FROM applications WHERE vacancy_id=$1',[id]);
            await request(app).delete('/api/vacancies/'+id).expect(204);
        }
    });
    test('Report aggregation and date range validation', async () => {
        const report = await request(app).get('/api/reports/applications-by-company').expect(200);
        assert.ok(report.body.some(x => x.applicationCount >= 2));
        assert.ok(report.body.some(x => x.applicationCount === 0));
        const future = await request(app).get('/api/reports/applications-by-company?from=2099-01-01&to=2099-12-31').expect(200);
        assert.ok(future.body.every(x => x.applicationCount === 0));
        await request(app).get('/api/reports/applications-by-company?from=2027-02-30').expect(400);
    });
    test('External conversion, enrichment, cache, 404/502/504 (mock upstream)', async t => {
        let calls = 0;
        t.mock.method(globalThis, 'fetch', async () => {
            calls++;
            return new Response(JSON.stringify({result:'success',rates:{KZT:570}}), {status:200});
        });
        process.env.EXCHANGE_RATE_BASE_URL = 'https://mock.example/rates/';
        const first = await request(app).get('/api/external/exchange-rate?q=EUR&amount=10').expect(200);
        assert.equal(first.body.amountKzt,5700);
        await request(app).get('/api/external/exchange-rate?q=EUR&amount=20').expect(200);
        const enriched = await request(app).get('/api/vacancies/'+eurId+'?include=external').expect(200);
        assert.equal(enriched.body.external.salaryFromKzt, enriched.body.salaryFrom*570);
        assert.equal(calls,1);
        await request(app).get('/api/external/exchange-rate?q=invalid').expect(400);
        assert.equal(calls,1);
        t.mock.restoreAll();
        t.mock.method(globalThis, 'fetch', async () => new Response('no',{status:404}));
        process.env.EXCHANGE_RATE_BASE_URL = 'https://mock.example/missing/';
        await request(app).get('/api/external/exchange-rate').expect(404);
        t.mock.restoreAll();
        t.mock.method(globalThis, 'fetch', async () => new Response('bad',{status:200}));
        process.env.EXCHANGE_RATE_BASE_URL = 'https://mock.example/invalid/';
        await request(app).get('/api/external/exchange-rate').expect(502);
        t.mock.restoreAll();
        t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('Timeout','TimeoutError'); });
        process.env.EXCHANGE_RATE_BASE_URL = 'https://mock.example/timeout/';
        await request(app).get('/api/external/exchange-rate').expect(504);
        delete process.env.EXCHANGE_RATE_BASE_URL;
    });
    test('Arbeitnow output shape and search cache (mock upstream)', async t => {
        let calls=0;
        t.mock.method(globalThis,'fetch',async()=>{calls++; return new Response(JSON.stringify({data:[{title:'Software Developer',company_name:'Example',location:'Berlin',remote:true,url:'https://example.com',tags:['Node.js']}]}));});
        const result=await request(app).get('/api/external/jobs?q=developer').expect(200);
        assert.equal(result.body[0].tagCount,1);
        await request(app).get('/api/external/jobs?q=developer').expect(200);
        assert.equal(calls,1);
        await request(app).get('/api/external/jobs?q=nonexistent').expect(404);
    });
    test('A2 pages and salary calculator still work', async () => {
        for (const route of ['/', '/about', '/vacancies', '/vacancies/new','/vacancies/'+seedId,'/vacancies/'+seedId+'/edit','/calculator']) {
            await request(app).get(route).expect(200);
        }
        const response = await request(app).get('/api/calculate?grossSalary=300000').expect(200);
        assert.equal(response.body.result.netSalary,240600);
        const input = sample();
        const created = await request(app).post('/vacancies').type('form').send(input).expect(303);
        const detail = created.headers.location.split('?')[0];
        await request(app).get(detail).expect(200);
        await request(app).post(detail).type('form').send({...input,title:input.title+' edited'}).expect(303);
        await request(app).post(detail+'/delete').expect(303);
    });
}
