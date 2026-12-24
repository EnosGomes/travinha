/* SOM: tudo feito na hora, sem arquivos. pan de -1 (esquerda) a 1 (direita). */
let ac, saida, ruido, mudo = false;
export const som = {
  liga() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); saida = ac.createGain(); saida.gain.value = mudo ? 0 : .7; saida.connect(ac.destination); ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { ac = null; } },
  mudo(v) { mudo = v; if (ac) saida.gain.value = v ? 0 : .7; },
  nota(f0, f1, dur, vol = .2, tipo = 'sine', pan = 0, em = 0) { if (!ac) return; const t = ac.currentTime + em, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(saida); o.start(t); o.stop(t + dur + .02); },
  chiado(freq, dur, vol, pan = 0, em = 0) { if (!ac) return; const t = ac.currentTime + em, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(saida); s.start(t, Math.random() * .7); s.stop(t + dur); },
  passo(vol, pan) { this.chiado(300 + Math.random() * 150, .08, vol, pan); },
  risada(vol, pan) { const b = 620 + Math.random() * 260; for (let i = 0; i < 4; i++) this.nota(b * (1.15 - i * .06), b * .85, .1, vol, 'triangle', pan, i * .12); },
  latido(vol, pan) { for (const e of [0, .22]) { this.nota(420, 170, .12, vol, 'sawtooth', pan, e); this.chiado(900, .1, vol, pan, e); } },
  pulo() { this.nota(240, 470, .16, .13, 'triangle'); },
  cai(f) { this.chiado(190, .14, .25 + f * .3, 0); this.nota(130, 60, .1, .1 + f * .25); },
  porta(abre, vol = .3, pan = 0) { this.nota(abre ? 180 : 260, abre ? 330 : 150, .22, vol * .35, 'sawtooth', pan); this.chiado(abre ? 700 : 260, .12, vol, pan, abre ? .05 : .2); },
  galinha(vol, pan) { for (let i = 0; i < 3; i++) this.nota(620 + i * 90, 480, .09, vol, 'square', pan, .1 + i * .13); },
  vento() { this.chiado(1500, .16, .18); this.nota(500, 190, .15, .05); },
  plaft(pan = 0) { this.chiado(2400, .09, .7, pan); this.chiado(700, .14, .5, pan, .02); this.nota(700, 1100, .12, .14, 'triangle', pan, .08); },
  folha(pan = 0) { for (let i = 0; i < 4; i++) this.chiado(2600 + i * 400, .09, .25, pan, i * .06); },
  conta(n) { this.nota(n === 1 ? 660 : 440, n === 1 ? 660 : 440, .14, .16, 'triangle'); },
  viu() { this.nota(520, 1040, .13, .2, 'square'); this.nota(1040, 1040, .16, .14, 'square', 0, .13); },
  bate() { this.nota(190, 80, .14, .5); this.nota(190, 80, .14, .5, 'sine', 0, .16); this.nota(240, 80, .2, .6, 'sine', 0, .32); [523, 659, 784].forEach((f, i) => this.nota(f, f, .2, .14, 'triangle', 0, .42 + i * .09)); },
  salvou() { [784, 587, 440].forEach((f, i) => this.nota(f, f * .97, .18, .16, 'triangle', 0, i * .13)); },
  ganhou() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.nota(f, f, .24, .17, 'triangle', 0, i * .14)); },
  /* bola */
  chute(f = .5, pan = 0) { this.nota(210 + f * 60, 70, .12, .3 + f * .35, 'sine', pan); this.chiado(900 + f * 900, .06, .2 + f * .3, pan); },
  toque(pan = 0) { this.nota(190, 110, .06, .12, 'sine', pan); },
  quica(f, pan = 0) { this.nota(170, 90, .08, Math.min(.35, f * .05), 'sine', pan); },
  quina(pan = 0) { this.nota(330, 150, .09, .4, 'triangle', pan); this.chiado(1800, .05, .4, pan); },
  trave(pan = 0) { this.nota(880, 820, .5, .3, 'triangle', pan); this.nota(1330, 1290, .35, .14, 'sine', pan); this.chiado(1200, .06, .5, pan); },
  /* caixinha de música: o comecinho de Noite Feliz (melodia de 1818) */
  noiteFeliz() { const q = .36; for (const [f, em, d] of [[392, 0, 1.5], [440, 1.5, .5], [392, 2, 1], [330, 3, 2.6], [392, 6, 1.5], [440, 7.5, .5], [392, 8, 1], [330, 9, 2.6]]) { this.nota(f * 2, f * 2, d * q + .5, .075, 'sine', 0, em * q); this.nota(f * 4, f * 4, d * q + .2, .022, 'sine', .2, em * q); } },
  sinos() { [1047, 1319, 1568, 2093].forEach((f, i) => { this.nota(f, f, .7, .06, 'sine', i * .3 - .45, .25 + i * .11); this.nota(f * 2.76, f * 2.76, .3, .014, 'sine', 0, .25 + i * .11); }); },
  apito(n = 1) { for (let i = 0; i < n; i++) { const e = i * .28, d = i === n - 1 ? .5 : .18; this.nota(2350, 2300, d, .1, 'square', 0, e); this.nota(2480, 2420, d, .08, 'square', 0, e); } },
  torcida(f = 1) { for (let i = 0; i < 7; i++) { this.chiado(600 + Math.random() * 900, .5 + Math.random() * .7, .16 * f, Math.random() * 1.4 - .7, i * .09); this.nota(330 + Math.random() * 260, 420 + Math.random() * 200, .5, .035 * f, 'sawtooth', Math.random() * 1.4 - .7, i * .07); } },
  eita() { for (let i = 0; i < 4; i++) this.nota(300 + i * 45, 520 + i * 40, .32, .06, 'sawtooth', i * .4 - .6, i * .03); },
  uuh() { for (let i = 0; i < 4; i++) this.nota(430 + i * 40, 210 + i * 25, .55, .06, 'sawtooth', i * .4 - .6, i * .03); },
  mae() { this.nota(700, 880, .3, .16, 'triangle'); this.nota(880, 560, .6, .16, 'triangle', 0, .32); }
};
