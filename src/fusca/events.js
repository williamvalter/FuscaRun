const storeKey='fuscarun.record.v2';
function choose(i){
 paintIndex=i;let color=colors[i][1];carPaint(i);
 document.querySelectorAll('.swatch').forEach((e,n)=>{e.classList.toggle('on',n===i);e.setAttribute('aria-pressed',String(i===n))});
 try{localStorage.setItem('fusca.color',String(i))}catch{}
}
function toggleSound(){
 mute=!mute;if(!mute)soundSetup();$('waves').setAttribute('d',mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
 $('sound').title=mute?'Ligar som (M)':'Desligar som (M)';audio()
}
async function fullscreen(){try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{$('full').title='Tela cheia com F11'}}
function swapCam(){camMode=1-camMode;cameraSide=x;draw(.016)}
function disableOverlay(){
 $('overlay').hidden=true;$('corner').hidden=false;$('flash').style.opacity=0
}
function mode(inRace){
 $('menu').hidden=inRace;$('hud').hidden=$('touch').hidden=$('cam').hidden=$('pause').hidden=!inRace;
 disableOverlay();document.activeElement.blur()
}
function reset(){
 driveKeys={};s=clock=lap=elapsed=topSpeed=v=vx=bank=steer=pitch=yaw=rev=drive=braked=bump=shiftTimer=hitTimer=impacts=noticeUntil=0;
 resetAnimals();resetDamage();resetRide();x=cameraSide=1.82;sector=gear=1;stop=false;notice='';frame=0;since=0;log=0
}
function start(){
 reset();shuffleHerd();soundSetup();state='count';countdown=3;mode(true);
 txt('target',best?'Recorde  '+format(best):'Ouro  1:25,000');beep(525,.21,.18);prev=performance.now();hud();draw(.016)
}
function menu(){
 state='menu';reset();mode(false);txt('best',best?format(best):'—');audio();draw(.016)
}
function screen(label,title,body,buttons){
 $('overlay').hidden=false;$('corner').hidden=true;$('touch').hidden=true;$('flash').style.opacity=0;
 $('panel').innerHTML='<div class="small">'+label+'</div><h2>'+title+'</h2>'+body+'<div class="actions"></div>';
 let group=$('panel').lastChild;
 buttons.forEach(([label,fn],i)=>{let b=document.createElement('button');b.className=i?'soft':'primary';b.textContent=label;b.onclick=fn;group.appendChild(b)});
 $('panel').scrollTop=0;driveKeys={};audio()
}
function endRace(){
 state='finish';elapsed=clock;let record=!best||clock<best;
 if(record){best=clock;try{localStorage.setItem(storeKey,String(best))}catch{}}
 $('hud').hidden=true;beep(620,.5,.15);setTimeout(()=>{if(state==='finish')beep(930,.8,.145)},150);
 let next=clock>115?115:clock>99?99:clock>85?85:0;
 screen('Serra do Poente  /  3,20 km',medal(clock),'<div class="stats"><div><label>Tempo</label><b>'+format(clock)+'</b></div><div><label>Máxima</label><b>'+round(topSpeed*3.6)+' km/h</b></div><div><label>Batidas</label><b>'+impacts+'</b></div></div><p>'+'Travessias sem colisão · '+passes+' de 5.</p><p>'+(record?'Novo recorde pessoal.':'Seu recorde é '+format(best)+'.')+(next?' Faltaram '+(clock-next).toFixed(2).replace('.',',')+' s para a próxima medalha.':' Você conquistou o ouro!')+'</p>',[['Correr de novo',start],['Menu',menu]])
}
let resumeState='race';
function pause(){
 if(net){netPause();return}
 if(state==='pause'){state=resumeState;disableOverlay();$('touch').hidden=false;prev=performance.now();document.activeElement.blur();soundSetup();audio();return}
 if(!active())return;
 resumeState=state;state='pause';
 screen('Serra do Poente','PAUSA','<p>'+format(clock)+'  ·  '+round(lengthM-s)+' m até a chegada</p>',[['Continuar',pause],['Reiniciar',start],['Menu',menu]])
}
function help(){
 state='help';
 screen('Contrarrelógio','COMO JOGAR',`<p>Em rede, ganha quem cruza a linha primeiro. As batidas amassam a lataria, soltam peças e reduzem a potência. O dano é zerado na próxima largada.</p><p>No modo individual, corra pelos quatro setores da Serra do Poente, uma estrada fictícia inspirada em Santa Catarina. Chegue em até <b>1:25</b> para ganhar ouro, <b>1:39</b> para prata ou <b>1:55</b> para bronze. As penalidades de tempo abaixo valem só neste modo.</p>
 <ul><li><kbd>W</kbd> ou <kbd>↑</kbd> acelerar &nbsp; <kbd>S</kbd> ou <kbd>↓</kbd> frear</li>
 <li><kbd>A</kbd> <kbd>D</kbd> ou <kbd>←</kbd> <kbd>→</kbd> virar &nbsp; <kbd>Espaço</kbd> freio de mão</li>
 <li><kbd>C</kbd> trocar câmera &nbsp; <kbd>R</kbd> recomeçar &nbsp; <kbd>Esc</kbd> pausar</li>
 <li><kbd>F</kbd> tela cheia &nbsp; <kbd>M</kbd> som</li></ul>
 <p>São cinco travessias de gado. Desvie ou freie para o animal passar. Uma colisão com uma vaca custa quatro segundos e reduz a velocidade. A chuva diminui a aderência. Os faróis acendem sozinhos.</p><p>O câmbio é automático. Faça correções curtas no volante e freie antes de curvas fechadas. Cada toque na proteção soma 2,5 segundos. No celular, gire a tela e use os botões.</p>
 <details><summary>Créditos e licenças</summary>
 <p>Jogo original FuscaRun. Texturas de asfalto, casca de pinheiro, pedras e solo do Poly Haven, CC0. Motor gráfico Three.js, licença MIT. Fontes Barlow e Barlow Condensed, SIL OFL. Texturas de céu, ferrugem, galhos e capim produzidas com a ferramenta integrada de imagens da OpenAI. A corrida, o terreno e o carro são renderizados localmente em tempo real.</p>
 <details><summary>Descrições usadas para gerar as imagens</summary><p>!!art!!</p></details>
 <pre>!!license!!</pre></details>`,[['Correr',start],['Voltar',menu]])
}
let forceDetail=false;
function detailMode(value){
 forceDetail=!!value;quality=1;log=0;
 $('detail').setAttribute('aria-pressed',String(forceDetail));
 let size=min(renderer.capabilities.maxTextureSize,forceDetail?3072:2048);
 if(size!==sun.shadow.mapSize.x){
  if(sun.shadow.map)sun.shadow.map.dispose();
  sun.shadow.map=null;sun.shadow.mapSize.set(size,size)
 }
 fit();
 if(active())message(forceDetail?'QUALIDADE ALTA':'QUALIDADE AUTOMÁTICA',1.14);
 try{localStorage.setItem('fusca.detail',forceDetail?'high':'auto')}catch{}
}
function initUI(){
 $('detail').onclick=()=>detailMode(!forceDetail);
 try{if(localStorage.getItem('fusca.detail')==='high')detailMode(true)}catch{}
 try{best=Number(localStorage.getItem(storeKey))||0;paintIndex=clamp(parseInt(localStorage.getItem('fusca.color'))||0,0,colors.length-1)}catch{}
 colors.forEach(([name,color],i)=>{let b=document.createElement('button');b.className='swatch';b.title=name;b.setAttribute('aria-label',name);b.style.background='#'+color.toString(16).padStart(6,'0');b.onclick=()=>choose(i);$('colors').appendChild(b)});
 choose(paintIndex);menu();$('sound').onclick=toggleSound;$('full').onclick=fullscreen;$('cam').onclick=swapCam;$('pause').onclick=pause;$('start').onclick=start;$('help').onclick=help;
 for(let el of document.querySelectorAll('.circle'))el.setAttribute('aria-label',el.title);
 for(let el of document.querySelectorAll('[data-k]')){
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);driveKeys[el.dataset.k]=true;el.classList.add('pressed')});
  el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>{driveKeys[el.dataset.k]=false;el.classList.remove('pressed')};
  el.oncontextmenu=e=>e.preventDefault()
 }
 initLan();
 window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||(state==='network'&&!net))return;
 if(net&&(!active()||net.confirm||e.code==='KeyR')){if(active()&&e.code==='Escape')netPause();return}
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 let k=e.code;
 if((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'&&!active())return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();
 driveKeys[k]=true;if(e.repeat)return;
 if(net&&(k==='KeyE'||k==='KeyQ'))activatePower(k==='KeyE');
 if(k==='KeyF')fullscreen();
 if(k==='KeyG')detailMode(!forceDetail);
 if(k==='KeyM')toggleSound();
 if(k==='KeyC'&&active())swapCam();
 if(k==='Escape'||k==='KeyP'){if(state==='help'||state==='finish')menu();else pause()}
 if(k==='KeyR'&&state!=='help'&&state!=='menu')start();
 if(k==='Enter'||k==='Space'&&!active()){
 if(state==='menu'||state==='finish')start();else if(state==='pause')pause()
 }});
 window.addEventListener('keyup',e=>{driveKeys[e.code]=false});
 window.addEventListener('blur',()=>{driveKeys={};if(active()&&!net)pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()&&!net)pause()});
}
boot()





