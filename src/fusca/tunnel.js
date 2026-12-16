const tunnelStart=1176,tunnelEnd=1440;
let tunnelGroup,headlamps=[];
function inTunnel(d){return smooth((d-tunnelStart+6)/12)*smooth((tunnelEnd+6-d)/12)}
function tunnel(){
 let g=tunnelGroup=group(world),wall=batch(),rims=batch(),lamps=batch(),rails=batch(),panels=batch();
 const arch=[[-6.4,-.63],[-6.4,2.1]];
 for(let i=1;i<24;i++)arch.push([-cos(i*PI/24)*6.4,2.1+4.65*sin(i*PI/24)]);
 arch.push([6.4,2.1],[6.4,-.63]);
 const outside=([x,y])=>[x*1.54,y*1.33+.12];
 const priorSeed=seed;let portal=batch(),pines=batch();
 for(let j=0;j<=10;j++){
  let d=tunnelStart+2+j*1.51;
  for(let i=0;i<arch.length;i++){
   let [x,y]=arch[i],f=j/10,side=x>0?1:-1;
   let u=x*(1.29+f*3.2)+sin(i*2.8+j*1.2)*f*2;
   let h=y*(1.19+2.54*f)+f*(2.1*sin(i*1.12)+sin(4*j)+.17*u);
   let k=portal.p.length/3;
   pt(portal,spot(d+f*2*cos(i*5+j*3),u,h),i*.36,j*.32,.64+.36*random());
   if(i&&j)portal.idx.push(k-arch.length-1,k-1,k,k-arch.length-1,k,k-arch.length);
   if(j>6&&i>1&&i<arch.length-2&&random()<.64)treeShape(pines,at(d),u,h-2.7,7+10*random(),random()<.25?1:0,at(d).a+.7*random(),.72)
  }
 }
 seed=priorSeed;finish(portal,mats.rock,g,false,true);grove(pines,g);
 stripe(wall,arch,tunnelStart,tunnelEnd,2,(p,[x,y],d,i)=>{
 let light=pow(.5+.5*cos(d*TAU/12),3),k=(.28+.42*light)*(.75+abs(x)*.1);
 pt(wall,pos(p,x,y),i/5,d/6,[k*.56,k*.63,k*.72])});
 stripe(wall,arch.map(outside),tunnelStart,tunnelEnd,4,(p,[x,y],d,i)=>pt(wall,pos(p,x,y),i/6,d/7,.58));
 for(let d of [tunnelStart,tunnelEnd]){
 let p=at(d);
 for(let j=1;j<arch.length;j++){
 let a=arch[j-1],b=arch[j];
 face(rims,pos(p,...a),pos(p,...b),pos(p,...outside(b)),pos(p,...outside(a)),0,0,1,1,.38);
 face(wall,pos(p,...a),pos(p,...b),spot(d+(d===tunnelStart?-2:2),b[0]*1.12,b[1]*1.1),spot(d+(d===tunnelStart?-2:2),a[0]*1.12,a[1]*1.1),0,0,1,1,.66)
 }}
 for(let side of [-1,1]){
 let x=side*6.36;
 for(let [lo,hi,c] of [[.12,.85,.32],[.85,1.02,.07],[1.02,1.36,[1,.29,.04]],[1.36,1.47,.06],[1.47,2.07,.37]])
 stripe(panels,[lo,hi],tunnelStart,tunnelEnd,2,(p,y,d)=>pt(panels,pos(p,x,y),0,d,c));
 for(let j=0;j<3;j++)stripe(rims,[2.52+j*.1,2.57+j*.1],tunnelStart,tunnelEnd,2,(p,y,d)=>pt(rims,pos(p,6.21*side,y),0,0,.085));
 stripe(rims,[[2.43,6.33],[2.87,6.13]],tunnelStart,tunnelEnd,2,(p,[x,y],d)=>pt(rims,pos(p,x*side,y),0,0,.048));
 for(let d=tunnelStart;d<tunnelEnd;d+=12){
 face(lamps,spot(d,side*2.48,6.28),spot(d,side*2.83,6.10),spot(d+3,side*2.83,6.10),spot(d+3,side*2.48,6.28),0,0,1,1,[1,.88,.69]);
 face(lamps,spot(d,side*6.31,1.55),spot(d,side*6.31,1.82),spot(d+1.3,side*6.31,1.82),spot(d+1.3,side*6.31,1.55),0,0,1,1,[.37,.81,1]);
 face(rims,spot(d,side*6.32,.13),spot(d,side*6.32,2.12),spot(d+.05,side*6.32,2.12),spot(d+.05,side*6.32,.13),0,0,1,1,.13)
 }}
 let common={side:T.DoubleSide,vertexColors:true};
 finish(wall,plain(0xffffff,{...common,map:tex.asphalt_02}),g,false,false);
 finish(rims,mat(0xffffff,common),g,false,false);finish(panels,plain(0xffffff,common),g,false,false);finish(lamps,plain(0xffffff,common),g,false,false);
 let label=graphic(1024,144,(c,w,h)=>{c.fillStyle='#10282c';c.fillRect(0,0,w,h);c.strokeStyle='#e3e5d6';c.lineWidth=6;c.strokeRect(5,5,1014,134);c.fillStyle='#f4efe1';c.font='80px Text';c.textAlign='center';c.fillText('TÚNEL DO VALE',512,98)});
 let plate=mesh(new T.PlaneGeometry(6,.84),plain(0xffffff,{map:label}),g);
 plate.position.copy(spot(tunnelStart-2.15,0,7.71));plate.rotation.y=-at(tunnelStart).a;
 for(let a of [-1,1]){
 let m=new T.SpotLight(0xffe8b7,0,70,.32,.6,1.3);m.position.set(a*.7,.85,-2.1);m.target.position.set(a*1.6,-.6,-15);car.add(m,m.target);headlamps.push(m)
 }}
function tuneLights(){
 const t=inTunnel(s);tunnelGroup.visible=s>tunnelStart-430&&s<tunnelEnd+55;
 hemi.intensity=1.74-t*(1.38-.22*cos(s*TAU/12));sun.intensity=2.41*(1-.97*t);
 scene.fog.color.setHex(0xb9a49a).lerp(new T.Color(0x3b4049),t*.72);
 for(let light of headlamps)light.intensity=95*inTunnel(s+10);
 for(let g of redGlows)g.material.opacity+=t*.4;
 paint.reflectivity=.245-.19*t
}

