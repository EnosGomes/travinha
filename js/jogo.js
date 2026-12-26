/* JOGOS DE RUA: menus, câmera, controles e placar. As regras da travinha moram em partida.js. */
import * as THREE from 'three';
import { TRAVINHA, VOLEI, TRAVAO, TRAVINHA_NOITE, VOLEI_NOITE, TRAVAO_NOITE } from './mapas/rua-da-bola.js';
import { AREIA, AREIA_FUTE, FUT_AREIA } from './mapas/areia.js';
import { fotosDaAreia } from './areal.js';
import { enfeita } from './enfeites.js';
import { Mundo } from './mundo.js';
import { Molde } from './pecas.js';
import { Boneco, PERSONAGENS } from './boneco.js';
import { Juiz } from './juiz.js';
import { CRAQUES, CORES, Craque, gorro } from './craques.js';
import { Goleiro, golGrande } from './goleiro.js';
import { Partida, CAMPO, CAMPOS, NIVEIS } from './partida.js';
import { Volei, QUADRA, FORMATOS } from './volei.js';
import { som } from './som.js';
import { Espelho, sinal } from './online/rede.js';
import { tira, poe } from './online/estado.js';
import { telasOnline } from './online/telas.js';

const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('travinha-' + k)) ?? p; } catch { return p; } }, poe(k, v) { try { localStorage.setItem('travinha-' + k, JSON.stringify(v)); } catch {} } };
/* nome, tecla, botão do Xbox, botão do PlayStation e número do botão no controle */
const DRIBLES = [['pedalada', 'Pedalada', 'U', 'Y', '△', 3], ['elastico', 'Elástico', 'I', 'B', '○', 1], ['caneta', 'Caneta', 'O', 'LB', 'L1', 4], ['lencol', 'Lençol', 'P', 'LT', 'L2', 6], ['roleta', 'Roleta', 'K', '↓', '↓', 13], ['vaca', 'Vaca', 'L', '←', '←', 14], ['carretilha', 'Carretilha', 'H', '→', '→', 15]];
const GESTOS = [['cortar', 'Cortar', 'B', 'B', '○', 1], ['modo', 'Modo de saque', 'M', 'Y', '△', 3], ['largada', 'Largada', 'G', 'RT', 'R2', 7], ['trocar', 'Trocar', 'L', 'LB', 'L1', 4]];
const GESTOSF = [['cortar', 'Cortar', 'B', 'B', '○', 1], ['shark', 'Shark attack', 'M', 'Y', '△', 3], ['largada', 'Pingo', 'G', 'RT', 'R2', 7], ['trocar', 'Trocar', 'L', 'LB', 'L1', 4]];
/* OS JOGOS. rede = é de passar por cima da rede; os outros são de bola no pé */
const JOGOS = {
  travinha: { nome: 'Travinha', resumo: 'Dois tempos de 5 minutos. Quem ganha fica na rua.' },
  travao: { nome: 'Travão', resumo: 'Um gol de estádio, um goleiro só e os dois times atacando o mesmo lado. Dois tempos de 5 minutos.' },
  praia: { nome: 'Futebol de areia', resumo: 'Três períodos de 3 minutos, com goleiro, lateral, escanteio e falta sem barreira. Empate vai para a prorrogação e os pênaltis.', minutos: 3 },
  volei: { nome: 'Vôlei', rede: true, resumo: 'Três toques e dois pontos de diferença. Na rua, na areia ou na noite de Natal.' },
  futvolei: { nome: 'Futevôlei', rede: true, resumo: 'Vôlei sem as mãos: pé, coxa, peito e cabeça. Set de 18 pontos, com dois de diferença.' }
};
const NOMEV = { ace: 'Aces', cortada: 'Pontos de ataque', shark: 'Pontos de shark attack', largada: 'Pontos de largada', bloqueio: 'Pontos de bloqueio', peixinho: 'Defesas de peixinho', erro: 'Erros' };
/* os mapas de cada brincadeira. A areia é só do vôlei: a travinha precisa da quina da calçada */
const MAPAS = {
  rua: { nome: 'Rua 27', travinha: TRAVINHA, travao: TRAVAO, volei: VOLEI, texto: { travinha: 'Asfalto, giz e calçada alta. Fim de tarde.', travao: 'O gol grande fecha uma ponta da rua. A bola sai sempre de trás da linha tracejada.', volei: 'Rede armada no asfalto, no fim de tarde.' } },
  areia: { nome: 'Areia', volei: AREIA, praia: FUT_AREIA, futvolei: AREIA_FUTE, texto: { praia: 'Campo de 26 por 15, pé descalço e dois goleiros. A bola quica pouco e corre pouco: jogue pelo alto.', futvolei: 'A mesma quadra da praia, com a rede mais baixa. O vento entorta a bola e a areia cansa.', volei: 'Regata, pé descalço e sol forte. A areia pesa e cansa, o vento entorta a bola e o bloqueio conta como toque. Sets de 21.' } },
  noite: { nome: 'Noite Feliz', travinha: TRAVINHA_NOITE, travao: TRAVAO_NOITE, volei: VOLEI_NOITE, texto: { travao: 'O gol grande na rua nevada, com pisca-pisca nas casas e árvore acesa.', travinha: 'A mesma rua na noite de Natal, com neve caindo, pisca-pisca nas casas e árvore acesa.', volei: 'A rede na rua iluminada, com neve caindo, pisca-pisca nas casas e árvore acesa.' } }
};
let jogo = 'travinha', estilo = 'completo'; const volei = () => !!JOGOS[jogo].rede, fute = () => jogo === 'futvolei', simples = () => estilo === 'simples', chips = () => volei() ? (fute() ? GESTOSF : GESTOS).filter(d => d[0] === 'trocar' ? !espelho && treino !== 1 : !simples()) : simples() ? [] : DRIBLES;
const NOME = { pedalada: 'Pedalada', elastico: 'Elástico', caneta: 'Caneta', lencol: 'Lençol', roleta: 'Roleta', vaca: 'Drible da vaca', carretilha: 'Carretilha', bicicleta: 'Bicicleta' };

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

let mapa, mundo, enfeite, varais = []; function carrega(m) { if (mapa === m) return; mundo?.fim(); enfeite?.fim(); mapa = m; enfeite = enfeita(m, cena); sol.position.set(...(m.sol || [-22, 30, 20])); ceu.material.uniforms.n.value = m.natal ? 1 : 0; ceu.material.uniforms.so.value = m.areia ? 1 : 0; rend.toneMappingExposure = m.natal ? 1.2 : 1.08; plateia(m); juiz.veste(m); document.body.dataset.mapa = m.natal ? 'noite' : m.areia ? 'areia' : 'rua'; mundo = new Mundo(m, cena); varais = mundo.grupo.children.filter(o => o.name === 'bandeirinhas'); varais.forEach(o => { o.material = o.material.clone(); }); travesG.visible = m.id.startsWith('travinha'); poeGols(m); luz(0); }
/* gols grandes do travão e do futebol de areia */
let golsG = []; function poeGols(m) { golsG.forEach(q => { q.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); q.g.removeFromParent(); }); const c = m.id.startsWith('travao') ? CAMPOS.travao : m.id === 'praia' ? CAMPOS.praia : null; golsG = c ? c.goleiros.map(s => { const q = golGrande(c, s); q.s = s; cena.add(q.g); return q; }) : []; }
const balanca = (s, t) => { const q = golsG.length ? golsG.find(g => g.s === s) : redes[s > 0 ? 1 : 0]; if (q) q.t = t; };
let goleirosV = []; function poeGoleiros() { goleirosV.forEach(g => g.fora()); goleirosV = (partida?.goleiros || []).map((g, i) => new Goleiro(cena, partida.goleiros.length > 1 ? i : 1, mapa.areia)); }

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
function plateia(m) { publico.forEach((b, i) => { b.g.position.y = m.areia ? 0 : i === 2 ? .5 : .16; b.g.position.z = m.areia ? (m.plateia || -7.5) - (i % 3) * .35 : i === 2 ? -6.1 : -6.2; if (b.gorro) b.gorro.visible = !!m.natal; }); }
/* o vira-lata da rua é o juiz: corre pela calçada acompanhando a bola */
const juiz = new Juiz(cena); let tPiu = 0; function apita(n = 1, braco = '') { som.apito(n); juiz.apita(.35 + n * .3, braco); tPiu = .4 + n * .3; $('piu').textContent = n > 1 ? 'Pri-pri!' : 'Priiii!'; }

/* ================= ESTADO ================= */
let eu = 0, espelho = null, sala = null; /* no online: a sua vaga, a partida adiantada e o que o servidor mandou */ const meuTime = () => eu >> 1, craqueEu = () => bonecos[eu];
let fase = 'inicio', etapa = 0, nivel = guarda.le('nivel', 'normal'), cor = guarda.le('cor', 'vermelho'), quem = guarda.le('quem', 0), mate = guarda.le('mate', 5), comando = guarda.le('comando', 'dupla'), formato = guarda.le('formato', 'curto'), local = guarda.le('mapas', { travinha: 'rua', volei: 'rua' }), oculos = guarda.le('oculos', true), visao = guarda.le('camera', innerWidth < innerHeight ? 'tras' : 'lado'), pausado = false, lento = 0, tremor = 0, resto = 0, partida = null, bonecos = [], corDe = [];
if (!NIVEIS[nivel]) nivel = 'normal'; if (!CORES[cor]) cor = 'vermelho'; if (!CRAQUES[quem]) quem = 0; if (!CRAQUES[mate] || mate === quem) mate = (quem + 1) % 6;
function limpa() { bonecos.forEach(b => b.fora()); bonecos = []; }
function mostra(id) { for (const s of ['inicio', 'menu', 'mapa', 'escolha', 'pausa', 'controle', 'ajuste', 'botoes', 'intervalo', 'fim', 'sons', 'online', 'salaCria', 'salaEntra', 'sala']) $(s).hidden = s !== id; document.body.dataset.fase = fase; document.body.dataset.painel = id; painel = id && $(id); $('voltaTela').hidden = !id || id === 'inicio' || (id === 'intervalo' && !!espelho); }
let painel = null; let rodape = 0, momento = '', treino = 0, tLinha = 0; /* 0 = partida, 1 = treino sozinho, 2 = treino com a dupla */ /* altura da barra de botões do computador e momento do lance que está aceso nela */

/* a fila dos craques, atrás dos menus */
const meio = () => volei() ? -4.3 : 0; /* no vôlei a turma posa de um lado da rede */
const roupa = oc => mapa.areia ? { praia: true, oculos: oc } : {};
function fila(c = cor) { limpa(); bonecos = CRAQUES.map((d, i) => { const b = new Craque(d, CORES[c], roupa(oculos)); b.g.position.set(meio() + (i - 2.5) * .95, 0, .4 + Math.abs(i - 2.5) * -.12); b.g.rotation.y = (2.5 - i) * .06; cena.add(b.g); return b; }); posa(); }
function posa() { bonecos.forEach((b, i) => { b.v = 0; b.pose = fase === 'escolha' ? (i === (etapa ? mate : quem) ? 'festa' : 'pe') : i % 2 ? 'festa' : 'pe'; b.g.visible = !(fase === 'escolha' && etapa && i === quem); }); }
/* troca de brincadeira: mapa, bola, textos e botões */
function abre(j) { jogo = j; document.body.dataset.jogo = volei() ? 'volei' : 'travinha'; document.body.dataset.modo = j; if (!espelho) estilo = guarda.le('estilo', 'completo') === 'simples' ? 'simples' : 'completo'; bola.visible = false; bola = volei() && !fute() ? bolaV : bolaT; bola.visible = true; $('titulo').textContent = JOGOS[j].nome; pintaFormato(); poeChips(); poeTabela(); }
const pintaFormato = () => { $('resumo').textContent = JOGOS[jogo].resumo; };
const mapaDo = () => MAPAS[local[jogo]]?.[jogo] || Object.values(MAPAS).find(m => m[jogo])[jogo];
/* primeiro o mapa, porque é ele que decide a roupa */
function abreMapa() { fase = 'mapa'; partida = null; pausado = false; carrega(mapaDo()); luz(0); fila(); $('jogando').hidden = true; mostra('mapa');
  $('listaMapas').replaceChildren(...Object.entries(MAPAS).filter(([, m]) => m[jogo]).map(([k, m]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.innerHTML = DESENHO[k] + `<span>${m.nome}</span>`; b.onclick = () => { local[jogo] = k; guarda.poe('mapas', local); som.clique(); carrega(mapaDo()); luz(0); fila(); pintaMapa(); }; return b; })); pintaMapa(); $('vaiCraque').focus({ preventScroll: true }); }
function pintaMapa() { const k = MAPAS[local[jogo]]?.[jogo] ? local[jogo] : Object.keys(MAPAS).find(q => MAPAS[q][jogo]), m = MAPAS[k]; $('nomeMapa').textContent = m.nome; $('textoMapa').textContent = m.texto[jogo]; for (const b of $('listaMapas').children) b.setAttribute('aria-pressed', b.dataset.id === k); $('oculos').hidden = k !== 'areia'; som.musica(k); for (const b of $('oculosOp').children) b.setAttribute('aria-pressed', (b.dataset.id === 'sim') === oculos); }
const DESENHO = { rua: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#ffb765" d="M0 0h60v36H0z"/><path fill="#7d8fd0" d="M4 8h16v14H4z"/><path fill="#e06a3a" d="M38 6h18v16H38z"/><path fill="#d6c4a6" d="M0 22h60v4H0z"/><path fill="#625e69" d="M0 26h60v10H0z"/><path stroke="#fff6e2" d="M30 26v10"/></svg>', areia: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#6cc3ee" d="M0 0h60v14H0z"/><circle cx="48" cy="7" r="4.5" fill="#fff3b0"/><path fill="#1590bb" d="M0 13h60v7H0z"/><path fill="#ecd3a0" d="M0 20q15-3 30 0t30 0v16H0z"/><path d="M12 32V17" stroke="#fffaf0" stroke-width="1.6"/><path d="M3 19q9-11 18 0z" fill="#e34a3a"/></svg>', noite: '<svg viewBox="0 0 60 36" aria-hidden="true"><path fill="#1b2360" d="M0 0h60v36H0z"/><circle cx="49" cy="7" r="4" fill="#fff3cf"/><path fill="#3b3f78" d="M3 12h16v14H3z"/><path fill="#ffc56e" d="M8 16h5v6H8z"/><path fill="#2a7a48" d="m34 6 9 20H25z"/><path fill="#ffe27a" d="m34 2 1.4 3 3 .3-2.2 2 .7 3-2.9-1.6-2.9 1.6.7-3-2.200-2 3-.3z"/><path fill="#2f2c45" d="M0 26h60v10H0z"/><g fill="#ffd35a"><circle cx="32" cy="15" r="1.2"/><circle cx="37" cy="20" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="17" cy="12" r="1.2"/></g><g fill="#ff5a4a"><circle cx="35" cy="12" r="1.2"/><circle cx="31" cy="22" r="1.2"/><circle cx="11" cy="12" r="1.2"/></g></svg>' };
function inicio() { guardaJogo(); recadoInicio(''); telas.larga(); largaPartida(); fase = 'inicio'; partida = null; pausado = false; abre('travinha'); carrega(TRAVINHA); luz(0); fila(); $('jogando').hidden = true; pintaSalvo(); mostra('inicio'); }
function menu(j = jogo) { largaPartida(); fase = 'menu'; partida = null; pausado = false; abre(j); carrega(mapaDo()); luz(0); fila(); $('jogando').hidden = true; mostra('menu'); $('menu').scrollTop = 0; $('jogar').focus({ preventScroll: true }); }
function largaPartida() { espelho = null; sala = null; eu = 0; contagem = 0; foiFora = false; $('conta').hidden = $('espera').hidden = true; goleirosV.forEach(g => g.fora()); goleirosV = []; $('avisoLinha').hidden = true; juiz.f = null; juiz.arruma(); som.fundo(0); document.body.dataset.online = ''; $('sinal').hidden = $('licao').hidden = $('semRede').hidden = true; $('info').hidden = true; }
function escolha(e = 0) { if (e && treino === 1) return comeca(); fase = 'escolha'; etapa = e; carrega(mapaDo()); luz(0); if (bonecos.length !== 6) fila(); $('jogando').hidden = true; mostra('escolha'); apresenta(); $('vaiJogo').focus(); }
function apresenta(i) {
  if (i !== undefined) { if (etapa) { if (i === quem) return; mate = i; } else { quem = i; if (mate === quem) mate = (quem + 1) % 6; } som.clique(); guarda.poe('quem', quem); guarda.poe('mate', mate); }
  const s = etapa ? mate : quem, d = CRAQUES[s]; $('passoQuem').textContent = etapa ? 'Quem joga com você?' : 'Quem é você na rua?'; $('nomeQuem').textContent = d.nome; $('domQuem').textContent = volei() ? `${d.volei.dom}. ${d.volei.texto}` : `${d.dom}. ${d.texto}`; $('vaiJogo').textContent = etapa || treino === 1 ? treino ? 'Bora treinar' : 'Bora jogar' : 'Escolher parceiro'; [...$('rostos').children].forEach((b, j) => { b.setAttribute('aria-pressed', j === s); b.disabled = !!etapa && j === quem; }); posa();
}

/* ================= VOLTAR DE ONDE PAROU ================= */
/* a partida em andamento fica guardada neste aparelho. Some quando o jogo acaba ou outro começa */
let craques4 = [], lentes = [true, true], ultimaFoto = 0;
/* guarda tudo: placar, relógio, cada jogador, a bola no ar e até o próximo sorteio */
const cofre = () => treino ? 'salvoTreino' : 'salvo';
function guardaJogo() { if (!partida || espelho || !['partida', 'intervalo'].includes(fase) || partida.est === 'fim') return; ultimaFoto = tt; guarda.poe(cofre(), { v: 1, cheio: { a: tira(partida, jogo), ativo: partida.js.indexOf(partida.ativo), vezBola: !!partida.vezBola }, treino, licoes: licoes.map(l => l[0]), jogo, local: Object.keys(MAPAS).find(k => MAPAS[k][jogo] === mapa), estilo, nivel, formato, comando, cor, ids: craques4, lentes, foto: partida.foto() }); }
const salvo = (k = 'salvo') => { const g = guarda.le(k, null); return g?.v === 1 && MAPAS[g.local]?.[g.jogo] && NIVEIS[g.nivel] && CORES[g.cor] && FORMATOS[g.formato] && Array.isArray(g.ids) && (g.ids.length === 4 || g.treino === g.ids.length) && g.ids.every(i => CRAQUES[i]) && Array.isArray(g.foto?.gols) ? g : null; };
function pintaSalvo() { const g = salvo(); $('continuar').hidden = !g; if (g) $('continuarQual').textContent = `${JOGOS[g.jogo].nome}, ${MAPAS[g.local].nome}: ${g.foto.gols.join(' x ')}`; }
function continua(k) { const g = salvo(k === 'salvoTreino' ? k : 'salvo'); if (!g) return pintaSalvo(); som.liga(); ({ nivel, formato, comando, cor } = g); treino = g.treino || 0; document.body.dataset.treino = treino ? 'sim' : ''; quem = g.ids[0]; if (g.ids.length > 1) mate = g.ids[1]; local[g.jogo] = g.local; abre(g.jogo); if (g.estilo) estilo = g.estilo; pintaMenus(); comeca(g); }
/* devolve cada coisa ao lugar exato. Se o arquivo guardado for de uma versão antiga, vale o placar e o relógio */
function encaixa(g) {
  partida.retoma(g.foto); const c = g.cheio, igual = c && Array.isArray(c.a) && c.a.length === tira(partida, jogo).length; if (!igual || !['jogo', 'rali', 'saque', 'saida', 'gol', 'ponto', 'fora', 'penalti', 'penFim'].includes(c.a[0])) return;
  try { poe(partida, jogo, c.a); partida.ativo = partida.js[c.ativo] || partida.js[0]; partida.vezBola = c.vezBola; } catch { partida.retoma(g.foto); }
}

/* ================= SAIU SEM QUERER ================= */
/* trocou de aba, abriu outra coisa ou recarregou a página: guarda, pausa e espera 1 minuto.
   Voltou a tempo, está tudo igual. Passou disso, a partida fecha e fica em "Continuar de onde parou" */
const ESPERA = 60000; let saiuEm = 0, tFora, contagem = 0, foiFora = false, indo = false; /* indo = a página está fechando ou recarregando */
const marca = { poe(m, longe) { try { sessionStorage.setItem('travinha-aberto', JSON.stringify(m)); } catch {} if (longe) guarda.poe('aberto', m); }, tira() { let m = null; try { m = JSON.parse(sessionStorage.getItem('travinha-aberto')); sessionStorage.removeItem('travinha-aberto'); } catch {} m ||= guarda.le('aberto', null); guarda.poe('aberto', null); return m; } };
const emAndamento = () => !!partida && ['partida', 'intervalo'].includes(fase);
function anotaSaida(longe) { const s = telas.rede; if (s.sala?.codigo && s.ficha) marca.poe({ t: Date.now(), sala: s.sala.codigo, ficha: s.ficha }, longe); else if (emAndamento()) { guardaJogo(); marca.poe({ t: Date.now(), k: cofre() }, longe); } }
function saiu() { if (saiuEm) return; saiuEm = Date.now(); som.dorme(true); solta(); if (espelho && emAndamento()) telas.rede.ausente(true); else if (emAndamento()) { if (jogando()) pausa(true); tFora = setTimeout(encerraFora, ESPERA); } anotaSaida(false); }
function voltou() { const s = saiuEm; som.dorme(false); clearTimeout(tFora); if (!s) return; saiuEm = 0; marca.tira(); if (telas.rede.sala) return telas.rede.ausente(false); if (!emAndamento()) return; if (Date.now() - s > ESPERA) encerraFora(); else { foiFora = true; if (pausado) $('tp').textContent = 'Você voltou!'; } }
function encerraFora() { if (espelho || !emAndamento()) return; const t = treino; inicio(); recadoInicio(t ? 'Você ficou mais de 1 minuto fora e o treino foi encerrado.' : 'Você ficou mais de 1 minuto fora. A partida foi encerrada, mas ficou guardada: toque em Continuar.'); }
const recadoInicio = t => { $('recado').textContent = t || ''; $('recado').hidden = !t; };
/* antes de a bola rolar de novo: 3, 2, 1 */
function conta3() { contagem = 3; }
function passaContagem(dt) { const n = Math.ceil(contagem); contagem -= dt; const m = Math.ceil(contagem); $('conta').hidden = contagem <= 0; if (m !== n || !$('conta').textContent) { $('conta').textContent = m > 0 ? m : ''; if (m > 0) som.clique(); } if (contagem <= 0) { contagem = 0; $('conta').textContent = ''; ctl.passe = ctl.troca = false; ctl.drible = null; } else $('conta').textContent = m; }
document.addEventListener('visibilitychange', () => document.hidden ? saiu() : indo || voltou());
addEventListener('pagehide', () => { indo = true; if (!saiuEm) saiu(); anotaSaida(true); }); addEventListener('pageshow', () => { indo = false; if (!document.hidden) voltou(); });
/* a página abriu agora: tinha alguma coisa aberta há menos de 1 minuto? */
function retorna() { const m = marca.tira(); if (!m || !(Date.now() - m.t < ESPERA)) return; if (m.sala && m.ficha) telas.retorna(m.sala, m.ficha); else if (salvo(m.k)) { continua(m.k); if (fase === 'partida') { contagem = 0; $('conta').hidden = true; pausa(true); foiFora = true; $('tp').textContent = 'Você voltou!'; } } }

/* ================= A PARTIDA ================= */
function comeca(g) { g = g?.foto ? g : null; /* g = jogo guardado */
  largaPartida(); som.liga(); if (!aparelho) mudaAparelho(pad.tipo ? 'controle' : 'teclado'); const outros = CRAQUES.map((_, i) => i).filter(i => i !== quem && i !== mate).sort(() => Math.random() - .5), ids = g ? g.ids : [quem, mate, outros[0], outros[1]], rival = cor === 'vermelho' ? 'azul' : 'vermelho', soMeu = comando === 'solo'; corDe = [CORES[cor], CORES[rival]]; if (treino) ids.length = treino;
  carrega(mapaDo()); limpa(); lentes = g ? g.lentes : [oculos, Math.random() < .5]; craques4 = ids; bonecos = ids.map((i, k) => { const b = new Craque(CRAQUES[i], corDe[k >> 1], roupa(lentes[k >> 1])); cena.add(b.g); return b; });
  const times = [ids.slice(0, 2), ids.slice(2)].map(l => l.map(i => CRAQUES[i])); partida = volei() ? new Volei(times, nivel, eventoVolei, true, formato, soMeu, fute() ? 'fute' : mapa.areia ? 'areia' : 'rua', lentes, false, simples()) : new Partida(times, nivel, evento, true, JOGOS[jogo].minutos, soMeu, false, jogo, simples()); if (partida.auto) partida.auto = { ...ajudas }; document.body.dataset.sol = mapa.areia ? lentes[0] ? 'oculos' : 'forte' : ''; monta(ids, i => i ? CRAQUES[ids[i]].nome : CRAQUES[quem].nome);
  if (g) encaixa(g); placar(); if (fase === 'partida') { fala(g ? '' : treino ? 'Hora de treinar!' : volei() ? vaiSacar() : jogo === 'travao' ? 'Sai jogando!' : 'Bola no meio!', 'viu'); if (treino) { abreLicoes(); if (g?.licoes) { licoes = licoes.filter(l => g.licoes.includes(l[0])); pintaLicao(); } } if (g) conta3(); guardaJogo(); if (semAparelho()) mudaAparelho('teclado'); }
}
/* o que toda partida precisa, seja aqui ou online */
function monta(ids, nome) {
  hudA = ''; momento = ''; fase = 'partida'; document.body.dataset.estilo = estilo; poeGoleiros(); tLinha = 0; document.body.dataset.treino = partida.treino ? 'sim' : ''; juiz.vai(volei() && !mapa.areia ? 1.1 : 0); som.musica(MAPAS[local[jogo]]?.[jogo] === mapa ? local[jogo] : mapa.natal ? 'noite' : mapa.areia ? 'areia' : 'rua'); som.fundo(volei() ? .4 : .55); pausado = false; lento = 0; resto = 0; trilha = []; teclas.clear(); ctl.chute = false; ctl.passe = ctl.troca = false; ctl.drible = null; foco.x = 0; foco.z = 0;
  [0, 1].forEach(t => { $('time' + t).style.background = corDe[t].camisa; $('nomeTime' + t).textContent = corDe[t].nome; }); if (partida.treino) $('nomeTime0').textContent = 'Treino'; nomes.forEach((n, i) => { n.hidden = !bonecos[i]; if (bonecos[i]) { n.textContent = nome(i); n.style.background = corDe[i >> 1].camisa; } }); poeTabela(); poeChips();
  placar(); $('jogando').hidden = false; mostra(''); $('tela').focus?.(); document.activeElement?.blur?.();
}
/* partida online: chamada quando o anfitrião começa, e de novo se você cair e voltar */
function comecaOnline(m, rede) {
  largaPartida(); som.liga(); if (!aparelho) mudaAparelho(pad.tipo ? 'controle' : 'teclado'); abre(m.cfg.jogo); estilo = m.cfg.estilo; sala = m; eu = m.assento; treino = 0; document.body.dataset.online = 'sim'; corDe = [CORES.vermelho, CORES.azul]; const areia = m.cfg.mapa === 'areia', v = volei(); carrega(MAPAS[m.cfg.mapa][jogo]); limpa(); lentes = [true, true];
  bonecos = m.ids.map((i, k) => { const b = new Craque(CRAQUES[i], corDe[k >> 1], roupa(true)); cena.add(b.g); return b; }); const times = [m.ids.slice(0, 2), m.ids.slice(2)].map(l => l.map(i => CRAQUES[i]));
  partida = v ? new Volei(times, m.cfg.nivel, () => {}, true, m.cfg.formato, true, fute() ? 'fute' : areia ? 'areia' : 'rua', lentes, true, simples()) : new Partida(times, m.cfg.nivel, () => {}, true, m.cfg.minutos, true, true, jogo, simples()); partida.ativo = partida.js[eu]; partida.stats = m.s; partida.auto = { ...ajudas }; document.body.dataset.sol = areia ? 'oculos' : '';
  espelho = rede.partida = new Espelho(rede, partida, jogo, eu, m.e, v ? eventoVolei : evento); monta(m.ids, i => m.nomes[i] || CRAQUES[m.ids[i]].nome); $('sinal').hidden = false; pintaSinal(); fala(v ? vaiSacar() : 'Bola no meio!', 'viu'); if (partida.est === 'intervalo') (v ? eventoVolei : evento)('intervalo'); if (semAparelho()) mudaAparelho('teclado');
}
function placar() { $('gols0').textContent = partida.gols[0]; $('gols1').textContent = partida.gols[1]; }
const ladoDe = x => Math.max(-.9, Math.min(.9, (x - foco.x) / 9)), meu = p => p.time === meuTime();
function evento(e, d) { if (partida.treino) anotaTreino(e, d);
  const px = d?.p ? ladoDe(d.p.x) : 0;
  if (e === 'chute') { som.chute(d.forca, px); if (d.tipo === 'bicicleta') { tremor = .3; som.vento(); } }
  else if (e === 'passe') som.chute(.1, px); else if (e === 'toque') som.toque(px); else if (e === 'quica') som.quica(d.f, ladoDe(d.x)); else if (e === 'mata') som.toque(px);
  else if (e === 'quina') { som.quina(ladoDe(d.x)); poeira(d.x, d.z); }
  else if (e === 'trave') { som.trave(ladoDe(d.x)); som.uuh(); tremor = .25; fala('Na trave!', ''); balanca(Math.sign(d.x), .4); }
  else if (e === 'bicicleta') { if (!calmo) lento = .75; som.eita(); fala('Bicicleta!', 'viu'); }
  else if (e === 'comeco') { if (d.tipo === 'pedalada' || d.tipo === 'elastico') som.arrasta(px); else som.chute(.15, px); }
  else if (e === 'drible') { if (meu(d.p) || d.tipo === 'caneta' || d.tipo === 'lencol') { fala(NOME[d.tipo] + '!', meu(d.p) ? 'bom' : 'ruim', 1300); som.eita(); festa = .8; } }
  else if (e === 'enganou') { if (d.p.caiu) { som.cai(.5); poeira(d.p.x, d.p.z); } }
  else if (e === 'falhou') { if (meu(d.p)) fala(d.tipo === 'caneta' ? 'Fechou as pernas!' : 'Leu o lençol!', 'ruim', 1300); }
  else if (e === 'roubou') { som.chute(.2, px); if (d.p === partida.ativo) fala('Roubou!', 'bom', 1000); poeira(d.p.x, d.p.z); }
  else if (e === 'bote') som.arrasta(px); else if (e === 'bloqueio') { som.chute(.25, px); if (meu(d.p)) fala('Tirou!', 'bom', 1000); }
  else if (e === 'aviso') fala(d, '', 1500); else if (e === 'trocou') som.clique();
  else if (e === 'pediu') { fala('Toca aqui!', '', 900); som.clique(); }
  else if (e === 'defesa') { som.toque(ladoDe(d.x)); som.chute(.3, ladoDe(d.x)); if (partida.est === 'jogo') { fala(d.agarrou ? 'Defendeu!' : 'Espalmou!', '', 1000); if (!d.agarrou) som.uuh(); } }
  else if (e === 'chutao') { som.chute(1, ladoDe(d.x)); fala('Chutão!', '', 1000); } else if (e === 'lancou') som.toque(px); else if (e === 'limpo') { if (meu(d.p)) som.clique(); }
  else if (e === 'falta') { apita(1); som.cai(.6); fala(d.pen ? 'Pênalti!' : 'Falta!', meu(d.q) ? 'bom' : 'ruim', 1500); } else if (e === 'repoe') { if (d.tipo === 'falta' || d.tipo === 'penalti') { apita(1); fala(d.tipo === 'falta' ? 'Sem barreira: pode chutar!' : 'Cobra o pênalti!', '', 1500); } }
  else if (e === 'penaltis') { apita(2, 'fim'); fala('Decisão nos pênaltis!', 'viu', 1800); corte = true; } else if (e === 'vaiPenalti') { corte = true; placar(); setTimeout(() => { if (partida?.est === 'penalti') { fala(`${d.p.d.nome} vai bater`, meu(d.p) ? 'bom' : '', 1400); apita(1); } }, 500); }
  else if (e === 'bateu') { placar(); const n = meu(d.p); if (d.fez) { som.gol(n); balanca(1, 1); festa = 2; } else som.uuh(); fala(d.fez ? `Gol de ${d.p.d.nome}!` : 'Perdeu o pênalti!', d.fez === n ? 'bom' : 'ruim', 1700); }
  else if (e === 'fora' && (d.invalido || ['lateral', 'escanteio'].includes(d.tipo))) { apita(1); fala(d.invalido ? 'Não valeu: faltou sair da linha' : d.tipo === 'lateral' ? 'Lateral!' : 'Escanteio!', d.invalido ? 'ruim' : '', 1400); }
  else if (e === 'fora') { apita(1); if (d.chute) { som.uuh(); fala(Math.abs(d.z) < partida.campo.GOL + 1.1 ? 'Passou raspando!' : 'Para fora!', '', 1400); } } else if (e === 'apito') apita(1);
  else if (e === 'gol') { placar(); apita(2, 'gol'); const nosso = d.time === meuTime(); som.gol(nosso); tremor = .5; festa = 3; const s = partida.b.x > 0 ? 1 : 0; balanca(s ? 1 : -1, 1); if (d.tipo === 'bicicleta' && !d.contra && !calmo) lento = .5; const n = d.p?.d.nome; fala(d.contra ? 'Gol contra!' : d.tipo === 'bicicleta' ? `Golaço de bicicleta! ${n}!` : d.tipo === 'voleio' ? `De voleio! ${n}!` : d.dist > 8 ? `De longe! ${n}!` : n ? `Gol! ${n}!` : 'Gol!', nosso ? 'bom' : 'ruim', 2700); $('gols' + d.time).classList.remove('pula'); void $('gols' + d.time).offsetWidth; $('gols' + d.time).classList.add('pula'); }
  else if (e === 'intervalo') { apita(2, 'fim'); solta(); const pr = jogo === 'praia'; $('tInt').textContent = d?.extra ? 'Empate!' : pr ? `Fim do ${partida.tempo}º período` : 'Intervalo'; $('segundo').textContent = d?.extra ? 'Prorrogação' : pr ? 'Próximo período' : 'Segundo tempo'; $('intPlacar').innerHTML = numeros(); $('intLista').innerHTML = numerosLances(); fase = 'intervalo'; guardaJogo(); pausado = false; $('segundo').hidden = !!espelho; $('intEspera').hidden = !espelho; mostra('intervalo'); if (!espelho) $('segundo').focus(); }
  else if (e === 'voltou') voltaDoIntervalo(); else if (e === 'fim') acaba();
}
const vaiSacar = () => { const p = partida.sacador; return !meu(p) ? `Saque de ${p.d.nome}` : partida.ativo === p ? 'Seu saque!' : `${p.d.nome} saca`; };
function eventoVolei(e, d) { if (partida.treino) anotaTreino(e, d);
  const px = d?.p ? ladoDe(d.p.x) : ladoDe(d?.x || 0);
  if (e === 'saque') { som.chute(d.viagem ? .9 : .45, px); som.apito(1); juiz.apita(.5); tPiu = .6; $('piu').textContent = 'Priiii!'; }
  else if (e === 'manchete' || e === 'graca') { som.chute(.12, px); if (d.peixe) { fala('Que defesa!', meu(d.p) ? 'bom' : 'ruim', 1100); som.eita(); festa = .8; } }
  else if (e === 'levanta') som.toque(px); else if (e === 'mergulha') { som.vento(); poeira(d.p.x, d.p.z); }
  else if (e === 'largada') { som.toque(px); som.eita(); fala(fute() ? 'Pingo!' : 'Largada!', meu(d.p) ? 'bom' : 'ruim', 900); }
  else if (e === 'cortada') { fute() ? som.chute(d.shark ? .9 : .5, px) : som.cortada(d.pinta ? 1 : .6, px); if (d.shark) { tremor = .2; som.eita(); fala('Shark attack!', meu(d.p) ? 'bom' : 'ruim', 1000); } if (d.pinta) { tremor = .2; if (meu(d.p)) fala('Na pinta!', 'bom', 900); } }
  else if (e === 'bloqueou') { som.quina(px); tremor = .25; fala('Bloqueio!', meu(d.p) ? 'bom' : 'ruim', 1000); som.eita(); }
  else if (e === 'rede') som.rede(); else if (e === 'fita') { som.toque(0); som.uuh(); } else if (e === 'quica') mapa.areia ? som.areia(Math.min(.8, d.f * .09), px) : som.quica(d.f, px); else if (e === 'caiu') { poeira(d.x, d.z); if (mapa.areia) { poeira(d.x, d.z); enfeite.marca?.(d.x, d.z, 0, .17, .17); } } else if (e === 'lado') { corte = true; fala('Troca de lado!', 'viu', 1600); }
  else if (e === 'lanca') { som.toque(px); fala('Recebe, levanta e ataca!', '', 1400); } else if (e === 'voltou') voltaDoIntervalo(); else if (e === 'trocou') som.clique(); else if (e === 'modoSaque') fala(d ? 'Saque viagem' : 'Saque copinho', '', 900); else if (e === 'aviso') fala(d, '', 1400);
  else if (e === 'ponto') { placar(); apita(1, 'gol'); festa = 1.6; const nosso = d.time === meuTime(), n = d.p?.d.nome; som.ponto(nosso); const T = { ace: `Ace de ${n}!`, cortada: `${fute() ? 'No chão' : 'Cravou'}! ${n}!`, shark: `Shark attack de ${n}!`, largada: `Largada de ${n}!`, bloqueio: `Paredão de ${n}!`, rede: 'Na rede!', fora: 'Fora!', erro: 'Caiu do lado errado!', caiu: 'Ponto!' }; if (!partida.treino) setTimeout(() => partida && fala(T[d.como], nosso ? 'bom' : 'ruim', 1500), 60); $('gols' + d.time).classList.remove('pula'); void $('gols' + d.time).offsetWidth; $('gols' + d.time).classList.add('pula'); }
  else if (e === 'intervalo') { apita(2, 'fim'); solta(); $('tInt').textContent = `Fim do ${partida.tempo}º set`; $('segundo').textContent = 'Próximo set'; $('intPlacar').innerHTML = numeros(); $('intLista').innerHTML = numerosLances(); fase = 'intervalo'; guardaJogo(); pausado = false; $('segundo').hidden = !!espelho; $('intEspera').hidden = !espelho; mostra('intervalo'); if (!espelho) $('segundo').focus(); }
  else if (e === 'fim') acaba();
}
const numeros = () => placarFinal(...(volei() && fase === 'fim' && partida.alvos.length > 1 ? partida.sets : partida.gols)); const placarFinal = (a, b) => `<b style="background:${corDe[0].camisa}">${a}</b><i>${partida.pen ? `x<small>pênaltis ${partida.pen.g[0]} a ${partida.pen.g[1]}</small>` : 'x'}</i><b style="background:${corDe[1].camisa}">${b}</b>`;
const numerosLances = () => { if (volei()) { const [a, b] = partida.stats, l = partida.parciais.length > 1 ? partida.parciais.map(([x, y], i) => [`${i + 1}º set`, x, y]) : []; for (const k in NOMEV) if (a[k] || b[k]) l.push([NOMEV[k], a[k], b[k]]); return l.map(([n, x, y]) => `<li><b>${x}</b><span>${n}</span><b>${y}</b></li>`).join(''); } const [a, b] = partida.stats, t = a.posse + b.posse || 1, l = [['Posse de bola', Math.round(a.posse / t * 100) + '%', 100 - Math.round(a.posse / t * 100) + '%'], ['Chutes', a.chutes, b.chutes]]; if (partida.goleiros.length) l.push(['Defesas do goleiro', a.defesas, b.defesas]); if (jogo === 'praia') l.push(['Faltas', a.faltas, b.faltas]); for (const k in NOME) if (a[k] || b[k]) l.push([NOME[k], a[k], b[k]]); return l.map(([n, x, y]) => `<li><b>${x}</b><span>${n}</span><b>${y}</b></li>`).join(''); };
/* acabou o tempo: o juiz entra, pega a bola e apita o fim. Qualquer botão pula a cena */
function acaba() {
  if (!espelho) guarda.poe(cofre(), null); solta(); fase = 'fecho'; pausado = false; mostra(''); tPiu = 0; for (const p of partida.js) { p.vx = p.vz = 0; p.mov = null; if (p.alt) p.alt = 0; p.y = partida.chao(p.z); } const b = partida.b; for (const g of partida.goleiros || []) { g.mao = 0; g.mov = null; g.vx = g.vz = 0; } if (!volei()) b.x = Math.max(partida.campo.XI + .4, Math.min(partida.campo.X - .4, b.x)); b.vx = b.vy = b.vz = 0; b.r = volei() ? QUADRA.R : CAMPO.R; fala('Acabou!', 'viu', 1800);
  juiz.comecaFim(b, z => partida.chao(z), volei(), () => { som.apitoFinal(); som.latido(); }, () => mostraFim());
}
const pulaFim = () => { if (fase !== 'fecho') return false; juiz.largaFim(); return true; };
function mostraFim() {
  const on = !!espelho, [a, b] = (l => meuTime() ? [l[1], l[0]] : l)(volei() ? partida.sets : partida.vencedor < 0 ? [0, 0] : partida.vencedor ? [0, 1] : [1, 0]), chave = jogo === 'volei' ? 'placarVolei' : jogo === 'travinha' ? 'placar' : 'placar-' + jogo, r = guarda.le(chave, { v: 0, e: 0, d: 0 }); if (!on) { r[a > b ? 'v' : a < b ? 'd' : 'e']++; guarda.poe(chave, r); } fase = 'fim'; som.fundo(0); if (a > b) som.ponto(true); else if (a < b) som.uuh();
  $('fimTitulo').textContent = a > b ? mapa.areia ? 'A praia é de vocês!' : mapa.natal ? 'Presente de Natal!' : 'A rua é de vocês!' : a < b ? volei() ? 'Perderam a quadra' : mapa.areia ? 'Perderam a praia' : 'Perderam o asfalto' : 'Empatou'; $('fimTexto').textContent = a > b ? mapa.areia ? 'Quem perdeu busca a bola no mar e paga a água de coco.' : mapa.natal ? 'Quem perdeu lava a louça da ceia.' : 'Quem perdeu busca a bola no quintal.' : a < b ? mapa.areia ? 'Quem ganha fica. Peça revanche antes de a maré subir.' : mapa.natal ? 'Quem ganha fica. Peça revanche antes da ceia.' : 'Quem ganha fica. Peça revanche antes de escurecer.' : 'Ninguém sai da rua devendo nada.'; $('fimPlacar').innerHTML = numeros(); $('trocar').hidden = $('recorde').hidden = on; $('deNovo').textContent = on ? 'Voltar para a sala' : 'Revanche'; $('fimInicio').textContent = on ? 'Sair da sala' : 'Voltar ao menu inicial'; $('fimLista').innerHTML = numerosLances(); $('recorde').textContent = `Até aqui: ${r.v} ${r.v === 1 ? 'vitória' : 'vitórias'}, ${r.e} ${r.e === 1 ? 'empate' : 'empates'}, ${r.d} ${r.d === 1 ? 'derrota' : 'derrotas'}`;
  partida.js.forEach((p, i) => { bonecos[i].pose = (p.time !== meuTime() ? b > a : a > b) ? 'festa' : a === b ? 'pe' : 'senta'; }); mostra('fim'); $('deNovo').focus();
}
const voltaDoIntervalo = () => { if (fase !== 'intervalo') return; fase = 'partida'; mostra(''); document.activeElement?.blur?.(); corte = true; fala('Trocou de lado!', 'viu'); };
function pausa(v = !pausado) { if (fase !== 'partida') return; if (!v && pausado) { assume(); if (foiFora && !espelho) conta3(); foiFora = false; } if (espelho) espelho.fora = v; $('tp').textContent = espelho ? 'Menu' : 'Pausado'; $('pausaOn').hidden = !espelho; $('reiniciar').hidden = !!espelho; $('sair').textContent = espelho ? 'Sair da sala' : 'Voltar ao menu inicial'; if (!espelho) som.fundo(v ? 0 : volei() ? .4 : .55); $('info').hidden = true; pausado = v; if (v) guardaJogo(); if (v) pintaComando(); mostra(v ? 'pausa' : ''); solta(); if (v) $('voltar').focus(); else document.activeElement?.blur?.(); }
let tFala; function fala(t, tipo = '', ms = 2000) { if (!t) return; const f = $('fala'); f.textContent = t; f.className = tipo; void f.offsetWidth; f.classList.add('entra'); clearTimeout(tFala); tFala = setTimeout(() => f.classList.remove('entra'), ms); }

/* poeirinha */
const po = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshLambertMaterial({ color: '#e6d8bf', transparent: true })); m.visible = false; m.t = 0; cena.add(m); return m; }); let ip = 0;
function poeira(x, z) { for (let i = 0; i < 5; i++) { const m = po[ip++ % 14]; m.t = .5; m.visible = true; m.position.set(x, .12, z); m.v = [(Math.random() - .5) * 3, 1 + Math.random() * 1.6, (Math.random() - .5) * 3]; } }

/* ================= CONTROLES ================= */
const teclas = new Set(), ctl = { x: 0, z: 0, corre: false, chute: false, rasteiro: false, passe: false, troca: false, drible: null }, dedo = { x: 0, y: 0 }; let esq = null, chuteDedo = false, passeDedo = false;
function solta() { teclas.clear(); chuteDedo = passeDedo = false; dedo.x = dedo.y = 0; esq = null; $('alavanca').firstElementChild.style.transform = ''; }
const jogando = () => fase === 'partida' && !pausado;
/* Esc ou B: um passo para trás */
function volta() { if (telas.volta(painel?.id)) return; if (painel === $('sons')) fechaSons(); else if (painel === $('controle')) fechaControle(); else if (painel === $('ajuste')) fechaAjuste(); else if (painel === $('botoes')) fechaBotoes(); else if (fase === 'partida') pausa(); else if (fase === 'intervalo' && !espelho) inicio(); else if (fase === 'fim') $('fimInicio').click(); else if (fase === 'menu') inicio(); else if (fase === 'mapa') menu(); else if (fase === 'escolha') etapa ? escolha(0) : abreMapa(); }
addEventListener('keydown', e => { if (pulaFim()) { e.preventDefault(); return; } const escreve = e.target.matches?.('input[type=text]');
  if (e.code === 'Tab' && partida && ['partida', 'intervalo'].includes(fase) && (!painel || espelho)) { e.preventDefault(); if (!e.repeat) mostraInfo(true); return; }
  if (escreve && e.code !== 'Escape') return; if (telas.tecla(e, painel?.id)) return;
  if (e.code === 'Escape' || (e.code === 'KeyP' && pausado)) { e.preventDefault(); volta(); return; }
  usaPad('');
  if (aparelho === 'controle' && !toque) return;
  if (!jogando() || e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space|Enter|Digit[1-7])/.test(e.code)) e.preventDefault(); if (e.repeat) return; teclas.add(e.code);
  if (e.code === 'KeyV') trocaVisao();
  if (volei() ? e.code === 'Space' : e.code === 'KeyX' || e.code === 'Enter') ctl.passe = true; const i = /^Digit[1-7]$/.test(e.code) ? +e.code[5] - 1 : chips().findIndex(d => 'Key' + d[2] === e.code); if (chips()[i]) aciona(chips()[i][0]);
});
addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Tab') mostraInfo(false); }); addEventListener('blur', () => { solta(); mostraInfo(false); if (jogando() && !espelho && ['jogo', 'rali', 'saque'].includes(partida.est)) pausa(true); });
const tela = $('tela');
tela.addEventListener('pointerdown', e => { if (pulaFim() || !jogando()) return; if (e.pointerType === 'mouse') { return; } if (e.clientX < innerWidth * .55 && !esq) { const r = $('alavanca').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (Math.hypot(e.clientX - x, e.clientY - y) > r.width * .95) return; /* a alavanca não sai do lugar */ esq = { id: e.pointerId, x, y }; alavanca(e); } });
addEventListener('pointermove', e => { if (esq?.id === e.pointerId) alavanca(e); }); function alavanca(e) { let x = (e.clientX - esq.x) / 48, y = (e.clientY - esq.y) / 48; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } dedo.x = x; dedo.y = y; $('alavanca').firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
const larga = e => { if (esq?.id === e.pointerId) { esq = null; dedo.x = dedo.y = 0; $('alavanca').firstElementChild.style.transform = ''; } if (chuteDedo === e.pointerId) chuteDedo = false; if (passeDedo === e.pointerId) passeDedo = false; }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga); addEventListener('contextmenu', e => { if (jogando()) e.preventDefault(); });
$('bChute').addEventListener('pointerdown', e => { e.preventDefault(); chuteDedo = e.pointerId; }); $('bPasse').addEventListener('pointerdown', e => { e.preventDefault(); ctl.passe = true; passeDedo = e.pointerId; });
const aciona = id => { if (id === 'trocar') ctl.troca = true; else ctl.drible = id; };
const poeChips = () => ($('dribles').style.setProperty('--n', chips().length > 5 ? 4 : chips().length || 1), $('dribles')).replaceChildren(...chips().map(([id, n, ...k]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.tabIndex = -1; b.innerHTML = `<span>${n}</span><kbd>${k[rotulo() === 'ps' ? 2 : rotulo() ? 1 : 0]}</kbd>`; b.addEventListener('pointerdown', e => { e.preventDefault(); aciona(id); }); return b; }));
/* a câmera é escolha sua: 'tras' segue o ataque pelas costas, 'lado' é a da TV. O tamanho da janela não muda isso */
const porTras = () => visao === 'tras';
const GRAU = Math.PI / 180, ZERO = { giro: 0, inclina: 0, longe: 0 }, angulos = guarda.le('angulos', {}), angulo = () => angulos[jogo + '-' + visao] || ZERO; let deFabrica = 25;
function leControles() {
  let x = 0, y = 0; const T = (...l) => l.some(k => teclas.has(k)); if (T('KeyA', 'ArrowLeft')) x--; if (T('KeyD', 'ArrowRight')) x++; if (T('KeyW', 'ArrowUp')) y--; if (T('KeyS', 'ArrowDown')) y++; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  x += dedo.x; y += dedo.y; let corre = T('ShiftLeft', 'ShiftRight') || Math.hypot(dedo.x, dedo.y) > .86, chute = (volei() ? T('KeyN') || (T('Space') && partida.est === 'saque') : T('KeyJ', 'Space')) || chuteDedo !== false;
  const g = aparelho === 'controle' ? pad.g : null; ctl.segura = (volei() && T('Space')) || passeDedo !== false || (!!g && aperta(0));
  ctl.rasteiro = T('KeyQ');
  if (g) { const z = v => Math.abs(v) > .2 ? v : 0; x += z(g.axes[0] || 0); y += z(g.axes[1] || 0); corre ||= aperta(7); chute ||= aperta(2); ctl.rasteiro ||= aperta(5);
    if (novo(0)) ctl.passe = true; if (volei()) { for (const d of chips()) if (novo(d[5])) aciona(d[0]); } else if (partida.dono?.time === meuTime()) { for (const d of chips()) if (novo(d[5])) ctl.drible = d[0]; } else if (novo(4)) ctl.troca = true; if (novo(9)) pausa(); if (novo(8)) trocaVisao(); if (aperta(12) !== infoPad) { infoPad = aperta(12); mostraInfo(infoPad); } } else if (pad.g && novo(9)) pausa();
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } const s = partida.sent(meuTime()); if (porTras()) { ctl.x = -y * s; ctl.z = x * s; } else { ctl.x = x; ctl.z = y; } const gi = angulo().giro * GRAU; if (gi) { const cx = ctl.x, cz = ctl.z, c = Math.cos(gi), q = Math.sin(gi); ctl.x = cx * c + cz * q; ctl.z = cz * c - cx * q; } ctl.corre = corre; ctl.chute = chute;
}
/* o controle é lido uma vez por quadro, e cada aperto vale uma vez só: novo() gasta o aperto */
const pad = { g: null, i: -1, antes: [], agora: [], tipo: '' }, aperta = i => !!pad.agora[i], novo = i => { const v = aperta(i) && !pad.antes[i]; if (v) pad.antes[i] = true; return v; };
function lePad() {
  let l = []; try { l = [...(navigator.getGamepads?.() || [])].filter(g => g?.connected); } catch {}
  /* com mais de um aparelho ligado, vale o último que foi mexido */
  const usa = l.find(g => g.buttons.some(b => b.pressed) || Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > .5); if (usa && usa.index !== pad.i) { pad.i = usa.index; pad.agora = []; } pad.g = l.find(g => g.index === pad.i) || l[0] || null; if (pad.g) pad.i = pad.g.index;
  pad.antes = pad.agora; const g = pad.g; if (!g) { pad.agora = []; return; } pad.agora = g.buttons.map(b => b.pressed || b.value > .5); const ex = g.axes[0] || 0, ey = g.axes[1] || 0; pad.agora[40] = aperta(13) || aperta(15) || ex > .6 || ey > .6; pad.agora[41] = aperta(12) || aperta(14) || ex < -.6 || ey < -.6;
  if (usa) pulaFim(), usaPad(/054c|playstation|dualshock|dualsense|^wireless controller/i.test(g.id) ? 'ps' : 'xbox');
}
function usaPad(t) { if (t) pad.marca = t; if (t === pad.tipo) return; pad.tipo = t; if (!aparelho) pintaAparelho(); }
/* TECLADO OU CONTROLE: um comanda e o outro fica de reserva. Se o escolhido cair, o jogo para na hora e o reserva assume com um botão */
let aparelho = guarda.le('aparelho', null), infoPad = false; if (!['teclado', 'controle'].includes(aparelho)) aparelho = null;
const nomeTeclado = toque ? 'Tela' : 'Teclado', APARELHOS = [['teclado', nomeTeclado], ['controle', 'Controle']], rotulo = () => (aparelho || (pad.tipo ? 'controle' : 'teclado')) === 'controle' ? pad.marca || 'xbox' : '';
const semAparelho = () => aparelho === 'controle' && !pad.g;
function pintaAparelho() { const a = aparelho || (pad.tipo ? 'controle' : 'teclado'); for (const i of ['aparelhos', 'cAparelho', 'pAparelho']) for (const b of $(i).children) b.setAttribute('aria-pressed', b.dataset.id === a); $('avisoAparelho').hidden = !(a === 'controle' && !pad.g); $('avisoAparelho').textContent = 'Nenhum controle encontrado. Ligue o controle e aperte qualquer botão nele.'; if (rotulo() !== pintaAparelho.antes) { pintaAparelho.antes = rotulo(); poeChips(); poeTabela(); if (treino && !$('licao').hidden) pintaLicao(); } }
function mudaAparelho(a) { aparelho = a; pad.tipo = a === 'controle' ? pad.marca || 'xbox' : ''; guarda.poe('aparelho', a); solta(); pintaAparelho(); }
/* controle sumiu: só pausa. Quem apertar Continuar, teclado ou controle, passa a comandar */
function caiuControle() { if (jogando()) pausa(true); }
function assume() { if (pad.tipo && pad.g) { if (aparelho !== 'controle') mudaAparelho('controle'); } else if (semAparelho()) mudaAparelho('teclado'); }
addEventListener('gamepaddisconnected', e => { if (aparelho === 'controle' && e.gamepad.index === pad.i) { pad.g = null; caiuControle(); } pintaAparelho(); }); addEventListener('gamepadconnected', () => pintaAparelho());
function vigia() { if (jogando() && semAparelho()) caiuControle(); }
function menuControle() {
  if (!pad.g || jogando() || !painel) return; const l = [...painel.querySelectorAll('button:not(:disabled),summary,input')].filter(e => e.offsetParent), i = l.indexOf(document.activeElement);
  if (painel === $('botoes')) { const y = pad.g.axes[1] || 0; painel.scrollTop += (Math.abs(y) > .2 ? y : aperta(13) ? 1 : aperta(12) ? -1 : 0) * 11; }
  /* numa barra, esquerda e direita mexem nela; cima e baixo trocam de barra */
  const foca = document.activeElement; if (foca?.type === 'range' && painel.contains(foca)) { const ex = pad.g.axes[0] || 0, s = aperta(15) || ex > .4 ? 1 : aperta(14) || ex < -.4 ? -1 : 0; if (s) { foca.value = +foca.value + s; foca.dispatchEvent(new Event('input')); pad.antes[40] = pad.antes[41] = true; return; } }
  if (novo(40)) l[(i + 1) % l.length]?.focus(); if (novo(41)) l[(i - 1 + l.length) % l.length]?.focus();
  /* Start continua, começa ou avança; A confirma; B volta */
  if (novo(9)) { if (pausado) pausa(false); else (painel.querySelector('.forte:not([hidden]):not(:disabled)') || $('jOnline')).click(); } else if (telas.pad(novo, painel.id)) {} else if (novo(0)) { if (i < 0) l[0]?.focus(); else l[i].click(); } else if (novo(1)) volta();
}

/* ================= A CADA QUADRO ================= */
const foco = { x: 0, z: 0 }, alvo = new THREE.Vector3(), pos = new THREE.Vector3(0, 3, 14), olho = new THREE.Vector3(), v3 = new THREE.Vector3(); let tt = 0, corte = true, inclinada = 0, faseCam = '';
function passoOnline(dt) {
  espelho.acerta(); if (!espelho || !['partida', 'intervalo'].includes(fase)) return; if (espelho.pausada) { resto = 0; pintaEspera(); $('semRede').hidden = true; return; } if (pausado || fase !== 'partida') { ctl.x = ctl.z = 0; ctl.corre = ctl.chute = ctl.rasteiro = ctl.segura = ctl.passe = false; ctl.drible = null; } else leControles(); $('semRede').hidden = !espelho.parado; resto = Math.min(.25, resto + dt);
  while (resto >= 1 / 60) { resto -= 1 / 60; espelho.tica(ctl); ctl.passe = ctl.troca = false; ctl.drible = null; } trilhaDaBola();
}
function passo(dt) {
  if (espelho) return passoOnline(dt); if (fase !== 'partida' || !partida) return; if (contagem > 0) return passaContagem(dt); leControles(); let k = 1; if (lento > 0) { lento -= dt; k = .3; } resto += dt * k; let n = 0;
  while (resto >= 1 / 60 && n++ < 4 && fase === 'partida') { resto -= 1 / 60; partida.passo(1 / 60, ctl); ctl.passe = ctl.troca = false; ctl.drible = null; } if (resto > .1) resto = 0;
  trilhaDaBola(); if (partida.treino) olhaLicao();
  if (tt - ultimaFoto > 2) guardaJogo();
}
function trilhaDaBola() {
  const b = partida.b; if (!partida.dono && Math.hypot(b.vx, b.vz) > 9) { trilha.unshift([b.x, b.y, b.z]); trilha.length = Math.min(trilha.length, 18); } else trilha.length = Math.max(0, trilha.length - 2);
  luz(partida.treino ? 0 : volei() ? Math.min(1, (partida.tempo - 1 + Math.max(...partida.gols) / partida.alvo) / partida.alvos.length) : Math.min(1, (partida.tempo - partida.relogio / partida.dur) / partida.campo.tempos));
}
function desenhaPartida(dt) {
  const P = partida, b = P.b; P.js.forEach((p, i) => {
    const q = bonecos[i]; q.g.position.set(p.x, p.y, p.z); q.g.rotation.y = p.r; q.v = Math.hypot(p.vx, p.vz);
    if (fase === 'fecho') q.pose = 'pe'; else if (fase !== 'fim') q.pose = P.est === 'gol' || (P.est === 'ponto' && !p.mov) ? (p.time === P.quemFez ? 'festa' : 'pe') : p.stun > 0 && !p.mov ? p.caiu ? 'senta' : 'susto' : 'pe'; q.mexe(dt * (lento > 0 ? .3 : 1), p.mov);
    const a = aneis[i], eu = p === P.ativo; a.visible = fase === 'partida'; a.position.set(p.x, (p.chao ?? p.y) + .02, p.z); a.material.color.set(corDe[p.time].anel); a.material.opacity = eu ? 1 : .5; a.scale.setScalar(eu ? 1.18 : .9);
  });
  aneis.forEach((m, i) => { if (i >= P.js.length) m.visible = false; }); goleirosV.forEach((g, i) => { if (P.goleiros[i]) g.mexe(P.goleiros[i], dt * (lento > 0 ? .3 : 1)); }); const s = P.ativo; seta.visible = fase === 'partida'; seta.position.set(s.x, s.y + 1.95 + Math.sin(tt * 5) * .05, s.z); seta.rotation.y = tt * 2;
  const dx = b.x - bola.position.x, dz = b.z - bola.position.z, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 2) { v3.set(dz / d, 0, -dx / d); bola.rotateOnWorldAxis(v3, d / CAMPO.R); } bola.position.set(b.x, b.y, b.z); bola.visible = true;
  rastro.forEach((m, i) => { const t = fase === 'fecho' ? null : trilha[i * 2 + 1]; m.visible = !!t; if (t) m.position.set(...t); });
  if (volei()) { const t = P.noAr() ? Math.max(0, P.cai(P.chao(b.z) + QUADRA.R)) : 0; mira.visible = P.noAr(); if (mira.visible) { const q = P.em(t), tc = P.cai(fute() ? 2.12 : 2.5), sua = P.resp === s && P.tq(meuTime()) >= 1, ja = sua && tc >= .16 && tc <= .56; mira.position.set(q.x, P.chao(q.z) + .03, q.z); mira.scale.setScalar(1 + Math.min(1.6, Math.max(0, sua ? tc : t * .5)) * 1.1); mira.material.color.set(ja ? '#5fe07a' : P.fora(q) ? '#ff5a45' : '#ffc93c'); } return; }
  mira.material.color.set('#ffc93c'); const cai = P.noAr() && P.est === 'jogo' && b.y > .8; mira.visible = cai; if (cai) { const q = P.em(P.cai(P.chao(b.z) + CAMPO.R)); mira.position.set(q.x, P.chao(q.z) + .03, q.z); mira.scale.setScalar(1 + Math.sin(tt * 12) * .12); }
}
function desenha(dt) {
  tt += dt; if (juiz.ocupado) passaJuiz(dt); const naRua = partida && ['partida', 'intervalo', 'fecho', 'fim'].includes(fase); if (naRua) desenhaPartida(dt); else { bonecos.forEach(b => b.mexe(dt)); [...aneis, ...rastro, mira, seta].forEach(m => { m.visible = false; }); const c = bonecos[etapa ? mate : quem]; if (fase === 'escolha' && c) bola.position.set(c.g.position.x + .3, .15 + Math.abs(Math.sin(tt * 4)) * .35, c.g.position.z + .45); else bola.position.set(meio() + .1, .15, 1.3); bola.visible = true; }
  festa -= dt; publico.forEach((b, i) => { b.v = 0; b.pose = festa > 0 && b.base === 'pe' ? 'festa' : b.base; b.anda(dt); b.g.rotation.y = naRua ? Math.atan2(partida.b.x - b.g.position.x, partida.b.z - b.g.position.z) * .8 : 0; }); cuidaJuiz(dt, naRua);
  for (const m of po) if (m.t > 0) { m.t -= dt; m.v[1] -= 6 * dt; m.position.x += m.v[0] * dt; m.position.y = Math.max(.05, m.position.y + m.v[1] * dt); m.position.z += m.v[2] * dt; m.material.opacity = m.t * 1.6; m.visible = m.t > 0; }
  for (const r of [...redes, ...golsG]) { if (r.t > 0) r.t -= dt; const k = Math.max(0, r.t); r.l.scale.x = 1 + Math.sin(tt * 34) * k * .16 + k * .12; }
  enfeite.anima(calmo ? 0 : tt, naRua && partida.vento); if (naRua && mapa.areia) partida.js.forEach(enfeite.pisa); camera(dt, naRua); rend.render(cena, cam);
}
/* a cena do fim: o juiz anda, leva a bola e a turma abre espaço */
function passaJuiz(dt) { juiz.encerra(dt); if (juiz.f) Object.assign(partida.b, { x: juiz.f.bola.x, y: juiz.f.bola.y, z: juiz.f.bola.z }); const j = juiz.b.g.position; for (const p of partida.js) { /* a turma abre espaço para o juiz */ const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz) || 1; if (d < 1.7) { p.x += dx / d * dt * 2.4; p.z += dz / d * dt * 2.4; } p.r = Math.atan2(-dx, -dz); } }
function cuidaJuiz(dt, naRua) {
  if (['fecho', 'fim'].includes(fase)) return;
  if (naRua) volei() ? juiz.segue(dt, 1.1, partida.b.x, partida.b.z) : juiz.segue(dt, partida.b.x, partida.b.x, partida.b.z); else { mapa.areia ? juiz.vai(0, -5.75) : juiz.vai(meio() + 1.75, -4.75); juiz.segue(dt, null, 0, 6); }
  if (tPiu > 0) tPiu -= dt;
}
function camera(dt, naRua) {
  let perto = .1; /* corta o que ficar entre a câmera e a rua quando ela recua muito */
  const W = innerWidth, H = innerHeight, pe = porTras(); cam.aspect = W / H; let fov = 40, ox = 0, oy = 0; const muda = faseCam !== (naRua ? 'rua' + pe : fase); faseCam = naRua ? 'rua' + pe : fase;
  if (naRua && ['fecho', 'fim'].includes(fase)) { /* fecha no juiz com a bola */
    const p = juiz.b.g.position; fov = W > H ? 38 : 56; alvo.set(p.x + (fase === 'fim' && W > 900 ? 2.7 : 0), .75, p.z); pos.set(p.x * .86, 2.7, p.z + 7.2);
  } else if (naRua && volei()) { /* a quadra é pequena: a câmera quase não sai do lugar */
    const b = partida.b, s = partida.sent(meuTime()), k = 1 - Math.exp(-2.6 * dt), deitada = W > H; foco.x += (Math.max(-7, Math.min(7, b.x)) - foco.x) * k; foco.z += (b.z - foco.z) * k;
    if (pe) { fov = deitada ? 46 : 66; pos.set(-s * ((deitada ? 14.4 : 14.8) + (mapa.areia ? 1 : 0)), deitada ? 5.4 : 6.4, foco.z * .22); alvo.set(s * (deitada ? 1.2 : .8), deitada ? .95 : .7, foco.z * .2); oy = H * (deitada ? .085 : .14); }
    else { /* de lado: a distância sai da largura da tela, para as duas linhas de fundo e quem saca sempre caberem */
      const meia = mapa.areia ? 9.3 : 8.7, estreita = Math.max(0, Math.min(1, (1.5 - cam.aspect) / .9)); fov = lerp(38, 54, estreita); const d = meia / (Math.tan(fov * Math.PI / 360) * cam.aspect), alto = lerp(.36, .62, estreita); pos.set(0, 1 + d * alto, 3.5 + d * Math.sqrt(1 - alto * alto)); alvo.set(0, lerp(1.15, .6, estreita), 0); oy = H * .1 * estreita; perto = mapa.areia ? .1 : Math.max(.1, d * .5); }
    if (tremor > 0) { tremor -= dt; if (!calmo) alvo.y += Math.sin(tt * 60) * tremor * .1; }
  } else if (naRua) {
    const b = partida.b, s = partida.sent(meuTime()), k = 1 - Math.exp(-3.6 * dt), lim = (v, a) => Math.max(-a, Math.min(a, v)), ax = partida.dono ? partida.sent(partida.dono) * 1.2 : 0, gol = partida.est === 'gol';
    foco.x += (lim(b.x + ax, pe ? 12 : jogo === 'travinha' ? 8.2 : 9.4) - foco.x) * k; foco.z += (b.z - foco.z) * k;
    const pen = partida.nosPenaltis, areia = jogo === 'praia'; if (pen) { /* pênalti: de trás de quem bate */ const X = partida.campo.X; fov = W > H ? 42 : 62; pos.set(X - 13, 3.9, 2.6); alvo.set(X - .5, .9, -.25); }
    else if (areia && !pe) { fov = Math.max(gol ? 34 : 39, Math.min(68, 2 * Math.atan(.34 / cam.aspect) * 180 / Math.PI)); pos.set(foco.x * .9, 8.6, 17.6 + foco.z * .3); alvo.set(foco.x, .4, -.6 + foco.z * .5); oy = -H * .04; }
    else if (pe) { const deitada = W > H; fov = deitada ? 46 : 60; pos.set(lim(foco.x - s * (deitada ? 8 : 7.6), 15.8), deitada ? 4.1 : 4, foco.z * .55); alvo.set(foco.x + s * 3.4, deitada ? .5 : .2, foco.z * .7); oy = deitada ? 0 : H * .07; } else { fov = Math.max(gol ? 32 : 37, Math.min(66, 2 * Math.atan(.3 / cam.aspect) * 180 / Math.PI)); pos.set(foco.x * .94, 6.1, 13.4 + foco.z * .15); alvo.set(foco.x, .55, -.3 + foco.z * .22); oy = -H * .07; }
    if (tremor > 0) { tremor -= dt; if (!calmo) { alvo.y += Math.sin(tt * 60) * tremor * .12; alvo.x += Math.cos(tt * 47) * tremor * .1; } }
  } else { /* menus: cabe a turma toda no pedaço de tela que sobrou */
    const r = painel?.getBoundingClientRect(), lado = r && r.height > H * .9 && r.width < W * .8, fx = lado ? 1 - r.width / W : 1, fy = r && !lado ? Math.max(.24, 1 - r.height / H) : 1; ox = lado ? -r.width / 2 : 0; oy = r && !lado ? (1 - fy) * H / 2 : 0; fov = 36; const t = Math.tan(fov * Math.PI / 360), larg = 6.6, alt = 2.5, d = Math.max(larg / (2 * t * cam.aspect * fx), alt / (2 * t * fy)); alvo.set(meio(), .95, 0); pos.set(meio() + Math.sin(tt * .25) * .5, 1.1 + d * .13, d * .98); }
  if (naRua && fase === 'partida') oy += rodape * .5; /* sobe a imagem para a barra de botões não cobrir ninguém */
  if (naRua && !['fecho', 'fim'].includes(fase)) { /* gira em volta do ponto que a câmera olha */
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
  if (P.treino) { $('relogio').textContent = 'Livre'; $('tempoN').textContent = P.js.length > 1 ? 'Com a dupla' : 'Sozinho'; } else if (vo) { $('relogio').textContent = P.alvos.length > 1 ? `${P.sets[0]} x ${P.sets[1]}` : 'Até ' + P.alvo; $('relogio').classList.remove('pouco'); $('tempoN').textContent = P.alvos.length > 1 ? `${P.tempo}º set, até ${P.alvo}` : 'Set único'; }
  else { const s = Math.ceil(P.relogio); $('relogio').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').classList.toggle('pouco', s <= 20); $('tempoN').textContent = P.extra ? 'Prorrogação' : P.tempo + (jogo === 'praia' ? 'º período' : 'º tempo'); if (P.nosPenaltis) { $('relogio').textContent = P.pen.g.join(' x '); $('tempoN').textContent = 'Pênaltis'; } }
  $('avisoLinha').hidden = !(P.campo?.um && !P.limpo && P.dono?.time === meuTime() && P.est === 'jogo');
  P.js.forEach((p, i) => { v3.set(p.x, p.y + 1.66, p.z).project(cam); const n = nomes[i], ok = Math.abs(v3.x) < 1.05 && v3.z < 1; n.hidden = !ok; if (ok) n.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight - (p === P.ativo ? 22 : 0)}px) translate(-50%,-100%)`; n.classList.toggle('eu', p === P.ativo); });
  const a = P.ativo, c = $('carga'), tem = P.dono === a; v3.set(a.x, a.y - .1, a.z).project(cam); c.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight + 10}px) translate(-50%,0)`; c.hidden = P.carga < 0 && a.fol > .98; const f = P.carga >= 0; c.className = f ? vo ? P.carga > .87 ? 'forca saque passou' : 'forca saque' : ctl.rasteiro ? 'forca raso' : P.carga > .84 ? 'forca passou' : 'forca' : a.cansado ? 'cansado' : ''; c.firstElementChild.style.width = (f ? P.carga : a.fol) * 100 + '%';
  if (vo) { const saca = P.est === 'saque' && P.sacador === a, nossa = P.est === 'rali' && P.ladoDe === meuTime(), k = P.tq(meuTime()), q = 'v' + (saca ? 's' : nossa ? P.resp === a ? k : 'n' : 'd') + P.solo + P.viagem; if (q !== hudA) { hudA = q; document.body.dataset.bola = 'tem'; $('bChute').firstElementChild.textContent = saca ? 'Sacar' : nossa ? 'Atacar' : fute() || simples() ? 'Espere' : 'Bloqueio'; $('bPasse').firstElementChild.textContent = 'Toque'; $('bPasse').classList.toggle('apagado', saca || !nossa); const pode = { cortar: nossa && k < 2, modo: saca, shark: nossa, largada: nossa }; [...$('dribles').children].forEach((b, i) => b.classList.toggle('pode', !!pode[chips()[i]?.[0]])); $('modoSaque').lastElementChild.textContent = P.viagem ? 'viagem' : 'copinho'; $('modoSaque').classList.toggle('agora', saca); } return; }
  const ar = !simples() && !P.dono && P.noAr(), modo = tem ? 'tem' : P.dono?.time === meuTime() ? 'nossa' : ar ? 'ar' : P.dono ? 'defesa' : 'solta', q = modo + (P.solo ? 's' : ''); if (q !== hudA) { hudA = q; document.body.dataset.bola = modo; $('bChute').firstElementChild.textContent = modo === 'defesa' ? 'Bote' : modo === 'ar' ? 'Bicicleta' : 'Chute'; $('bPasse').firstElementChild.textContent = tem || P.solo && modo !== 'nossa' ? 'Passe' : P.solo ? 'Pedir' : 'Trocar'; $('bPasse').classList.toggle('apagado', P.solo && !tem && modo !== 'nossa'); }
}
function tamanho() { rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); corte = true; rodape = 0; } addEventListener('resize', tamanho); tamanho();
let antes = 0, media = 16, nq = 0; function quadro(t) { if (!window.__parado) requestAnimationFrame(quadro); const bruto = t - antes; antes = t; const dt = Math.min(.05, bruto / 1000); lePad(); menuControle(); vigia(); if (!pausado || espelho) { const on = espelho; passo(dt); if (on && on === espelho && fase !== 'fecho' && fase !== 'fim') { on.veste(dt); desenha(dt); letreiros(); on.despe(); } else { desenha(dt); letreiros(); } } if (bruto < 200) media += (bruto - media) * .04; if (++nq > 90 && media > 27 && escala > .8) { escala = Math.max(.8, escala * .85); rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); nq = 0; } }

/* ================= BOTÕES ================= */
const rosto = d => { const h = d.cabelo, x = { coques: `<circle cx="9" cy="9" r="6" fill="${h}"/><circle cx="31" cy="9" r="6" fill="${h}"/>`, tranca: `<path d="M7 20v14M33 20v14" stroke="${h}" stroke-width="6" stroke-linecap="round"/>`, black: `<circle cx="20" cy="16" r="16" fill="${h}"/>` }[d.estilo] || '', topo = d.estilo === 'bone' ? `<path d="M7 18a13 13 0 0 1 26 0h5v3H7z" fill="${d.extra}"/>` : `<path d="M6 20a14 14 0 0 1 28 0c-4-5-8-6-14-6s-10 1-14 6z" fill="${h}"/>`; return `<svg viewBox="0 0 40 40" aria-hidden="true">${x}<circle cx="20" cy="22" r="13" fill="${d.pele}"/>${topo}<circle cx="15" cy="23" r="2" fill="#1d1412"/><circle cx="25" cy="23" r="2" fill="#1d1412"/><path d="M15 28q5 4 10 0" stroke="#7c2f2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; };
const grupo = (id, itens, atual, faz) => { const pinta = v => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.id === v); }; $(id).replaceChildren(...itens.map(([k, n, c]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.textContent = n; if (c) { const i = document.createElement('i'); i.style.background = c; b.prepend(i); } b.onclick = () => { pinta(k); faz(k); }; return b; })); pinta(atual); };
const pintaMenus = () => { pintaEstilo(); for (const [i, v] of [['estilos', estilo], ['niveis', nivel], ['formatos', formato], ['cores', cor]]) for (const b of $(i).children) b.setAttribute('aria-pressed', b.dataset.id === v); pintaComando(); };
grupo('niveis', Object.entries(NIVEIS).map(([k, n]) => [k, n.nome]), nivel, k => { nivel = k; guarda.poe('nivel', k); });
grupo('estilos', [['simples', 'Simples'], ['completo', 'Completo']], 'completo', k => { estilo = k; guarda.poe('estilo', k); poeChips(); poeTabela(); pintaEstilo(); }); const pintaEstilo = () => { $('dicaEstilo').textContent = volei() ? simples() ? 'Só saque, toque e ataque.' : fute() ? 'Saque, toque, ataque, corte de segunda, shark attack, pingo e peixinho.' : 'Saque viagem e copinho, toque, ataque, corte de segunda, largada, bloqueio e peixinho.' : simples() ? 'Só passe e chute.' : 'Passe, chute, bicicleta e todos os dribles.'; };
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
$('abreAjuste').onclick = abreAjuste; $('fechaAjuste').onclick = () => pausa(false); $('zeraAjuste').onclick = () => { delete angulos[jogo + '-' + visao]; guarda.poe('angulos', angulos); mostraAgora(); pintaAjuste(); $('eixoInclina').focus({ preventScroll: true }); };
grupo('ajusteVisao', VISOES, visao, k => { trocaVisao(k); mostraAgora(); pintaAjuste(); });
grupo('visoes', VISOES, visao, trocaVisao); $('trocaCam').onclick = e => { trocaVisao(); if (!pausado) e.currentTarget.blur(); };
/* O QUE CADA BOTÃO FAZ. Lista única: dela saem a tabela do menu e a barra fixa do computador, então as duas nunca ficam diferentes.
   [nome, explicação (só no menu), Xbox, PlayStation, tecla, outra tecla, quando vale, modo]
   quando: em que momento do lance a ação acende na barra ('' = sempre). modo: só aparece controlando a 'dupla' ou no 'solo' */
const BOTOES = { bola: [
  ['Com a bola', [['Chute', 'segure para dar força', 'X', '□', 'J', 'espaço', 'tem parada'], ['Chute rasteiro', 'segure junto com o chute', 'RB', 'R1', 'Q', '', 'tem parada'], ['Passe', '', 'A', '✕', 'X', 'Enter', 'tem parada'], ['Pedalada', '', 'Y', '△', 'U', '1', 'tem'], ['Elástico', '', 'B', '○', 'I', '2', 'tem'], ['Caneta', '', 'LB', 'L1', 'O', '3', 'tem'], ['Lençol', '', 'LT', 'L2', 'P', '4', 'tem'], ['Roleta', 'gira com a bola no pé', '↓', '↓', 'K', '5', 'tem'], ['Drible da vaca', 'bola de um lado, você do outro', '←', '←', 'L', '6', 'tem'], ['Carretilha', 'calcanhar por cima de todo mundo', '→', '→', 'H', '7', 'tem']]],
  ['Bola no alto', [['Bicicleta', 'ou voleio, se vier baixa', 'X', '□', 'J', 'espaço', 'ar']]],
  ['Sem a bola', [['Bote', '', 'X', '□', 'J', 'espaço', 'defesa'], ['Trocar jogador', '', 'LB', 'L1', 'X', 'Enter', 'defesa solta ar', 'dupla'], ['Pedir a bola', '', 'A', '✕', 'X', 'Enter', 'nossa', 'solo']]],
  ['Sempre', [['Andar', '', 'Alavanca', 'Alavanca', 'WASD', 'setas', ''], ['Correr', 'segure; gasta fôlego', 'RT', 'R2', 'Shift', '', ''], ['Times', 'segure para ver', '↑', '↑', 'Tab', '', ''], ['Câmera', '', 'View', 'Share', 'V', '', ''], ['Pausar', '', 'Start', 'Options', 'Esc', '', '']]]
], volei: [
  ['No saque', [['Sacar', 'segure e solte na faixa verde', 'X', '□', 'N', 'espaço', 'saque'], ['Modo de saque', 'viagem ou copinho', 'Y', '△', 'M', '', 'saque']]],
  ['Bola do seu lado', [['Toque', 'acima do peito sai toque, abaixo sai manchete; segure para o peixinho', 'A', '✕', 'Espaço', '', 'seu'], ['Cortar', 'ataca em vez de levantar', 'B', '○', 'B', '', 'segunda'], ['Atacar', 'pula e bate na bola levantada', 'X', '□', 'N', '', 'terceira'], ['Largada', 'finge que bate e põe a bola atrás da rede', 'RT', 'R2', 'G', '', 'seu']]],
  ['Bola do outro lado', [['Bloqueio', 'perto da rede', 'X', '□', 'N', '', 'outro'], ['Trocar jogador', '', 'LB', 'L1', 'L', '', 'seu outro', 'dupla']]],
  ['Sempre', [['Andar e mirar', '', 'Alavanca', 'Alavanca', 'WASD', 'setas', ''], ['Times', 'segure para ver', '↑', '↑', 'Tab', '', ''], ['Câmera', '', 'View', 'Share', 'V', '', ''], ['Pausar', '', 'Start', 'Options', 'Esc', '', '']]]
], futvolei: [
  ['No saque', [['Sacar', 'segure e solte na faixa verde', 'X', '□', 'N', 'espaço', 'saque']]],
  ['Bola do seu lado', [['Toque', 'pé, coxa, peito ou cabeça, conforme a altura; segure para o peixinho', 'A', '✕', 'Espaço', '', 'seu'], ['Cortar', 'ataca em vez de levantar', 'B', '○', 'B', '', 'segunda'], ['Atacar', 'cabeceia a bola levantada', 'X', '□', 'N', '', 'terceira'], ['Shark attack', 'sola do pé por cima da rede: mais forte e mais arriscado', 'Y', '△', 'M', '', 'seu'], ['Pingo', 'põe a bola de leve atrás da rede', 'RT', 'R2', 'G', '', 'seu']]],
  ['Bola do outro lado', [['Trocar jogador', '', 'LB', 'L1', 'L', '', 'seu outro', 'dupla']]],
  ['Sempre', [['Andar e mirar', '', 'Alavanca', 'Alavanca', 'WASD', 'setas', ''], ['Times', 'segure para ver', '↑', '↑', 'Tab', '', ''], ['Câmera', '', 'View', 'Share', 'V', '', ''], ['Pausar', '', 'Start', 'Options', 'Esc', '', '']]]
] };
const botoesDe = () => BOTOES[fute() ? 'futvolei' : volei() ? 'volei' : 'bola'], SO_COMPLETO = ['Pedalada', 'Elástico', 'Caneta', 'Lençol', 'Roleta', 'Drible da vaca', 'Carretilha', 'Bicicleta', 'Modo de saque', 'Cortar', 'Bloqueio', 'Largada', 'Pingo', 'Shark attack'];
const SEM_RIVAL = ['Bote', 'Bloqueio'], SOZINHO = [...SEM_RIVAL, 'Passe', 'Pedir a bola', 'Trocar jogador']; /* o que não existe no treino */
const lista = () => botoesDe().map(([t, l]) => [t, l.filter(q => !(simples() && SO_COMPLETO.includes(q[0])) && !(treino && !espelho && (treino === 1 ? SOZINHO : SEM_RIVAL).includes(q[0])) && (!q[7] || q[7] === (espelho || treino === 1 ? 'solo' : comando)))]).filter(([, l]) => l.length);
const poeTabela = () => { $('tabBotoes').innerHTML = '<thead><tr><th scope="col">Ação</th><th scope="col">Xbox</th><th scope="col">PlayStation</th><th scope="col">Teclado</th></tr></thead>' + lista().map(([t, l]) => `<tbody><tr><th colspan="4" scope="rowgroup">${t}</th></tr>${l.map(([n, e, x, p, k, k2]) => `<tr><td><b>${n}</b>${e ? `<small>${e}</small>` : ''}</td><td><kbd>${x}</kbd></td><td><kbd>${p}</kbd></td><td><kbd>${k}</kbd>${k2 ? ` ou ${k2}` : ''}</td></tr>`).join('')}</tbody>`).join(''); poeLegenda(); };
/* a barra fixa: só aparece com mouse (computador). As teclas mudam sozinhas quando você pega o controle */
const medeRodape = () => { rodape = toque ? 0 : $('legenda').offsetHeight; };
function poeLegenda() { const c = rotulo() === 'ps' ? 3 : rotulo() ? 2 : 4; $('legenda').innerHTML = lista().flatMap(([, l]) => l).map(q => `<li data-quando="${q[6]}"><span>${q[0]}</span><kbd>${q[c]}</kbd></li>`).join(''); momento = ''; medeRodape(); }
function acende() {
  const P = partida, a = P.ativo; let m; if (volei()) m = P.est === 'saque' ? P.sacador === a ? 'saque' : '' : P.est === 'rali' ? P.ladoDe === meuTime() ? P.tq(meuTime()) === 2 ? 'seu terceira' : 'seu segunda' : 'outro' : '';
  else { const tem = P.dono === a; m = tem ? a.parado > 0 ? 'parada' : 'tem' : P.dono?.time === meuTime() ? 'nossa' : P.dono ? 'defesa' : P.noAr() ? 'ar' : 'solta'; }
  if (!rodape) medeRodape(); if (m === momento) return; momento = m; const l = m.split(' '); for (const e of $('legenda').children) { const q = e.dataset.quando; e.classList.toggle('agora', !!q && q.split(' ').some(k => l.includes(k))); e.classList.toggle('sempre', !q); }
}
let deOnde = 'pausa'; function abreBotoes(de) { deOnde = de; mostra('botoes'); $('botoes').scrollTop = 0; $('fechaBotoes').focus({ preventScroll: true }); } function fechaBotoes() { mostra(deOnde); $(deOnde === 'pausa' ? 'verBotoes' : 'menuBotoes').focus(); }
$('verBotoes').onclick = () => abreBotoes('pausa'); $('menuBotoes').onclick = () => abreBotoes('menu'); $('fechaBotoes').onclick = fechaBotoes;
$('rostos').replaceChildren(...CRAQUES.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = rosto(d); const s = document.createElement('span'); s.textContent = d.nome; b.append(s); b.onclick = () => apresenta(i); return b; }));
$('continuar').onclick = () => continua('salvo'); $('jOnline').onclick = () => { som.liga(); telas.abre(); }; for (const b of document.querySelectorAll('#inicio [data-jogo]')) b.onclick = () => { som.liga(); menu(b.dataset.jogo); };
$('jogar').onclick = () => { som.liga(); abreMapa(); }; $('vaiCraque').onclick = () => escolha(0); for (const b of $('oculosOp').children) b.onclick = () => { oculos = b.dataset.id === 'sim'; guarda.poe('oculos', oculos); fila(); pintaMapa(); }; $('voltarInicio').onclick = inicio; $('vaiJogo').onclick = () => etapa ? comeca() : escolha(1);
$('pausar').onclick = () => pausa(true); $('voltar').onclick = () => pausa(false); $('reiniciar').onclick = () => comeca(); $('deNovo').onclick = () => sala ? telas.mostraSala() : comeca(); $('sair').onclick = $('fimInicio').onclick = () => espelho || sala ? telas.sai() : inicio(); $('trocar').onclick = () => { abreMapa(); };
$('segundo').onclick = () => { fase = 'partida'; partida.segundoTempo(); mostra(''); document.activeElement?.blur?.(); fala('Trocou de lado!', 'viu'); corte = true; };
/* ================= SOM ================= */
const mesa = (() => { const p = { musica: [true, 45], efeitos: [true, 80], torcida: [true, 70] }, g = guarda.le('sons', null), m = guarda.le('mudo', false); for (const k in p) { if (Array.isArray(g?.[k]) && Number.isFinite(g[k][1])) p[k] = [!!g[k][0], Math.max(0, Math.min(100, g[k][1]))]; else if (m) p[k][0] = false; } return p; })();
const CANAIS = [['musica', 'Música'], ['efeitos', 'Efeitos'], ['torcida', 'Torcida e narrador']]; som.mesa(mesa);
$('mesa').replaceChildren(...CANAIS.map(([k, n]) => { const d = document.createElement('div'); d.className = 'canal'; d.innerHTML = `<label for="vol-${k}"><b>${n}</b><output></output></label><input id="vol-${k}" type="range" min="0" max="100" step="1"><button type="button" role="switch" aria-label="${n}"></button>`; const [l, i, b] = d.children, o = l.lastElementChild; let tp; const pinta = () => { const [liga, v] = mesa[k]; i.value = v; o.textContent = liga ? v + '%' : 'desligado'; b.setAttribute('aria-checked', liga); b.textContent = liga ? 'Ligado' : 'Desligado'; d.classList.toggle('off', !liga); }; const muda = () => { guarda.poe('sons', mesa); som.liga(); som.mesa(mesa); pinta(); clearTimeout(tp); if (mesa[k][0]) tp = setTimeout(() => som.prova(k), 180); };
  i.addEventListener('input', () => { mesa[k] = [true, +i.value]; muda(); }); b.onclick = () => { mesa[k] = [!mesa[k][0], mesa[k][1] || 50]; muda(); }; pinta(); return d; }));
let somDe = 'pausa'; function abreSons(de) { somDe = de; mostra('sons'); $('vol-musica').focus({ preventScroll: true }); } function fechaSons() { mostra(somDe); $(somDe === 'pausa' ? 'som' : 'menuSom').focus(); } $('som').onclick = () => abreSons('pausa'); $('menuSom').onclick = () => abreSons('menu'); $('fechaSom').onclick = fechaSons;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => som.liga(), { capture: true });

/* ================= TREINO ================= */
/* o que praticar em cada jogo: [ação, nome na lista BOTOES, só com a dupla] */
const licoesDe = () => LICOES[volei() && simples() ? 'redeSimples' : fute() ? 'futvolei' : volei() ? 'volei' : simples() ? 'simples' : 'bola'];
const LICOES = { redeSimples: [['saque', 'Sacar'], ['toque', 'Toque'], ['ataque', 'Atacar']], simples: [['corre', 'Correr'], ['passe', 'Passe', 1], ['chute', 'Chute'], ['raso', 'Chute rasteiro']], futvolei: [['saque', 'Sacar'], ['toque', 'Toque'], ['ataque', 'Atacar'], ['shark', 'Shark attack'], ['corta', 'Cortar'], ['largada', 'Pingo'], ['peixe', 'Toque']], bola: [['corre', 'Correr'], ['passe', 'Passe', 1], ['chute', 'Chute'], ['raso', 'Chute rasteiro'], ['pedalada', 'Pedalada'], ['elastico', 'Elástico'], ['caneta', 'Caneta'], ['lencol', 'Lençol'], ['roleta', 'Roleta'], ['vaca', 'Drible da vaca'], ['carretilha', 'Carretilha'], ['aereo', 'Bicicleta']], volei: [['saque', 'Sacar'], ['modo', 'Modo de saque'], ['toque', 'Toque'], ['ataque', 'Atacar'], ['corta', 'Cortar'], ['largada', 'Largada'], ['peixe', 'Toque']] };
const DICA = { largada: 'no lugar de atacar, põe a bola atrás da rede', corre: 'segure e ande', chute: 'segure para dar força e solte', raso: 'segure junto com o chute', lencol: 'joga a bola por cima', roleta: 'gira protegendo a bola', vaca: 'bola de um lado, você do outro', carretilha: 'calcanhar por cima', shark: 'no lugar de atacar, com a bola levantada', aereo: 'com a bola no alto, depois do lençol', caneta: 'empurra e busca na frente', saque: 'segure e solte na faixa verde', toque: 'quando a bola vier', ataque: 'na terceira bola, com ela no alto', corta: 'na segunda bola, em vez de levantar', peixe: 'Peixinho: segure com a bola longe de você' };
let licoes = [], correu = 0; const ACOES = new Set();
function abreLicoes() { licoes = licoesDe().filter(l => !l[2] || treino === 2); correu = 0; ACOES.clear(); $('licao').hidden = false; pintaLicao(); }
function pintaLicao() { const total = licoesDe().filter(l => !l[2] || treino === 2).length, l = licoes[0], [b, s, k] = $('licao').children; k.hidden = !l; if (!l) { b.textContent = 'Treino completo'; s.textContent = 'Você já fez de tudo. Continue à vontade.'; return; } const q = botoesDe().flatMap(g => g[1]).find(x => x[0] === l[1]); b.textContent = `${total - licoes.length + 1} de ${total}`; s.textContent = l[0] === 'corre' && toque && !rotulo() ? 'Correr: empurre a alavanca até o fim' : l[0] === 'peixe' ? DICA.peixe : l[1] + (DICA[l[0]] ? ': ' + DICA[l[0]] : ''); k.textContent = q[rotulo() === 'ps' ? 3 : rotulo() ? 2 : 4]; }
function anotaTreino(e, d) { const t = d?.tipo, a = e === 'passe' ? 'passe' : e === 'comeco' ? t : e === 'bicicleta' || e === 'voleio' ? 'aereo' : e === 'chute' && t === 'chute' ? d.raso ? 'raso' : 'chute' : e === 'saque' ? 'saque' : e === 'modoSaque' ? 'modo' : e === 'manchete' || e === 'levanta' ? 'toque' : e === 'mergulha' ? 'peixe' : e === 'largada' ? 'largada' : e === 'cortada' ? d.shark ? 'shark' : partida.tq(0) === 2 ? 'corta' : 'ataque' : ''; if (a) ACOES.add(a); }
function olhaLicao() { if (ctl.corre && Math.hypot(ctl.x, ctl.z) > .3) { if ((correu += 1 / 60) > 1) ACOES.add('corre'); } if (!licoes.length || !ACOES.size) return; const l = licoes.length; licoes = licoes.filter(x => !ACOES.has(x[0])); ACOES.clear(); if (licoes.length !== l) { som.clique(); $('licao').classList.remove('feito'); void $('licao').offsetWidth; $('licao').classList.add('feito'); pintaLicao(); if (!licoes.length) { som.ponto(true); festa = 2; } } }

/* ================= TIMES E NÚMEROS (segurar Tab) ================= */
const sinalHTML = ms => { const n = sinal(ms); return `<span class="sinal s${n}"><svg viewBox="0 0 26 20" aria-hidden="true"><path d="M9.500 14.500a5 5 0 0 1 7 0"/><path d="M5.500 10a11 11 0 0 1 15 0"/><path d="M1.500 5.500a17 17 0 0 1 23 0"/><circle cx="13" cy="18" r="1.600"/></svg>${n ? ms + ' ms' : 'sem sinal'}</span>`; };
const pintaSinal = () => { $('sinal').innerHTML = sinalHTML(telas.rede.ping); $('sinal').title = 'Ping da sala'; if (!$('info').hidden) mostraInfo(true); };
function mostraInfo(v) {
  const e = $('info'); if (!v || !partida || !['partida', 'intervalo'].includes(fase)) { e.hidden = true; return; } const ids = espelho ? sala.ids : craques4, gente = telas.rede.sala?.gente || [], txt = (t, c = '') => { const s = document.createElement('span'); s.className = c; s.textContent = t; return s; };
  $('infoPlacar').innerHTML = partida.treino ? '' : numeros(); $('infoTimes').replaceChildren(...[0, 1].filter(t => partida.js.some(p => p.time === t)).map(t => { const d = document.createElement('div'), h = document.createElement('h3'); h.textContent = partida.treino ? 'Treino' : corDe[t].nome; h.style.background = corDe[t].camisa; d.append(h, ...partida.js.filter(p => p.time === t).map(p => { const i = partida.js.indexOf(p), g = espelho && gente.find(q => q.assento === i), l = document.createElement('p'), n = document.createElement('div'); l.innerHTML = rosto(CRAQUES[ids[i]]); n.append(txt(CRAQUES[ids[i]].nome, 'craque'), txt(espelho ? g ? g.nome + (i === eu ? ' (você)' : '') : 'Máquina' : i === 0 ? 'Você' : t === 0 && comando === 'dupla' ? 'Você também' : 'Máquina')); l.append(n); if (g) l.insertAdjacentHTML('beforeend', g.caiu ? '<span class="sinal s0">caiu</span>' : sinalHTML(g.ping)); return l; })); return d; }));
  $('infoLista').innerHTML = partida.treino ? '' : numerosLances(); $('infoPe').innerHTML = espelho ? `Ping da sala: ${sinalHTML(telas.rede.pingSala)}` : ''; e.hidden = false;
}
$('placarBox').addEventListener('click', () => mostraInfo($('info').hidden)); $('info').addEventListener('click', () => mostraInfo(false));

/* ================= MODO E ONLINE ================= */
grupo('tipos', [['0', 'Partida'], ['1', 'Treino sozinho'], ['2', 'Treino em dupla']], '0', k => { treino = +k; document.body.dataset.treino = treino ? 'sim' : ''; });
grupo('aparelhos', APARELHOS, '', mudaAparelho); grupo('cAparelho', APARELHOS, '', mudaAparelho); grupo('pAparelho', APARELHOS, '', mudaAparelho); pintaAparelho();
$('voltaTela').onclick = () => { som.clique(); volta(); };
fotosDaAreia(); /* já vai baixando, para a praia abrir pronta */
/* online: alguém saiu sem querer. A partida para para todos, com o tempo que falta, e volta em 3, 2, 1 */
let esperaOn = null; function pausaOnline(m) { if (!espelho) return; const para = m.quem.length > 0 || m.volta > 0; esperaOn = para ? { ...m, ate: performance.now() + (m.quem.length ? m.resta : m.volta) } : null; if (para && !espelho.pausada) solta(); espelho.pausada = para; espelho.ultima = performance.now(); pintaEspera(); }
function pintaEspera() { const m = esperaOn; if (!m || !espelho) { $('espera').hidden = true; if (espelho) $('conta').hidden = true; return; } const s = Math.max(0, Math.ceil((m.ate - performance.now()) / 1000)), falta = m.quem.length > 0; if (!falta && s <= 0) { esperaOn = null; espelho.pausada = false; espelho.ultima = performance.now(); return pintaEspera(); } $('espera').hidden = !falta; $('conta').hidden = falta; if (falta) { const n = m.quem; $('esperaQuem').textContent = `${n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n.at(-1) + ' saíram' : n[0] + ' saiu'} do jogo`; $('esperaTempo').textContent = `Partida pausada. Esperando a volta: ${s} s`; $('esperaSegue').hidden = m.dono !== telas.rede.id; } else $('conta').textContent = s; }
$('esperaSegue').onclick = () => telas.rede.manda({ t: 'segue' });
const telas = telasOnline({ JOGOS, $, mostra, grupo, rosto, sinalHTML, pintaSinal, guarda, som, toque, CRAQUES, CORES, MAPAS, NIVEIS, FORMATOS, ajudas, inicio, comeca: comecaOnline, rotulo: () => rotulo(), craque: () => quem,
  fundo(j, m) { largaPartida(); fase = 'online'; partida = null; pausado = false; abre(j); const c = MAPAS[m]?.[j] ? m : Object.keys(MAPAS).find(k => MAPAS[k][j]); carrega(MAPAS[c][j]); som.musica(c); luz(0); fila('vermelho'); $('jogando').hidden = true; }, caiu(v) { $('semRede').hidden = !v; }, pausa: pausaOnline, comecou() { if (document.hidden) { saiuEm = 0; saiu(); } }, emJogo: () => !!espelho });

try { await Promise.race([document.fonts.load('900 50px "Londrina Solid"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
inicio(); retorna(); $('carregando').remove(); requestAnimationFrame(quadro);
window.__rua = { telas, passaJuiz, saiu, voltou, encerraFora, guardaJogo, get contagem() { return contagem; }, tira: () => tira(partida, jogo), pad, teclas, mostraInfo, vigia, mudaAparelho, evento, eventoVolei, acaba, monta, get espelho() { return espelho; }, get licoes() { return licoes; }, get bonecos() { return bonecos; }, get painel() { return painel?.id; }, rend, cena, cam, juiz, lePad, menuControle, get pausado() { return pausado; }, get partida() { return partida; }, get fase() { return fase; }, ctl, passo, desenha, letreiros };
