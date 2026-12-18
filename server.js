const app = require('./app');
app.listen(process.env.PORT || 3000, () => {
    console.log('CareerHub is running on port ' + (process.env.PORT || 3000));
});
