
const {
    PENSION_RATE,
    MEDICAL_RATE,
    INCOME_TAX_RATE,
    STANDARD_DEDUCTION
} = require('../config');

function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateSalary(grossSalary) {
    const pension = roundMoney(grossSalary * PENSION_RATE);
    const medical = roundMoney(grossSalary * MEDICAL_RATE);

    const taxableIncome = roundMoney(
        Math.max(0, grossSalary - pension - medical - STANDARD_DEDUCTION)
    );

    const incomeTax = roundMoney(taxableIncome * INCOME_TAX_RATE);

    const netSalary = roundMoney(
        grossSalary - pension - medical - incomeTax
    );

    return {
        grossSalary,
        pension,
        medical,
        standardDeduction: STANDARD_DEDUCTION,
        taxableIncome,
        incomeTax,
        netSalary
    };
}

module.exports = { calculateSalary };
