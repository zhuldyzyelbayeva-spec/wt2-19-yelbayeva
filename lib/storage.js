const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const HISTORY_FILE = process.env.HISTORY_FILE || path.join(__dirname, '../data/history.json');
const DATA_DIR = path.dirname(HISTORY_FILE);

let queue = Promise.resolve();

function enqueue(operation) {
    const task = queue.then(operation);
    queue = task.catch(() => {});
    return task;
}

async function readHistory() {
    await fs.mkdir(DATA_DIR, { recursive: true });

    try {
        const data = await fs.readFile(HISTORY_FILE, 'utf8');
        const history = JSON.parse(data);

        if (!Array.isArray(history)) {
            throw new Error('Invalid history format');
        }

        return history;
    } catch (error) {
        if (error.code === 'ENOENT') {
            await fs.writeFile(HISTORY_FILE, '[]', 'utf8');
            return [];
        }

        throw error;
    }
}

async function writeHistory(history) {
    const tempFile = HISTORY_FILE + '.tmp';

    await fs.writeFile(
        tempFile,
        JSON.stringify(history, null, 2),
        'utf8'
    );

    await fs.rename(tempFile, HISTORY_FILE);
}

function addHistory(input, result) {
    return enqueue(async () => {
        const history = await readHistory();

        const record = {
            id: randomUUID(),
            input,
            result,
            createdAt: new Date().toISOString()
        };

        history.unshift(record);

        await writeHistory(history);

        return record;
    });
}

function getHistory(limit = 20) {
    return enqueue(async () => {
        const history = await readHistory();
        return history.slice(0, limit);
    });
}

function clearHistory() {
    return enqueue(async () => {
        await readHistory();
        await writeHistory([]);
    });
}

module.exports = {
    addHistory,
    getHistory,
    clearHistory
};
