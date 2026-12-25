# Bola na Rua

Dois jogos de rua em 3D, em português, que rodam no navegador, sempre 2 contra 2:

- **Travinha:** futebol com gol pequeno, calçada que devolve a bola e dois tempos de 5 minutos.
- **Vôlei de rua:** saque viagem ou copinho, toque, manchete, cortada, bloqueio e peixinho, em 1 set ou melhor de 3.

Os dois têm partida contra a máquina, treino (sozinho ou em dupla) e modo online com salas.

## Mapas

| Mapa | Onde vale | O que muda |
|---|---|---|
| Rua 27 | travinha e vôlei | asfalto, giz e calçada, no fim da tarde |
| Areia | vôlei | quadra de 16 x 8, sets de 21, troca de lado a cada 7 pontos, vento, cansaço, regata e óculos de sol opcional |
| Noite Feliz | travinha e vôlei | a mesma rua na noite de Natal, com neve e pisca-pisca |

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

São dois serviços do mesmo repositório:

| Serviço | Tipo no Render | O que faz |
|---|---|---|
| site do jogo | Static Site | entrega as páginas. Build Command vazio e Publish Directory `./` |
| salas online | Web Service | roda o modo online |

Configuração do Web Service:

| Campo | Valor |
|---|---|
| Name | `travinha-online` |
| Language | Node |
| Region | Virginia (a mais perto do Brasil) |
| Root Directory | vazio |
| Build Command | `npm install --prefix servidor` |
| Start Command | `node servidor/servidor.js` |
| Instance Type | Free |

Se o endereço do Web Service não for `https://travinha-online.onrender.com`, troque a linha `SERVIDOR` em `js/online/endereco.js`.

No plano grátis, o servidor dorme depois de 15 minutos sem ninguém e leva perto de 1 minuto para acordar. O jogo avisa enquanto espera.

O `render.yaml` cria os dois serviços de uma vez, para quem preferir New > Blueprint.

## Como funcionam as salas

- Quem cria escolhe jogo, mapa, duração e se a sala é pública ou privada (com senha).
- Cada pessoa avisa que está pronta. Com pelo menos 2 pessoas e todo mundo pronto, o anfitrião pode começar.
- As vagas vazias ficam com a máquina.
- Se o anfitrião sai, a segunda pessoa que entrou assume.
- Quem cai no meio da partida é substituído pela máquina e pode voltar para a mesma vaga.
- Se todo mundo cair, a sala se encerra depois de 30 segundos.
- O sinal tem três traços: verde até 130 ms, amarelo até 250 ms, vermelho acima disso.

As salas moram em `servidor/salas.js` e não dependem do jogo. Para usar em outro jogo, troque só o `servidor/jogos.js`.

## Publicar no GitHub Pages

No repositório: Settings > Pages > Deploy from a branch > `main` e `/ (root)`. Não tem etapa de build.

## Controles

A lista completa também está no jogo, em Pausa > O que cada botão faz.

### Travinha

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
| Tabela na calçada | direcional para baixo | direcional para baixo | L ou 5 |
| Ver times e números (segurar) | direcional para cima | direcional para cima | Tab |
| Mudar a câmera | View | Create ou Share | V |
| Pausar | Start | Options | Esc |

### Vôlei

| Ação | Xbox | PlayStation | Teclado |
|---|---|---|---|
| Andar e mirar | alavanca | alavanca | WASD ou setas |
| Sacar (segurar e soltar) | X | quadrado | N ou espaço |
| Modo de saque: viagem ou copinho | Y | triângulo | M |
| Toque ou manchete; segurando, peixinho | A | xis | espaço |
| Cortar (em vez de levantar) | B | círculo | B |
| Atacar a bola levantada, ou bloquear perto da rede | X | quadrado | N |
| Trocar de jogador | LB | L1 | L |

No menu você escolhe se joga com teclado ou controle. O outro fica de reserva: se o controle desligar, o jogo pausa na hora e dá para seguir no teclado.
No menu dá para escolher entre controlar a dupla ou só um jogador, com o parceiro no automático.
A partida em andamento fica guardada no aparelho: na tela inicial aparece Continuar.
Para mudar o ângulo da câmera: Pausa > Ajustar câmera (girar, inclinar e distância).
No celular, os botões aparecem na tela.

## Onde mexer

| Arquivo | O que tem |
|---|---|
| `js/partida.js` | travinha: regras, física da bola, dribles, fôlego, dificuldade e duração |
| `js/volei.js` | vôlei: regras, física, toques, dificuldade e tamanho dos sets |
| `js/craques.js` | personagens, cores dos times e animações |
| `js/jogo.js` | menus, câmera, controles e placar |
| `js/mapas/rua-da-bola.js` | a rua de dia e a Noite Feliz |
| `js/mapas/areia.js` | a praia |
| `js/neve.js` | flocos e neve assentada da Noite Feliz |
| `js/areal.js` | a areia da praia e as fitas da quadra |
| `js/enfeites.js` | mar, vento, pegadas, pisca-pisca e luzes |
| `js/pecas.js`, `js/mundo.js` | peças do cenário e montagem do mapa |
| `js/juiz.js` | o cachorro juiz |
| `js/boneco.js` | boneco base |
| `js/som.js`, `sons/` | canais de som e os arquivos. A origem de cada um está em `sons/CREDITOS.txt` |
| `js/online/` | endereço do servidor, conexão, telas das salas e a partida adiantada no aparelho |
| `servidor/` | servidor das salas |
| `css/` | visual dos menus e do placar |
