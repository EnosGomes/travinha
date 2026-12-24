/* JUIZ: o vira-lata caramelo da rua, em pé, de uniforme e com apito.
   Corre pela calçada de lá acompanhando a bola. */
import * as THREE from 'three';
import { Boneco } from './boneco.js';
import { gorro } from './craques.js';
const PELO = '#c98a45', CLARO = '#e8bd84', ESCURO = '#8a5a2c', PRETO = '#1d1a22';
const ESF = new THREE.IcosahedronGeometry(1, 3), CAP = new THREE.CapsuleGeometry(1, 1, 4, 10), CX = new THREE.BoxGeometry(1, 1, 1), ARO = new THREE.TorusGeometry(1, .09, 6, 20);
const peca = (pai, geo, cor, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); m.castShadow = true; pai.add(m); return m; };
export class Juiz {
  constructor(cena) {
    const b = this.b = new Boneco({ pele: PELO, cabelo: PELO, camisa: PRETO, short: PRETO, faixa: '#ffd23f', estilo: 'liso' }), c = b.cab; cena.add(b.g);
    /* focinho por cima do rosto de criança, orelhas caídas e rabo */
    peca(c, ESF, CLARO, 0, .12, .25, .125, .095, .15); peca(c, ESF, PRETO, 0, .175, .385, .045, .035, .032); peca(c, ESF, '#e2707a', .02, .055, .33, .04, .022, .06);
    for (const s of [-1, 1]) peca(c, ESF, ESCURO, s * .265, .27, -.02, .075, .19, .115, 0, s * .32);
    this.rabo = new THREE.Group(); this.rabo.position.set(0, .06, -.15); b.q.add(this.rabo); peca(this.rabo, CAP, PELO, 0, .13, -.09, .035, .15, .035, -.55);
    for (const p of b.pe) p.j.children[2].visible = false; /* juiz não usa chinelo */
    const cordao = peca(b.q, ARO, '#ffffff', 0, .37, .02, .14, .15, .14, 1.35); cordao.castShadow = false;
    const apito = (pai, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g); peca(g, ESF, '#e34a3a', 0, 0, .05, .05, .055, .055); peca(g, CX, '#e34a3a', 0, .02, -.02, .045, .04, .1); return g; };
    this.peito = apito(b.q, 0, .22, .18); this.boca = apito(c, 0, .09, .42); this.boca.visible = false;
    this.gorro = gorro(c); this.alt = .16; this.fixo = 0; this.t = 0; this.braco = ''; this.rel = 0; b.g.position.set(1.75, .16, -4.75);
  }
  /* no Natal ele põe gorro; na praia apita de cima do cadeirão */
  veste(mapa) { this.gorro.visible = !!mapa.natal; this.fixo = mapa.areia ? -5.75 : 0; this.alt = mapa.areia ? 1.16 : .16; }
  vai(x, z = -5.35) { this.b.g.position.x = x; this.b.g.position.z = z; }
  apita(t, braco) { this.t = t; this.braco = braco; this.tb = braco ? 1.8 : 0; }
  segue(dt, alvo, ox, oz) {
    const b = this.b, p = b.g.position; this.rel += dt; let v = 0;
    if (alvo !== null) { p.z = this.fixo || -5.35; const d = Math.max(-11.3, Math.min(11.3, this.fixo ? 0 : alvo)) - p.x; if (Math.abs(d) > .5 || this.andando) { v = Math.sign(d) * Math.min(6.5, Math.abs(d) * 2.6); this.andando = Math.abs(d) > .12; p.x += v * dt; } }
    p.y = this.alt; b.v = Math.abs(v); const r = Math.abs(v) > 1.6 ? Math.sign(v) * 1.1 : Math.atan2(ox - p.x, oz - p.z); b.g.rotation.y += Math.atan2(Math.sin(r - b.g.rotation.y), Math.cos(r - b.g.rotation.y)) * Math.min(1, dt * 9);
    b.pose = 'pe'; b.anda(dt); this.rabo.rotation.z = Math.sin(this.rel * 11) * .55;
    const sopra = this.t > 0; if (sopra) { this.t -= dt; const [, b1] = b.br; b1.rotation.x = -2.05; b1.rotation.z = -.42; b.cab.scale.setScalar(1 + Math.sin(this.rel * 45) * .025); } else b.cab.scale.setScalar(1);
    if (this.tb > 0) { this.tb -= dt; const [b0] = b.br; if (this.braco === 'gol') { b0.rotation.x = -1.55; b0.rotation.z = -.1; } else { b0.rotation.x = -3; b0.rotation.z = -.15; } }
    this.boca.visible = sopra; this.peito.visible = !sopra;
  }
}
