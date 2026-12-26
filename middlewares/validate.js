const DomainError = require('../services/domain-error');

function isDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00.000Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// Reusable validator: collect every error and pass only normalized schema fields.
function validate(schema) {
    return (req, res, next) => {
        const input = req.body || {};
        const values = {};
        const errors = {};

        for (const [field, rule] of Object.entries(schema)) {
            const raw = input[field];
            const value = typeof raw === 'string' ? raw.trim() : raw;
            if (value === undefined || value === null || value === '') {
                if (rule.required) errors[field] = 'This field is required.';
                continue;
            }
            let normalized = value;
            switch (rule.type) {
            case 'string':
                if (typeof value !== 'string') errors[field] = 'Enter text.';
                else if (value.includes('\0')) errors[field] = 'Text cannot contain a null character.';
                break;
            case 'number':
            case 'integer':
                if (!['string', 'number'].includes(typeof value) ||
                    (typeof value === 'string' && !/^-?\d+(\.\d+)?$/.test(value)) ||
                    !Number.isFinite(Number(value))) {
                    errors[field] = 'Enter a valid number.';
                } else {
                    normalized = Number(value);
                    if (rule.type === 'integer' && !Number.isSafeInteger(normalized)) {
                        errors[field] = 'Enter a whole number.';
                    }
                }
                break;
            case 'date':
                if (!isDate(value)) errors[field] = 'Enter a real date (YYYY-MM-DD).';
                break;
            case 'enum':
                if (!rule.values.includes(value)) errors[field] = 'Choose a valid option.';
                break;
            case 'boolean':
                if (value === true || value === 'true') normalized = true;
                else if (value === false || value === 'false') normalized = false;
                else errors[field] = 'Choose Yes or No.';
                break;
            default:
                return next(new Error('Unknown schema type: ' + rule.type));
            }
            if (errors[field]) continue;
            const size = rule.type === 'string' ? normalized.length : normalized;
            if (rule.min !== undefined && size < rule.min) {
                errors[field] = rule.type === 'string'
                    ? 'Use at least ' + rule.min + ' characters.' : 'Minimum is ' + rule.min + '.';
            } else if (rule.max !== undefined && size > rule.max) {
                errors[field] = rule.type === 'string'
                    ? 'Use at most ' + rule.max + ' characters.' : 'Maximum is ' + rule.max + '.';
            } else values[field] = normalized;
        }

        if (Object.keys(errors).length) {
            return next(new DomainError('ValidationError', 'Please correct the highlighted fields.', errors));
        }
        req.validated = values;
        next();
    };
}

module.exports = validate;
