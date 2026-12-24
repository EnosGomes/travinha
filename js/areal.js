/* AREAL: areia de praia de verdade, feita por conta. Um pedaço com grão, montinhos, marcas de pé e ondinha de vento
   vira cor + relevo, e se repete em duas escalas misturadas para o olho não achar a emenda. */
import * as THREE from 'three';
const LADO = 5.2; /* metros que o pedaço cobre */
let pronto = null;
function pedaco(N) {
  let sem = 91; const ac = () => (sem = (sem * 16807) % 2147483647) / 2147483647, H = new Float32Array(N * N), dobra = v => ((v % N) + N) % N;
  /* ruído que emenda nas bordas */
  const ruido = (P, amp) => { const g = Float32Array.from({ length: P * P }, () => ac() * 2 - 1), c = N / P; for (let y = 0; y < N; y++) { const v = y / c, j = v | 0, fy = v - j, sy = fy * fy * (3 - 2 * fy), a = j * P, b = ((j + 1) % P) * P; for (let x = 0; x < N; x++) { const u = x / c, i = u | 0, fx = u - i, sx = fx * fx * (3 - 2 * fx), k = (i + 1) % P, p = g[a + i] + (g[a + k] - g[a + i]) * sx, q = g[b + i] + (g[b + k] - g[b + i]) * sx; H[y * N + x] += (p + (q - p) * sy) * amp; } } };
  ruido(4, .5); ruido(9, .5); ruido(21, .34); ruido(47, .2); ruido(110, .1);
  /* ondinhas do vento, quebradas pelo próprio relevo */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, h = H[i]; H[i] += Math.sin((x * 3 + y * 17) / N * 6.283 + h * 2.6) * .13 * Math.max(0, .55 + h); }
  /* pisadas velhas: buraco com beirada levantada */
  for (let n = 0; n < 120; n++) { const cx = ac() * N, cy = ac() * N, r = N * (.013 + ac() * .017), al = 1.2 + ac() * .9, an = ac() * 6.283, co = Math.cos(an), si = Math.sin(an), f = .35 + ac() * .55, R = Math.ceil(r * al * 1.9); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = (x * co + y * si) / (r * al), v = (-x * si + y * co) / r, d = Math.sqrt(u * u + v * v); if (d < 1.9) H[dobra((cy | 0) + y) * N + dobra((cx | 0) + x)] += f * (d < 1 ? -(1 - d * d) : .5 * Math.sin((d - 1) / .9 * Math.PI)); } }
  const cor = document.createElement('canvas'), rel = document.createElement('canvas'); cor.width = cor.height = rel.width = rel.height = N; const gc = cor.getContext('2d'), gr = rel.getContext('2d'), ic = gc.createImageData(N, N), ir = gr.createImageData(N, N), k = N / 512 * 2.1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = i * 4, h = H[i], dx = (H[y * N + dobra(x + 1)] - H[y * N + dobra(x - 1)]) * k, dy = (H[dobra(y + 1) * N + x] - H[dobra(y - 1) * N + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); ir.data[q] = (-dx * l * .5 + .5) * 255; ir.data[q + 1] = (dy * l * .5 + .5) * 255; ir.data[q + 2] = (l * .5 + .5) * 255; ir.data[q + 3] = 255;
    /* fundo dos buracos mais escuro, topo mais claro, e o grão: um ou outro cristal claro ou preto */
    const g = ac(), t = 1 + Math.max(-.2, Math.min(.12, h * .11)) + (g - .5) * .13 + (g > .994 ? .16 : g < .01 ? -.3 : 0); ic.data[q] = Math.min(255, 238 * t); ic.data[q + 1] = Math.min(255, 211 * t); ic.data[q + 2] = Math.min(255, 160 * t * (1 + h * .02)); ic.data[q + 3] = 255; }
  gc.putImageData(ic, 0, 0); gr.putImageData(ir, 0, 0);
  const tx = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return { map: tx(cor, true), normal: tx(rel, false) };
}
export function areal([X, Z] = [8, 4]) {
  const leve = matchMedia('(pointer: coarse)').matches; pronto ||= pedaco(leve ? 512 : 1024); const g = new THREE.Group(), W = 220, D = 96, z0 = -18;
  const geo = new THREE.PlaneGeometry(W, D, 176, 96).rotateX(-Math.PI / 2).translate(0, 0, z0 + D / 2), p = geo.attributes.position, uv = geo.attributes.uv, c = new Float32Array(p.count * 3), seco = new THREE.Color('#ffffff'), molhado = new THREE.Color('#9a8064'), t = new THREE.Color();
  const onda = (x, z) => Math.sin(x * .31 + Math.sin(z * .23) * 1.7) * .5 + Math.sin(z * .47 + x * .13 + 2) * .5;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), longe = Math.max(0, Math.max((Math.abs(x) - X - 2.5) / 6, (z - Z - 3) / 5)), dentro = Math.min(1, longe), n = onda(x, z); uv.setXY(i, x / LADO, -z / LADO);
    if (z > -13) p.setY(i, dentro * (.05 + n * .11)); /* fora da quadra o chão sobe e desce de leve */
    const m = Math.min(1, Math.max(0, (-12.6 + n * .5 - z) / 2.6)); t.copy(seco).multiplyScalar(.95 + n * .045 + dentro * .02).lerp(molhado, m); c.set([t.r, t.g, t.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  const mt = new THREE.MeshLambertMaterial({ map: pronto.map, normalMap: pronto.normal, normalScale: new THREE.Vector2(1.15, 1.15), vertexColors: true });
  mt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec2 uB = mat2(.83, .56, -.56, .83) * vMapUv * .39 + .37; vec4 cA = texture2D(map, vMapUv), cB = texture2D(map, uB);
    diffuseColor *= vec4(cA.rgb * (.45 + .55 * cB.rgb / vec3(.86, .66, .36)), 1.);`); };
  const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; g.add(m);
  /* linhas: fitas azuis de verdade, esticadas por cima da areia */
  const fita = new THREE.MeshLambertMaterial({ color: '#1f5fd0' }); for (const s of [-1, 1]) for (const [w, d, x, z] of [[X * 2 + .08, .08, 0, s * Z], [.08, Z * 2 + .08, s * X, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, .022, d), fita); f.position.set(x, .018, z); f.receiveShadow = true; g.add(f); }
  return g;
}
