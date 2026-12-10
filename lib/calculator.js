const config = require('../config');

function calculateSalary(grossSalary) {
    const pension = grossSalary * config.PENSION_RATE;
    const medical = grossSalary * config.MEDICAL_RATE;

    const taxableIncome = Math.max(
        0,
        grossSalary - pension - medical - config.STANDARD_DEDUCTION
    );

    const incomeTax = taxableIncome * config.INCOME_TAX_RATE;
    const netSalary = grossSalary - pension - medical - incomeTax;

    return {
        grossSalary,
        pension,
        medical,
        standardDeduction: config.STANDARD_DEDUCTION,
        taxableIncome,
        incomeTax,
        netSalary
    };
}

module.exports = { calculateSalary };
