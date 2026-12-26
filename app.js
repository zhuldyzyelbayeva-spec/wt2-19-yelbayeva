const express = require('express');
const path = require('node:path');
const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');
const pagesRoutes = require('./routes/pages.routes');
const vacanciesRoutes = require('./routes/vacancies.routes');
const apiRoutes = require('./routes/api.routes');
const calculatorRoutes = require('./routes/calculator.routes');

const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Order matters: parse requests, serve assets, log, route, then handle errors.
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public'), { index: false }));
app.use(logger);
app.locals.money = (value, currency = 'KZT') => Number(value).toLocaleString('en-US', {
    maximumFractionDigits: 2
}) + (currency === 'EUR' ? ' €' : ' ₸');
app.use('/', pagesRoutes);
app.use('/vacancies', vacanciesRoutes);
app.use('/api', apiRoutes);
app.use('/calculator', calculatorRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
