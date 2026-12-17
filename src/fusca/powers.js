const abilities=['','Pulso','Vórtice'],hues=['','#41eaff','#ff9c30'];
let cells=[],orbMap,ringGeo,beamGeo,energyGroup,lastPower=0,fxPool=[],effects=new Map();
function createPowerArt(){
 energyGroup=group(scene);
 orbMap=radial([[0,'white'],[.15,'#ffffffe0'],[.32,'#ffffff65'],[.62,'#ffffff1e'],[1,'#ffffff00']]);
 ringGeo=new T.TorusGeometry(1,.028,6,44);
 beamGeo=new T.OctahedronGeometry(.39);
 let icons=[null];
 for(let type of [1,2]){
  icons.push(graphic(256,256,(c,w,h)=>{
   c.translate(128,128);c.fillStyle='#081822';c.beginPath();c.arc(0,0,94,0,TAU);c.fill();
   c.strokeStyle=hues[type];c.lineWidth=12;c.stroke();c.shadowColor=hues[type];c.shadowBlur=13;
   c.strokeStyle='white';c.lineWidth=10;c.lineCap='round';c.fillStyle='white';
   if(type===1){
    c.beginPath();for(let [x,y] of [[12,-72],[-48,9],[-6,9],[-17,72],[49,-11],[9,-11],[24,-72]])c.lineTo(x,y);c.fill()
   }else for(let a of [0,1,2]){c.rotate(TAU/3);c.beginPath();c.moveTo(-12,14);c.bezierCurveTo(-53,4,-51,-54,12,-61);c.stroke()}
  }))
 }
 for(let lane=-1;lane<=1;lane++){
  let root=group(energyGroup),mat=plain(0xffffff,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}),loops=[];
  for(let j=0;j<2;j++){let r=mesh(ringGeo,mat,root);r.scale.setScalar(.52+.08*j);loops.push(r)}
  let core=new T.Sprite(new T.SpriteMaterial({map:icons[1],transparent:true,depthWrite:false}));core.scale.setScalar(1.19);root.add(core);
  let halo=new T.Sprite(new T.SpriteMaterial({map:orbMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.66}));
  halo.scale.setScalar(2.45);root.add(halo);cells.push({root,mat,icons,core,halo,loops,lane})
 }
 let box=document.createElement('div');box.id='ability';box.hidden=true;
 box.innerHTML='<button id="rearPower"><b>Q</b> Atrás<small id="rearPowerRange"></small></button><div id="typePower"></div><button id="frontPower">Frente <b>E</b><small id="frontPowerRange"></small></button>';
 $('hud').appendChild(box);
 bindPower('rearPower',false);bindPower('frontPower',true)
}
function activatePower(ahead){
 if(!net||!active()||net.confirm)return;
 if(!net.self.power){message('PASSE POR UM SÍMBOLO',.83);return}
 sendAction(ahead?'ahead':'behind')
}
function resetPowers(){
 if(!energyGroup)return;
 energyGroup.visible=false;$('ability').hidden=true;lastPower=0;
 for(let obj of fxPool)obj.root.visible=false;
 effects.clear()
}
function powerFrame(){
 if(!energyGroup)createPowerArt();
 energyGroup.visible=!!net&&active();if(!energyGroup.visible){$('ability').hidden=true;return}
 let {data:r,self:d}=net,t=r.time+clamp((performance.now()-net.stamp)/1000,0,.11);
 let gate=r.gates[d.nextGate],power=d.power;
 for(let q of cells){
  q.root.visible=!power&&gate!=null&&gate-s<172;
  if(!q.root.visible)continue;
  let type=1+((d.nextGate+q.lane+r.round+1)%2),color=hues[type],l=q.lane*3.15;
  q.root.position.copy(spot(gate,l,.97+.115*sin(t*4+q.lane)));
  q.mat.color.set(color);q.halo.material.color.set(color);q.core.material.map=q.icons[type];
  for(let [j,o] of q.loops.entries())o.rotation.set(t*1.86+j*1.46,-at(gate).a+t*1.15,j+t*.86);
  paintRoad(gate,l,.84,1.62,q.mat.color.r,q.mat.color.g,q.mat.color.b,.94)
 }
 $('ability').hidden=!power;
 if(power)showTargets(r,d);
 if(power!==lastPower){
  if(power){
   message(abilities[power].toUpperCase()+' CARREGADO',.9);beep(644,.22,.14);beep(967,.41,.09);
   txt('typePower',abilities[power]);$('ability').style.setProperty('--charge',hues[power]);
   let fx=flashWave('pickup'+d.nextGate,power);fx.at=t;fx.kind=power
  }
  lastPower=power
 }
 let seen=new Set();
 for(let w of r.waves){
  let target=r.players.find(a=>a.id===w.to),caster=r.players.find(a=>a.id===w.from);if(!target||target.finish)continue;
  let age=t-w.arrive;if(age>.9)continue;
  let fx=effects.get(w.serial);
  if(!fx){
   fx=flashWave(w.serial,w.kind);
   if(w.from===d.id){message(abilities[w.kind].toUpperCase()+' → '+target.name,.8);beep(288,.36,.19,'triangle')}
   if(w.to===d.id){message('ALERTA  ·  '+(caster?.name||'Rival'),.48);beep(450,.18,.16)}
  }
  seen.add(w.serial);
  let phase=clamp((t-w.at)/(w.arrive-w.at),0,1);
  let loc=target===d?[s,x]:estimate(target);
  let z=mix(w.z,loc[0],phase),l=mix(w.l,loc[1],phase)+sin(phase*PI)*.53*sin(t*19);
  if(w.hit&&!fx.notified){
   fx.notified=true;if(abs(z-s)<50)stormSound(w.kind,clamp(1-abs(z-s)/52,.12,.82));
   if(w.to===d.id){message(w.kind===1?'PULSO  ·  PERDA DE VELOCIDADE':'VÓRTICE  ·  DERRAPAGEM',1.12);beep(96,.52,.34,'triangle')}
  }
  if(abs(z-s)<125)drawWave(fx,z,l,1.06+sin(phase*PI)*1.78,t,w.kind,age);
  else fx.root.position.set(0,-900,0)
 }
 for(let [k,fx] of effects){
  if(seen.has(k))continue;
  if(typeof k==='string'&&t-fx.at<.5){drawWave(fx,s,x,.61,t,fx.kind,(t-fx.at)*1.83);continue}
  fx.root.visible=false;effects.delete(k)
 }
}

