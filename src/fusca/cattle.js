let herds=[],passes=0,nearAnimal=null,animalStops=0;
const farmSites=!!sites!!,crossings=farmSites.map(row=>row[0]),farmRails=[];
const possibleSites=farmSites.flat();
function gap(d){
 let best=1e4;
 for(let point of possibleSites)best=min(best,abs(point-d));
 return best
}
function placeHerd(layout){
 for(let [i,h] of herds.entries()){
  let d=crossings[i]=h.d=layout[i],sign=h.sign;
  sign.s=d-106;sign.obj.position.copy(spot(sign.s,6,0));sign.obj.rotation.y=-at(sign.s).a;
 }
 for(let q of farmRails)q.obj.visible=!crossings.includes(q.d);
 resetAnimals()
}
function shuffleHerd(){
 let previous=crossings;
 try{previous=JSON.parse(localStorage.getItem('fusca.lastHerd'))||crossings}catch{}
 let next=farmSites.map((row,i)=>{
  let choices=row.filter(d=>d!==previous[i]&&d!==crossings[i]);
  return choices[floor(Math.random()*choices.length)]
 });
 try{localStorage.setItem('fusca.lastHerd',JSON.stringify(next))}catch{}
 placeHerd(next)
}
function surfaceY(s,x){
 let grid=[5.05,5.36,5.82,6.54,7.32,8.45,10.6,14.2,18,25,33,46,61,80],i=1;
 while(grid[i]<abs(x)&&i<grid.length-1)i++;
 let l=grid[i-1],r=grid[i],u=clamp((abs(x)-l)/(r-l),0,1),q=floor(s/2)*2,f=(s-q)/2;
 if(x<0){let old=l;l=-r;r=-old;u=1-u}
 let a=height(q,l),b=height(q,r),c=height(q+2,l),d=height(q+2,r);
 return f>u?a+(c-a)*f+(d-c)*u:a+(b-a)*u+(d-b)*f
}
function makeCow(index){
 const cow=group(scene),torso=group(cow),head=group(torso),legs=[];
 let brown=index%2!==0,shade=brown?0x492311:0x171414;
 const fur=mat(shade,{specular:0x1d1711,shininess:9}),cream=mat(0xbeb49f),nose=mat(0x874b3d),hoof=mat(0x2e2520),eye=mat(0x040302,{specular:0xbbbbaa});
 let hide=mat(0xffffff,{side:T.DoubleSide,vertexColors:true,shininess:8,specular:0x151510});
 let shape=[[-.91,.074,.13,1.13],[-.83,.225,.346,1.072],[-.68,.334,.42,1.07],[-.45,.361,.41,1.045],[-.18,.403,.448,1.001],[.12,.409,.438,1.018],[.43,.34,.418,1.06],[.59,.321,.438,1.068],[.75,.247,.344,1.102],[.84,.162,.26,1.161]];
 let body=surface(torso,hide,80,52,(u,t)=>{let q=t*(shape.length-1),j=min(floor(q),shape.length-2),[x,w,h,y]=shape[j].map((a,i)=>mix(a,shape[j+1][i],q-j));return V(x,y+h*sin(TAU*u),w*cos(TAU*u))});
 let cp=body.geometry.attributes.color,pp=body.geometry.attributes.position;
 for(let i=0;i<cp.count;i++){
 let x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i);
 let f=sin(7*x+2*y+index)+sin(y*10-4*z+index*.74)+.56*sin(13*z+5*x+13*y)+.17*sin(45*y+22*x)+.14*sin(43*x-31*z);
 let w=new T.Color(shade).lerp(new T.Color(0xa79f89),smooth((f+(brown?-.83:-.03))/.19));w.multiplyScalar(.65+.37*smooth(y-.6));cp.setXYZ(i,w.r,w.g,w.b)
 }
 ell(torso,fur,-.744,1.13,0,.195,.285,.255);
 ell(torso,nose,-.55,.74,0,.207,.139,.188);
 let neck=ell(torso,fur,.77,1.224,0,.384,.254,.231,24);neck.rotation.z=.38;
 head.position.set(1.005,1.31,0);
 let h=ell(head,fur,.079,.008,0,.301,.2,.174,24);h.rotation.z=-.69;
 ell(head,cream,.149,.054,0,.092,.173,.144).rotation.z=.86;
 ell(head,nose,.292,-.159,0,.12,.092,.144);ell(head,fur,.224,-.229,0,.131,.043,.11);
 for(let a of [-1,1]){
 let ear=ell(head,fur,-.07,.123,a*.197,.074,.051,.119);ear.rotation.x=-.33*a;
 ell(head,nose,-.035,.138,a*.22,.051,.034,.077);
 ell(head,eye,.132,.068,a*.146,.036,.036,.021);ell(head,eye,.38,-.152,a*.069,.023,.023,.027);
 tube(head,cream,[[-.092,.14,a*.11],[-.115,.209,a*.161],[-.115,.274,a*.183]],.021);
 for(let front of [false,true]){
 let x=front?.585:-.641,z=a*.191;
 ell(torso,fur,x,.892,z,.159,.31,.152);
 let upper=ell(cow,fur,0,0,0,.083,.22,.084),lower=ell(cow,a>0?cream:fur,0,0,0,.051,.21,.053);
 let joint=ell(cow,fur,0,0,0,.067,.093,.074),foot=ell(cow,hoof,0,0,0,.091,.059,.068);
 legs.push({x,z,front,upper,lower,joint,foot,phase:(a===1?PI:0)+(front?1.19:0)})
 }}
 let tail=group(torso);tail.position.set(-.854,1.349,0);tube(tail,fur,[[0,0,0],[-.112,-.28,.025],[-.105,-.686,.066]],.024);ell(tail,hoof,-.105,-.734,.059,.048,.13,.042);
 let sh=mesh(new T.PlaneGeometry(2.89,1.32),plain(0x08080d,{map:radial([[0,'white'],[.37,'#ffffffdb'],[1,'#ffffff00']]),transparent:true,opacity:.75,depthWrite:false}),cow);
 sh.rotation.x=-PI/2;sh.position.y=.028;
 cow.traverse(o=>{if(o.isMesh&&o!==sh){o.castShadow=true;o.receiveShadow=true}});
 function join(piece,a,b){piece.position.lerpVectors(a,b,.5);piece.scale.y=a.distanceTo(b)*.6;piece.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())}
 return {obj:cow,sh,walk(t,speed,fall=null){
 sh.visible=!fall;sh.rotation.set(-PI/2,0,0);sh.position.set(0,.028,0);sh.material.opacity=.75;
 let motion=t*6.3,m=speed?1:0;torso.position.y=.017*sin(2*motion)*m;
 head.rotation.z=-.074+.049*sin(motion)+.062*sin(t*2);head.rotation.y=.15*sin(motion*.35);tail.rotation.x=.32*sin(3*t);
 let fold=fall?sin(fall.roll):0;
 if(fall){
  let snap=fall.energy*exp(-fall.age*3.8);
  head.rotation.z-=fold*.28+snap*.36*sin(fall.age*15);
  head.rotation.y+=snap*.41*sin(fall.age*12)+fold*.17;
  tail.rotation.x+=fold*.54+snap*.58*sin(fall.age*13)
 }
 for(let leg of legs){
 let q=(((motion+leg.phase)/TAU)%1+1)%1,stance=q<.61;
 let u=stance?q/.61:(q-.61)/.39,offset=stance?.5-u:smooth(u)-.5;
 let ground=V(leg.x+m*.68*offset,.052+(stance?0:m*.136*sin(u*PI)),leg.z);
 let top=V(leg.x,.858,leg.z),knee=ground.clone().lerp(top,.49);
 knee.x+=(leg.front?1:-1)*(.045+.113*(1-abs(offset*2))*m);
 if(fall){
  let f=fold*clamp(1+.24*sin(leg.phase+fall.age*10)*exp(-fall.age*1.7),0,1);
  ground.x+=(leg.front?-.26:.29)*f;ground.y+=f*(.23+.07*sin(leg.phase));
  knee.x+=(leg.front?.21:-.24)*f;knee.y+=.073*f;
  ground.z+=.065*f*sin(leg.phase);knee.z+=.053*f*cos(leg.phase);
  leg.foot.rotation.z=f*(leg.front?-.75:.9)
 }else leg.foot.rotation.z=0;
 leg.foot.position.copy(ground);leg.joint.position.copy(knee);join(leg.upper,top,knee);join(leg.lower,knee,ground)
 }
 }}
}
function farms(){
 let signTex=graphic(512,512,(c,w,h)=>{
 c.fillStyle='#ffc531';c.fillRect(0,0,w,h);c.strokeStyle='#251c15';c.lineWidth=16;c.strokeRect(14,14,w-28,h-28);
 c.translate(256,256);c.rotate(-PI/4);c.fillStyle=c.strokeStyle='#211e1a';
 c.beginPath();c.roundRect(-127,-63,201,110,33);c.fill();
 for(let x of [-110,-73,22,52])c.fillRect(x,13,14,113);
 c.beginPath();c.moveTo(39,-48);c.lineTo(99,-83);c.lineTo(130,-77);c.lineTo(168,-28);c.lineTo(146,-12);c.lineTo(97,-32);c.lineTo(55,33);c.fill();
 for(let [x,y,xx,yy]of [[-117,-42,-149,36],[114,-72,141,-112],[99,-66,75,-119]]){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
 });
 for(let [i,d] of crossings.entries()){
 let obj=group(world);obj.position.copy(spot(d-106,6,0));obj.rotation.y=-at(d-106).a;gateList.push({s:d-106,obj});
 box(obj,mat(0x635f54),0,1,0,.086,2.46,.085);let b=mesh(new T.PlaneGeometry(1.11,1.11),plain(0xffffff,{map:signTex}),obj);b.rotation.z=PI/4;b.position.set(0,2.01,.08);
 const model=makeCow(i);model.obj.visible=false;
 herds.push({model,d,sign:gateList[gateList.length-1],dir:i%2?-1:1,time:0,path:-7.4,blocked:false,done:false,rate:1.39+i%3*.13});
 }
}
function resetAnimals(){
 for(let h of herds){
  h.hit=null;h.time=0;h.path=-7.4;h.blocked=h.done=false;
  let o=h.model.obj;o.visible=false;o.rotation.set(0,0,0,'YXZ');o.position.copy(spot(h.d,h.dir*h.path,0));
  h.model.walk(0,false)
 }
 passes=animalStops=0;nearAnimal=null
}
function livestock(dt){
 nearAnimal=null;
 for(let h of herds){
 if(h.hit){bodyMotion(h,dt);continue}let delta=h.d-s;
 if(delta>205||delta< -18)continue;
 if(!h.done&&delta>0&&delta<146)nearAnimal=h;
 if(h.time>0||delta<clamp(v*4.7,83,188)){h.time+=dt;h.path=min(9.35,-7.4+h.time*h.rate)}
 let lateral=h.path*h.dir;
 let off=(lateral+.21*h.dir-x-1.72*sin(yaw))/1.93;
 if(!h.done&&delta<2.37-.48*off*off&&delta>-.8&&v>.3&&abs(off)<1){strike(h,lateral,off)}if(delta<=0&&!h.done){h.done=true;if(!h.blocked){passes++;message('PASSAGEM LIVRE',.74)}}
 }
}
function cattleFrame(){
 for(let h of herds){
 if(h.hit){drawImpact(h);continue}let delta=h.d-s,model=h.model;model.obj.visible=delta<189&&delta>-14;
 if(!model.obj.visible)continue;
 let a=at(h.d),q=h.path*h.dir;
 model.obj.position.copy(pos(a,q,abs(q)>5.2?-.033:.01));model.obj.rotation.order='YXZ';
 model.obj.rotation.set(0,-a.a+(h.dir<0?PI:0),a.b*h.dir,'YXZ');
 model.walk(h.time*h.rate/1.13,h.path> -7.39&&h.path<9.34)
 }
}


