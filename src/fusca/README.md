# Como funciona o FuscaRun

O navegador desenha a pista e os carros com Three.js. Na partida solo, a simulação roda na própria página. Em rede local, o servidor no Windows calcula o estado compartilhado da corrida.

| Área | Arquivos principais |
| --- | --- |
| Pista, vegetação e clima | [road.js](road.js), [forest.js](forest.js), [weather.js](weather.js) |
| Fusca e danos | [beetle.js](beetle.js), [damage.js](damage.js), [ride.js](ride.js) |
| Som do motor | [motor.js](motor.js) |
| Rivais e dificuldade | [soloSim.js](soloSim.js), [soloUI.js](soloUI.js) |
| Partidas em rede | [Server.cs](Server.cs), [Race.cs](Race.cs), [network.js](network.js) |
| Travessias e poderes | [cattle.js](cattle.js), [impact.js](impact.js), [powers.js](powers.js) |

## Alterações e testes

Edite os arquivos nesta pasta e execute `python build.py` na raiz do projeto. Os scripts [pack.py](pack.py) e [soloPack.py](soloPack.py) incorporam os recursos nas páginas HTML. Para testar a sala local, siga o [guia de multiplayer](LEIA-ME.txt).
