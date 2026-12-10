const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateSalary } = require('../lib/calculator');

test('Calculate salary of 300000 KZT', () => {
    const result = calculateSalary(300000);

    assert.equal(result.pension, 30000);
    assert.equal(result.medical, 6000);
    assert.equal(result.incomeTax, 23400);
    assert.equal(result.netSalary, 240600);
});

test('Calculate salary of 500000 KZT', () => {
    const result = calculateSalary(500000);

    assert.equal(result.netSalary, 399000);
});

test('Calculate zero salary', () => {
    const result = calculateSalary(0);

    assert.equal(result.netSalary, 0);
    assert.equal(result.incomeTax, 0);
});

test('Calculate salary of 1000000 KZT', () => {
    const result = calculateSalary(1000000);

    assert.equal(result.netSalary, 795000);
});

test('Low salary has no income tax', () => {
    const result = calculateSalary(20000);

    assert.equal(result.taxableIncome, 0);
    assert.equal(result.incomeTax, 0);
    assert.equal(result.netSalary, 17600);
});

test('Salary above deduction has income tax', () => {
    const result = calculateSalary(100000);

    assert.equal(result.taxableIncome, 58000);
    assert.equal(result.incomeTax, 5800);
    assert.equal(result.netSalary, 82200);
});

test('Tax starts right above the deduction boundary', () => {
    assert.equal(calculateSalary(34090.90).incomeTax, 0);
    assert.ok(calculateSalary(34090.92).incomeTax > 0);
});
