/* CRAQUES: os seis jogadores da travinha e o jeito de cada um se mexer com a bola.
   vel, chute e mira: 1 é o normal. alto: bola aérea (0 a 1). corpo: segura o bote (0 a 1).
   volei: salto, ataque, saque, defesa, mao (levantamento) e vel no vôlei; 1 é o normal.
   dribles: chance a mais em cada um. gosta: o que a máquina tenta quando joga com ele. */
import * as THREE from 'three';
import { Boneco } from './boneco.js';
const ESF = new THREE.IcosahedronGeometry(1, 2), CX = new THREE.BoxGeometry(1, 1, 1), TORO = new THREE.TorusGeometry(1, .17, 6, 16);
const cola = (pai, geo, cor, x, y, z, sx, sy, sz, brilho = false) => { const m = new THREE.Mesh(geo, brilho ? new THREE.MeshPhongMaterial({ color: cor, specular: '#9fd0ff', shininess: 90 }) : new THREE.MeshLambertMaterial({ color: cor })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; pai.add(m); return m; };
/* gorro de Natal, para a torcida e para o juiz */
export const gorro = (cab, x = 0) => { const g = new THREE.Group(); g.position.set(x, .4, -.03); g.rotation.z = -.12; cab.add(g); const a = cola(g, TORO, '#fffaf0', 0, .02, 0, .225, .225, .3); a.rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) cola(g, ESF, '#d2322b', i * i * .022, .07 + i * .085, 0, .215 - i * .05, .1, .205 - i * .048); cola(g, ESF, '#fffaf0', .25, .36, 0, .065, .065, .065); return g; };
export const CRAQUES = [
  { nome: 'Tuca', pele: '#b97a50', cabelo: '#4a2c1c', estilo: 'cuia', num: 8, dom: 'Joga em todo canto', texto: 'Sobe mais que todo mundo: bicicleta e voleio saem no alvo. Aguenta o tranco no corpo.',
    vel: 1.02, chute: 1.03, mira: 1.02, alto: 1, corpo: .8, folego: 1.2, dribles: { lencol: .12, caneta: .04 }, gosta: { lencol: 3, pedalada: 2, caneta: 2 },
    volei: { salto: 1.1, ataque: 1.04, saque: 1, defesa: 1, mao: 1, vel: 1.01, dom: 'Joga em todo canto', texto: 'Salta mais que a turma toda. Bloqueia, corta e ainda busca bola no fundo.' } },
  { nome: 'Firula', pele: '#e8b48c', cabelo: '#8a4a22', estilo: 'bone', extra: '#ffc93c', num: 17, dom: 'Folgado', texto: 'Lençol e pedalada enganam mais. Leve, mas cai no primeiro tranco.',
    vel: 1.05, chute: .95, mira: .96, alto: .4, corpo: .1, folego: 1, dribles: { lencol: .24, pedalada: .18, elastico: .08 }, gosta: { lencol: 4, pedalada: 4, elastico: 2, caneta: 2 },
    volei: { salto: 1, ataque: .97, saque: 1.03, defesa: 1.03, mao: 1.05, vel: 1.05, dom: 'Folgado', texto: 'Mão leve: o levantamento dele sai redondo, e ele chega em tudo.' } },
  { nome: 'Trovão', pele: '#5f3b28', cabelo: '#18100c', estilo: 'black', num: 99, dom: 'Arranque', texto: 'O mais rápido da rua. Pedala e some na frente, e o chute dele é um foguete.',
    vel: 1.12, chute: 1.12, mira: .98, alto: .3, corpo: .6, folego: .85, dribles: { pedalada: .26 }, gosta: { pedalada: 6, caneta: 1 },
    volei: { salto: 1.05, ataque: 1.12, saque: 1.08, defesa: .94, mao: .95, vel: 1.06, dom: 'Braço de foguete', texto: 'A cortada mais forte da rua. A recepção não é tão boa assim.' } },
  { nome: 'Mola', pele: '#8a5a3c', cabelo: '#2a1a14', estilo: 'coques', num: 21, dom: 'Elástico no pé', texto: 'O elástico quase sempre derruba. Também gosta de dar caneta rindo.',
    vel: 1.01, chute: .98, mira: 1, alto: .5, corpo: .35, folego: 1, dribles: { elastico: .28, caneta: .12, lencol: .06 }, gosta: { elastico: 6, caneta: 3, lencol: 2 },
    volei: { salto: 1.08, ataque: 1, saque: .98, defesa: 1.02, mao: 1, vel: 1.03, dom: 'Mola nos pés', texto: 'Sobe rápido para bloquear e volta para o chão pronto para outra.' } },
  { nome: 'Bico', pele: '#f0c8a4', cabelo: '#c9702e', estilo: 'curto', num: 13, dom: 'Faro de gol', texto: 'Perto do gol, não erra. Caneta curtinha e bico no canto.',
    vel: .99, chute: 1.02, mira: 1.24, alto: .55, corpo: .45, folego: .95, dribles: { caneta: .24 }, gosta: { caneta: 5, pedalada: 1, elastico: 1 },
    volei: { salto: .96, ataque: 1.05, saque: 1.02, defesa: 1.06, mao: 1, vel: 1, dom: 'Peixinho', texto: 'Não desiste de bola nenhuma. Defende o que parecia perdido.' } },
  { nome: 'Régua', pele: '#c98a5e', cabelo: '#3a2218', estilo: 'tranca', num: 5, dom: 'Mede a rua', texto: 'Acerta de longe e faz a conta de cabeça: o drible da vaca dele quase sempre sai.',
    vel: .98, chute: 1.05, mira: 1.16, alto: .35, corpo: .5, folego: 1.1, dribles: { vaca: .26, roleta: .1 }, gosta: { pedalada: 1, caneta: 2, lencol: 1 },
    volei: { salto: .97, ataque: 1, saque: 1.12, defesa: 1, mao: 1.1, vel: .98, dom: 'Mede a rua', texto: 'Saque no cantinho e levantamento na medida, sempre na mesma altura.' } }
];
export const CORES = { vermelho: { nome: 'Vermelho', camisa: '#e0342c', short: '#ffffff', faixa: '#ffd9cf', anel: '#ff4a3a' }, azul: { nome: 'Azul', camisa: '#1f5fd0', short: '#182a57', faixa: '#cfe2ff', anel: '#3f8cff' } };

const numero = n => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.font = '900 50px "Londrina Solid",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(30,15,40,.75)'; g.strokeText(n, 32, 35); g.fillStyle = '#fff'; g.fillText(n, 32, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const suave = t => t * t * (3 - 2 * t), faixa = (t, a, b) => suave(Math.max(0, Math.min(1, (t - a) / (b - a))));

/* um boneco com camisa de time e golpes de bola por cima da corrida */
export class Craque extends Boneco {
  /* roupa: praia = regata, pé descalço; oculos = óculos de sol */
  constructor(d, cor, roupa = {}) {
    super({ ...d, camisa: cor.camisa, short: cor.short, faixa: roupa.praia ? '' : cor.faixa, manga: roupa.praia ? d.pele : '' });
    if (roupa.praia) { for (const p of this.pe) p.j.children[2].visible = false; for (const s of [-1, 1]) { /* ombro de fora e alça da regata */ cola(this.q, ESF, d.pele, s * .155, .375, 0, .075, .085, .105); cola(this.q, ESF, cor.camisa, s * .088, .4, 0, .034, .075, .118); cola(this.q, CX, cor.faixa, s * .178, .13, 0, .02, .24, .06); } cola(this.q, ESF, d.pele, 0, .405, .075, .068, .055, .07); }
    if (roupa.oculos) { for (const s of [-1, 1]) { cola(this.cab, ESF, '#17141d', s * .092, .238, .226, .082, .064, .036, true); cola(this.cab, CX, '#17141d', s * .2, .25, .1, .014, .022, .22); } cola(this.cab, CX, '#17141d', 0, .255, .25, .06, .018, .02); }
    const n = new THREE.Mesh(new THREE.PlaneGeometry(.25, .25), new THREE.MeshBasicMaterial({ map: numero(d.num), transparent: true })); n.position.set(0, .27, -.172); n.rotation.y = Math.PI; this.q.add(n); this.numero = n;
  }
  fora() { this.numero.material.map.dispose(); this.numero.material.dispose(); this.numero.geometry.dispose(); this.g.removeFromParent(); }
  mexe(dt, mov) {
    this.anda(dt); const q = this.q, [p0, p1] = this.pe, [b0, b1] = this.br, k = Math.min(1, dt * 14); q.rotation.z += (0 - q.rotation.z) * k; q.position.x += (0 - q.position.x) * k; for (const p of this.pe) p.rotation.z += (0 - p.rotation.z) * k; if (!mov) return;
    const t = Math.min(1, mov.t / mov.dur), s = Math.sin(t * Math.PI);
    /* vôlei */
    if (mov.tipo === 'manchete') { b0.rotation.x = b1.rotation.x = -.75 - .75 * s; b0.rotation.z = .3; b1.rotation.z = -.3; q.position.y = .5 - .1 * (1 - t); q.rotation.x = .22 * (1 - t); for (const p of this.pe) { p.rotation.x = -.6 * (1 - t); p.j.rotation.x = .9 * (1 - t); } }
    else if (mov.tipo === 'toque') { b0.rotation.x = b1.rotation.x = -2.5 - .4 * s; b0.rotation.z = .22; b1.rotation.z = -.22; q.position.y = .54 + .08 * s; }
    else if (mov.tipo === 'prepara') { b1.rotation.x = -2.6 - .7 * faixa(t, 0, .5); b1.rotation.z = .5; b0.rotation.x = -2.5; b0.rotation.z = -.2; q.rotation.x = -.22; p0.rotation.x = .5; p1.rotation.x = .3; p0.j.rotation.x = 1.3; p1.j.rotation.x = 1; }
    else if (mov.tipo === 'cortada' || mov.tipo === 'saque') { b1.rotation.x = -3.3 + faixa(t, .1, .55) * 2.9; b1.rotation.z = .15; b0.rotation.x = -1.6 + 2 * t; q.rotation.x = -.15 + .5 * faixa(t, .1, .5) * (1 - faixa(t, .7, 1)); q.rotation.y = .35 * s; }
    else if (mov.tipo === 'copinho') { /* saque por baixo: o braço vem de trás e sobe com a mão em concha */ b1.rotation.x = 1.1 - faixa(t, .1, .5) * 3; b1.rotation.z = .05; b0.rotation.x = -.9 * (1 - t); q.rotation.x = .25 * (1 - t); p0.rotation.x = -.45 * (1 - t); p1.rotation.x = .35 * (1 - t); p1.j.rotation.x = .3; }
    else if (mov.tipo === 'bloqueio') { b0.rotation.x = b1.rotation.x = -2.95; b0.rotation.z = -.12; b1.rotation.z = .12; q.rotation.x = .08; }
    else if (mov.tipo === 'peixinho') { const cai = faixa(t, 0, .3), volta = faixa(t, .68, 1), k = cai * (1 - volta); q.position.y = .56 - .36 * k; q.rotation.x = 1.42 * k; this.cab.rotation.x = -.8 * k; b1.rotation.x = -2.75 * k; b0.rotation.x = mov.maos === 1 ? .5 * k : -2.75 * k; /* uma mão só quando a bola está muito longe */ b0.rotation.z = .15 * k; b1.rotation.z = -.15 * k; p0.rotation.x = .2 * k; p1.rotation.x = -.05 * k; p0.j.rotation.x = p1.j.rotation.x = .35 * k; }
    else if (mov.tipo === 'chute') { p1.rotation.x = 1 - faixa(t, 0, .35) * 2.6 + faixa(t, .6, 1) * 1.6; p1.j.rotation.x = .9 * (1 - faixa(t, 0, .3)); q.rotation.x = -.18 * s; b0.rotation.x = -1.1 * s; b1.rotation.x = .8 * s; q.rotation.y = -.35 * s; }
    else if (mov.tipo === 'cavada') { p1.rotation.x = .3 - 1.7 * faixa(t, 0, .6); p1.j.rotation.x = .2; q.rotation.x = -.25 * s; b0.rotation.z = -1.2 * s; b1.rotation.z = 1.2 * s; }
    else if (mov.tipo === 'pedalada') { /* um pé de cada vez desenha um círculo por cima da bola */ const v = t * 3, pe = Math.floor(v) % 2, f = (v % 1) * Math.PI * 2, a = this.pe[pe], o = this.pe[1 - pe], l = pe ? 1 : -1; a.rotation.x = -.75 - Math.sin(f) * .45; a.rotation.z = l * (.15 + Math.cos(f) * -.5); a.j.rotation.x = .55; o.rotation.x = .12; o.j.rotation.x = .3; q.rotation.z = -l * .16; q.rotation.y = l * .3 * Math.sin(f); q.position.y = .5; b0.rotation.z = -.9; b1.rotation.z = .9; }
    else if (mov.tipo === 'elastico') { const f = t < .42 ? t / .42 : 1 - (t - .42) / .58 * 2.1, l = mov.lado; p1.rotation.x = -.65; p1.rotation.z = f * .55 * l; p1.j.rotation.x = .3; q.rotation.z = -f * .3 * l; q.position.x = f * .1 * l; q.position.y = .5; q.rotation.y = f * .4 * l; b0.rotation.z = -1.1; b1.rotation.z = 1.1; }
    else if (mov.tipo === 'roleta') { /* gira o corpo inteiro com a bola presa na sola */ q.rotation.y = faixa(t, 0, 1) * Math.PI * 2 * mov.lado; q.position.y = .53; p1.rotation.x = -.6 * s; p1.j.rotation.x = .5 * s; b0.rotation.z = -1.15 * s; b1.rotation.z = 1.15 * s; }
    else if (mov.tipo === 'carretilha') { /* prende com um pé e sobe a bola com o calcanhar do outro */ q.rotation.x = .3 * s; p1.rotation.x = .9 * faixa(t, .1, .6) * (1 - faixa(t, .8, 1)); p1.j.rotation.x = 1.9 * faixa(t, .15, .6) * (1 - faixa(t, .8, 1)); p0.rotation.x = -.3 * s; b0.rotation.z = -1 * s; b1.rotation.z = 1 * s; }
    /* futevôlei */
    else if (mov.tipo === 'cabeca') { q.position.y = .5 + .14 * s; this.cab.rotation.x = .35 * (1 - t) - .5 * s; q.rotation.x = -.18 * s; b0.rotation.z = -.9 * s; b1.rotation.z = .9 * s; }
    else if (mov.tipo === 'peito') { q.rotation.x = -.45 * s; q.position.y = .53; b0.rotation.x = b1.rotation.x = .7 * s; b0.rotation.z = -.8 * s; b1.rotation.z = .8 * s; }
    else if (mov.tipo === 'coxa') { p1.rotation.x = -1.45 * s; p1.j.rotation.x = 1.5 * s; q.rotation.x = -.12 * s; b0.rotation.z = -.8 * s; b1.rotation.z = .8 * s; }
    else if (mov.tipo === 'chapa') { p1.rotation.x = -.95 * s; p1.rotation.z = .4 * s; p1.j.rotation.x = .25 * s; q.rotation.x = -.2 * s; b0.rotation.z = -.8 * s; b1.rotation.z = .8 * s; }
    else if (mov.tipo === 'cabeceia') { q.rotation.x = -.3 + .75 * faixa(t, .1, .5) * (1 - faixa(t, .7, 1)); this.cab.rotation.x = .5 * faixa(t, .1, .5); b0.rotation.x = b1.rotation.x = -.6; b0.rotation.z = -.8; b1.rotation.z = .8; }
    else if (mov.tipo === 'shark') { /* sola por cima da rede */ p1.rotation.x = -2.75 * faixa(t, 0, .35) * (1 - faixa(t, .65, 1)); p1.j.rotation.x = 0; q.rotation.x = -.55 * s; p0.rotation.x = .4 * s; b0.rotation.z = -1.1 * s; b1.rotation.z = 1.1 * s; }
    else if (mov.tipo === 'bote') { q.position.y = .56 - .24 * s; q.rotation.x = -.45 * s; p1.rotation.x = -1.35 * s; p1.j.rotation.x = 0; p0.rotation.x = .5 * s; p0.j.rotation.x = 1.4 * s; b0.rotation.x = .9 * s; b1.rotation.x = -.7 * s; }
    else if (mov.tipo === 'voleio') { p1.rotation.x = .8 - faixa(t, .1, .55) * 2.7; p1.rotation.z = .5 * s; p1.j.rotation.x = .5 * (1 - t); q.rotation.z = .55 * s; q.position.y = .56 + .2 * s; b0.rotation.z = -1.5 * s; b1.rotation.z = 1.2 * s; }
    else if (mov.tipo === 'bicicleta') { /* sobe de costas, tesoura no ar, cai e levanta */ const sobe = faixa(t, 0, .24), cai = faixa(t, .34, .56), volta = faixa(t, .7, 1); q.position.y = .56 + sobe * .72 - cai * 1.1 + volta * .38; q.rotation.x = -(sobe * 1.75) - cai * .02 + volta * 1.77; const te = faixa(t, .12, .28); p0.rotation.x = -1.6 * faixa(t, 0, .14) + te * 1.5; p1.rotation.x = .5 * (1 - te) - te * 1.75 * (1 - faixa(t, .4, .6)); p0.j.rotation.x = .7; p1.j.rotation.x = 1.1 * (1 - te); b0.rotation.x = b1.rotation.x = .9 * sobe * (1 - volta); b0.rotation.z = -1.2 * sobe * (1 - volta); b1.rotation.z = 1.2 * sobe * (1 - volta); }
  }
}
