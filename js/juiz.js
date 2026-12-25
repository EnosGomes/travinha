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
    this.gorro = gorro(c); this.alt = .16; this.fixo = 0; this.f = null; this.t = 0; this.braco = ''; this.rel = 0; b.g.position.set(1.75, .16, -4.75);
  }
  /* no Natal ele põe gorro; na praia apita de cima do cadeirão */
  veste(mapa) { this.gorro.visible = !!mapa.natal; this.fixo = mapa.areia && !mapa.semRede ? -5.75 : 0; this.alt = this.fixo ? 1.16 : mapa.areia ? 0 : .16; this.linha = mapa.juiz || -5.35; }
  vai(x, z = -5.35) { this.b.g.position.x = x; this.b.g.position.z = z; }
  apita(t, braco) { this.t = t; this.braco = braco; this.tb = braco ? 1.8 : 0; }
  segue(dt, alvo, ox, oz) {
    const b = this.b, p = b.g.position; this.rel += dt; let v = 0;
    if (alvo !== null) { p.z = this.fixo || this.linha; const d = Math.max(-11.3, Math.min(11.3, this.fixo ? 0 : alvo)) - p.x; if (Math.abs(d) > .5 || this.andando) { v = Math.sign(d) * Math.min(6.5, Math.abs(d) * 2.6); this.andando = Math.abs(d) > .12; p.x += v * dt; } }
    p.y = this.alt; b.v = Math.abs(v); const r = Math.abs(v) > 1.6 ? Math.sign(v) * 1.1 : Math.atan2(ox - p.x, oz - p.z); b.g.rotation.y += Math.atan2(Math.sin(r - b.g.rotation.y), Math.cos(r - b.g.rotation.y)) * Math.min(1, dt * 9);
    b.pose = 'pe'; b.anda(dt); this.rabo.rotation.z = Math.sin(this.rel * 11) * .55;
    const sopra = this.t > 0; if (sopra) { this.t -= dt; const [, b1] = b.br; b1.rotation.x = -2.05; b1.rotation.z = -.42; b.cab.scale.setScalar(1 + Math.sin(this.rel * 45) * .025); } else b.cab.scale.setScalar(1);
    if (this.tb > 0) { this.tb -= dt; const [b0] = b.br; if (this.braco === 'gol') { b0.rotation.x = -1.55; b0.rotation.z = -.1; } else { b0.rotation.x = -3; b0.rotation.z = -.15; } }
    this.boca.visible = sopra; this.peito.visible = !sopra;
  }
  /* FIM DE JOGO: entra em campo de quatro, pega a bola com a boca, dá uns passos, levanta ali mesmo,
     apita os três sopros e aponta para o centro. rede = no vôlei ele dá a volta para não atravessar a rede */
  comecaFim(bola, chao, rede, apita, acabou) {
    const p = this.b.g.position, lz = this.linha > -6 ? 5.2 : 7.4, z = Math.max(-lz, Math.min(lz, bola.z)); this.t = this.tb = 0; this.f = { e: 'corre', t: 0, bola: new THREE.Vector3(bola.x, bola.y, z), chao, apita, acabou, r: bola.r, rumo: rede && p.x * bola.x < 0 ? [[Math.sign(bola.x) * Math.max(1, Math.abs(bola.x)), Math.min(p.z, -4.9)]] : [] }; const d = Math.hypot(p.x - bola.x, p.z - z); this.f.v = Math.max(5.5, Math.min(11, d / 1.9));
  }
  get ocupado() { return !!this.f; }
  largaFim() { if (!this.f) return; const { acabou } = this.f; this.f = null; this.arruma(); acabou(); }
  arruma() { const b = this.b; b.q.rotation.set(0, 0, 0); b.cab.scale.setScalar(1); this.boca.visible = false; this.peito.visible = true; for (const q of [...b.pe, ...b.br]) { q.rotation.order = 'XYZ'; q.rotation.set(0, 0, 0); } }
  quatro(dt, v, abaixa = 0) { /* corpo deitado para a frente, cabeça erguida, braços virando patas */
    const b = this.b, k = Math.min(1, dt * 14), s = Math.sin(this.rel * (4 + v * 2.6)), c = Math.cos(this.rel * (4 + v * 2.6)), a = v > .2 ? Math.min(.75, .25 + v * .07) : 0, L = (o, e, x) => { o[e] += (x - o[e]) * k; };
    L(b.q.position, 'y', .37 - abaixa * .06 + Math.abs(c) * a * .07); L(b.q.rotation, 'x', 1.58 + abaixa * .2); L(b.cab.rotation, 'x', -1.45 + abaixa * 1.15); L(b.cab.rotation, 'z', 0);
    b.br.forEach((p, i) => { L(p.rotation, 'x', -1.58 + (i ? s : c) * a); L(p.rotation, 'z', 0); }); b.pe.forEach((p, i) => { L(p.rotation, 'x', -2.05 - (i ? s : c) * a); L(p.rotation, 'z', 0); L(p.j.rotation, 'x', .95); }); this.rabo.rotation.z = Math.sin(this.rel * 16) * .7;
  }
  vira(dt, x, z) { const g = this.b.g, r = Math.atan2(x - g.position.x, z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 10); }
  encerra(dt) {
    const f = this.f, b = this.b, p = b.g.position; if (!f) return; this.rel += dt; f.t += dt; const muda = e => { f.e = e; f.t = 0; }; p.y += (f.chao(p.z) - p.y) * Math.min(1, dt * 9); this.boca.visible = f.e === 'apita' && f.t < 3.1; this.peito.visible = !this.boca.visible;
    if (f.e === 'corre') { const [x, z] = f.rumo[0] || [f.bola.x, f.bola.z], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), perto = f.rumo.length ? .4 : .72; this.vira(dt, x, z); if (d < perto) { if (f.rumo.length) f.rumo.shift(); else muda('pega'); } else { const a = Math.min(d - perto + .02, f.v * dt); p.x += dx / d * a; p.z += dz / d * a; } this.quatro(dt, f.v); }
    else if (f.e === 'pega') { this.quatro(dt, 0, Math.sin(Math.min(1, f.t / .55) * Math.PI)); if (f.t > .28) f.boca = true; if (f.t > .6) { const d = Math.hypot(p.x, p.z); f.anda = Math.min(1.7, Math.max(.5, d - 1.6)); muda('leva'); } }
    else if (f.e === 'leva') { const d = Math.hypot(p.x, p.z) || 1, foge = d < 1.7 ? -1 : 1; this.vira(dt, foge > 0 ? 0 : p.x * 3 + .01, foge > 0 ? 0 : p.z * 3 + 1); const a = 1.5 * dt, g = b.g.rotation.y; p.x += Math.sin(g) * a; p.z += Math.cos(g) * a; this.quatro(dt, 1.5); if (f.t > f.anda / 1.5) { f.boca = false; f.solta = new THREE.Vector3(p.x + Math.sin(g) * .62 + Math.cos(g) * .3, 0, p.z + Math.cos(g) * .62 - Math.sin(g) * .3); muda('levanta'); } }
    else { /* de frente para o centro, um pouco aberto para a câmera ver o braço */ const cx = Math.hypot(p.x, p.z) < .5 ? 0 : -p.x, cz = Math.hypot(p.x, p.z) < .5 ? 3 : -p.z, D = Math.hypot(cx, cz), lx = cx / D, lz = cz / D + .55; this.vira(dt, p.x + lx * 3, p.z + lz * 3); f.lado = Math.atan2(cx, cz) - Math.atan2(lx, lz); f.lado = Math.atan2(Math.sin(f.lado), Math.cos(f.lado)); b.v = 0; b.pose = 'pe'; b.anda(dt); this.rabo.rotation.z = Math.sin(this.rel * 9) * .5; const [b0, b1] = b.br;
      f.bola.x += (f.solta.x - f.bola.x) * Math.min(1, dt * 9); f.bola.z += (f.solta.z - f.bola.z) * Math.min(1, dt * 9); f.bola.y = Math.max(f.chao(f.bola.z) + f.r, f.bola.y - 2.6 * dt);
      if (f.e === 'levanta') { if (f.t > .5) { muda('apita'); f.apita(); } } else { const sobe = Math.min(1, f.t / .25); const u = Math.max(0, Math.min(1, (f.t - .95) / .3)); const braco = f.lado < 0 ? b0 : b1, outro = f.lado < 0 ? b1 : b0, sg = f.lado < 0 ? 1 : -1; b1.rotation.set(0, 0, .12); b0.rotation.set(0, 0, -.12); outro.rotation.x = -2.05 * sobe; outro.rotation.z = -.42 * sobe * sg; braco.rotation.order = 'YXZ'; braco.rotation.x = -1.5 * u; braco.rotation.y = f.lado * u; braco.rotation.z = 0; if (f.t < 3.1) b.cab.scale.setScalar(1 + Math.sin(this.rel * 45) * .025); else b.cab.scale.setScalar(1); if (f.t > 4.2) return this.largaFim(); } }
    if (f.boca) { b.g.updateMatrixWorld(true); f.bola.set(0, .06, .5); b.cab.localToWorld(f.bola); }
  }
}
