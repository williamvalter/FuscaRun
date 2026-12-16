let frontBar,damage=[0,0,0,0,0,0],damageLoss=0,crashSpin=0,ownRig=null,fragMaterials;
const particleShape=new T.BoxGeometry(1,1,1);
function makeRig(o){
 const get=ref=>o?o.map.get(ref):ref;
 const root=get(bodyGroup),parts=[],drop=[get(cap),get(rearBar),get(frontBar),get(mirrorLeft)];
 const plate=get(numberplate),lamp=get(looseLamp);
 function collect(node,mat){
  if(node.isSprite||node===plate||node===lamp)return;
  node.updateMatrix();let frame=mat.clone().multiply(node.matrix);
  if(node.isMesh){
   let base=node.geometry;
   node.geometry=base.clone();
   parts.push({node,base,frame,inv:frame.clone().invert()})
  }
  for(let child of node.children)collect(child,frame)
 }
 for(let child of root.children)collect(child,new T.Matrix4());
 return {parts,drop,plate,lamp}
}
function freeRig(rig){
 if(!rig)return;
 for(let {node,base} of rig.parts){node.geometry.dispose();node.geometry=base}
 for(let o of rig.drop)o.visible=true
 rig.plate.position.set(-.017,.673,1.898);rig.lamp.position.set(.613,.585,1.732)
}
function resetDamage(){
 freeRig(ownRig);ownRig=null;damage.fill(0);damageLoss=crashSpin=0;
 for(let q of wreckBits)scene.remove(q.o);wreckBits.length=0;
 if(!$('integrity')){
  let meter=document.createElement('div');meter.id='integrity';
  meter.innerHTML='<span id="healthText"></span><div><i id="healthFill"></i></div>';$('timerBox').appendChild(meter)
 }
 $('integrity').hidden=true;
 for(let obj of [cap,rearBar,frontBar,mirrorLeft])obj.visible=true
}
function soloDamage(force,side,nose){
 side=clamp(side,-1,1);
 let zones=damage.map((val,i)=>{
  let weight=clamp(1-.85*abs(nose-(1-floor(i/2))),0,1)*clamp(1+(i%2?side:-side)*.94,.06,1);
  return min(1,val+weight*(.09*force+.75*force*force))
 });
 crashSpin=clamp(crashSpin+side*(.2-.85*nose)*force,-1.05,1.05);
 pitch-=.082*nose*force;bank+=side*.087*force;
 applyCrash({damage:zones,loss:zones.reduce((a,b)=>a+b,0)/6,side,nose,force,x,s,v});
}
function crumple(rig,zones){
 let [fl,fr,ml,mr,rl,rr]=zones,pt=V();
 let rear=.5*(rl+rr);
 rig.plate.position.set(-.017+.052*(rl-rr),.673-.079*rear,1.898-.342*rear);
 rig.lamp.position.set(.613-.085*rr,.585-.105*rr,1.732-.23*rr);
 for(let {node,base,frame,inv} of rig.parts){
  let g=node.geometry,src=base.attributes.position,dst=g.attributes.position,colors=g.attributes.color;
  for(let i=0;i<src.count;i++){
   pt.fromBufferAttribute(src,i).applyMatrix4(frame);
   let {x:u,y:h,z:z}=pt,right=smooth((u+.61)/1.22),end=smooth((abs(z)-.63)/1.29);
   let nose=z<0?mix(fl,fr,right):mix(rl,rr,right);
   let side=mix(ml,mr,right)*(1-smooth((abs(z)-.52)/1.29));
   let cabin=1-.91*smooth((h-.79)/.55),outer=smooth((abs(u)-.27)/.45);
   let crush=end*nose*cabin,fold=sin(u*12+z*8+h*7)*sin(5*u-14*h+9*z),kink=sin(z*24+u*8+h*4);
   let depth=(side+.55*nose*end)*outer*cabin;
   pt.z-=Math.sign(z)*crush*(.42+.069*fold+.034*kink);
   pt.x-=Math.sign(u)*depth*(.193+.051*fold+.023*kink);
   pt.y+=crush*(.071*fold+.052*kink+.14*sin((abs(z)-.98)*4.4))+.095*side*outer*fold*cabin;
   pt.y-=max(side,.6*nose)*smooth((h-1.04)/.45)*(.057+.013*fold);
   if(colors&&node.material.vertexColors){
    let scratch=clamp((crush+depth)*(.31+.7*smooth((fold+.3*kink-.21)/.4)),0,.97);
    colors.setXYZ(i,1-scratch*.81,1-scratch*.87,1-scratch*.88)
   }
   pt.applyMatrix4(inv);dst.setXYZ(i,pt.x,pt.y,pt.z)
  }
  dst.needsUpdate=true;if(colors)colors.needsUpdate=true;
  g.computeVertexNormals();g.computeBoundingSphere()
 }
}
function crashSound(strength){
 if(!engine||mute)return;
 let {c,out}=engine,t=c.currentTime,b=c.createBuffer(1,Math.floor(c.sampleRate*.52),c.sampleRate),a=b.getChannelData(0);
 let low=0;
 for(let i=0;i<a.length;i++){
  let time=i/c.sampleRate,noise=Math.random()*2-1;
  low+=.104*(noise-low);
  a[i]=strength*(low*2.5*exp(-time*12)+noise*(.17+.2*cos(time*105))*exp(-time*8)+.39*sin(time*(600-450*time))*exp(-time*16))
 }
 let source=c.createBufferSource();source.buffer=b;source.connect(out);source.start(t);
 if(strength>.52){beep(244,.18,strength*.07,'triangle');beep(498,.1,strength*.03,'triangle')}
}
function fling(o,d,origin,r,kick,life){
 let p=at(d.s),forward=d.v*(.32+.37*Math.random()),lateral=kick*(.65+Math.random()*.7);
 o.visible=true;o.position.copy(origin);scene.add(o);
 wreckBits.push({o,age:0,life,r,d:d.s,u:d.x,forward,lateral,dy:1.4+d.force*3.1*Math.random(),spin:5+Math.random()*12,axis:V(Math.random()-.5,.55,Math.random()-.5).normalize(),origin:p})
}
function emitCrash(d,rig,remote){
 let [fl,fr,ml,mr,rl,rr]=d.damage;
 let broken=[max(ml,rl)>.42, max(rl,rr)>.76||rl+rr>1.09,max(fl,fr)>.76||fl+fr>1.14,ml>.65];
 let visible=!remote||abs(d.s-s)<44;
 for(let i=0;i<4;i++){
  let part=rig.drop[i];if(!broken[i]||!part.visible)continue;
  part.visible=false;
  if(!visible)continue;
  let copy=part.clone(true),start=part.getWorldPosition(V());part.getWorldQuaternion(copy.quaternion);
  fling(copy,d,start,i===0?.11:.075,i===0||i===3?-3:(d.side||.6)*3,2.25)
 }
 if(!visible)return;
 let e=d.force,dir=d.side||.12;
 crashSound(e*(remote?.31*clamp(1-abs(d.s-s)/40,0,1):1));
 if(!fragMaterials)fragMaterials=[plain(0xffc272),plain(0xff8029),mat(0x523426),mat(0x716861),mat(0x18181a)];
 let origin=spot(d.s+1.74*d.nose,d.x+dir*.77,.48);
 for(let j=0;j<min(36,round(e*34));j++){
  let spark=j%3!==0;
  let bit=new T.Mesh(particleShape,fragMaterials[spark?j%2:2+j%5%3]);
  if(spark)bit.scale.set(.009,.009,.04+Math.random()*.15);else bit.scale.set(.025+Math.random()*.088,.018,.031+Math.random()*.11);
  fling(bit,d,origin,.03,dir*2+(Math.random()-.5)*6,spark?.08+.27*Math.random():.8+.8*Math.random())
 }
}
function applyCrash(d,o=null){
 let rig;
 if(o){rig=o.rig||(o.rig=makeRig(o))}
 else{
  rig=ownRig||(ownRig=makeRig());damage=d.damage.slice();damageLoss=d.loss;
  let remaining=round(100*(1-damageLoss));
  $('integrity').hidden=false;
  txt('healthText','Lataria  '+remaining+'%');
  $('healthFill').style.width=remaining+'%';
  $('healthFill').style.background=remaining<30?'#ff6444':remaining<64?'#ffc35a':'#dbf77e'
 }
 crumple(rig,d.damage);emitCrash(d,rig,o)
}
function debrisStep(dt){
 for(let i=wreckBits.length-1;i>=0;i--){
  let q=wreckBits[i];q.age+=dt;
  if(q.age>q.life){scene.remove(q.o);wreckBits.splice(i,1);continue}
  let p=at(q.d);q.d+=q.forward*dt;q.u+=q.lateral*dt;
  q.dy-=dt*9.81;
  q.o.position.addScaledVector(V(sin(p.a)*q.forward+cos(p.a)*q.lateral,q.dy,-cos(p.a)*q.forward+sin(p.a)*q.lateral),dt);
  q.o.rotateOnAxis(q.axis,q.spin*dt);
  let ground=at(q.d),h=ground.h+ground.b*q.u+q.r;
  if(q.o.position.y<h){
   q.o.position.y=h;q.dy=abs(q.dy)*.33;q.spin*=.72;
   q.forward*=.72;q.lateral*=.74
  }
 }
}
