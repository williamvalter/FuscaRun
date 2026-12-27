let state='menu',s=0,x=1.82,v=0,vx=0,steer=0,yaw=0,bank=0,pitch=0,clock=0,since=0,bump=0,camMode=0,countdown=0,lap=0,wear=0,stop=false,prev=0,frame=0;
let driveKeys={},ready=false,softShadow,gateList=[],cameraSide=0,hudTurn=-1,log=0;
function gates(){
 let post=mat(0x262e39),orange=mat(0xff5212);
 for(let i=1;i<=4;i++){
 let p=at(i*800),g=group(world);g.position.copy(pos(p));g.rotation.order='YXZ';g.rotation.y=-p.a;g.rotation.z=p.b;
 gateList.push({s:i*800,obj:g});
 let map=graphic(2048,192,(c,w,h)=>{
 c.fillStyle='#111822';c.fillRect(0,0,w,h);c.fillStyle='#ff5723';c.fillRect(0,180,w,12);
 c.textAlign='center';c.fillStyle='white';c.font='800 122px Race, Arial';c.fillText(i===4?'CHEGADA':'SETOR  0'+(i+1),1024,131);
 for(let a of [0,1])for(let j=0;j<12;j++)for(let k=0;k<4;k++){c.fillStyle=(j+k)%2===0?'#f6f7f8':'#1e2329';c.fillRect(a*1472+j*48,k*45,48,45)}
 });
 let banner=mesh(new T.PlaneGeometry(11.42,1),plain(0xffffff,{map,side:T.DoubleSide}),g);banner.position.y=5.34;
 for(let side of [-1,1]){box(g,post,side*5.43,2.6,0,.23,5.4,.26);box(g,orange,side*5.43,1.95,0,.256,3,.28)}
 let line=mesh(new T.PlaneGeometry(10.28,.48),plain(0xffffff,{map:graphic(1024,48,c=>{for(let k=0;k<2;k++)for(let j=0;j<42;j++){c.fillStyle=(j+k)%2?'#293037':'#ebe7d7';c.fillRect(j*25,k*24,25,24)}})}),g);line.rotation.x=-PI/2;line.position.y=.023
 }
 // Distance markers on the uphill verge.
 for(let d=200;d<lengthM;d+=400){
 let g=group(world),p=at(d);g.position.copy(pos(p,6.15,0));g.rotation.y=-p.a;gateList.push({s:d,obj:g});
 box(g,post,0,.72,0,.069,2.2,.062);
 let t=graphic(256,320,(c,w,h)=>{c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#07523c';c.fillRect(8,8,240,304);c.fillStyle='#fff';c.textAlign='center';c.font='bold 46px Arial';c.fillText('SERRA',128,66);c.fillRect(8,86,240,5);c.font='bold 48px Arial';c.fillText('km',128,158);c.font='bold 85px Arial';c.fillText((d/1000).toFixed(1).replace('.',','),128,267)});
 let sign=mesh(new T.PlaneGeometry(.76,.95),plain(0xffffff,{map:t}),g);sign.position.set(0,1.547,.05)
 }
}
function autoRoom(){return net?.online && !forceDetail}
function fit(){
 let w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
 let limit=touchDevice?1344:autoRoom()?1600:2120;
 let density=forceDetail?min(max(1.22,devicePixelRatio||1),2,3200/max(w,h)):min(devicePixelRatio||1,touchDevice?1.25:1.65,limit/max(w,h))*quality;
 const size=min(renderer.capabilities.maxTextureSize,forceDetail?3072:touchDevice||autoRoom()?1024:2048);
 if(size!==sun.shadow.mapSize.x){
  sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size)
 }
 renderer.setDrawingBufferSize(w,h,density)
}
function setup(){
 renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;
 scene=new T.Scene();camera=new T.PerspectiveCamera(56,1,.065,1090);scene.fog=new T.FogExp2(0xb9a49a,.00355);
 hemi=new T.HemisphereLight(0xfff3e9,0x9c969f,1.74);scene.add(hemi);
 sun=new T.DirectionalLight(0xffd1a5,2.41);sun.castShadow=true;const shadowSize=touchDevice?1024:2048;sun.shadow.mapSize.set(shadowSize,shadowSize);
 Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:166});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.000115;sun.shadow.normalBias=.014;scene.add(sun,sun.target);
 world=group(scene);trace();materials();forest();addSky();buildCar();gates();tunnel();setUpNature();
 for(let lo=-100;lo<lengthM+500;lo+=100)buildChunk(lo);
 setupRide();scenery();fit();
 window.onresize=()=>{clearControls();fit();draw(.01)};
}
function draw(dt){
 let p=at(s),menu=state==='menu'||state==='help',rate=v/56;
 let origin=pos(p,x,.012),sway=.008*sin(s*1.7)*rate;
 car.position.copy(origin);car.rotation.order='YXZ';car.rotation.set(atan(p.g),-p.a-yaw,p.b);
 for(let wh of tires){wh.holder.rotation.y=wh.front?-steer*.32:0;wh.tire.rotation.x=-s/.309}
 brakes.color.set(stop?0xff3931:0x710500);for(let g of redGlows)g.material.opacity=stop?.97:.44;
 const ahead=autoRoom()? (quality<.8?250:335):438;
 for(let q of chunks)q.obj.visible=q.lo<s+ahead&&q.lo>s-157;
 for(let q of gateList)q.obj.visible=q.s<s+342&&q.s>s-13;
 sun.target.position.copy(spot(s+16));sun.position.copy(sun.target.position).add(V(39,27,-67));
 let aim,ratio=camera.aspect,portrait=ratio<.96;
 if(menu){
 let a=sin(since*.19)*.36;
 let off=portrait?-2.28:-3.77;
 camera.position.copy(spot((portrait?-7.4:-5.87)-a,x+off+a*.7,1.29+.10*cos(since*.23)));
 aim=spot(.18,x+(portrait?.32:-1.25),portrait?1.18:.96);
 camera.fov=portrait?65:clamp(69/ratio,37,55)
 }else{
 let h=camMode===0?2.51:1.191,back=camMode===0?6.02+rate*.55:-.824;
 let wide=net&&net.order.length>8&&!camMode?1-smooth((clock-1.4)/3.2):0;
 h+=wide*2.08;back+=wide*1.5;
 let wiggle=bump*.07;
 let look=at(s+min(9,v*.24));
 let viewDir=p.a+.22*(look.a-p.a)+.45*yaw;
 cameraSide=damp(cameraSide,x,9,dt);
 let rear=pos(p,camMode===0?mix(x,cameraSide,.55):x-.09,0);
 rear.x-=sin(viewDir)*back;rear.z+=cos(viewDir)*back;
 rear.y+=h-back*p.g+sway+wiggle*sin(since*75);
 camera.position.copy(rear);camera.position.x+=wiggle*cos(since*66);
 aim=V(rear.x+sin(viewDir)*14,rear.y+14*p.g-(camMode===0?2.46:1.37)-wide*1.67,rear.z-cos(viewDir)*14);
 camera.fov=(portrait?78:55)+6*rate+(camMode===1?6:0)
 }
 camera.up.set(0,1,0);camera.lookAt(aim);camera.rotateZ(menu?0:bank*.46+p.b*.4);camera.updateProjectionMatrix();
 car.visible=true;animateFusca();suspension(chassis,bodyGroup,tires.map(w=>[w,w.holder]),{s,v,x,bank,pitch},dt);tuneLights();sky.position.copy(camera.position);wind.value=since;if(net&&active())netDraw(dt);roadEffects(dt);renderNature(dt);
 renderer.render(scene,camera)
}
async function boot(){
 try{
 let loader=new T.TextureLoader();
 await Promise.all([document.fonts.load('800 80px Race'),...Object.entries(assets).map(async([key,url])=>{let t=await loader.loadAsync(url);tex[key]=t;t.colorSpace=T.SRGBColorSpace})]);
 setup();ready=true;initUI();draw(.016);$('loading').hidden=true;requestAnimationFrame(loop)
 }catch(e){$('status').textContent='Não foi possível iniciar o 3D. Abra no Chrome ou Edge com aceleração gráfica ativada.';console.error(e)}
}






