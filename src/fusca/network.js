const lanBuild=false;
let net=null;
const lanColor=i=>'#'+colors[i][1].toString(16).padStart(6,'0');
function initLan(){
 $('lan').onclick=networkMenu;
 if(lanBuild)networkMenu()
}
function networkMenu(){
 state='network';
 if(!lanBuild){
 screen('FuscaRun  /  2 a '+colors.length+' pilotos','EM REDE','<p>Para abrir uma sala no Windows, extraia o pacote <b>FuscaRun-Rede.zip</b> e abra <b>FuscaRun.exe</b>. O jogo vai abrir no navegador.</p><p>Se um amigo já abriu a sala, acesse o link que ele enviou na mesma rede local.</p>',[['Voltar',menu]]);
 return
 }
 screen('FuscaRun  /  2 a '+colors.length+' pilotos','EM REDE','<label for="nick">Nome do piloto</label><input id="nick" maxlength="16" autocomplete="off" placeholder="Seu nome"><div id="warn" role="alert"></div><p class="netText">Seu nome aparece acima do Fusca para os outros pilotos e no ranking da corrida. A primeira pessoa a entrar controla a largada.</p>',[['Entrar na sala',joinRoom],['Modo solo',menu]]);
 try{$('nick').value=localStorage.getItem('fuscarun.nick')||''}catch{}
 $('nick').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')joinRoom();if(e.key==='Escape')menu()};
 $('nick').focus();$('nick').select()
}
function joinRoom(){
 if(net)return;
 let name=$('nick').value.trim().replace(/[^\p{L}\p{N} ._-]/gu,'').trim();
 if(!name){txt('warn','Digite um nome para entrar.');return}
 soundSetup();
 let key=Array.from(crypto.getRandomValues(new Uint8Array(16)),i=>i.toString(16).padStart(2,'0')).join('');
 net={key,name,action:'join',color:paintIndex,remotes:new Map(),round:0,last:performance.now(),panel:'',order:[],timer:null};
 $('nick').disabled=true;document.querySelectorAll('#panel button').forEach(e=>e.disabled=true);
 txt('warn','Entrando…');exchange(net)
}
function packet(n,action){
 const k=driveKeys,keys=(k.KeyW||k.ArrowUp?1:0)|(k.KeyS||k.ArrowDown?2:0)|(k.KeyA||k.ArrowLeft?4:0)|(k.KeyD||k.ArrowRight?8:0)|(k.Space?16:0);
 return [n.key,action,keys,n.color,n.name].join('|')
}
function sendAction(action){
 if(!net)return;
 net.action=action;clearTimeout(net.timer);
 if(!net.busy)exchange(net)
}
async function exchange(n){
 if(net!==n||n.busy)return;
 n.busy=true;
 const ac=new AbortController(),cancel=setTimeout(()=>ac.abort(),1800);
 let action=n.action||'poll',sent=performance.now();n.action='';
 try{
 let res=await fetch('sync',{method:'POST',body:packet(n,action),signal:ac.signal,cache:'no-store'});
 let r=await res.json();if(net!==n)return;
 if(r.error){leaveRoom(r.error);return}
 let now=performance.now();n.last=now;n.stamp=now-min(65,(now-sent)*.5);n.data=r;
 processRoom(n,r);if(r.warning)message(r.warning,1.04)
 }catch(err){
 if(net!==n)return;
 if(!(err instanceof TypeError||err.name==='AbortError')){console.error(err);leaveRoom('Erro na sala. Entre novamente.');return}
 if(!n.data||performance.now()-n.last>5800){leaveRoom('Conexão perdida. Confira se a sala continua aberta.');return}
 if(active())message('RECONECTANDO…',1.2)
 }finally{
 clearTimeout(cancel);n.busy=false;
 if(net===n)n.timer=setTimeout(()=>exchange(n),n.action?0:active()?max(2,(n.order.length>8?38:31)-(performance.now()-sent)):190)
 }
}
function dropCar(o){
 freeRig(o.rig);
 scene.remove(o.root);o.tag.remove();for(let m of o.owned)m.dispose()
}
function clearCars(n){
 for(let o of n.remotes.values())dropCar(o);n.remotes.clear();
 $('rank').hidden=true;document.body.classList.remove('racing');
 $('pause').title='Pausar (Esc)';$('pause').setAttribute('aria-label',$('pause').title);
 $('pause').innerHTML='<svg viewBox="0 0 24 24"><path stroke-width="3" d="M8 5v14m8-14v14"/></svg>'
}
function notifyLeave(n){
 try{navigator.sendBeacon('sync',packet(n,'leave'))}catch{}
}
window.addEventListener('pagehide',()=>{if(net)notifyLeave(net)});
function leaveRoom(error){
 let n=net;if(!n)return;
 clearTimeout(n.timer);notifyLeave(n);clearCars(n);net=null;carPaint(paintIndex);
 menu();
 if(typeof error==='string'){networkMenu();txt('warn',error)}
}
function netPause(){
 if(!net||!active())return;
 net.confirm=!net.confirm;
 if(!net.confirm){disableOverlay();$('touch').hidden=false;return}
 screen('FuscaRun  /  Em rede','SAIR DA PISTA?','<p>A corrida continua para todos enquanto esta tela estiver aberta.</p>',[['Continuar',netPause],['Sair da sala',()=>leaveRoom()]])
}
function rowHTML(d,i,right){
 return '<div data-id="'+d.id+'" class="pilot'+(d.id===net.data.me?' mine':'')+'" style="--car:'+lanColor(d.color)+'"><strong>'+(i+1)+'º</strong><span dir="auto">'+d.name+'</span><em>'+right+'</em></div>'
}
function setBoard(id,html){
 let el=$(id);if(el._last!==html){el.innerHTML=html;el._last=html}
}
function lobby(n,r){
 const host=r.host===r.me;
 if(n.panel!=='lobby'+host){
 n.panel='lobby'+host;clearCars(n);state='network';mode(false);reset();carPaint(paintIndex);audio();
 try{localStorage.setItem('fuscarun.nick',n.name)}catch{}
 screen('FuscaRun  /  Serra do Poente','SALA LOCAL','<label for="invite">Convide amigos na mesma rede</label><div id="share"><input id="invite" readonly><button id="copy">Copiar</button></div><div id="grid"></div><p class="netText" id="waiting"></p><p class="netText">W ou ↑ acelera · A e D viram · S freia · C troca a câmera. Passe nos símbolos para pegar um poder. E mira à frente e Q mira atrás. No celular, toque em Frente ou Atrás.</p>',[...(host?[['Dar largada',()=>sendAction('start')]]:[]),['Sair da sala',()=>leaveRoom()]]);
 $('invite').value=location.origin+location.pathname;
 $('invite').onclick=()=>$('invite').select();
 $('copy').onclick=()=>{$('invite').select();let ok=false;try{ok=document.execCommand('copy')}catch{}txt('copy',ok?'Copiado':'Ctrl+C');setTimeout(()=>{if($('copy'))txt('copy','Copiar')},1700)}
 }
 setBoard('grid',r.players.map((d,i)=>rowHTML(d,i,(d.id===r.me?'Você · ':'')+(d.id===r.host?'Organizador':colors[d.color][0]))).join(''));
 txt('waiting',r.players.length+' / '+colors.length+' pilotos   ·   '+(host?(r.players.length>1?'Pode dar a largada.':'Aguardando mais um piloto…'):'Aguardando a largada de '+r.players[0].name+'…'));
 if(host)document.querySelector('#panel .primary').disabled=r.players.length<2;
}
function standings(n,r){
 const host=r.host===r.me,kind='results'+r.complete+host;
 if(n.panel!==kind){
 state='finish';n.confirm=false;$('hud').hidden=true;audio();
 if(!n.panel)beep(850,.63,.2);n.panel=kind;
 screen('FuscaRun  /  Serra do Poente',r.complete?'RESULTADO':'CHEGADA','<div id="grid"></div><p class="netText" id="summary"></p><p class="netText">'+(r.complete?host?'Volte à sala para organizar outra corrida.':'Aguarde o organizador voltar à sala.':'Aguardando os outros pilotos…')+'</p>',[...(r.complete&&host?[['Voltar à sala',()=>sendAction('reset')]]:[]),['Sair da sala',()=>leaveRoom()]]);
 }
 setBoard('grid',n.order.map((d,i)=>rowHTML(d,i,d.finish?format(d.finish):round(lengthM-d.s)+' m restantes')).join(''));
 txt('summary',(n.self.place===1?'Vitória de '+n.self.name+'!':'Você chegou em '+n.self.place+'º lugar.')+'  ·  '+n.self.contacts+' colisões entre carros. Vale a ordem de chegada, sem acréscimo de tempo.')
}
function processRoom(n,r){
 n.self=r.players.find(d=>d.id===r.me);
 if(!r.racing){lobby(n,r);return}
 n.order=r.players.slice().sort((a,b)=>a.place||b.place?(a.place||Infinity)-(b.place||Infinity):b.s-a.s||a.id-b.id);
 if(n.round!==r.round){
 clearCars(n);reset();placeHerd(r.crossing);n.round=r.round;n.panel='';n.confirm=false;carPaint(n.self.color);
 state='count';mode(true);s=n.self.s;x=cameraSide=n.self.x;countdown=3;prev=performance.now();beep(525,.2,.18);
 $('rank').hidden=false;document.body.classList.add('racing');
 $('pause').title='Sair da corrida (Esc)';$('pause').setAttribute('aria-label',$('pause').title);
 $('pause').innerHTML='<svg viewBox="0 0 24 24"><path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/></svg>';
 }
 if(n.self.finish){standings(n,r);return}
 let place=n.order.indexOf(n.self)+1;
 txt('target',place+'º de '+n.order.length+'  ·  '+n.self.name);
 setBoard('rank','<header>Classificação</header>'+n.order.map((d,i)=>{
 let gap=round(n.order[0].s-d.s);
 return rowHTML(d,i,d.place?d.place===1?'Venceu':'Chegou':r.time<0?'Grid':!i?'Líder':gap<1?'Juntos':'−'+gap+' m')
 }).join(''));
 for(let [id,o] of n.remotes)if(!r.players.some(d=>d.id===id)){dropCar(o);n.remotes.delete(id)}
 for(let [i,d] of n.order.entries()){
 if(d.id===r.me)continue;
 if(!n.remotes.has(d.id))n.remotes.set(d.id,cloneFusca(d));
 let o=n.remotes.get(d.id);o.d=d;o.place=i+1;o.tag.firstChild.textContent=o.place+'º'
 }
}
// Bake fixed parts once in each moving group's coordinate system, then share
// the buffers across all seven opponents. Wheels and damage still move separately.
let fleetParts=null;
function prepareFleet(){
 const roots=[bodyGroup,rearBar,frontBar,mirrorLeft,numberplate,looseLamp,...tires.map(w=>w.tire)];
 const skip=new Set(),batches=new Map(),distant=new T.Group();
 for(let root of roots){
  const groups=new Map();
  function visit(obj,matrix){
   if(roots.includes(obj)||obj===cap||obj.isSprite)return;
   obj.updateMatrix();let local=matrix.clone().multiply(obj.matrix);
   if(obj.isMesh&&!obj.material.transparent){
    let m=obj.material;
    if(!groups.has(m))groups.set(m,[]);
    groups.get(m).push([obj,local])
   }
   for(let child of obj.children)visit(child,local)
  }
  for(let child of root.children)visit(child,new T.Matrix4());
  const meshes=[];
  for(let [material,items] of groups){
   if(items.length<2)continue;
   let geo=new T.BufferGeometry(),total=0,indices=[],reduced=[];
   const attrs=['position','normal','uv'];if(material.vertexColors)attrs.push('color');
   for(let [o] of items)total+=o.geometry.attributes.position.count;
   for(let attr of attrs){let stride=attr==='uv'?2:3;geo.setAttribute(attr,new T.BufferAttribute(new Float32Array(total*stride).fill(attr==='color'?1:0),stride))}
   let base=0;
   for(let [o,matrix] of items){
    skip.add(o);let g=o.geometry.clone().applyMatrix4(matrix);
    for(let attr of attrs)if(g.attributes[attr])geo.attributes[attr].array.set(g.attributes[attr].array,base*geo.attributes[attr].itemSize);
    let size=g.attributes.position.count,idx=g.index;
    for(let i=0;i<(idx?idx.count:size);i++)indices.push(base+(idx?idx.getX(i):i));
    if(root===bodyGroup&&(material===paint||material===glassM||material===brakes)){
     let grid=g.userData.grid;
     if(grid){
      let [rows,cols]=grid,stride=cols+1;
      for(let y=0;y<rows;y+=3)for(let x=0;x<cols;x+=3){
       let i=base+y*stride+x,j=i+min(3,cols-x),k=i+min(3,rows-y)*stride;
       reduced.push(i,k,k+j-i,i,k+j-i,j)
      }
     }else for(let i=0;i<(idx?idx.count:size);i++)reduced.push(base+(idx?idx.getX(i):i))
    }
    base+=size;g.dispose()
   }
   geo.setIndex(indices);geo.computeBoundingSphere();
   if(reduced.length){
    let g=new T.BufferGeometry();g.attributes=geo.attributes;g.setIndex(reduced);
    distant.add(new T.Mesh(g,material))
   }
   let mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;meshes.push(mesh)
  }
  batches.set(root,meshes)
 }
 let rubber=plain(0x191616),rim=plain(0x726b60);
 for(let {holder} of tires){
  let {x,y,z}=holder.position;
  cylinder(distant,rubber,x,y,z,.308,.21,'x',14);
  cylinder(distant,rim,x,y,z,.153,.23,'x',12)
 }
 box(distant,rubber,0,.31,0,1.27,.21,3.32);
 return {skip,batches,distant}
}
function cloneFusca(d){
 if(!fleetParts)fleetParts=prepareFleet();
 const map=new Map(),shell=paint.clone(),lights=brakes.clone(),owned=[shell,lights];
 shell.userData.tint={value:new T.Color(colors[d.color][1])};
 shell.onBeforeCompile=sh=>{paint.onBeforeCompile(sh);sh.uniforms.tint=shell.userData.tint};
 function copy(obj){
 let q=obj.clone(false);map.set(obj,q);
 if(obj.material===paint||obj.material===flaked)q.material=shell;
 if(obj.material===brakes)q.material=lights;
 if(redGlows.includes(obj)){q.material=obj.material.clone();owned.push(q.material)}
 for(let child of obj.children)if(!child.isLight&&!fleetParts.skip.has(child))q.add(copy(child));
 if(fleetParts.batches.has(obj))for(let mesh of fleetParts.batches.get(obj))q.add(copy(mesh));
 return q
 }
 let root=copy(car),far=copy(fleetParts.distant);scene.add(root);
 const close=root.children.filter(obj=>obj!==map.get(shadow));root.add(far);
 far.visible=false;
 let tag=document.createElement('div');tag.className='tag';tag.style.setProperty('--car',lanColor(d.color));tag.append(document.createElement('b'),document.createTextNode(d.name));
 $('labels').append(tag);
 return {root,far,close,tag,map,owned,shell,lights,d,x:d.x,s:d.s}
}
function estimate(d){
 const age=clamp((performance.now()-net.stamp)/1000,0,.105);
 return [min(lengthM,d.s+age*sqrt(max(0,d.v*d.v-d.vx*d.vx))),clamp(d.x+age*d.vx,-4.52,4.52)]
}
function netUpdate(dt){
 const n=net,d=n.self,r=n.data,t=r.time+clamp((performance.now()-n.stamp)/1000,0,.15);
 if(state==='count'){
 let k=Math.ceil(countdown);countdown=clamp(-t,0,3);
 if(t>=0){state='race';beep(963,.47,.28);message('VAI!',.7)}
 else if(k!==Math.ceil(countdown))beep(525,.2,.21)
 }
 let [a,b]=estimate(d);
 s=abs(a-s)>5?a:damp(s,a,52,dt);x=damp(x,b,51,dt);
 v=d.v;vx=d.vx;steer=d.steer;yaw=d.yaw;bank=d.bank;pitch=d.pitch;gear=d.gear;railSide=d.rail;
 rev=state==='count'&&(driveKeys.KeyW||driveKeys.ArrowUp)?.65:d.rev;
 drive=d.drive;braked=d.skid;shiftTimer=d.shift;stop=d.brake;
 clock=max(0,t);topSpeed=max(topSpeed,v);bump=max(0,bump-dt*2.9,d.shock);
 let next=min(4,1+floor(s/800));if(next!==sector){sector=next;message('SETOR 0'+sector,.9)}
 if(d.hits!==impacts){impacts=d.hits;bump=max(bump,d.force*.68);message(d.eventName,1.05);applyCrash(d)}
 nearAnimal=null;
 for(let [i,h] of herds.entries()){
 let q=r.falls[i];
 if(q){
 if(!h.hit)h.hit=animalImpact(h,q);
 while(h.hit.age<min(16,t-q.at))bodyMotion(h,1/120);
 continue
 }
 h.time=r.walk[i]?max(0,t-r.walk[i]):0;h.path=min(9.35,-7.4+h.time*h.rate);
 if(h.d>s&&h.d-s<146&&h.path<6.6)nearAnimal=h
 }
}
function netDraw(dt){
 camera.updateMatrixWorld();let rects=[];
 const rank=$('rank').getBoundingClientRect();
 for(let o of net.remotes.values()){
 const {root,tag,d,map}=o;
 let [a,b]=estimate(d);
 o.s=abs(a-o.s)>5?a:damp(o.s,a,52,dt);o.x=damp(o.x,b,51,dt);
 let delta=o.s-s;
 root.visible=delta> -5&&delta<180&&!d.finish&&!(delta< -3.5&&abs(o.x-x)<1.53);
 tag.hidden=true;
 if(!root.visible)continue;
 const low=delta>(quality<.8?17:28);
 if(o.far.visible!==low){
  o.far.visible=low;for(let obj of o.close)obj.visible=!low
 }
 let p=at(o.s);
 root.position.copy(pos(p,o.x,.012));root.rotation.set(atan(p.g),-p.a-d.yaw,p.b,'YXZ');
 map.get(bodyGroup).rotation.z=d.bank+d.shock*.025*sin(since*32);
 map.get(bodyGroup).rotation.x=d.pitch;
 if(d.hits!==o.seen){if(d.hits)applyCrash(d,o);o.seen=d.hits}
 map.get(numberplate).rotation.z=-.072-.19*max(d.damage[4],d.damage[5]);
 map.get(looseLamp).rotation.z=-.16-.6*d.damage[5];
 map.get(rearBar).rotation.z=.042+.22*(d.damage[5]-d.damage[4])+.012*sin(since*42);
 o.shell.envMapIntensity=paint.envMapIntensity;o.shell.roughness=paint.roughness;
 o.lights.color.setHex(d.brake?0xff4530:0xac1609);
 for(let l of redGlows)if(map.has(l))map.get(l).material.opacity=d.brake?1:.36;
 for(let w of tires){map.get(w.tire).rotation.x=-o.s/.309;map.get(w.holder).rotation.y=w.front?-d.steer*.32:0}
 map.get(bodyGroup).position.y=-.035*d.loss;
 if(!low)suspension(o,map.get(bodyGroup),tires.map(w=>[w,map.get(w.holder)]),d,dt);
 if(delta< -3.4||delta>145)continue;
 let pt=pos(p,o.x,1.74).project(camera);
 if(pt.z>1||pt.z< -1||abs(pt.x)>1.02||abs(pt.y)>1)continue;
 let scale=clamp(1.06-max(0,delta)*.004,.74,1),w=scale*(48+9.1*d.name.length);
 let left=clamp((pt.x+1)*innerWidth*.5,w/2+3,innerWidth-w/2-3),top=(1-pt.y)*innerHeight*.5-7;
 let overlaps=(a,b)=>rects.some(q=>abs(a-q.left)<(w+q.w)/2&&abs(b-q.top)<33)||
   (a+w/2>rank.left-3&&b-35<rank.bottom&&b>rank.top);
 if(overlaps(left,top)){
  let found=false;
  for(let j=1;j<=net.remotes.size&&!found;j++)for(let sign of [-1,1]){
   let y=top+sign*35*j;
   if(y>34&&y<innerHeight-36&&!overlaps(left,y)){top=y;found=true;break}
  }
 }
 rects.push({left,top,w});tag.style.transformOrigin='bottom center';tag.style.transform='translate('+round(left)+'px,'+round(max(32,top))+'px) translate(-50%,-100%) scale('+scale+')';tag.hidden=false
 }
}
function netMap(ctx,p,f){
 for(let o of net.remotes.values()){
 let d=o.s-s;if(d< -50||d>262||o.d.finish)continue;
 let q=at(o.s),u=((q.x-p.x)*cos(p.a)+(q.z-p.z)*sin(p.a))*f+o.x*3.5,y=((q.z-p.z)*cos(p.a)-(q.x-p.x)*sin(p.a))*1.04;
 ctx.beginPath();ctx.arc(u,y,11,0,TAU);ctx.fillStyle=lanColor(o.d.color);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#102029';ctx.stroke()
 }
}



