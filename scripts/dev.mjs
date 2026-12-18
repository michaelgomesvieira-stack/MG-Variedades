import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import search from '../api/search.js';
import status from '../api/status.js';
const html = await readFile(new URL('../public/index.html', import.meta.url));
const port = Number(process.env.PORT) || 3000;
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost:' + port);
    let response;
    if (url.pathname === '/api/search' || url.pathname === '/api/status') {
      const request = new Request(url, { method: req.method });
      response = await (url.pathname === '/api/search' ? search : status).fetch(request);
    } else if (url.pathname === '/' || url.pathname === '/index.html') {
      response = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    } else {
      response = new Response('Não encontrado', { status: 404 });
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Erro ao processar a solicitação.');
  }
}).listen(port, '127.0.0.1', () => console.log('MG VARIEDADES: http://localhost:' + port));
