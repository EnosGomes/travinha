/* ESTADO DA PARTIDA PELA REDE. Serve igual no servidor e no navegador.
   O servidor manda só o que mudou desde o envio anterior; o navegador guarda a última cópia e remonta a partida. */
const LISTAS = {
  bola: {
    geral: ['est', 't', 'tempo', 'relogio', 'gols', 'quemFez', 'lado', 'dono', 'reserva', 'ultimo', 'sem', 'limpo', 'posseT', 'tocou', 'rep', 'extra', 'pen'],
    gol: ['x', 'z', 'y', 'r', 'vx', 'vz', 'time', 'mao', 'chuta', 'mov', 'reage', 'viu', 'erra', 'sem', 'chao'],
    um: ['x', 'z', 'y', 'r', 'vx', 'vz', 'fol', 'cansado', 'stun', 'caiu', 'mov', 'cd', 'cdB', 'prot', 'turbo', 'sem', 'fant', 'armado', 'auto', 'repete', 'carga', 'segurou', 'parado'],
    ia: ['t', 'dx', 'dz', 'bt', 'pede', 'sobe', 'pensou', 'marca']
  },
  rede: {
    geral: ['est', 't', 'tempo', 'gols', 'sets', 'parciais', 'vira', 'sacaTime', 'vezDe', 'vento', 'posse', 'toques', 'resp', 'sacador', 'ultimo', 'queda', 'ladoDe', 'ralou', 'naRede', 'quemFez', 'sem'],
    um: ['x', 'z', 'y', 'chao', 'alt', 'vy', 'r', 'vx', 'vz', 'fol', 'cansado', 'stun', 'caiu', 'mov', 'quer', 'tQuer', 'armado', 'pinta', 'carga', 'segurou', 'guarda', 'viagem', 'shark', 'leve', 'ajuda'],
    ia: ['espera', 'bloq', 'plano', 'deixa', 'quis', 'viu', 'mz', 'f']
  }
};
export const daRede = jogo => jogo === 'volei' || jogo === 'futvolei';
const lista = jogo => LISTAS[daRede(jogo) ? 'rede' : 'bola'];
const BOLA = ['x', 'y', 'z', 'vx', 'vy', 'vz'];

/* comando de um jogador em três números: [x, z, botões] */
const BOT = ['corre', 'chute', 'rasteiro', 'passe', 'segura'];
export const AUSENTE = 1024; /* a pessoa está no menu ou sem controle: a máquina joga por ela */
export function apertaComando(c, dribles, fora) { let b = fora ? AUSENTE : 0; BOT.forEach((n, i) => { if (c[n]) b |= 1 << i; }); const d = c.drible ? dribles.indexOf(c.drible) + 1 : 0; return [Math.round(c.x * 100), Math.round(c.z * 100), b | d << 5]; }
export function abreComando([x, z, b], dribles) { const c = { x: x / 100, z: z / 100, troca: false, drible: dribles[(b >> 5 & 7) - 1] || null }; BOT.forEach((n, i) => { c[n] = !!(b & 1 << i); }); return c; }
/* o mesmo comando sem os apertos que valem uma vez só */
export const soSegura = c => c && ({ ...c, passe: false, drible: null });
const DRIBLES_ = { bola: ['pedalada', 'elastico', 'caneta', 'lencol', 'roleta', 'vaca', 'carretilha'], rede: ['cortar', 'modo', 'shark', 'largada'] };
export const driblesDe = jogo => DRIBLES_[daRede(jogo) ? 'rede' : 'bola'];

/* jogador vira { _: número }; número perde as casas que não fazem diferença */
export function encolhe(v, js) { if (v === undefined) return null; if (typeof v === 'number') return Number.isInteger(v) ? v : Math.round(v * 1000) / 1000; if (v === null || typeof v !== 'object') return v; if (v.ia && v.d) return { _: js.indexOf(v) }; if (Array.isArray(v)) return v.map(q => encolhe(q, js)); const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = encolhe(v[k], js); return o; }
export function estica(v, js) { if (v === null || typeof v !== 'object') return v; if (v._ !== undefined) return js[v._]; if (Array.isArray(v)) return v.map(q => estica(q, js)); const o = {}; for (const k in v) o[k] = estica(v[k], js); return o; }

/* a fila completa de valores, sempre na mesma ordem */
export function tira(p, jogo) {
  const L = lista(jogo), js = p.js, a = []; for (const k of L.geral) a.push(encolhe(p[k], js)); for (const k of BOLA) a.push(encolhe(p.b[k], js));
  for (const q of js) { for (const k of L.um) a.push(encolhe(q[k], js)); for (const k of L.ia) a.push(encolhe(q.ia[k], js)); a.push(q.ctl ? apertaComando(soSegura(q.ctl), driblesDe(jogo)) : null); }
  if (L.gol) for (const g of p.goleiros) for (const k of L.gol) a.push(encolhe(g[k], js));
  return a;
}
export function poe(p, jogo, a) {
  const L = lista(jogo), js = p.js; let i = 0; for (const k of L.geral) p[k] = estica(a[i++], js); for (const k of BOLA) p.b[k] = a[i++];
  for (const q of js) { for (const k of L.um) q[k] = estica(a[i++], js); for (const k of L.ia) q.ia[k] = a[i++]; const c = a[i++]; q.ctl = c && abreComando(c, driblesDe(jogo)); }
  if (L.gol) for (const g of p.goleiros) for (const k of L.gol) g[k] = estica(a[i++], js);
}
export function diferenca(antes, agora) { const d = []; for (let i = 0; i < agora.length; i++) { const a = antes[i], b = agora[i]; if (a === b) continue; if (b !== null && typeof b === 'object' && a !== null && typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b)) continue; d.push(i, b); } return d; }
export function soma(a, d) { for (let i = 0; i < d.length; i += 2) a[d[i]] = d[i + 1]; return a; }
