const rainRate=d=>smooth((d-663)/339)*(1-smooth((d-2090)/585));
const wetness=d=>smooth((d-724)/355)*(1-.47*smooth((d-2600)/633));
let weatherUniforms,reflection,mirror,rain,wetMat,droplets,skyGlow,lightBeam,clockLabel,smokemap,spots=[],nightColor=new T.Color(0x102132);
function setUpNature(){
 farms();
 let uni=weatherUniforms={storm:{value:0},night:{value:0},wet:{value:0},refl:{value:0},resolution:{value:new T.Vector2()},timer:{value:0}};
 Object.assign(sky.material.uniforms,uni);
 sky.material.fragmentShader='uniform float night,storm,timer;\n'+sky.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
 float luma=dot(c,vec3(.3,.56,.14));
 vec3 cloud=vec3(.58,.755,.93)*(.035+.56*luma);
 cloud=mix(cloud,vec3(.079,.112,.145),.25*storm);
 c=mix(c,cloud,storm);
 float grain=fract(sin(dot(floor(vec2(a,h)*607.),vec2(23.9145,75.562)))*2525.791);
 vec3 nightSky=vec3(.013,.045,.11)*(.41+luma)*(.8+.2*cos(h*9.));
 nightSky+=vec3(.012,.022,.033)*exp(-abs(h)*7.);
 nightSky+=smoothstep(.99925,1.,grain)*.5*smoothstep(.095,.22,h);
 c=mix(c,nightSky,night);
 gl_FragColor=vec4(c,1.);`);
 for(let k of ['asphalt_02_n','rock_face_n','aerial_grass_rock_n']){
 let t=tex[k];t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
 }
 for(let [m,k,r] of [[mats.road,'asphalt_02_n',.24],[mats.field,'aerial_grass_rock_n',1.1],[mats.rock,'rock_face_n',1.4]]){m.normalMap=tex[k];m.normalScale.set(r,r)}
 mats.rock.color.setHex(0xc3c1b9);mats.soil.color.setHex(0x918572);
 reflection=new T.WebGLRenderTarget(896,504,{depthBuffer:true});mirror=new T.PerspectiveCamera;uni.uMirror={value:reflection.texture};
 mats.road.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,uni);
 sh.fragmentShader='uniform float wet,refl,timer; uniform vec2 resolution; uniform sampler2D uMirror;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 if(wet>0.){
 vec2 rp=gl_FragCoord.xy/resolution;
 float layer=texture2D(map,vMapUv*.22).r;
 float fine=texture2D(map,vMapUv*1.5).r;
 float puddle=smoothstep(.035,.155,layer+fine*.35);
 float roughnessM=(fine-.108)*(.071-.049*puddle);
 vec2 rainUV=vMapUv*vec2(15.,12.);
 vec2 tile=floor(rainUV);float rnd=fract(sin(dot(tile,vec2(12.52,91.75)))*2356.64);
 vec2 radial=fract(rainUV)-.5;float phase=fract(timer*2.7+rnd*4.);
 float ring=sin((length(radial)-phase*.4)*72.)*(1.-phase)*exp(-abs(length(radial)-phase*.4)*21.)*step(.61,rnd);
 vec2 samplePt=vec2(rp.x,1.-rp.y)+vec2(roughnessM*.67,roughnessM*1.8)+radial*ring*.045;
 vec3 envLight=vec3(0.);
 if(refl>0.) {
  envLight=texture2D(uMirror,samplePt).rgb;
  envLight=.62*envLight+.19*texture2D(uMirror,samplePt+vec2(.0015,.004)).rgb+.19*texture2D(uMirror,samplePt-vec2(.0015,.004)).rgb;
 }
 float viewCos=clamp(dot(normalize(vViewPosition),normal),0.,1.);
 float fade=pow(1.-viewCos,3.);
 outgoingLight*=1.-wet*.38;
 outgoingLight+=refl*envLight*(.138+.61*fade)*(.43+puddle*.75)+wet*abs(ring)*.055;
 outgoingLight+=vec3(.09,.12,.145)*wet*fade*.18;
 }
 #include <opaque_fragment>`);
 };
 // Rain streaks move through a local volume centered on the camera.
 let p=new Float32Array(6*2160),t=new Float32Array(2160);
 for(let i=0;i<t.length;i++){p[6*i]=(random()-.5)*31;p[6*i+1]=random()*15-5;p[6*i+2]=(random()-.5)*37;t[i]=.32+random()*.39}
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(p,3));
 rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xc5e0ee,transparent:true,opacity:.17,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);rain.speeds=t;
 let halo=radial([[0,'#ffffff'],[.045,'#ffebacbf'],[.177,'#ffb45b79'],[.45,'#ff94402a'],[1,'#ff9a3300']]);
 skyGlow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
 skyGlow.scale.set(430,430,1);scene.add(skyGlow);
 smokemap=radial([[0,'#eee'],[.3,'#dddddd93'],[.72,'#bbbbbb35'],[1,'#00000000']]);
 for(let i=0;i<28;i++){
 let o=new T.Sprite(new T.SpriteMaterial({map:smokemap,color:0xaaa8a5,depthWrite:false,transparent:true}));scene.add(o);smokes.push({o,a:i/28,r:random()})
 }
 clockLabel=document.createElement('div');clockLabel.id='conditions';$('timerBox').appendChild(clockLabel);
}
function reflectedScene(power){
 let uni=weatherUniforms;
 uni.refl.value=power;
 // Keep rain, puddles and headlights, but avoid a second scene pass under load.
 if(power<.002||autoRoom()&&quality<.8){uni.refl.value=0;return}
 let width=forceDetail?1216:autoRoom()?448:quality<.74?448:quality<.9?672:896;
 if(reflection.width!==width)reflection.setSize(width,round(width*9/16));
 if(!forceDetail&&frame%(quality<.74?3:2)&&v>0&&frame>3)return;
 const p=at(s+4),n=V(-p.b*cos(p.a)-p.g*sin(p.a),1,p.g*cos(p.a)-p.b*sin(p.a)).normalize();
 let cp=camera.position.clone(),dir=camera.getWorldDirection(V()).reflect(n);
 mirror.fov=camera.fov;mirror.aspect=camera.aspect;mirror.near=.08;mirror.far=1080;mirror.updateProjectionMatrix();
 mirror.position.copy(cp).addScaledVector(n,-2*(cp.clone().sub(pos(p)).dot(n)));
 mirror.up.copy(V(0,1,0).applyQuaternion(camera.quaternion)).reflect(n).negate();mirror.lookAt(dir.add(mirror.position));
 let skip=[mats.road,mats.ink,mats.field,mats.rock,mats.soil,mats.blade,mats.growth,trackFX.spray.material,trackFX.trails.material,trackFX.light.material];
 for(let m of skip)m.visible=false;
 rain.visible=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;
 for(let m of skip)m.visible=true
}
function renderNature(dt){
 cattleFrame();let u=weatherUniforms;
 const tunnel=inTunnel(s),wet=wetness(s),rr=rainRate(s),rainPower=rr*(1-tunnel),night=smooth((s-1920)/1060),storm=smooth((s-345)/642)*(1-smooth((s-2270)/686)),fog=smooth((s-1380)/403)*(1-smooth((s-1880)/480));
 u.storm.value=storm;u.night.value=night;u.wet.value=wet*(1-tunnel);u.timer.value=since;
 renderer.getDrawingBufferSize(u.resolution.value);
 skyGlow.position.copy(camera.position).add(V(248,48,-605));skyGlow.material.opacity=.48*(1-storm)*(1-night)*(1-tunnel);
 sun.intensity=(2.95-2.57*storm)*(1-tunnel*.97)*(1-.944*night);
 sun.color.setHex(0xffcb8d).lerp(new T.Color(0xbcd1f9),max(storm,night));
 hemi.color.setHex(0xfff3de).lerp(new T.Color(0xb6cff8),max(storm,night));
 hemi.intensity=(1.71-.16*storm)*(1-.85*night)*(1-tunnel)+tunnel*(.31+.12*cos(s*TAU/12));
 scene.fog.color.setHex(0xb39c85).lerp(new T.Color(0x7b94ab),storm).lerp(nightColor,night).lerp(new T.Color(0x383c48),tunnel*.85);
 scene.fog.density=.00385+.0017*storm+.0054*fog+.0026*night;
 valleyFrame(storm,night,fog,tunnel);
 let dim=(1-storm*.37)*(1-night*.935);
 mats.leaf.color.setRGB(.965*dim,.98*dim,(.92+storm*.27+night*.47)*dim);
 mats.sign.color.setScalar(1-.28*storm-.33*night);
 mats.metal.color.setHex(0xe3e1df);
 paint.envMapIntensity=.53*dim*(1-.83*tunnel);paint.roughness=.46-.25*rr;glassM.reflectivity=.114*dim;
 for(let g of redGlows)g.material.opacity=(stop?.99:.31)+.41*(tunnel+rr+night);
 brakes.color.setHex(stop?0xff5d33:night+storm+tunnel>.3?0xff2710:0xac1305);
 for(let l of headlamps){
 let alpha=max(inTunnel(s+13),night,storm*.65),dent=damage[l.position.x<0?0:1];l.intensity=alpha*(201+night*152)*(dent>.83?.09:1-.52*dent);l.angle=.46;l.penumbra=.84;l.distance=96;l.decay=1.43;l.position.y=.81;l.position.z=-1.98;
 l.target.position.y=-.39;l.target.position.z=-19;
 }
 const posAttr=rain.geometry.attributes.position,arr=posAttr.array;
 if(rainPower>.01){
 let back=V(0,0,1).applyQuaternion(camera.quaternion);
 for(let j=0;j<rain.speeds.length;j++){
 let i=j*6,r=rain.speeds[j],gust=2.5+1.5*sin(since*1.7),fall=12+9*r;
 arr[i+1]-=dt*fall;arr[i]+=dt*(gust+back.x*v*.63);arr[i+2]+=dt*back.z*v*.63;
 if(arr[i+1]<-5){arr[i+1]+=15;arr[i]=(random()-.5)*31;arr[i+2]=(random()-.5)*37}
 if(arr[i+2]>18.5)arr[i+2]-=37;if(arr[i+2]<-18.5)arr[i+2]+=37;
 if(arr[i]>15.5)arr[i]-=31;if(arr[i]<-15.5)arr[i]+=31;
 let exposure=.005+.012*r;
 arr[i+3]=arr[i]-(gust+back.x*v*.63)*exposure;arr[i+4]=arr[i+1]+fall*exposure;arr[i+5]=arr[i+2]-back.z*v*.63*exposure
 }
 posAttr.needsUpdate=true;rain.position.copy(camera.position).addScaledVector(back,-10);rain.material.opacity=.38*rainPower;
 }
 for(let smoke of smokes){
 let f=(smoke.a+since*.91)%1,z=2.05+(1.08+v*.67)*f,side=smoke.r>.5?1:-1;
 let o=smoke.o;o.position.copy(V(side*(.22+wet*.39)+f*sin(smoke.a*23+since)*.16,.155+f*(.41+smoke.r*.45),z).applyQuaternion(car.quaternion)).add(car.position);
 let leak=max(damage[4],damage[5],damageLoss)*smooth((damageLoss-.18)/.38);
 o.position.y+=leak*f*1.26;o.material.opacity=(1-f)**2*(.077+.12*wet+.074*bump+.28*leak)*min(1,f*15);
 o.material.color.setHex(leak>.35?0x393739:wet>.4?0xb9cbd8:0x67686b);
 o.scale.setScalar(.11+f*(.94+.036*v));o.visible=camMode===0||state==='menu'
 }
 if(active())clockLabel.textContent=tunnel>.65?'TÚNEL DO VALE':night>.81?'NOITE  •  FARÓIS LIGADOS':fog>.35?'NEBLINA  •  PISTA MOLHADA':rainPower>.18?'CHUVA  •  PISTA MOLHADA':s>2200?'ANOITECER':'PÔR DO SOL';
 debrisStep(dt);reflectedScene(wet*(1-tunnel));rain.visible=rainPower>.01
}

