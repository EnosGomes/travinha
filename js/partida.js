/* PARTIDA DE TRAVINHA: bola, dribles, regras e a cabeça dos jogadores. Aqui não tem desenho nenhum.
   x é o comprimento da rua, z atravessa a rua, y é a altura. O time 0 é sempre o seu. */
import { rnd, semente } from './sorte.js';
export const CAMPO = { X: 12.5, MEIA: 4, CALC: .16, LIM: 5.95, AREA: 2.2, GOL: .72, ALT: 1, R: .15 };
const { X, MEIA, CALC, LIM, AREA, GOL, ALT, R } = CAMPO, G = 15;

/* ---- ajustes fáceis ---- */
export const REGRAS = { minutos: 5, tempos: 2 };
export const NIVEIS = {
  facil:   { nome: 'Fácil',   vel: .84, bote: .3,  reage: .6,  leitura: -.14, dribla: .2,  erro: 1.6 },
  normal:  { nome: 'Normal',  vel: .94, bote: .46, reage: .38, leitura: 0,    dribla: .38, erro: 1.15 },
  dificil: { nome: 'Difícil', vel: 1.02, bote: .62, reage: .22, leitura: .12, dribla: .55, erro: .8 }
};
const PARCEIRO = { vel: .97, bote: .5, reage: .35, leitura: 0, dribla: .3, erro: 1.05 };
const ANDA = 3.5, CORRE = 5.7;
/* fôlego: segundos de corrida até cansar, segundos para encher de novo, e quanto precisa ter para voltar a correr.
   poupa = quanto a máquina gasta em relação a você */
export const FOLEGO = { dura: 4.2, enche: 6.5, volta: .35, poupa: .5 };

const hip = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => hip(a.x - b.x, a.z - b.z), giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const acaso = (a, b) => a + rnd() * (b - a), sino = () => (rnd() + rnd() + rnd()) * 2 / 3 - 1;
const naLinha = (p, a, b) => { const vx = b.x - a.x, vz = b.z - a.z, t = lim(((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1); return hip(p.x - a.x - vx * t, p.z - a.z - vz * t); };
export const chaoEm = z => Math.abs(z) > MEIA ? CALC : 0;

export class Partida {
  /* times: [[craque, craque], [craque, craque]]. humano = false deixa a máquina jogar pelos quatro.
     Time 1 vazio = treino. online = cada jogador obedece ao próprio p.ctl; sem p.ctl, a máquina joga por ele */
  constructor(times, nivel, ev = () => {}, humano = true, minutos = REGRAS.minutos, solo = false, online = false) {
    this.online = online; this.treino = !times[1].length; this.sem = semente.nova(); semente.poe(this.sem); this.solo = solo || online; /* solo: você é sempre o js[0] e o parceiro joga sozinho */
    this.n = NIVEIS[nivel]; this.ev = ev; this.humano = humano; this.dur = minutos * 60; this.tempo = 1; this.relogio = this.dur; this.gols = [0, 0];
    this.js = times.flatMap((t, time) => t.map((d, i) => ({ d, time, i, x: 0, z: 0, y: 0, r: 0, vx: 0, vz: 0, fol: 1, cansado: false, stun: 0, caiu: false, mov: null, cd: 0, cdB: 0, prot: 0, turbo: 0, sem: 0, fant: 0, armado: 0, auto: 0, carga: -1, segurou: false, ctl: null, ia: { t: 0, dx: 0, dz: 0, bt: .5 } })));
    this.b = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }; this.dono = null; this.reserva = null; this.ultimo = null;
    this.stats = [0, 1].map(() => ({ chutes: 0, pedalada: 0, elastico: 0, caneta: 0, lencol: 0, tabela: 0, bicicleta: 0, posse: 0 }));
    this.ativo = this.js[0]; this.saida(0);
  }
  /* quem é gente, com que comando, e com que habilidade a máquina joga */
  gente(p) { return this.online ? !!p.ctl : this.humano && p === this.ativo; }
  ctlDe(p) { return this.online ? p.ctl : this.ctl; }
  niv(p) { return this.online || p.time ? this.n : PARCEIRO; }
  get carga() { return this.ativo.carga; }
  set carga(v) { for (const p of this.js) if (!this.online || p === this.ativo) p.carga = v; }
  sent(p) { return ((p.time ?? p) === 0 ? 1 : -1) * (this.tempo === 1 ? 1 : -1); }
  par(p) { return this.js.find(q => q.time === p.time && q !== p); }
  rivais(p) { return this.js.filter(q => q.time !== p.time); }
  perto(l, a) { return l.reduce((m, q) => !m || dist(q, a) < dist(m, a) ? q : m, null); }
  /* passa o seu comando para outro jogador da dupla */
  foca(p) { if (!this.solo) this.ativo = p; }
  /* guardar e retomar: placar, relógio e números. A jogada recomeça do meio, com quem estava com a bola */
  foto() { return { tempo: this.tempo, relogio: this.relogio, gols: this.gols, stats: this.stats, est: this.est, bola: this.est === 'gol' ? 1 - this.quemFez : this.dono ? this.dono.time : 0 }; }
  retoma(f) { this.tempo = f.tempo; this.relogio = f.relogio; this.gols = f.gols; this.stats = f.stats; if (f.est === 'intervalo') this.segundoTempo(); else this.saida(f.bola); }
  mudaSolo(v) { this.solo = v; if (v) this.ativo = this.js[0]; else if (this.dono?.time === 0) this.ativo = this.dono; this.carga = -1; }
  muda(est, t) { this.est = est; this.t = t; }

  /* bola no meio: quem levou o gol sai jogando */
  saida(time) {
    for (const p of this.js) { const s = this.sent(p), sai = p.time === time; Object.assign(p, { x: sai ? (p.i ? -s * 2.6 : -s * .45) : -s * (p.i ? 8.5 : 3.6), z: sai ? (p.i ? 2 : 0) : (p.i ? 0 : .5), y: 0, vx: 0, vz: 0, r: s > 0 ? Math.PI / 2 : -Math.PI / 2, stun: 0, caiu: false, mov: null, prot: 0, turbo: 0, sem: 0, fant: 0, armado: 0, auto: 0, carga: -1 }); }
    const c = this.js.find(p => p.time === time && !p.i); Object.assign(this.b, { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }); this.dono = c; c.prot = 2; this.reserva = null; this.ultimo = null; if (!this.online) this.ativo = this.js.find(p => p.time === 0 && !p.i); this.muda('saida', 1.3);
  }

  passo(dt, ctl) { semente.poe(this.sem); this.anda1(dt, ctl); this.sem = semente.tira(); }
  anda1(dt, ctl) {
    this.t = Math.max(-9, this.t - dt); this.ctl = ctl;
    if (this.est === 'fim' || this.est === 'intervalo') return;
    if (this.est === 'saida') { for (const p of this.js) { p.vx = p.vz = 0; } if (this.t <= 0) { this.muda('jogo', 0); this.ev('apito', 1); } return; }
    if (this.est === 'jogo') { this.relogio = Math.max(0, this.relogio - dt); if (this.treino && this.relogio < 1) this.relogio = this.dur; /* no treino o tempo não acaba */ if (this.dono) this.stats[this.dono.time].posse += dt; if (!this.relogio && (this.dono || this.t < -1.5 && !this.noAr() || this.js.some(p => p.sem <= 0 && dist(p, this.b) < .3))) return this.fimDoTempo(); }
    for (const p of this.js) { for (const k of ['stun', 'cd', 'cdB', 'prot', 'turbo', 'sem', 'fant', 'armado', 'auto']) if (p[k] > 0) p[k] -= dt; if (p.stun <= 0) p.caiu = false; }
    if (this.reserva && (this.reserva.t -= dt) <= 0) this.reserva = null;
    if (this.est === 'gol') { for (const p of this.js) { p.mov && this.golpe(p, dt); if (p === this.ultimo?.p) this.mover(p, 0, Math.sign(p.z || 1) * -.3, 2, dt); else this.mover(p, 0, 0, 0, dt); } this.bola(dt); if (this.t <= 0) this.relogio ? this.saida(this.treino ? 0 : 1 - this.quemFez) : this.fimDoTempo(); return; }
    if (this.est === 'fora') { for (const p of this.js) { p.mov && this.golpe(p, dt); this.mover(p, 0, 0, 0, dt); } this.bola(dt); if (this.t <= 0) this.tiroDeMeta(); return; }
    const seu = this.ativo; /* se o comando mudar de jogador no meio do passo, o aperto não vale duas vezes */
    for (const p of this.js) { if (p.mov) this.golpe(p, dt); if (this.online ? p.ctl : this.humano && p === seu) this.comanda(p, dt); else this.pensa(p, dt); this.aereo(p); }
    this.juntos(); this.bola(dt); if (this.est === 'jogo') this.disputa();
  }
  fimDoTempo() { this.dono = null; if (this.tempo < REGRAS.tempos) { this.muda('intervalo', 0); this.ev('intervalo'); } else { this.muda('fim', 0); this.ev('fim'); } }
  segundoTempo() { semente.poe(this.sem); this.tempo++; this.relogio = this.dur; for (const p of this.js) p.fol = 1; this.saida(1); }
  noAr() { return !this.dono && this.b.y - chaoEm(this.b.z) > R + .25; }

  /* ---- pernas ---- */
  mover(p, dx, dz, vel, dt, olha) {
    const m = hip(dx, dz); if (m > 1e-3) { dx /= m; dz /= m; } else vel = 0;
    if (p.stun > 0) { vel = 0; } const k = Math.min(1, dt * (p.stun > 0 ? 7 : 11)); p.vx += (dx * vel - p.vx) * k; p.vz += (dz * vel - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
    const v = hip(p.vx, p.vz); if (olha !== undefined) p.r += giro(p.r, olha) * Math.min(1, dt * 14); else if (v > .4 && p.stun <= 0) p.r += giro(p.r, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 13);
    this.cerca(p); p.y += (chaoEm(p.z) - p.y) * Math.min(1, dt * 18);
  }
  cerca(p) { p.z = lim(p.z, -LIM + .25, LIM - .25); p.x = lim(p.x, -X + .3, X - .3); if (this.est !== 'jogo') return;
    /* a área de giz: quem ataca não entra; quem defende só entra para buscar a bola */
    for (const s of [-1, 1]) { const dx = p.x - s * X, d = hip(dx, p.z), raio = AREA + .3; if (d >= raio) continue; const b = this.b; if (this.sent(p) !== s && (this.dono === p || (!this.dono && hip(b.x - s * X, b.z) < raio + .3))) continue; const k = raio / (d || 1); p.x = s * X + (d ? dx * k : -s * raio); p.z *= k; } }
  /* correr gasta fôlego. Quem zera só volta a correr depois de respirar um pouco */
  cansa(p, corre, dt) { const k = this.gente(p) ? 1 : FOLEGO.poupa; if (corre && !p.cansado) p.fol -= dt / (FOLEGO.dura * p.d.folego) * k; else p.fol += dt / FOLEGO.enche; p.fol = lim(p.fol, 0, 1); if (p.fol <= 0) p.cansado = true; else if (p.fol > FOLEGO.volta) p.cansado = false; }
  vel(p, corre) { const n = this.niv(p), h = this.gente(p); let v = corre && !p.cansado ? CORRE : ANDA; if (p.turbo > 0) v = CORRE * 1.22; return v * p.d.vel * (h ? 1 : n.vel) * (this.dono === p ? h ? .9 : .84 : 1); }
  juntos() { for (let i = 0; i < this.js.length; i++) for (let j = i + 1; j < this.js.length; j++) { const a = this.js[i], b = this.js[j]; if (a.fant > 0 || b.fant > 0) continue; const d = dist(a, b); if (d < .56 && d > 1e-4) { const k = (.56 - d) / 2 / d, x = (a.x - b.x) * k, z = (a.z - b.z) * k; a.x += x; a.z += z; b.x -= x; b.z -= z; this.cerca(a); this.cerca(b); } } }

  /* ---- bola ---- */
  solta(p, vx, vy, vz, sem = .28) { const b = this.b; this.dono = null; Object.assign(b, { vx, vy, vz }); b.y = Math.max(b.y, chaoEm(b.z) + R); p.sem = sem; p.carga = -1; }
  bola(dt) {
    const b = this.b, p = this.dono;
    if (p) { /* colada no pé, com toquinhos */
      const v = hip(p.vx, p.vz), f = .4 + (v > .5 ? .2 * Math.abs(Math.sin(this.relogio * 7.5)) : 0), fx = Math.sin(p.r), fz = Math.cos(p.r); let lx = 0, fr = f, k = 1 - Math.exp(-20 * dt); const m = p.mov;
      if (m?.tipo === 'elastico') { const t = m.t / m.dur; lx = m.lado * (t < .42 ? t / .42 * .5 : .5 - (t - .42) / .58 * 1.15); k = 1 - Math.exp(-34 * dt); } else if (m?.tipo === 'pedalada') fr = .38;
      const tx = p.x + fx * fr + fz * lx, tz = p.z + fz * fr - fx * lx; b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.vx = p.vx; b.vz = p.vz; b.vy = 0; b.y += (chaoEm(b.z) + R - b.y) * k;
      b.x = lim(b.x, -X + R, X - R); b.z = lim(b.z, -LIM + R, LIM - R);
      return;
    }
    const n = Math.max(1, Math.ceil(hip(b.vx, b.vy, b.vz) * dt / .08)); for (let i = 0; i < n; i++) this.pedaco(dt / n);
  }
  pedaco(dt) {
    const b = this.b, ax = b.x, az = b.z; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const viva = this.est === 'jogo';
    /* a quina da calçada: bola baixa bate e volta, bola no canto sobe */
    const q = MEIA - R; if (Math.abs(az) <= q && Math.abs(b.z) > q && b.y < CALC + R) { const s = Math.sign(b.z), f = Math.abs(b.vz); if (b.y < CALC + R * .75) { b.z = s * q; b.vz *= -.8; if (f > 6) b.vy += f * .1; if (f > 1.2) this.ev('quina', { f, x: b.x, z: s * MEIA }); } else { b.y = CALC + R; b.vy = Math.max(b.vy, f * .22); if (f > 2) this.ev('quina', { f, x: b.x, z: s * MEIA }); } }
    if (Math.abs(b.z) > LIM - R && b.y < 3) { b.z = Math.sign(b.z) * (LIM - R); b.vz *= -.55; }
    const c = chaoEm(b.z) + R; if (b.y < c) { b.y = c; if (b.vy < -1.4) { this.ev('quica', { f: -b.vy, x: b.x }); b.vy *= -.58; b.vx *= .9; b.vz *= .9; } else b.vy = 0; } if (b.y <= c + .01) { const v = hip(b.vx, b.vz), nv = Math.max(0, v - (1.3 + v * .42) * dt); if (v > 1e-4) { b.vx *= nv / v; b.vz *= nv / v; } }
    if (Math.abs(b.x) > X) { const s = Math.sign(b.x);
      if (Math.abs(ax) <= X && viva) { const lz = Math.abs(b.z), dentro = lz < GOL - R * .5 && b.y < ALT - R * .4, ferro = lz < GOL + R && b.y < ALT + R;
        if (dentro) { this.marcou(s); return; } if (ferro) { b.x = s * (X - .01); b.vx *= -.55; if (lz > GOL - R * .5) b.vz += Math.sign(b.z) * acaso(-2.5, 1.5); else b.vy = acaso(0, 3); this.ev('trave', { x: b.x, z: b.z }); return; }
        this.lado = s; this.muda('fora', 1.15); this.ev('fora', { s, chute: !!this.ultimo && Math.abs(b.vx) > 5, z: b.z, y: b.y }); }
      else if (this.est === 'gol') { if (Math.abs(b.x) > X + .62) { b.x = s * (X + .62); b.vx *= -.1; } if (Math.abs(b.z) > GOL - R) { b.z = Math.sign(b.z) * (GOL - R); b.vz *= -.1; } b.vx *= .96; b.vz *= .96; if (b.y > ALT - R) { b.y = ALT - R; b.vy = 0; } }
      if (Math.abs(b.x) > X + 3) { b.x = s * (X + 3); b.vx *= -.3; } }
    else if (this.est === 'gol' && Math.abs(ax) > X) { b.x = ax; b.vx = 0; }
  }
  marcou(s) { const time = this.sent(0) === s ? 0 : 1; this.quemFez = time; this.gols[time]++; const u = this.ultimo, contra = !!u && u.p.time !== time; this.b.vx *= .45; this.b.vz *= .3; this.muda('gol', u?.tipo === 'bicicleta' ? 4 : 3); this.ev('gol', { time, p: u?.p, tipo: u?.tipo, contra, dist: u?.d || 0 }); }
  tiroDeMeta() { if (this.treino) return this.saida(0); const s = this.lado, time = this.sent(0) === s ? 1 : 0, p = this.perto(this.js.filter(q => q.time === time), { x: s * X, z: 0 }); Object.assign(p, { x: s * (X - 1.1), z: lim(this.b.z, -1.6, 1.6), vx: 0, vz: 0, r: s > 0 ? -Math.PI / 2 : Math.PI / 2, stun: 0, mov: null, prot: 1.3 }); for (const q of this.rivais(p)) if (dist(q, p) < 4) { q.x = p.x - s * 4; } this.b.x = p.x - s * .4; this.b.z = p.z; this.b.y = R; this.pega(p); this.muda('jogo', 0); }
  em(t) { const b = this.b; return { x: b.x + b.vx * t, y: b.y + b.vy * t - G * t * t / 2, z: b.z + b.vz * t }; }
  cai(h) { const b = this.b, d = b.vy * b.vy + 2 * G * (b.y - h); return d < 0 ? 0 : (b.vy + Math.sqrt(d)) / G; }
  destino() { const b = this.b; if (this.noAr()) { const q = this.em(Math.min(1.4, this.cai(.5))); q.x = lim(q.x, -X, X); q.z = lim(q.z, -LIM, LIM); return q; } const q = { x: b.x + b.vx * .28, z: b.z + b.vz * .28 }; if (Math.abs(b.z) < MEIA) q.z = lim(q.z, -MEIA + .2, MEIA - .2); q.x = lim(q.x, -X, X); return q; }

  /* quem fica com a bola solta */
  disputa() {
    const b = this.b; if (this.dono) return; const alt = b.y - chaoEm(b.z), v = hip(b.vx, b.vz);
    for (const p of [...this.js].sort((a, c) => dist(a, b) - dist(c, b))) {
      if (p.sem > 0 || p.stun > 0 || ['bicicleta', 'voleio'].includes(p.mov?.tipo) || (this.reserva && this.reserva.p !== p && this.reserva.alvo === p)) continue; if (dist(p, b) > .52) return; if (alt > 1.65) continue;
      const u = this.ultimo, chute = u && u.p.time !== p.time && v > 11.5 && u.tipo !== 'passe';
      if (chute) { b.vx *= -acaso(.15, .45); b.vz = b.vz * .4 + acaso(-3, 3); b.vy = acaso(1, 4); p.sem = .35; this.ultimo = null; this.ev('bloqueio', { p }); return; }
      if (p.armado > 0 && alt > .55) continue;
      if (alt > .95) { if (b.vy > 1) continue; b.vx *= .2; b.vz *= .2; b.vy = -.5; p.sem = .12; this.reserva = { p, t: .6, tipo: this.reserva?.p === p ? this.reserva.tipo : '' }; this.ev('mata', { p }); return; }
      return this.pega(p);
    }
  }
  pega(p) {
    const r = this.reserva, antes = this.ultimo; this.dono = p; this.reserva = null; p.auto = 0; p.ia.t = Math.min(p.ia.t, .15); p.ia.t = Math.max(p.ia.t, .12); p.ia.pede = 0; if (antes?.p.time !== p.time && this.par(p)) this.par(p).ia.sobe = rnd() < .45;
    if (r?.p === p && r.tipo) { this.conta(p, r.tipo); p.turbo = .5; p.prot = Math.max(p.prot, .45); }
    if (this.humano && !this.online) { if (p.time === 0) this.foca(p); else if (!antes || antes.p.time === 0 || this.ativo.stun > 0) this.foca(this.perto(this.js.filter(q => q.time === 0), this.b)); }
    this.ultimo = null; if (p.armado > 0) { p.armado = 0; this.chuta(p, this.gente(p) ? this.ctlDe(p).z : acaso(-1, 1), .62, 'primeira'); } this.ev('toque', { p });
  }
  conta(p, tipo) { this.stats[p.time][tipo]++; this.ev('drible', { p, tipo }); }

  /* ---- chute, passe e bote ---- */
  chuta(p, mz, forca, tipo = 'chute') {
    const raso = this.gente(p) && !!this.ctlDe(p).rasteiro, s = this.sent(p), b = this.b, gx = s * X, d = Math.max(.6, hip(gx - b.x, b.z)), lx = Math.max(.6, Math.abs(gx - b.x)), n = this.niv(p), h = this.gente(p), aereo = tipo === 'bicicleta' || tipo === 'voleio';
    const vel = (10.5 + 9 * forca) * p.d.chute, aperto = this.rivais(p).some(q => dist(q, p) < 1.2) ? 1.25 : 1, erro = (.2 + .13 * d) * (1.7 - p.d.mira) * aperto * (h ? 1 : n.erro) * (aereo ? 1.5 - p.d.alto * .7 : 1) * (.75 + forca * .5);
    const tz = lim(mz, -1, 1) * GOL * .7 + sino() * erro * 2.7, dz = tz - b.z, D = hip(lx, dz), T = D / vel; let ho = .2 + .62 * forca * forca + Math.max(0, forca - .82) * 3.2 + sino() * erro * .35; if (aereo) ho = .5 + sino() * erro * .5; if (raso) ho = R;
    let vy = (Math.max(.15, ho) - b.y + G * T * T / 2) / T; if (!aereo) vy = forca < .3 ? .5 : Math.min(vy, 6); if (raso && !aereo) vy = 0; this.solta(p, s * lx / T, vy, dz / T, .35); this.ultimo = { p, tipo, d }; this.stats[p.time].chutes++; if (tipo === 'bicicleta') this.stats[p.time].bicicleta++;
    if (tipo !== 'bicicleta') p.r = Math.atan2(s * lx, dz); if (!aereo) p.mov = { tipo: 'chute', t: 0, dur: .36 }; this.t = 0; this.ev('chute', { p, forca, tipo, raso });
  }
  passa(p) {
    if (!this.par(p)) return this.ev('aviso', 'Sozinho não tem para quem passar'); const m = this.par(p), b = this.b, d = dist(m, b), f = Math.min(.45, d * .05), a = { x: lim(m.x + m.vx * f, -X + .8, X - .8), z: lim(m.z + m.vz * f, -MEIA + .4, MEIA - .4) }, D = hip(a.x - b.x, a.z - b.z) || 1, alto = this.rivais(p).some(q => naLinha(q, b, a) < .75 && dist(q, b) < D - .3);
    if (alto) { const T = .62 + D * .045; this.solta(p, (a.x - b.x) / T, G * T / 2, (a.z - b.z) / T); } else { const v = Math.min(13, 6.6 + D * .62); this.solta(p, (a.x - b.x) / D * v, .4, (a.z - b.z) / D * v); }
    this.ultimo = { p, tipo: 'passe' }; p.r = Math.atan2(a.x - b.x, a.z - b.z); p.mov = { tipo: 'chute', t: 0, dur: .28 }; if (this.online) { if (this.gente(m)) m.auto = 1.3; } else if (this.humano && p.time === 0) { this.foca(m); m.auto = 1.3; } this.ev('passe', { p, alto });
  }
  bote(p) { if (p.cdB > 0 || p.stun > 0 || p.mov) return; p.cdB = .85; p.mov = { tipo: 'bote', t: 0, dur: .4 }; this.ev('bote', { p }); }

  /* ---- dribles ---- */
  marcador(p, dir, max = 3) { return this.rivais(p).filter(q => q.stun <= 0 && dist(p, q) < max && (dist(p, q) < 1.1 || Math.abs(giro(dir, Math.atan2(q.x - p.x, q.z - p.z))) < 1.15)).sort((a, b) => dist(a, p) - dist(b, p))[0]; }
  engana(p, q, tipo) { if (!q) return false; let c = .56 + (p.d.dribles[tipo] || 0) + (q.mov?.tipo === 'bote' ? .3 : 0) - (p.repete === tipo ? .16 : 0); if (this.online) {} else if (q.time === 1) c -= this.n.leitura; else if (p.time === 1) c += this.n.leitura - .1; p.repete = tipo; return rnd() < c; }
  derruba(q, t, chance = 0) { q.stun = t; q.mov = null; q.cdB = t + .4; q.caiu = rnd() < chance; if (q.caiu) q.stun += .45; this.ev('enganou', { p: q }); }
  /* devolve '' se saiu, ou o motivo de não ter saído */
  dribla(p, tipo, dx = 0, dz = 0) {
    if (this.dono !== p || p.mov || p.stun > 0 || p.cd > 0 || this.est !== 'jogo') return 'espera'; const b = this.b, s = this.sent(p), dir = dx || dz ? Math.atan2(dx, dz) : p.r, q = this.marcador(p, dir);
    if (tipo === 'pedalada' || tipo === 'elastico') { const el = tipo === 'elastico', ok = this.engana(p, q, tipo); let lado = rnd() < .5 ? 1 : -1; if (el) { const l = z => p.z - Math.sin(p.r) * z; lado = Math.abs(l(1)) > Math.abs(l(-1)) ? 1 : -1; if (Math.abs(p.z) < 1.5) lado = rnd() < .5 ? 1 : -1; } p.mov = { tipo, t: 0, dur: el ? .44 : .66, q, ok, lado }; p.prot = p.mov.dur + (ok ? .45 : 0); p.cd = p.mov.dur + .18; p.carga = -1; this.ev('comeco', { p, tipo }); return ''; }
    if (tipo === 'caneta') { if (!q && this.treino) { /* treino: sem ninguém na frente, ele só empurra e busca */ p.cd = .7; p.mov = { tipo: 'chute', t: 0, dur: .22 }; const T = .5; this.solta(p, (lim(p.x + Math.sin(dir) * 3, -X + .7, X - .7) - b.x) / T, 0, (lim(p.z + Math.cos(dir) * 3, -MEIA + .5, MEIA - .5) - b.z) / T, .3); p.auto = p.turbo = .95; this.reserva = { p, t: 1.2, tipo: '' }; this.ev('comeco', { p, tipo }); return ''; }
      if (!q || dist(p, q) > 2.6) return 'Caneta só com o marcador na sua frente'; const D = dist(p, q), ux = (q.x - b.x), uz = (q.z - b.z), m = hip(ux, uz) || 1; p.cd = .7; p.mov = { tipo: 'chute', t: 0, dur: .22 }; if (!this.engana(p, q, tipo)) { this.ev('falhou', { p, tipo }); this.solta(p, ux / m * 5, 0, uz / m * 5, .5); return ''; }
      let fx = q.x + ux / m * 1.5, fz = lim(q.z + uz / m * 1.5, -MEIA + .5, MEIA - .5); const T = .5; this.solta(p, (lim(fx, -X + .7, X - .7) - b.x) / T, 0, (fz - b.z) / T, .3); p.fant = .95; p.auto = .95; p.turbo = .95; this.reserva = { p, alvo: q, t: 1.2, tipo }; this.derruba(q, .85); this.ev('comeco', { p, tipo }); return ''; }
    if (tipo === 'lencol') { p.cd = .8; p.mov = { tipo: 'cavada', t: 0, dur: .3 }; const D = q ? dist(p, q) + 1.35 : 1.15, T = q ? 1.02 : 1.16, fx = Math.sin(q ? Math.atan2(q.x - p.x, q.z - p.z) : dir), fz = Math.cos(q ? Math.atan2(q.x - p.x, q.z - p.z) : dir);
      if (q && !this.engana(p, q, tipo)) { this.ev('falhou', { p, tipo }); this.solta(p, fx * 3, 4, fz * 3, .6); return ''; }
      const tx = lim(p.x + fx * D, -X + .6, X - .6), tz = lim(p.z + fz * D, -MEIA + .4, MEIA - .4); this.solta(p, (tx - b.x) / T, G * T / 2, (tz - b.z) / T, .5); p.fant = 1.1; p.auto = 1.4; p.turbo = q ? .9 : 0; this.reserva = { p, alvo: q, t: 1.6, tipo: q ? tipo : '' }; if (q) this.derruba(q, 1); this.ev('comeco', { p, tipo, q }); return ''; }
    if (tipo === 'tabela') { const lado = Math.abs(p.z) > .8 ? Math.sign(p.z) : Math.sign(dz) || 1, L = MEIA - R - lado * b.z; if (lado * b.z > MEIA - R || L > 2.9) return 'Chegue mais perto da calçada'; p.cd = .7; p.mov = { tipo: 'chute', t: 0, dur: .24 };
      const sx = Math.abs(dx) > .3 ? Math.sign(dx) : s, ok = !q || this.engana(p, q, tipo), D = Math.max(3, q ? dist(p, q) + 1.9 : 0), fx = lim(b.x + sx * D, -X + .7, X - .7), l = Math.max(.3, L), volta = Math.max(.9, l * .9), T = .3 + D * .1, t1 = T / (1 + volta / (.8 * l));
      this.solta(p, (fx - b.x) / T * 1.16, 0, lado * l / t1 * 1.08, .3); p.fant = .9; p.auto = 1.1; p.turbo = .95; this.reserva = { p, alvo: ok ? q : null, t: 1.3, tipo }; if (ok && q) this.derruba(q, .7); this.ev('comeco', { p, tipo }); return ''; }
    return '';
  }

  /* o que acontece durante cada golpe */
  golpe(p, dt) {
    const m = p.mov, b = this.b; m.t += dt;
    if (m.tipo === 'bote') { const q = this.dono; if (q && q.time !== p.time && !m.feito && m.t > .08 && dist(p, b) < .66) { m.feito = true; if (q.prot > 0) { this.derruba(p, .8, .3); } else { const h = this.gente(p), n = this.niv(p); if (rnd() < (h ? .74 : n.bote) - q.d.corpo * .16) { q.stun = .35; q.sem = .5; q.mov = null; this.ev('roubou', { p, q }); this.ultimo = null; this.dono = null; if (rnd() < .78) this.pega(p); else { b.vx = p.vx * .8 + acaso(-3, 3); b.vz = p.vz * .5 + acaso(-3, 3); b.vy = 1; p.sem = .1; } } else p.stun = .5; } } }
    if (m.tipo === 'pedalada' || m.tipo === 'elastico') if (m.t >= m.dur) { if (this.treino) { this.conta(p, m.tipo); } else if (m.ok && m.q) { this.derruba(m.q, m.tipo === 'elastico' ? .95 : .75, m.tipo === 'elastico' ? .35 : .12); this.conta(p, m.tipo); p.fant = .5; } p.turbo = m.tipo === 'elastico' ? .5 : .75; }
    if ((m.tipo === 'bicicleta' || m.tipo === 'voleio') && !m.feito) { p.x += (m.px - p.x) * Math.min(1, dt * 9); p.z += (m.pz - p.z) * Math.min(1, dt * 9); if (m.t >= m.contato) { m.feito = true; if (!this.dono && hip(b.x - p.x, b.z - p.z) < 1.25 && b.y > .4 && b.y < 2.7) { this.chuta(p, this.gente(p) ? this.ctlDe(p).z : acaso(-1, 1), m.tipo === 'bicicleta' ? .8 : .7, m.tipo); this.reserva = null; } } }
    if (m.t >= m.dur) p.mov = null;
  }
  /* bola no alto + chute = bicicleta (ou voleio, se vier mais baixa) */
  aereo(p) { if (p.armado <= 0 || this.dono || p.mov || p.stun > 0 || p.sem > .3) return; const t = .27, q = this.em(t), y = q.y - chaoEm(q.z); if (this.b.vy > 1.5 || y < .6 || y > 1.95 || hip(q.x - p.x, q.z - p.z) > 1) return; const tipo = y > .95 ? 'bicicleta' : 'voleio', s = this.sent(p); p.armado = 0; p.auto = 0; p.sem = .3; p.mov = { tipo, t: 0, dur: tipo === 'bicicleta' ? 1.05 : .5, contato: t, px: q.x - s * -.15, pz: q.z }; p.r = tipo === 'bicicleta' ? -s * Math.PI / 2 : s * Math.PI / 2; p.vx = p.vz = 0; this.ev(tipo, { p }); }

  /* ================= VOCÊ ================= */
  comanda(p, dt) {
    const c = this.ctlDe(p), tem = this.dono === p, m = hip(c.x, c.z), nossa = this.dono?.time === p.time, segurou = this.online ? p.segurou : this.segurou; p.segurou = this.segurou = c.chute; let dx = c.x, dz = c.z, corre = c.corre;
    if (c.drible) { const r = this.dribla(p, c.drible, c.x, c.z); if (r && r !== 'espera') this.ev('aviso', r); }
    if (c.passe) { if (tem && !p.mov) this.passa(p); else if (!nossa) this.troca(); else if (this.solo && this.dono === this.par(p)) { this.dono.ia.pede = 1; this.dono.ia.t = Math.min(this.dono.ia.t, .1); this.ev('pediu', { p }); } }
    if (c.troca && !nossa) this.troca(); if (!this.online && p !== this.ativo) return this.anda(p, 0, 0, 0, dt);
    if (tem) { if (c.chute && !segurou) p.carga = 0; if (p.carga >= 0) { p.carga = Math.min(1, p.carga + dt / .75); if (!c.chute) { const f = p.carga; p.carga = -1; if (!p.mov || p.mov.tipo === 'pedalada') { p.mov = null; this.chuta(p, c.z, f); } } } }
    else { p.carga = -1; if (c.chute && !segurou) { if (!this.dono && (this.ultimo?.p.time === p.time || this.reserva?.p === p || this.noAr()) && dist(p, this.b) < 9) { p.armado = 1.5; this.ev('armou', { p }); } else if (!nossa) this.bote(p); } }
    /* recebendo passe, buscando o próprio drible ou armando a bicicleta, ele vai sozinho para a bola */
    if (!this.dono && (p.armado > 0 && this.noAr() || p.auto > 0 && (this.reserva?.p === p || m < .3))) { const alto = p.armado > 0, t = alto ? this.cai(1.35) : 0, a = alto && t > 0 ? this.em(t) : this.destino(); dx = a.x - p.x; dz = a.z - p.z; corre = true; if (hip(dx, dz) < .12) dx = dz = 0; }
    if (this.dono && !nossa && !p.mov && m < .1) { dx = dz = 0; }
    this.cansa(p, c.corre && corre && hip(dx, dz) > .1 && p.turbo <= 0, dt);
    this.anda(p, dx, dz, this.vel(p, corre) * (m > .1 && m < .55 ? .6 : 1), dt);
  }
  troca() { if (this.solo || !this.par(this.ativo)) return; this.ativo = this.par(this.ativo); this.carga = -1; this.ev('trocou'); }
  anda(p, dx, dz, v, dt) {
    const t = p.mov?.tipo; if (t === 'bicicleta' || t === 'voleio') { p.vx *= .8; p.vz *= .8; p.y += (chaoEm(p.z) - p.y) * .3; return; }
    if (t === 'bote') { const a = this.b; dx = a.x - p.x; dz = a.z - p.z; v = hip(dx, dz) < .3 ? 1 : 6.6; } else if (t === 'pedalada') v *= .5; else if (t === 'elastico') { const l = p.mov.t / p.mov.dur > .42 ? -p.mov.lado : 0; dx = Math.sin(p.r) * .8 + Math.cos(p.r) * l; dz = Math.cos(p.r) * .8 - Math.sin(p.r) * l; return this.mover(p, dx, dz, 3.6, dt, p.r); } else if (t === 'cavada') v *= .7;
    this.mover(p, dx, dz, v, dt, v < .1 || hip(dx, dz) < .05 ? this.dono !== p && p.stun <= 0 ? Math.atan2(this.b.x - p.x, this.b.z - p.z) : undefined : undefined);
  }

  /* ================= A CABEÇA DA MÁQUINA ================= */
  pensa(p, dt) {
    const n = this.niv(p), d = this.dono, b = this.b, i = p.ia, s = this.sent(p); let a, corre = true; if (p.stun > 0) return this.mover(p, 0, 0, 0, dt); i.t = Math.max(-1, i.t - dt); i.bt = Math.max(-1, i.bt - dt);
    if (d === p) { this.comBola(p, n); this.cansa(p, p.turbo <= 0, dt); return this.anda(p, i.dx, i.dz, this.vel(p, true), dt); }
    if (!d) { const m = this.par(p), alvo = this.destino(), minha = this.reserva?.p === p || (this.reserva?.p !== m && dist(p, alvo) < dist(m, alvo) + (m && this.gente(m) ? this.solo ? .1 : -.8 : 0));
      if (minha) { a = alvo; if (this.noAr() && p.armado <= 0 && b.vy < 3 && Math.abs(s * X - alvo.x) < 7.5 && !i.pensou) { i.pensou = true; if (rnd() < .25 + p.d.alto * .5) p.armado = 1.2; } if (p.armado > 0 && this.noAr()) a = this.em(this.cai(1.35)); } else a = this.ultimo && this.ultimo.p.time === p.time ? this.apoio(p, m, s) : this.cobre(p, s); }
    else { i.pensou = false; if (d.time === p.time) a = this.apoio(p, d, s); else { const m = this.par(p), eu = m && this.gente(m) ? dist(p, b) < dist(m, b) - (this.solo ? 0 : 1) || dist(p, b) < 1.6 : dist(p, b) < dist(m, b) + (i.marca ? .8 : -.8); i.marca = eu;
      if (eu) { const gx = -s * X, k = hip(gx - b.x, b.z) || 1, da = dist(p, b), ap = da < 1.3 ? .35 : .9; a = { x: b.x + (gx - b.x) / k * ap, z: b.z - b.z / k * ap }; if (da < 1.15 && i.bt <= 0) { i.bt = acaso(.5, 1.5) * (n.reage + .55); if (d.prot <= 0 || rnd() > n.leitura + .35) this.bote(p); } } else a = this.cobre(p, s); } }
    const dx = a.x - p.x, dz = a.z - p.z, D = hip(dx, dz); corre = D > 1.5 || !d; this.cansa(p, corre && D > .15 && p.turbo <= 0, dt); this.anda(p, dx, dz, D < .15 ? 0 : this.vel(p, corre) * Math.min(1, .35 + D), dt);
  }
  apoio(p, d, s) { if (!this.gente(d) && !p.ia.sobe) return { x: lim(d.x - s * 3.2, -X + 2.6, X - 2.6), z: -d.z * .45 }; const falta = s * X - d.x; let x = Math.abs(falta) < 6 ? s * (X - 2.7) : d.x + s * 3.8; if (this.rivais(p).every(q => (q.x - d.x) * s > 0) && Math.abs(falta) > 8) x = d.x + s * 2; const z = (d.z > 0 ? -1 : 1) * (2.1 + Math.sin(this.relogio * .9 + p.i) * .7); return { x: lim(x, -X + 1.5, X - 1.5), z }; }
  cobre(p, s) { const g = -s * X, b = this.b, perto = Math.abs(b.x - g) < 7, da = Math.max(1, Math.abs(b.x - g)), k = AREA + (perto ? .45 : 1.5); return { x: g + s * k, z: lim(b.z * k / da, -.9, .9) }; }
  comBola(p, n) {
    const i = p.ia, b = this.b, s = this.sent(p), D = Math.abs(s * X - p.x), gol = { x: s * X, z: 0 }, rv = this.rivais(p), q = this.perto(rv, p), dq = q ? dist(p, q) : 99, m = this.par(p); if (p.mov) return;
    if (i.pede > 0 && i.t <= 0) { i.pede = 0; return this.passa(p); }
    if (i.t <= 0) { i.t = n.reage * acaso(.7, 1.3); const vaos = [-.8, -.4, 0, .4, .8].map(z => ({ z, v: Math.min(...rv.map(r => (r.x - p.x) * s > 0 ? naLinha(r, b, { x: gol.x, z: z * GOL }) : 9)) })).sort((a, c) => c.v - a.v), livre = vaos[0].v > .5, rx = rnd();
      if (Math.abs(p.z) < 3.9 && Math.abs(p.z) < Math.max(1.6, D * .8) && ((D < 4 && rx < (livre ? .42 : .08)) || (D < 6.5 && livre && rx < .2) || (D < 10 && livre && rx < .05))) return this.chuta(p, vaos[0].z, lim(.25 + D * .055 + acaso(-.1, .12), .2, .84));
      const frente = this.marcador(p, s > 0 ? Math.PI / 2 : -Math.PI / 2, 2.5), passe = rv.every(r => naLinha(r, b, m) > .7) && dist(m, p) > 2;
      if (frente && rnd() < n.dribla) { const op = Object.entries(p.d.gosta).filter(([t]) => t !== 'tabela' || Math.abs(p.z) > 1.6); let r = rnd() * op.reduce((a, o) => a + o[1], 0); for (const [t, w] of op) if ((r -= w) <= 0) { this.dribla(p, t, s, 0); return; } }
      if ((dq < 1.9 && passe && rx < .5) || (passe && (m.x - p.x) * s > 2 && rx < .16) || (dq < 1.3 && rx < .25)) return this.passa(p);
      let dx = s * 1.2, dz = -p.z * .16; for (const r of rv) { const e = dist(r, p); if (e < 3.4 && (r.x - p.x) * s > -.6) { const l = Math.sign(p.z - r.z) || (rnd() < .5 ? 1 : -1); dz += l * (3.6 - e) * .55; if (e < 1.3) dx *= .5; } } if (Math.abs(p.z) > 3.2) dz = -Math.sign(p.z) * Math.abs(dz) * .7; if (D < 3) dz -= p.z * .5; i.dx = dx; i.dz = dz; }
  }
}
