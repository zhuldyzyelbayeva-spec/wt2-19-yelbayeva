require('dotenv').config({ quiet: true });
const app = require('./app');
const pool = require('./db/pool');
const port = process.env.PORT || 3000;
const server = app.listen(port, () => console.log('CareerHub is running on port ' + port));
function shutdown() { server.close(async () => { await pool.end(); }); }
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
