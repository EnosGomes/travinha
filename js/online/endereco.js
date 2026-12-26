/* ONDE FICA O SERVIDOR DAS SALAS.
   É o endereço do Web Service no Render, que entrega o jogo e as salas juntos. Se mudar de nome lá, troque aqui. */
export const SERVIDOR = 'https://travinha.onrender.com';

/* O Tito Games abre com ?jogos=futebol ou ?jogos=volei, e aí só aparecem os jogos daquele grupo. Sem nada, aparecem todos. */
const GRUPOS = { futebol: ['travinha', 'travao', 'praia'], volei: ['volei', 'futvolei'] };
const grupo = GRUPOS[new URLSearchParams(location.search).get('jogos')];
export const doPortal = j => !grupo || grupo.includes(j);

/* no seu computador, ou aberto pelo próprio servidor, usa o endereço da página */
const casa = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
export const endereco = casa ? location.origin : SERVIDOR;
export const permitido = !/claude|anthropic/.test(location.hostname); /* a prévia do Claude não deixa a página conversar com outros servidores */
