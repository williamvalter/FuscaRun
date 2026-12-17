# Como funciona o FuscaRun

O navegador desenha a pista e os carros com Three.js. No solo, a própria página simula os rivais. No multiplayer pelo navegador, o dispositivo de quem cria a sala calcula a corrida e distribui os estados via WebRTC. A versão de rede local usa um servidor C# no Windows.

| Área | Arquivos principais |
| --- | --- |
| Pista, vegetação e clima | [road.js](road.js), [forest.js](forest.js), [weather.js](weather.js) |
| Fusca e danos | [beetle.js](beetle.js), [damage.js](damage.js), [ride.js](ride.js) |
| Som do motor | [motor.js](motor.js) |
| Rivais e dificuldade | [soloSim.js](soloSim.js), [soloUI.js](soloUI.js) |
| Salas no navegador e convites | [rooms.js](rooms.js), [invite.js](invite.js), [network.js](network.js) |
| Controles por toque e rotação | [mobile.js](mobile.js), [mobile.css](mobile.css) |
| Servidor de rede local | [Server.cs](Server.cs), [Race.cs](Race.cs) |
| Travessias e poderes | [cattle.js](cattle.js), [impact.js](impact.js), [powers.js](powers.js) |

## Alterações e testes

Edite os arquivos nesta pasta e execute `python build.py` na raiz do projeto. Os scripts [pack.py](pack.py) e [soloPack.py](soloPack.py) incorporam os recursos nas páginas HTML. Para testar a sala local, siga o [guia de multiplayer](LEIA-ME.txt).
