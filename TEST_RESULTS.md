# A3 verification

Tested on Node.js 24 and a local PostgreSQL 19 beta instance in an isolated test database. PostgreSQL setup succeeded on a fresh database and on a repeat setup.

- Automated tests: 14 passed, 0 failed (7 original salary calculator unit tests and 7 A3 integration tests).
- Verified real PostgreSQL CRUD, search/filter/pagination, nested applications, invalid and missing UUIDs, duplicate conflict, restricted deletion, report date filtering and SQL injection input.
- Verified transaction rollback after the second statement (duplicate application): 409, with unchanged application count and related row count.
- Verified A2 home, about, list, form, details, edit and calculator pages, plus HTML create/update/delete.
- External client failure and cache behavior were tested with mocked upstream responses. Independent real requests to both ExchangeRate-API and Arbeitnow also succeeded during the verification session.

The student should repeat the checks against their own PostgreSQL database before submitting. Live upstream results and network timing can change.

## Postman collection verification

The complete collection ran against two local application processes using Newman:
- 24 requests, 50 assertions, 0 failures.
- Both external APIs returned live 200 responses.
- First exchange conversion: 3523 ms; repeated cached conversion: 2 ms in this run.
- Wrong upstream base URL on port 3001 returned 502 as expected.

## Review fixes — retest

After the review feedback, the revised code was tested on a fresh local PostgreSQL 19 beta database. Setup succeeded twice; all 17 automated tests passed (0 failures), including the three new regression tests. The complete Newman collection ran 26 requests and 55 assertions with 0 failures, including real upstream responses and the deliberate 502 failure. The first live conversion took 4202 ms and the cached repetition took 3 ms. These timings and live provider availability are specific to this run.

The reviewer separately reported testing the earlier revision on PostgreSQL 16; the revised build was tested here on PostgreSQL 19 beta, not independently re-tested on 16.
