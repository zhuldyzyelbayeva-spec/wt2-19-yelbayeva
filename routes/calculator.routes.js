const express = require('express');
const controller = require('../controllers/calculator.controller');

const router = express.Router();
router.get('/', controller.page);
router.post('/', controller.submit);

module.exports = router;
