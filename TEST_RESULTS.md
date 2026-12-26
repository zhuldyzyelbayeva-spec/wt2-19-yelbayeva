# A3 verification

Environment: Node.js 24, PostgreSQL 19 beta, isolated local test database.

- Database setup: successful on a fresh database and repeated successfully.
- Automated tests: 17 passed, 0 failed (7 calculator unit tests and 10 integration tests).
- Postman collection (Newman): 26 requests, 55 assertions, 0 failures.
- Verified PostgreSQL CRUD, search/filter/pagination, nested applications, invalid and missing UUIDs, duplicate conflict, restricted deletion, report filtering and SQL injection input.
- Verified transaction rollback: a duplicate application returns 409 without changing the application count or related rows.
- Regression tests passed: PUT preserves EUR when currency is omitted, null character search returns 400, and new applications can only be pending.
- Verified A2 pages, HTML create/update/delete and the salary calculator.
- Verified live ExchangeRate-API and Arbeitnow responses. Mock upstream tests also cover cache and error handling. A deliberate bad upstream URL returned 502.
- First live conversion: 4202 ms. Cached repetition: 3 ms. Timings and provider availability can vary.

All results above are from the ChatGPT test environment.
