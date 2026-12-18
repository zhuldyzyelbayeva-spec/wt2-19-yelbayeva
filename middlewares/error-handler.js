const kinds = { ValidationError: 400, NotFound: 404, Conflict: 409 };
const names = { 400: 'ValidationError', 404: 'NotFound', 409: 'Conflict', 413: 'PayloadTooLarge', 500: 'InternalServerError' };

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    const supplied = kinds[err.kind] || err.status || err.statusCode;
    const status = [400, 404, 409, 413].includes(supplied) ? supplied : 500;
    if (status === 500) console.error(err.stack || err);
    const message = status === 500 ? 'Something went wrong. Please try again later.'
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
