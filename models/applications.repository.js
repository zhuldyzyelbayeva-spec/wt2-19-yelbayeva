const pool = require('../db/pool');
const DomainError = require('../services/domain-error');

async function list(id) {
    const { rows } = await pool.query(`SELECT id, vacancy_id AS "vacancyId",
        candidate_email AS "candidateEmail", status, created_at AS "createdAt"
        FROM applications WHERE vacancy_id=$1 ORDER BY created_at, id`, [id]);
    return rows;
}

async function create(id, email, status) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const locked = await client.query(
            'SELECT id, deadline >= CURRENT_DATE AS open FROM vacancies WHERE id=$1 FOR UPDATE', [id]);
        if (!locked.rowCount) throw new DomainError('NotFound', 'Vacancy not found.');
        if (!locked.rows[0].open) throw new DomainError('Conflict', 'Application deadline has passed.');
        await client.query('UPDATE vacancies SET application_count=application_count+1 WHERE id=$1', [id]);
        const { rows } = await client.query(`INSERT INTO applications (vacancy_id,candidate_email,status)
            VALUES ($1,$2,$3) RETURNING id, vacancy_id AS "vacancyId",
            candidate_email AS "candidateEmail", status, created_at AS "createdAt"`, [id,email,status]);
        await client.query('COMMIT');
        return rows[0];
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}
module.exports = { list, create };
