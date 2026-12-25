/* SORTEIO REPETÍVEL: com a mesma semente, os números saem na mesma ordem.
   É o que deixa o servidor e cada aparelho calcularem a mesma jogada no modo online. */
let s = 1;
export const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const semente = { nova: () => (Math.random() * 2 ** 31) | 0, poe(v) { s = v | 0; }, tira: () => s };
