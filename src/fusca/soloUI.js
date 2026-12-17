let difficulty=1,soloRound=0;
const soloKey=()=> 'fuscarun.solo.best.'+difficulty;
function chooseLevel(i){
 difficulty=i;best=0;
 try{
  localStorage.setItem('fuscarun.solo.level',String(i));
  best=Number(localStorage.getItem(soloKey()))||0
 }catch{}
 txt('best',best?format(best):'—');
 document.querySelectorAll('#levels button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
 txt('levelHint',levels[i].info)
}
function initLevels(){
 let i=1;
 try{let stored=localStorage.getItem('fuscarun.solo.level');if(['0','1','2'].includes(stored))i=Number(stored)}catch{}
 levels.forEach((l,j)=>{
  let btn=document.createElement('button');
  btn.innerHTML='<span class="bars" aria-hidden="true">'+[0,1,2].map(k=>'<i class="'+(k<=j?'lit':'')+'"></i>').join('')+'</span>'+l.name;
  btn.onclick=()=>chooseLevel(j);
  $('levels').appendChild(btn)
 });
 chooseLevel(i)
}
function unloadSolo(){
 if(net){clearCars(net);net=null}
}
function start(){
 landscape();unloadSolo();reset();shuffleHerd();soundSetup();
 const r=soloGrid(difficulty,++soloRound,paintIndex,crossings);
 net={data:r,self:r.players[0],remotes:new Map(),order:[],stamp:Infinity};
 state='count';mode(true);s=0;x=cameraSide=0;countdown=3;prev=performance.now();
 $('rank').hidden=false;document.body.classList.add('racing');
 for(let d of r.players.slice(1))net.remotes.set(d.id,cloneFusca(d));
 soloBoard(net,r);beep(525,.2,.18);hud();draw(.016)
}
function sendAction(action){
 if(net.online){roomAction(net,action);return}
 const warning=launchPower(net.data,net.self,action==='ahead'?1:-1);
 if(warning)message(warning,1.05)
}
function soloBoard(n,r){
 n.order=r.players.slice().sort((a,b)=>a.place||b.place?(a.place||Infinity)-(b.place||Infinity):b.s-a.s||a.id-b.id);
 let place=n.order.indexOf(n.self)+1;
 txt('target',place+'º de 3  ·  '+levels[difficulty].name);
 setBoard('rank','<header>Classificação</header>'+n.order.map((d,i)=>{
  let gap=round(n.order[0].s-d.s);
  if(d.id!==1){
   let o=n.remotes.get(d.id);o.place=i+1;o.tag.firstChild.textContent=o.place+'º'
  }
  return rowHTML(d,i,d.place?d.place===1?'Venceu':'Chegou':r.time<0?'Grid':!i?'Líder':gap<1?'Juntos':'−'+gap+' m')
 }).join(''))
}
function netUpdate(dt){
 const n=net,r=n.data;
 if(n.online){readGrid(dt);return}
 const keys={...driveKeys,KeyW:throttle()};
 r.partial+=dt;
 while(r.partial>=fixed&&!n.self.finish){r.partial-=fixed;soloStep(r,keys)}
 readGrid(dt);
 if(n.self.finish){soloFinish(n,r);return}
 soloBoard(n,r)
}
function soloFinish(n,r){
 state='finish';clock=elapsed=n.self.finish;
 let record=!best||clock<best;
 if(record){best=clock;try{localStorage.setItem(soloKey(),String(best))}catch{}}
 $('hud').hidden=true;beep(620,.5,.15);setTimeout(()=>{if(state==='finish')beep(930,.7,.145)},150);
 // Complete any remaining opponents under the same physics without a waiting screen.
 for(let t=0;t<24000&&r.placed<3;t++)soloStep(r,{});
 const final=r.players.slice().sort((a,b)=>(a.place||4)-(b.place||4));
 const rows=final.map((d,i)=>rowHTML(d,i,d.finish?format(d.finish):'Não terminou')).join('');
 showPanel('Serra do Poente  /  '+levels[difficulty].name,n.self.place===1?'VITÓRIA!':n.self.place+'º LUGAR',
  '<div id="grid">'+rows+'</div><p class="netText">'+(record?'Novo recorde pessoal':'Recorde pessoal')+'  ·  '+format(best)+' &nbsp; / &nbsp; Máxima de '+round(topSpeed*3.6)+' km/h</p>',
  [['Revanche',start],['Mudar dificuldade',menu]])
}
function pause(){
 if(net?.online){netPause();return}
 if(state==='pause'){state=resumeState;disableOverlay();$('touch').hidden=false;prev=performance.now();document.activeElement.blur();soundSetup();audio();return}
 if(!active())return;
 resumeState=state;state='pause';
 showPanel('Corrida solo  /  '+levels[difficulty].name,'PAUSA','<p>'+format(clock)+'  ·  '+round(lengthM-s)+' m até a chegada</p>',[['Continuar',pause],['Reiniciar',start],['Mudar dificuldade',menu]])
}
