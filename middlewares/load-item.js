const service = require('../services/vacancies.service');
const DomainError = require('../services/domain-error');

module.exports = async function loadItem(req, res, next) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) {
        throw new DomainError('ValidationError', 'Invalid vacancy id.');
    }
    req.item = await service.findById(req.params.id);
    next();
};
