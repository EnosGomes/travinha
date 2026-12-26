/* SALAS ONLINE, iguais para todos os jogos:
   criar e entrar, pública ou com senha, todo mundo pronto, anfitrião que passa adiante, ping,
   e a pausa para quem sai sem querer: a partida espera 1 minuto por quem trocou de aba, fechou a página ou caiu.
   Passou disso, a vaga fica com a máquina; se não sobrou ninguém, a sala se encerra. */
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { Rodada, confere, VAGAS, TIPOS } from './jogos.js';
import { diferenca } from '../js/online/estado.js';

export const REGRAS = { maxSalas: 12, /* o plano grátis do Render aguenta umas 5 partidas cheias ao mesmo tempo */ espera: 60_000, pausas: 3, folga: 3000, /* quanto se espera por quem saiu, quantas vezes por pessoa, e a contagem antes de recomeçar */ parada: 15 * 60_000, quedas: 12_000, passo: 1 / 60, envio: 3 };
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', salas = new Map(), vendo = new Set();
const limpo = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n), hash = t => createHash('sha256').update(String(t)).digest();
const manda = (ws, o) => { if (ws?.readyState !== 1) return; if (ws.bufferedAmount > 262144) return ws.terminate(); /* internet parada: derruba, e ele volta com a cópia inteira */ ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
let proximo = 1;

class Sala {
  constructor(cfg, privada, senha) { do this.codigo = Array.from(randomBytes(4), b => LETRAS[b % LETRAS.length]).join(''); while (salas.has(this.codigo)); this.cfg = cfg; this.privada = privada; this.senha = privada ? hash(senha) : null; this.gente = []; this.rodada = null; this.mexeu = Date.now(); this.segura = 0; salas.set(this.codigo, this); }
  get dono() { return this.gente.find(g => g.ws && !g.saiuEm) || this.gente.find(g => g.ws) || this.gente[0] || null; } /* a fila é por ordem de chegada: saiu o anfitrião, vale o segundo */
  get ligados() { return this.gente.filter(g => g.ws); }
  resumo() { const { codigo, privada, cfg } = this; const pg = this.ligados.map(g => g.ping).filter(p => p !== null); return { codigo, privada, cfg, ping: pg.length ? Math.round(pg.reduce((a, b) => a + b) / pg.length) : null, dono: this.dono?.nome || '', gente: this.gente.length, vagas: VAGAS, jogando: !!this.rodada }; }
  livre() { const t = i => this.gente.some(g => g.assento === i); return [0, 2, 1, 3].find(i => !t(i)); } /* um para cada time, depois completa */
  craqueLivre(q) { const u = this.gente.map(g => g.craque); return Number.isInteger(q) && q >= 0 && q < TIPOS && !u.includes(q) ? q : Array.from({ length: TIPOS }, (_, i) => i).find(i => !u.includes(i)); }
  entra(ws, nome, craque, ajudas) { const g = { id: proximo++, ficha: randomBytes(12).toString('hex'), nome, assento: this.livre(), craque: this.craqueLivre(craque), ajudas: { toque: ajudas?.toque !== false, rede: ajudas?.rede !== false }, pronto: false, ping: null, saiuEm: 0, pausas: 0, dispensado: false, ws }; this.gente.push(g); this.liga(g, ws); this.avisa(); return g; }
  liga(g, ws) { g.ws = ws; ws.eu = g; ws.sala = this; vendo.delete(ws); this.mexeu = Date.now(); manda(ws, { t: 'entrou', codigo: this.codigo, id: g.id, ficha: g.ficha }); }
  todos(o) { const s = JSON.stringify(o); for (const g of this.gente) manda(g.ws, s); }
  avisa() { const d = this.dono; this.todos({ t: 'sala', codigo: this.codigo, privada: this.privada, cfg: this.cfg, jogando: !!this.rodada, dono: d?.id, pode: this.podeComecar(), gente: this.gente.map(g => ({ id: g.id, nome: g.nome, assento: g.assento, craque: g.craque, pronto: g.pronto, ping: g.ping, caiu: !g.ws || !!g.saiuEm })) }); lista(); }
  /* ---- alguém saiu sem querer ---- */
  get faltando() { return this.gente.filter(g => g.saiuEm && !g.dispensado); }
  parou(agora = Date.now()) { return agora < this.segura || this.faltando.length > 0 || !this.gente.some(g => g.ws && !g.saiuEm); }
  avisaPausa(so) { const agora = Date.now(), f = this.faltando, m = { t: 'pausa', quem: f.map(g => g.nome), resta: f.length ? Math.max(0, Math.max(...f.map(g => g.saiuEm)) + REGRAS.espera - agora) : 0, volta: Math.max(0, this.segura - agora), dono: this.dono?.id }; if (so) manda(so, m); else this.todos(m); }
  recomeca() { this.segura = Date.now() + REGRAS.folga; clearTimeout(this.tVolta); this.tVolta = setTimeout(acorda, REGRAS.folga + 20); }
  ausenta(g) { if (g.saiuEm) return; g.saiuEm = Date.now(); if (this.rodada) { g.dispensado = ++g.pausas > REGRAS.pausas; this.rodada.larga(g.assento); this.avisaPausa(); } }
  retorna(g) { const tinha = this.faltando.length; g.saiuEm = 0; g.dispensado = false; if (!this.rodada) return; if (tinha && !this.faltando.length) this.recomeca(); this.avisaPausa(); acorda(); }
  podeComecar() { return !this.rodada && this.gente.length >= 2 && this.gente.every(g => g.ws && g.pronto); }
  /* saiu de propósito, ou caiu. Quem caiu guarda a vaga por 1 minuto, na sala e na partida */
  sai(g, caiu) {
    if (g.ws) { g.ws.eu = g.ws.sala = null; } g.ws = null; g.ping = null; this.rodada?.larga(g.assento); const esperava = this.faltando.length; this.gente = this.gente.filter(q => q !== g); if (caiu) { g.pronto = false; this.gente.push(g); this.ausenta(g); } /* vai para o fim da fila: o anfitrião passa a ser o próximo */ this.mexeu = Date.now();
    if (!this.gente.length) return this.fecha(); if (this.rodada) { if (esperava && !this.faltando.length) this.recomeca(); this.avisaPausa(); acorda(); } this.avisa();
  }
  fecha(m) { if (m) this.todos({ t: 'fechou', m }); for (const g of this.gente) if (g.ws) { g.ws.eu = g.ws.sala = null; } salas.delete(this.codigo); lista(); }
  comeca() {
    const v = Array.from({ length: VAGAS }, (_, i) => this.gente.find(g => g.assento === i)); this.rodada = new Rodada(this.cfg, v.map(g => g?.craque ?? null), v.map(g => g?.ajudas)); this.quadros = 0; this.antes = this.rodada.estado(); this.mexeu = Date.now();
    for (const g of this.gente) this.abre(g); this.avisa(); acorda();
  }
  /* passou 1 minuto: a vaga fica com a máquina */
  desiste(g) { const w = g.ws; if (w) { manda(w, { t: 'fechou', m: 'Você ficou mais de 1 minuto fora e saiu da partida.' }); } this.sai(g, false); }
  abre(g) { const v = Array.from({ length: VAGAS }, (_, i) => this.gente.find(q => q.assento === i)?.nome || null); manda(g.ws, { t: 'comeca', cfg: this.cfg, ids: this.rodada.ids, nomes: v, assento: g.assento, e: this.antes, s: this.rodada.numeros() }); }
  passo() {
    const r = this.rodada; r.passo(REGRAS.passo); if (++this.quadros % REGRAS.envio && !r.fim) return; const e = r.estado(), m = { t: 'e', v: r.vistos(), d: diferenca(this.antes, e) }; if (r.eventos.length) { m.a = r.eventos; r.eventos = []; } if (this.quadros % 60 === 0 || m.a?.some(a => ['gol', 'ponto', 'intervalo', 'bateu', 'fim'].includes(a[0]))) m.s = r.numeros(); this.antes = e; this.todos(m);
    if (r.fim) { this.rodada = null; for (const g of this.gente) { g.pronto = false; g.pausas = 0; g.dispensado = false; if (g.ws) g.saiuEm = 0; } this.mexeu = Date.now(); this.avisa(); }
  }
}

/* ---- relógio: só corre quando existe partida com alguém dentro ---- */
let relogio = null, vez = 0; const vivas = () => [...salas.values()].filter(s => s.rodada && !s.parou());
function acorda() { if (relogio) return; vez = performance.now(); relogio = setInterval(() => { const l = vivas(); if (!l.length) { clearInterval(relogio); relogio = null; return; } const agora = performance.now(); let n = 0; while (vez <= agora && n++ < 10) { vez += REGRAS.passo * 1000; for (const s of l) if (s.rodada) try { s.passo(); } catch (e) { console.error('Partida', s.codigo, e); s.rodada = null; s.fecha('A partida deu um erro e foi encerrada.'); } } if (vez < agora) vez = agora; }, 8); }

/* ---- faxina e ping, a cada 2 segundos ---- */
export function faxina() {
  const agora = Date.now(); for (const s of [...salas.values()]) {
    for (const g of [...s.gente]) if (g.saiuEm && agora - g.saiuEm >= REGRAS.espera) s.desiste(g); if (!salas.has(s.codigo)) continue; if (!s.rodada && agora - s.mexeu > REGRAS.parada) { s.fecha('Sala fechada por falta de movimento.'); continue; }
    if (s.rodada && s.faltando.length) s.avisaPausa(); s.todos({ t: 'p', n: agora, l: s.gente.map(g => [g.id, g.ping]) });
  }
}
export const total = () => ({ salas: salas.size, pessoas: [...salas.values()].reduce((n, s) => n + s.ligados.length, 0) });

/* ---- lista das salas abertas, para quem está na tela de entrar ---- */
let tLista = null; const abertas = () => ({ t: 'lista', l: [...salas.values()].filter(s => s.gente.length).map(s => s.resumo()).sort((a, b) => a.jogando - b.jogando || a.privada - b.privada).slice(0, 40) });
function lista() { if (vendo.size && !tLista) tLista = setTimeout(() => { tLista = null; const m = JSON.stringify(abertas()); for (const ws of vendo) manda(ws, m); }, 250); }

/* ---- mensagens ---- */
const erro = (ws, m, c) => manda(ws, { t: 'erro', m, c });
const FAZ = {
  lista(ws) { if (!ws.sala) { vendo.add(ws); manda(ws, abertas()); } },
  cria(ws, m) {
    if (ws.sala) return; if (salas.size >= REGRAS.maxSalas) return erro(ws, 'O servidor está cheio agora. Tente de novo daqui a pouco.'); const nome = limpo(m.nome, 14), senha = limpo(m.senha, 20); if (!nome) return erro(ws, 'Escreva o seu nome.'); if (m.privada && senha.length < 3) return erro(ws, 'A senha precisa ter 3 letras ou números, no mínimo.');
    new Sala(confere(m.cfg), !!m.privada, senha).entra(ws, nome, m.craque, m.ajudas);
  },
  entra(ws, m) {
    if (ws.sala) return; const nome = limpo(m.nome, 14), s = salas.get(limpo(m.codigo, 4).toUpperCase()); if (!nome) return erro(ws, 'Escreva o seu nome.'); if (!s) return erro(ws, 'Não achei essa sala. Ela pode ter sido fechada.', 'sumiu');
    if (s.privada) { const agora = Date.now(); ws.erros = (ws.erros || []).filter(t => agora - t < 60_000); if (ws.erros.length >= 6) return erro(ws, 'Muitas tentativas de senha. Espere um minuto.', 'senha'); if (!m.senha) return erro(ws, 'Essa sala tem senha.', 'senha'); if (!timingSafeEqual(s.senha, hash(limpo(m.senha, 20)))) { ws.erros.push(agora); return erro(ws, 'Senha errada.', 'senha'); } }
    if (s.rodada) return erro(ws, 'A partida dessa sala já começou.'); if (s.gente.length >= VAGAS) return erro(ws, 'Essa sala está cheia.'); s.entra(ws, nome, m.craque, m.ajudas);
  },
  volta(ws, m) { /* caiu e voltou: a ficha secreta prova que a vaga é dele */
    if (ws.sala) return; const s = salas.get(String(m.codigo)), g = s?.gente.find(q => q.ficha === m.ficha); if (!g) return erro(ws, 'A sala já foi encerrada.', 'sumiu'); if (g.ws) { const v = g.ws; v.eu = v.sala = null; v.close(); } s.liga(g, ws); if (s.rodada) { s.rodada.volta(g.assento); s.abre(g); } s.retorna(g); s.avisa();
  },
  pronto(ws, m) { if (!ws.eu || ws.sala.rodada) return; ws.eu.pronto = !!m.v; ws.sala.mexeu = Date.now(); ws.sala.avisa(); },
  assento(ws, m) { const s = ws.sala, i = m.i; if (!s || s.rodada || ![0, 1, 2, 3].includes(i) || s.gente.some(g => g.assento === i)) return; ws.eu.assento = i; ws.eu.pronto = false; s.mexeu = Date.now(); s.avisa(); },
  craque(ws, m) { const s = ws.sala; if (!s || s.rodada || !Number.isInteger(m.i) || m.i < 0 || m.i >= TIPOS || s.gente.some(g => g.craque === m.i)) return; ws.eu.craque = m.i; s.mexeu = Date.now(); s.avisa(); },
  comeca(ws) { const s = ws.sala; if (!s || s.dono !== ws.eu) return; if (!s.podeComecar()) return erro(ws, s.gente.length < 2 ? 'Falta mais gente: são pelo menos duas pessoas.' : 'Ainda tem gente que não está pronta.'); s.comeca(); },
  /* trocou de aba ou abriu outra coisa (v = true), e voltou (v = false) */
  fora(ws, m) { const g = ws.eu; if (!g || !ws.sala.rodada) return; if (m.v) ws.sala.ausenta(g); else if (g.saiuEm) { ws.sala.rodada.volta(g.assento, true); ws.sala.retorna(g); } ws.sala.avisa(); },
  /* o anfitrião não quer esperar: a máquina entra no lugar, e a pessoa ainda pode voltar */
  segue(ws) { const s = ws.sala; if (!s?.rodada || s.dono !== ws.eu || !s.faltando.length) return; for (const g of s.faltando) g.dispensado = true; s.recomeca(); s.avisaPausa(); },
  sai(ws) { if (ws.eu) ws.sala.sai(ws.eu, false); },
  i(ws, m) { if (ws.sala?.rodada && !ws.eu.saiuEm && !ws.sala.faltando.length && Array.isArray(m.d)) ws.sala.rodada.recebe(ws.eu.assento, m.d); },
  o(ws, m) { ws.vivo = Date.now(); if (ws.eu && Number.isFinite(m.n)) { const r = Math.max(0, Math.min(9999, Date.now() - m.n)); ws.eu.ping = ws.eu.ping === null ? r : Math.round(ws.eu.ping * .5 + r * .5); } }
};
export function atende(ws) {
  ws.vivo = Date.now(); ws.conta = 0; ws.janela = Date.now(); vendo.delete(ws);
  ws.on('message', (dados, bin) => { if (bin) return; const agora = Date.now(); if (agora - ws.janela > 1000) { ws.janela = agora; ws.conta = 0; } if (++ws.conta > 150) return ws.close(1008, 'mensagens demais'); let m; try { m = JSON.parse(dados); } catch { return; } if (!m || typeof m !== 'object' || !Object.hasOwn(FAZ, m.t)) return; try { FAZ[m.t](ws, m); } catch (e) { console.error('Mensagem', m.t, e); } });
  ws.on('close', () => { vendo.delete(ws); if (ws.eu) ws.sala.sai(ws.eu, true); }); ws.on('error', () => {});
}
