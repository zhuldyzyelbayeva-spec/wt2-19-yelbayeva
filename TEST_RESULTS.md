# A3 verification

Tested on Node.js 24 and a local PostgreSQL 19 beta instance in an isolated test database. PostgreSQL setup succeeded on a fresh database and on a repeat setup.

- Automated tests: 14 passed, 0 failed (7 original salary calculator unit tests and 7 A3 integration tests).
- Verified real PostgreSQL CRUD, search/filter/pagination, nested applications, invalid and missing UUIDs, duplicate conflict, restricted deletion, report date filtering and SQL injection input.
- Verified transaction rollback after the second statement (duplicate application): 409, with unchanged application count and related row count.
- Verified A2 home, about, list, form, details, edit and calculator pages, plus HTML create/update/delete.
- External client failure and cache behavior were tested with mocked upstream responses. Independent real requests to both ExchangeRate-API and Arbeitnow also succeeded during the verification session.

The student should repeat the checks against their own PostgreSQL database before submitting. Live upstream results and network timing can change.
