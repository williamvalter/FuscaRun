let discharge,swirl,shockPower=0;
function initStormFX(){
 discharge=new T.PointLight(0xffca6c,0,10,1.8);scene.add(discharge);
 const old=seed;seed=911;
 let tex=graphic(192,192,(ctx,w,h)=>{
  let pixels=ctx.createImageData(w,h),field=new Float32Array(128*128);
  for(let i=0;i<field.length;i++)field[i]=random();
  function noise(x,y){
   let ix=floor(x),iy=floor(y),a=smooth(x-ix),b=smooth(y-iy);
   const pick=(i,j)=>field[(i&127)+128*(j&127)];
   return mix(mix(pick(ix,iy),pick(ix+1,iy),a),mix(pick(ix,iy+1),pick(ix+1,iy+1),a),b)
  }
  function cloud(x,y){
   let r=0;for(let i=0;i<6;i++){r+=noise(x,y)*.53**i;x=x*2.05+7;y=y*2.04+3}return r*.49
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let u=x/w,v=y/h,a=cloud(u*4,v*4),n=cloud(6*u+a*2,6*v-a*1.4),r=hypot(u-.5,v-.5)*2;
   let k=4*(x+y*w),alpha=smooth(1-r)*smooth((n-.21)*1.98),light=clamp(.24+n*.72+.22*(1-v),0,1);
   pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=255*light;pixels.data[k+3]=255*alpha
  }
  ctx.putImageData(pixels,0,0)
 });
 seed=old;
 let mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cloud:{value:tex},res:{value:720}},
 vertexShader:`attribute vec4 color;varying vec4 tint;varying float angle;uniform float res;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(res*uv.x/max(.25,-p.z),1.,340.);angle=uv.y;tint=color;}`,
 fragmentShader:`varying vec4 tint;varying float angle;uniform sampler2D cloud;
 void main(){float c=cos(angle),s=sin(angle);vec2 p=mat2(c,-s,s,c)*(gl_PointCoord-.5)+.5;
 vec4 outp=texture2D(cloud,p);gl_FragColor=outp*tint;
 #include <colorspace_fragment>
 }`});
 swirl=trackFX.clouds=fxBuffer(1450,mat,true);swirl.renderOrder=6
}
function plume(pt,size,spin,r,g,b,alpha){
 if(swirl.count>=swirl.limit)return;
 let attrs=swirl.geometry.attributes,i=swirl.count++;
 attrs.position.setXYZ(i,pt.x,pt.y,pt.z);attrs.uv.setXY(i,size,spin);attrs.color.setXYZW(i,r,g,b,alpha)
}
function shine(point,color,energy){
 let strength=energy/(1+.018*point.distanceToSquared(camera.position));
 if(strength<=shockPower)return;
 shockPower=strength;discharge.position.copy(point);discharge.color.copy(color);discharge.intensity=energy
}
function makeWave(){
 let root=group(energyGroup),halo=new T.Sprite(new T.SpriteMaterial({map:orbMap,depthWrite:false,blending:T.AdditiveBlending}));
 root.add(halo);let fx={root,halo};fxPool.push(fx);return fx
}
function flashWave(key,kind){
 let fx=fxPool.find(q=>!q.root.visible)||makeWave();
 fx.root.visible=true;fx.halo.material.color.set(hues[kind]);fx.notified=false;fx.pick=typeof key==='string';fx.previous=null;
 effects.set(key,fx);return fx
}
const hashFX=i=>{let f=sin(i*128.37+13.63)*43758.545;return f-floor(f)};
function electricPath(p,q,view,seed,f,depth=0){
 const rand=i=>hashFX(seed+i*13.8),length=p.distanceTo(q),n=depth?5:13;
 let prev=p;
 for(let i=1;i<=n;i++){
  let t=i/n,amp=length*(depth?.078:.05)*sin(t*PI);
  let next=p.clone().lerp(q,t).add(V(rand(i)-.5,rand(i+31)-.5,rand(i+17)-.5).multiplyScalar(amp*2));
  let N=next.clone().sub(prev).cross(view).normalize().multiplyScalar(depth?.009:.018);
  for(let [w,r,g,b,k] of [[7,.01,.38,1,.32],[2,.14,.72,1,.83],[.72,.92,1,1,1]]){
   let a=N.clone().multiplyScalar(w);
   quadFX(trackFX.fire,prev.clone().sub(a),prev.clone().add(a),next.clone().add(a),next.clone().sub(a),r,g,b,k*f,k*f)
  }
  if(!depth&&i===6)electricPath(next,next.clone().lerp(q,.67).add(V(rand(75)-.5,rand(84)-.5,rand(93)-.5)),view,seed+7,f*.82,1);
  prev=next
 }
}
function drawWave(fx,z,l,y,time,type,age){
 const burst=age>=0,f=burst?clamp(age/.9,0,1):0,fade=1-smooth(f);
 const cold=type===1,wet=waterAt(z)>.45,grab=fx.pick;
 let pt=spot(z,l,y),view=camera.getWorldDirection(V()),col=fx.halo.material.color;
 let flash=burst?exp(-9*f):.78;
 fx.root.position.copy(pt);fx.halo.scale.setScalar(grab?1.75:burst?3+flash*4:2.2);
 fx.halo.material.opacity=grab?.22*fade:burst?flash*.74:.96;
 let glow=spot(z-1.42,l+.36*cos(time*13),1.55);
 shine(glow,col,grab?4*fade:burst?(26*flash+6*fade):13);
 paintRoad(z,l,1.82,2.4,col.r,col.g,col.b,(grab?.39:.94)*fade);
 if(grab){
  for(let j=0;j<44;j++){
   let a=j*2.4,h=hashFX(j),k=1.13+h*.66;
   let start=spot(z+cos(a)*k,l+sin(a)*k,.21+f*(1.2+h));
   let end=start.clone().add(V(0,.023+.092*h,0)),w=view.clone().cross(V(0,1,0)).multiplyScalar(.021);
   quadFX(trackFX.fire,start.clone().sub(w),start.clone().add(w),end.clone().add(w),end.clone().sub(w),col.r,col.g,col.b,fade,0)
  }
  return
 }
 if(cold){
  let seed=floor(time*24);
  for(let i=0;i<(burst?7:3);i++){
   let a=i*2.4+seed*.19,r=burst?1.3+1.5*hashFX(seed+i):.69;
   let start=spot(z+cos(a)*.96,l+sin(a)*.54,.78+hashFX(i)*.55);
   let end=spot(z+cos(a)*r,l+sin(a)*r,(i%3===0?2.43:.08)+hashFX(i)*.42);
   electricPath(start,end,view,seed+i,fade)
  }
  if(fx.previous&&!burst)electricPath(pt,fx.previous,view,seed,1)
 }
 fx.previous=pt;
 let n=burst?(cold?37:110):22;
 for(let i=0;i<n;i++){
  let u=hashFX(i+1),k=hashFX(i*3+89),h=hashFX(i*11+51);
  let a=i*2.39996+time*(cold?1:5+2*h)+2.5*k;
  let rise=(.1+.94*k)*(.44+1.23*f)+.19*sin(a*3);
  let r=burst?1.15+.73*u+.83*f+.38*rise:.25+.55*u;
  let off=burst?z+sin(a)*r*1.17-f*(.4+2*u):z+sin(a)*r;
  let point=spot(off,l+cos(a)*r,burst?max(.09,rise):y+(h-.5)*.8);
  let light=flash*.39+.28+.43*h,opacity=(cold?.18:wet?.39:.48)*fade*(burst?1:.72);
  let color=cold?[.29,.77,1]:wet?[.88,.84,.74]:[.95,.52,.19];
  plume(point,(burst?.68:.29)*(1+1.37*u+1.1*f),a*.54+h*4,color[0]*light,color[1]*light,color[2]*light,opacity);
  if(cold||i%2===1)continue;
  let tail=spot(off-.16*cos(a),l+(cos(a)+.14*sin(a))*r,point.y-at(off).h-.087*h);
  let width=tail.clone().sub(point).cross(view).normalize().multiplyScalar(.012+.019*u);
  quadFX(trackFX.fire,point.clone().sub(width),point.clone().add(width),tail.clone().add(width),tail.clone().sub(width),1,.34+.55*h,.09,fade,.06)
 }
 // Brief fragments travel radially, fall under gravity, and cool as they move.
 if(burst)for(let i=0;i<114;i++){
  let a=i*2.39996,vertical=hashFX(i+45)*6,velocity=1.75+hashFX(i+143)*6;
  let Y=.43+vertical*age-5.8*age*age;if(Y<.02)continue;
  let r=.73+age*velocity,u=spot(z+r*cos(a)-age*2,l+r*sin(a),Y);
  let tail=u.clone().sub(V(sin(a)*velocity,vertical-11.6*age,cos(a)*velocity).multiplyScalar(.026));
  let width=u.clone().sub(tail).cross(view).normalize().multiplyScalar(.017);
  quadFX(trackFX.fire,u.clone().sub(width),u.clone().add(width),tail.clone().add(width),tail.clone().sub(width),cold?.31:1,cold?.84:.53,cold?1:.055,fade,.07)
 }
}
function stormSound(kind,volume){
 if(!engine||mute)return;
 let {c,out}=engine,o=c.createBufferSource(),n=c.createBuffer(1,c.sampleRate,c.sampleRate),a=n.getChannelData(0),low=0;
 for(let i=0;i<a.length;i++){
  let t=i/c.sampleRate,r=Math.random()*2-1;low+=.055*(r-low);
  let thud=sin(2*PI*(114*t-53*t*t))*exp(-10*t);
  a[i]=volume*(.67*thud+(kind===1?r*(.12+pow(max(0,sin(t*106)),9)*.7)*exp(-5*t):low*1.7*sin(PI*t)**.65))
 }
 o.buffer=n;o.connect(out);o.start()
}
