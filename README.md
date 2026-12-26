# CareerHub — Assignment 3

**Student:** Zhuldyz Yelbayeva, SE-2522  
**Variant 19:** Job Board and Internships

CareerHub is a job board with vacancies, companies, candidate applications and the original net salary calculator. A3 replaces the A2 vacancy JSON repository with PostgreSQL. The A1 calculator and its independent history remain unchanged.

## Setup

Requirements: Node.js 22+ and PostgreSQL 13+.

1. Create a PostgreSQL database called `careerhub` (for example, in pgAdmin: Databases → Create → Database).
2. Install dependencies and copy the environment template:

```bash
npm install
cp .env.example .env
```

On Windows PowerShell use `Copy-Item .env.example .env`. Edit `.env` with your own database username and password; do not commit it. If your password includes special URL characters, percent-encode them.

```bash
npm run db:setup
npm start
```

Open http://localhost:3000. Setup runs schema and seed in one transaction; it does not drop existing tables. Use a fresh database when demonstrating the initial data.

## ER diagram

```mermaid
erDiagram
    COMPANIES ||--o{ VACANCIES : posts
    VACANCIES ||--o{ APPLICATIONS : receives
    COMPANIES {
        uuid id PK
        varchar name UK
        timestamptz created_at
    }
    VACANCIES {
        uuid id PK
        uuid company_id FK
        varchar title
        varchar city
        varchar employment
        integer salary_from
        integer salary_to
        varchar currency
        boolean remote
        date deadline
        integer application_count
        timestamptz created_at
        timestamptz updated_at
    }
    APPLICATIONS {
        uuid id PK
        uuid vacancy_id FK
        varchar candidate_email
        varchar status
        timestamptz created_at
    }
```

The physical schema follows the three-table variant card. One company posts many vacancies; one vacancy receives many applications. Candidates are identified by normalized email (not a separate fourth table). A candidate can apply to many vacancies and a vacancy can receive applications from many candidates: logically M:N, represented by applications with the unique pair (vacancy_id, candidate_email). Candidate email is an attribute, not a foreign key to a nonexistent table. This is a logical M:N relationship, not a physical two-FK junction. The assignment and variant card specify three tables; a fourth candidates table would be necessary for two physical foreign keys and should be added only with instructor approval.

```mermaid
erDiagram
    VACANCIES ||--o{ APPLICATIONS : receives
    CANDIDATE_EMAIL ||--o{ APPLICATIONS : submits
```
The second diagram shows the logical relationship only; `CANDIDATE_EMAIL` is not a physical table.

## Database design

- `companies.name` is unique. `vacancies` has a unique company/title/city combination. Applications have a unique vacancy/email pair.
- Both foreign keys use **ON DELETE RESTRICT**: a company with vacancies and a vacancy with applications must not be deleted accidentally.
- CHECK constraints protect employment, salary bounds, currency, nonnegative application count, candidate email normalization and application status. The deadline must be in the future for new or updated vacancies; this changing rule is checked by the service.
- Indexes cover company_id, vacancy_id, title and candidate_email. The B-tree title index supports ordered/range lookups; it does not accelerate the implemented substring predicate strpos(lower(title), lower($1)). A trigram index and compatible predicate could be added if needed. PostgreSQL may choose sequential scans on small tables.
- Seed: 10 vacancies, 10 companies and 6 applications, including a company named after the student. One example vacancy is in EUR. Sample companies and emails are fictional.
- I use `pg` rather than an ORM because it makes SQL, joins, transactions and parameter binding explicit. A single pool reads DATABASE_URL and closes on SIGINT/SIGTERM.

## A2 compatibility

The HTML routes and EJS layout remain in place. The vacancy repository now returns the same camelCase fields. The list service delegates filtering, sorting and pagination to SQL instead of JavaScript. The vacancy controller returns the new A3 JSON pagination envelope and API CRUD responses; HTML redirects are unchanged. A currency selector and labels were added to support EUR vacancies.

## API endpoints

| Method | Endpoint | Success |
|---|---|---|
| GET | /api/vacancies?q=&employment=&sort=&order=&page=&limit= | 200, data + meta |
| GET | /api/vacancies/:id | 200, vacancy + applications |
| POST | /api/vacancies | 201, created row + Location header |
| PUT | /api/vacancies/:id | 200, updated row |
| DELETE | /api/vacancies/:id | 204 |
| GET | /api/vacancies/:id/applications | 200, array |
| POST | /api/vacancies/:id/applications | 201, application |
| GET | /api/reports/applications-by-company?from=&to= | 200, array |
| GET | /api/external/exchange-rate?q=EUR&amount=100 | 200, conversion |
| GET | /api/external/jobs?q=developer | 200, cleaned sample jobs |
| GET | /api/vacancies/:id?include=external | 200, EUR salary enriched in KZT |

List filters: case-insensitive search by title/company/city, employment enum, sort whitelist (title, company, salaryFrom, deadline, createdAt), order asc/desc, page and limit 1–50. Default limit is 6.

Example POST / PUT JSON (choose a future deadline):

```json
{
  "title": "Junior Developer",
  "company": "Example Studio",
  "city": "Astana",
  "employment": "internship",
  "salaryFrom": 100000,
  "salaryTo": 180000,
  "currency": "KZT",
  "remote": true,
  "deadline": "2028-06-30"
}
```

Currency defaults to KZT on POST. PUT preserves the stored currency if omitted, and changes it only when an allowed currency is supplied. Company is resolved by unique name, keeping the A2 form compatible.

Application POST body: `{"candidateEmail":"candidate@example.com","status":"pending"}`. New applications always start as pending (other statuses on POST return 400); the email is normalized to lowercase. Seeded historical applications may have other statuses.

Errors: 400 invalid input or UUID, 404 missing record, 409 duplicate or referenced deletion, 502 upstream failure, 504 upstream timeout. SQLSTATE 23505, 23503 (and 23001 for RESTRICT), 23514, 22021, 22P02 are handled centrally; raw database messages are logged server-side only.

## Transaction: submit application

In `models/applications.repository.js`, use one checked-out client:
1. BEGIN and SELECT vacancy FOR UPDATE.
2. Increment vacancies.application_count.
3. INSERT the application.
4. COMMIT if both succeed, otherwise ROLLBACK and release.

Try submitting the same candidate twice. The second INSERT violates the unique pair, returns 409, and the preceding counter increment rolls back. GET the vacancy before and after to confirm that the count and related rows do not change.

## Report: applications by company

Optional dates use YYYY-MM-DD; the end date is inclusive. LEFT JOIN keeps companies with zero applications. DISTINCT prevents duplicate vacancy counts.

```sql
SELECT c.id AS "companyId", c.name AS company,
    COUNT(DISTINCT v.id)::int AS "vacancyCount",
    COUNT(a.id)::int AS "applicationCount",
    COUNT(a.id) FILTER (WHERE a.status='accepted')::int AS "acceptedCount"
FROM companies c
LEFT JOIN vacancies v ON v.company_id = c.id
LEFT JOIN applications a ON a.vacancy_id = v.id
    AND ($1::date IS NULL OR a.created_at >= $1::date)
    AND ($2::date IS NULL OR a.created_at < $2::date + INTERVAL '1 day')
GROUP BY c.id, c.name ORDER BY "applicationCount" DESC, c.name;
```

## External API

- ExchangeRate-API open endpoint (no key): configured by EXCHANGE_RATE_BASE_URL. Returns currency, target, rate, updatedAt, amount and amountKzt (server calculation). A EUR vacancy with `?include=external` also returns salaryFromKzt and salaryToKzt.
- Arbeitnow (no key): configured by ARBEITNOW_BASE_URL. Returns at most 10 matching job samples with title, company, location, remote, url, tags, and computed tagCount. These are external samples, not automatically inserted into the local database.
- Both clients use global fetch, AbortSignal.timeout(5000), response.ok checks, input validation, and a 10-minute in-memory Map. Cache hits avoid a network request; failures are not cached.
- No API calls are made directly from the browser. Live public results can change.

## Postman

Import both JSON files in `postman/`, select CareerHub local, and run the Database and CRUD folder in order. It saves the created vacancy ID and uses it in later requests. It leaves one demonstration vacancy with a reference for the rollback and 409 tests.

Run the Live external APIs folder when Internet access is available. If the job search returns no matches, change jobQuery in the environment. For the deliberate 502 test, run a second server using the same database but a wrong upstream base URL:

PowerShell:
```powershell
$env:PORT="3001"
$env:EXCHANGE_RATE_BASE_URL="http://127.0.0.1:1/"
npm start
```

macOS/Linux:
```bash
PORT=3001 EXCHANGE_RATE_BASE_URL=http://127.0.0.1:1/ npm start
```

Run the Upstream failure folder against failureBaseUrl (port 3001). The wrong URL is server configuration, never an arbitrary URL sent by a client.

## Automated tests

Create a separate empty PostgreSQL database `careerhub_test` and run:

```bash
TEST_DATABASE_URL=postgresql://postgres:your_password@localhost:5432/careerhub_test npm test
```

PowerShell: set `$env:TEST_DATABASE_URL="postgresql://postgres:your_password@localhost:5432/careerhub_test"`, then `npm test`. The integration suite runs schema/seed and tests CRUD, SQL injection, transaction rollback, report, mock upstream status handling/cache and A2 pages. The regression tests specifically cover preserving EUR on PUT, rejecting null characters with HTTP 400, and blocking non-pending initial statuses. The calculator unit tests also run. Without TEST_DATABASE_URL, database integration tests are explicitly skipped.

## Submission (Git)

The supplied Git bundle contains branch a3 and its commit history. Import it into the existing repository with `git fetch /path/to/careerhub-a3.bundle a3:a3` if the local branch does not exist, then `git switch a3`. Push the branch to your own GitHub repository, open a pull request from a3 into main, and merge it. After GitHub merges the pull request, run `git switch main`, `git pull --ff-only origin main`, `git tag a3-final` and `git push origin a3-final`. Do not create the final tag before verifying the merge. The supplied local bundle alone is not evidence of a GitHub pull request.
