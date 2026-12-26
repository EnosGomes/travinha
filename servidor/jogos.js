/* OS JOGOS QUE O SERVIDOR SABE RODAR.
   Para pôr outro jogo no online, acrescente um item em JOGOS: as salas (salas.js) não mudam. */
import { Partida, NIVEIS } from '../js/partida.js';
import { Volei, FORMATOS } from '../js/volei.js';
import { tira, poe, encolhe, abreComando, soSegura, driblesDe, daRede, AUSENTE } from '../js/online/estado.js';
import { readFileSync } from 'node:fs';

/* os craques moram junto do desenho em 3D; aqui só interessam os números deles */
const fonte = readFileSync(new URL('../js/craques.js', import.meta.url), 'utf8'), ini = fonte.indexOf('[', fonte.indexOf('export const CRAQUES'));
const CRAQUES = new Function('return ' + fonte.slice(ini, fonte.indexOf('];', ini) + 1))();

const MAPAS = { travinha: ['rua', 'noite'], travao: ['rua', 'noite'], praia: ['areia'], volei: ['rua', 'areia', 'noite'], futvolei: ['areia'] };
const CALADOS = new Set(['aviso', 'modoSaque', 'armou', 'trocou']); /* só interessam a quem apertou, e o aparelho dele já mostrou */

export const VAGAS = 4, TIPOS = CRAQUES.length;
/* confere o que veio de fora: nada que não esteja nas listas passa */
export function confere(c) {
  const jogo = Object.hasOwn(MAPAS, c?.jogo) ? c.jogo : 'travinha'; return { jogo, estilo: c?.estilo === 'simples' ? 'simples' : 'completo', mapa: MAPAS[jogo].includes(c?.mapa) ? c.mapa : MAPAS[jogo][0], nivel: Object.hasOwn(NIVEIS, c?.nivel) ? c.nivel : 'normal', formato: Object.hasOwn(FORMATOS, c?.formato) ? c.formato : 'curto', minutos: [2, 3, 5].includes(c?.minutos) ? c.minutos : 5 };
}

export class Rodada {
  /* craques: um por vaga (null = a máquina escolhe). ajudas: por vaga */
  constructor(cfg, craques, ajudas) {
    const livres = CRAQUES.map((_, i) => i).filter(i => !craques.includes(i)).sort(() => Math.random() - .5); this.cfg = cfg; this.ids = craques.map(c => c ?? livres.pop()); this.eventos = [];
    const t = [[0, 1], [2, 3]].map(l => l.map(i => CRAQUES[this.ids[i]])), ev = (e, d) => { if (!CALADOS.has(e)) this.eventos.push([e, encolhe(d ?? null, this.p.js)]); };
    this.p = daRede(cfg.jogo) ? new Volei(t, cfg.nivel, ev, true, cfg.formato, true, cfg.jogo === 'futvolei' ? 'fute' : cfg.mapa === 'areia' ? 'areia' : 'rua', [true, true], true, cfg.estilo === 'simples') : new Partida(t, cfg.nivel, ev, true, cfg.minutos, true, true, cfg.jogo, cfg.estilo === 'simples');
    if (daRede(cfg.jogo)) this.p.js.forEach((q, i) => { q.ajuda = ajudas[i] || null; });
    this.filas = Array.from({ length: VAGAS }, () => ({ l: [], ultimo: null, visto: 0, seca: 1e9, cheia: 0 })); this.espera = 0;
  }
  get fim() { return this.p.est === 'fim'; }
  estado() { return tira(this.p, this.cfg.jogo); }
  numeros() { return this.p.stats; }
  /* comandos que chegaram da pessoa da vaga i: [número do primeiro, x, z, botões, x, z, botões...] */
  recebe(i, m) {
    const f = this.filas[i]; let n = m[0]; if (!Number.isInteger(n) || m.length > 190 || (m.length - 1) % 3) return;
    for (let k = 1; k < m.length; k += 3, n++) { if (n <= f.visto + f.l.length) continue; const [x, z, b] = [m[k], m[k + 1], m[k + 2]]; if (![x, z, b].every(Number.isInteger)) return; const h = Math.max(100, Math.hypot(x, z)) / 100; f.l.push({ n, c: [Math.round(x / h), Math.round(z / h), b & 2047] }); } if (f.l.length > 40) this.junta(f, f.l.length - 6);
  }
  /* a fila cresceu demais (a internet travou e voltou): pula os velhos, sem perder os apertos */
  junta(f, n) { const fora = f.l.splice(0, n), alvo = f.l[0]; if (!alvo) return; for (const q of fora) { alvo.c[2] |= q.c[2] & 8; if (!(alvo.c[2] >> 5 & 7)) alvo.c[2] |= q.c[2] & 224; } }
  larga(i) { const f = this.filas[i]; f.l = []; f.ultimo = null; f.seca = 1e9; this.p.js[i].ctl = null; }
  /* segue = é o mesmo aparelho, que continua contando os comandos de onde parou */
  volta(i, segue) { this.filas[i] = { l: [], ultimo: null, visto: segue ? this.filas[i].visto : 0, seca: 1e9, cheia: 0 }; }
  passo(dt) {
    const p = this.p, D = driblesDe(this.cfg.jogo);
    if (p.est === 'intervalo') { this.espera += dt; for (const f of this.filas) this.anda(f); if (this.espera > 8) { this.espera = 0; p.segundoTempo(); this.eventos.push(['voltou', null]); } return; }
    this.filas.forEach((f, i) => { const c = this.anda(f), q = p.js[i]; q.ctl = !c || f.seca > 60 ? null : c[2] & AUSENTE ? null : f.seca ? soSegura(abreComando(c, D)) : abreComando(c, D); }); p.passo(dt);
  }
  anda(f) { f.cheia = f.l.length > 5 ? f.cheia + 1 : 0; if (f.cheia > 45) { f.cheia = 0; this.junta(f, 1); } const q = f.l.shift(); if (q) { f.ultimo = q.c; f.visto = q.n; f.seca = 0; } else f.seca++; return f.ultimo; }
  vistos() { return this.filas.map(f => f.visto); }
}
