/* ONDE FICA O SERVIDOR DAS SALAS.
   Aberto pelo Render, o jogo e as salas moram no mesmo endereço, então ele se acha sozinho.
   SERVIDOR só é usado se a página for aberta em outro lugar, como o GitHub Pages. */
export const SERVIDOR = 'https://travinha.onrender.com';

const casa = !/(github\.io|claude|anthropic)/.test(location.hostname);
export const endereco = casa ? location.origin : SERVIDOR;
export const permitido = !/claude|anthropic/.test(location.hostname); /* a prévia do Claude não deixa a página conversar com outros servidores */
