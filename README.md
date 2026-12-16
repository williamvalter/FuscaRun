# FuscaRun · Edição Ferrugem

**[🏁 Jogar agora](https://williamvalter.github.io/FuscaRun/)** &nbsp;·&nbsp; [Solo no navegador](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html) &nbsp;·&nbsp; [Baixar multiplayer para Windows](https://williamvalter.github.io/FuscaRun/FuscaRun-Rede.zip)

![Fusca na Serra do Poente ao pôr do sol](docs/serra.jpg)

Uma corrida 3D de **3,20 km** pela Serra do Poente, estrada fictícia inspirada em Santa Catarina. A chuva muda a aderência, as vacas atravessam em lugares diferentes a cada largada e as batidas amassam a lataria. Ganha quem cruzar a linha primeiro.

## Escolha a corrida

| Modo | Pilotos | Como jogar |
| --- | --- | --- |
| [Solo](https://williamvalter.github.io/FuscaRun/FuscaRun-Solo.html) | Você, Bia e Rafa | Escolha Fácil, Médio ou Difícil. Para jogar offline, clique em **Baixar solo** na [página do jogo](https://williamvalter.github.io/FuscaRun/). |
| [Rede local](https://williamvalter.github.io/FuscaRun/FuscaRun-Rede.zip) | 2 a 10 pessoas | Um piloto extrai o ZIP no Windows e abre **FuscaRun.exe**. Os demais abrem o link da sala na mesma rede privada. |

Use um navegador com WebGL. Na partida em rede, mantenha a janela do servidor aberta. Consulte o [guia da sala](src/fusca/LEIA-ME.txt) para configurar a largada e as revanches.

![Dez Fuscas disputando a posição na primeira curva](docs/rede.jpg)

## Controles

| Tecla | Ação |
| --- | --- |
| W / S | Acelerar / frear |
| A / D | Virar |
| Espaço | Freio de mão |
| E / Q | Usar poder à frente / atrás |
| C / G | Trocar a câmera / alternar a qualidade |
| M / F | Alternar o som / tela cheia |
| Esc | Pausar no solo ou abrir as opções de saída em rede |

Passe pelos símbolos na pista. O **Pulso** reduz a velocidade do rival e o **Vórtice** faz o Fusca derrapar. O alcance é de até 180 metros na direção escolhida.

## Código e compilação

- [Guia do código](src/fusca/README.md) — renderização, física, som do motor boxer, rivais e servidor C#.
- [Recursos](src/) — texturas, fontes e Three.js.
- [Página publicada](docs/) — site, jogo solo e pacote da rede local.

Execute `python build.py` na raiz com Python 3.9 ou posterior. Para recompilar também o servidor, use Windows de 64 bits com o compilador do .NET Framework 4.x. O GitHub Pages publica a pasta `docs/` da branch `main`.

## Créditos

[Three.js](src/three-license.txt) · [Barlow e Barlow Condensed](src/fontlicense.txt) · Texturas de asfalto, rocha e terreno do [Poly Haven](https://polyhaven.com/), CC0. Outras texturas foram geradas com a ferramenta de imagens da OpenAI. Mais informações em **Como jogar → Créditos e licenças**.
