const pool = require('../db/pool');
const companies = require('./companies.repository');

const columns = `v.id, v.company_id AS "companyId", c.name AS company, v.title, v.city,
    v.employment, v.salary_from AS "salaryFrom", v.salary_to AS "salaryTo", v.currency,
    v.remote, v.deadline::text AS deadline, v.application_count AS "applicationCount",
    v.created_at AS "createdAt", v.updated_at AS "updatedAt"`;
const sortFields = {
    title: 'v.title', company: 'c.name', salaryFrom: 'v.salary_from',
    deadline: 'v.deadline', createdAt: 'v.created_at'
};

async function findAll(options) {
    const { q, employment, sort, order, limit, page } = options;
    const sortColumn = Object.hasOwn(sortFields, sort) ? sortFields[sort] : sortFields.createdAt;
    const direction = order === 'asc' ? 'ASC' : 'DESC';
    const conditions = `FROM vacancies v JOIN companies c ON c.id = v.company_id
        WHERE ($1 = '' OR strpos(lower(v.title), lower($1)) > 0
        OR strpos(lower(c.name), lower($1)) > 0 OR strpos(lower(v.city), lower($1)) > 0)
        AND ($2 = '' OR v.employment = $2)`;
    const params = [q, employment];
    const [data, count] = await Promise.all([
        pool.query(`SELECT ${columns} ${conditions}
            ORDER BY ${sortColumn} ${direction}, v.id LIMIT $3 OFFSET $4`,
            [...params, limit, (page - 1) * limit]),
        pool.query(`SELECT count(*)::int AS total ${conditions}`, params)
    ]);
    return { items: data.rows, total: count.rows[0].total };
}

async function findById(id, client = pool) {
    const { rows } = await client.query(`
        SELECT ${columns},
          COALESCE(jsonb_agg(jsonb_build_object('id', a.id, 'candidateEmail', a.candidate_email,
            'status', a.status, 'createdAt', a.created_at) ORDER BY a.created_at, a.id)
            FILTER (WHERE a.id IS NOT NULL), '[]'::jsonb) AS applications
        FROM vacancies v JOIN companies c ON c.id = v.company_id
        LEFT JOIN applications a ON a.vacancy_id = v.id
        WHERE v.id = $1 GROUP BY v.id, c.name`, [id]);
    return rows[0] || null;
}

async function save(id, item, updating) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const companyId = await companies.findOrCreate(client, item.company);
        const values = [id, companyId, item.title, item.city, item.employment, item.salaryFrom,
            item.salaryTo, item.currency ?? (updating ? null : 'KZT'), item.remote, item.deadline];
        const sql = updating
            ? `UPDATE vacancies SET company_id=$2, title=$3, city=$4, employment=$5,
                salary_from=$6, salary_to=$7, currency=COALESCE($8, currency), remote=$9, deadline=$10,
                updated_at=now() WHERE id=$1 RETURNING id`
            : `INSERT INTO vacancies (id, company_id, title, city, employment, salary_from,
                salary_to, currency, remote, deadline) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`;
        const result = await client.query(sql, values);
        if (!result.rowCount) { await client.query('ROLLBACK'); return null; }
        const row = await findById(id, client);
        await client.query('COMMIT');
        return row;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

function create(item) { return save(item.id, item, false); }
function update(id, item) { return save(id, item, true); }
async function remove(id) {
    return (await pool.query('DELETE FROM vacancies WHERE id=$1', [id])).rowCount > 0;
}

module.exports = { findAll, findById, create, update, remove };
