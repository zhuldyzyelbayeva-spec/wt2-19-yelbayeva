const express = require('express');
const vacancies = require('../controllers/vacancies.controller');
const calculator = require('../controllers/calculator.controller');
const loadItem = require('../middlewares/load-item');

const router = express.Router();
router.get('/vacancies', vacancies.list);
router.get('/vacancies/:id', loadItem, vacancies.show);
router.get('/calculate', calculator.apiCalculate);
// A1-compatible calculation/history endpoints, separate from read-only vacancies.
router.post('/calculate', calculator.apiCalculate);
router.get('/history', calculator.apiHistory);
router.get('/history.csv', calculator.csv);
router.delete('/history', calculator.clearHistory);

module.exports = router;
