/* PARTIDA DE TRAVINHA: bola, dribles, regras e a cabeça dos jogadores. Aqui não tem desenho nenhum.
   x é o comprimento da rua, z atravessa a rua, y é a altura. O time 0 é sempre o seu. */
import { rnd, semente } from './sorte.js';
/* Os três jogos de bola no pé usam as mesmas regras de bola e pernas; o que muda é o campo:
   X e XI = linhas de fundo, MEIA = meia largura, LIM = até onde se corre para o lado, GOL = meio gol, ALT = altura do gol.
   um = um gol só, que os dois times atacam. linha = de onde o time precisa sair com a bola. fora = tem lateral e escanteio. area = distância do pênalti */
export const CAMPOS = {
  travinha: { X: 12.5, XI: -12.5, MEIA: 4, CALC: .16, LIM: 5.95, AREA: 2.2, GOL: .72, ALT: 1, fundo: .62, tempos: 2 },
  travao:   { X: 12.5, XI: -9, MEIA: 4, CALC: .16, LIM: 5.95, AREA: 0, GOL: 3.66, ALT: 2.44, fundo: 1.5, tempos: 2, um: true, linha: 0, goleiros: [1] },
  praia:    { X: 13, XI: -13, MEIA: 7.5, CALC: 0, LIM: 8.4, AREA: 0, GOL: 2.75, ALT: 2.2, fundo: 1.4, tempos: 3, areia: true, fora: true, area: 6.5, goleiros: [-1, 1] }
};
export const CAMPO = { ...CAMPOS.travinha, R: .15 };
const R = .15, G = 15, MAOS = 3.4; /* segundos que o goleiro pode ficar com a bola */ let C, X, XI, MEIA, CALC, LIM, AREA, GOL, ALT; /* cada partida põe o seu campo antes de dar um passo */
const usa = c => { C = c; ({ X, XI, MEIA, CALC, LIM, AREA, GOL, ALT } = c); }; usa(CAMPOS.travinha);

/* ---- ajustes fáceis ---- */
export const REGRAS = { minutos: 5 };
export const NIVEIS = {
  /* gr = quanto o goleiro demora a reagir, gv = velocidade do voo */
  facil:   { nome: 'Fácil',   gr: .3, gv: 4.4, vel: .84, bote: .3,  reage: .6,  leitura: -.14, dribla: .2,  erro: 1.6 },
  normal:  { nome: 'Normal',  gr: .21, gv: 5.2, vel: .94, bote: .46, reage: .38, leitura: 0,    dribla: .38, erro: 1.15 },
  dificil: { nome: 'Difícil', gr: .14, gv: 6, vel: 1.02, bote: .62, reage: .22, leitura: .12, dribla: .55, erro: .8 }
};
const PARCEIRO = { gr: .2, gv: 5.3, vel: .97, bote: .5, reage: .35, leitura: 0, dribla: .3, erro: 1.05 };
const ANDA = 3.5, CORRE = 5.7;
/* fôlego: segundos de corrida até cansar, segundos para encher de novo, e quanto precisa ter para voltar a correr.
   poupa = quanto a máquina gasta em relação a você */
export const FOLEGO = { dura: 4.2, enche: 6.5, volta: .35, poupa: .5 };

const hip = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => hip(a.x - b.x, a.z - b.z), giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const acaso = (a, b) => a + rnd() * (b - a), sino = () => (rnd() + rnd() + rnd()) * 2 / 3 - 1;
const naLinha = (p, a, b) => { const vx = b.x - a.x, vz = b.z - a.z, t = lim(((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1); return hip(p.x - a.x - vx * t, p.z - a.z - vz * t); };
export const chaoEm = z => Math.abs(z) > 4 ? .16 : 0; /* só a rua tem calçada */
const alto = z => Math.abs(z) > MEIA ? CALC : 0;

export class Partida {
  /* times: [[craque, craque], [craque, craque]]. humano = false deixa a máquina jogar pelos quatro.
     Time 1 vazio = treino. online = cada jogador obedece ao próprio p.ctl; sem p.ctl, a máquina joga por ele */
  constructor(times, nivel, ev = () => {}, humano = true, minutos = REGRAS.minutos, solo = false, online = false, jogo = 'travinha', simples = false) {
    this.campo = CAMPOS[jogo]; this.simples = simples; /* simples: só passe e chute */ usa(this.campo);
    this.online = online; this.treino = !times[1].length; this.sem = semente.nova(); semente.poe(this.sem); this.solo = solo || online; /* solo: você é sempre o js[0] e o parceiro joga sozinho */
    this.n = NIVEIS[nivel]; this.ev = ev; this.humano = humano; this.dur = minutos * 60; this.tempo = 1; this.relogio = this.dur; this.gols = [0, 0];
    this.js = times.flatMap((t, time) => t.map((d, i) => ({ d, time, i, x: 0, z: 0, y: 0, r: 0, vx: 0, vz: 0, fol: 1, cansado: false, stun: 0, caiu: false, mov: null, cd: 0, cdB: 0, prot: 0, turbo: 0, sem: 0, fant: 0, armado: 0, auto: 0, carga: -1, segurou: false, ctl: null, parado: 0, ia: { t: 0, dx: 0, dz: 0, bt: .5 } })));
    this.goleiros = (C.goleiros || []).map(s => ({ s, time: -1, x: s * (X - .7), z: 0, y: 0, r: -s * Math.PI / 2, vx: 0, vz: 0, mao: 0, chuta: 0, mov: null, reage: 0, viu: false, sem: 0, chao: 0 })); this.limpo = true; this.posseT = -1; this.tocou = 0; this.rep = null; this.extra = false; this.pen = null;
    this.b = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }; this.dono = null; this.reserva = null; this.ultimo = null;
    this.stats = [0, 1].map(() => ({ chutes: 0, defesas: 0, faltas: 0, pedalada: 0, elastico: 0, caneta: 0, lencol: 0, roleta: 0, vaca: 0, carretilha: 0, bicicleta: 0, posse: 0 }));
    this.ativo = this.js[0]; this.saida(0);
  }
  /* quem é gente, com que comando, e com que habilidade a máquina joga */
  gente(p) { return this.online ? !!p.ctl : this.humano && p === this.ativo; }
  ctlDe(p) { return this.online ? p.ctl : this.ctl; }
  niv(p) { return this.online || p.time ? this.n : PARCEIRO; }
  get carga() { return this.ativo.carga; }
  set carga(v) { for (const p of this.js) if (!this.online || p === this.ativo) p.carga = v; }
  get nosPenaltis() { return this.est === 'penalti' || this.est === 'penFim'; }
  sent(p) { return C.um || this.nosPenaltis ? 1 : ((p.time ?? p) === 0 ? 1 : -1) * (this.tempo % 2 ? 1 : -1); }
  /* o gol que o time ataca e o que ele defende. No travão é o mesmo */
  alvoX(p) { return this.sent(p) * X; }
  meuX(p) { return C.um ? X : -this.sent(p) * X; }
  chao(z) { return Math.abs(z) > this.campo.MEIA ? this.campo.CALC : 0; }
  entra() { usa(this.campo); semente.poe(this.sem); }
  /* quem ganhou: 0, 1 ou -1 para empate */
  get vencedor() { const [a, b] = this.gols[0] === this.gols[1] && this.pen ? this.pen.g : this.gols; return a > b ? 0 : b > a ? 1 : -1; }
  par(p) { return this.js.find(q => q.time === p.time && q !== p); }
  rivais(p) { return this.js.filter(q => q.time !== p.time); }
  perto(l, a) { return l.reduce((m, q) => !m || dist(q, a) < dist(m, a) ? q : m, null); }
  /* passa o seu comando para outro jogador da dupla */
  foca(p) { if (!this.solo) this.ativo = p; }
  /* guardar e retomar: placar, relógio e números. A jogada recomeça do meio, com quem estava com a bola */
  foto() { return { tempo: this.tempo, relogio: this.relogio, gols: this.gols, stats: this.stats, est: this.est, extra: this.extra, pen: this.pen && { g: this.pen.g, n: this.pen.n }, bola: this.est === 'gol' ? 1 - this.quemFez : this.dono ? this.dono.time : 0 }; }
  retoma(f) { this.entra(); this.extra = !!f.extra; this.tempo = f.tempo; this.relogio = f.relogio; this.gols = f.gols; this.stats = f.stats; if (f.pen) { this.pen = { ...f.pen, p: null, time: 0 }; return this.poePenalti(); } if (f.est === 'intervalo') this.segundoTempo(); else this.saida(f.bola); }
  mudaSolo(v) { this.solo = v; if (v) this.ativo = this.js[0]; else if (this.dono?.time === 0) this.ativo = this.dono; this.carga = -1; }
  muda(est, t) { this.est = est; this.t = t; }

  arruma() { this.rep = null; this.reserva = null; this.ultimo = null; for (const g of this.goleiros) { Object.assign(g, { x: g.s * (X - .7), z: 0, y: 0, vx: 0, vz: 0, mao: 0, chuta: 0, mov: null, viu: false, sem: 0, chao: 0 }); g.time = C.um ? -1 : this.sent(0) === g.s ? 1 : 0; } }
  /* travão: a bola volta para trás da linha, com o time que vai atacar. O outro time marca na frente */
  reinicia(time) {
    for (const p of this.js) { const sai = p.time === time; Object.assign(p, { x: sai ? C.linha - (p.i ? 3.4 : 1.6) : C.linha + (p.i ? 6 : 2.6), z: sai ? (p.i ? 2.2 : 0) : (p.i ? 0 : .3), y: 0, vx: 0, vz: 0, r: sai ? Math.PI / 2 : -Math.PI / 2, stun: 0, caiu: false, mov: null, prot: 0, turbo: 0, sem: 0, fant: 0, armado: 0, auto: 0, carga: -1, parado: 0 }); }
    const c = this.js.find(p => p.time === time && !p.i); Object.assign(this.b, { x: c.x + .4, y: R, z: 0, vx: 0, vy: 0, vz: 0 }); this.dono = c; c.prot = 1.2; this.posseT = time; this.limpo = true; this.tocou = time; if (!this.online) this.ativo = this.js.find(p => p.time === 0 && !p.i); this.muda('saida', 1);
  }
  /* bola no meio: quem levou o gol sai jogando */
  saida(time) {
    this.arruma(); if (C.um) return this.reinicia(time);
    for (const p of this.js) { const s = this.sent(p), sai = p.time === time; Object.assign(p, { x: sai ? (p.i ? -s * 2.6 : -s * .45) : -s * (p.i ? 8.5 : 3.6), z: sai ? (p.i ? 2 : 0) : (p.i ? 0 : .5), y: 0, vx: 0, vz: 0, r: s > 0 ? Math.PI / 2 : -Math.PI / 2, stun: 0, caiu: false, mov: null, prot: 0, turbo: 0, sem: 0, fant: 0, armado: 0, auto: 0, carga: -1, parado: 0 }); }
    const c = this.js.find(p => p.time === time && !p.i); Object.assign(this.b, { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }); this.dono = c; this.tocou = time; c.prot = 2; if (!this.online) this.ativo = this.js.find(p => p.time === 0 && !p.i); this.muda('saida', 1.3);
  }

  passo(dt, ctl) { this.entra(); this.anda1(dt, ctl); this.sem = semente.tira(); }
  anda1(dt, ctl) {
    this.t = Math.max(-9, this.t - dt); this.ctl = ctl;
    if (this.est === 'fim' || this.est === 'intervalo') return;
    if (this.est === 'saida') { for (const p of this.js) { p.vx = p.vz = 0; } this.guarda(dt); if (this.t <= 0) { this.muda('jogo', 0); this.ev('apito', 1); } return; }
    if (this.est === 'jogo') { this.relogio = Math.max(0, this.relogio - dt); if (this.treino && this.relogio < 1) this.relogio = this.dur; /* no treino o tempo não acaba */ if (this.dono) this.stats[this.dono.time].posse += dt; if (!this.relogio && (this.dono || this.t < -1.5 && !this.noAr() || this.js.some(p => p.sem <= 0 && dist(p, this.b) < .3))) return this.fimDoTempo(); }
    for (const p of this.js) { for (const k of ['stun', 'cd', 'cdB', 'prot', 'turbo', 'sem', 'fant', 'armado', 'auto', 'parado']) if (p[k] > 0) p[k] -= dt; if (p.stun <= 0) p.caiu = false; }
    if (this.reserva && (this.reserva.t -= dt) <= 0) this.reserva = null;
    if (this.nosPenaltis) return this.penaltis(dt); this.guarda(dt);
    if (this.est === 'gol') { for (const p of this.js) { p.mov && this.golpe(p, dt); if (p === this.ultimo?.p) this.mover(p, 0, Math.sign(p.z || 1) * -.3, 2, dt); else this.mover(p, 0, 0, 0, dt); } this.bola(dt); if (this.t <= 0) this.relogio ? this.saida(this.treino ? 0 : 1 - this.quemFez) : this.fimDoTempo(); return; }
    if (this.est === 'fora') { for (const p of this.js) { p.mov && this.golpe(p, dt); this.mover(p, 0, 0, 0, dt); } this.bola(dt); if (this.t <= 0) { if (C.um) this.reinicia(this.treino ? 0 : 1 - this.tocou); else if (this.rep) this.repoe(); else this.tiroDeMeta(); } return; }
    const seu = this.ativo; /* se o comando mudar de jogador no meio do passo, o aperto não vale duas vezes */
    for (const p of this.js) { if (p.mov) this.golpe(p, dt); if (this.online ? p.ctl : this.humano && p === seu) this.comanda(p, dt); else this.pensa(p, dt); this.aereo(p); }
    if (C.um && !this.limpo && this.dono && this.dono.x < C.linha) { this.limpo = true; this.ev('limpo', { p: this.dono }); }
    this.juntos(); this.bola(dt); if (this.est === 'jogo') this.disputa();
  }
  fimDoTempo() { this.dono = null; const empate = this.gols[0] === this.gols[1]; for (const g of this.goleiros) g.mao = 0;
    if (C.areia && !this.treino && this.tempo >= C.tempos && empate) { /* futebol de areia não tem empate: prorrogação e, se precisar, pênaltis */ if (!this.extra) { this.extra = true; this.muda('intervalo', 0); this.ev('intervalo', { extra: true }); } else { this.pen = { g: [0, 0], n: 0, p: null, time: 0 }; this.ev('penaltis'); this.poePenalti(); } return; }
    if (this.tempo < C.tempos) { this.muda('intervalo', 0); this.ev('intervalo'); } else { this.muda('fim', 0); this.ev('fim'); } }
  segundoTempo() { this.entra(); this.tempo++; this.relogio = this.extra ? 60 : this.dur; for (const p of this.js) p.fol = 1; this.saida(this.tempo % 2 ? 0 : 1); }
  noAr() { return !this.dono && this.b.y - alto(this.b.z) > R + .25; }

  /* ---- pernas ---- */
  mover(p, dx, dz, vel, dt, olha) {
    const m = hip(dx, dz); if (m > 1e-3) { dx /= m; dz /= m; } else vel = 0;
    if (p.stun > 0) { vel = 0; } const k = Math.min(1, dt * (p.stun > 0 ? 7 : 11)); p.vx += (dx * vel - p.vx) * k; p.vz += (dz * vel - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
    const v = hip(p.vx, p.vz); if (olha !== undefined) p.r += giro(p.r, olha) * Math.min(1, dt * 14); else if (v > .4 && p.stun <= 0) p.r += giro(p.r, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 13);
    this.cerca(p); p.y += (alto(p.z) - p.y) * Math.min(1, dt * 18);
  }
  cerca(p) { p.z = lim(p.z, -LIM + .25, LIM - .25); p.x = lim(p.x, XI + .3, X - .3); if (this.est !== 'jogo' || !AREA) return;
    /* a área de giz: quem ataca não entra; quem defende só entra para buscar a bola */
    for (const s of [-1, 1]) { const dx = p.x - s * X, d = hip(dx, p.z), raio = AREA + .3; if (d >= raio) continue; const b = this.b; if (this.sent(p) !== s && (this.dono === p || (!this.dono && hip(b.x - s * X, b.z) < raio + .3))) continue; const k = raio / (d || 1); p.x = s * X + (d ? dx * k : -s * raio); p.z *= k; } }
  /* correr gasta fôlego. Quem zera só volta a correr depois de respirar um pouco */
  cansa(p, corre, dt) { const k = (this.gente(p) ? 1 : FOLEGO.poupa) * (C.areia ? 1.15 : 1); if (corre && !p.cansado) p.fol -= dt / (FOLEGO.dura * p.d.folego) * k; else p.fol += dt / FOLEGO.enche; p.fol = lim(p.fol, 0, 1); if (p.fol <= 0) p.cansado = true; else if (p.fol > FOLEGO.volta) p.cansado = false; }
  vel(p, corre) { const n = this.niv(p), h = this.gente(p); let v = corre && !p.cansado ? CORRE : ANDA; if (p.turbo > 0) v = CORRE * 1.22; if (C.areia) v *= .92; return v * p.d.vel * (h ? 1 : n.vel) * (this.dono === p ? h ? .9 : .84 : 1); }
  juntos() { for (let i = 0; i < this.js.length; i++) for (let j = i + 1; j < this.js.length; j++) { const a = this.js[i], b = this.js[j]; if (a.fant > 0 || b.fant > 0) continue; const d = dist(a, b); if (d < .56 && d > 1e-4) { const k = (.56 - d) / 2 / d, x = (a.x - b.x) * k, z = (a.z - b.z) * k; a.x += x; a.z += z; b.x -= x; b.z -= z; this.cerca(a); this.cerca(b); } } }

  /* ---- bola ---- */
  solta(p, vx, vy, vz, sem = .28) { const b = this.b; this.dono = null; this.tocou = p.time; p.parado = 0; Object.assign(b, { vx, vy, vz }); b.y = Math.max(b.y, alto(b.z) + R); p.sem = sem; p.carga = -1; }
  bola(dt) {
    const b = this.b, p = this.dono;
    if (p) { /* colada no pé, com toquinhos */
      const v = hip(p.vx, p.vz), f = .4 + (v > .5 ? .2 * Math.abs(Math.sin(this.relogio * 7.5)) : 0), fx = Math.sin(p.r), fz = Math.cos(p.r); let lx = 0, fr = f, k = 1 - Math.exp(-20 * dt); const m = p.mov;
      if (m?.tipo === 'elastico') { const t = m.t / m.dur; lx = m.lado * (t < .42 ? t / .42 * .5 : .5 - (t - .42) / .58 * 1.15); k = 1 - Math.exp(-34 * dt); } else if (m?.tipo === 'pedalada') fr = .38;
      const tx = p.x + fx * fr + fz * lx, tz = p.z + fz * fr - fx * lx; b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.vx = p.vx; b.vz = p.vz; b.vy = 0; b.y += (alto(b.z) + R - b.y) * k;
      b.x = lim(b.x, XI + R, X - R); { const l = C.fora ? MEIA - R : LIM - R; b.z = lim(b.z, -l, l); }
      return;
    }
    const n = Math.max(1, Math.ceil(hip(b.vx, b.vy, b.vz) * dt / .08)); for (let i = 0; i < n; i++) this.pedaco(dt / n);
  }
  pedaco(dt) {
    const b = this.b, ax = b.x, az = b.z; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const viva = this.est === 'jogo' || this.est === 'penalti'; if (viva && this.defende()) return;
    /* a quina da calçada: bola baixa bate e volta, bola no canto sobe */
    const q = MEIA - R; if (C.fora) { if (viva && Math.abs(b.z) > MEIA + R && Math.abs(b.x) < X) { this.rep = { tipo: 'lateral', time: 1 - this.tocou, x: b.x, z: Math.sign(b.z) * (MEIA + .1) }; this.muda('fora', 1); this.ev('fora', { tipo: 'lateral', x: b.x, z: b.z }); return; } } else if (Math.abs(az) <= q && Math.abs(b.z) > q && b.y < CALC + R) { const s = Math.sign(b.z), f = Math.abs(b.vz); if (b.y < CALC + R * .75) { b.z = s * q; b.vz *= -.8; if (f > 6) b.vy += f * .1; if (f > 1.2) this.ev('quina', { f, x: b.x, z: s * MEIA }); } else { b.y = CALC + R; b.vy = Math.max(b.vy, f * .22); if (f > 2) this.ev('quina', { f, x: b.x, z: s * MEIA }); } }
    if (!C.fora && Math.abs(b.z) > LIM - R && b.y < 3) { b.z = Math.sign(b.z) * (LIM - R); b.vz *= -.55; }
    const c = alto(b.z) + R; if (b.y < c) { b.y = c; if (b.vy < -1.4) { this.ev('quica', { f: -b.vy, x: b.x }); b.vy *= C.areia ? -.38 : -.58; const k = C.areia ? .72 : .9; b.vx *= k; b.vz *= k; } else b.vy = 0; } if (b.y <= c + .01) { const v = hip(b.vx, b.vz), nv = Math.max(0, v - (C.areia ? 2.4 + v * .75 : 1.3 + v * .42) * dt); if (v > 1e-4) { b.vx *= nv / v; b.vz *= nv / v; } }
    if (C.um && b.x < XI && viva) { this.muda('fora', 1); this.ev('fora', { x: b.x, z: b.z }); return; }
    if (C.um ? b.x > X : Math.abs(b.x) > X) { const s = Math.sign(b.x);
      if (Math.abs(ax) <= X && viva) { const lz = Math.abs(b.z), dentro = lz < GOL - R * .5 && b.y < ALT - R * .4, ferro = lz < GOL + R && b.y < ALT + R;
        if (dentro) { if (C.um && !this.limpo) { this.muda('fora', 1.4); this.ev('fora', { invalido: true, x: b.x, z: b.z }); return; } this.marcou(s); return; } if (ferro) { b.x = s * (X - .01); b.vx *= -.55; if (lz > GOL - R * .5) b.vz += Math.sign(b.z) * acaso(-2.5, 1.5); else b.vy = acaso(0, 3); this.ev('trave', { x: b.x, z: b.z }); return; } if (this.est === 'penalti') return this.fimPenalti(false);
        this.lado = s; if (C.fora) { const d = this.sent(0) === s ? 1 : 0; this.rep = this.tocou === d ? { tipo: 'escanteio', time: 1 - d, x: s * (X - .25), z: Math.sign(b.z || 1) * (MEIA - .25) } : { tipo: 'meta', time: d, s }; } this.muda('fora', 1.15); this.ev('fora', { s, tipo: this.rep?.tipo, chute: !!this.ultimo && Math.abs(b.vx) > 5, z: b.z, y: b.y }); }
      else if (this.est === 'gol') { if (Math.abs(b.x) > X + C.fundo) { b.x = s * (X + C.fundo); b.vx *= -.1; } if (Math.abs(b.z) > GOL - R) { b.z = Math.sign(b.z) * (GOL - R); b.vz *= -.1; } b.vx *= .96; b.vz *= .96; if (b.y > ALT - R) { b.y = ALT - R; b.vy = 0; } }
      if (Math.abs(b.x) > X + 3) { b.x = s * (X + 3); b.vx *= -.3; } }
    else if (this.est === 'gol' && Math.abs(ax) > X) { b.x = ax; b.vx = 0; }
  }
  marcou(s) { if (this.est === 'penalti') return this.fimPenalti(true); const time = C.um ? this.ultimo?.p.time ?? this.tocou : this.sent(0) === s ? 0 : 1; this.quemFez = time; this.gols[time]++; const u = this.ultimo, contra = !!u && u.p.time !== time; this.b.vx *= .45; this.b.vz *= .3; this.muda('gol', u?.tipo === 'bicicleta' ? 4 : 3); this.ev('gol', { time, p: u?.p, tipo: u?.tipo, contra, dist: u?.d || 0 }); }
  /* ================= BOLA PARADA (futebol de areia) ================= */
  /* lateral, escanteio, tiro de meta com a mão do goleiro, falta sem barreira batida por quem sofreu, e pênalti */
  repoe() {
    const r = this.rep; this.rep = null; if (this.treino) return this.saida(0); if (r.tipo === 'meta') { const g = this.goleiros.find(q => q.s === r.s); Object.assign(g, { x: r.s * (X - 1.4), z: 0, mov: null, chao: 0, y: 0, mao: MAOS }); Object.assign(this.b, { x: g.x, z: 0, vx: 0, vy: 0, vz: 0 }); this.tocou = r.time; this.muda('jogo', 0); return; }
    const s = this.sent(r.time), p = r.p || this.perto(this.js.filter(q => q.time === r.time), r), gx = s * X; let a = r.tipo === 'lateral' ? r.z > 0 ? Math.PI : 0 : Math.atan2(gx - r.x, -r.z); if (r.tipo === 'escanteio') a = Math.atan2(-s * .5, -Math.sign(r.z));
    Object.assign(p, { x: r.x - Math.sin(a) * .42, z: r.z - Math.cos(a) * .42, vx: 0, vz: 0, r: a, stun: 0, caiu: false, mov: null, prot: 4, sem: 0 }); Object.assign(this.b, { x: r.x, y: R, z: lim(r.z, -MEIA + R, MEIA - R), vx: 0, vy: 0, vz: 0 }); this.ultimo = null; this.reserva = null; this.pega(p); p.parado = 4; p.prot = 4; p.ia.t = .7;
    for (const q of this.js) { if (q === p) continue; Object.assign(q, { stun: 0, caiu: false, mov: null }); const longe = q.time === p.time ? 0 : r.tipo === 'lateral' || r.tipo === 'escanteio' ? 3 : 4; let d = dist(q, r); if (d < longe) { const k = longe / (d || 1); q.x = r.x + (d ? (q.x - r.x) * k : -s * longe); q.z = r.z + (q.z - r.z) * k; this.cerca(q); } if (r.tipo !== 'lateral' && r.tipo !== 'escanteio') { /* sem barreira: ninguém entre a bola e o gol */ if ((q.x - r.x) * s > 0 && naLinha(q, r, { x: gx, z: 0 }) < 2) q.z = (q.z >= 0 ? 1 : -1) * Math.min(MEIA - .5, Math.abs(r.z) + 3); if (r.tipo === 'penalti' && (q.x - r.x) * s > -1) q.x = r.x - s * 1.4; } if (r.tipo === 'escanteio' && q.time === p.time) { q.x = s * (X - 3.6); q.z = Math.sign(r.z) * .8; } }
    this.muda('jogo', 0); this.ev('repoe', { p, tipo: r.tipo });
  }
  falta(p, q) { const s = this.sent(q), dentro = s * X - q.x, pen = Math.abs(dentro) < C.area && Math.abs(q.z) < GOL + 2.2; this.stats[p.time].faltas++; this.dono = null; q.caiu = true; q.stun = .9; p.stun = .5; this.rep = { tipo: pen ? 'penalti' : 'falta', time: q.time, p: q, x: pen ? s * (X - C.area) : lim(q.x, XI + 1, X - 1), z: pen ? 0 : lim(q.z, -MEIA + .5, MEIA - .5) }; Object.assign(this.b, { vx: 0, vy: 0, vz: 0 }); this.muda('fora', 1.5); this.ev('falta', { p, q, pen }); }
  /* ---- disputa de pênaltis: três para cada lado, depois um a um ---- */
  poePenalti() {
    const n = this.pen, time = n.n % 2, d = this.js.filter(p => p.time === time), p = d[(n.n >> 1) % d.length]; this.est = 'penalti'; this.arruma(); n.time = time; n.p = p; this.tempo = Math.max(this.tempo, 1);
    let k = 0; for (const q of this.js) Object.assign(q, { x: q === p ? X - C.area - .45 : 1.5, z: q === p ? 0 : (k++ - 1) * 1.6, vx: 0, vz: 0, r: Math.PI / 2, stun: 0, caiu: false, mov: null, carga: -1, armado: 0, auto: 0, sem: 0, y: 0 }); Object.assign(this.b, { x: X - C.area, y: R, z: 0, vx: 0, vy: 0, vz: 0 }); this.dono = p; p.parado = 9; p.ia.t = acaso(1, 1.8); if (!this.online && time === 0) this.foca(p); this.muda('penalti', 9); this.ev('vaiPenalti', { p });
  }
  penaltis(dt) {
    const n = this.pen, p = n.p; for (const q of this.js) { if (q.mov) this.golpe(q, dt); if (q !== p) q.vx = q.vz = 0; } this.guarda(dt);
    if (this.est === 'penFim') { this.bola(dt); if (this.t <= 0) this.proximoPenalti(); return; }
    if (this.dono === p) { p.parado = 9; this.t = 0; if (this.gente(p) && (this.online || this.ativo === p)) this.comanda(p, dt); else { p.ia.t -= dt; if (p.ia.t <= 0) this.chuta(p, acaso(.35, 1) * (rnd() < .5 ? 1 : -1), acaso(.35, .82)); } }
    this.bola(dt); if (this.est === 'penalti' && !this.dono && (this.t < -2.4 || this.goleiros[1].mao > 0 || this.b.vx < -.5)) this.fimPenalti(false);
  }
  fimPenalti(fez) { const n = this.pen; if (fez) n.g[n.time]++; n.n++; this.b.vx *= .45; this.muda('penFim', 1.9); this.ev('bateu', { p: n.p, fez, g: [...n.g] }); }
  proximoPenalti() { const { g, n } = this.pen, falta = t => Math.max(0, 3 - Math.ceil((n - t) / 2)); const acabou = n < 6 ? g[0] > g[1] + falta(1) || g[1] > g[0] + falta(0) : n % 2 === 0 && g[0] !== g[1]; if (acabou) { this.muda('fim', 0); this.ev('fim'); } else this.poePenalti(); }

  /* ================= GOLEIRO ================= */
  /* fecha o ângulo, reage ao chute, voa, encaixa ou espalma, e repõe com a mão */
  guarda(dt) {
    for (const g of this.goleiros) {
      const b = this.b, n = C.um ? { gr: Math.max(.2, this.n.gr), gv: Math.min(5.1, this.n.gv) } : g.time === 0 && !this.online ? PARCEIRO : this.n, s = g.s, gx = s * X; for (const k of ['sem', 'chao', 'reage', 'chuta']) if (g[k] > 0) g[k] -= dt; if (g.mov && (g.mov.t += dt) >= g.mov.dur) { g.mov = null; g.chao = .35; }
      if (g.mao > 0) { g.vx = g.vz = 0; g.y = 0; g.r = -s * Math.PI / 2; Object.assign(b, { x: g.x - s * .32, y: .95, z: g.z, vx: 0, vy: 0, vz: 0 }); if (this.est === 'jogo') { g.mao = Math.max(0, g.mao - dt); this.espaco(g); if (g.mao <= 0) this.chutao(g); else if (g.mao < MAOS - .9) { const m = this.livre(g); if (m) this.lancaMao(g, m); } } continue; }
      let tx, tz, v = 3.4; const longe = Math.max(.5, Math.abs(gx - b.x)), viva = this.est === 'jogo' || this.est === 'penalti';
      if (viva && !this.dono && b.vx * s > 3.5 && b.x * s < X - .1) { /* chute vindo */
        const t = Math.max(0, (gx - s * .55 - b.x) / b.vx), q = this.em(t); q.y = Math.max(R, q.y);
        if (Math.abs(q.z) < GOL + .55 && t < 1.6) { if (!g.viu) { g.viu = true; g.reage = n.gr * acaso(.75, 1.35); g.erra = acaso(-1, 1) * (.1 + n.gr); }
          if (g.reage <= 0 && !g.mov && g.chao <= 0) { const dz = q.z + g.erra - g.z; if (Math.abs(dz) > .5 && t < .62) g.mov = { tipo: 'voa', t: 0, dur: .72, lado: Math.sign(dz), v: Math.min(n.gv, Math.max(1.5, (Math.abs(dz) - .55) / Math.max(.1, t))), y: lim(q.y, .25, 1.9) }; else { tz = q.z; tx = g.x; v = 4; } } }
      } else g.viu = false;
      if (g.mov) { g.vx = 0; g.vz = g.mov.lado * g.mov.v * (g.mov.t < .45 ? 1 : .25); g.y = Math.sin(Math.min(1, g.mov.t / .6) * Math.PI) * Math.max(0, g.mov.y - .8) * .6; }
      else if (g.chao > 0) { g.vx = g.vz = 0; g.y = 0; } else {
        g.y = 0; const solto = viva && g.sem <= 0 && !this.dono && this.est === 'jogo' && Math.hypot(b.x - g.x, b.z - g.z) < 2.6 && Math.hypot(b.vx, b.vz) < 6 && b.y < 1.2 && Math.abs(gx - b.x) < 3.4;
        if (solto) { tx = b.x; tz = b.z; v = 4.8; } else if (tx === undefined) { const sai = this.est === 'penalti' ? .15 : lim(.7 + (6.5 - longe) * .22, .6, 1.8); tx = gx - s * sai; tz = this.est === 'penalti' ? 0 : lim(b.z * sai / Math.max(sai, longe) * 1.05, -GOL + .5, GOL - .5); }
        const dx = tx - g.x, dz = tz - g.z, D = hip(dx, dz), k = Math.min(1, dt * 10), q = Math.min(v, D * 5) / (D || 1); g.vx += (dx * q - g.vx) * k; g.vz += (dz * q - g.vz) * k; g.r += giro(g.r, Math.atan2(b.x - g.x, b.z - g.z)) * Math.min(1, dt * 8);
        /* saiu nos pés de quem tentou driblar */ const d = this.dono; if (d && this.est === 'jogo' && g.sem <= 0 && hip(b.x - g.x, b.z - g.z) < .72 && d.parado <= 0) { g.sem = .7; if (d.prot <= 0 && rnd() < .62) { d.sem = .6; d.stun = .25; this.agarra(g, d.time); } } }
      g.x = lim(g.x + g.vx * dt, s > 0 ? X - 2.2 : -X + .15, s > 0 ? X - .15 : -X + 2.2); g.z = lim(g.z + g.vz * dt, -GOL - .3, GOL + .3);
    }
  }
  /* com a bola na mão do goleiro ninguém fica em cima dele: os bots abrem (ver pensa) e quem insistir é afastado */
  espaco(g) { for (const p of this.js) { const dx = p.x - g.x, dz = p.z - g.z, d = hip(dx, dz), falta = 2.6 - d; if (falta <= 0) continue; const k = Math.min(falta, .11) / (d || 1); p.x += (d ? dx : -g.s) * k; p.z += dz * k; this.cerca(p); } }
  timeDaMao(g) { return this.treino ? 0 : C.um ? 1 - this.tocou : g.time; }
  /* alguém do time com espaço em volta e caminho aberto? */
  livre(g) {
    const l = this.js.filter(p => p.time === this.timeDaMao(g)); let m = null, melhor = 0; for (const p of l) { const d = dist(p, g); if (d < 3 || d > 14 || p.stun > 0) continue; const rv = this.rivais(p), folga = rv.length ? Math.min(...rv.map(r => dist(r, p))) : 9, caminho = rv.length ? Math.min(...rv.map(r => naLinha(r, g, p))) : 9; if (folga > 2 && caminho > .8 && folga > melhor) { melhor = folga; m = p; } } return m;
  }
  /* para onde cada bot vai enquanto o goleiro segura a bola */
  abre(p, g) { const f = -g.s, meu = p.time === this.timeDaMao(g), par = this.par(p), lado = par && Math.abs(par.z) > .4 ? -Math.sign(par.z) : p.i ? 1 : -1, W = MEIA - 1.1; return meu ? p.i ? { x: g.x + f * 6, z: lado * W } : { x: g.x + f * 10.5, z: lado * W } : { x: g.x + f * (p.i ? 11 : 7.5), z: lado * -.6 }; }
  /* ninguém livre: chute forte para a frente e para cima */
  chutao(g) { const b = this.b, time = this.timeDaMao(g), a = { x: lim(g.x - g.s * acaso(13, 16), XI + 2, X - 2), z: acaso(-.6, .6) * MEIA }, T = 1.55; b.x = g.x - g.s * .5; b.y = .7; Object.assign(b, { vx: (a.x - b.x) / T, vz: (a.z - b.z) / T, vy: (.3 - b.y + G * T * T / 2) / T }); g.mao = 0; g.sem = 1.6; g.chuta = .5; this.tocou = time; this.reserva = null; this.ultimo = null; this.ev('chutao', { x: g.x, z: g.z }); }
  agarra(g, de) { g.mao = MAOS; g.mov = null; g.viu = false; this.dono = null; this.reserva = null; this.ultimo = null; for (const p of this.js) p.armado = 0; if (!C.um) this.tocou = g.time; else this.tocou = de; this.limpo = false; this.posseT = -1; if (this.stats[1 - de]) this.stats[1 - de].defesas++; this.ev('defesa', { i: this.goleiros.indexOf(g), x: g.x, z: g.z, agarrou: true, time: 1 - de }); }
  /* a bola encostou no goleiro? */
  defende() {
    const b = this.b; for (const g of this.goleiros) { if (g.mao > 0 || g.sem > 0 || Math.abs(b.x - g.x) > .4) continue; const m = g.mov, voa = m?.tipo === 'voa', cz = voa ? g.z + m.lado * .5 : g.z, cy = voa ? Math.max(.35, m.y) : .85; if (Math.abs(b.z - cz) > (voa ? .78 : .5) || Math.abs(b.y - cy) > (voa ? .52 : .95)) continue;
      const v = hip(b.vx, b.vy, b.vz), de = this.ultimo?.p.time ?? this.tocou; if (rnd() < lim(1.2 - v * .05, .08, .95) * (voa ? .65 : 1)) { this.agarra(g, de); return true; }
      b.vx = -g.s * acaso(2, 5); b.vz = b.vz * .3 + (voa ? m.lado : Math.sign(b.z - g.z) || 1) * acaso(2.5, 5.5); b.vy = acaso(1.5, 4.5); if (voa && Math.abs(b.z) > GOL - 1.3 && rnd() < .6) { /* mandou para a linha de fundo */ b.vx = g.s * acaso(1.6, 3); b.vz = m.lado * acaso(5, 7.5); } g.sem = .45; if (!C.um) this.tocou = g.time; if (this.stats[1 - de]) this.stats[1 - de].defesas++; this.ultimo = null; this.ev('defesa', { i: this.goleiros.indexOf(g), x: g.x, z: g.z, agarrou: false, time: 1 - de }); return true; }
    return false;
  }
  /* reposição com a mão, para quem estiver mais livre */
  lancaMao(g, m) {
    const time = this.timeDaMao(g), b = this.b, a = { x: lim(m.x, XI + 1, X - 2.5), z: lim(m.z, -MEIA + .6, MEIA - .6) }, D = hip(a.x - b.x, a.z - b.z), T = .55 + D * .055;
    b.y = 1.3; Object.assign(b, { vx: (a.x - b.x) / T, vz: (a.z - b.z) / T, vy: (.5 - b.y + G * T * T / 2) / T }); g.mao = 0; g.sem = 1.3; this.tocou = time; this.reserva = { p: m, t: T + .4, tipo: '' }; m.auto = T + .5; if (!this.online && time === 0) this.foca(m); this.ev('lancou', { p: m });
  }
  tiroDeMeta() { if (this.treino) return this.saida(0); const s = this.lado, time = this.sent(0) === s ? 1 : 0, p = this.perto(this.js.filter(q => q.time === time), { x: s * X, z: 0 }); Object.assign(p, { x: s * (X - 1.1), z: lim(this.b.z, -1.6, 1.6), vx: 0, vz: 0, r: s > 0 ? -Math.PI / 2 : Math.PI / 2, stun: 0, mov: null, prot: 1.3 }); for (const q of this.rivais(p)) if (dist(q, p) < 4) { q.x = p.x - s * 4; } this.b.x = p.x - s * .4; this.b.z = p.z; this.b.y = R; this.pega(p); this.muda('jogo', 0); }
  em(t) { const b = this.b; return { x: b.x + b.vx * t, y: b.y + b.vy * t - G * t * t / 2, z: b.z + b.vz * t }; }
  cai(h) { const b = this.b, d = b.vy * b.vy + 2 * G * (b.y - h); return d < 0 ? 0 : (b.vy + Math.sqrt(d)) / G; }
  destino() { const b = this.b; if (this.noAr()) { const q = this.em(Math.min(1.4, this.cai(.5))); q.x = lim(q.x, -X, X); q.z = lim(q.z, -LIM, LIM); return q; } const q = { x: b.x + b.vx * .28, z: b.z + b.vz * .28 }; if (Math.abs(b.z) < MEIA) q.z = lim(q.z, -MEIA + .2, MEIA - .2); q.x = lim(q.x, -X, X); return q; }

  /* quem fica com a bola solta */
  disputa() {
    const b = this.b; if (this.dono) return; const alt = b.y - alto(b.z), v = hip(b.vx, b.vz); if (this.goleiros.some(g => g.mao > 0)) return;
    for (const p of [...this.js].sort((a, c) => dist(a, b) - dist(c, b))) {
      if (p.sem > 0 || p.stun > 0 || ['bicicleta', 'voleio'].includes(p.mov?.tipo) || (this.reserva && this.reserva.p !== p && this.reserva.alvo === p)) continue; if (dist(p, b) > .52) return; if (alt > 1.65) continue;
      const u = this.ultimo, chute = u && u.p.time !== p.time && v > 11.5 && u.tipo !== 'passe';
      if (chute) { b.vx *= -acaso(.15, .45); b.vz = b.vz * .4 + acaso(-3, 3); b.vy = acaso(1, 4); p.sem = .35; this.ultimo = null; this.tocou = p.time; this.ev('bloqueio', { p }); return; }
      if (p.armado > 0 && alt > .55) continue;
      if (alt > .95) { if (b.vy > 1) continue; b.vx *= .2; b.vz *= .2; b.vy = -.5; p.sem = .12; this.reserva = { p, t: .6, tipo: this.reserva?.p === p ? this.reserva.tipo : '' }; this.ev('mata', { p }); return; }
      return this.pega(p);
    }
  }
  pega(p) {
    const r = this.reserva, antes = this.ultimo; this.tocou = p.time; if (C.um && p.time !== this.posseT) { this.posseT = p.time; this.limpo = p.x < C.linha; if (!this.limpo) this.ev('limpa', { p }); } this.dono = p; this.reserva = null; p.auto = 0; p.ia.t = Math.min(p.ia.t, .15); p.ia.t = Math.max(p.ia.t, .12); p.ia.pede = 0; if (antes?.p.time !== p.time && this.par(p)) this.par(p).ia.sobe = rnd() < .45;
    if (r?.p === p && r.tipo) { this.conta(p, r.tipo); p.turbo = .5; p.prot = Math.max(p.prot, .45); }
    if (this.humano && !this.online) { if (p.time === 0) this.foca(p); else if (!antes || antes.p.time === 0 || this.ativo.stun > 0) this.foca(this.perto(this.js.filter(q => q.time === 0), this.b)); }
    this.ultimo = null; if (p.armado > 0) { p.armado = 0; this.chuta(p, this.gente(p) ? this.ctlDe(p).z : acaso(-1, 1), .62, 'primeira'); } this.ev('toque', { p });
  }
  conta(p, tipo) { this.stats[p.time][tipo]++; this.ev('drible', { p, tipo }); }

  /* ---- chute, passe e bote ---- */
  chuta(p, mz, forca, tipo = 'chute') {
    if (C.um && !this.limpo) { p.carga = -1; if (this.gente(p)) this.ev('aviso', 'Volte com a bola até a linha para poder chutar'); return; }
    const raso = this.gente(p) && !!this.ctlDe(p).rasteiro, s = this.sent(p), b = this.b, gx = s * X, d = Math.max(.6, hip(gx - b.x, b.z)), lx = Math.max(.6, Math.abs(gx - b.x)), n = this.niv(p), h = this.gente(p), aereo = tipo === 'bicicleta' || tipo === 'voleio';
    const vel = (10.5 + 9 * forca) * p.d.chute, aperto = this.rivais(p).some(q => dist(q, p) < 1.2) ? 1.25 : 1, erro = (.2 + .13 * d) * (1.7 - p.d.mira) * aperto * (h ? 1 : n.erro) * (aereo ? 1.5 - p.d.alto * .7 : 1) * (.75 + forca * .5);
    const tz = lim(mz, -1, 1) * GOL * (C.goleiros ? .88 : .7) + sino() * erro * 2.7, dz = tz - b.z, D = hip(lx, dz), T = D / vel; let ho = .2 + .62 * ALT * forca * forca + Math.max(0, forca - .82) * 3.2 + sino() * erro * .35; if (aereo) ho = .5 + sino() * erro * .5; if (raso) ho = R;
    let vy = (Math.max(.15, ho) - b.y + G * T * T / 2) / T; if (!aereo) vy = forca < .3 ? .5 : Math.min(vy, 7); if (raso && !aereo) vy = 0; this.solta(p, s * lx / T, vy, dz / T, .35); this.ultimo = { p, tipo, d }; this.stats[p.time].chutes++; if (tipo === 'bicicleta') this.stats[p.time].bicicleta++;
    if (tipo !== 'bicicleta') p.r = Math.atan2(s * lx, dz); if (!aereo) p.mov = { tipo: 'chute', t: 0, dur: .36 }; this.t = 0; this.ev('chute', { p, forca, tipo, raso });
  }
  passa(p) {
    if (!this.par(p)) return this.ev('aviso', 'Sozinho não tem para quem passar'); const m = this.par(p), b = this.b, d = dist(m, b), f = Math.min(.45, d * .05), a = { x: lim(m.x + m.vx * f, XI + .8, X - .8), z: lim(m.z + m.vz * f, -MEIA + .4, MEIA - .4) }, D = hip(a.x - b.x, a.z - b.z) || 1, cava = C.areia && D > 3 || this.rivais(p).some(q => naLinha(q, b, a) < .75 && dist(q, b) < D - .3);
    if (cava) { const T = .62 + D * .045; this.solta(p, (a.x - b.x) / T, G * T / 2, (a.z - b.z) / T); } else { const v = Math.min(13, 6.6 + D * .62); this.solta(p, (a.x - b.x) / D * v, .4, (a.z - b.z) / D * v); }
    this.ultimo = { p, tipo: 'passe' }; p.r = Math.atan2(a.x - b.x, a.z - b.z); p.mov = { tipo: 'chute', t: 0, dur: .28 }; if (this.online) { if (this.gente(m)) m.auto = 1.3; } else if (this.humano && p.time === 0) { this.foca(m); m.auto = 1.3; } this.ev('passe', { p, alto: cava });
  }
  bote(p) { if (p.cdB > 0 || p.stun > 0 || p.mov) return; p.cdB = .85; p.mov = { tipo: 'bote', t: 0, dur: .4 }; this.ev('bote', { p }); }

  /* ---- dribles ---- */
  marcador(p, dir, max = 3) { return this.rivais(p).filter(q => q.stun <= 0 && dist(p, q) < max && (dist(p, q) < 1.1 || Math.abs(giro(dir, Math.atan2(q.x - p.x, q.z - p.z))) < 1.15)).sort((a, b) => dist(a, p) - dist(b, p))[0]; }
  engana(p, q, tipo) { if (!q) return false; let c = .56 + (p.d.dribles[tipo] || 0) + (q.mov?.tipo === 'bote' ? .3 : 0) - (p.repete === tipo ? .16 : 0); if (this.online) {} else if (q.time === 1) c -= this.n.leitura; else if (p.time === 1) c += this.n.leitura - .1; p.repete = tipo; return rnd() < c; }
  derruba(q, t, chance = 0) { q.stun = t; q.mov = null; q.cdB = t + .4; q.caiu = rnd() < chance; if (q.caiu) q.stun += .45; this.ev('enganou', { p: q }); }
  /* devolve '' se saiu, ou o motivo de não ter saído */
  dribla(p, tipo, dx = 0, dz = 0) {
    if (this.dono !== p || p.mov || p.stun > 0 || p.cd > 0 || p.parado > 0 || this.simples || this.est !== 'jogo') return 'espera'; const b = this.b, s = this.sent(p), dir = dx || dz ? Math.atan2(dx, dz) : p.r, q = this.marcador(p, dir);
    if (tipo === 'pedalada' || tipo === 'elastico' || tipo === 'roleta') { const el = tipo === 'elastico', ok = this.engana(p, q, tipo); let lado = rnd() < .5 ? 1 : -1; if (el) { const l = z => p.z - Math.sin(p.r) * z; lado = Math.abs(l(1)) > Math.abs(l(-1)) ? 1 : -1; if (Math.abs(p.z) < 1.5) lado = rnd() < .5 ? 1 : -1; } p.mov = { tipo, t: 0, dur: el ? .44 : tipo === 'roleta' ? .6 : .66, q, ok, lado }; p.prot = p.mov.dur + (ok ? .45 : 0) + (tipo === 'roleta' ? .15 : 0); p.cd = p.mov.dur + .18; p.carga = -1; this.ev('comeco', { p, tipo }); return ''; }
    if (tipo === 'caneta' || tipo === 'vaca') { const vaca = tipo === 'vaca'; if (!q && this.treino) { /* treino: sem ninguém na frente, ele só empurra e busca */ p.cd = .7; p.mov = { tipo: 'chute', t: 0, dur: .22 }; const T = .5; this.solta(p, (lim(p.x + Math.sin(dir) * 3, XI + .7, X - .7) - b.x) / T, 0, (lim(p.z + Math.cos(dir) * 3, -MEIA + .5, MEIA - .5) - b.z) / T, .3); p.auto = p.turbo = .95; this.reserva = { p, t: 1.2, tipo: '' }; this.ev('comeco', { p, tipo }); return ''; }
      if (!q || dist(p, q) > 2.6) return `${vaca ? 'Drible da vaca' : 'Caneta'} só com o marcador na sua frente`; const D = dist(p, q), ux = (q.x - b.x), uz = (q.z - b.z), m = hip(ux, uz) || 1; p.cd = .7; p.mov = { tipo: 'chute', t: 0, dur: .22 }; if (!this.engana(p, q, tipo)) { this.ev('falhou', { p, tipo }); this.solta(p, ux / m * 5, 0, uz / m * 5, .5); return ''; }
      /* na caneta a bola passa entre as pernas; na vaca, passa por um lado e você corre pelo outro */ const L = vaca ? (Math.abs(p.z) > .6 ? -Math.sign(p.z) : rnd() < .5 ? 1 : -1) * Math.sign(ux || 1) * .95 : 0; let fx = q.x + ux / m * (vaca ? 1.8 : 1.5) - uz / m * L, fz = lim(q.z + uz / m * 1.5 + ux / m * L, -MEIA + .5, MEIA - .5); const T = .5; this.solta(p, (lim(fx, XI + .7, X - .7) - b.x) / T, 0, (fz - b.z) / T, .3); p.fant = .95; p.auto = .95; p.turbo = .95; this.reserva = { p, alvo: q, t: 1.2, tipo }; this.derruba(q, .85); this.ev('comeco', { p, tipo }); return ''; }
    if (tipo === 'lencol' || tipo === 'carretilha') { const ca = tipo === 'carretilha'; p.cd = .8; p.mov = { tipo: ca ? 'carretilha' : 'cavada', t: 0, dur: ca ? .42 : .3 }; const D = (q ? dist(p, q) + 1.35 : 1.15) + (ca ? .5 : 0), T = (q ? 1.02 : 1.16) + (ca ? .1 : 0), fx = Math.sin(q ? Math.atan2(q.x - p.x, q.z - p.z) : dir), fz = Math.cos(q ? Math.atan2(q.x - p.x, q.z - p.z) : dir);
      if (q && !this.engana(p, q, tipo)) { this.ev('falhou', { p, tipo }); this.solta(p, fx * 3, 4, fz * 3, .6); return ''; }
      const tx = lim(p.x + fx * D, XI + .6, X - .6), tz = lim(p.z + fz * D, -MEIA + .4, MEIA - .4); this.solta(p, (tx - b.x) / T, G * T / 2, (tz - b.z) / T, .5); p.fant = 1.1; p.auto = 1.4; p.turbo = q ? .9 : 0; this.reserva = { p, alvo: q, t: 1.6, tipo: q ? tipo : '' }; if (q) this.derruba(q, 1); this.ev('comeco', { p, tipo, q }); return ''; }
    return '';
  }

  /* o que acontece durante cada golpe */
  golpe(p, dt) {
    const m = p.mov, b = this.b; m.t += dt;
    if (m.tipo === 'bote') { const q = this.dono; if (q && q.time !== p.time && !m.feito && m.t > .08 && dist(p, b) < .66) { m.feito = true; if (q.prot > 0) { this.derruba(p, .8, .3); } else { const h = this.gente(p), n = this.niv(p); if (rnd() < (h ? .74 : n.bote) - q.d.corpo * .16) { q.stun = .35; q.sem = .5; q.mov = null; this.ev('roubou', { p, q }); this.ultimo = null; this.dono = null; if (rnd() < .78) this.pega(p); else { b.vx = p.vx * .8 + acaso(-3, 3); b.vz = p.vz * .5 + acaso(-3, 3); b.vy = 1; p.sem = .1; } } else if (C.areia && rnd() < .08) this.falta(p, q); else p.stun = .5; } } }
    if (m.tipo === 'pedalada' || m.tipo === 'elastico' || m.tipo === 'roleta') if (m.t >= m.dur) { if (this.treino) { this.conta(p, m.tipo); } else if (m.ok && m.q) { this.derruba(m.q, m.tipo === 'elastico' ? .95 : .75, m.tipo === 'elastico' ? .35 : .12); this.conta(p, m.tipo); p.fant = .5; } p.turbo = m.tipo === 'elastico' ? .5 : .75; }
    if ((m.tipo === 'bicicleta' || m.tipo === 'voleio') && !m.feito) { p.x += (m.px - p.x) * Math.min(1, dt * 9); p.z += (m.pz - p.z) * Math.min(1, dt * 9); if (m.t >= m.contato) { m.feito = true; if (!this.dono && hip(b.x - p.x, b.z - p.z) < 1.25 && b.y > .4 && b.y < 2.7) { this.chuta(p, this.gente(p) ? this.ctlDe(p).z : acaso(-1, 1), m.tipo === 'bicicleta' ? .8 : .7, m.tipo); this.reserva = null; } } }
    if (m.t >= m.dur) p.mov = null;
  }
  /* bola no alto + chute = bicicleta (ou voleio, se vier mais baixa) */
  aereo(p) { if (p.armado <= 0 || C.um && !this.limpo || this.dono || p.mov || p.stun > 0 || p.sem > .3) return; const t = .27, q = this.em(t), y = q.y - alto(q.z); if (this.b.vy > 1.5 || y < .6 || y > 1.95 || hip(q.x - p.x, q.z - p.z) > 1) return; const tipo = y > .95 ? 'bicicleta' : 'voleio', s = this.sent(p); p.armado = 0; p.auto = 0; p.sem = .3; p.mov = { tipo, t: 0, dur: tipo === 'bicicleta' ? 1.05 : .5, contato: t, px: q.x - s * -.15, pz: q.z }; p.r = tipo === 'bicicleta' ? -s * Math.PI / 2 : s * Math.PI / 2; p.vx = p.vz = 0; this.ev(tipo, { p }); }

  /* ================= VOCÊ ================= */
  comanda(p, dt) {
    const c = this.ctlDe(p), tem = this.dono === p, m = hip(c.x, c.z), nossa = this.dono?.time === p.time, segurou = this.online ? p.segurou : this.segurou; p.segurou = this.segurou = c.chute; let dx = c.x, dz = c.z, corre = c.corre;
    if (c.drible && !this.simples) { const r = this.dribla(p, c.drible, c.x, c.z); if (r && r !== 'espera') this.ev('aviso', r); }
    if (c.passe) { if (tem && !p.mov) this.passa(p); else if (!nossa) this.troca(); else if (this.solo && this.dono === this.par(p)) { this.dono.ia.pede = 1; this.dono.ia.t = Math.min(this.dono.ia.t, .1); this.ev('pediu', { p }); } }
    if (c.troca && !nossa) this.troca(); if (!this.online && p !== this.ativo) return this.anda(p, 0, 0, 0, dt);
    if (tem) { if (c.chute && !segurou) p.carga = 0; if (p.carga >= 0) { p.carga = Math.min(1, p.carga + dt / .75); if (!c.chute) { const f = p.carga; p.carga = -1; if (!p.mov || p.mov.tipo === 'pedalada') { p.mov = null; this.chuta(p, c.z, f); } } } }
    else { p.carga = -1; if (c.chute && !segurou) { if (!this.simples && !this.dono && (this.ultimo?.p.time === p.time || this.reserva?.p === p || this.noAr()) && dist(p, this.b) < 9) { p.armado = 1.5; this.ev('armou', { p }); } else if (!nossa) this.bote(p); } }
    /* recebendo passe, buscando o próprio drible ou armando a bicicleta, ele vai sozinho para a bola */
    if (!this.dono && (p.armado > 0 && this.noAr() || p.auto > 0 && (this.reserva?.p === p || m < .3))) { const alto = p.armado > 0, t = alto ? this.cai(1.35) : 0, a = alto && t > 0 ? this.em(t) : this.destino(); dx = a.x - p.x; dz = a.z - p.z; corre = true; if (hip(dx, dz) < .12) dx = dz = 0; }
    if (this.dono && !nossa && !p.mov && m < .1) { dx = dz = 0; }
    if (p.parado > 0) { /* bola parada: só mira, passa ou chuta */ if (m > .3) p.r += giro(p.r, Math.atan2(c.x, c.z)) * Math.min(1, dt * 8); p.vx = p.vz = 0; return; }
    this.cansa(p, c.corre && corre && hip(dx, dz) > .1 && p.turbo <= 0, dt);
    this.anda(p, dx, dz, this.vel(p, corre) * (m > .1 && m < .55 ? .6 : 1), dt);
  }
  troca() { if (this.solo || !this.par(this.ativo)) return; this.ativo = this.par(this.ativo); this.carga = -1; this.ev('trocou'); }
  anda(p, dx, dz, v, dt) {
    const t = p.mov?.tipo; if (t === 'bicicleta' || t === 'voleio') { p.vx *= .8; p.vz *= .8; p.y += (alto(p.z) - p.y) * .3; return; }
    if (t === 'bote') { const a = this.b; dx = a.x - p.x; dz = a.z - p.z; v = hip(dx, dz) < .3 ? 1 : 6.6; } else if (t === 'pedalada') v *= .5; else if (t === 'elastico') { const l = p.mov.t / p.mov.dur > .42 ? -p.mov.lado : 0; dx = Math.sin(p.r) * .8 + Math.cos(p.r) * l; dz = Math.cos(p.r) * .8 - Math.sin(p.r) * l; return this.mover(p, dx, dz, 3.6, dt, p.r); } else if (t === 'cavada') v *= .7;
    this.mover(p, dx, dz, v, dt, v < .1 || hip(dx, dz) < .05 ? this.dono !== p && p.stun <= 0 ? Math.atan2(this.b.x - p.x, this.b.z - p.z) : undefined : undefined);
  }

  /* ================= A CABEÇA DA MÁQUINA ================= */
  pensa(p, dt) {
    const n = this.niv(p), d = this.dono, b = this.b, i = p.ia, s = this.sent(p); let a, corre = true; if (p.stun > 0) return this.mover(p, 0, 0, 0, dt); i.t = Math.max(-1, i.t - dt); i.bt = Math.max(-1, i.bt - dt);
    const gm = this.goleiros.find(g => g.mao > 0); if (gm && this.est === 'jogo') { p.armado = 0; const q = this.abre(p, gm), D = dist(q, p); this.cansa(p, D > 1.5, dt); return this.anda(p, q.x - p.x, q.z - p.z, D < .15 ? 0 : this.vel(p, D > 1.5) * Math.min(1, .35 + D), dt); }
    if (d === p) { this.comBola(p, n); this.cansa(p, p.turbo <= 0, dt); return this.anda(p, i.dx, i.dz, this.vel(p, true), dt); }
    if (!d) { const m = this.par(p), alvo = this.destino(), minha = this.reserva?.p === p || (this.reserva?.p !== m && dist(p, alvo) < dist(m, alvo) + (m && this.gente(m) ? this.solo ? .1 : -.8 : 0));
      if (minha) { a = alvo; if (this.noAr() && p.armado <= 0 && b.vy < 3 && !this.simples && this.limpo && Math.abs(s * X - alvo.x) < 7.5 && !i.pensou) { i.pensou = true; if (rnd() < .25 + p.d.alto * .5) p.armado = 1.2; } if (p.armado > 0 && this.noAr()) a = this.em(this.cai(1.35)); } else a = this.ultimo && this.ultimo.p.time === p.time ? this.apoio(p, m, s) : this.cobre(p, s); }
    else { i.pensou = false; if (d.time === p.time) a = this.apoio(p, d, s); else { const m = this.par(p), eu = m && this.gente(m) ? dist(p, b) < dist(m, b) - (this.solo ? 0 : 1) || dist(p, b) < 1.6 : dist(p, b) < dist(m, b) + (i.marca ? .8 : -.8); i.marca = eu;
      if (eu) { const gx = this.meuX(p), k = hip(gx - b.x, b.z) || 1, da = dist(p, b), ap = da < 1.3 ? .35 : .9; a = { x: b.x + (gx - b.x) / k * ap, z: b.z - b.z / k * ap }; if (da < 1.15 && i.bt <= 0) { i.bt = acaso(.5, 1.5) * (n.reage + .55); if (d.prot <= 0 || rnd() > n.leitura + .35) this.bote(p); } } else a = this.cobre(p, s); } }
    const dx = a.x - p.x, dz = a.z - p.z, D = hip(dx, dz); corre = D > 1.5 || !d; this.cansa(p, corre && D > .15 && p.turbo <= 0, dt); this.anda(p, dx, dz, D < .15 ? 0 : this.vel(p, corre) * Math.min(1, .35 + D), dt);
  }
  apoio(p, d, s) { if (!this.gente(d) && !p.ia.sobe) return { x: lim(d.x - s * 3.2, XI + 2.6, X - 2.6), z: -d.z * .45 }; const falta = s * X - d.x; let x = Math.abs(falta) < 6 ? s * (X - 2.7) : d.x + s * 3.8; if (this.rivais(p).every(q => (q.x - d.x) * s > 0) && Math.abs(falta) > 8) x = d.x + s * 2; const z = (d.z > 0 ? -1 : 1) * (2.1 + Math.sin(this.relogio * .9 + p.i) * .7); return { x: lim(x, XI + 1.5, X - 1.5), z }; }
  cobre(p, s) { const g = this.meuX(p), fr = -Math.sign(g), b = this.b, longe = Math.abs(b.x - g), da = Math.max(1, longe); if (C.goleiros) { const m = this.rivais(p).find(q => q !== this.dono) || b, k = Math.max(2.4, longe * .55); return { x: g + fr * k, z: lim((b.z * .5 + m.z * .5) * .75, -MEIA + .6, MEIA - .6) }; } const k = AREA + (longe < 7 ? .45 : 1.5); return { x: g + fr * k, z: lim(b.z * k / da, -.9, .9) }; }
  comBola(p, n) {
    const i = p.ia, b = this.b, volta = C.um && !this.limpo, s = volta ? -1 : this.sent(p), D = volta ? 99 : Math.abs(s * X - p.x), gol = { x: s * X, z: 0 }, rv = this.rivais(p), q = this.perto(rv, p), dq = q ? dist(p, q) : 99, m = this.par(p); if (p.mov) return;
    if (p.parado > 0) { i.dx = i.dz = 0; p.vx = p.vz = 0; if (i.t > 0) return; const k = this.goleiros.find(g => g.s === s); if (D < 10 && Math.abs(p.z) < 5) return this.chuta(p, k ? (k.z > 0 ? -1 : 1) * acaso(.5, 1) : 0, acaso(.45, .85)); return this.passa(p); }
    if (i.pede > 0 && i.t <= 0) { i.pede = 0; return this.passa(p); }
    if (volta && i.t <= 0 && m && m.x < C.linha + .5 && rv.every(r => naLinha(r, b, m) > .7)) return this.passa(p);
    if (i.t <= 0) { i.t = n.reage * acaso(.7, 1.3); const vaos = [-.8, -.4, 0, .4, .8].map(z => ({ z, v: Math.min(...rv.map(r => (r.x - p.x) * s > 0 ? naLinha(r, b, { x: gol.x, z: z * GOL }) : 9)) })).sort((a, c) => c.v - a.v), livre = vaos[0].v > .5, rx = rnd();
      if (C.goleiros) { /* gol grande: chuta de mais longe, no canto que o goleiro deixou */ const k = this.goleiros.find(g => g.s === s), abre = Math.abs(p.z) < Math.max(3, D * .9); if (k && abre && ((D < 5.5 && rx < (livre ? .55 : .2)) || (D < 9 && livre && rx < .3) || (D < 12 && livre && rx < .07))) return this.chuta(p, lim((k.z - p.z * .1 > 0 ? -1 : 1) * acaso(.45, 1), -1, 1), lim(.32 + D * .04 + acaso(-.12, .16), .25, .88)); }
      else if (Math.abs(p.z) < 3.9 && Math.abs(p.z) < Math.max(1.6, D * .8) && ((D < 4 && rx < (livre ? .42 : .08)) || (D < 6.5 && livre && rx < .2) || (D < 10 && livre && rx < .05))) return this.chuta(p, vaos[0].z, lim(.25 + D * .055 + acaso(-.1, .12), .2, .84));
      const frente = this.marcador(p, s > 0 ? Math.PI / 2 : -Math.PI / 2, 2.5), passe = rv.every(r => naLinha(r, b, m) > .7) && dist(m, p) > 2;
      if (frente && !this.simples && rnd() < n.dribla) { const op = [...Object.entries(p.d.gosta), ['roleta', 1], ['vaca', 1.4], ['carretilha', .7]]; let r = rnd() * op.reduce((a, o) => a + o[1], 0); for (const [t, w] of op) if ((r -= w) <= 0) { this.dribla(p, t, s, 0); return; } }
      if ((dq < 1.9 && passe && rx < .5) || (passe && (m.x - p.x) * s > 2 && rx < .16) || (dq < 1.3 && rx < .25)) return this.passa(p);
      let dx = s * 1.2, dz = -p.z * .16; for (const r of rv) { const e = dist(r, p); if (e < 3.4 && (r.x - p.x) * s > -.6) { const l = Math.sign(p.z - r.z) || (rnd() < .5 ? 1 : -1); dz += l * (3.6 - e) * .55; if (e < 1.3) dx *= .5; } } if (Math.abs(p.z) > MEIA - .8) dz = -Math.sign(p.z) * Math.abs(dz) * .7; if (D < 3 && !C.goleiros) dz -= p.z * .5; i.dx = dx; i.dz = dz; }
  }
}
