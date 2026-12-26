const EMPLOYMENTS = ['full-time', 'part-time', 'internship'];

const vacancySchema = {
    title: { type: 'string', required: true, min: 2, max: 100 },
    company: { type: 'string', required: true, min: 2, max: 100 },
    city: { type: 'string', required: true, min: 2, max: 80 },
    employment: { type: 'enum', required: true, values: EMPLOYMENTS },
    salaryFrom: { type: 'integer', required: true, min: 0, max: 100000000 },
    salaryTo: { type: 'integer', required: true, min: 0, max: 100000000 },
    currency: { type: 'enum', values: ['KZT', 'EUR'] },
    remote: { type: 'boolean', required: true },
    deadline: { type: 'date', required: true }
};

// Calendar day in the local server timezone, in YYYY-MM-DD format.
function today() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')].join('-');
}

function tomorrow() {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')].join('-');
}

module.exports = { vacancySchema, EMPLOYMENTS, today, tomorrow };
