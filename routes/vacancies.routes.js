const express = require('express');
const controller = require('../controllers/vacancies.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { vacancySchema } = require('../services/vacancy-schema');

const router = express.Router();
const validateVacancy = validate(vacancySchema);

router.get('/', controller.list);
router.get('/new', controller.newForm); // before /:id
router.post('/', controller.prepareForm('new'), validateVacancy, controller.create);
router.get('/:id', loadItem, controller.show);
router.get('/:id/edit', loadItem, controller.editForm);
router.post('/:id', loadItem, controller.prepareForm('edit'), validateVacancy, controller.update);
router.post('/:id/delete', loadItem, controller.remove);

module.exports = router;
