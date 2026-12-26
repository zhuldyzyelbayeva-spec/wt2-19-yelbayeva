async function findOrCreate(client, name) {
    const { rows } = await client.query(
        'INSERT INTO companies(name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id',
        [name]
    );
    return rows[0].id;
}

module.exports = { findOrCreate };
