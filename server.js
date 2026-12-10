const http = require('node:http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8'
    });

    res.end('<h1>Welcome to CareerHub!</h1>');
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});