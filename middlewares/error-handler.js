const kinds = { ValidationError: 400, NotFound: 404, Conflict: 409, BadGateway: 502, GatewayTimeout: 504 };
const names = { 400: 'ValidationError', 404: 'NotFound', 409: 'Conflict', 413: 'PayloadTooLarge', 500: 'InternalServerError', 502: 'BadGateway', 504: 'GatewayTimeout' };

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    const dbErrors = {
        '23505': [409, 'A record with these values already exists.'],
        '23001': [409, 'Related records prevent this operation.'],
        '23503': [req.method === 'DELETE' || req.path.endsWith('/delete') ? 409 : 400, 'Related records prevent this operation.'],
        '23514': [400, 'A database constraint was violated.'],
        '22021': [400, 'Invalid character in input.'],
        '22P02': [400, 'Invalid identifier or value.']
    };
    const mapped = dbErrors[err.code];
    if (mapped) console.error('Database:', err.code, err.message);
    const supplied = mapped ? mapped[0] : kinds[err.kind] || err.status || err.statusCode;
    const status = [400, 404, 409, 413, 502, 504].includes(supplied) ? supplied : 500;
    if (status === 500) console.error(err.stack || err);
    const message = mapped ? mapped[1] : status === 500 ? 'Something went wrong. Please try again later.'
        : status === 413 ? 'The submitted request is too large.'
        : err.type === 'entity.parse.failed' ? 'The request body contains invalid JSON.'
        : err.message;
    const fields = status === 500 ? {} : (err.fields || {});

    if (req.path.toLowerCase() === '/api' || req.path.toLowerCase().startsWith('/api/')) {
        return res.status(status).json({
            error: names[status], message,
            ...(Object.keys(fields).length ? { fields } : {})
        });
    }
    // A failed HTML form is re-rendered at its original URL, preserving input.
    if ((status === 400 || status === 409) && res.locals.form) {
        return res.status(status).render('vacancies/form', {
            ...res.locals.form, errors: fields, message
        });
    }
    if (status === 400 && res.locals.calculatorForm !== undefined) {
        return res.status(status).render('calculator', {
            title: 'Salary calculator', grossSalary: res.locals.calculatorForm,
            errors: fields, result: null, history: [], message
        });
    }
    return res.status(status).render('error', { title: 'Error ' + status, status, message, fields });
}

module.exports = errorHandler;
