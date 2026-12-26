/* CONEXÃO COM O SERVIDOR E PARTIDA SEM ATRASO NO DEDO.
   O servidor manda no jogo. Para o seu craque responder na hora, a mesma partida roda aqui adiantada:
   quando chega a verdade do servidor, ela entra, os seus comandos que ele ainda não viu são refeitos por cima,
   e a diferença some aos poucos na imagem. */
import { poe, soma, estica, apertaComando, abreComando, soSegura, driblesDe } from './estado.js';
import { endereco } from './endereco.js';

const PASSO = 1 / 60, MEUS = new Set(['chute', 'passe', 'comeco', 'bote', 'bicicleta', 'manchete', 'levanta', 'graca', 'cortada', 'saque', 'mergulha']), SO_AQUI = new Set(['aviso', 'modoSaque']);
/* 3 traços verdes, 2 amarelos, 1 vermelho */
export const sinal = ms => ms === null || ms === undefined ? 0 : ms <= 100 ? 3 : ms <= 200 ? 2 : 1;
let cutuca = null; const espera = ms => new Promise(r => { cutuca = r; setTimeout(r, ms); });

export class Rede {
  constructor(avisos) { this.avisos = avisos; this.ws = null; this.sala = null; this.id = 0; this.ficha = null; this.partida = null; this.quer = false; this.vez = 0; }
  get ligada() { return this.ws?.readyState === 1; }
  /* acorda o servidor (no plano grátis ele dorme sem uso) e conecta. acordando(segundos) conta a espera */
  async conecta(acordando = () => {}) {
    if (this.ligada) return true; const vez = ++this.vez, t0 = performance.now(); this.quer = true; const conta = setInterval(() => acordando(Math.round((performance.now() - t0) / 1000)), 1000);
    try { while (this.quer && vez === this.vez && performance.now() - t0 < 100_000) { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 20_000), r = await fetch(endereco + '/saude', { signal: c.signal, cache: 'no-store' }); clearTimeout(t); if (r.ok && (await r.json()).ok && await this.abre()) return true; if (r.status === 404) await espera(4000); } catch {} await espera(1500); } } finally { clearInterval(conta); }
    return false;
  }
  abre() { return new Promise(ok => { const ws = new WebSocket(endereco.replace(/^http/, 'ws') + '/salas'), t = setTimeout(() => { ws.close(); ok(false); }, 10_000); ws.onopen = () => { clearTimeout(t); this.ws = ws; ok(true); }; ws.onmessage = e => { if (ws === this.ws) this.chega(JSON.parse(e.data)); }; ws.onclose = () => { clearTimeout(t); ok(false); if (ws === this.ws) { this.ws = null; this.caiu(); } }; }); }
  manda(o) { if (this.ligada) this.ws.send(JSON.stringify(o)); }
  desliga() { this.quer = false; this.vez++; const w = this.ws; this.ws = null; w?.close(); this.sala = null; this.ficha = null; this.partida = null; }
  sai() { this.manda({ t: 'sai' }); this.sala = null; this.ficha = null; this.partida = null; }
  /* a pessoa trocou de aba ou abriu outra coisa; na volta, se a conexão caiu, tenta de novo na hora */
  ausente(v) { this.manda({ t: 'fora', v }); if (!v) cutuca?.(); }
  /* a página foi recarregada: volta para a vaga com a ficha guardada */
  retoma(codigo, ficha) { this.sala = { codigo, gente: [] }; this.ficha = ficha; }
  /* a internet caiu: tenta voltar para a mesma vaga */
  async caiu() {
    if (!this.quer) return; const { sala, ficha } = this; if (!sala || !ficha) return this.avisos.caiu?.(false); this.avisos.caiu?.(true); const t0 = Date.now();
    while (this.quer && !this.ligada && Date.now() - t0 < 62_000) { if (await this.abre()) { this.manda({ t: 'volta', codigo: sala.codigo, ficha }); return; } await espera(1200); } if (this.quer && !this.ligada) { this.sala = this.ficha = this.partida = null; this.avisos.fechou?.('A conexão caiu e não voltou a tempo.'); }
  }
  get ping() { return this.sala?.gente.find(g => g.id === this.id)?.ping ?? null; }
  /* o ping da sala é a média de quem está ligado */
  get pingSala() { const l = (this.sala?.gente || []).map(g => g.ping).filter(p => p !== null); return l.length ? Math.round(l.reduce((a, b) => a + b) / l.length) : null; }
  chega(m) {
    if (m.t === 'p') { this.manda({ t: 'o', n: m.n }); for (const [id, p] of m.l) { const g = this.sala?.gente.find(q => q.id === id); if (g) g.ping = p; } this.avisos.ping?.(); }
    else if (m.t === 'e') this.partida?.chega(m);
    else if (m.t === 'entrou') { this.id = m.id; this.ficha = m.ficha; this.sala ||= { codigo: m.codigo, gente: [] }; }
    else if (m.t === 'sala') { this.sala = m; this.avisos.sala?.(m); }
    else if (m.t === 'comeca') this.avisos.comeca?.(m);
    else if (m.t === 'pausa') this.avisos.pausa?.(m);
    else if (m.t === 'fechou') { this.sala = this.ficha = this.partida = null; this.avisos.fechou?.(m.m); }
    else if (m.t === 'erro') { if (m.c === 'sumiu') { const tinha = this.ficha; this.sala = this.ficha = this.partida = null; if (tinha) return this.avisos.fechou?.(m.m); } this.avisos.erro?.(m); }
    else if (m.t === 'lista') this.avisos.lista?.(m.l);
  }
}

/* a partida que roda aqui, adiantada em relação à do servidor */
export class Espelho {
  constructor(rede, p, jogo, eu, estado, ev) {
    this.rede = rede; this.p = p; this.jogo = jogo; this.eu = eu; this.D = driblesDe(jogo); this.base = estado; this.chegou = []; this.n = 0; this.pend = []; this.saindo = []; this.ev = ev; this.feitos = new Map(); this.fora = false; this.ultima = performance.now();
    this.d = p.js.map(() => [0, 0, 0]); this.db = [0, 0, 0]; p.ev = (e, d) => { if (!this.aoVivo) return; const meu = d?.p === p.js[eu] || SO_AQUI.has(e); if (meu && (MEUS.has(e) || SO_AQUI.has(e))) { if (MEUS.has(e)) this.feitos.set(e, performance.now()); ev(e, d); } }; poe(p, jogo, estado);
  }
  chega(m) { this.chegou.push(m); this.ultima = performance.now(); if (this.chegou.length > 600) this.chegou.shift(); }
  get parado() { return performance.now() - this.ultima > 2500; }
  /* um passo com o seu comando */
  tica(ctl) {
    const c = apertaComando(ctl, this.D, this.fora); this.n++; this.pend.push(c); if (this.pend.length > 180) this.pend.shift(); this.saindo.push(...c); if (this.saindo.length >= 6) { this.rede.manda({ t: 'i', d: [this.n - this.saindo.length / 3 + 1, ...this.saindo] }); this.saindo = []; }
    this.aoVivo = true; this.passo(c); this.aoVivo = false;
  }
  passo(c) { const js = this.p.js; js[this.eu].ctl = c[2] & 1024 ? null : abreComando(c, this.D); if (this.p.est !== 'intervalo') this.p.passo(PASSO); for (const q of js) if (q.ctl) q.ctl = soSegura(q.ctl); }
  /* encaixa o que chegou do servidor */
  acerta() {
    if (!this.chegou.length) return; const l = this.chegou, p = this.p, js = p.js; this.chegou = []; const antes = js.map(q => [q.x, q.y, q.z]), ba = [p.b.x, p.b.y, p.b.z]; let eventos = [];
    for (const m of l) { soma(this.base, m.d); if (m.s) p.stats = m.s; if (m.a) eventos.push(...m.a); } const visto = l[l.length - 1].v[this.eu];
    poe(p, this.jogo, this.base); const falta = Math.max(0, Math.min(this.pend.length, this.n - visto)); this.pend = falta ? this.pend.slice(-falta) : []; for (const c of this.pend) this.passo(c);
    /* a imagem não pula: a diferença vira um desvio que vai sumindo. Diferença grande demais (saque, gol) entra direto */
    const junta = (d, a, b, lim) => { const v = [d[0] + a[0] - b[0], d[1] + a[1] - b[1], d[2] + a[2] - b[2]]; if (Math.hypot(...v) > lim) v.fill(0); return v; }; this.d = js.map((q, i) => junta(this.d[i], antes[i], [q.x, q.y, q.z], 2.2)); this.db = junta(this.db, ba, [p.b.x, p.b.y, p.b.z], 3);
    const agora = performance.now(); for (const [e, d] of eventos) { const q = estica(d, js); if (q?.p === js[this.eu] && MEUS.has(e) && agora - (this.feitos.get(e) || -9e9) < 900) { this.feitos.delete(e); continue; } this.ev(e, q); }
  }
  /* desenhar com o desvio: soma antes, tira depois */
  veste(dt) { const k = Math.exp(-9 * dt), kb = Math.exp(-13 * dt); this.d.forEach((d, i) => { d[0] *= k; d[1] *= k; d[2] *= k; const q = this.p.js[i]; q.x += d[0]; q.y += d[1]; q.z += d[2]; }); const d = this.db, b = this.p.b; d[0] *= kb; d[1] *= kb; d[2] *= kb; b.x += d[0]; b.y += d[1]; b.z += d[2]; }
  despe() { this.d.forEach((d, i) => { const q = this.p.js[i]; q.x -= d[0]; q.y -= d[1]; q.z -= d[2]; }); const d = this.db, b = this.p.b; b.x -= d[0]; b.y -= d[1]; b.z -= d[2]; }
}
