# Futebol: Travinha, Travão e Areia

Três jogos de futebol em 3D, em português, que rodam no navegador, sempre 2 contra 2:

- **Travinha:** gol pequeno na rua, em dois tempos de 5 minutos.
- **Travão:** um gol de estádio (7,32 x 2,44) com um goleiro só. Os dois times atacam o mesmo gol e precisam sair com a bola de trás da linha.
- **Futebol de areia:** dois goleiros, lateral, escanteio, falta sem barreira, pênalti, três períodos, prorrogação e disputa de pênaltis.

Todos têm partida contra a máquina, treino (sozinho ou em dupla) e modo online com salas. O modo simples tem só passe e chute; o completo tem bicicleta e sete dribles.

O Vôlei e o Futevôlei saíram daqui e têm repositório próprio.

## Mapas

| Mapa | Onde vale | O que muda |
|---|---|---|
| Rua 27 | travinha e travão | asfalto, giz e calçada, no fim da tarde |
| Areia | futebol de areia | campo de 26 x 15, bola que quica pouco |
| Noite Feliz | travinha e travão | a mesma rua na noite de Natal, com neve e pisca-pisca |

## Rodar no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos JavaScript fora de um servidor. Na pasta do projeto, rode:

```
python3 -m http.server 8000
```

Depois abra http://localhost:8000. É preciso internet, porque o three.js vem do jsDelivr.

Para testar também o modo online, use o servidor do jogo, que precisa de Node.js 20 ou mais novo:

```
npm install --prefix servidor
node servidor/servidor.js
```

Abra http://localhost:3000 em duas janelas, ou em outro aparelho da mesma rede pelo IP do computador.

## Publicar no Render

Um Web Service só, que entrega o jogo e roda as salas online.

Configuração do Web Service:

| Campo | Valor |
|---|---|
| Name | `travinha` |
| Language | Node |
| Region | Virginia (a mais perto do Brasil) |
| Root Directory | vazio |
| Build Command | `npm install --prefix servidor` |
| Start Command | `node servidor/servidor.js` |
| Instance Type | Free |

O jogo acha as salas sozinho, em qualquer endereço do Render. A linha `SERVIDOR` em `js/online/endereco.js` só vale se a página for aberta em outro lugar, como o GitHub Pages.

No plano grátis, o servidor dorme depois de 15 minutos sem ninguém e leva perto de 1 minuto para acordar. O jogo avisa enquanto espera.

O `render.yaml` traz a mesma configuração, para quem preferir New > Blueprint.

## Como funcionam as salas

- Quem cria escolhe jogo, mapa, duração e se a sala é pública ou privada (com senha).
- Cada pessoa avisa que está pronta. Com pelo menos 2 pessoas e todo mundo pronto, o anfitrião pode começar.
- As vagas vazias ficam com a máquina.
- Se o anfitrião sai, a segunda pessoa que entrou assume.
- Quem troca de aba, fecha a página ou cai sem querer pausa a partida para todos por até 1 minuto. O anfitrião pode seguir sem esperar. Passado 1 minuto, a máquina fica com a vaga; se não sobrou ninguém, a sala se encerra.
- Cada pessoa pode pausar assim até 3 vezes por partida. Depois disso, a máquina entra na hora.
- O sinal tem três traços: verde até 100 ms, amarelo até 200 ms, vermelho acima disso.

As salas moram em `servidor/salas.js` e não dependem do jogo. Para usar em outro jogo, troque só o `servidor/jogos.js`.

## Controles

A lista completa também está no jogo, em Pausa > O que cada botão faz.

### Travinha, travão e futebol de areia

| Ação | Xbox | PlayStation | Teclado |
|---|---|---|---|
| Andar | alavanca | alavanca | WASD ou setas |
| Correr (segurar; gasta fôlego) | RT | R2 | Shift |
| Chute, bote ou bicicleta | X | quadrado | J ou espaço |
| Chute rasteiro (segurar junto) | RB | R1 | Q |
| Passe, ou pedir a bola | A | xis | X ou Enter |
| Trocar de jogador, sem a bola | LB ou A | L1 ou xis | X ou Enter |
| Pedalada | Y | triângulo | U ou 1 |
| Elástico | B | círculo | I ou 2 |
| Caneta | LB | L1 | O ou 3 |
| Lençol | LT | L2 | P ou 4 |
| Roleta | direcional para baixo | direcional para baixo | K ou 5 |
| Drible da vaca | direcional para a esquerda | direcional para a esquerda | L ou 6 |
| Carretilha | direcional para a direita | direcional para a direita | H ou 7 |
| Ver times e números (segurar) | direcional para cima | direcional para cima | Tab |
| Mudar a câmera | View | Create ou Share | V |
| Pausar | Start | Options | Esc |

No menu você escolhe se joga com teclado ou controle. O outro fica de reserva: se o controle desligar, o jogo pausa na hora, e quem apertar Continuar passa a comandar.
No menu dá para escolher entre controlar a dupla ou só um jogador, com o parceiro no automático.
A partida em andamento fica guardada no aparelho: na tela inicial aparece Continuar.
Para mudar o ângulo da câmera: Pausa > Ajustar câmera (girar, inclinar e distância).
No celular, os botões aparecem na tela.

## Onde mexer

| Arquivo | O que tem |
|---|---|
| `js/partida.js` | as regras dos três jogos: campos, goleiro, bola parada, pênaltis, física da bola, dribles, fôlego, dificuldade e duração |
| `js/craques.js` | personagens, cores dos times e animações |
| `js/jogo.js` | menus, câmera, controles e placar |
| `js/mapas/rua-da-bola.js` | a rua de dia e a Noite Feliz |
| `js/mapas/areia.js` | a praia |
| `js/neve.js` | flocos e neve assentada da Noite Feliz |
| `js/areal.js`, `texturas/` | a areia da praia, com fotos do Poly Haven (CC0) |
| `js/goleiro.js` | desenho do goleiro e do gol grande |
| `js/enfeites.js` | mar, vento, pegadas, pisca-pisca e luzes |
| `js/pecas.js`, `js/mundo.js` | peças do cenário e montagem do mapa |
| `js/juiz.js` | o cachorro juiz |
| `js/boneco.js` | boneco base |
| `js/som.js`, `sons/` | canais de som e os arquivos. A origem de cada um está em `sons/CREDITOS.txt` |
| `js/online/` | endereço do servidor, conexão, telas das salas e a partida adiantada no aparelho |
| `servidor/` | servidor das salas |
| `css/` | visual dos menus e do placar |
