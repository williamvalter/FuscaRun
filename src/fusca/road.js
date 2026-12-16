const T=THREE,$=id=>document.getElementById(id),{PI,sin,cos,atan,atan2,abs,min,max,pow,sqrt,floor,exp,round,hypot}=Math,TAU=PI*2;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>max(a,min(x,b)),mix=(a,b,f)=>a+(b-a)*f,smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x)),damp=(a,b,k,dt)=>mix(a,b,1-exp(-dt*k));
let seed=4876;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mat=(color,ext={})=>new T.MeshPhongMaterial({color,...ext}),plain=(color,ext={})=>new T.MeshBasicMaterial({color,...ext}),mesh=(g,m,parent)=>{let o=new T.Mesh(g,m);parent.add(o);return o},group=parent=>{let o=new T.Group;parent.add(o);return o};
let renderer,sky,scene,camera,sun,hemi,car,world,paint,env,brakes,engine,shadow,quality=1,hd=true,redGlows=[],tires=[],chunks=[],tex={},turns=[],dust=[],treeCount=0;
const lengthM=3200,step=2,route=[],routeOffset=160;
function trace(){
 for(let s=-routeOffset;s<=lengthM+720;s+=step){
 let a=.53*sin(s*.0074)+.205*sin(s*.017-.68)+.165*sin(s*.030-.45)+.09*sin(s*.041+1.2);
 a*=.25+.75*smooth((s+30)/175);
 a+=.29*sin(s*.0095+1)*smooth(s/145);
 let h=4.7*cos((s+49)*.0108)+2.3*cos(.018*s-.3)+1.45*sin(.026*s+1.9)-.009*s;
 const prev=route[route.length-1],heading=prev?(prev.a+a)/2:a;
 let p={x:prev?prev.x+step*sin(heading):0,z:prev?prev.z-step*cos(heading):0,h,a,k:0,b:0,g:0};route.push(p)
 }
 for(let i=1;i<route.length-1;i++){let p=route[i],l=route[i-1],r=route[i+1];p.k=(r.a-l.a)/(2*step);p.b=clamp(-p.k*4.8,-.06,.06);p.g=(r.h-l.h)/(2*step)}
 for(let s=22;s<lengthM-35;s+=2){let k=at(s).k;if(abs(k)>.0058&&abs(k)>abs(at(s-2).k)&&abs(k)>=abs(at(s+2).k))turns.push({s,k})}
}
function at(s){
 let i=clamp((s+routeOffset)/step,0,route.length-1.01),n=floor(i),a=route[n],b=route[n+1],t=i-n;
 return {x:mix(a.x,b.x,t),h:mix(a.h,b.h,t),z:mix(a.z,b.z,t),a:mix(a.a,b.a,t),b:mix(a.b,b.b,t),k:mix(a.k,b.k,t),g:mix(a.g,b.g,t)}
}
function pos(p,x=0,y=0){return V(p.x+x*cos(p.a),p.h+p.b*x+y,p.z+x*sin(p.a))}
function spot(s,x=0,y=0){return pos(at(s),x,y)}
function height(s,x){
 const d=abs(x);
 if(d<5.2)return -.025;
 const side=x>0?1:-1,j=d-5.2,rise=side<0?1:-1;
 let hill=rise*cos(s*.0032-.4),slope=hill*(.77+.23*sin(.039*s))+.14*sin(s*.011);
 return mix(-.05,-.05-.06*min(j,2)+min(29,max(0,j-1.8))*slope+min(1,j*.51)*(.1*sin(4*x+s*.9)+.34*sin(s*.19+x*.7)+.08*cos(s*2))+min(j*.1,1)*(1.15*sin(x*.32+s*.05)+.45*sin(s*.22+x*.26)),max(smooth((gap(s)-2)/8),smooth((d-9)/6)))
}
const dims=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
function graphic(w,h,draw){let c=dims(w,h);draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function radial(stops){return graphic(128,128,(c,w,h)=>{let g=c.createRadialGradient(64,64,0,64,64,64);stops.forEach(([n,k])=>g.addColorStop(n,k));c.fillStyle=g;c.fillRect(0,0,w,h)})}
const unitBox=new T.BoxGeometry(1,1,1);
function box(parent,m,x,y,z,w,h,l){let o=mesh(unitBox,m,parent);o.position.set(x,y,z);o.scale.set(w,h,l);return o}
function cylinder(parent,m,x,y,z,r,h,axis='x',segs=24){let o=mesh(new T.CylinderGeometry(r,r,h,segs),m,parent);if(axis==='x')o.rotation.z=PI/2;else if(axis==='z')o.rotation.x=PI/2;o.position.set(x,y,z);return o}
function batch(){return {p:[],uv:[],c:[],idx:[]}}
function pt(buf,v,u,t,k=1){buf.p.push(v.x,v.y,v.z);buf.uv.push(u,t);if(Array.isArray(k))buf.c.push(...k);else buf.c.push(k,k,k)}
function face(buf,a,b,c,d,u=0,v=0,r=1,t=1,k=1){
 let i=buf.p.length/3;pt(buf,a,u,v,k);pt(buf,b,r,v,k);pt(buf,c,r,t,k);pt(buf,d,u,t,k);buf.idx.push(i,i+1,i+2,i,i+2,i+3)
}
function finish(buf,m,parent,cast=false,receive=true){
 if(!buf.idx.length)return;
 let g=new T.BufferGeometry();for(let [n,j,d] of [['position',buf.p,3],['uv',buf.uv,2],['color',buf.c,3]])g.setAttribute(n,new T.Float32BufferAttribute(j,d));g.setIndex(buf.idx);g.computeVertexNormals();let o=mesh(g,m,parent);o.castShadow=cast;o.receiveShadow=receive;return o
}
function stripe(buf,lane,s0,s1,st,fn){
 let n=lane.length,start=buf.p.length/3;
 for(let s=s0;s<=s1+.001;s+=st){let p=at(s);for(let i=0;i<n;i++){
 let x=lane[i],id=buf.p.length/3;fn(p,x,s,i);if(id-start>=n&&i>0)buf.idx.push(id-n-1,id-n,id,id-n-1,id,id-1)
 }}
}
function addSky(){
 const g=new T.SphereGeometry(820,128,48),pos=g.attributes.position,uv=g.attributes.uv;
 let m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{skyMap:{value:tex.ridge}},
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D skyMap;
 varying vec3 v;
 void main(){
 vec3 n=normalize(v);float a=atan(n.x,-n.z);float h=asin(n.y);
 vec2 q=vec2(.5+a/3.64,.437+h/.99);
 vec3 c=texture2D(skyMap,vec2(clamp(q.x,.002,.998),clamp(q.y,.001,.999))).rgb;
 c=mix(c,vec3(.036,.126,.275),smoothstep(.48,.86,h));
 float d=distance(n,normalize(vec3(.434,.078,-1.)));
 c+=vec3(.65,.26,.047)*exp(-d*11.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 sky=mesh(g,m,scene);sky.renderOrder=-20;
 // The paint and windows see the same warm sky as the road.
 let e=graphic(2048,1024,(c,w,h)=>{
 c.drawImage(tex.ridge.image,0,190,w,580);let grd=c.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#97b5d8');grd.addColorStop(.26,'#99c3ee00');grd.addColorStop(.53,'#ffbe8d00');grd.addColorStop(.58,'#272934');grd.addColorStop(.59,'#51453b');grd.addColorStop(1,'#131821');c.fillStyle=grd;c.fillRect(0,0,w,h);
 for(let i=0;i<430;i++){let x=random()*w,y=485-random()*126;c.fillStyle='rgba(12,27,33,'+(.3+random()*.56)+')';c.beginPath();c.moveTo(x,556);c.lineTo(x+15,y);c.lineTo(x+30,556);c.fill()}
 });e.mapping=T.EquirectangularReflectionMapping;env=e
}
let mats={};
function materials(){
 for(let key of ['asphalt_02','aerial_grass_rock','rock_face','rocky_terrain_02']){tex[key].wrapS=tex[key].wrapT=T.RepeatWrapping;tex[key].anisotropy=8}
 const base={side:T.DoubleSide,vertexColors:true};
 mats.road=mat(0xbcb8bb,{map:tex.asphalt_02,specular:0x57514a,shininess:11,vertexColors:true});
 mats.soil=mat(0xaaa399,{map:tex.rocky_terrain_02,...base});
 mats.field=mat(0xc2b372,{map:tex.aerial_grass_rock,...base});
 mats.rock=mat(0xb5a9a0,{map:tex.rock_face,...base});
 mats.metal=mat(0xffffff,{...base,specular:0x77685b,shininess:36});
 mats.ink=mat(0xffffff,{map:tex.asphalt_02,...base,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 mats.blade=mat(0xffffff,base);
 mats.sign=plain(0xffffff,{...base,map:graphic(256,256,(c,w,h)=>{c.fillStyle='#151b20';c.fillRect(0,0,w,h);c.fillStyle='#ffba27';c.fillRect(7,7,242,242);c.fillStyle='#161a1b';c.beginPath();c.moveTo(37,7);c.lineTo(139,7);c.lineTo(236,128);c.lineTo(139,249);c.lineTo(37,249);c.lineTo(134,128);c.fill()})});
 tex.halo=radial([[0,'#fff'],[.16,'#ffdcc6bc'],[.45,'#ff7c513c'],[1,'#ef431300']]);
}
function pillar(buf,p,x,h,w,col,bottom=-.22){
 const v=(dx,dy,dz)=>{let a=pos(p,x+dx,dy);a.x+=sin(p.a)*dz;a.z-=cos(p.a)*dz;return a};
 for(let i=0;i<4;i++){let a=i*PI/2+.785,b=a+PI/2;face(buf,v(w*cos(a),bottom,w*sin(a)),v(w*cos(b),bottom,w*sin(b)),v(w*cos(b),h,w*sin(b)),v(w*cos(a),h,w*sin(a)),0,0,1,1,col)}
}
function buildChunk(lo){
 let hi=lo+100,obj=group(world);chunks.push({lo,obj});let road=batch(),soil=batch(),field=batch(),rock=batch(),metal=batch(),trees=batch(),grass=batch(),ink=batch(),signs=batch();
 let lanes=[-5.2,-4.8,-4.15,-3.65,-3.24,-2.5,-1.85,-1.4,-.98,-.38,0,.38,.98,1.4,1.85,2.5,3.24,3.65,4.15,4.8,5.2];
 stripe(road,lanes,lo,hi,2,(p,x,s)=>{let y=abs(x),k=1-.21*exp(-pow((y-3.6)/.48,2))-.18*exp(-pow((y-1.48)/.46,2))-.28*smooth((y-4.7)*2);
 if(s>=1176&&s<=1440)k*=.59+.27*cos(s*TAU/12); k*=.91+.065*sin(s*.33)+.032*sin(s*.87+x*2);pt(road,pos(p,x),x/5.5,s/5.5,k)});
 for(let side of [-1,1]){
 for(let [offset,width,col] of [[4.84,.135,[5.4,5.1,4.3]],[.115,.135,[6.5,3.58,.13]]]){
 let x=side*offset;stripe(ink,[x-width/2,x+width/2],lo,hi,2,(p,x,s)=>pt(ink,pos(p,x,.009),x,s*.51,col))}
 let lanes=[5.05,5.36,5.82,6.54,7.32,8.45,10.6,14.2,18,25,33,46,61,80];
 for(let [b,start,end,rep] of [[soil,0,3,4],[field,3,5,6],[side<0&&cos((lo+50)*.0032-.4)>.24||side>0&&cos((lo+50)*.0032-.4)<-.24?rock:field,5,9,9],[field,9,13,17]]){
 stripe(b,lanes.slice(start,end+1).map(i=>side*i).sort((a,b)=>a-b),lo,hi,2,(p,x,s)=>{let y=height(s,x);pt(b,pos(p,x,y),(x+side*y*.38)/rep,s/rep,.68+.22*random())})}
 // Folded steel guardrail and alternating reflectors.
 let edge=side*5.73,profile=[[.42,0],[.48,-.08],[.55,0],[.62,-.08],[.72,0],[.746,.042]];
 // Each candidate cattle gate gets its own movable section of barrier.
 for(let d of possibleSites)if(d>=lo&&d<hi){
  let insert=batch();
  for(let j=1;j<profile.length;j++)stripe(insert,profile.slice(j-1,j+1),d-6,d+6,2,(p,f,s)=>pt(insert,pos(p,edge+side*f[1],f[0]),0,0,[.25,.52,.22,.51,.62][j-1]));
  for(let k=-4;k<=4;k+=4)pillar(insert,at(d+k),edge+side*.092,.73,.094,.23,-.39);
  let rail=finish(insert,mats.metal,obj,true,true);rail.visible=!crossings.includes(d);farmRails.push({obj:rail,d})
 }
 for(let j=1;j<profile.length;j++)for(let d=lo;d<hi;d+=2)if(gap(d+1)>5)stripe(metal,profile.slice(j-1,j+1),d,d+2,2,(p,f,s)=>pt(metal,pos(p,edge+side*f[1],f[0]),0,0,[.25,.52,.22,.51,.62][j-1]));
 for(let s=lo;s<hi;s+=4){
 if(gap(s)<5)continue;let p=at(s);pillar(metal,p,edge+side*.092,.73,.094,.23,-.39);
 if(s%12===0){pillar(metal,p,edge+side*.07,.9,.046,.75,.72);pillar(metal,p,edge+side*.07,.886,.049,[1,.25,.045],.805)}
 if(abs(p.k)>.0063&&side===-Math.sign(p.k)&&s%12===0){
 let dir=-side,x=side*6.14;pillar(metal,p,x,1.4,.055,.2,-.35);
 face(signs,pos(p,x-.42,.97),pos(p,x+.42,.97),pos(p,x+.42,1.81),pos(p,x-.42,1.81),dir===1?0:1,0,dir===1?1:0,1)
 }}
 for(let j=0;j<85;j++){
 let s=lo+random()*100,p=at(s),x=side*(7.9+pow(random(),1.2)*47),b=surfaceY(s,x),uphill=b>0;
 if(s>1158&&s<1457&&abs(x)<13)continue; if(gap(s)<7&&abs(x)<14)continue; if(!uphill&&random()<.74||s<108&&s>-20&&side>0&&s>14||s<50&&s>-10&&side>0&&abs(x)<18)continue;
 let kind=random()<.19?1:random()<.72?0:2,h=(uphill?5:3)+random()*10;if(kind===1)h*=1.17;
 if(abs(x)<10)h*=.86;
 let k=.50+random()*.76;if(abs(x)<12)h*=.79;
 treeShape(trees,p,x,b-1.84,h,kind,p.a+side*.49+(random()-.5)*.38,k);treeCount++;
 
 }
 for(let j=0;j<260;j++){
 let s=lo+random()*100,p=at(s),x=side*(5.43+random()*5.5),b=surfaceY(s,x),h=.1+.31*random(),w=.008+random()*.013;
 let r=.42+random()*.59,col=[r*.22,r*.23,r*.035],id=grass.p.length/3;
 if(s>1176&&s<1440)continue;pt(grass,pos(p,x-w,b-.09),0,0,col);pt(grass,pos(p,x+w,b-.09),1,0,col);pt(grass,pos(p,x+.27*random()-.1,b+h),.5,1,[r*.59,r*.52,r*.16]);grass.idx.push(id,id+1,id+2)
 }}
 grove(trees,obj);undergrowth(obj,lo);for(let [buf,material,cast,receive] of [[road,'road'],[ink,'ink'],[field,'field'],[rock,'rock'],[soil,'soil'],[metal,'metal',true],[trees,'leaf',true,false],[grass,'blade',false,true],[signs,'sign',false,false]])finish(buf,mats[material],obj,cast,receive);
}






