# CareerHub — Net Salary Calculator

## Project Information

- **Student:** Zhuldyz Yelbayeva
- **Student ID:** 253593
- **Course:** Web Technologies II
- **Assignment:** Assignment 1
- **Variant:** 19
- **Domain:** Job Board and Internships

## Project Description

CareerHub is a web-based net salary calculator that helps users estimate their take-home salary after deductions.

The application is built using native Node.js without Express or external runtime dependencies. It provides a responsive web interface, a JSON API, calculation history, and CSV export.

## Features

- Net salary calculation
- Input validation
- Responsive web interface
- Detailed salary breakdown
- Tax category display
- Persistent JSON calculation history
- REST API endpoints
- CSV history export
- Handler-based route map
- HTTP error handling
- Request logging
- Automated unit tests

## Technologies

- Node.js
- JavaScript
- HTML5
- CSS3
- JSON
- Node.js Test Runner
- Git and GitHub
- Postman

## Installation and Usage

Clone the repository:

```bash
git clone https://github.com/zhuldyzyelbayeva-spec/wt2-19-yelbayeva.git
cd wt2-19-yelbayeva
```

Install project dependencies:

```bash
npm install
```

Start the server:

```bash
npm start
```

Open the application in your browser:

http://localhost:3000

Development mode:

```bash
npm run dev
```

Run unit tests:

```bash
npm test
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| PORT | 3000 | HTTP server port |

The server uses `process.env.PORT` when provided. Otherwise, it runs on port 3000.

## Project Structure

```text
wt2-19-yelbayeva/
├── data/
│   └── history.json
├── lib/
│   ├── calculator.js
│   ├── validate.js
│   ├── storage.js
│   ├── http-utils.js
│   └── csv.js
├── public/
│   ├── index.html
│   └── style.css
├── tests/
│   └── calculator.test.js
├── config.js
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── AI_USAGE.md
└── README.md
```

## Calculation Logic

The calculator uses a simplified educational salary calculation model.

| Parameter | Value |
|---|---:|
| Pension contribution | 10% |
| Medical contribution | 2% |
| Income tax | 10% |
| Standard deduction | 30,000 KZT |

All rates and the standard deduction are stored in `config.js`.

### Formulas

```text
Pension = Gross Salary × 0.10

Medical = Gross Salary × 0.02

Taxable Income = max(0, Gross Salary
                     - Pension
                     - Medical
                     - Standard Deduction)

Income Tax = Taxable Income × 0.10

Net Salary = Gross Salary
             - Pension
             - Medical
             - Income Tax
```

### Example

For a gross salary of 300,000 KZT:

| Parameter | Amount (KZT) |
|---|---:|
| Gross Salary | 300,000 |
| Pension | 30,000 |
| Medical | 6,000 |
| Standard Deduction | 30,000 |
| Taxable Income | 234,000 |
| Income Tax | 23,400 |
| Net Salary | 240,600 |

The standard deduction reduces taxable income and is not directly subtracted from net salary.

Intermediate calculation values are not rounded. Monetary values are formatted for display.

## Input Validation

The gross salary must:

- Be provided by the user.
- Be a valid number.
- Be between 0 and 100,000,000 KZT.
- Contain no more than two decimal places.

Invalid requests return HTTP status 400 and an appropriate validation message.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Main calculator page |
| GET | `/style.css` | CSS stylesheet |
| POST | `/calculate` | Calculate salary using an HTML form |
| GET | `/api/calculate` | Calculate salary and return JSON |
| GET | `/api/history` | Retrieve calculation history |
| DELETE | `/api/history` | Clear calculation history |
| GET | `/api/history.csv` | Export history as CSV |
| GET | `/about` | Display project information |

### Calculate Salary

Request:

```http
GET /api/calculate?grossSalary=300000
```

Example response:

```json
{
  "input": {
    "grossSalary": 300000
  },
  "result": {
    "grossSalary": 300000,
    "pension": 30000,
    "medical": 6000,
    "standardDeduction": 30000,
    "taxableIncome": 234000,
    "incomeTax": 23400,
    "netSalary": 240600
  },
  "calculatedAt": "2026-12-10T18:43:44.781Z"
}
```

### Retrieve History

```http
GET /api/history?limit=10
```

The default limit is 20. The allowed range is from 1 to 100. Records are returned from newest to oldest.

### Clear History

```http
DELETE /api/history
```

Successful requests return `204 No Content`.

### Export History

```http
GET /api/history.csv
```

Downloads calculation history as a CSV file.

## HTTP Status Codes

| Status | Description |
|---|---|
| 200 | Successful request |
| 204 | History successfully