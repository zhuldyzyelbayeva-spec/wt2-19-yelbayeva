const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

// Only this layer knows where/how vacancy data is stored.
const file = process.env.VACANCIES_FILE || path.join(__dirname, '../data/vacancies.json');
let queue = Promise.resolve();

async function readAll() {
    const records = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!Array.isArray(records)) throw new Error('Vacancy data must be an array.');
    return records;
}

// Serialize mutations and use atomic rename to avoid lost updates / partial JSON.
function mutate(operation) {
    const task = queue.then(async () => {
        const records = await readAll();
        const result = operation(records);
        const temporary = file + '.' + randomUUID() + '.tmp';
        try {
            await fs.writeFile(temporary, JSON.stringify(records, null, 2) + '\n');
            await fs.rename(temporary, file);
        } finally {
            await fs.rm(temporary, { force: true });
        }
        return result;
    });
    queue = task.catch(() => {});
    return task;
}

async function findAll() {
    await queue;
    return readAll();
}

async function findById(id) {
    return (await findAll()).find(item => item.id === id) || null;
}

function create(item) {
    return mutate(records => {
        records.push(item);
        return item;
    });
}

function update(id, changes) {
    return mutate(records => {
        const index = records.findIndex(item => item.id === id);
        if (index === -1) return null;
        records[index] = { ...records[index], ...changes };
        return records[index];
    });
}

function remove(id) {
    return mutate(records => {
        const index = records.findIndex(item => item.id === id);
        if (index === -1) return false;
        records.splice(index, 1);
        return true;
    });
}

module.exports = { findAll, findById, create, update, remove };
