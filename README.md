# FuscaRun · Edição Ferrugem

**[Jogar multiplayer](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html#multiplayer)** &nbsp;·&nbsp; [Jogar solo](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html) &nbsp;·&nbsp; [Página do jogo](https://williamvalter.github.io/FuscaRun/) &nbsp;·&nbsp; [Rede local para Windows](https://williamvalter.github.io/FuscaRun/FuscaRun-Rede.zip)

Corra de Fusca com **2 a 10 pilotos no celular ou no computador**. Abra uma sala no navegador e convide os amigos. No modo solo, dispute a corrida com Bia e Rafa em três níveis de dificuldade.

![Fusca na Serra do Poente ao pôr do sol](docs/serra.jpg)

Uma corrida 3D de **3,20 km** pela Serra do Poente, estrada fictícia inspirada em Santa Catarina. A chuva muda a aderência, as vacas atravessam em lugares diferentes a cada largada e as batidas amassam a lataria. Ganha quem cruzar a linha primeiro.

## Como jogar com amigos

<a href="https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html#multiplayer"><img src="docs/jogar.gif" align="right" width="134" alt="Leia o QR Code para abrir o multiplayer no celular"></a>

1. [Abra o multiplayer](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html#multiplayer) ou leia o QR Code ao lado. Digite seu nome, deixe o código em branco e toque em **Criar sala**.
2. Envie o link da sala aos amigos ou mostre o QR Code que aparece no jogo. Quem abrir o multiplayer por conta própria pode digitar o código de seis caracteres e tocar em **Entrar na sala**.
3. Quando todos aparecerem na lista, toque em **Dar largada**. Mantenha a aba do organizador aberta até o fim da corrida. Para disputar a revanche, toque em **Voltar à sala**.

## Modos de jogo

| Modo | Pilotos | Como jogar |
| --- | --- | --- |
| [Multiplayer](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html#multiplayer) | 2 a 10 pessoas | Crie uma sala pelo navegador do celular ou computador. Os pilotos precisam de internet. |
| [Solo](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html) | Você, Bia e Rafa | Escolha Fácil, Médio ou Difícil. Para jogar offline, clique em **Baixar solo** na [página do jogo](https://williamvalter.github.io/FuscaRun/). |
| [Rede local](https://williamvalter.github.io/FuscaRun/FuscaRun-Rede.zip) | 2 a 10 pessoas | Um piloto extrai o ZIP no Windows e abre **FuscaRun.exe**. Os demais abrem o link da sala na mesma rede privada. |

Use um navegador com WebGL. Se a rede bloquear a conexão entre os pilotos, tente o mesmo Wi-Fi ou consulte o [guia do servidor local para Windows](src/fusca/LEIA-ME.txt).

![Dez Fuscas disputando a posição na primeira curva](docs/rede.jpg)

## Celular na horizontal

- **Direção e pedais** — vire com as setas à esquerda e segure **Freio** à direita para reduzir. Toque em **Auto ligado** para passar à aceleração manual pelo botão **Gás**.
- **Poderes** — passe pelos símbolos na pista. Acima dos pedais, **Frente** e **Atrás** mostram a distância até o rival mais próximo. Toque no botão iluminado para disparar a até **180 m**.
- **Pulso** reduz a velocidade do rival. **Vórtice** faz o Fusca derrapar.

## Teclado

| Tecla | Ação |
| --- | --- |
| W / S | Acelerar / frear |
| A / D | Virar |
| Espaço | Freio de mão |
| E / Q | Usar poder à frente / atrás |
| C / G | Trocar a câmera / alternar a qualidade |
| M / F | Alternar o som / tela cheia |
| Esc | Pausar no solo ou abrir as opções de saída em rede |

## Código e compilação

- [Guia do código](src/fusca/README.md) — renderização, física, som do motor boxer, rivais e servidor C#.
- [Recursos](src/) — texturas, fontes e Three.js.
- [Página publicada](docs/) — site, jogo para navegador e pacote da rede local.

O multiplayer usa WebRTC e o serviço público do PeerJS para conectar os pilotos. Se cada jogador abrir uma cópia local do HTML, todos devem usar a mesma versão e entrar pelo código.

Execute `python build.py` na raiz com Python 3.9 ou posterior. Para recompilar também o servidor, use Windows de 64 bits com o compilador do .NET Framework 4.x. O GitHub Pages publica a pasta `docs/` da branch `main`.

## Créditos

O multiplayer usa [PeerJS](src/peerjs-license.txt) e [QR Code Generator](src/qrcode-license.txt), ambos sob licença MIT.

[Three.js](src/three-license.txt) · [Barlow e Barlow Condensed](src/fontlicense.txt) · Texturas de asfalto, rocha e terreno do [Poly Haven](https://polyhaven.com/), CC0. Outras texturas foram geradas com a ferramenta de imagens da OpenAI. Mais informações em **Como jogar → Créditos e licenças**.
