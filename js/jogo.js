/* JOGOS DE RUA: menus, câmera, controles e placar. As regras da travinha moram em partida.js. */
import * as THREE from 'three';
import { TRAVINHA, VOLEI, TRAVINHA_NOITE, VOLEI_NOITE } from './mapas/rua-da-bola.js';
import { AREIA } from './mapas/areia.js';
import { enfeita } from './enfeites.js';
import { Mundo } from './mundo.js';
import { Molde } from './pecas.js';
import { Boneco, PERSONAGENS } from './boneco.js';
import { Juiz } from './juiz.js';
import { CRAQUES, CORES, Craque, gorro } from './craques.js';
import { Partida, CAMPO, NIVEIS, chaoEm } from './partida.js';
import { Volei, QUADRA, FORMATOS } from './volei.js';
import { som } from './som.js';

const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('travinha-' + k)) ?? p; } catch { return p; } }, poe(k, v) { try { localStorage.setItem('travinha-' + k, JSON.stringify(v)); } catch {} } };
/* nome, tecla, botão do Xbox, botão do PlayStation e número do botão no controle */
const DRIBLES = [['pedalada', 'Pedalada', 'U', 'Y', '△', 3], ['elastico', 'Elástico', 'I', 'B', '○', 1], ['caneta', 'Caneta', 'O', 'LB', 'L1', 4], ['lencol', 'Lençol', 'P', 'LT', 'L2', 6], ['tabela', 'Calçada', 'L', '↓', '↓', 13]];
const GESTOS = [['cortar', 'Cortar', 'B', 'B', '○', 1], ['modo', 'Modo de saque', 'M', 'Y', '△', 3], ['trocar', 'Trocar', 'L', 'LB', 'L1', 4]];
const NOMEV = { ace: 'Aces', cortada: 'Pontos de cortada', bloqueio: 'Pontos de bloqueio', peixinho: 'Defesas de peixinho', erro: 'Erros' };
/* os mapas de cada brincadeira. A areia é só do vôlei: a travinha precisa da quina da calçada */
const MAPAS = {
  rua: { nome: 'Rua 27', travinha: TRAVINHA, volei: VOLEI, texto: { travinha: 'Asfalto, giz e calçada alta para tabelar. Fim de tarde.', volei: 'Rede armada no asfalto, no fim de tarde.' } },
  areia: { nome: 'Areia', volei: AREIA, texto: { volei: 'Regata, pé descalço e sol forte. A areia pesa e cansa, o vento entorta a bola e o bloqueio conta como toque. Sets de 21.' } },
  noite: { nome: 'Noite Feliz', travinha: TRAVINHA_NOITE, volei: VOLEI_NOITE, texto: { travinha: 'A mesma rua na noite de Natal, com neve caindo, pisca-pisca nas casas e árvore acesa.', volei: 'A rede na rua iluminada, com neve caindo, pisca-pisca nas casas e árvore acesa.' } }
};
let jogo = 'travinha'; const volei = () => jogo === 'volei', chips = () => volei() ? GESTOS : DRIBLES;
const NOME = { pedalada: 'Pedalada', elastico: 'Elástico', caneta: 'Caneta', lencol: 'Lençol', tabela: 'Tabela na calçada', bicicleta: 'Bicicleta' };

/* ================= CENA ================= */
const rend = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
const toque = matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let escala = Math.min(devicePixelRatio, toque ? 1.6 : 1.75);
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.08;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 420); cena.fog = new THREE.Fog('#fff', 45, 170);
const sol = new THREE.DirectionalLight('#fff', 2), amb = new THREE.HemisphereLight('#fff', '#a77a55', 1.2);
sol.position.set(-22, 30, 20); sol.castShadow = true; sol.shadow.mapSize.setScalar(toque ? 1536 : 2048); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 5, far: 90 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; cena.add(sol, amb);
const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, n: { value: 0 }, so: { value: 0 } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b;uniform float n,so;varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(b,a,pow(clamp(d.y*1.9,0.,1.),.7));float w=sin(d.x*7.+d.y*22.)*sin(d.z*6.-d.y*17.+1.);c=mix(c,vec3(1.,.93,.86),smoothstep(.35,.8,w)*smoothstep(.06,.2,d.y)*smoothstep(.75,.35,d.y)*.4*(1.-n*.85));
  /* noite: estrelas e lua; praia: sol */
  if(n>.5){vec3 q=floor(d*150.);float e=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5);c+=step(.9975,e)*smoothstep(.05,.35,d.y)*vec3(.75,.8,.9);float l=dot(d,normalize(vec3(.3,.34,-1.)));c=mix(c,vec3(1.,.96,.84),smoothstep(.9989,.9992,l));c+=vec3(.35,.36,.5)*smoothstep(.975,1.,l)*.5;}
  if(so>.5){float l=dot(d,normalize(vec3(-.42,.4,-1.)));c+=vec3(1.,.93,.7)*(smoothstep(.93,1.,l)*.45);c=mix(c,vec3(1.,.99,.92),smoothstep(.9972,.9982,l));}
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); cena.add(ceu);
const ca = new THREE.Color(), cb = new THREE.Color();
function luz(t) { const { inicio: i, fim: f } = mapa.ceu, mix = (o, k) => o.copy(ca.set(i[k]).lerp(cb.set(f[k]), t)); mix(ceu.material.uniforms.a.value, 'alto'); mix(ceu.material.uniforms.b.value, 'baixo'); mix(sol.color, 'sol'); mix(cena.fog.color, 'baixo'); mix(amb.color, 'baixo').lerp(ca.set('#cfe0ff'), .55); sol.intensity = lerp(i.forca, f.forca, t); amb.intensity = lerp(i.ambiente, f.ambiente, t); }

let mapa, mundo, enfeite, varais = []; function carrega(m) { if (mapa === m) return; mundo?.fim(); enfeite?.fim(); mapa = m; enfeite = enfeita(m, cena); sol.position.set(...(m.sol || [-22, 30, 20])); ceu.material.uniforms.n.value = m.natal ? 1 : 0; ceu.material.uniforms.so.value = m.areia ? 1 : 0; rend.toneMappingExposure = m.natal ? 1.2 : 1.08; plateia(m); juiz.veste(m); document.body.dataset.mapa = m.natal ? 'noite' : m.areia ? 'areia' : 'rua'; mundo = new Mundo(m, cena); varais = mundo.grupo.children.filter(o => o.name === 'bandeirinhas'); varais.forEach(o => { o.material = o.material.clone(); }); travesG.visible = m.id.startsWith('travinha'); luz(0); }

/* travinhas de madeira com rede */
const travesG = new THREE.Group(); cena.add(travesG); const redes = [-1, 1].map(s => {
  const g = new THREE.Group(), m = new Molde(), { GOL: z, ALT: h } = CAMPO, f = .7; for (const k of [-1, 1]) { m.cil('#fffaf0', 0, h / 2, k * (z + .05), .05, h, .05, 0, 0, 8); m.cil('#d8cdb8', f / 2, h * .5, k * (z + .05), .028, Math.hypot(f, h), .028, 0, Math.atan2(f, h), 6); m.caixa('#d8cdb8', f / 2, .03, k * (z + .05), f, .05, .05); } m.cil('#fffaf0', 0, h, 0, .05, z * 2 + .2, .05, Math.PI / 2, 0, 8); m.caixa('#d8cdb8', f, .03, 0, .05, .05, z * 2 + .1);
  g.add(m.malha(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); const p = [], n = 9, v = 6, W = z + .05, P = (a, b) => [f * b, h * (1 - b), -W + 2 * W * a];
  for (let i = 0; i <= n; i++) p.push(...P(i / n, 0), ...P(i / n, 1)); for (let j = 0; j <= v; j++) p.push(...P(0, j / v), ...P(1, j / v)); for (const k of [-W, W]) for (let i = 1; i < 6; i++) { const u = i / 6; p.push(f * u, 0, k, f * u, h * (1 - u), k); p.push(0, h * u, k, f * (1 - u), h * u, k); }
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#fffaf0', transparent: true, opacity: .8 })); g.add(l); g.position.x = s * CAMPO.X; if (s < 0) g.rotation.y = Math.PI; travesG.add(g); return { l, t: 0 }; });

/* bola */
const bolaV = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff6e2'; g.fillRect(0, 0, 256, 128); ['#ffc93c', '#1f5fd0'].forEach((k, i) => { g.fillStyle = k; for (let j = 0; j < 3; j++) { const x = j * 85.3 + i * 42.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 34, 40, x - 20, 88, x + 14, 128); g.lineTo(x + 40, 128); g.bezierCurveTo(x + 6, 88, x + 60, 40, x + 26, 0); g.fill(); } }); g.strokeStyle = 'rgba(43,27,61,.5)'; g.lineWidth = 1.5; for (const y of [42, 86]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(QUADRA.R, 20, 14), new THREE.MeshLambertMaterial({ map: t })); m.castShadow = true; m.visible = false; cena.add(m); return m; })();
const bolaT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#2b1b3d'; for (const [y, n, o] of [[8, 1, 0], [42, 5, 0], [86, 5, 26], [122, 1, 0]]) for (let i = 0; i < n; i++) { const w = n === 1 ? 128 : 13; g.beginPath(); g.ellipse(n === 1 ? 128 : o + i * 51.2 + 12, y, w, n === 1 ? 9 : 12, 0, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R, 20, 14), new THREE.MeshLambertMaterial({ map: t })); m.castShadow = true; cena.add(m); return m; })(); let bola = bolaT;
const rastro = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R * (1 - i * .08), 8, 6), new THREE.MeshBasicMaterial({ color: '#fff6e2', transparent: true, opacity: .3 - i * .03, depthWrite: false })); m.visible = false; cena.add(m); return m; }); let trilha = [];
/* sombra de onde a bola vai cair: ajuda a mirar a bicicleta */
const mira = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .9, depthWrite: false })); mira.visible = false; cena.add(mira);
const aneis = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.34, .44, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); cena.add(m); return m; });
const seta = new THREE.Mesh(new THREE.ConeGeometry(.13, .24, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc93c' })); cena.add(seta);

/* a turma do Esconde-Esconde assiste da calçada */
const publico = [[-9.2, 0], [-7.6, 1], [-4.9, 2, 1], [3.6, 3], [5.2, 4], [10.4, 5]].map(([x, i, banco]) => { const b = new Boneco(PERSONAGENS[i]); b.g.position.set(x, banco ? .5 : .16, banco ? -6.1 : -6.2); b.base = banco ? 'senta' : 'pe'; b.pose = b.base; b.g.traverse(o => { o.castShadow = false; }); cena.add(b.g); if (i % 2) b.gorro = gorro(b.cab); return b; }); let festa = 0;
function plateia(m) { publico.forEach((b, i) => { b.g.position.y = m.areia ? 0 : i === 2 ? .5 : .16; b.g.position.z = m.areia ? -7.5 - (i % 3) * .35 : i === 2 ? -6.1 : -6.2; if (b.gorro) b.gorro.visible = !!m.natal; }); }
/* o vira-lata da rua é o juiz: corre pela calçada acompanhando a bola */
const juiz = new Juiz(cena); let tPiu = 0; function apita(n = 1, braco = '') { som.apito(n); juiz.apita(.35 + n * .3, braco); tPiu = .4 + n * .3; $('piu').textContent = n > 1 ? 'Pri-pri!' : 'Priiii!'; }

/* ================= ESTADO ================= */
let fase = 'inicio', etapa = 0, nivel = guarda.le('nivel', 'normal'), cor = guarda.le('cor', 'vermelho'), quem = guarda.le('quem', 0), mate = guarda.le('mate', 5), comando = guarda.le('comando', 'dupla'), formato = guarda.le('formato', 'curto'), local = guarda.le('mapas', { travinha: 'rua', volei: 'rua' }), oculos = guarda.le('oculos', true), visao = guarda.le('camera', innerWidth < innerHeight ? 'tras' : 'lado'), pausado = false, lento = 0, tremor = 0, resto = 0, partida = null, bonecos = [], corDe = [];
if (!NIVEIS[nivel]) nivel = 'normal'; if (!CORES[cor]) cor = 'vermelho'; if (!CRAQUES[quem]) quem = 0; if (!CRAQUES[mate] || mate === quem) mate = (quem + 1) % 6;
function limpa() { bonecos.forEach(b => b.fora()); bonecos = []; }
function mostra(id) { for (const s of ['inicio', 'menu', 'mapa', 'escolha', 'pausa', 'controle', 'ajuste', 'botoes', 'intervalo', 'fim']) $(s).hidden = s !== id; document.body.dataset.fase = fase; document.body.dataset.painel = id; painel = id && $(id); }
let painel = null; let rodape = 0, momento = ''; /* altura da barra de botões do computador e momento do lance que está aceso nela */

/* a fila dos craques, atrás dos menus */
const meio = () => volei() ? -4.3 : 0; /* no vôlei a turma posa de um lado da rede */
const roupa = oc => mapa.areia ? { praia: true, oculos: oc } : {};
function fila(c = cor) { limpa(); bonecos = CRAQUES.map((d, i) => { const b = new Craque(d, CORES[c], roupa(oculos)); b.g.position.set(meio() + (i - 2.5) * .95, 0, .4 + Math.abs(i - 2.5) * -.12); b.g.rotation.y = (2.5 - i) * .06; cena.add(b.g); return b; }); posa(); }
function posa() { bonecos.forEach((b, i) => { b.v = 0; b.pose = fase === 'escolha' ? (i === (etapa ? mate : quem) ? 'festa' : 'pe') : i % 2 ? 'festa' : 'pe'; b.g.visible = !(fase === 'escolha' && etapa && i === quem); }); }
/* troca de brincadeira: mapa, bola, textos e botões */
function abre(j) { jogo = j; document.body.dataset.jogo = j; bola.visible = false; bola = volei() ? bolaV : bolaT; bola.visible = true; $('titulo').textContent = volei() ? 'Vôlei de rua' : 'Travinha'; pintaFormato(); poeChips(); poeTabela(); }
const pintaFormato = () => { $('resumo').textContent = volei() ? 'Três toques e dois pontos de diferença. Na rua, na areia ou na noite de Natal.' : 'Dois tempos de 5 minutos. Quem ganha fica na rua.'; };
const mapaDo = () => MAPAS[local[jogo]]?.[jogo] || MAPAS.rua[jogo];
/* primeiro o mapa, porque é ele que decide a roupa */
function abreMapa() { fase = 'mapa'; partida = null; pausado = false; carrega(mapaDo()); luz(0); fila(); $('jogando').hidden = true; mostra('mapa');
  $('listaMapas').replaceChildren(...Object.entries(MAPAS).filter(([, m]) => m[jogo]).map(([k, m]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.innerHTML = DESENHO[k] + `<span>${m.nome}</span>`; b.onclick = () => { local[jogo] = k; guarda.poe('mapas', local); som.nota(480, 760, .12, .16, 'triangle'); carrega(mapaDo()); luz(0); fila(); pintaMapa(); }; return b; })); pintaMapa(); $('vaiCraque').focus({ preventScroll: true }); }
function pintaMapa() { const k = MAPAS[local[jogo]]?.[jogo] ? local[jogo] : 'rua', m = MAPAS[k]; $('nomeMapa').textContent = m.nome; $('textoMapa').textContent = m.texto[jogo]; for (const b of $('listaMapas').children) b.setAttribute('aria-pressed', b.dataset.id === k); $('oculos').hidden = k !== 'areia'; for (const b of $('oculosOp').children) b.setAttribute('aria-pressed', (b.dataset.id === 'sim') === oculos); }
const DESENHO = { rua: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#ffb765" d="M0 0h60v36H0z"/><path fill="#7d8fd0" d="M4 8h16v14H4z"/><path fill="#e06a3a" d="M38 6h18v16H38z"/><path fill="#d6c4a6" d="M0 22h60v4H0z"/><path fill="#625e69" d="M0 26h60v10H0z"/><path stroke="#fff6e2" d="M30 26v10"/></svg>', areia: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#6cc3ee" d="M0 0h60v14H0z"/><circle cx="48" cy="7" r="4.5" fill="#fff3b0"/><path fill="#1590bb" d="M0 13h60v7H0z"/><path fill="#ecd3a0" d="M0 20q15-3 30 0t30 0v16H0z"/><path d="M12 32V17" stroke="#fffaf0" stroke-width="1.6"/><path d="M3 19q9-11 18 0z" fill="#e34a3a"/></svg>', noite: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#1b2360" d="M0 0h60v36H0z"/><circle cx="49" cy="7" r="4" fill="#fff3cf"/><path fill="#3b3f78" d="M3 12h16v14H3z"/><path fill="#ffc56e" d="M8 16h5v6H8z"/><path fill="#2a7a48" d="m34 6 9 20H25z"/><path fill="#ffe27a" d="m34 2 1.4 3 3 .3-2.2 2 .7 3-2.9-1.6-2.9 1.6.7-3-2.200-2 3-.3z"/><path fill="#2f2c45" d="M0 26h60v10H0z"/><g fill="#ffd35a"><circle cx="32" cy="15" r="1.2"/><circle cx="37" cy="20" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="17" cy="12" r="1.2"/></g><g fill="#ff5a4a"><circle cx="35" cy="12" r="1.2"/><circle cx="31" cy="22" r="1.2"/><circle cx="11" cy="12" r="1.2"/></g></svg>' };
function inicio() { guardaJogo(); fase = 'inicio'; partida = null; pausado = false; abre('travinha'); carrega(TRAVINHA); luz(0); fila(); $('jogando').hidden = true; pintaSalvo(); mostra('inicio'); }
function menu(j = jogo) { fase = 'menu'; partida = null; pausado = false; abre(j); carrega(mapaDo()); luz(0); fila(); $('jogando').hidden = true; mostra('menu'); $('menu').scrollTop = 0; $('jogar').focus({ preventScroll: true }); }
function escolha(e = 0) { fase = 'escolha'; etapa = e; carrega(mapaDo()); luz(0); if (bonecos.length !== 6) fila(); $('jogando').hidden = true; mostra('escolha'); apresenta(); $('vaiJogo').focus(); }
function apresenta(i) {
  if (i !== undefined) { if (etapa) { if (i === quem) return; mate = i; } else { quem = i; if (mate === quem) mate = (quem + 1) % 6; } som.nota(500 + i * 60, 700 + i * 60, .12, .16, 'triangle'); guarda.poe('quem', quem); guarda.poe('mate', mate); }
  const s = etapa ? mate : quem, d = CRAQUES[s]; $('passoQuem').textContent = etapa ? 'Quem joga com você?' : 'Quem é você na rua?'; $('nomeQuem').textContent = d.nome; $('domQuem').textContent = volei() ? `${d.volei.dom}. ${d.volei.texto}` : `${d.dom}. ${d.texto}`; $('vaiJogo').textContent = etapa ? 'Bora jogar' : 'Escolher parceiro'; [...$('rostos').children].forEach((b, j) => { b.setAttribute('aria-pressed', j === s); b.disabled = !!etapa && j === quem; }); posa();
}

/* ================= VOLTAR DE ONDE PAROU ================= */
/* a partida em andamento fica guardada neste aparelho. Some quando o jogo acaba ou outro começa */
let craques4 = [], lentes = [true, true], ultimaFoto = 0;
function guardaJogo() { if (!partida || !['partida', 'intervalo'].includes(fase) || partida.est === 'fim') return; ultimaFoto = tt; guarda.poe('salvo', { v: 1, jogo, local: local[jogo], nivel, formato, comando, cor, ids: craques4, lentes, foto: partida.foto() }); }
const salvo = () => { const g = guarda.le('salvo', null); return g?.v === 1 && MAPAS[g.local]?.[g.jogo] && NIVEIS[g.nivel] && CORES[g.cor] && FORMATOS[g.formato] && Array.isArray(g.ids) && g.ids.length === 4 && g.ids.every(i => CRAQUES[i]) && Array.isArray(g.foto?.gols) ? g : null; };
function pintaSalvo() { const g = salvo(); $('continuar').hidden = !g; if (g) $('continuarQual').textContent = `${g.jogo === 'volei' ? 'Vôlei' : 'Travinha'}, ${MAPAS[g.local].nome}: ${g.foto.gols.join(' x ')}`; }
function continua() { const g = salvo(); if (!g) return pintaSalvo(); som.liga(); ({ nivel, formato, comando, cor } = g); [quem, mate] = g.ids; local[g.jogo] = g.local; abre(g.jogo); pintaMenus(); comeca(g); }
addEventListener('pagehide', guardaJogo); document.addEventListener('visibilitychange', () => { if (document.hidden) { guardaJogo(); if (jogando()) pausa(true); } });

/* ================= A PARTIDA ================= */
function comeca(g) { g = g?.foto ? g : null; /* g = jogo guardado */
  som.liga(); const outros = CRAQUES.map((_, i) => i).filter(i => i !== quem && i !== mate).sort(() => Math.random() - .5), ids = g ? g.ids : [quem, mate, outros[0], outros[1]], rival = cor === 'vermelho' ? 'azul' : 'vermelho'; corDe = [CORES[cor], CORES[rival]];
  carrega(mapaDo()); limpa(); lentes = g ? g.lentes : [oculos, Math.random() < .5]; craques4 = ids; bonecos = ids.map((i, k) => { const b = new Craque(CRAQUES[i], corDe[k >> 1], roupa(lentes[k >> 1])); cena.add(b.g); return b; });
  const times = [[CRAQUES[quem], CRAQUES[mate]], [CRAQUES[ids[2]], CRAQUES[ids[3]]]]; partida = volei() ? new Volei(times, nivel, eventoVolei, true, formato, comando === 'solo', mapa.areia ? 'areia' : 'rua', lentes) : new Partida(times, nivel, evento, true, undefined, comando === 'solo'); if (partida.auto) partida.auto = { ...ajudas }; document.body.dataset.sol = mapa.areia ? lentes[0] ? 'oculos' : 'forte' : ''; if (mapa.natal) som.noiteFeliz(); hudA = ''; fase = 'partida'; juiz.vai(volei() && !mapa.areia ? 1.1 : 0); pausado = false; lento = 0; resto = 0; trilha = []; teclas.clear(); ctl.chute = false; ctl.passe = ctl.troca = false; ctl.drible = null; foco.x = 0; foco.z = 0;
  [0, 1].forEach(t => { $('time' + t).style.background = corDe[t].camisa; $('nomeTime' + t).textContent = corDe[t].nome; }); nomes.forEach((n, i) => { n.textContent = i ? CRAQUES[ids[i]].nome : 'Você'; n.style.background = corDe[i >> 1].camisa; }); nomes[0].textContent = CRAQUES[quem].nome;
  placar(); $('jogando').hidden = false; mostra(''); $('tela').focus?.(); document.activeElement?.blur?.(); if (g) partida.retoma(g.foto); placar(); if (fase === 'partida') { fala(g ? 'De onde parou!' : volei() ? vaiSacar() : 'Bola no meio!', 'viu'); guardaJogo(); }
}
function placar() { $('gols0').textContent = partida.gols[0]; $('gols1').textContent = partida.gols[1]; }
const ladoDe = x => Math.max(-.9, Math.min(.9, (x - foco.x) / 9)), meu = p => p.time === 0;
function evento(e, d) {
  const px = d?.p ? ladoDe(d.p.x) : 0;
  if (e === 'chute') { som.chute(d.forca, px); if (d.tipo === 'bicicleta') { tremor = .3; som.vento(); } }
  else if (e === 'passe') som.chute(.1, px); else if (e === 'toque') som.toque(px); else if (e === 'quica') som.quica(d.f, ladoDe(d.x)); else if (e === 'mata') som.toque(px);
  else if (e === 'quina') { som.quina(ladoDe(d.x)); poeira(d.x, d.z); }
  else if (e === 'trave') { som.trave(ladoDe(d.x)); som.uuh(); tremor = .25; fala('Na trave!', ''); redes[d.x > 0 ? 1 : 0].t = .4; }
  else if (e === 'bicicleta') { if (!calmo) lento = .75; som.eita(); fala('Bicicleta!', 'viu'); }
  else if (e === 'comeco') { if (d.tipo === 'pedalada' || d.tipo === 'elastico') som.chiado(1300, .12, .14, px); else som.chute(.15, px); }
  else if (e === 'drible') { if (meu(d.p) || d.tipo === 'caneta' || d.tipo === 'lencol') { fala(d.tipo === 'tabela' ? 'Tabela na calçada!' : NOME[d.tipo] + '!', meu(d.p) ? 'bom' : 'ruim', 1300); som.eita(); festa = .8; } }
  else if (e === 'enganou') { if (d.p.caiu) { som.cai(.5); poeira(d.p.x, d.p.z); } }
  else if (e === 'falhou') { if (meu(d.p)) fala(d.tipo === 'caneta' ? 'Fechou as pernas!' : 'Leu o lençol!', 'ruim', 1300); }
  else if (e === 'roubou') { som.chute(.2, px); if (d.p === partida.ativo) fala('Roubou!', 'bom', 1000); poeira(d.p.x, d.p.z); }
  else if (e === 'bote') som.chiado(500, .16, .16, px); else if (e === 'bloqueio') { som.chute(.25, px); if (meu(d.p)) fala('Tirou!', 'bom', 1000); }
  else if (e === 'aviso') fala(d, '', 1500); else if (e === 'trocou') som.nota(620, 760, .07, .1, 'triangle');
  else if (e === 'pediu') { fala('Toca aqui!', '', 900); som.nota(700, 940, .1, .12, 'triangle'); }
  else if (e === 'fora') { apita(1); if (d.chute) { som.uuh(); fala(Math.abs(d.z) < 1.8 ? 'Passou raspando!' : 'Para fora!', '', 1400); } } else if (e === 'apito') apita(1);
  else if (e === 'gol') { placar(); apita(2, 'gol'); som.torcida(d.time ? .5 : 1); if (mapa.natal) som.sinos(); tremor = .5; festa = 3; const s = partida.b.x > 0 ? 1 : 0; redes[s].t = 1; if (d.tipo === 'bicicleta' && !d.contra && !calmo) lento = .5; const n = d.p?.d.nome; fala(d.contra ? 'Gol contra!' : d.tipo === 'bicicleta' ? `Golaço de bicicleta! ${n}!` : d.tipo === 'voleio' ? `De voleio! ${n}!` : d.dist > 8 ? `De longe! ${n}!` : n ? `Gol! ${n}!` : 'Gol!', d.time ? 'ruim' : 'bom', 2700); $('gols' + d.time).classList.remove('pula'); void $('gols' + d.time).offsetWidth; $('gols' + d.time).classList.add('pula'); }
  else if (e === 'intervalo') { apita(2, 'fim'); solta(); $('tInt').textContent = 'Intervalo'; $('segundo').textContent = 'Segundo tempo'; $('intPlacar').innerHTML = numeros(); $('intLista').innerHTML = numerosLances(); fase = 'intervalo'; guardaJogo(); mostra('intervalo'); $('segundo').focus(); }
  else if (e === 'fim') acaba();
}
const vaiSacar = () => { const p = partida.sacador; return p.time ? `Saque de ${p.d.nome}` : partida.ativo === p ? 'Seu saque!' : `${p.d.nome} saca`; };
function eventoVolei(e, d) {
  const px = d?.p ? ladoDe(d.p.x) : ladoDe(d?.x || 0);
  if (e === 'saque') { som.chute(d.viagem ? .9 : .45, px); som.apito(1); juiz.apita(.5); tPiu = .6; $('piu').textContent = 'Priiii!'; }
  else if (e === 'manchete' || e === 'graca') { som.chute(.12, px); if (d.peixe) { fala('Que defesa!', meu(d.p) ? 'bom' : 'ruim', 1100); som.eita(); festa = .8; } }
  else if (e === 'levanta') som.toque(px); else if (e === 'mergulha') { som.vento(); poeira(d.p.x, d.p.z); }
  else if (e === 'cortada') { som.chute(d.pinta ? 1 : .7, px); som.chiado(2100, .07, .35, px); if (d.pinta) { tremor = .2; if (meu(d.p)) fala('Na pinta!', 'bom', 900); } }
  else if (e === 'bloqueou') { som.quina(px); tremor = .25; fala('Bloqueio!', meu(d.p) ? 'bom' : 'ruim', 1000); som.eita(); }
  else if (e === 'rede') som.chiado(500, .22, .3); else if (e === 'fita') { som.toque(0); som.uuh(); } else if (e === 'quica') mapa.areia ? som.chiado(420, .16, Math.min(.4, d.f * .05), px) : som.quica(d.f, px); else if (e === 'caiu') { poeira(d.x, d.z); if (mapa.areia) { poeira(d.x, d.z); enfeite.marca?.(d.x, d.z, 0, .17, .17); } } else if (e === 'lado') { corte = true; fala('Troca de lado!', 'viu', 1600); }
  else if (e === 'trocou') som.nota(620, 760, .07, .1, 'triangle'); else if (e === 'modoSaque') fala(d ? 'Saque viagem' : 'Saque copinho', '', 900); else if (e === 'aviso') fala(d, '', 1400);
  else if (e === 'ponto') { placar(); apita(1, 'gol'); festa = 1.6; const nosso = !d.time, n = d.p?.d.nome; som.torcida(nosso ? .6 : .25); if (mapa.natal && nosso) som.sinos(); const T = { ace: `Ace de ${n}!`, cortada: `Cravou! ${n}!`, bloqueio: `Paredão de ${n}!`, rede: 'Na rede!', fora: 'Fora!', erro: 'Caiu do lado errado!', caiu: 'Ponto!' }; setTimeout(() => partida && fala(T[d.como], nosso ? 'bom' : 'ruim', 1500), 60); $('gols' + d.time).classList.remove('pula'); void $('gols' + d.time).offsetWidth; $('gols' + d.time).classList.add('pula'); }
  else if (e === 'intervalo') { apita(2, 'fim'); solta(); $('tInt').textContent = `Fim do ${partida.tempo}º set`; $('segundo').textContent = 'Próximo set'; $('intPlacar').innerHTML = numeros(); $('intLista').innerHTML = numerosLances(); fase = 'intervalo'; guardaJogo(); mostra('intervalo'); $('segundo').focus(); }
  else if (e === 'fim') acaba();
}
const numeros = () => placarFinal(...(volei() && fase === 'fim' && partida.alvos.length > 1 ? partida.sets : partida.gols)); const placarFinal = (a, b) => `<b style="background:${corDe[0].camisa}">${a}</b><i>x</i><b style="background:${corDe[1].camisa}">${b}</b>`;
const numerosLances = () => { if (volei()) { const [a, b] = partida.stats, l = partida.parciais.length > 1 ? partida.parciais.map(([x, y], i) => [`${i + 1}º set`, x, y]) : []; for (const k in NOMEV) if (a[k] || b[k]) l.push([NOMEV[k], a[k], b[k]]); return l.map(([n, x, y]) => `<li><b>${x}</b><span>${n}</span><b>${y}</b></li>`).join(''); } const [a, b] = partida.stats, t = a.posse + b.posse || 1, l = [['Posse de bola', Math.round(a.posse / t * 100) + '%', 100 - Math.round(a.posse / t * 100) + '%'], ['Chutes', a.chutes, b.chutes]]; for (const k in NOME) if (a[k] || b[k]) l.push([NOME[k], a[k], b[k]]); return l.map(([n, x, y]) => `<li><b>${x}</b><span>${n}</span><b>${y}</b></li>`).join(''); };
function acaba() {
  guarda.poe('salvo', null);
  const [a, b] = volei() ? partida.sets : partida.gols, chave = volei() ? 'placarVolei' : 'placar', r = guarda.le(chave, { v: 0, e: 0, d: 0 }); r[a > b ? 'v' : a < b ? 'd' : 'e']++; guarda.poe(chave, r); apita(3, 'fim'); solta(); fase = 'fim'; if (a > b) som.ganhou(); else if (a < b) som.mae();
  $('fimTitulo').textContent = a > b ? mapa.areia ? 'A praia é de vocês!' : mapa.natal ? 'Presente de Natal!' : 'A rua é de vocês!' : a < b ? volei() ? 'Perderam a quadra' : 'Perderam o asfalto' : 'Empatou'; $('fimTexto').textContent = a > b ? mapa.areia ? 'Quem perdeu busca a bola no mar e paga a água de coco.' : mapa.natal ? 'Quem perdeu lava a louça da ceia.' : 'Quem perdeu busca a bola no quintal.' : a < b ? mapa.areia ? 'Quem ganha fica. Peça revanche antes de a maré subir.' : mapa.natal ? 'Quem ganha fica. Peça revanche antes da ceia.' : 'Quem ganha fica. Peça revanche antes de escurecer.' : 'Ninguém sai da rua devendo nada.'; $('fimPlacar').innerHTML = numeros(); $('fimLista').innerHTML = numerosLances(); $('recorde').textContent = `Até aqui: ${r.v} ${r.v === 1 ? 'vitória' : 'vitórias'}, ${r.e} ${r.e === 1 ? 'empate' : 'empates'}, ${r.d} ${r.d === 1 ? 'derrota' : 'derrotas'}`;
  partida.js.forEach((p, i) => { bonecos[i].pose = (p.time ? b > a : a > b) ? 'festa' : a === b ? 'pe' : 'senta'; }); mostra('fim'); $('deNovo').focus();
}
function pausa(v = !pausado) { if (fase !== 'partida') return; pausado = v; if (v) guardaJogo(); if (v) pintaComando(); mostra(v ? 'pausa' : ''); solta(); if (v) $('voltar').focus(); else document.activeElement?.blur?.(); }
let tFala; function fala(t, tipo = '', ms = 2000) { const f = $('fala'); f.textContent = t; f.className = tipo; void f.offsetWidth; f.classList.add('entra'); clearTimeout(tFala); tFala = setTimeout(() => f.classList.remove('entra'), ms); }

/* poeirinha */
const po = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshLambertMaterial({ color: '#e6d8bf', transparent: true })); m.visible = false; m.t = 0; cena.add(m); return m; }); let ip = 0;
function poeira(x, z) { for (let i = 0; i < 5; i++) { const m = po[ip++ % 14]; m.t = .5; m.visible = true; m.position.set(x, .12, z); m.v = [(Math.random() - .5) * 3, 1 + Math.random() * 1.6, (Math.random() - .5) * 3]; } }

/* ================= CONTROLES ================= */
const teclas = new Set(), ctl = { x: 0, z: 0, corre: false, chute: false, rasteiro: false, passe: false, troca: false, drible: null }, dedo = { x: 0, y: 0 }; let esq = null, chuteDedo = false, passeDedo = false;
function solta() { teclas.clear(); chuteDedo = passeDedo = false; dedo.x = dedo.y = 0; esq = null; $('alavanca').firstElementChild.style.transform = ''; }
const jogando = () => fase === 'partida' && !pausado;
/* Esc ou B: um passo para trás */
function volta() { if (painel === $('controle')) fechaControle(); else if (painel === $('ajuste')) fechaAjuste(); else if (painel === $('botoes')) fechaBotoes(); else if (fase === 'partida') pausa(); else if (fase === 'menu') inicio(); else if (fase === 'mapa') menu(); else if (fase === 'escolha') etapa ? escolha(0) : abreMapa(); }
addEventListener('keydown', e => {
  if (e.code === 'Escape' || (e.code === 'KeyP' && pausado)) { e.preventDefault(); volta(); return; }
  usaPad('');
  if (!jogando() || e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space|Enter|Digit[1-5])/.test(e.code)) e.preventDefault(); if (e.repeat) return; teclas.add(e.code);
  if (e.code === 'KeyV') trocaVisao();
  if (volei() ? e.code === 'Space' : e.code === 'KeyK' || e.code === 'Enter') ctl.passe = true; const i = /^Digit[1-5]$/.test(e.code) ? +e.code[5] - 1 : chips().findIndex(d => 'Key' + d[2] === e.code); if (i >= 0) aciona(chips()[i][0]);
});
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => { solta(); if (jogando() && ['jogo', 'rali', 'saque'].includes(partida.est)) pausa(true); });
const tela = $('tela');
tela.addEventListener('pointerdown', e => { if (!jogando()) return; if (e.pointerType === 'mouse') { return; } if (e.clientX < innerWidth * .55 && !esq) { esq = { id: e.pointerId, x: e.clientX, y: e.clientY }; const a = $('alavanca'); a.style.left = e.clientX + 'px'; a.style.top = e.clientY + 'px'; } });
addEventListener('pointermove', e => { if (esq?.id !== e.pointerId) return; let x = (e.clientX - esq.x) / 48, y = (e.clientY - esq.y) / 48; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } dedo.x = x; dedo.y = y; $('alavanca').firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
const larga = e => { if (esq?.id === e.pointerId) { esq = null; dedo.x = dedo.y = 0; $('alavanca').firstElementChild.style.transform = ''; } if (chuteDedo === e.pointerId) chuteDedo = false; if (passeDedo === e.pointerId) passeDedo = false; }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga); addEventListener('contextmenu', e => { if (jogando()) e.preventDefault(); });
$('bChute').addEventListener('pointerdown', e => { e.preventDefault(); chuteDedo = e.pointerId; }); $('bPasse').addEventListener('pointerdown', e => { e.preventDefault(); ctl.passe = true; passeDedo = e.pointerId; });
const aciona = id => { if (id === 'trocar') ctl.troca = true; else ctl.drible = id; };
const poeChips = () => ($('dribles').style.setProperty('--n', chips().length), $('dribles')).replaceChildren(...chips().map(([id, n, ...k]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.tabIndex = -1; b.innerHTML = `<span>${n}</span><kbd>${k[pad.tipo === 'ps' ? 2 : pad.tipo ? 1 : 0]}</kbd>`; b.addEventListener('pointerdown', e => { e.preventDefault(); aciona(id); }); return b; }));
/* a câmera é escolha sua: 'tras' segue o ataque pelas costas, 'lado' é a da TV. O tamanho da janela não muda isso */
const porTras = () => visao === 'tras';
const GRAU = Math.PI / 180, ZERO = { giro: 0, inclina: 0, longe: 0 }, angulos = guarda.le('angulos', {}), angulo = () => angulos[jogo + '-' + visao] || ZERO; let deFabrica = 25;
function leControles() {
  let x = 0, y = 0; const T = (...l) => l.some(k => teclas.has(k)); if (T('KeyA', 'ArrowLeft')) x--; if (T('KeyD', 'ArrowRight')) x++; if (T('KeyW', 'ArrowUp')) y--; if (T('KeyS', 'ArrowDown')) y++; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  x += dedo.x; y += dedo.y; let corre = T('ShiftLeft', 'ShiftRight') || Math.hypot(dedo.x, dedo.y) > .86, chute = (volei() ? T('KeyN') || (T('Space') && partida.est === 'saque') : T('KeyJ', 'Space')) || chuteDedo !== false;
  ctl.segura = (volei() && T('Space')) || passeDedo !== false || aperta(0);
  ctl.rasteiro = T('KeyQ');
  if (pad.g) { const z = v => Math.abs(v) > .2 ? v : 0; x += z(pad.g.axes[0] || 0); y += z(pad.g.axes[1] || 0); corre ||= aperta(7); chute ||= aperta(2); ctl.rasteiro ||= aperta(5);
    if (novo(0)) ctl.passe = true; if (volei()) { for (const d of GESTOS) if (novo(d[5])) aciona(d[0]); } else if (partida.dono?.time === 0) { for (const d of DRIBLES) if (novo(d[5])) ctl.drible = d[0]; } else if (novo(4)) ctl.troca = true; if (novo(9)) pausa(); if (novo(8)) trocaVisao(); }
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } const s = partida.sent(0); if (porTras()) { ctl.x = -y * s; ctl.z = x * s; } else { ctl.x = x; ctl.z = y; } const gi = angulo().giro * GRAU; if (gi) { const cx = ctl.x, cz = ctl.z, c = Math.cos(gi), q = Math.sin(gi); ctl.x = cx * c + cz * q; ctl.z = cz * c - cx * q; } ctl.corre = corre; ctl.chute = chute;
}
/* o controle é lido uma vez por quadro, e cada aperto vale uma vez só: novo() gasta o aperto */
const pad = { g: null, i: -1, antes: [], agora: [], tipo: '' }, aperta = i => !!pad.agora[i], novo = i => { const v = aperta(i) && !pad.antes[i]; if (v) pad.antes[i] = true; return v; };
function lePad() {
  let l = []; try { l = [...(navigator.getGamepads?.() || [])].filter(g => g?.connected); } catch {}
  /* com mais de um aparelho ligado, vale o último que foi mexido */
  const usa = l.find(g => g.buttons.some(b => b.pressed) || Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > .5); if (usa && usa.index !== pad.i) { pad.i = usa.index; pad.agora = []; } pad.g = l.find(g => g.index === pad.i) || l[0] || null; if (pad.g) pad.i = pad.g.index;
  pad.antes = pad.agora; const g = pad.g; if (!g) { pad.agora = []; return; } pad.agora = g.buttons.map(b => b.pressed || b.value > .5); const ex = g.axes[0] || 0, ey = g.axes[1] || 0; pad.agora[40] = aperta(13) || aperta(15) || ex > .6 || ey > .6; pad.agora[41] = aperta(12) || aperta(14) || ex < -.6 || ey < -.6;
  if (usa) usaPad(/054c|playstation|dualshock|dualsense|^wireless controller/i.test(g.id) ? 'ps' : 'xbox');
}
function usaPad(t) { if (t === pad.tipo) return; pad.tipo = t; [...$('dribles').children].forEach((b, i) => { b.lastElementChild.textContent = chips()[i][t === 'ps' ? 4 : t ? 3 : 2]; }); poeLegenda(); }
function menuControle() {
  if (!pad.g || jogando() || !painel) return; const l = [...painel.querySelectorAll('button:not(:disabled),summary,input')].filter(e => e.offsetParent), i = l.indexOf(document.activeElement);
  if (painel === $('botoes')) { const y = pad.g.axes[1] || 0; painel.scrollTop += (Math.abs(y) > .2 ? y : aperta(13) ? 1 : aperta(12) ? -1 : 0) * 11; }
  /* numa barra, esquerda e direita mexem nela; cima e baixo trocam de barra */
  const foca = document.activeElement; if (foca?.type === 'range' && painel.contains(foca)) { const ex = pad.g.axes[0] || 0, s = aperta(15) || ex > .4 ? 1 : aperta(14) || ex < -.4 ? -1 : 0; if (s) { foca.value = +foca.value + s; foca.dispatchEvent(new Event('input')); pad.antes[40] = pad.antes[41] = true; return; } }
  if (novo(40)) l[(i + 1) % l.length]?.focus(); if (novo(41)) l[(i - 1 + l.length) % l.length]?.focus();
  /* Start continua, começa ou avança; A confirma; B volta */
  if (novo(9)) { if (pausado) pausa(false); else (painel.querySelector('.forte') || $('jTravinha')).click(); } else if (novo(0)) { if (i < 0) l[0]?.focus(); else l[i].click(); } else if (novo(1)) volta();
}

/* ================= A CADA QUADRO ================= */
const foco = { x: 0, z: 0 }, alvo = new THREE.Vector3(), pos = new THREE.Vector3(0, 3, 14), olho = new THREE.Vector3(), v3 = new THREE.Vector3(); let tt = 0, corte = true, inclinada = 0, faseCam = '';
function passo(dt) {
  if (fase !== 'partida' || !partida) return; leControles(); let k = 1; if (lento > 0) { lento -= dt; k = .3; } resto += dt * k; let n = 0;
  while (resto >= 1 / 60 && n++ < 4 && fase === 'partida') { resto -= 1 / 60; partida.passo(1 / 60, ctl); ctl.passe = ctl.troca = false; ctl.drible = null; } if (resto > .1) resto = 0;
  const b = partida.b; if (!partida.dono && Math.hypot(b.vx, b.vz) > 9) { trilha.unshift([b.x, b.y, b.z]); trilha.length = Math.min(trilha.length, 18); } else trilha.length = Math.max(0, trilha.length - 2);
  if (tt - ultimaFoto > 2) guardaJogo();
  luz(volei() ? Math.min(1, (partida.tempo - 1 + Math.max(...partida.gols) / partida.alvo) / partida.alvos.length) : ((partida.tempo - 1) + 1 - partida.relogio / partida.dur) / 2);
}
function desenhaPartida(dt) {
  const P = partida, b = P.b; P.js.forEach((p, i) => {
    const q = bonecos[i]; q.g.position.set(p.x, p.y, p.z); q.g.rotation.y = p.r; q.v = Math.hypot(p.vx, p.vz);
    if (fase !== 'fim') q.pose = P.est === 'gol' || (P.est === 'ponto' && !p.mov) ? (p.time === P.quemFez ? 'festa' : 'pe') : p.stun > 0 && !p.mov ? p.caiu ? 'senta' : 'susto' : 'pe'; q.mexe(dt * (lento > 0 ? .3 : 1), p.mov);
    const a = aneis[i], eu = p === P.ativo; a.visible = fase === 'partida'; a.position.set(p.x, (p.chao ?? p.y) + .02, p.z); a.material.color.set(corDe[p.time].anel); a.material.opacity = eu ? 1 : .5; a.scale.setScalar(eu ? 1.18 : .9);
  });
  const s = P.ativo; seta.visible = fase === 'partida'; seta.position.set(s.x, s.y + 1.95 + Math.sin(tt * 5) * .05, s.z); seta.rotation.y = tt * 2;
  const dx = b.x - bola.position.x, dz = b.z - bola.position.z, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 2) { v3.set(dz / d, 0, -dx / d); bola.rotateOnWorldAxis(v3, d / CAMPO.R); } bola.position.set(b.x, b.y, b.z); bola.visible = true;
  rastro.forEach((m, i) => { const t = trilha[i * 2 + 1]; m.visible = !!t; if (t) m.position.set(...t); });
  if (volei()) { const t = P.noAr() ? Math.max(0, P.cai(P.chao(b.z) + QUADRA.R)) : 0; mira.visible = P.noAr(); if (mira.visible) { const q = P.em(t), tc = P.cai(2.5), sua = P.resp === s && P.tq(0) >= 1, ja = sua && tc >= .16 && tc <= .56; mira.position.set(q.x, P.chao(q.z) + .03, q.z); mira.scale.setScalar(1 + Math.min(1.6, Math.max(0, sua ? tc : t * .5)) * 1.1); mira.material.color.set(ja ? '#5fe07a' : P.fora(q) ? '#ff5a45' : '#ffc93c'); } return; }
  mira.material.color.set('#ffc93c'); const cai = P.noAr() && P.est === 'jogo' && b.y > .8; mira.visible = cai; if (cai) { const q = P.em(P.cai(chaoEm(b.z) + CAMPO.R)); mira.position.set(q.x, chaoEm(q.z) + .03, q.z); mira.scale.setScalar(1 + Math.sin(tt * 12) * .12); }
}
function desenha(dt) {
  tt += dt; const naRua = partida && ['partida', 'intervalo', 'fim'].includes(fase); if (naRua) desenhaPartida(dt); else { bonecos.forEach(b => b.mexe(dt)); [...aneis, ...rastro, mira, seta].forEach(m => { m.visible = false; }); const c = bonecos[etapa ? mate : quem]; if (fase === 'escolha' && c) bola.position.set(c.g.position.x + .3, .15 + Math.abs(Math.sin(tt * 4)) * .35, c.g.position.z + .45); else bola.position.set(meio() + .1, .15, 1.3); bola.visible = true; }
  festa -= dt; publico.forEach((b, i) => { b.v = 0; b.pose = festa > 0 && b.base === 'pe' ? 'festa' : b.base; b.anda(dt); b.g.rotation.y = naRua ? Math.atan2(partida.b.x - b.g.position.x, partida.b.z - b.g.position.z) * .8 : 0; }); cuidaJuiz(dt, naRua);
  for (const m of po) if (m.t > 0) { m.t -= dt; m.v[1] -= 6 * dt; m.position.x += m.v[0] * dt; m.position.y = Math.max(.05, m.position.y + m.v[1] * dt); m.position.z += m.v[2] * dt; m.material.opacity = m.t * 1.6; m.visible = m.t > 0; }
  for (const r of redes) { if (r.t > 0) r.t -= dt; const k = Math.max(0, r.t); r.l.scale.x = 1 + Math.sin(tt * 34) * k * .16 + k * .12; }
  enfeite.anima(calmo ? 0 : tt, naRua && partida.vento); if (naRua && mapa.areia) partida.js.forEach(enfeite.pisa); camera(dt, naRua); rend.render(cena, cam);
}
function cuidaJuiz(dt, naRua) {
  if (naRua) volei() ? juiz.segue(dt, 1.1, partida.b.x, partida.b.z) : juiz.segue(dt, partida.b.x, partida.b.x, partida.b.z); else { mapa.areia ? juiz.vai(0, -5.75) : juiz.vai(meio() + 1.75, -4.75); juiz.segue(dt, null, 0, 6); }
  if (tPiu > 0) tPiu -= dt;
}
function camera(dt, naRua) {
  let perto = .1; /* corta o que ficar entre a câmera e a rua quando ela recua muito */
  const W = innerWidth, H = innerHeight, pe = porTras(); cam.aspect = W / H; let fov = 40, ox = 0, oy = 0; const muda = faseCam !== (naRua ? 'rua' + pe : fase); faseCam = naRua ? 'rua' + pe : fase;
  if (naRua && volei()) { /* a quadra é pequena: a câmera quase não sai do lugar */
    const b = partida.b, s = partida.sent(0), k = 1 - Math.exp(-2.6 * dt), deitada = W > H; foco.x += (Math.max(-7, Math.min(7, b.x)) - foco.x) * k; foco.z += (b.z - foco.z) * k;
    if (pe) { fov = deitada ? 46 : 66; pos.set(-s * ((deitada ? 14.4 : 14.8) + (mapa.areia ? 1 : 0)), deitada ? 5.4 : 6.4, foco.z * .22); alvo.set(s * (deitada ? 1.2 : .8), deitada ? .95 : .7, foco.z * .2); oy = H * (deitada ? .085 : .14); }
    else { /* de lado: a distância sai da largura da tela, para as duas linhas de fundo e quem saca sempre caberem */
      const meia = mapa.areia ? 9.3 : 8.7, estreita = Math.max(0, Math.min(1, (1.5 - cam.aspect) / .9)); fov = lerp(38, 54, estreita); const d = meia / (Math.tan(fov * Math.PI / 360) * cam.aspect), alto = lerp(.36, .62, estreita); pos.set(0, 1 + d * alto, 3.5 + d * Math.sqrt(1 - alto * alto)); alvo.set(0, lerp(1.15, .6, estreita), 0); oy = H * .1 * estreita; perto = mapa.areia ? .1 : Math.max(.1, d * .5); }
    if (tremor > 0) { tremor -= dt; if (!calmo) alvo.y += Math.sin(tt * 60) * tremor * .1; }
  } else if (naRua) {
    const b = partida.b, s = partida.sent(0), k = 1 - Math.exp(-3.6 * dt), lim = (v, a) => Math.max(-a, Math.min(a, v)), ax = partida.dono ? partida.sent(partida.dono) * 1.2 : 0, gol = partida.est === 'gol';
    foco.x += (lim(b.x + ax, pe ? 12 : 8.2) - foco.x) * k; foco.z += (b.z - foco.z) * k;
    if (pe) { const deitada = W > H; fov = deitada ? 46 : 60; pos.set(lim(foco.x - s * (deitada ? 8 : 7.6), 15.8), deitada ? 4.1 : 4, foco.z * .55); alvo.set(foco.x + s * 3.4, deitada ? .5 : .2, foco.z * .7); oy = deitada ? 0 : H * .07; } else { fov = Math.max(gol ? 32 : 37, Math.min(66, 2 * Math.atan(.3 / cam.aspect) * 180 / Math.PI)); pos.set(foco.x * .94, 6.1, 13.4 + foco.z * .15); alvo.set(foco.x, .55, -.3 + foco.z * .22); oy = -H * .07; }
    if (tremor > 0) { tremor -= dt; if (!calmo) { alvo.y += Math.sin(tt * 60) * tremor * .12; alvo.x += Math.cos(tt * 47) * tremor * .1; } }
  } else { /* menus: cabe a turma toda no pedaço de tela que sobrou */
    const r = painel?.getBoundingClientRect(), lado = r && r.height > H * .9 && r.width < W * .8, fx = lado ? 1 - r.width / W : 1, fy = r && !lado ? Math.max(.24, 1 - r.height / H) : 1; ox = lado ? -r.width / 2 : 0; oy = r && !lado ? (1 - fy) * H / 2 : 0; fov = 36; const t = Math.tan(fov * Math.PI / 360), larg = 6.6, alt = 2.5, d = Math.max(larg / (2 * t * cam.aspect * fx), alt / (2 * t * fy)); alvo.set(meio(), .95, 0); pos.set(meio() + Math.sin(tt * .25) * .5, 1.1 + d * .13, d * .98); }
  if (naRua) oy += rodape * .5; /* sobe a imagem para a barra de botões não cobrir ninguém */
  if (naRua) { /* gira em volta do ponto que a câmera olha */
    const a = angulo(), dx = pos.x - alvo.x, dy = pos.y - alvo.y, dz = pos.z - alvo.z, D = Math.hypot(dx, dy, dz), base = Math.asin(dy / D), inc = Math.max(5 * GRAU, Math.min(80 * GRAU, base + a.inclina * GRAU)), dir = Math.atan2(dx, dz) + a.giro * GRAU, d = D * (1 + a.longe / 100); deFabrica = base / GRAU; inclinada = inc;
    if (a !== ZERO) { pos.set(alvo.x + Math.sin(dir) * Math.cos(inc) * d, alvo.y + Math.sin(inc) * d, alvo.z + Math.cos(dir) * Math.cos(inc) * d); if (d > D) perto = Math.max(perto, d - D); }
  }
  if (muda || corte) { cam.position.copy(pos); olho.copy(alvo); corte = false; } else { const k = 1 - Math.exp(-7 * dt); cam.position.lerp(pos, k); olho.lerp(alvo, k); }
  if (Math.abs(cam.fov - fov) > .01) cam.fov += (fov - cam.fov) * (muda ? 1 : Math.min(1, dt * 4)); if (ox || oy) cam.setViewOffset(W, H, ox, oy, W, H); else cam.clearViewOffset(); cam.near = perto; cam.lookAt(olho); cam.updateProjectionMatrix();
  /* bandeirinha colada na lente some, mas a sombra dela continua no chão */
  for (const o of varais) { const perto = naRua && (inclinada > .75 || (pe && Math.abs(cam.position.x - o.position.x) < 5)); o.material.colorWrite = o.material.depthWrite = !perto; }
}
const nomes = Array.from({ length: 4 }, () => { const b = document.createElement('b'); $('nomes').append(b); return b; });
let hudA = ''; function letreiros() {
  const pp = $('piu'); if (tPiu > 0 && fase === 'partida') { v3.set(juiz.b.g.position.x, 2.05, juiz.b.g.position.z).project(cam); pp.hidden = Math.abs(v3.x) > .95; pp.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%) rotate(-6deg)`; } else pp.hidden = true;
  if (fase !== 'partida') return; if (!toque) acende(); const P = partida, vo = volei();
  if (vo) { $('relogio').textContent = P.alvos.length > 1 ? `${P.sets[0]} x ${P.sets[1]}` : 'Até ' + P.alvo; $('relogio').classList.remove('pouco'); $('tempoN').textContent = P.alvos.length > 1 ? `${P.tempo}º set, até ${P.alvo}` : 'Set único'; }
  else { const s = Math.ceil(P.relogio); $('relogio').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').classList.toggle('pouco', s <= 20); $('tempoN').textContent = P.tempo + 'º tempo'; }
  P.js.forEach((p, i) => { v3.set(p.x, p.y + 1.66, p.z).project(cam); const n = nomes[i], ok = Math.abs(v3.x) < 1.05 && v3.z < 1; n.hidden = !ok; if (ok) n.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight - (p === P.ativo ? 22 : 0)}px) translate(-50%,-100%)`; n.classList.toggle('eu', p === P.ativo); });
  const a = P.ativo, c = $('carga'), tem = P.dono === a; v3.set(a.x, a.y - .1, a.z).project(cam); c.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight + 10}px) translate(-50%,0)`; c.hidden = P.carga < 0 && a.fol > .98; const f = P.carga >= 0; c.className = f ? vo ? P.carga > .87 ? 'forca saque passou' : 'forca saque' : ctl.rasteiro ? 'forca raso' : P.carga > .84 ? 'forca passou' : 'forca' : a.cansado ? 'cansado' : ''; c.firstElementChild.style.width = (f ? P.carga : a.fol) * 100 + '%';
  if (vo) { const saca = P.est === 'saque' && P.sacador === a, nossa = P.est === 'rali' && P.ladoDe === 0, k = P.tq(0), q = 'v' + (saca ? 's' : nossa ? P.resp === a ? k : 'n' : 'd') + P.solo + P.viagem; if (q !== hudA) { hudA = q; document.body.dataset.bola = 'tem'; $('bChute').firstElementChild.textContent = saca ? 'Sacar' : nossa ? 'Atacar' : 'Bloqueio'; $('bPasse').firstElementChild.textContent = 'Toque'; $('bPasse').classList.toggle('apagado', saca || !nossa); [...$('dribles').children].forEach((b, i) => b.classList.toggle('pode', [nossa && k < 2, saca, false][i])); $('modoSaque').lastElementChild.textContent = P.viagem ? 'viagem' : 'copinho'; $('modoSaque').classList.toggle('agora', saca); } return; }
  const ar = !P.dono && P.noAr(), modo = tem ? 'tem' : P.dono?.time === 0 ? 'nossa' : ar ? 'ar' : P.dono ? 'defesa' : 'solta', q = modo + (P.solo ? 's' : '') + (tem && Math.abs(a.z) > 1.1 && Math.abs(a.z) < 3.9 ? 'q' : ''); if (q !== hudA) { hudA = q; document.body.dataset.bola = modo; $('bChute').firstElementChild.textContent = modo === 'defesa' ? 'Bote' : modo === 'ar' ? 'Bicicleta' : 'Chute'; $('bPasse').firstElementChild.textContent = tem || P.solo && modo !== 'nossa' ? 'Passe' : P.solo ? 'Pedir' : 'Trocar'; $('bPasse').classList.toggle('apagado', P.solo && !tem && modo !== 'nossa'); $('dribles').lastElementChild.classList.toggle('pode', q.endsWith('q')); }
}
function tamanho() { rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); corte = true; rodape = 0; } addEventListener('resize', tamanho); tamanho();
let antes = 0, media = 16, nq = 0; function quadro(t) { if (!window.__parado) requestAnimationFrame(quadro); const bruto = t - antes; antes = t; const dt = Math.min(.05, bruto / 1000); lePad(); menuControle(); if (!pausado) { passo(dt); desenha(dt); letreiros(); } if (bruto < 200) media += (bruto - media) * .04; if (++nq > 90 && media > 27 && escala > .8) { escala = Math.max(.8, escala * .85); rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); nq = 0; } }

/* ================= BOTÕES ================= */
const rosto = d => { const h = d.cabelo, x = { coques: `<circle cx="9" cy="9" r="6" fill="${h}"/><circle cx="31" cy="9" r="6" fill="${h}"/>`, tranca: `<path d="M7 20v14M33 20v14" stroke="${h}" stroke-width="6" stroke-linecap="round"/>`, black: `<circle cx="20" cy="16" r="16" fill="${h}"/>` }[d.estilo] || '', topo = d.estilo === 'bone' ? `<path d="M7 18a13 13 0 0 1 26 0h5v3H7z" fill="${d.extra}"/>` : `<path d="M6 20a14 14 0 0 1 28 0c-4-5-8-6-14-6s-10 1-14 6z" fill="${h}"/>`; return `<svg viewBox="0 0 40 40" aria-hidden="true">${x}<circle cx="20" cy="22" r="13" fill="${d.pele}"/>${topo}<circle cx="15" cy="23" r="2" fill="#1d1412"/><circle cx="25" cy="23" r="2" fill="#1d1412"/><path d="M15 28q5 4 10 0" stroke="#7c2f2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; };
const grupo = (id, itens, atual, faz) => { const pinta = v => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.id === v); }; $(id).replaceChildren(...itens.map(([k, n, c]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.textContent = n; if (c) { const i = document.createElement('i'); i.style.background = c; b.prepend(i); } b.onclick = () => { pinta(k); faz(k); }; return b; })); pinta(atual); };
const pintaMenus = () => { for (const [i, v] of [['niveis', nivel], ['formatos', formato], ['cores', cor]]) for (const b of $(i).children) b.setAttribute('aria-pressed', b.dataset.id === v); pintaComando(); };
grupo('niveis', Object.entries(NIVEIS).map(([k, n]) => [k, n.nome]), nivel, k => { nivel = k; guarda.poe('nivel', k); });
grupo('formatos', Object.entries(FORMATOS).map(([k, f]) => [k, f.nome]), FORMATOS[formato] ? formato : (formato = 'curto'), k => { formato = k; guarda.poe('formato', k); });
grupo('cores', Object.entries(CORES).map(([k, c]) => [k, c.nome, c.camisa]), cor, k => { cor = k; guarda.poe('cor', k); fila(); });
const COMANDOS = [['dupla', 'A dupla'], ['solo', 'Só o meu craque']]; const VISOES = [['tras', 'Por trás'], ['lado', 'De lado']]; if (visao !== 'lado') visao = 'tras';
const pintaComando = () => { for (const b of $('visoes').children) b.setAttribute('aria-pressed', b.dataset.id === visao); for (const i of ['comandos', 'cQuem']) for (const b of $(i).children) b.setAttribute('aria-pressed', b.dataset.id === comando); for (const [i, k] of [['cToque', 'toque'], ['cRede', 'rede']]) for (const b of $(i).children) b.setAttribute('aria-pressed', (b.dataset.id === 'sim') === ajudas[k]); };
const trocaComando = k => { comando = k; guarda.poe('comando', k); partida?.mudaSolo(k === 'solo'); pintaComando(); poeTabela(); }; if (comando !== 'solo') comando = 'dupla'; grupo('comandos', COMANDOS, comando, trocaComando); 
/* Pausa > Você controla: quem você comanda e as ajudas do vôlei */
const ajudas = { toque: true, rede: true, ...guarda.le('ajudas', {}) }, LIGA = [['sim', 'Ligado'], ['nao', 'Desligado']]; const mudaAjuda = k => v => { ajudas[k] = v === 'sim'; guarda.poe('ajudas', ajudas); if (partida?.auto) partida.auto = { ...ajudas }; pintaComando(); };
grupo('cQuem', COMANDOS, comando, trocaComando); grupo('cToque', LIGA, ajudas.toque ? 'sim' : 'nao', mudaAjuda('toque')); grupo('cRede', LIGA, ajudas.rede ? 'sim' : 'nao', mudaAjuda('rede'));
$('mudaComando').onclick = () => { pintaComando(); mostra('controle'); $('fechaControle').focus({ preventScroll: true }); }; function fechaControle() { mostra('pausa'); $('mudaComando').focus(); } $('fechaControle').onclick = fechaControle;
function trocaVisao(k = porTras() ? 'lado' : 'tras') { visao = k; guarda.poe('camera', k); pintaComando(); if (partida && fase === 'partida') { leFoco(); if (pausado) desenha(0); else fala(porTras() ? 'Câmera por trás' : 'Câmera de lado', '', 1100); } }
/* ajuste da câmera: cada brincadeira guarda um para "por trás" e outro para "de lado".
   giro e inclina em graus, longe em % da distância; zero é a câmera de fábrica */
const leFoco = () => { foco.x = partida.b.x; foco.z = partida.b.z; corte = true; };
/* a tela de ajuste: três barras, e o jogo parado mudando ao vivo atrás */
const mostraAgora = () => { corte = true; desenha(0); letreiros(); };
function pintaAjuste() { const a = angulo(), g = Math.round(a.giro), i = Math.round(deFabrica + a.inclina), l = Math.round(a.longe); $('eixoGiro').value = g; $('eixoInclina').value = i; $('eixoLonge').value = l;
  $('vGiro').textContent = g ? `${Math.abs(g)}° para a ${g < 0 ? 'esquerda' : 'direita'}` : 'reto'; $('vInclina').textContent = i + '°'; $('vLonge').textContent = l ? `${Math.abs(l)}% mais ${l < 0 ? 'perto' : 'longe'}` : 'normal'; for (const b of $('ajusteVisao').children) b.setAttribute('aria-pressed', b.dataset.id === visao); $('zeraAjuste').disabled = !a.giro && !a.inclina && !a.longe; }
function mexeEixo() { angulos[jogo + '-' + visao] = { giro: +$('eixoGiro').value, inclina: Math.round(+$('eixoInclina').value - deFabrica), longe: +$('eixoLonge').value }; guarda.poe('angulos', angulos); mostraAgora(); pintaAjuste(); }
for (const e of ['eixoGiro', 'eixoInclina', 'eixoLonge']) $(e).addEventListener('input', mexeEixo);
function abreAjuste() { mostra('ajuste'); mostraAgora(); pintaAjuste(); $('ajuste').scrollTop = 0; $('eixoInclina').focus({ preventScroll: true }); } function fechaAjuste() { mostra('pausa'); $('abreAjuste').focus(); }
$('abreAjuste').onclick = abreAjuste; $('fechaAjuste').onclick = () => pausa(false); $('voltaPausa').onclick = fechaAjuste; $('zeraAjuste').onclick = () => { delete angulos[jogo + '-' + visao]; guarda.poe('angulos', angulos); mostraAgora(); pintaAjuste(); $('eixoInclina').focus({ preventScroll: true }); };
grupo('ajusteVisao', VISOES, visao, k => { trocaVisao(k); mostraAgora(); pintaAjuste(); });
grupo('visoes', VISOES, visao, trocaVisao); $('trocaCam').onclick = e => { trocaVisao(); if (!pausado) e.currentTarget.blur(); };
/* O QUE CADA BOTÃO FAZ. Lista única: dela saem a tabela do menu e a barra fixa do computador, então as duas nunca ficam diferentes.
   [nome, explicação (só no menu), Xbox, PlayStation, tecla, outra tecla, quando vale, modo]
   quando: em que momento do lance a ação acende na barra ('' = sempre). modo: só aparece controlando a 'dupla' ou no 'solo' */
const BOTOES = { travinha: [
  ['Com a bola', [['Chute', 'segure para dar força', 'X', '□', 'J', 'espaço', 'tem'], ['Chute rasteiro', 'segure junto com o chute', 'RB', 'R1', 'Q', '', 'tem'], ['Passe', '', 'A', '✕', 'K', 'Enter', 'tem'], ['Pedalada', '', 'Y', '△', 'U', '1', 'tem'], ['Elástico', '', 'B', '○', 'I', '2', 'tem'], ['Caneta', '', 'LB', 'L1', 'O', '3', 'tem'], ['Lençol', '', 'LT', 'L2', 'P', '4', 'tem'], ['Calçada', 'tabela na quina, perto do meio-fio', '↓', '↓', 'L', '5', 'quina']]],
  ['Bola no alto', [['Bicicleta', 'ou voleio, se vier baixa', 'X', '□', 'J', 'espaço', 'ar']]],
  ['Sem a bola', [['Bote', '', 'X', '□', 'J', 'espaço', 'defesa'], ['Trocar jogador', '', 'LB', 'L1', 'K', 'Enter', 'defesa solta ar', 'dupla'], ['Pedir a bola', '', 'A', '✕', 'K', 'Enter', 'nossa', 'solo']]],
  ['Sempre', [['Andar', '', 'Alavanca', 'Alavanca', 'WASD', 'setas', ''], ['Correr', '', 'RT', 'R2', 'Shift', '', ''], ['Câmera', '', 'View', 'Share', 'V', '', ''], ['Pausar', '', 'Start', 'Options', 'Esc', '', '']]]
], volei: [
  ['No saque', [['Sacar', 'segure e solte na faixa verde', 'X', '□', 'N', 'espaço', 'saque'], ['Modo de saque', 'viagem ou copinho', 'Y', '△', 'M', '', 'saque']]],
  ['Bola do seu lado', [['Toque', 'vira manchete se a bola vier forte; segure para o peixinho', 'A', '✕', 'Espaço', '', 'seu'], ['Cortar', 'ataca em vez de levantar', 'B', '○', 'B', '', 'segunda'], ['Atacar', 'pula e bate na bola levantada', 'X', '□', 'N', '', 'terceira']]],
  ['Bola do outro lado', [['Bloqueio', 'perto da rede', 'X', '□', 'N', '', 'outro'], ['Trocar jogador', '', 'LB', 'L1', 'L', '', 'seu outro', 'dupla']]],
  ['Sempre', [['Andar e mirar', '', 'Alavanca', 'Alavanca', 'WASD', 'setas', ''], ['Câmera', '', 'View', 'Share', 'V', '', ''], ['Pausar', '', 'Start', 'Options', 'Esc', '', '']]]
] };
const lista = () => BOTOES[jogo].map(([t, l]) => [t, l.filter(q => !q[7] || q[7] === comando)]).filter(([, l]) => l.length);
const poeTabela = () => { $('tabBotoes').innerHTML = '<thead><tr><th scope="col">Ação</th><th scope="col">Xbox</th><th scope="col">PlayStation</th><th scope="col">Teclado</th></tr></thead>' + lista().map(([t, l]) => `<tbody><tr><th colspan="4" scope="rowgroup">${t}</th></tr>${l.map(([n, e, x, p, k, k2]) => `<tr><td><b>${n}</b>${e ? `<small>${e}</small>` : ''}</td><td><kbd>${x}</kbd></td><td><kbd>${p}</kbd></td><td><kbd>${k}</kbd>${k2 ? ` ou ${k2}` : ''}</td></tr>`).join('')}</tbody>`).join(''); poeLegenda(); };
/* a barra fixa: só aparece com mouse (computador). As teclas mudam sozinhas quando você pega o controle */
const medeRodape = () => { rodape = toque ? 0 : $('legenda').offsetHeight; };
function poeLegenda() { const c = pad.tipo === 'ps' ? 3 : pad.tipo ? 2 : 4; $('legenda').innerHTML = lista().flatMap(([, l]) => l).map(q => `<li data-quando="${q[6]}"><span>${q[0]}</span><kbd>${q[c]}</kbd></li>`).join(''); momento = ''; medeRodape(); }
function acende() {
  const P = partida, a = P.ativo; let m; if (volei()) m = P.est === 'saque' ? P.sacador === a ? 'saque' : '' : P.est === 'rali' ? P.ladoDe === 0 ? P.tq(0) === 2 ? 'seu terceira' : 'seu segunda' : 'outro' : '';
  else { const tem = P.dono === a; m = tem ? 'tem' + (Math.abs(a.z) > 1.1 && Math.abs(a.z) < 3.9 ? ' quina' : '') : P.dono?.time === 0 ? 'nossa' : P.dono ? 'defesa' : P.noAr() ? 'ar' : 'solta'; }
  if (!rodape) medeRodape(); if (m === momento) return; momento = m; const l = m.split(' '); for (const e of $('legenda').children) { const q = e.dataset.quando; e.classList.toggle('agora', !!q && q.split(' ').some(k => l.includes(k))); e.classList.toggle('sempre', !q); }
}
let deOnde = 'pausa'; function abreBotoes(de) { deOnde = de; mostra('botoes'); $('botoes').scrollTop = 0; $('fechaBotoes').focus({ preventScroll: true }); } function fechaBotoes() { mostra(deOnde); $(deOnde === 'pausa' ? 'verBotoes' : 'menuBotoes').focus(); }
$('verBotoes').onclick = () => abreBotoes('pausa'); $('menuBotoes').onclick = () => abreBotoes('menu'); $('fechaBotoes').onclick = fechaBotoes;
$('rostos').replaceChildren(...CRAQUES.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = rosto(d); const s = document.createElement('span'); s.textContent = d.nome; b.append(s); b.onclick = () => apresenta(i); return b; }));
$('continuar').onclick = continua; $('jTravinha').onclick = () => { som.liga(); menu('travinha'); }; $('jVolei').onclick = () => { som.liga(); menu('volei'); };
$('jogar').onclick = () => { som.liga(); abreMapa(); }; $('voltaMenu').onclick = () => menu(); $('vaiCraque').onclick = () => escolha(0); for (const b of $('oculosOp').children) b.onclick = () => { oculos = b.dataset.id === 'sim'; guarda.poe('oculos', oculos); fila(); pintaMapa(); }; $('voltarInicio').onclick = inicio; $('voltarMenu').onclick = () => etapa ? escolha(0) : abreMapa(); $('vaiJogo').onclick = () => etapa ? comeca() : escolha(1);
$('pausar').onclick = () => pausa(true); $('voltar').onclick = () => pausa(false); $('reiniciar').onclick = $('deNovo').onclick = () => comeca(); $('sair').onclick = $('fimInicio').onclick = inicio; $('trocar').onclick = () => { abreMapa(); };
$('segundo').onclick = () => { fase = 'partida'; partida.segundoTempo(); mostra(''); document.activeElement?.blur?.(); fala('Trocou de lado!', 'viu'); corte = true; };
let mudo = guarda.le('mudo', false); const pintaSom = () => { $('som').textContent = mudo ? 'Ligar som' : 'Desligar som'; som.mudo(mudo); }; $('som').onclick = () => { mudo = !mudo; guarda.poe('mudo', mudo); pintaSom(); }; pintaSom();

try { await Promise.race([document.fonts.load('900 50px "Londrina Solid"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
inicio(); $('carregando').remove(); requestAnimationFrame(quadro);
window.__rua = { rend, cena, cam, juiz, lePad, menuControle, get pausado() { return pausado; }, get partida() { return partida; }, get fase() { return fase; }, ctl, passo, desenha, letreiros };
