require('dotenv').config({ quiet: true });
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
pool.on('error', err => console.error('Database pool:', err.message));
module.exports = pool;
