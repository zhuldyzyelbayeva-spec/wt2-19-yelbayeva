# CareerHub — Job Board and Internships

**Zhuldyz Yelbayeva** · Student ID **253593** · SE-2522  
Web Technologies II · Astana IT University · Assignment 2 · Variant 19

CareerHub is a server-rendered job board for managing job and internship vacancies and estimating monthly take-home salary. Assignment 2 migrates the A1 project to Express 5 and EJS using MVC with a separate service layer and a JSON repository. The listings are fictional educational seed data, not live job offers.

## Getting started

Prerequisite: Node.js 22+ (tested with Node.js 24.24.0) and npm.

```bash
git clone https://github.com/zhuldyzyelbayeva-spec/wt2-19-yelbayeva.git
cd wt2-19-yelbayeva
npm ci
npm start
```

Visit **http://localhost:3000**. For automatic reload, use `npm run dev`. Run all tests with `npm test`.

Runtime dependencies: Express 5 and EJS only. Supertest is a development dependency, used with the built-in Node test runner.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| PORT | 3000 | Server port |
| VACANCIES_FILE | data/vacancies.json | Alternative vacancy fixture used by integration tests |
| HISTORY_FILE | data/history.json | Alternative salary history fixture used by integration tests |

## Architecture

```text
app.js                           Express configuration and export
server.js                        imports the app and starts listening
routes/
  pages.routes.js                home and about
  vacancies.routes.js            vacancy HTML routes
  api.routes.js                  shared JSON controllers and A1 APIs
  calculator.routes.js           A1 calculator HTML routes
controllers/
  vacancies.controller.js        render, JSON, form context, redirects
  calculator.controller.js       calculator responses
services/
  vacancies.service.js           search/filter/sort, pagination, business rules
  vacancy-schema.js              shared schema and employment options
  calculator.service.js          A1 calculation coordination
  domain-error.js                domain errors independent of HTTP
models/
  vacancies.repository.js        fs/promises, serialized atomic JSON writes
middlewares/
  logger.js                      method, URL, status, duration on finish
  validate.js                    schema validation factory
  load-item.js                   fetch by :id or throw NotFound
  not-found.js                   unknown URLs
  error-handler.js               centralized HTML / JSON error responses
views/
  partials/header.ejs, footer.ejs
  vacancies/list.ejs, show.ejs, form.ejs
  home.ejs, about.ejs, calculator.ejs, error.ejs
public/css/style.css, js/site.js  static responsive CSS and confirmation JS
lib/                             original A1 calculator and supporting helpers
data/vacancies.json              10 seeded vacancies
data/history.json                original A1 calculation history
tests/                           A1 calculator tests and Supertest integration tests
screenshots/a2/                  browser screenshots of the A2 application
DEFENSE.md                       defense walkthrough and live-change exercises
```

The request flows from routes → controllers → services → repository. Controllers do not use filesystem operations, and services do not use Express request/response objects or HTTP status codes. The repository only reads/writes JSON.

Middleware order: parsers and static assets → logger → routers → not-found handler → four-parameter error handler. Express 5 automatically forwards rejected promises from asynchronous handlers. The repository serializes writes and atomically replaces the JSON file to reduce risk of inconsistent data.

## Main resource — Vacancy

| Field | Type / validation |
| --- | --- |
| id | UUID, generated |
| title | Required string, 2–100 characters |
| company | Required string, 2–100 characters |
| city | Required string, 2–80 characters |
| employment | Required enum: full-time, part-time, internship |
| salaryFrom | Required integer, 0–100,000,000 KZT |
| salaryTo | Required integer, 0–100,000,000 KZT |
| remote | Required boolean |
| deadline | Required ISO calendar date, must be in the future |
| createdAt | Creation timestamp (ISO) |
| updatedAt | Updated timestamp (ISO) |

The JSON file contains 10 realistic fictional records. One includes the full student name in the company text field.

### Business rules

- Maximum salary must be greater than or equal to minimum salary.
- The application deadline must be strictly after today's local calendar date.

Both rules live in `services/vacancies.service.js`, independently from field validation. Violations return **400**, and create/edit re-render with field-specific messages and entered values. Dates are checked on create and update; existing listings can naturally become expired. The centralized handler also supports 409 Conflict for an applicable state/uniqueness rule (verified in a test); Variant 19 does not require an extra uniqueness restriction.

### HTML routes (EJS)

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | / | Home | 200 | — |
| GET | /vacancies | Search, filter, sort, paginate | 200 | 400 |
| GET | /vacancies/new | Empty create form | 200 | — |
| POST | /vacancies | Create vacancy | 303 → detail | 400 |
| GET | /vacancies/:id | Details | 200 | 404 |
| GET | /vacancies/:id/edit | Filled edit form | 200 | 404 |
| POST | /vacancies/:id | Save edits | 303 → detail | 400, 404 |
| POST | /vacancies/:id/delete | Delete after browser confirmation | 303 → list | 404 |
| GET | /calculator | Salary calculator; optional grossSalary query | 200 | 400 |
| POST | /calculator | Calculate, save history, redirect to result | 303 | 400 |
| GET | /about | Student details | 200 | — |

All successful vacancy POSTs use Post/Redirect/Get with a query-based success message. Invalid forms return 400, not a redirect. Unknown URLs return 404.

### JSON API

| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | /api/vacancies | Vacancy array with list query options | 200 | 400 |
| GET | /api/vacancies/:id | One vacancy object | 200 | 404 |
| GET | /api/calculate?grossSalary=300000 | A1 calculation and history | 200 | 400 |
| POST | /api/calculate | Optional JSON/form calculation, same result structure | 200 | 400 |
| GET | /api/history?limit=10 | A1 history (limit 1–100) | 200 | 400 |
| GET | /api/history.csv | CSV export | 200 | — |
| DELETE | /api/history | Clear salary history | 204 | — |

Read-only vacancy API: create, update and delete are implemented through HTML forms; unsupported API routes return JSON 404. The centralized handler returns JSON for API errors and HTML pages for other URLs. It supports 400, 404, 409, 413 (oversized request) and 500. Server errors are logged and never expose stack traces to clients.

Examples to use in a browser or Postman:

```text
GET http://localhost:3000/api/vacancies
GET http://localhost:3000/api/vacancies?q=astana&employment=internship&sort=salaryFrom&order=asc
GET http://localhost:3000/api/vacancies?sort=unknown
GET http://localhost:3000/api/vacancies/not-found
GET http://localhost:3000/api/calculate?grossSalary=300000
GET http://localhost:3000/api/calculate?grossSalary=-1
```

Calculation response preserves the A1 shape (`input`, `result`, `calculatedAt`). Example: gross salary 300,000 KZT yields pension 30,000, medical 6,000, taxable income 234,000, income tax 23,400, and net salary **240,600 KZT**. The calculation uses the simplified educational model in A1, not current tax legislation. Original `lib/calculator.js`, `config.js`, and `tests/calculator.test.js` are unchanged.

### Search, filtering, sorting & bonus pagination

- `q`: case-insensitive text search in title, company and city (up to 200 characters).
- `employment`: one of the three enum values; an empty value means all types.
- `sort`: title, company, salaryFrom, deadline, createdAt (default createdAt).
- `order`: asc or desc (default desc).
- `page`: positive integer (default 1).
- `limit`: 1–100 (default 6 for HTML).
- Invalid known query parameter values return 400.
- HTML pagination keeps search, filter, sort, order and limit. JSON returns the full filtered/sorted array unless page or limit is explicitly supplied.

## Security and validation

EJS prints all record data with escaped output tags (`<%= %>`). Unescaped tags (`<%- %>`) are used **only** to include partials. User fields are normalized by a reusable schema middleware; unknown submitted fields are ignored. Native form constraints match the field schema. Service rules are checked again on the server.

The XSS test created a vacancy whose title was `<script>alert(1)</script>` via the browser. The title appeared literally, the HTML contained escaped characters, and no alert fired. The demo test record was removed afterward. Deletion has a confirmation prompt.

## Screenshots (real browser)

### Home
![Home](screenshots/a2/home.png)

### Filtered and sorted vacancy list
![List with filters](screenshots/a2/list-filters.png)

### Form with a salary business-rule error
![Form with errors](screenshots/a2/form-errors.png)

### Vacancy details
![Details](screenshots/a2/details.png)

### Unknown route (404)
![404 page](screenshots/a2/404.png)

### XSS escaping demonstration
![Escaped script title](screenshots/a2/xss-test.png)

### Original salary calculator in EJS
![Calculator](screenshots/a2/calculator.png)

### Responsive mobile view
![Mobile list](screenshots/a2/mobile.png)

## Automated tests

```bash
npm test
```

23 passing tests: 7 unchanged A1 calculator tests and 16 A2 tests using `node:test` and Supertest. The tests cover JSON routes, list parameters, pagination, CRUD and redirects, form errors, field normalization, business rules, XSS, 404, 409, 500, calculator integration and history. Temporary fixtures isolate the tests from the submitted seed files. The deliberate 500 test logs an expected ENOENT stack in the terminal, while the HTTP response remains generic.

Browser checks: desktop views, responsive layout at 390 px, no JavaScript errors, invalid form status 400, successful creation, rendered XSS text with no alert, delete confirmation and the calculator. The original A1 screenshots remain in `screenshots/` for reference.

## Assignment 2 submission

Submit the repository URL, tag `a2-final`, and a ZIP without `node_modules`. Merge the A2 branch into main through a GitHub pull request and apply the tag to the merged commit. See `DEFENSE.md` for the defense guide.
