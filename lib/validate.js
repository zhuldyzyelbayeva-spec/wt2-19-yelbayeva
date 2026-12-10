function validateInput(input) {
    const errors = {};
    const rawSalary = input.grossSalary;
    let grossSalary;

    if (
        rawSalary === undefined ||
        rawSalary === null ||
        String(rawSalary).trim() === ''
    ) {
        errors.grossSalary = 'Gross salary is required.';
    } else if (
        !['string', 'number'].includes(typeof rawSalary) ||
        !/^\d+(\.\d{1,2})?$/.test(String(rawSalary).trim())
    ) {
        errors.grossSalary = 'Enter a valid non-negative salary with up to 2 decimal places.';
    } else {
        grossSalary = Number(rawSalary);

        if (!Number.isFinite(grossSalary) ||
            grossSalary > 100000000) {
            errors.grossSalary = 'Salary must be between 0 and 100000000 KZT.';
        }
    }

    return {
        ok: Object.keys(errors).length === 0,
        values: { grossSalary },
        errors
    };
}

module.exports = { validateInput };
