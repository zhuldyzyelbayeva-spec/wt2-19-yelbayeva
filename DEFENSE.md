# Assignment 2 — Defense Cheat Sheet
**Zhuldyz Yelbayeva / SE-2522 / Variant 19**

## 1. Short speech (simple English)

Hello! My project is CareerHub, a job board for jobs and internships.
In Assignment 2, I migrated my Assignment 1 project to Express 5 and EJS.
The project uses the MVC pattern with a service and repository layer.

Users can create, view, edit and delete vacancies. They can also search by title,
company or city, filter by employment type, sort results and use pagination.
The data is stored in a JSON file. The repository uses asynchronous file operations.

I implemented five custom middlewares: a logger, a reusable validator, an item loader,
a not-found handler and a central error handler.
The service checks that the maximum salary is not less than the minimum salary
and that the application deadline is in the future.

EJS renders the pages on the server and escapes user data to prevent XSS.
The original salary calculator is unchanged and its tests still pass.
I also added automated API and validation tests using Supertest.

## 2. Walkthrough (4 points) — show one invalid field

1. Run `npm start`, open http://localhost:3000/vacancies/new.
2. Enter title "Frontend Intern", company "Qadam Digital", city "Astana",
   employment "internship", remote Yes, minimum salary 300000,
   maximum salary 200000, and a future deadline.
3. Click Create vacancy. The server returns 400 and displays the error under maximum salary.
   All other values stay in the form.
4. In VS Code, open the files below in this order:

**app.js** → parsers (`express.urlencoded`) turn form fields into `req.body`.
Static middleware passes the request onward; logger starts measuring time.

**routes/vacancies.routes.js** → POST "/" matches after "/vacancies" prefix.
`prepareForm('new')` stores the form information in `res.locals.form`.

**middlewares/validate.js** → validates the reusable schema from
`services/vacancy-schema.js`; both salaries are valid integers, so it sets
`req.validated` and calls `next()`.

**controllers/vacancies.controller.js** → `create()` calls `service.create(req.validated)`.

**services/vacancies.service.js** → `checkBusinessRules()` sees salaryTo < salaryFrom
and throws DomainError("ValidationError") with an error for salaryTo.
No repository write occurs.

**middlewares/error-handler.js** → Express 5 forwards the rejected promise here;
the handler maps ValidationError to 400 and renders vacancies/form.
`res.on('finish')` in logger prints method, URL, status, and duration.

If the teacher wants a FIELD-validation error (rather than a business rule):
in Postman send POST http://localhost:3000/vacancies using Body → x-www-form-urlencoded,
with title = x and the other fields valid. The validator calls next(err),
so the controller and service are skipped. The same error handler renders the form.
The browser blocks some invalid field values itself because it has required/minlength.

## 3. Theory questions (simple answers)

| Question | Answer |
| --- | --- |
| What is middleware? | A function that runs during an HTTP request. It can read or modify req/res and call next(). |
| What do next() and next(err) do? | next() continues to the next normal middleware. next(err) skips normal handlers and goes to error middleware. If no response is sent and next() is not called, the request hangs. |
| Why four parameters in the error handler? | Express recognizes error middleware by the signature (err, req, res, next). It is registered after the routes to catch their errors. |
| What is MVC? | Model stores data, View displays HTML, Controller handles requests and responses. The service contains business logic so controllers and data storage stay separate. |
| req.params vs req.query vs req.body? | params is a path value (req.params.id); query is after ? (req.query.q); body is submitted form or JSON data (req.body.title). |
| send/json/render/redirect? | send sends a response, json sends JSON, render renders an EJS template, redirect tells the browser to request another URL. |
| What is Post/Redirect/Get? | After a successful POST, return 303 and redirect to GET. Refreshing the page does not repeat the form submission. |
| EJS escaped vs unescaped? | `<%= ... %>` escapes HTML, so user input is safe text. `<%- ... %>` prints raw HTML and is only used for trusted partials in this project. It prevents XSS when output is escaped. |
| What is express.Router? | It groups related routes with a prefix and middleware, making app.js smaller and easier to maintain. |
| Why split app.js and server.js? | app.js exports the Express app for Supertest. server.js starts listening only when running the server. |
| Static vs dynamic website? | Static files are served as they are (CSS and client JS). Dynamic pages are rendered on the server from JSON data using EJS. |
| What is JSON? | JavaScript Object Notation, a text format for storing and exchanging structured data. |
| Why use async/await? | File operations return promises. await waits for their result without blocking the event loop. |
| What is XSS? | Cross-site scripting: unsafe user-supplied code can execute in a user's browser. Escaping EJS expressions prevents HTML from becoming executable code. |
| Why use UUID? | It provides a unique identifier for each vacancy, even when titles are the same. |
| Why JSON instead of SQL? | A2 requires JSON storage. In A3 the repository can be replaced with PostgreSQL while controllers and views stay largely unchanged. |
| What is Supertest? | A library that sends HTTP requests to the exported Express app and checks status codes and responses. |

### HTTP codes

- **200 OK** — successful GET.
- **303 See Other** — successful HTML POST redirects to a GET.
- **204 No Content** — salary history deleted; response body is empty.
- **400 Bad Request** — invalid field, query or business rule.
- **404 Not Found** — missing URL or ID.
- **409 Conflict** — incompatible state/duplicate when a business rule requires it; handler supports this.
- **413 Payload Too Large** — body exceeds configured limit.
- **500 Internal Server Error** — unexpected server failure; client sees generic message.

## 4. Postman examples

Set method GET and paste the URL:

```text
http://localhost:3000/api/vacancies
http://localhost:3000/api/vacancies?employment=internship&sort=salaryFrom&order=asc
http://localhost:3000/api/vacancies?sort=bad
http://localhost:3000/api/vacancies/123
http://localhost:3000/api/calculate?grossSalary=300000
http://localhost:3000/api/calculate?grossSalary=-1
```

For valid ID, copy any id from the first JSON list. POST /vacancies uses
Body → x-www-form-urlencoded and the seven field names. Note: Postman follows
redirects automatically; disable follow redirects if you want to see 303 directly.

## 5. Live changes (practice one by one; use a temporary branch)

### A. Add a second filter by remote work

1. Open services/vacancies.service.js. In parseListQuery after employment, add:
   ```js
   const remote = choice('remote', ['true', 'false'], '');
   ```
   Add remote to the return object.
2. In list(), add this condition to the existing filter:
   ```js
   && (!options.remote || String(item.remote) === options.remote)
   ```
3. In views/vacancies/list.ejs, add a labelled select with name="remote":
   ```ejs
   <div class="field">
     <label for="remote">Remote</label>
     <select id="remote" name="remote">
       <option value="">All</option>
       <option value="true" <%= options.remote === 'true' ? 'selected' : '' %>>Yes</option>
       <option value="false" <%= options.remote === 'false' ? 'selected' : '' %>>No</option>
     </select>
   </div>
   ```
4. Test /vacancies?remote=true and /api/vacancies?remote=false. Pagination retains
   remote automatically because the links are generated from options.

### B. Add field description

1. In services/vacancy-schema.js add:
   ```js
   description: { type: 'string', required: true, min: 5, max: 500 },
   ```
2. In views/vacancies/form.ejs add a description text input with the same label,
   required/minlength/maxlength, value="<%= values.description %>", and an escaped
   errors.description message, or add a description object to the textFields array.
3. In views/vacancies/show.ejs add:
   ```ejs
   <dt>Description</dt><dd><%= item.description %></dd>
   ```
4. Add descriptions to every existing record in data/vacancies.json.
   Also add a description to sample() in tests/vacancies.test.js.
   The controller and repository already store all validated schema fields.

### C. Add X-Request-Id middleware

In app.js, import randomUUID from node:crypto. Before parsers, register:

```js
app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    next();
});
```

In middlewares/logger.js, include req.requestId in console.log. This places
the request ID before parsers/static so even their responses get the header.
Show it in Postman → Headers.

### D. Change salary business rule from 400 to 409

Open services/vacancies.service.js. In checkBusinessRules, change
`new DomainError('ValidationError', 'Business rule violation.', fields)`
to `new DomainError('Conflict', 'Business rule violation.', fields)`.
The central handler already maps Conflict to 409 and re-renders the form.
Update the matching Supertest assertion from 400 to 409. This is a live-change
example only; the original Variant 19 relation correctly uses 400.

## 6. Before submission

- Run npm ci, npm test and npm start yourself.
- Check the list and calculator. On /vacancies/new, create a sample vacancy,
  edit it, and delete it after confirmation.
- Use Postman to verify 200, 400 and 404.
- Read the source files in the walkthrough, then practice one live change.
- Confirm a2 branch, pull request merged into main, a2-final tag, and ZIP without node_modules.
