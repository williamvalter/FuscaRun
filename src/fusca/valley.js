let ridges=[],sprinkles,stormFlash=0;
function scenery(){
 // Soft tire and chassis occlusion, independent of the sun shadow.
 shadow.material.map=graphic(384,640,(c,w,h)=>{
  function oval(x,y,sx,sy,a){
   c.save();c.translate(w*(.5+x/3.27),h*(.5+y/5.61));c.scale(w*sx/3.27,h*sy/5.61);
   let g=c.createRadialGradient(0,0,0,0,0,1);
   for(let [t,f] of [[0,1],[.52,.86],[.83,.23],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a*f+')');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  oval(0,0,1.41,2.72,.89);oval(0,0,.96,2.43,.74);
  for(let x of [-.685,.685])for(let z of [-1.23,1.166])oval(x,z,.28,.41,1)
 });
 const saved=seed;seed=12835;
 for(let j=0;j<3;j++){
  let shape=batch(),rad=740-138*j;
  let ridgeHeight=a=>rad*(-.035-j*.034+.04*sin(a*5+j*4)+.021*sin(a*11+j)+.012*cos(a*23+j*37)+.004*sin(a*71)+.002*cos(a*124+j));
  for(let i=0;i<=1080;i++){
   let a=i*TAU/1080;
   for(let level=0;level<=11;level++){
    let t=level/11,b=a+.035*sin(12*a+j)*t+.028*t,range=rad-t*(140+32*cos(7*a+j)),h=ridgeHeight(b)-t*(123+24*cos(17*a+j))+8*t*sin(37*b+5*t)+random()*2;
    let k=shape.p.length/3,light=.74+.15*sin(11*b+j)+.093*cos(33*b+2*t)+.066*cos(72*b-3*t)+.046*random();
    let tint=mix(light,.99,smooth(t*1.6));
    pt(shape,V(range*sin(a),h,-range*cos(a)),a*21+sin(t*3)*.2,t*3,[tint*.95,tint,tint]);
    if(i&&level)shape.idx.push(k-13,k-1,k,k-13,k,k-12)
   }
  }
  let m=plain(0x808981,{map:tex.aerial_grass_rock,vertexColors:true,fog:false,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
    float brush=texture2D(map,vMapUv).g;
    float moss=texture2D(map,vMapUv*4.6).r;
    diffuseColor.rgb*=mix(.74+min(.65,brush*1.85+moss*.49),1.,smoothstep(0.,2.4,vMapUv.y));
  `)};
  let obj=finish(shape,m,scene);
  ridges.push({obj,day:new T.Color([0xaf7869,0x735658,0x374445][j]),storm:new T.Color([0x576375,0x405265,0x334342][j])})
 }
 seed=saved;
 // Reflected treetops, water beads and changing tunnel lights on curved glass.
 let uni=weatherUniforms;uni.mile={value:0};uni.bore={value:0};uni.bough={value:tex.branches};
 glassM.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,uni);
 sh.vertexShader='varying vec3 bodyCoord;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbodyCoord=position;');
 sh.fragmentShader='varying vec3 bodyCoord;uniform sampler2D bough;uniform float mile,bore,wet,night,storm,timer;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 r=reflect(-normalize(vViewPosition),normal);
 float rim=pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),3.);
 float st=r.x*4.+r.z*1.3+sin(mile*.071)*.6+sin(mile*.017)*.6+mile*.049;
 float peaks=.14*sin(st*2.)+.077*sin(st*7.1)+.036*cos(st*15.)+.015*sin(st*41.);
 float skyEdge=.65+peaks+.14*sin(st*.81);
 vec2 leafuv=vec2(fract(.25*st),clamp((r.y-skyEdge)*1.7+.48,0.,1.))*.492+.004;
 float canopy=texture2D(bough,leafuv).a;
 float openSky=smoothstep(skyEdge-.29,skyEdge+.22,r.y)*(1.-canopy*.76);
 vec3 reflected=mix(vec3(.004,.013,.015),mix(vec3(.135,.186,.223),vec3(.081,.115,.165),storm),openSky);
 reflected*=.79+.17*cos(bodyCoord.y*12.)-.22*abs(r.x);
 float lamps=pow(max(0.,cos(mile*.524+r.z*4.)),14.)*smoothstep(.25,.9,abs(r.x));
 vec2 coord=vec2(bodyCoord.x,bodyCoord.y+bodyCoord.z*.3)*76.;
 vec2 cell=floor(coord);float rnd=fract(sin(dot(cell,vec2(19.2,48.77)))*13705.);
 vec2 drop=fract(coord)-.22-.52*vec2(rnd,fract(53.1*rnd));
 float bead=1.-smoothstep(.045,.118,length(drop));
 float shine=bead*step(.53,rnd)*wet;
 outgoingLight=outgoingLight*.41+(1.-night*.8)*mix(reflected*(.46+rim),vec3(.013,.016,.018)+vec3(1.,.8,.55)*lamps*.35,bore)+shine*vec3(.13,.145,.17);
 #include <opaque_fragment>`)
 };
}
function valleyFrame(storm,night,fog,tunnel){
 weatherUniforms.mile.value=s;weatherUniforms.bore.value=tunnel;
 for(let [j,q] of ridges.entries()){
  q.obj.position.copy(camera.position);q.obj.position.y=-j*9-9;
  q.obj.material.color.copy(q.day).lerp(q.storm,storm).lerp(nightColor,night*.91).lerp(scene.fog.color,.09+.71*fog)
 }
}

