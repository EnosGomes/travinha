/* AREAL: a areia da praia, com fotos de areia de verdade (ver texturas/CREDITOS.txt).
   A foto da areia pisada dá a cor e o relevo; ela entra em dois tamanhos e ângulos para o olho não achar a repetição,
   e um grão fino aparece de perto. Perto do mar a areia escurece e fica lisa, porque está molhada. */
import * as THREE from 'three';
const LADO = 6.4; /* metros que a foto cobre */
let fotos = null;
/* enquanto a foto não chega, um quadradinho da cor média fica no lugar */
const carga = new THREE.ImageLoader(), abre = (n, media, cor) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = media; g.fillRect(0, 0, 4, 4); const t = new THREE.Texture(c); t.needsUpdate = true; carga.load(new URL('../texturas/' + n + '.jpg', import.meta.url).href, i => { t.dispose(); t.image = i; t.needsUpdate = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const fotosDaAreia = () => fotos ||= { cor: abre('areia-cor', '#dcc39c', true), relevo: abre('areia-relevo', '#8080ff'), grao: abre('areia-grao', '#7f7f7f') };
export function areal([X, Z] = [8, 4]) {
  fotosDaAreia(); const g = new THREE.Group(), W = 220, D = 96, z0 = -18;
  const geo = new THREE.PlaneGeometry(W, D, 220, 128).rotateX(-Math.PI / 2).translate(0, 0, z0 + D / 2), p = geo.attributes.position, uv = geo.attributes.uv, c = new Float32Array(p.count * 3);
  const onda = (x, z) => Math.sin(x * .31 + Math.sin(z * .23) * 1.7) * .5 + Math.sin(z * .47 + x * .13 + 2) * .5;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), longe = Math.max(0, Math.max((Math.abs(x) - X - 2.5) / 6, (z - Z - 3) / 5)), dentro = Math.min(1, longe), n = onda(x, z); uv.setXY(i, x / LADO, -z / LADO);
    if (z > -13) p.setY(i, dentro * (.05 + n * .13)); /* fora da quadra o chão sobe e desce de leve */
    /* r = molhado, g = mancha de sol, b = quanto está pisado (mais dentro da quadra) */
    c.set([Math.min(1, Math.max(0, (-12.4 + n * .6 - z) / 2.4)), .5 + n * .5, 1 - dentro * .45], i * 3); }
  geo.setAttribute('dado', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  const mt = new THREE.MeshLambertMaterial({ map: fotos.cor, normalMap: fotos.relevo, normalScale: new THREE.Vector2(2.1, 2.1) });
  mt.onBeforeCompile = s => {
    s.uniforms.grao = { value: fotos.grao }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 dado; varying vec3 vDado;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvDado = dado;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDado; uniform sampler2D grao; const mat2 gira = mat2(.809, .588, -.588, .809); float mistura;`)
      .replace('#include <map_fragment>', `
      vec2 uB = gira * vMapUv * .57 + vec2(.31, .77); vec3 cA = texture2D(map, vMapUv).rgb, cB = texture2D(map, uB).rgb;
      mistura = smoothstep(.36, .64, texture2D(grao, vMapUv * .043).r * .5 + .5 * (.5 + .5 * sin(vMapUv.x * 1.7 + sin(vMapUv.y * 1.3) * 1.9)));
      vec3 areia = mix(cA, cB, mistura); float fino = texture2D(grao, vMapUv * 5.3).r * texture2D(grao, vMapUv * 1.9 + .4).r * 4.;
      areia *= mix(.8, 1.12, clamp(fino * .5, 0., 1.)); areia *= .97 + .08 * vDado.g; areia = mix(vec3(.80, .62, .39), areia, .78 + .22 * vDado.b);
      areia = mix(areia, areia * vec3(.50, .46, .43), vDado.r * .92); diffuseColor.rgb *= areia * 1.16;`)
      .replace('#include <normal_fragment_maps>', `
      { vec3 nA = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1., nB = texture2D(normalMap, gira * vNormalMapUv * .57 + vec2(.31, .77)).xyz * 2. - 1.; nB.xy = nB.xy * gira;
        vec3 mapN = mix(nA, nB, mistura); mapN.xy *= normalScale * (.45 + .55 * vDado.b) * (1. - vDado.r * .85); normal = normalize(tbn * mapN); }`);
  };
  const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; g.add(m);
  /* linhas: fitas azuis de verdade, esticadas por cima da areia */
  const fita = new THREE.MeshLambertMaterial({ color: '#1f5fd0' }); for (const s of [-1, 1]) for (const [w, d, x, z] of [[X * 2 + .08, .08, 0, s * Z], [.08, Z * 2 + .08, s * X, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, .022, d), fita); f.position.set(x, .018, z); f.receiveShadow = true; g.add(f); }
  return g;
}
