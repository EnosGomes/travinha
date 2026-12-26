/* SOM: três canais (música, efeitos e torcida), cada um com volume e liga/desliga.
   Os arquivos ficam em sons/ e a origem de cada um está em sons/CREDITOS.txt. pan vai de -1 (esquerda) a 1 (direita). */
const PASTA = new URL('../sons/', import.meta.url), CANAIS = ['musica', 'efeitos', 'torcida'];
const VARIOS = { chute: 3, toque: 3, quica: 3, gol: 3 }, FIXOS = ['trave', 'quina', 'areia', 'cortada', 'rede', 'cai', 'clique', 'arrasta', 'vento', 'latido', 'apito1', 'apito2', 'apitofim', 'torcidagol', 'torcidaponto', 'torcidauh', 'torcidaeita'];
/* quanto dura cada volta antes de emendar no começo */
const VOLTA = { musicarua: 40, musicaareia: 51.8918820861678, musicanoite: 51.42857142857143, torcidafundo: 24 };
let ac = null, geral, canal = {}, abafa, guardados = {}, tocando = {}, quer = { musica: null, fundo: 0 }, mesa = { musica: [true, 45], efeitos: [true, 80], torcida: [true, 70] };
const busca = n => guardados[n] ||= fetch(new URL(n + '.mp3', PASTA)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(() => { delete guardados[n]; return null; });
const ganho = c => { const [liga, v] = mesa[c]; return liga ? (v / 100) ** 1.6 * 1.25 : 0; };
function regula() { if (!ac) return; for (const c of CANAIS) canal[c].gain.setTargetAtTime(ganho(c), ac.currentTime, .04); }
function toca(n, vol = 1, pan = 0, c = 'efeitos', vel = 1, em = 0) {
  if (!ac || !mesa[c][0]) return; const nome = VARIOS[n] ? n + (1 + Math.floor(Math.random() * VARIOS[n])) : n, pedido = ac.currentTime;
  busca(nome).then(b => { if (!b || ac.currentTime - pedido > .6) return; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; s.playbackRate.value = vel; g.gain.value = vol; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(canal[c]); s.start(ac.currentTime + em); });
}
/* som que não acaba. O arquivo repete o começo no fim, então a emenda não aparece */
function volta(k, nome, vol, saida) {
  const t = tocando[k]; if (t?.nome === nome) { t?.g?.gain.setTargetAtTime(vol, ac.currentTime, .5); return; } if (t) { t.nome = null; t.g?.gain.setTargetAtTime(0, ac.currentTime, .3); t.s?.stop(ac.currentTime + 1.5); } tocando[k] = null; if (!nome) return; const eu = tocando[k] = { nome };
  busca(nome).then(b => { if (!b || tocando[k] !== eu) { if (tocando[k] === eu) tocando[k] = null; return; } const s = eu.s = ac.createBufferSource(), g = eu.g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + VOLTA[nome]; g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, .6); s.connect(g).connect(saida); s.start(); });
}
function segue() { if (!ac) return; volta('musica', mesa.musica[0] ? quer.musica : null, .8, abafa); volta('fundo', quer.fundo && mesa.torcida[0] ? 'torcidafundo' : null, quer.fundo || 0, canal.torcida); }
const anda = f => .94 + Math.random() * .12 * f; /* nenhuma batida sai igual à outra */

export const som = {
  liga() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; return; }
    geral = ac.createDynamicsCompressor(); geral.threshold.value = -14; geral.ratio.value = 4; geral.connect(ac.destination); for (const c of CANAIS) { canal[c] = ac.createGain(); canal[c].gain.value = ganho(c); canal[c].connect(geral); } abafa = ac.createGain(); abafa.connect(canal.musica);
    for (const n of FIXOS) busca(n); for (const n in VARIOS) for (let i = 1; i <= VARIOS[n]; i++) busca(n + i); segue();
  },
  mesa(m) { mesa = m; regula(); segue(); },
  dorme(v) { if (!ac) return; if (v) ac.suspend(); else ac.resume(); }, /* fora da página, silêncio */
  musica(n) { quer.musica = n && 'musica' + n; segue(); },
  fundo(v) { quer.fundo = v; segue(); },
  prova(c) { if (c === 'efeitos') toca('chute', .8); else if (c === 'torcida') toca('torcidaponto', .7, 0, 'torcida'); },
  clique() { toca('clique', .5, 0, 'efeitos', anda(1)); },
  /* bola */
  chute(f = .5, pan = 0) { toca('chute', .35 + f * .75, pan, 'efeitos', anda(1) * (1.12 - f * .16)); },
  toque(pan = 0) { toca('toque', .45, pan, 'efeitos', anda(1)); },
  quica(f, pan = 0) { toca('quica', Math.min(.8, .08 + f * .075), pan, 'efeitos', anda(1)); },
  cortada(f, pan = 0) { toca('cortada', .6 + f * .5, pan, 'efeitos', anda(1)); },
  quina(pan = 0) { toca('quina', .8, pan, 'efeitos', anda(1)); },
  trave(pan = 0) { toca('trave', 1, pan); },
  rede() { toca('rede', .8); },
  areia(v, pan = 0) { toca('areia', v, pan, 'efeitos', anda(1)); },
  arrasta(pan = 0) { toca('arrasta', .5, pan, 'efeitos', anda(2)); },
  cai(f) { toca('cai', .4 + f * .5); },
  vento() { toca('vento', .7, 0, 'efeitos', anda(1)); },
  latido(pan = 0) { toca('latido', .7, pan); },
  apito(n = 1) { toca(n > 1 ? 'apito2' : 'apito1', .5); },
  apitoFinal() { toca('apitofim', .65); },
  /* torcida e narrador */
  gol(nosso) { toca('torcidagol', nosso ? 1 : .5, 0, 'torcida'); toca('gol', 1, 0, 'torcida', .98 + Math.random() * .05, .25); if (abafa) { const t = ac.currentTime; abafa.gain.cancelScheduledValues(t); abafa.gain.setTargetAtTime(.25, t, .1); abafa.gain.setTargetAtTime(1, t + 4.5, .8); } },
  ponto(nosso) { toca('torcidaponto', nosso ? .9 : .4, 0, 'torcida', anda(1)); },
  eita() { toca('torcidaeita', .75, 0, 'torcida', anda(1)); },
  uuh() { toca('torcidauh', .85, 0, 'torcida', anda(1)); }
};
