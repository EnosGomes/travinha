/* ENFEITES: o que se mexe ou brilha em cada mapa. Praia: mar, espuma, birutinha do vento e pegadas.
   Noite Feliz: lâmpadas piscando devagar, janelas acesas, poste e árvore. Rua de dia não tem nada aqui. */
import * as THREE from 'three';
import { flocos } from './neve.js';
const brilho = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();

function natal(g, mapa) {
  const cores = ['#ff5a4a', '#ffd35a', '#5fe08a', '#6fb4ff'], quente = '#ffdf9e', fios = [], lamp = [[], []]; const poe = (x, y, z, c, i) => lamp[i % 2].push([x, y, z, c]);
  /* beiral das casas: colorido */
  for (const [x, w, z, y] of [[-21.5, 9.6, -6.02, 3], [-10, 8, -6.5, 3.02], [9, 8, -6.5, 3.02], [20.5, 9.6, -6.02, 3]]) { const n = Math.round(w / .52); for (let i = 0; i <= n; i++) poe(x - w / 2 + i * w / n, y - .1 - .09 * Math.abs(Math.sin(i * 1.05)), z, cores[i % 4], i); }
  /* fios de uma calçada à outra: só luz quentinha */
  const vaos = mapa.id.startsWith('volei') ? [-21, -17.5, 17.5, 21] : [-9.5, -5, 5, 9.5]; vaos.forEach((x, f) => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26 - .5, y = 4.5 + t * t * 5; p.push(new THREE.Vector3(x + t * (f % 2 ? 1.6 : -1.6), y, t * 13)); if (i % 2) poe(p[i].x, y - .09, p[i].z, quente, i >> 1); } fios.push(p); });
  /* árvore: espiral colorida */
  const ax = 2.9, az = -9.2; for (let i = 0; i < 46; i++) { const t = i / 46, a = t * 6.283 * 5, r = 1.3 * (1 - t) + .1; poe(ax + Math.cos(a) * r, .65 + t * 2.75, az + Math.sin(a) * r, i % 3 ? quente : cores[(i / 3 | 0) % 4], i); }
  const esf = new THREE.IcosahedronGeometry(.055, 1), m4 = new THREE.Matrix4(), cor = new THREE.Color();
  const grupos = lamp.map(l => { const mt = new THREE.MeshBasicMaterial({ toneMapped: false }), im = new THREE.InstancedMesh(esf, mt, l.length), p = [], c = []; l.forEach(([x, y, z, k], i) => { im.setMatrixAt(i, m4.makeTranslation(x, y, z)); im.setColorAt(i, cor.set(k)); p.push(x, y, z); c.push(cor.r, cor.g, cor.b); }); im.frustumCulled = false; const ge = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const pm = new THREE.PointsMaterial({ size: .62, map: brilho(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6, fog: false }), pt = new THREE.Points(ge, pm); pt.frustumCulled = false; g.add(im, pt); return { mt, pm }; });
  for (const p of fios) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#1a1830' })));
  /* janelas acesas */
  const jan = new THREE.MeshBasicMaterial({ color: '#ffc56e' }); for (const [x, w] of [[-21.5, 9], [-10, 8], [9, 8], [20.5, 9]]) for (const dx of [w * .22 + .3, ...(w > 8.5 ? [.2] : [])]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.45), jan); m.position.set(x + dx, 1.78, -7.02); g.add(m); }
  /* estrela da ponta e halos do poste e da árvore */
  const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .13 : .3; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } f.closePath(); const es = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .07, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false })); es.position.set(ax, 3.68, az); g.add(es);
  const halo = (x, y, z, s, c, o) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(x, y, z); h.scale.setScalar(s); g.add(h); return h; }; halo(0, 5.18, -4.75, 3.4, '#ffd48a', .6); halo(ax, 3.7, az + .2, 1.9, '#ffe9a0', .6);
  /* luz de verdade: poste no meio, uma em cada ponta e a árvore. Sem sombra, para o celular aguentar */
  for (const [x, y, z, i, c, d] of [[0, 4.9, -3.4, 46, '#ffce86', 19], [-9.5, 4.4, 0, 26, '#ffd9a0', 16], [9.5, 4.4, 0, 26, '#ffd9a0', 16], [ax, 2.4, az + 2, 12, '#ffd98a', 9]]) { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); g.add(l); }
  const neva = mapa.neve ? flocos(g) : () => {};
  return t => { neva(t); grupos.forEach((q, i) => { const k = .72 + .28 * Math.sin(t * 1.5 + i * Math.PI); q.mt.color.setScalar(k); q.pm.opacity = .22 + .42 * k; }); es.rotation.y = Math.sin(t * .7) * .35; };
}

function praia(g, dados) {
  /* mar: ondas no vértice e espuma que vai e volta */
  const u = { t: { value: 0 }, a: { value: new THREE.Color('#0f7fb0') }, b: { value: new THREE.Color('#4fd0cf') }, h: { value: new THREE.Color('#bfe8f7') } };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(460, 200, 90, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'uniform float t;varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;float d=clamp((-16.-p.z)/18.,0.,1.);p.y+=(sin(p.x*.35+t*1.1)*.5+sin(p.z*.8+t*1.7)*.5)*.16*d;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float t;uniform vec3 a,b,h;varying vec3 p;void main(){float d=-16.-p.z;vec3 c=mix(b,a,smoothstep(0.,26.,d));float w=sin(p.x*.5+sin(p.z*.7+t)*1.4+t*.7)*sin(p.z*1.9-t*1.5+sin(p.x*.23)*2.);c+=smoothstep(.62,.95,w)*vec3(.2)*smoothstep(48.,6.,d);
      float o=sin(d*.62+t*.8+sin(p.x*.16)*1.3);c=mix(c,vec3(1.),smoothstep(.93,.99,o)*smoothstep(26.,4.,d)*.8);
      float e=.9+sin(t*.55)*1.1+sin(p.x*.4+t*.4)*.35+sin(p.x*1.3)*.16;float al=smoothstep(e-.12,e+.12,d+1.2);c=mix(vec3(1.),c,smoothstep(e,e+.75,d+1.2));c=mix(c,h,smoothstep(55.,175.,d));gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
      }`, transparent: true })); mar.position.set(0, .03, -115); mar.renderOrder = -1; g.add(mar);
  /* veleiro e gaivotas, bem longe */
  const lam = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), barco = new THREE.Group(), casco = new THREE.Mesh(new THREE.BoxGeometry(4, .7, 1.2), lam('#e34a3a')), v = new THREE.Shape(); v.moveTo(0, 0); v.lineTo(2.6, 0); v.lineTo(0, 5.4); v.closePath(); const vela = new THREE.Mesh(new THREE.ShapeGeometry(v), lam('#fffaf0')); vela.position.set(-.4, .7, 0); barco.add(casco, vela); barco.position.set(26, .3, -78); g.add(barco);
  const aves = Array.from({ length: 5 }, (_, i) => { const a = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }); a.asas = [-1, 1].map(s => { const e = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(.9, .22).rotateX(-Math.PI / 2), m); q.position.x = s * .45; e.add(q); a.add(e); return e; }); a.f = i * 1.7; g.add(a); return a; });
  /* birutinha no poste da rede mostra para onde o vento sopra */
  const mastro = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.1, 6), lam('#f4f0e4')); mastro.position.set(0, 2.9, -4.75); const bir = new THREE.Group(); bir.position.set(0, 3.38, -4.75); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.1 - i * .018, .118 - i * .018, .24, 10, 1, true).rotateZ(-Math.PI / 2), lam(i % 2 ? '#fffaf0' : '#e34a3a')); c.position.x = .14 + i * .23; bir.add(c); } if (!dados.semRede) g.add(mastro, bir);
  /* pegadas: as últimas 240 ficam marcadas na areia */
  const N = 240, geo = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#a97f48', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), N), o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < N; i++) im.setMatrixAt(i, o.matrix); im.frustumCulled = false; g.add(im); let k = 0; const ult = new Map();
  const marca = (x, z, r, a, b) => { o.position.set(x, .012, z); o.rotation.y = r; o.scale.set(a, 1, b); o.updateMatrix(); im.setMatrixAt(k++ % N, o.matrix); im.instanceMatrix.needsUpdate = true; };
  dados.marca = marca; dados.pisa = p => { const u = ult.get(p) || { x: p.x, z: p.z, l: 1 }; if (p.alt <= 0 && Math.hypot(p.x - u.x, p.z - u.z) > .42) { u.l = -u.l; u.x = p.x; u.z = p.z; marca(p.x + Math.cos(p.r) * .09 * u.l, p.z - Math.sin(p.r) * .09 * u.l, p.r, .065, .13); } ult.set(p, u); };
  return (t, vento) => { u.t.value = t; barco.position.x = 26 - (t * .5) % 90; barco.rotation.z = Math.sin(t * .8) * .04; aves.forEach((a, i) => { const s = t * .13 + a.f; a.position.set(Math.cos(s) * (16 + i * 4), 9 + i * .8 + Math.sin(t * .6 + i) * .5, -26 + Math.sin(s) * 8); a.rotation.y = -s - Math.PI / 2 + Math.PI / 2; a.asas.forEach((e, j) => { e.rotation.z = (j ? 1 : -1) * Math.sin(t * 5 + i) * .4; }); });
    const f = vento ? Math.hypot(vento.x, vento.z) : .2, a = vento ? Math.atan2(-vento.z, vento.x) : .6; bir.rotation.y += Math.atan2(Math.sin(a - bir.rotation.y), Math.cos(a - bir.rotation.y)) * .05; bir.rotation.z = -1.1 + Math.min(1, f / .3) + Math.sin(t * 6) * .07; };
}

export function enfeita(mapa, cena) {
  const g = new THREE.Group(), d = { g, semRede: mapa.semRede }; cena.add(g); const anima = mapa.natal ? natal(g, mapa) : mapa.areia ? praia(g, d) : () => {};
  d.anima = anima; d.fim = () => { g.traverse(o => { o.geometry?.dispose?.(); if (o.material) o.material.dispose(); o.dispose?.(); }); g.removeFromParent(); }; return d;
}
