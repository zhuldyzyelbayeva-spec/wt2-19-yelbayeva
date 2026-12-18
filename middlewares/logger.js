module.exports = function logger(req, res, next) {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
        const duration = Number(process.hrtime.bigint() - start) / 1e6;
        console.log('%s %s %d %s ms', req.method, req.originalUrl, res.statusCode, duration.toFixed(2));
    });
    next();
};
