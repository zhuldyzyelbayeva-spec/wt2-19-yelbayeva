const service = require('../services/vacancies.service');

module.exports = async function loadItem(req, res, next) {
    req.item = await service.findById(req.params.id);
    next();
};
