const { calculateSalary } = require('../lib/calculator');
const { validateInput } = require('../lib/validate');
const repository = require('../lib/storage');
const { historyToCsv } = require('../lib/csv');
const DomainError = require('./domain-error');

function calculate(input) {
    const validation = validateInput(input);
    if (!validation.ok) {
        throw new DomainError('ValidationError', 'Invalid salary.', validation.errors);
    }
    return { input: validation.values, result: calculateSalary(validation.values.grossSalary) };
}

async function calculateAndSave(input) {
    const calculation = calculate(input);
    const record = await repository.addHistory(calculation.input, calculation.result);
    return { ...calculation.result, id: record.id, calculatedAt: record.createdAt };
}

async function history(limit = 10) {
    return repository.getHistory(limit);
}

async function csv() {
    return historyToCsv(await history(Infinity));
}

module.exports = { calculate, calculateAndSave, history, csv, clearHistory: repository.clearHistory };
