const MAX_BODY_SIZE = 10 * 1024;

function sendHtml(res, statusCode, html) {
    res.writeHead(statusCode, {
        'Content-Type': 'text/html; charset=utf-8'
    });

    res.end(html);
}

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8'
    });

    res.end(JSON.stringify(data));
}

async function readBody(req) {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    for await (const chunk of req) {
        size += chunk.length;

        if (size > MAX_BODY_SIZE) {
            tooLarge = true;
            chunks.length = 0;
        }

        if (!tooLarge) {
            chunks.push(chunk);
        }
    }

    if (tooLarge) {
        const error = new Error('Request body is too large');
        error.statusCode = 413;
        throw error;
    }

    return Buffer.concat(chunks).toString('utf8');
}

function parseQuery(url) {
    const parsedUrl = new URL(url, 'http://localhost');

    return Object.fromEntries(parsedUrl.searchParams);
}

module.exports = {
    sendHtml,
    sendJson,
    readBody,
    parseQuery
};