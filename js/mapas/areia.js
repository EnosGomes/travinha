/* AREIA: quadra de vôlei de praia oficial, 16 x 8, sem linha no meio. O mar fica do lado de lá. */
export const AREIA = {
  id: 'areia', leve: true, areia: true, tamanho: [60, 36], fundo: 'praia', corChao: '#ecd3a0', pique: { tipo: 'nada', x: 0, z: -6 },
  sol: [-15, 34, 15],
  ceu: {
    inicio: { alto: '#1f86d8', baixo: '#bfe8f7', sol: '#fff3d2', forca: 3.5, ambiente: 1.5 },
    fim:    { alto: '#2f7fc4', baixo: '#ffdca6', sol: '#ffd59a', forca: 2.9, ambiente: 1.35 }
  },
  chao: [], /* a areia e as fitas da quadra vêm de areal.js */
  pecas: [
    ['redePraia', 0, 0, 0, {}], ['cadeirao', 0, -5.75, 0, {}],
    ['guardaSol', -10.6, -8.6, 0, { cor: '#e34a3a' }], ['guardaSol', 6.4, -9.4, 0, { cor: '#1f86d8' }], ['guardaSol', 13.6, -8.2, 0, { cor: '#f2b52c' }],
    ['cadeiraPraia', -9.2, -8, 20, { cor: '#1f86d8' }], ['cadeiraPraia', 7.9, -8.9, -15, { cor: '#e34a3a' }], ['cadeiraPraia', 12.3, -7.6, 15, { cor: '#3fae6a' }],
    ['isopor', -11.8, -7.6, 15, {}], ['coco', 5.3, -8.2, 0, {}], ['prancha', -14.2, -8.8, 0, { cor: '#f2b52c' }], ['prancha', -15.1, -9.1, 0, { cor: '#e8788a' }],
    ['coqueiro', -18, -6.5, 0, { h: 6.4 }], ['coqueiro', 18.5, -6, 140, { h: 5.8 }], ['coqueiro', 22.5, -9, 60, { h: 7 }], ['coqueiro', -23.5, 7.5, 200, { h: 6.6 }], ['coqueiro', 21, 9, 300, { h: 6.2 }],
    ['quiosque', 24, 1.5, -90, {}], ['salvaVidas', -23, -7.5, 0, {}], ['castelo', 10.3, -6.6, 0, {}]
  ]
};
