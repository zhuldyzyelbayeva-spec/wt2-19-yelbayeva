const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.render('home', { title: 'CareerHub' }));
router.get('/about', (req, res) => res.render('about', { title: 'About CareerHub' }));

module.exports = router;
