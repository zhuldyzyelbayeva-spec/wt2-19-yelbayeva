const { historyToCsv } = require('./lib/csv');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const config = require('./config');
const { calculateSalary } = require('./lib/calculator');
const { validateInput } = require('./lib/validate');

const {
    addHistory,
    getHistory,
    clearHistory
} = require('./lib/storage');

const {
    sendHtml,
    sendJson,
    readBody,
    parseQuery
} = require('./lib/http-utils');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const STUDENT_NAME = 'Zhuldyz Yelbayeva';
const STUDENT_ID = '253593';

// Format monetary values
function money(value) {
    return Number(value).toLocaleString('en-US', {
        maximumFractionDigits: 2
    }) + ' ₸';
}

// Escape user input before displaying HTML
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Determine tax category
function getCategory(result) {
    return result.incomeTax > 0
        ? 'Taxable Income'
        : 'No Income Tax';
}

// Generate history table
function renderHistory(history) {
    if (history.length === 0) {
        return '<p id="history">No calculations yet.</p>';
    }

    const rows = history.map(record => `
        <tr>
            <td>${money(record.input.grossSalary)}</td>
            <td>${money(record.result.incomeTax)}</td>
            <td>${money(record.result.netSalary)}</td>
            <td>${escapeHtml(
                new Date(record.createdAt).toLocaleString()
            )}</td>
        </tr>
    `).join('');

    return `
        <div class="table-wrapper" id="history">
            <table>
                <thead>
                    <tr>
                        <th>Gross Salary</th>
                        <th>Income Tax</th>
                        <th>Net Salary</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

// Generate calculation result
function renderResult(result) {
    if (!result) return '';

    const categoryClass = result.incomeTax > 0
        ? 'taxable'
        : 'tax-free';

    return `
        <section class="result-card">
            <span class="tag">YOUR TAKE-HOME PAY</span>

            <div class="net-salary">
                ${money(result.netSalary)}
            </div>

            <span class="category ${categoryClass}">
                ${getCategory(result)}
            </span>

            <div class="result-row">
                <span>Gross Salary</span>
                <strong>${money(result.grossSalary)}</strong>
            </div>

            <div class="result-row">
                <span>Pension</span>
                <strong>${money(result.pension)}</strong>
            </div>

            <div class="result-row">
                <span>Medical</span>
                <strong>${money(result.medical)}</strong>
            </div>

            <div class="result-row">
                <span>Standard Deduction</span>
                <strong>${money(result.standardDeduction)}</strong>
            </div>

            <div class="result-row">
                <span>Taxable Income</span>
                <strong>${money(result.taxableIncome)}</strong>
            </div>

            <div class="result-row">
                <span>Income Tax</span>
                <strong>${money(result.incomeTax)}</strong>
            </div>

            <a href="/" class="button">Calculate Again</a>
            <a href="#history" class="history-link">Last 10 calculations</a>
        </section>
    `;
}

// Generate validation errors
function renderErrors(errors) {
    return Object.values(errors)
        .map(error => `
            <div class="error" role="alert">
                ${escapeHtml(error)}
            </div>
        `)
        .join('');
}

// Render main HTML page
async function renderPage({
    grossSalary = '',
    errors = {},
    result = null
} = {}) {
    const template = await fs.readFile(
        path.join(PUBLIC_DIR, 'index.html'),
        'utf8'
    );

    const history = await getHistory(10);

    const replacements = {
        GROSS_SALARY: escapeHtml(grossSalary),
        ERRORS: renderErrors(errors),
        RESULT: renderResult(result),
        HISTORY: renderHistory(history),
        PENSION_RATE: `${config.PENSION_RATE * 100}%`,
        MEDICAL_RATE: `${config.MEDICAL_RATE * 100}%`,
        INCOME_TAX_RATE: `${config.INCOME_TAX_RATE * 100}%`
    };

    return template.replace(
        /\{\{([A-Z_]+)\}\}/g,
        (match, key) => replacements[key] ?? match
    );
}

// Generate additional HTML pages
function simplePage(title, content) {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport"
                  content="width=device-width, initial-scale=1.0">
            <title>${escapeHtml(title)} | CareerHub</title>
            <link rel="stylesheet" href="/style.css">
        </head>
        <body>
            <header>
                <nav class="container navbar">
                    <a href="/" class="logo">CareerHub.</a>
                    <div class="nav-links">
                        <a href="/">Calculator</a>
                        <a href="/about">About</a>
                    </div>
                </nav>
            </header>

            <main class="container">
                <section class="hero">
                    <h1>${escapeHtml(title)}</h1>
                </section>

                <section class="card">
                    ${content}
                    <a href="/" class="button">Back to Home</a>
                </section>
            </main>

            <footer>
                <p>${escapeHtml(STUDENT_NAME)}</p>
                <p>Student ID: ${escapeHtml(STUDENT_ID)}</p>
                <p>Web Technologies II — Variant 19</p>
            </footer>
        </body>
        </html>
    `;
}

// Route table: METHOD /path -> handler
const routes = new Map([
    ['GET /', async (req, res) => {
        return sendHtml(res, 200, await renderPage());
    }],

    ['GET /style.css', async (req, res) => {
        const css = await fs.readFile(
            path.join(PUBLIC_DIR, 'style.css'),
            'utf8'
        );

        res.writeHead(200, {
            'Content-Type': 'text/css; charset=utf-8'
        });

        return res.end(css);
    }],

    ['POST /calculate', async (req, res) => {
        const body = await readBody(req);

        const input = Object.fromEntries(
            new URLSearchParams(body)
        );

        const validation = validateInput(input);

        if (!validation.ok) {
            return sendHtml(res, 400, await renderPage({
                grossSalary: input.grossSalary,
                errors: validation.errors
            }));
        }

        const result = calculateSalary(
            validation.values.grossSalary
        );

        await addHistory(validation.values, result);

        return sendHtml(res, 200, await renderPage({
            grossSalary: validation.values.grossSalary,
            result
        }));
    }],

    ['GET /api/calculate', async (req, res) => {
        const input = parseQuery(req.url);
        const validation = validateInput(input);

        if (!validation.ok) {
            return sendJson(res, 400, {
                error: 'ValidationError',
                details: validation.errors
            });
        }

        const result = calculateSalary(
            validation.values.grossSalary
        );

        const record = await addHistory(
            validation.values,
            result
        );

        return sendJson(res, 200, {
            input: validation.values,
            result,
            calculatedAt: record.createdAt
        });
    }],

    ['GET /api/history', async (req, res) => {
        const query = parseQuery(req.url);
        const rawLimit = query.limit ?? '20';
        const limit = Number(rawLimit);

        if (
            !/^\d+$/.test(rawLimit) ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            return sendJson(res, 400, {
                error: 'ValidationError',
                details: {
                    limit: 'Limit must be between 1 and 100.'
                }
            });
        }

        return sendJson(res, 200, await getHistory(limit));
    }],

    ['DELETE /api/history', async (req, res) => {
        await clearHistory();
        res.writeHead(204);
        return res.end();
    }],

    ['GET /api/history.csv', async (req, res) => {
        const history = await getHistory(Infinity);
        const csv = historyToCsv(history);

        res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="history.csv"'
        });

        return res.end(csv);
    }],

    ['GET /about', async (req, res) => {
        return sendHtml(res, 200, simplePage(
            'About CareerHub',
            `
            <h2>Project Information</h2>
            <p><strong>Student:</strong>
                ${escapeHtml(STUDENT_NAME)}</p>
            <p><strong>Student ID:</strong>
                ${escapeHtml(STUDENT_ID)}</p>
            <p><strong>Variant:</strong> 19</p>
            <p><strong>Domain:</strong>
                Job Board and Internships</p>
            <p><strong>Course:</strong>
                Web Technologies II</p>
            <br>
            <p>CareerHub is an educational net salary
                calculator built with Node.js without
                external frameworks.</p>
            `
        ));
    }]
]);

// Create HTTP server
const server = http.createServer(async (req, res) => {
    const startTime = Date.now();
    let url;

try {
    url = new URL(req.url, 'http://localhost');
} catch {
    url = new URL('http://localhost/invalid-url');
}
    const pathname = url.pathname;
    const method = req.method;
    const isApi = pathname.startsWith('/api/');

    // Request logging
    res.on('finish', () => {
        console.log(
            `${new Date().toISOString()} ` +
            `${method} ${pathname} ` +
            `${res.statusCode} ${Date.now() - startTime}ms`
        );
    });

    try {
        // 404 Not Found
        const allowedMethods = [...routes.keys()]
            .filter(key => key.slice(key.indexOf(' ') + 1) === pathname)
            .map(key => key.split(' ')[0]);

        if (allowedMethods.length === 0) {
            if (isApi) {
                return sendJson(res, 404, {
                    error: 'NotFound',
                    message: 'Route not found.'
                });
            }

            return sendHtml(res, 404, simplePage(
                '404 — Not Found',
                '<p>The requested page does not exist.</p>'
            ));
        }

        // 405 Method Not Allowed

        if (!allowedMethods.includes(method)) {
            res.setHeader('Allow', allowedMethods.join(', '));

            if (isApi) {
                return sendJson(res, 405, {
                    error: 'MethodNotAllowed'
                });
            }

            return sendHtml(res, 405, simplePage(
                '405 — Method Not Allowed',
                '<p>This HTTP method is not supported.</p>'
            ));
        }

        const handler = routes.get(`${method} ${pathname}`);
        return await handler(req, res);
    } catch (error) {
       // 413 Payload Too Large
if (error.statusCode === 413) {
    res.setHeader('Connection', 'close');

    return sendHtml(res, 413, simplePage(
        '413 — Payload Too Large',
        '<p>Request body must not exceed 10 KB.</p>'
    ));
}

        // 500 Internal Server Error
        console.error(error);

        if (isApi) {
            return sendJson(res, 500, {
                error: 'InternalServerError',
                message: 'Something went wrong.'
            });
        }

        return sendHtml(res, 500, simplePage(
            '500 — Internal Server Error',
            '<p>Something went wrong. Please try again later.</p>'
        ));
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});