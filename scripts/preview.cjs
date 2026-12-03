const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
http.createServer((request, response) => {
  let file;
  try {
    const url = new URL(request.url, 'http://localhost');
    file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/vocabulaire-rimbaud.html' : url.pathname));
    if (!file.startsWith(root + path.sep)) throw Error('Invalid path');
  } catch { response.writeHead(400); response.end(); return; }
  fs.readFile(file, (error, body) => {
    response.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(error ? 'Fichier introuvable' : body);
  });
}).listen(4173, '127.0.0.1', () => console.log('Aperçu : http://127.0.0.1:4173/'));
