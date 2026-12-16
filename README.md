# FuscaRun • Edição Ferrugem

Uma corrida 3D de 3,20 km pela Serra do Poente, uma estrada fictícia inspirada em Santa Catarina. O clima muda a cada trecho, as vacas mudam de lugar entre corridas e as batidas afetam a lataria e o desempenho.

![Corrida em rede com dez Fuscas](docs/rede.jpg)

## Jogar

- **Solo** — abra [a página do jogo](docs/index.html) no navegador e clique em **Jogar agora**. Escolha Fácil, Médio ou Difícil para disputar a corrida com Bia e Rafa. Também dá para abrir o arquivo [FuscaRun-Solo.html](docs/FuscaRun-Solo.html) offline.
- **Multiplayer local** — extraia [FuscaRun-Rede.zip](docs/FuscaRun-Rede.zip) no Windows e execute FuscaRun.exe. Compartilhe o endereço da sala com até nove amigos na mesma rede privada. O servidor deve ficar aberto durante a partida. Leia o [guia da rede local](src/fusca/LEIA-ME.txt).

| Tecla | Ação |
| --- | --- |
| W / S | Acelerar / frear |
| A / D | Virar |
| Espaço | Freio de mão |
| E / Q | Usar o poder à frente / atrás |
| C / G | Trocar a câmera / alternar a qualidade |
| M / F | Alternar o som / tela cheia |
| Esc | Pausar no solo ou abrir as opções de saída em rede |

## Publicar a página

Envie o conteúdo desta pasta para a raiz do repositório. Com a branch principal chamada `main`, abra **Settings → Pages**, selecione **Deploy from a branch**, **main** e **/docs** e salve. A página oferece o modo solo e o download da versão para rede local. O servidor da sala roda no computador de quem abre o executável.

[Guia do GitHub Pages](https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Desenvolvimento

Os arquivos de publicação estão prontos em `docs/`. O jogo usa WebGL, Three.js e áudio sintetizado no navegador. Os scripts, a simulação dos rivais e o servidor C# estão em `src/fusca/`. As texturas, fontes e bibliotecas ficam em `src/`.

Para reconstruir após alterações, execute `python build.py` com Python 3.9 ou posterior. Para recriar o ZIP de multiplayer use Windows de 64 bits com o compilador do .NET Framework 4.x. A pasta temporária `outputs/` fica fora do controle de versão.

## Créditos

[Three.js](src/three-license.txt) • [Barlow e Barlow Condensed](src/fontlicense.txt) • Texturas de asfalto, rocha e terreno de [Poly Haven](https://polyhaven.com/), CC0. Outras texturas foram geradas com a ferramenta de imagens da OpenAI. Mais informações em **Como jogar → Créditos e licenças**.

## Histórico

- **Edição Ferrugem** — corrida solo em três dificuldades, rede local para até dez jogadores, motor boxer sintetizado, poderes, danos e clima variável.
