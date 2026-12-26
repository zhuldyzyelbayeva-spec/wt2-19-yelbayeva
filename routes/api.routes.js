const express = require('express');
const vacancies = require('../controllers/vacancies.controller');
const calculator = require('../controllers/calculator.controller');
const loadItem = require('../middlewares/load-item');

const integration = require('../controllers/integration.controller');
const validate = require('../middlewares/validate');
const { vacancySchema } = require('../services/vacancy-schema');
const router = express.Router();
router.get('/vacancies', vacancies.list);
router.get('/vacancies/:id', loadItem, integration.show);
router.post('/vacancies', validate(vacancySchema), vacancies.create);
router.put('/vacancies/:id', loadItem, validate(vacancySchema), vacancies.update);
router.delete('/vacancies/:id', loadItem, vacancies.remove);
router.get('/vacancies/:id/applications', loadItem, integration.listApplications);
router.post('/vacancies/:id/applications', loadItem, validate(integration.applicationSchema), integration.createApplication);
router.get('/reports/applications-by-company', integration.report);
router.get('/external/exchange-rate', integration.rate);
router.get('/external/jobs', integration.jobs);
router.get('/calculate', calculator.apiCalculate);
// A1-compatible calculation/history endpoints, separate from read-only vacancies.
router.post('/calculate', calculator.apiCalculate);
router.get('/history', calculator.apiHistory);
router.get('/history.csv', calculator.csv);
router.delete('/history', calculator.clearHistory);

module.exports = router;
