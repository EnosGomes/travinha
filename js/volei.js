/* VÔLEI DE RUA, 2 contra 2: bola, toques, saque, bloqueio, pontos e a cabeça da máquina. Sem desenho nenhum.
   Mesmos eixos da travinha: x é o comprimento da rua, z atravessa, y é a altura. A rede fica em x = 0.
   O time 0 é sempre o seu. */
import { chaoEm } from './partida.js';
import { rnd, semente } from './sorte.js';
export const QUADRA = { X: 7.5, Z: 3.5, REDE: 2.17, R: .16 };
/* o piso muda o jogo. Na areia: quadra de 16 x 8, sem calçada, perna pesada, salto menor, cansaço, vento e bola que morre no chão.
   casa = para onde o seu lado volta entre os toques; esforco = quanto cada coisa gasta de fôlego */
export const PISOS = {
  rua:   { X: 7.5, Z: 3.5, LIM: 5.95, anda: 5.6, corre: 1, salto: 1, quica: .6, rola: .78, vento: 0, areia: false },
  /* futevôlei: mesma areia e mesma quadra, sem as mãos. A rede acompanha o tamanho da turma */
  fute:  { X: 8, Z: 4, LIM: 9, anda: 7, corre: .95, salto: .95, quica: .12, rola: .3, vento: .3, areia: true, fute: true, REDE: 1.95, ALTO: 2.12, MAO: 1.34, BAIXO: .5, esforco: { metro: .018, salto: .07, peixe: .1, respira: .03, ponto: .14 } },
  areia: { X: 8, Z: 4, LIM: 9, anda: 7, corre: .93, salto: .94, quica: .12, rola: .3, vento: .42, areia: true, esforco: { metro: .022, salto: .09, peixe: .12, respira: .028, ponto: .12 } }
};
const { R } = QUADRA, G = 9, GP = 14, MEDIDAS = { REDE: QUADRA.REDE, ALTO: 2.5, MAO: 1.75, BAIXO: .85, fute: false }; let { REDE, ALTO, MAO, BAIXO, fute } = MEDIDAS;

/* ---- ajustes fáceis ---- */
export const FORMATOS = { curto: { nome: '1 set', sets: [15], areia: [21], fute: [18] }, melhor3: { nome: 'Melhor de 3', sets: [15, 15, 11], areia: [21, 21, 15], fute: [18, 18, 15] } };
const NIV = {
  facil:   { vel: .84,  reage: .6, erro: 1.5, pinta: .15, bloq: .25,  peixe: .2, mira: .3, defesa: -.05, rede: .16, viagem: .25 },
  normal:  { vel: .9,  reage: .4, erro: 1.1, pinta: .35, bloq: .42, peixe: .35,  mira: .5, defesa: 0,    rede: .09, viagem: .55 },
  dificil: { vel: .97, reage: .29, erro: .8,  pinta: .6,  bloq: .65, peixe: .7,  mira: .8, defesa: .06,   rede: .05, viagem: .8 }
};
const PAR = { vel: .93, reage: .38, erro: 1, pinta: .4, bloq: .4, peixe: .42, mira: .5, defesa: .02, rede: .08, viagem: .6 };
const CORRE = 5.7, PEITO = .92; /* altura do peito da turma */
let { X, Z } = QUADRA; /* medidas da quadra em jogo: cada partida põe as suas antes de dar um passo */

const hip = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => hip(a.x - b.x, a.z - b.z), giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), acaso = (a, b) => a + rnd() * (b - a), sorte = p => rnd() < p;

export class Volei {
  constructor(times, nivel, ev = () => {}, humano = true, formato = 'melhor3', solo = false, piso = 'rua', oculos = [true, true], online = false, simples = false) {
    this.simples = simples; /* só saque, passe e ataque */ this.online = online; this.treino = !times[1].length; this.sozinho = this.treino && times[0].length === 1; this.sem = semente.nova(); this.piso = PISOS[piso]; this.entra(); this.oculos = oculos; this.vira = false; this.vento = { x: 0, z: 0 }; this.sopra();
    this.n = NIV[nivel]; this.ev = ev; this.humano = humano; this.solo = solo || online; this.alvos = FORMATOS[formato][fute ? 'fute' : this.piso.areia ? 'areia' : 'sets']; this.tempo = 1; this.gols = [0, 0]; this.sets = [0, 0]; this.parciais = [];
    this.js = times.flatMap((t, time) => t.map((d, i) => ({ d, v: d.volei, time, i, x: 0, z: 0, y: 0, alt: 0, vy: 0, r: 0, vx: 0, vz: 0, fol: 1, cansado: false, stun: 0, caiu: false, mov: null, quer: 0, tQuer: 0, armado: 0, pinta: false, carga: -1, segurou: false, guarda: 0, viagem: !fute && !simples, shark: false, leve: false, ctl: null, ajuda: null, ia: { espera: 0, bloq: false, plano: 0, deixa: false } })));
    this.stats = [0, 1].map(() => ({ ace: 0, cortada: 0, shark: 0, largada: 0, bloqueio: 0, peixinho: 0, erro: 0 })); this.b = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0 }; this.vezDe = [1, 1]; this.maior = 0; this.trocas = 0;
    this.auto = { toque: true, rede: true }; /* ajudas: tocar na bola e correr para o ataque sem você apertar nada */
    this.ativo = this.js[0]; this.sacaTime = 0; this.prepara(); this.sem = semente.tira();
  }
  entra() { ({ X, Z } = this.piso); ({ REDE, ALTO, MAO, BAIXO, fute } = { ...MEDIDAS, ...this.piso }); semente.poe(this.sem); }
  ctlDe(p) { return this.online ? p.ctl : this.ctl; }
  ajudaDe(p) { return this.online ? p.ajuda || this.auto : this.auto; }
  get carga() { return this.ativo.carga; }
  set carga(v) { for (const p of this.js) if (!this.online || p === this.ativo) p.carga = v; }
  /* estilo do seu saque: começa em viagem e fica no que você escolher */
  get viagem() { return this.ativo.viagem; }
  set viagem(v) { for (const p of this.js) if (!this.online && !p.time) p.viagem = v; }
  get alvo() { return this.alvos[this.tempo - 1]; }
  sent(p) { return ((p.time ?? p) === 0 ? 1 : -1) * (this.tempo % 2 ? 1 : -1) * (this.vira ? -1 : 1); }
  chao(z) { return this.piso.areia ? 0 : chaoEm(z); }
  /* o vento muda a cada troca de lado: a bola voa torta e o círculo no chão já conta com isso */
  sopra() { const v = this.piso.vento, a = rnd() * 6.283, f = v * (.35 + rnd() * .65); this.vento = { x: Math.cos(a) * f, z: Math.sin(a) * f * .7 }; }
  cansa(p, q) { if (!this.piso.areia) return; p.fol = lim(p.fol - q / (p.d.folego || 1), 0, 1); p.cansado = p.fol < .3; }
  perna(p) { return this.piso.corre * (p.fol < .5 ? .8 + p.fol * .4 : 1); }
  par(p) { return this.js.find(q => q.time === p.time && q !== p); }
  time(t) { return this.js.filter(q => q.time === t); }
  foca(p) { if (!this.solo) this.ativo = p; }
  /* guardar e retomar: placar, set, lados, quem saca e fôlego. O ponto em andamento recomeça do saque */
  foto() { const k = ['tempo', 'gols', 'sets', 'parciais', 'vira', 'sacaTime', 'vezDe', 'stats', 'est', 'viagem', 'maior']; return { ...Object.fromEntries(k.map(n => [n, this[n]])), fol: this.js.map(p => p.fol) }; }
  retoma(f) { this.entra(); const { fol, est, ...r } = f; Object.assign(this, r); this.js.forEach((p, i) => { p.fol = fol[i] ?? 1; }); if (est === 'intervalo') return this.segundoTempo(); if (est === 'ponto') return this.segue(); this.vezDe[this.sacaTime] ^= 1; this.prepara(); }
  mudaSolo(v) { this.solo = v; if (v) this.ativo = this.js[0]; this.carga = -1; }
  muda(est, t) { this.est = est; this.t = t; }
  mesmo(p) { return this.online ? !!p.ctl : this.humano && p === this.ativo; }
  niv(p) { return this.online || p.time ? this.n : PAR; }

  /* ================= PONTOS ================= */
  prepara() { /* quem saca vai para o fundo; os outros abrem na quadra */
    this.vezDe[this.sacaTime] ^= 1; const s0 = this.sacador = this.time(this.sacaTime)[this.vezDe[this.sacaTime]] || this.js[0];
    for (const p of this.js) { const s = this.sent(p), saca = p === s0, parc = p.time === this.sacaTime && !saca; Object.assign(p, { x: -s * (saca ? X + .45 : parc ? 1.6 : 4.7), z: saca ? 1.2 : parc ? -.6 : p.i ? 1.7 : -1.7, alt: 0, vy: 0, vx: 0, vz: 0, r: s * Math.PI / 2, mov: null, stun: 0, caiu: false, quer: 0, armado: 0, carga: -1 }); Object.assign(p.ia, { espera: 0, bloq: false, deixa: false }); p.y = this.chao(p.z); p.chao = p.y; }
    this.ultimo = null; this.posse = this.sacaTime; this.toques = 0; this.resp = null; this.ralou = 0; if (s0.time === 0) this.foca(s0); else this.foca(this.js[0]); this.naMao(); this.muda('saque', 1.1);
  }
  naMao() { const p = this.sacador, s = this.sent(p); Object.assign(this.b, { x: p.x + s * .34, y: fute ? p.y + R : p.y + .95, z: p.z + s * .12, vx: 0, vy: 0, vz: 0 }); }
  ponto(time, motivo, p) {
    if (this.est !== 'rali') return; this.quemFez = time; this.gols[time]++; const u = this.ultimo, autor = u && u.p.time === time ? u.p : null, st = this.stats[time]; let como = motivo;
    if (motivo === 'chao') { como = u?.tipo === 'saque' && autor ? 'ace' : autor && ['cortada', 'shark', 'largada', 'bloqueio'].includes(u.tipo) ? u.tipo : 'caiu'; if (st[como] !== undefined) st[como]++; } else this.stats[1 - time].erro++;
    this.maior = Math.max(this.maior, this.ralou); this.muda('ponto', 2.1); this.ev('ponto', { time, como, p: autor, culpa: u?.p }); if (time !== this.sacaTime && !this.treino) this.sacaTime = time;
  }
  /* treino: a sua quadra recebe uma bola fácil, jogada do outro lado, para você receber, levantar e atacar */
  lanca() {
    this.prepara(); const s = this.sent(0); for (const p of this.js) Object.assign(p, { x: -s * 4.2, z: this.sozinho ? 0 : p.i ? 1.7 : -1.7 }); Object.assign(this.b, { x: s * 5.5, y: 1.7, z: acaso(-1.5, 1.5) });
    this.ultimo = { p: { time: 1, i: 9, d: { nome: 'Treino' }, v: this.js[0].v }, tipo: 'graca' }; this.posse = 1; this.toques = 3; this.muda('rali', 0); this.manda({ x: -s * acaso(3.2, 5), z: acaso(-2, 2) }, 2.1, true); this.novaBola(); this.ev('lanca');
  }
  segue() {
    if (this.treino) { this.vezBola = !this.vezBola; return this.vezBola ? this.lanca() : this.prepara(); }
    for (const p of this.js) this.cansa(p, -(this.piso.esforco?.ponto || 0) * (p.d.folego || 1)); const [a, b] = this.gols; if (Math.max(a, b) >= this.alvo && Math.abs(a - b) >= 2) { const v = a > b ? 0 : 1; this.sets[v]++; this.parciais.push([a, b]); if (this.sets[v] > this.alvos.length / 2) { this.muda('fim', 0); this.ev('fim'); } else { this.muda('intervalo', 0); this.ev('intervalo', { time: v }); } return; }
    /* na areia, os times trocam de lado a cada 7 pontos (5 no set decisivo) */
    if (this.piso.areia && (a + b) % (this.tempo === 3 ? 5 : fute ? 6 : 7) === 0) { this.vira = !this.vira; this.sopra(); this.prepara(); this.ev('lado'); return; }
    this.prepara();
  }
  segundoTempo() { this.entra(); this.sacaTime = this.tempo % 2; this.tempo++; this.gols = [0, 0]; this.vezDe = [1, 1]; this.vira = false; for (const p of this.js) p.fol = 1; this.sopra(); this.prepara(); }

  /* ================= BOLA ================= */
  noAr() { return this.est === 'rali'; }
  em(t) { const b = this.b; return { x: b.x + b.vx * t + this.vento.x * t * t / 2, y: b.y + b.vy * t - G * t * t / 2, z: b.z + b.vz * t + this.vento.z * t * t / 2 }; }
  /* em quanto tempo a bola desce até a altura h; -1 = não passa mais por lá */
  cai(h) { const b = this.b, d = b.vy * b.vy + 2 * G * (b.y - h); return d < 0 ? -1 : (b.vy + Math.sqrt(d)) / G; }
  fora(q) { return Math.abs(q.x) > X + R * .6 || Math.abs(q.z) > Z + R * .6; }
  /* manda a bola daqui até lá em T segundos; limpa = garante que passa por cima da rede */
  manda(a, T, limpa, conta = 1) { /* conta = quanto quem bateu descontou do vento */
    const b = this.b, cruza = b.x * a.x < 0, u = b.x / (b.x - a.x), y = a.y ?? R; if (limpa && cruza) for (let i = 0; i < 60; i++) { const t = T * u, vy = (y - b.y + G * T * T / 2) / T; if (b.y + vy * t - G * t * t / 2 > REDE + R + .08) break; T *= 1.04; }
    b.vx = (a.x - b.x) / T - this.vento.x * T / 2 * conta; b.vz = (a.z - b.z) / T - this.vento.z * T / 2 * conta; b.vy = (y - b.y + G * T * T / 2) / T; return T;
  }
  bola(dt) { const n = Math.max(1, Math.ceil(hip(this.b.vx, this.b.vy, this.b.vz) * dt / .07)); for (let i = 0; i < n; i++) this.pedaco(dt / n); }
  pedaco(dt) {
    const b = this.b, ax = b.x; b.vy -= G * dt; if (this.est === 'rali') { b.vx += this.vento.x * dt; b.vz += this.vento.z * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const viva = this.est === 'rali';
    if (Math.sign(ax) !== Math.sign(b.x) && ax !== 0) {
      if (viva && this.bloqueia(ax)) return;
      if (b.y < REDE + R * .8 && Math.abs(b.z) < Z + .25) { const fita = b.y > REDE - .1 && Math.abs(b.vx) < 11; if (fita) { b.vx *= .4; b.vy = Math.max(b.vy, 0) + 1.6; b.vz *= .5; this.ev('fita', { x: 0 }); } else { b.x = Math.sign(ax || 1) * .06; b.vx *= -.1; b.vy *= .25; b.vz *= .3; this.ev('rede', { x: 0, viva }); if (viva) this.naRede = true; } if (viva) this.novaBola(false); }
    }
    const L = this.piso.LIM; if (Math.abs(b.z) > L - R && b.y < 3) { b.z = Math.sign(b.z) * (L - R); b.vz *= -.5; }
    const c = this.chao(b.z) + R; if (b.y < c) { b.y = c; const f = -b.vy; b.vy = f > 1 ? f * this.piso.quica : 0; b.vx *= this.piso.rola; b.vz *= this.piso.rola; if (f > 1) this.ev('quica', { f, x: b.x }); if (viva) { const u = this.ultimo; this.ev('caiu', { x: b.x, z: b.z }); if (this.fora(b)) this.ponto(1 - u.p.time, this.naRede ? 'rede' : 'fora'); else { const dono = this.sent(0) * b.x < 0 ? 0 : 1; this.ponto(1 - dono, dono === u.p.time ? this.naRede ? 'rede' : 'erro' : 'chao'); } } }
  }
  /* mãos por cima da rede na hora em que a bola cruza */
  bloqueia(ax) {
    const b = this.b, u = this.ultimo; if (fute || !u || u.tipo === 'saque') return false; const q = this.time(1 - u.p.time).filter(p => Math.abs(p.x) < 1.15 && p.alt > .18 && Math.abs(p.z - b.z) < .62 && b.y < p.alt + 2.05 && b.y > REDE - .1).sort((a, c) => Math.abs(a.z - b.z) - Math.abs(c.z - b.z))[0]; if (!q) return false;
    const d = Math.abs(q.z - b.z); if (!sorte((d < .34 ? .8 : .45) * (.85 + q.v.salto * .15))) return false; const seco = sorte(.62); b.x = ax; if (seco) { b.vx *= -.24; b.vy = -4.5; b.vz = b.vz * .4 + acaso(-1, 1); } else { b.x = -Math.sign(ax) * .3; b.vx = -Math.sign(ax) * acaso(1.2, 2.6); b.vy = acaso(4, 5.5); b.vz = acaso(-1.4, 1.4); }
    this.ultimo = { p: q, tipo: 'bloqueio', solto: true }; this.posse = q.time; this.toques = this.piso.areia ? 1 : 0; /* na areia o bloqueio gasta um dos três toques */ this.ev('bloqueou', { p: q, seco }); this.novaBola(); return true;
  }
  /* a cada toque: de quem é a próxima bola? */
  novaBola(espera = true) {
    const t = Math.max(0, this.cai(BAIXO)), c = this.em(t), u = this.ultimo, time = this.sent(0) * c.x < 0 ? 0 : 1; this.queda = this.em(Math.max(0, this.cai(R))); this.ladoDe = time; const l = this.time(time).filter(p => !(u && u.p === p && !u.solto)); const cheio = this.posse === time && this.toques >= 3;
    this.resp = cheio ? null : l.reduce((m, p) => !m || dist(p, c) < dist(m, c) ? p : m, null); if (this.resp?.time === 0) this.foca(this.resp);
    for (const p of this.js) { p.quer = p.armado = 0; p.shark = p.leve = false; const n = this.niv(p), i = p.ia; i.plano = 0; i.deixa = false; i.quis = false; if (p.time !== u?.p.time && espera) i.espera = n.reage * acaso(.7, 1.3) * (u && (u.tipo === 'cortada' || u.tipo === 'shark') ? 1 : .6); i.bloq = !fute && !this.simples && p.time !== this.posse && this.toques === 2 && sorte(n.bloq); }
    if (this.resp && this.fora(this.queda) && u.p.time !== time && Math.max(Math.abs(this.queda.x) - X, Math.abs(this.queda.z) - Z) > .2) this.resp.ia.deixa = sorte(.55 + this.niv(this.resp).mira * .5);
  }
  tq(time) { return this.posse === time ? this.toques : 0; }
  conta(p, tipo) { if (this.posse !== p.time) { this.posse = p.time; this.toques = 0; this.trocas++; } this.toques++; this.ralou++; this.naRede = false; this.ultimo = { p, tipo, solto: this.sozinho }; /* treinando sozinho, pode tocar duas vezes seguidas */ }

  /* ================= TOQUES ================= */
  /* viagem = salta e bate forte; copinho = por baixo, com a mão em concha: alto, lento e seguro */
  saca(p, mz, forca, viagem) { if (fute || this.simples) viagem = false;
    const s = this.sent(p), b = this.b, n = this.niv(p), h = this.mesmo(p), e = (viagem ? .55 : .22) * (1.9 - p.v.saque) * (h ? 1 : n.erro); b.x = p.x + s * .25; b.y = p.y + (fute ? .25 : viagem ? p.alt + 1.85 : .9); b.z = p.z;
    const a = { x: s * (1 + forca * (X - .2) + acaso(-e, e)), z: lim(mz, -1, 1) * (Z - .6) + acaso(-e, e) }, T = (viagem ? 1.32 - .34 * forca : 1.92 - .3 * forca); this.muda('rali', 0); this.manda(a, T, false, .35); this.conta(p, 'saque'); this.toques = 3; p.mov = fute ? { tipo: 'chute', t: .1, dur: .5 } : viagem ? { tipo: 'saque', t: .12, dur: .5 } : { tipo: 'copinho', t: .2, dur: .55 }; p.carga = -1; this.ev('saque', { p, forca, viagem }); this.novaBola();
  }
  /* manchete, toque ou bola de graça, conforme a vez */
  apara(p, d, pressa) {
    const b = this.b, s = this.sent(p), k = this.tq(p.time), m = this.par(p) || p, n = this.niv(p), h = this.mesmo(p), vel = hip(b.vx, b.vy, b.vz), peixe = p.mov?.tipo === 'peixinho', alto = b.y > (fute ? 1.05 : p.y + PEITO); /* do peito para cima, toque; do peito para baixo, manchete */
    let q = .98 + (p.v.defesa - 1) * .9 + (h ? 0 : n.defesa) - Math.max(0, vel - 5.5) * .06 - d * .4 - (peixe ? .2 : 0) + (fute ? .08 : 0) + (h ? pressa ? p.tQuer < .4 ? .1 : 0 : -.2 : 0); if (alto) q += .12 + (p.v.mao - 1); if (this.piso.areia) { if (!this.oculos[p.time] && b.vy < -3) q -= .06; if (p.fol < .3) q -= .06; } /* sol na cara e perna cansada */ q = lim(q, .02, 1); const e = (1 - q) * 2.6; let a, T, tipo;
    if (k === 0) { tipo = 'manchete'; a = { x: -s * 1.7 + acaso(-e, e), z: lim(m.z * .45, -1.5, 1.5) + acaso(-e, e), y: MAO }; T = 1.35 + q * .2; if (sorte(.85 - q * 2.3)) { a.x += acaso(-5, 6); a.z += acaso(-5, 5); T = acaso(.6, 1); } else a.x = -s * Math.max(.5, -s * a.x); }
    else if (k === 1) { tipo = 'levanta'; const cz = h ? this.ctlDe(p).z : 0, mz = Math.abs(cz) > .25 ? cz * 2.6 : m.z; a = { x: -s * (.85 + Math.abs(acaso(0, e * .7))), z: lim(mz, -Z + .8, Z - .8) + acaso(-e, e) * .7, y: ALTO }; T = this.sozinho ? 1.75 : 1.42; }
    else { tipo = 'graca'; const mz = h ? this.ctlDe(p).z : acaso(-1, 1); a = { x: s * (5 + acaso(-e, e) * .7), z: mz * (Z - .9) + acaso(-e, e) * .7 }; T = 1.5; }
    this.manda(a, T, tipo === 'graca'); this.conta(p, tipo); p.r = Math.atan2(b.vx, b.vz); if (peixe) this.stats[p.time].peixinho++; else p.mov = { tipo: fute ? alto ? 'cabeca' : b.y > .82 ? 'peito' : b.y > .5 ? 'coxa' : 'chapa' : alto ? 'toque' : 'manchete', t: 0, dur: fute ? .44 : .38 }; this.ev(tipo, { p, q, alto, peixe }); this.novaBola();
  }
  ataca(p) {
    const b = this.b, s = this.sent(p), n = this.niv(p), h = this.mesmo(p), pulo = p.alt > .3, sh = fute && p.shark && pulo; if (p.leve && pulo) return this.larga(p); let ax, az; const rv = this.time(1 - p.time);
    if (h) { const c = this.ctlDe(p); ax = lim(5 + c.x * s * 2.1, 2.6, X - .4); az = lim(c.z, -1, 1) * (Z - .45); }
    else { const op = Array.from({ length: 5 }, () => ({ x: acaso(3.4, X - .6), z: acaso(-Z + .5, Z - .5) })), nota = o => Math.min(...rv.map(r => hip(r.x - s * o.x, r.z - o.z))); const m = sorte(n.mira) ? op.sort((a, c) => nota(c) - nota(a))[0] : op[0]; ax = m.x; az = m.z; }
    const e = (sh ? 1.35 : 1) * (p.pinta ? .55 : .85) * (h ? .95 : n.erro) * (1.8 - p.v.ataque * .8), a = { x: s * (ax + acaso(-e, e)), z: az + acaso(-e, e) }, D = hip(a.x - b.x, a.z - b.z); let T;
    const vel = (fute ? sh ? p.pinta ? 16 : 13.5 : pulo ? p.pinta ? 12 : 10 : 7.5 : pulo ? p.pinta ? 17.5 : 14 : 9) * p.v.ataque; T = this.manda(a, D / vel, !sorte(p.pinta ? .02 : h ? .08 : n.rede), .6);
    this.conta(p, sh ? 'shark' : 'cortada'); p.r = s * Math.PI / 2; p.mov = fute ? sh ? { tipo: 'shark', t: .18, dur: .6 } : { tipo: 'cabeceia', t: .1, dur: .42 } : { tipo: 'cortada', t: .1, dur: .42 }; this.ev('cortada', { p, pinta: p.pinta, pulo, shark: sh }); p.shark = false; p.armado = 0; this.novaBola();
  }
  /* largada: finge que vai bater e só põe a bola atrás da rede */
  larga(p) { const s = this.sent(p), h = this.mesmo(p), c = h ? this.ctlDe(p).z : acaso(-1, 1), e = h ? .25 : .4 * this.niv(p).erro; this.manda({ x: s * (1.5 + acaso(-e, e)), z: lim(c, -1, 1) * (Z - .7) + acaso(-e, e) }, .82, true, 1); this.conta(p, 'largada'); p.r = s * Math.PI / 2; p.mov = { tipo: fute ? 'cabeca' : 'toque', t: .08, dur: .4 }; p.leve = p.shark = false; p.armado = 0; this.ev('largada', { p }); this.novaBola(); }
  pula(p) { if (p.alt > 0 || p.stun > 0) return; p.vy = 4.69 * Math.sqrt(p.v.salto * this.piso.salto * (p.fol < .3 ? .93 : 1)); p.alt = .001; this.cansa(p, this.piso.esforco?.salto || 0); }
  /* bola devagar o bastante para sair de toque. Bola forte ou longe vai de manchete */
  mole(t = 0) { const b = this.b; return hip(b.vx, b.vz, b.vy - G * t) < 9.3; }
  /* tenta encostar na bola neste instante */
  encosta(p) {
    const b = this.b, u = this.ultimo, s = this.sent(p); if (this.est !== 'rali' || this.ladoDe !== p.time || (u.p === p && !u.solto) || this.tq(p.time) >= 3 || p.stun > 0 || b.x * -s < -.15) return; const peixe = p.mov?.tipo === 'peixinho';
    if (p.armado > 0) { const t = this.cai(ALTO), alto = t >= 0, q = this.em(Math.max(0, t)), d = hip(q.x - s * .3 - p.x, q.z - p.z);
      if (alto) { if (t <= .34 && p.alt <= 0 && d < .95) { this.pula(p); p.mov = { tipo: 'prepara', t: 0, dur: .6 }; } if (t < .03 && p.alt > .3 && hip(b.x - p.x, b.z - p.z) < 1.05) return this.ataca(p); }
      else if (p.alt <= 0 ? b.y < (fute ? 1.6 : 2.05) && b.y > (fute ? 1.1 : 1.45) && b.vy < 0 && hip(b.x - p.x, b.z - p.z) < .75 : b.y > p.alt + (fute ? 1 : 1.45) && b.y < p.alt + (fute ? 1.6 : 2) && hip(b.x - p.x, b.z - p.z) < .95) { p.pinta = false; return this.ataca(p); }
      if (b.y > (fute ? 1.1 : 1.45) || b.vy > 0) return; }
    if (p.alt > .05) return; const d = hip(b.x - p.x, b.z - p.z), k = this.tq(p.time), quis = p.quer > 0 || p.armado > 0, gente = this.mesmo(p); if (b.vy > .5) return;
    if (!peixe && this.mole() && b.y < (fute ? 1.45 : p.y + 1.82) && b.y > (fute ? 1.08 : p.y + 1.15) && d < .5 && (quis || (d < .4 && (!gente || this.ajudaDe(p).toque))) && p === this.resp) return this.apara(p, d, quis);
    const al = peixe ? 1.3 : quis ? hip(b.vx, b.vy, b.vz) > 10 ? .62 : .8 : gente && this.ajudaDe(p).toque ? .5 : 0; if (b.y < (peixe ? .85 : fute ? .92 : p.y + PEITO - .02) && b.y > .12 && d < al && (p === this.resp || quis || peixe)) this.apara(p, peixe ? d * .7 : d, quis || peixe);
  }
  peixinho(p, dx, dz) { if (this.simples || p.mov || p.alt > 0 || p.stun > 0 || this.est !== 'rali') return; const m = hip(dx, dz) || 1; p.mov = { tipo: 'peixinho', t: 0, dur: .95, maos: m > 1.7 ? 1 : 2, dx: dx / m, dz: dz / m }; p.r = Math.atan2(dx, dz); this.cansa(p, this.piso.esforco?.peixe || 0); this.ev('mergulha', { p }); }

  /* ================= PASSO ================= */
  passo(dt, ctl) { this.entra(); this.anda1(dt, ctl); this.sem = semente.tira(); }
  anda1(dt, ctl) {
    this.ctl = ctl; this.t = Math.max(-9, this.t - dt); if (this.est === 'fim' || this.est === 'intervalo') return;
    for (const p of this.js) { for (const k of ['stun', 'quer', 'armado']) if (p[k] > 0) p[k] -= dt; p.tQuer = Math.min(9, p.tQuer + dt); if (p.ia.espera > 0) p.ia.espera -= dt; if (p.alt > 0) { p.alt += p.vy * dt; p.vy -= GP * dt; if (p.alt <= 0) { p.alt = 0; p.vy = 0; } } if (p.mov) { p.mov.t += dt; if (p.mov.t >= p.mov.dur) p.mov = null; } }
    if (this.est === 'ponto') { for (const p of this.js) this.mover(p, 0, 0, 0, dt); this.bola(dt); if (this.t <= 0) this.segue(); return; }
    const seu = this.ativo; for (const p of this.js) if (this.online ? p.ctl : this.humano && p === seu) this.comanda(p, dt); else this.pensa(p, dt);
    if (this.online) { for (const p of this.js) p.segurou = !!p.ctl?.chute; } else this.segurou = ctl.chute; if (this.est === 'saque') { this.naMao(); return; } this.bola(dt); if (this.est === 'rali') for (const p of this.js) { this.encosta(p); if (this.est !== 'rali') break; }
  }
  mover(p, dx, dz, vel, dt, olha) {
    const m = hip(dx, dz), s = this.sent(p); if (m > 1e-3) { dx /= m; dz /= m; } else vel = 0; const pe = p.mov?.tipo === 'peixinho'; vel *= this.perna(p); let k = Math.min(1, dt * (p.alt > 0 ? 2.5 : this.piso.areia ? 9 : 12)); if (p.stun > 0) vel = 0; if (pe) { const t = p.mov.t; dx = p.mov.dx; dz = p.mov.dz; vel = t < .32 ? 6.8 : 0; k = Math.min(1, dt * (t < .32 ? 30 : 8)); }
    p.vx += (dx * vel - p.vx) * k; p.vz += (dz * vel - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt; p.x = -s * lim(-s * p.x, .32, X + 3); p.z = lim(p.z, -this.piso.anda, this.piso.anda); const poste = Z + (this.piso.areia ? .7 : -.1); if (Math.abs(p.x) < .55 && Math.abs(p.z) > poste && Math.abs(p.z) < poste + .6) p.z = Math.sign(p.z) * poste;
    if (this.piso.areia) { const e = this.piso.esforco, v = hip(p.vx, p.vz); this.cansa(p, v > .8 ? v * dt * e.metro : -dt * e.respira); }
    if (!pe) { const v = hip(p.vx, p.vz), b = this.b, r = olha ?? (v > 2.2 && p.alt <= 0 ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x || s, b.z - p.z)); p.r += giro(p.r, r) * Math.min(1, dt * 11); } p.chao += (this.chao(p.z) - p.chao) * Math.min(1, dt * 18); p.y = p.chao + p.alt;
  }
  /* para onde correr e quanto falta para o contato */
  contato(p) { const s = this.sent(p); if (p.armado > 0) { const t = this.cai(ALTO); if (t >= 0) { const q = this.em(t); return { x: q.x - s * .3, z: q.z, t }; } } let t2 = this.cai(MAO); if (t2 > 0 && !this.mole(t2)) t2 = -1; if (t2 > .1) { const q = this.em(t2); if (hip(q.x - p.x, q.z - p.z) / 5.4 < t2) return { x: q.x - s * .1, z: q.z, t: t2 }; } const t = Math.max(0, this.cai(BAIXO)), q = this.em(t); return { x: q.x - s * .12, z: q.z, t }; }
  minha(p) { return this.est === 'rali' && this.resp === p; }

  /* ================= VOCÊ ================= */
  troca() { if (this.solo || this.sozinho || this.est !== 'rali') return; const m = this.par(this.ativo), u = this.ultimo; this.ativo = m; if (this.ladoDe === 0 && this.resp && !(u.p === m && !u.solto)) this.resp = m; this.ev('trocou'); }
  comanda(p, dt) {
    const c = this.ctlDe(p), s = this.sent(p), m = hip(c.x, c.z), meu = p.time; if (c.drible === 'modo' && !fute && !this.simples) { if (this.online) p.viagem = !p.viagem; else this.viagem = !this.viagem; this.ev('modoSaque', p.viagem); } const aperta = c.chute && !(this.online ? p.segurou : this.segurou); let dx = c.x, dz = c.z, vel = CORRE * p.v.vel * (m < .6 && m > .1 ? .65 : 1);
    if (this.est === 'saque') { if (this.sacador !== p) return this.mover(p, dx, dz, vel * .8, dt); if (this.t > .5) return this.mover(p, 0, 0, 0, dt, s * Math.PI / 2);
      if (p.alt > 0) { if (p.vy < .3) { this.saca(p, c.z, p.guarda, true); } return this.mover(p, s, 0, 1.5, dt, s * Math.PI / 2); }
      if (aperta) p.carga = 0; if (p.carga >= 0) { p.carga = Math.min(1, p.carga + dt / 1.15); if (!c.chute) { const f = p.carga; p.carga = -1; if (p.viagem) { p.guarda = f; this.pula(p); p.mov = { tipo: 'prepara', t: 0, dur: .6 }; } else this.saca(p, c.z, f, false); } } return this.mover(p, 0, 0, 0, dt, s * Math.PI / 2); }
    if (c.troca) this.troca(); if (!this.online && p !== this.ativo) return this.mover(p, 0, 0, 0, dt);
    const minha = this.minha(p), nossa = this.ladoDe === meu && this.tq(meu) < 3, pode = nossa && !(this.ultimo.p === p && !this.ultimo.solto), perto = Math.abs(p.x) < 2.3;
    if (c.passe && pode) { p.quer = 1.4; p.tQuer = 0; p.armado = 0; }
    const lances = !this.simples && ['cortar', 'largada', fute && 'shark'].includes(c.drible);
    if ((aperta || lances) && pode) { const t = this.cai(ALTO); p.shark = lances && c.drible === 'shark'; p.leve = lances && c.drible === 'largada'; p.armado = 1.8; p.quer = 0; p.pinta = t >= .16 && t <= .56; this.ev('armou', { p, pinta: p.pinta }); }
    else if (aperta && !pode && this.ladoDe !== meu && !fute && !this.simples) { if (perto) { this.pula(p); p.mov = { tipo: 'bloqueio', t: 0, dur: .62 }; } }
    /* segurou o toque e a bola vai cair longe: ele se joga sozinho, no último instante */
    if (c.segura && pode && p.armado <= 0) { p.quer = Math.max(p.quer, .1); const t = this.cai(.5), q = this.em(Math.max(0, t)), D = hip(q.x - p.x, q.z - p.z); if (t > .03 && t < .3 && D > .85 && D < 2.7 && D - .6 > t * CORRE * p.v.vel * this.perna(p)) this.peixinho(p, q.x - p.x, q.z - p.z); }
    /* apertou cedo: ele se ajeita sozinho e a alavanca passa a mirar. Parado, também vai na bola que é dele */
    const auto = this.ajudaDe(p), terceira = this.tq(meu) === 2, ajuda = terceira ? auto.rede : auto.toque;
    if (pode && (p.quer > 0 || (p.armado > 0 && auto.rede) || (minha && ajuda && m < .15 && p.ia.espera <= 0))) { const a = this.contato(p), D = hip(a.x - p.x, a.z - p.z); dx = a.x - p.x; dz = a.z - p.z; vel = CORRE * p.v.vel * Math.min(1, .2 + D * 2.4) * 1.03; if (D < .06) vel = 0; }
    if (p.mov?.tipo === 'bloqueio') { dx = -s * .5 - p.x; vel = 3; } this.mover(p, dx, dz, vel, dt);
  }

  /* ================= A CABEÇA DA MÁQUINA ================= */
  pensa(p, dt) {
    const n = this.niv(p), s = this.sent(p), i = p.ia, m = this.par(p), v = CORRE * p.v.vel * n.vel; let a = null, vel = v;
    if (this.est === 'saque') { if (this.sacador !== p) return this.mover(p, 0, 0, 0, dt); if (p.alt > 0) { if (p.vy < .3) this.saca(p, i.mz, i.f, true); return this.mover(p, s, 0, 1.5, dt, s * Math.PI / 2); } if (this.t < -.35) { i.mz = acaso(-.95, .95); i.f = acaso(.5, .83); if (!fute && !this.simples && sorte(n.viagem + (p.v.saque - 1))) { this.pula(p); p.mov = { tipo: 'prepara', t: 0, dur: .6 }; } else this.saca(p, i.mz, i.f, false); } return this.mover(p, 0, 0, 0, dt, s * Math.PI / 2); }
    if (i.espera > 0) return this.mover(p, 0, 0, 0, dt); const nossa = this.ladoDe === p.time, k = this.tq(p.time);
    if (nossa && this.resp === p && !i.deixa) {
      if (!i.quis) { const t = this.cai(ALTO); if (k === 2 || (k === 1 && !i.viu && !this.simples && sorte(.05))) { const q = this.em(Math.max(0, t)); if (t > .4 && Math.abs(q.x) < 4.2) { if (t < 1.15) { i.quis = true; p.armado = 2; p.pinta = sorte(n.pinta); p.shark = fute && !this.simples && sorte(n.viagem * .45); p.leve = !p.shark && !this.simples && sorte(n.mira * .22); } } else { i.quis = true; p.quer = 3; } } else { i.quis = true; p.quer = 3; p.tQuer = 1; } i.viu = true; }
      a = this.contato(p); const D = hip(a.x - p.x, a.z - p.z); if (a.t < .3 && D > .75 && D < 2 && D / v > a.t && !p.mov && sorte(n.peixe * dt * 14)) this.peixinho(p, a.x - p.x, a.z - p.z); vel = v * Math.min(1, .25 + D * 2);
    } else { i.viu = false; if (nossa) { if (this.resp === m || !this.resp) a = k === 0 ? { x: -s * 1.8, z: lim(p.z, -1.4, 1.4) * .6 } : k === 1 ? { x: -s * 3, z: (p.z < 0 ? -1 : 1) * 1.7 } : { x: -s * 3.4, z: m.z * .4 }; else a = { x: p.x, z: p.z }; }
      else { const kk = this.tq(1 - p.time), t = this.cai(ALTO), q = this.em(Math.max(0, t)), frente = Math.abs(p.x) < Math.abs(m.x) || (Math.abs(p.x) === Math.abs(m.x) && p.i);
        if (kk === 2 && i.bloq && frente && t > -1 && Math.abs(q.x) < 2.2) { a = { x: -s * .48, z: q.z }; if (t < .3 && t > .12 && p.alt <= 0 && Math.abs(p.x) < 1 && !p.mov) { this.pula(p); p.mov = { tipo: 'bloqueio', t: 0, dur: .62 }; } }
        else if (kk === 2 && m.ia.bloq && !frente) a = { x: -s * 4.7, z: -q.z * .35 }; else { const z = p.z === m.z ? (p.i ? 1 : -1) : Math.sign(p.z - m.z); a = { x: -s * 4.5, z: z * 1.7 }; } } vel = v * .85; }
    const D = hip(a.x - p.x, a.z - p.z); this.mover(p, a.x - p.x, a.z - p.z, D < .08 ? 0 : vel * Math.min(1, .2 + D * 2), dt);
  }
}
