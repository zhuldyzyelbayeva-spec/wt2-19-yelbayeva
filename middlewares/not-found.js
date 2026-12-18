const DomainError = require('../services/domain-error');

module.exports = function notFound(req, res, next) {
    next(new DomainError('NotFound', 'The requested page or resource was not found.'));
};
