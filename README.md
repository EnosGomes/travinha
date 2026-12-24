# Bola na Rua

Jogo de rua em 3D, em português, que roda no navegador. A v1 tem a **travinha**: futebol 2 contra 2 com gol pequeno, calçada que devolve a bola e dois tempos de 5 minutos. O **vôlei de rua** já aparece no menu, mas ainda não dá para jogar.

## Rodar no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos JavaScript fora de um servidor. Na pasta do projeto, rode:

```
python3 -m http.server 8000
```

Depois abra http://localhost:8000. Com Node.js, use `npx serve --no-clipboard` e abra http://localhost:3000. É preciso internet, porque o three.js vem do jsDelivr.

## Publicar no Render

O `render.yaml` já traz a configuração. No painel do Render: New > Blueprint, conecte o repositório e confirme. O `render.yaml` precisa estar na raiz do repositório. Cada push na branch conectada atualiza o site.

Se criar como Static Site, deixe o Build Command vazio e use `./` em Publish Directory.

## Publicar no GitHub Pages

No repositório: Settings > Pages > Deploy from a branch > `main` e `/ (root)`. Não tem etapa de build.

## Controles

A lista completa também está no jogo, em Pausa > O que cada botão faz.

| Ação | Xbox | PlayStation | Teclado |
|---|---|---|---|
| Andar | alavanca | alavanca | WASD ou setas |
| Correr | RT | R2 | Shift |
| Chute, bote ou bicicleta | X | quadrado | J ou espaço |
| Chute rasteiro (segurar junto) | RB | R1 | Q |
| Passe, ou pedir a bola | A | xis | K ou Enter |
| Trocar de jogador, sem a bola | LB ou A | L1 ou xis | K ou Enter |
| Pedalada | Y | triângulo | U ou 1 |
| Elástico | B | círculo | I ou 2 |
| Caneta | LB | L1 | O ou 3 |
| Lençol | LT | L2 | P ou 4 |
| Tabela na calçada | direcional para baixo | direcional para baixo | L ou 5 |
| Mudar a câmera | View | Create ou Share | V |
| Pausar | Start | Options | Esc |

No menu dá para escolher entre controlar a dupla ou só um jogador, com o parceiro no automático.
No celular, os botões aparecem na tela.

## Onde mexer

| Arquivo | O que tem |
|---|---|
| `js/partida.js` | regras, física da bola, dribles, dificuldade e duração |
| `js/craques.js` | personagens, cores dos times e animações |
| `js/jogo.js` | menus, câmera, controles e placar |
| `js/mapas/rua-da-bola.js` | a rua da travinha e a do vôlei |
| `js/pecas.js`, `js/mundo.js` | peças do cenário e montagem do mapa |
| `js/juiz.js` | o cachorro juiz |
| `js/boneco.js`, `js/som.js` | boneco base e sons |
| `css/` | visual dos menus e do placar |
