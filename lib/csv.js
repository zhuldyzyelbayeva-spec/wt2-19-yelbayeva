
function historyToCsv(history) {
    const header = [
        'ID',
        'Gross Salary',
        'Pension',
        'Medical',
        'Standard Deduction',
        'Taxable Income',
        'Income Tax',
        'Net Salary',
        'Created At'
    ].join(',');

    const rows = history.map(record => [
        record.id,
        record.result.grossSalary.toFixed(2),
        record.result.pension.toFixed(2),
        record.result.medical.toFixed(2),
        record.result.standardDeduction.toFixed(2),
        record.result.taxableIncome.toFixed(2),
        record.result.incomeTax.toFixed(2),
        record.result.netSalary.toFixed(2),
        record.createdAt
    ].join(','));

    return [header, ...rows].join('\r\n');
}

module.exports = { historyToCsv };
