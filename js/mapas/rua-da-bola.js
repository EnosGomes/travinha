/* A MESMA RUA 27, arrumada para jogar bola: os carros foram para as pontas, o asfalto ganhou
   giz e a calçada virou calçada alta. O lado de cá não tem casa para não tampar a câmera.
   O formato é o mesmo dos mapas do Esconde-Esconde. */
const casas = [
  ['casa', -21.5, -10, 0, { w: 9, d: 6.6, cor: '#e06a3a', faixa: '#fff1da', telhado: true }],
  ['casa', -10, -10, 0, { w: 8, d: 6.6, cor: '#f3ead6', faixa: '#2f6fae' }],
  ['casa', 9, -10, 0, { w: 8, d: 6.6, cor: '#7d8fd0', faixa: '#ffe08a' }],
  ['casa', 20.5, -10, 0, { w: 9, d: 6.6, cor: '#f2a28a', faixa: '#7a3b4e', telhado: true }],
  ['mangueira', -1, -13, 0, {}], ['monteAreia', 2.6, -9.6, 0, {}], ['tijolos', -3.4, -9, 90, {}],
  ['muro', -5.9, -9.6, 90, { w: 5.4, cor: '#cf9a86' }], ['goiabeira', 14.8, -14.4, 0, {}],
  ['calcadaAlta', 0, -5.2, 0, { w: 54.6, d: 2.4, h: .16 }], ['calcadaAlta', 0, 5.2, 180, { w: 54.6, d: 2.4, h: .16 }],
  ['mureta', 0, 6.65, 0, { w: 54.6, cor: '#e8b36a' }],
  ['kombi', 18.6, -2.4, 0, { cor: '#d9553f' }], ['fusca', -18.6, 2.5, 0, { cor: '#4aa3df' }], ['fusca', 24, 2.6, 180, { cor: '#f2c230' }],
  ['carrinho', 13.9, -6, 0, {}], ['orelhao', -15, -6.1, 0, {}], ['banco', -4.9, -6.2, 0, {}],
  ['postinho', -23, -4.8, 0, {}], ['postinho', 23, -4.8, 0, {}],
  ['bandeirinhas', -7.5, 0, 0, { vao: 13 }], ['bandeirinhas', 7.5, 0, 0, { vao: 13 }],
  ['goiabeira', -21, 12, 0, {}], ['goiabeira', 21, 12.5, 0, {}], ['moita', -15.5, 9, 0, {}], ['moita', 16.5, 9.4, 0, {}]
];
const base = {
  leve: true, tamanho: [56, 36], fundo: 'cidade', corChao: '#b98a5c', pique: { tipo: 'poste', x: 0, z: -6.15 },
  ceu: {
    inicio: { alto: '#4f9bd6', baixo: '#ffd08a', sol: '#ffd9a0', forca: 2.5, ambiente: 1.25 },
    fim:    { alto: '#2c2f6c', baixo: '#e9775f', sol: '#ff8a5c', forca: 1.5, ambiente: 1.15 }
  }
};
const chao = risco => [['grama', -16, 12, 18, 9], ['grama', 16, 12.5, 18, 8], ['asfalto', 0, 0, 56, 8], risco];
export const TRAVINHA = { ...base, id: 'travinha', chao: chao(['campo', 0, 0, 25, 8]), pecas: casas };
/* TRAVÃO: a mesma rua com um gol do tamanho do de estádio (7,32 x 2,44) fechando uma ponta */
export const TRAVAO = { ...base, id: 'travao', chao: chao(['travao', 0, 0, 25, 8]), pecas: casas.map(p => p[0] === 'bandeirinhas' ? [p[0], p[1] < 0 ? -11 : 4, ...p.slice(2)] : p[0] === 'kombi' ? ['kombi', 20.5, ...p.slice(2)] : p) };
export const VOLEI = { ...base, id: 'volei', chao: chao(['quadra', 0, 0, 15, 7]), pecas: [...casas.map(p => p[0] === 'bandeirinhas' ? [p[0], p[1] < 0 ? -11.5 : 11.5, ...p.slice(2)] : p), ['redeVolei', 0, 0, 0, {}]] };

/* NOITE FELIZ: a mesma rua na noite de Natal. Sai a bandeirinha, entra o fio de luz; as lâmpadas que piscam moram em enfeites.js */
const noite = m => ({ ...m, id: m.id + '-noite', natal: true, neve: true, /* neve: false tira a neve */ sol: [-14, 30, 20],
  ceu: { inicio: { alto: '#0b1240', baixo: '#3a3f86', sol: '#b9c8ff', forca: 1.15, ambiente: 1.15 }, fim: { alto: '#080d30', baixo: '#2c3070', sol: '#aebfff', forca: 1.05, ambiente: 1.05 } },
  pecas: [...m.pecas.filter(p => !['bandeirinhas', 'monteAreia'].includes(p[0])), ['arvoreNatal', 2.9, -9.2, 0, {}], ['presentes', 4.3, -8.3, 0, {}], ['guirlanda', -11.76, -6.62, 0, {}], ['guirlanda', 7.24, -6.62, 0, {}]] });
export const TRAVINHA_NOITE = noite(TRAVINHA), VOLEI_NOITE = noite(VOLEI), TRAVAO_NOITE = noite(TRAVAO);
