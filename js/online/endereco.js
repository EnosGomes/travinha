/* ONDE FICA O SERVIDOR DAS SALAS.
   É o endereço do Web Service no Render, que entrega o jogo e as salas juntos. Se mudar de nome lá, troque aqui. */
export const SERVIDOR = 'https://travinha.onrender.com';

/* no seu computador, ou aberto pelo próprio servidor, usa o endereço da página */
const casa = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
export const endereco = casa ? location.origin : SERVIDOR;
export const permitido = !/claude|anthropic/.test(location.hostname); /* a prévia do Claude não deixa a página conversar com outros servidores */
