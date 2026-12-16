const waterAt=d=>wetness(d)*(1-.93*inTunnel(d));
let railSide=0,railHold=0,trackFX,embers=[],misty=[],sparkTotal=0;
const records=new Map(),strikes=new Map();
function resetRide(){
 resetPowers();
 chassis={};if(trackFX)trackFX.trails.cursor=0;
 railSide=railHold=sparkTotal=0;embers.length=misty.length=0;records.clear();strikes.clear();
 if(trackFX){for(let g of Object.values(trackFX)){g.count=0;g.geometry.setDrawRange(0,0)}}
}
function fxBuffer(size,material,points=false){
 let geometry=new T.BufferGeometry();
 for(let [key,n] of [['position',3],['color',4],['uv',2]])geometry.setAttribute(key,new T.BufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage));
 let obj=points?new T.Points(geometry,material):new T.Mesh(geometry,material);
 scene.add(obj);obj.renderOrder=points?7:5;obj.count=0;obj.limit=size;obj.frustumCulled=false;geometry.setDrawRange(0,0);
 return obj
}
function setupRide(){
 const beam=graphic(32,32,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h);for(let [a,b] of [[0,0],[.26,.14],[.45,.8],[.5,1],[.55,.8],[.74,.14],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')');
  c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const basic={side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true};
 let sheet=plain(0xffffff,{...basic,map:beam,blending:T.AdditiveBlending,fog:false});
 const fogSpray=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{size:{value:800}},
 vertexShader:'attribute vec4 color;varying vec4 shade;uniform float size;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*uv.x/max(.2,-p.z),1.,135.);shade=color;}',
 fragmentShader:`varying vec4 shade;
 void main(){
  vec2 st=gl_PointCoord-.5;float r=dot(st,st)*4.;
  float a=max(0.,1.-r);gl_FragColor=vec4(shade.rgb,a*a*a*shade.a);
  #include <colorspace_fragment>
 }`});
 trackFX={trails:fxBuffer(6*1800,plain(0xffffff,{...basic,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})),light:fxBuffer(6*110,plain(0xffffff,{...basic,map:radial([[0,'#fff'],[.29,'#ffffff94'],[.68,'#ffffff2c'],[1,'#ffffff00']]),blending:T.AdditiveBlending})),fire:fxBuffer(6*2200,sheet),spray:fxBuffer(1900,fogSpray,true)};
 trackFX.trails.renderOrder=1;trackFX.light.renderOrder=2;trackFX.fire.renderOrder=9;initStormFX()
}
function quadFX(obj,a,b,c,d,r,g,bl,alpha,end=alpha){
 let ring=obj===trackFX.trails;
 if(!ring&&obj.count+6>obj.limit)return;
 if(ring){obj.cursor=obj.cursor||0;obj.count=min(obj.limit,obj.count+6)}
 let attr=obj.geometry.attributes;
 for(let [pt,u,v] of [[a,0,0],[b,0,1],[c,1,1],[a,0,0],[c,1,1],[d,1,0]]){
  let j=ring?obj.cursor++%obj.limit:obj.count++;attr.position.setXYZ(j,pt.x,pt.y,pt.z);attr.uv.setXY(j,u,v);
  attr.color.setXYZW(j,r,g,bl,u?end:alpha)
 }
}
function paintRoad(z,l,half,length,r,g,b,alpha,angle=0){
 let p=at(z-length),q=at(z+length),lo=l-length*angle,hi=l+length*angle;
 quadFX(trackFX.light,pos(p,lo-half,.032),pos(p,lo+half,.032),pos(q,hi+half,.032),pos(q,hi-half,.032),r,g,b,alpha)
}
function ignition(z,l,velocity,side,power,amount){
 let dir=at(z),center=pos(dir,l,.48);
 let wet=waterAt(z);
 shine(center,new T.Color(0xff8a31),side?3+power*5:12+power*21);
 for(let i=0;i<(side?3:13);i++){
  let t=Math.random(),y=.16+Math.random()*.75;
  plume(spot(z-t*2,l+Math.random()*.8-.4,y),.55+t*.87,y*9,.69,.5+.18*wet,.33+.45*wet,.25)
 }
 for(let j=0;j<amount&&embers.length<990;j++){
  let u=-side*2.8+(Math.random()-.5)*8,along=velocity*(.08+.48*Math.random())-3-Math.random()*3;
  let vel=V(cos(dir.a)*u+sin(dir.a)*along,(Math.random()-.26)*(4+power*6),sin(dir.a)*u-cos(dir.a)*along);
  embers.push({p:center.clone(),vel,z,l,along,u,age:0,life:(.14+.37*Math.random())*(.81+.31*power),width:.013+Math.random()*.022});
  sparkTotal++
 }
}
function traces(d,id,dt,local){
 let {x:l,s:z,v:speed,yaw:angle,skid,brake,rail}=d;
 let r=records.get(id);
 if(!r){r={s:z,x:l,angle,mark:0,flash:0};records.set(id,r)}
 let wet=waterAt(z),dark=max(inTunnel(z),smooth((z-1910)/1000)),surface=wet*(1-inTunnel(z));
 let stepZ=z-r.s;
 if(rail&&speed>2){
  let rate=clamp(speed/24,.23,1.42),atEdge=rail*5.45;
  ignition(z+.36,atEdge,speed,rail,rate*.65,Math.ceil(dt*(140+290*rate)));
  paintRoad(z,atEdge,.9,1.7,1,.25,.018,.76*rate)
 }
 if(d.contactTime>=0&&net&&net.data.time-d.contactTime<.42){
  let key=d.contactTime+'-'+d.contactX+'-'+d.contactS;
  if(!strikes.has(key)){
   strikes.set(key,1);ignition(d.contactS,d.contactX,speed,0,d.contactForce,46+floor(96*d.contactForce));
  }
  let t=net.data.time-d.contactTime;
  if(t<.14)paintRoad(d.contactS,d.contactX,1.55,1.4,1,.42,.035,1.2*(1-t/.14))
 }
 let intensity=max(skid,brake?.28:0)*smooth(speed/12);
 for(let side of [-1,1]){
  let offset=side*.684,tyre=l+offset-1.16*sin(angle);
  if(stepZ>.025&&stepZ<8&&(r.mark>.05||intensity>.05||wet>.35&&speed>8)){
   let w=.092,q=r.x+offset-1.16*sin(r.angle),p=at(r.s-1.16),u=at(z-1.16);
   let opacity=(1-.56*surface)*(.14*surface+.53*intensity);
   quadFX(trackFX.trails,pos(p,q-w,.023),pos(p,q+w,.023),pos(u,tyre+w,.023),pos(u,tyre-w,.023),.009,.009,.011,opacity,opacity)
  }
  let tail=l+.61*side-1.81*sin(angle);
  if(surface+dark>.12||brake){
   let glow=(brake?1:.23)*(.17+.5*dark+.73*surface);
   paintRoad(z-2.02,tail,.64,1.25,1,.018,.004,glow*.65,angle);
   if(surface>.13)paintRoad(z-3.24,tail,.26,1.65,1,.032,.007,glow*surface*.73,angle*.41)
  }
  if(!local&&dark>.24&&z-s<65)paintRoad(z+6,l+side+4*angle,2.6,5.5,1,.71,.34,dark*.24,angle);
  let density=surface*smooth(speed/22)+intensity*.49;
  if(speed>4&&density>.08&&z-s<54){
   let mist=surface>.21;
   let number=density*dt*(local?96:52);
   for(let j=0;j<floor(number+Math.random())&&misty.length<1780;j++){
    let spray=mist&&Math.random()<.54,drift=Math.random()*.84+.42;
    misty.push({z:z-1.42-Math.random()*dt*speed,l:tyre,age:0,life:spray?.32+.22*Math.random():.34+.51*Math.random(),
     y:.09,vy:drift*(spray?2.15:1.04),gravity:spray?7.2:.6,fwd:speed*(.18+Math.random()*.26),lat:side*(.31+Math.random()*1.62),radius:spray?.025+.043*Math.random():.42+Math.random()*.74,opacity:spray?.62:(mist?.165:.19),light:(.8-.43*dark)*(mist?.97:.64),spray,hot:brake&&mist})
   }
  }
 }
 if(stepZ>.025||stepZ<0){r.s=z;r.x=l;r.angle=angle;r.mark=intensity}
}
function roadEffects(dt){
 let {light,fire,trails,spray}=trackFX;
 shockPower=discharge.intensity=swirl.count=0;swirl.material.uniforms.res.value=renderer.domElement.height;
 light.count=fire.count=spray.count=0;
 if(active()){
  traces({...(net?net.self:{}),x,s,v,yaw,skid:braked,brake:stop,rail:railSide},0,dt,true);
  if(net)for(let [id,o] of net.remotes)if(!o.d.finish&&o.s-s> -14&&o.s-s<95)traces({...o.d,s:o.s,x:o.x},id,dt,false)
 }
 powerFrame();
 let view=camera.getWorldDirection(V());
 for(let i=embers.length-1;i>=0;i--){
  let q=embers[i];q.age+=dt;
  if(q.age>=q.life){embers.splice(i,1);continue}
  q.vel.y-=12.5*dt;q.p.addScaledVector(q.vel,dt);q.l+=q.u*dt;q.z+=q.along*dt;
  let p=at(q.z),floorY=p.h+p.b*q.l+.023;
  if(q.p.y<floorY){q.p.y=floorY;q.vel.y=abs(q.vel.y)*.42;q.vel.multiplyScalar(.78)}
  let streak=q.vel.clone().addScaledVector(V(sin(p.a),0,-cos(p.a)),-v*.76).multiplyScalar(.011);
  let n=streak.clone().cross(view).normalize().multiplyScalar(q.width);
  let a=q.p,b=q.p.clone().sub(streak),f=1-q.age/q.life;
  for(let k of [2.65,.66]){
   let w=n.clone().multiplyScalar(k);
   quadFX(fire,a.clone().sub(w),a.clone().add(w),b.clone().add(w),b.clone().sub(w),1,k>1?.14:.5+.42*f,k>1?.003:.16*f,k>1?f*.47:f*1.75,f*.05)
  }
 }
 let attrs=spray.geometry.attributes;spray.material.uniforms.size.value=renderer.domElement.height;
 for(let i=misty.length-1;i>=0;i--){
  let m=misty[i];m.age+=dt;m.vy-=dt*m.gravity;m.y+=dt*m.vy;
  if(m.age>m.life||m.y<0){misty.splice(i,1);continue}
  m.z+=dt*m.fwd;m.l+=dt*m.lat;
  let q=spot(m.z,m.l,m.y),f=m.age/m.life,j=spray.count++,k=m.light;
  attrs.position.setXYZ(j,q.x,q.y,q.z);attrs.uv.setXY(j,m.radius*(.41+f*1.76),0);
  attrs.color.setXYZW(j,k+(m.hot?.42:0),k*.97,k*1.08,m.opacity*(1-f)*min(1,f*11))
 }
 for(let obj of Object.values(trackFX)){
  let g=obj.geometry;g.setDrawRange(0,obj.count);obj.visible=obj.count>0;
  if(obj.count)for(let a of Object.values(g.attributes))a.needsUpdate=true
 }
}
let chassis={};
function suspension(holder,body,wheels,d,dt){
 let c=holder.ride;
 if(!c||abs(c.s-d.s)>8)c=holder.ride={s:d.s,roll:0,pitch:0,y:0,vRoll:0,vPitch:0,vy:0};
 let step=clamp(dt,0,.1),rate=clamp(d.v/24,0,1),offset=0,roll=0,nod=0;
 for(let [w,g] of wheels){
  let u=g.position.x,k=w.front?1.23:-1.16,distance=d.s+k;
  let rough=rate*(.0055*sin(distance*1.37+u*1.25)+.004*sin(distance*3.7-u*.53)+.011*smooth((abs(d.x+u)-4.3)*1.6)*sin(distance*4));
  g.position.y=.307+rough;offset+=rough*.25;roll+=u*rough*.78;nod+=k*rough*.31
 }
 let targetRoll=d.bank*1.27+roll,targetPitch=d.pitch*1.52+nod;
 let sub=max(1,Math.ceil(step*120)),h=step/sub;
 for(let j=0;j<sub;j++){
  c.vRoll+=((targetRoll-c.roll)*155-c.vRoll*12.5)*h;
  c.vPitch+=((targetPitch-c.pitch)*138-c.vPitch*11.7)*h;
  c.vy+=((offset-c.y)*173-c.vy*11.9)*h;
  c.roll+=h*c.vRoll;c.pitch+=h*c.vPitch;c.y+=h*c.vy
 }
 body.rotation.z+=c.roll-d.bank;body.rotation.x+=c.pitch-d.pitch;
 body.position.y+=c.y;c.s=d.s
}
