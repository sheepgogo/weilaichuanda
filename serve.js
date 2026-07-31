const http = require('http');
const fs = require('fs');
const path = require('path');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const root = process.argv[2] || process.cwd();
const port = process.argv[3] || 8080;

const srv = http.createServer((req, res) => {
  let f = req.url === '/' ? '/index.html' : decodeURIComponent(req.url).split('?')[0];
  const fp = path.join(root, f);
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not Found: ' + f); return; }
    const type = types[path.extname(fp).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(d);
  });
});

srv.listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));