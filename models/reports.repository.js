const pool = require('../db/pool');
const sql = `SELECT c.id AS "companyId", c.name AS company,
    COUNT(DISTINCT v.id)::int AS "vacancyCount",
    COUNT(a.id)::int AS "applicationCount",
    COUNT(a.id) FILTER (WHERE a.status='accepted')::int AS "acceptedCount"
FROM companies c
LEFT JOIN vacancies v ON v.company_id = c.id
LEFT JOIN applications a ON a.vacancy_id = v.id
    AND ($1::date IS NULL OR a.created_at >= $1::date)
    AND ($2::date IS NULL OR a.created_at < $2::date + INTERVAL '1 day')
GROUP BY c.id, c.name ORDER BY "applicationCount" DESC, c.name`;

async function applicationsByCompany(from, to) {
    return (await pool.query(sql, [from || null, to || null])).rows;
}
module.exports = { applicationsByCompany, sql };
