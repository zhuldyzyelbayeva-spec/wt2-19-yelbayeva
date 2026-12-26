# Assignment 3 — defense

## Short introduction

My project is CareerHub, a job board for vacancies and internships. In A2 I used a JSON file for vacancies. In A3 I moved vacancy data to PostgreSQL and kept the same Express/EJS website.

I have three tables: companies, vacancies and applications. A company may have many vacancies, and a vacancy may have many applications. Candidates are identified by email. The applications table represents a logical many-to-many relationship between candidate emails and vacancies. The variant card specifies three tables, so email identifies the candidate rather than using a separate candidate foreign key. A physical M:N with two foreign keys would require a fourth candidates table.

I use the pg library and parameterized SQL. The application submission uses a transaction: it increments the vacancy application count and inserts the application. If the insert fails, the count is rolled back. The report groups applications by company. I also use ExchangeRate-API to convert EUR salaries to KZT, and Arbeitnow to search sample job listings. External calls have a five-second timeout and a ten-minute cache.

## Demonstration

1. Open pgAdmin and show companies, vacancies and applications.
2. GET /api/vacancies/5ad4a47a-3e13-4a65-bfbf-e12bc053becf — inspect nested applications.
3. Show the LEFT JOIN and jsonb_agg in models/vacancies.repository.js.
4. Replace the ID with 00000000-0000-4000-8000-000000000000 (404), then with abc (400).
5. Run the Postman transaction requests. A duplicate application returns 409. Show the unchanged count (1) and list length (1).
6. Show GET /api/reports/applications-by-company.
7. GET /api/external/exchange-rate?q=EUR&amount=100 twice: compare response times; explain the cached rate. Show the EUR vacancy enriched with external data.
8. Show the original website and calculator.

## Questions

- **PK vs FK vs UNIQUE?** PK identifies each row and cannot be null; FK points to an existing parent row; UNIQUE prevents duplicate values or combinations.
- **M:N?** A link table stores one row per relationship. The unique vacancy/email pair prevents applying twice. Here the variant uses candidate_email instead of a separate candidate table, so this relationship is logical rather than a two-foreign-key physical junction.
- **ON DELETE?** RESTRICT blocks removing a referenced row, CASCADE removes dependent rows, SET NULL clears a nullable FK. We use RESTRICT to preserve applications.
- **SQL injection?** Concatenating a user's input into SQL lets it change the SQL structure. Parameters ($1, $2) keep values separate. ORDER BY identifiers must use an explicit whitelist.
- **ACID?** Atomicity: all or nothing. Consistency: rules stay true. Isolation: concurrent transactions do not interfere incorrectly. Durability: committed data survives a crash.
- **ORM?** It maps tables to objects and generates queries; raw SQL gives direct control over JOINs and transactions.
- **Index?** A data structure that speeds up some searches, joins and sorting; it uses storage and makes writes more expensive. The B-tree title index is not used to speed up strpos substring searches.
- **INNER vs LEFT JOIN?** INNER keeps matches only. LEFT keeps all rows from the left table even without a match. The report uses LEFT JOIN to include zero-application companies.
- **Why server-side external APIs?** The server validates input, protects configuration, enforces timeouts and caches responses.
- **502 vs 504?** 502 means the upstream response failed or was invalid; 504 means it did not respond within the deadline.

## Live changes

- Change the external timeout from 5000 to 1000 in services/exchange-rate.client.js.
- Add a status filter to applications.repository.js using a validated parameter, not concatenated SQL.
- Report date range already exists; show the parameters in reports.repository.js.
- For a new required column, change schema.sql, seed.sql, repository and vacancy-schema.js together.
