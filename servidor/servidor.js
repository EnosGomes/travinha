/* SERVIDOR DO BOLA NA RUA: abre as salas online e também entrega o jogo, para testar no computador.
   Rodar aqui: npm install --prefix servidor && node servidor/servidor.js, e abrir http://localhost:3000 */
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { atende, faxina, total, REGRAS } from './salas.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)), PORTA = +process.env.PORT || 3000;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
const site = http.createServer(async (q, r) => {
  let u; try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  /* o jogo chama este endereço para acordar o servidor antes de conectar */
  if (u === '/saude') { r.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); r.end(JSON.stringify({ ok: true, ...total() })); return; }
  if (u === '/') u = '/index.html'; const alvo = path.normalize(path.join(RAIZ, u));
  if (!/^\/(index\.html|(css|js|fontes|sons|texturas)\/[\w./-]+)$/.test(u) || !alvo.startsWith(RAIZ) || u.includes('..')) { r.writeHead(404).end('Não encontrado'); return; }
  try { const s = await stat(alvo); if (!s.isFile()) throw 0; r.writeHead(200, { 'content-type': TIPOS[path.extname(alvo)] || 'application/octet-stream', 'content-length': s.size, 'cache-control': 'no-cache' }); q.method === 'HEAD' ? r.end() : createReadStream(alvo).pipe(r); } catch { r.writeHead(404).end('Não encontrado'); }
});
const wss = new WebSocketServer({ server: site, path: '/salas', maxPayload: 4096, perMessageDeflate: false }); wss.on('connection', ws => { ws._socket?.setNoDelay?.(true); atende(ws); });
/* conexão que parou de responder é derrubada: assim a sala percebe quem caiu de verdade */
setInterval(() => { faxina(); const agora = Date.now(); for (const ws of wss.clients) if (ws.eu && agora - ws.vivo > REGRAS.quedas) ws.terminate(); }, 2000);
site.listen(PORTA, '0.0.0.0', () => console.log(`Bola na Rua online na porta ${PORTA}`));
