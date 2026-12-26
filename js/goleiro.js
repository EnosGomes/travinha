/* GOLEIRO E GOL GRANDE: o desenho dos dois. A cabeça do goleiro mora em partida.js. */
import * as THREE from 'three';
import { Boneco } from './boneco.js';
import { Molde } from './pecas.js';
const ESF = new THREE.IcosahedronGeometry(1, 2), suave = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Goleiro {
  constructor(cena, i, praia) {
    const cor = i ? ['#2f9e57', '#ffe08a'] : ['#f08a24', '#2b1b3d'], b = this.b = new Boneco({ pele: i ? '#8a5a3c' : '#c98a5e', cabelo: i ? '#18100c' : '#3a2218', camisa: cor[0], short: '#2b1b3d', faixa: cor[1], estilo: i ? 'black' : 'cuia', manga: cor[0] }); if (praia) for (const p of b.pe) p.j.children[2].visible = false; cena.add(b.g);
    for (const p of b.br) { const l = new THREE.Mesh(ESF, new THREE.MeshLambertMaterial({ color: '#fffaf0' })); l.position.set(p.children[2].position.x, -.35, 0); l.scale.set(.085, .095, .07); l.castShadow = true; p.add(l); }
  }
  fora() { this.b.g.removeFromParent(); }
  mexe(g, dt) {
    const b = this.b, q = b.q; b.g.position.set(g.x, g.y, g.z); b.g.rotation.y = g.r; b.v = g.mov ? 0 : Math.hypot(g.vx, g.vz); b.pose = 'pe'; b.anda(dt); const [b0, b1] = b.br, [p0, p1] = b.pe, k = Math.min(1, dt * 14); q.rotation.z += (0 - q.rotation.z) * k;
    if (g.chuta > 0) { const s = Math.sin((1 - g.chuta / .5) * Math.PI); p1.rotation.x = -1.5 * s; p1.j.rotation.x = .2; q.rotation.x = -.25 * s; b0.rotation.z = -1 * s; b1.rotation.z = 1 * s; }
    else if (g.mao > 0) { b0.rotation.set(-1.3, 0, .35); b1.rotation.set(-1.3, 0, -.35); }
    else if (g.mov) { /* voo: o corpo deita para o lado da bola. De frente para o campo, o lado dele é o contrário do z */ const t = g.mov.t / g.mov.dur, d = suave(t, 0, .3), l = g.mov.lado * Math.sign(Math.sin(g.r) || 1); b.g.rotation.y = Math.sign(Math.sin(g.r) || 1) * Math.PI / 2; q.rotation.z = l * 1.35 * d; q.rotation.x = 0; q.position.y = .56 - .2 * d; b0.rotation.set(0, 0, -2.8 * d); b1.rotation.set(0, 0, 2.8 * d); p0.rotation.x = -.5 * d; p1.rotation.x = .3 * d; p0.j.rotation.x = p1.j.rotation.x = .5 * d; }
    else if (g.chao > 0) { q.position.y = .3; q.rotation.x = .3; p0.rotation.x = p1.rotation.x = -1.6; p0.j.rotation.x = p1.j.rotation.x = 2; }
    else if (b.v < 1) { /* joelho dobrado, mãos abertas */ q.position.y += (.48 - q.position.y) * k; q.rotation.x += (.22 - q.rotation.x) * k; for (const p of [p0, p1]) { p.rotation.x += (-.55 - p.rotation.x) * k; p.j.rotation.x += (.75 - p.j.rotation.x) * k; } b0.rotation.x += (-.75 - b0.rotation.x) * k; b1.rotation.x += (-.75 - b1.rotation.x) * k; b0.rotation.z = -.6; b1.rotation.z = .6; }
  }
}
/* gol de estádio: trave branca redonda e rede funda, com a malha quadradinha */
export function golGrande({ X, GOL, ALT, fundo }, s) {
  const g = new THREE.Group(), m = new Molde(), r = .06, W = GOL + r, h = ALT + r, f = fundo, topo = f * .45; for (const k of [-1, 1]) { m.cil('#ffffff', 0, h / 2, k * W, r, h, r, 0, 0, 12); m.cil('#c9ccd4', topo, h, k * W, .025, 0, .025); m.caixa('#c9ccd4', topo / 2, h, k * W, topo, .035, .035); m.caixa('#c9ccd4', f / 2, .03, k * W, f, .05, .05); m.cil('#c9ccd4', (topo + f) / 2, h / 2, k * W, .025, Math.hypot(f - topo, h), .025, 0, Math.atan2(f - topo, h), 6); } m.cil('#ffffff', 0, h, 0, r, W * 2 + r * 2, r, Math.PI / 2, 0, 12); m.caixa('#c9ccd4', f, .03, 0, .05, .05, W * 2);
  g.add(m.malha(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const p = [], perfil = [[0, h], [topo, h], [f, 0]], c = [0]; for (let i = 1; i < 3; i++) c.push(c[i - 1] + Math.hypot(perfil[i][0] - perfil[i - 1][0], perfil[i][1] - perfil[i - 1][1])); const em = u => { const d = u * c[2], i = d > c[1] ? 2 : 1, t = (d - c[i - 1]) / (c[i] - c[i - 1]); return [perfil[i - 1][0] + (perfil[i][0] - perfil[i - 1][0]) * t, perfil[i - 1][1] + (perfil[i][1] - perfil[i - 1][1]) * t]; };
  const nz = Math.round(W * 2 / .24), nu = Math.round(c[2] / .24); for (let i = 0; i <= nz; i++) { const z = -W + i / nz * W * 2; for (let j = 0; j < nu; j++) { const a = em(j / nu), b = em((j + 1) / nu); p.push(a[0], a[1], z, b[0], b[1], z); } } for (let j = 0; j <= nu; j++) { const a = em(j / nu); p.push(a[0], a[1], -W, a[0], a[1], W); }
  /* lados */ const largo = y => topo + (f - topo) * (1 - y / h); for (const k of [-W, W]) { for (let y = .24; y < h; y += .24) p.push(0, y, k, largo(y), y, k); for (let x = .24; x < f; x += .24) p.push(x, 0, k, x, x < topo ? h : h * (1 - (x - topo) / (f - topo)), k); }
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 })); g.add(l); g.position.x = s * X; if (s < 0) g.rotation.y = Math.PI; return { g, l, t: 0 };
}
