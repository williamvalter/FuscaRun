let varieties=[],wind={value:0};
function forest(){
 let lastSeed=seed;tex.bark.wrapS=tex.bark.wrapT=T.RepeatWrapping;
 mats.bark=new T.MeshLambertMaterial({map:tex.bark,side:T.DoubleSide,vertexColors:true,color:0x97877a});
 mats.leaf=plain(0xffffff,{map:tex.branches,vertexColors:true,alphaTest:.48,side:T.DoubleSide,alphaToCoverage:true});
 mats.leaf.shadowSide=T.DoubleSide;
 mats.growth=new T.MeshLambertMaterial({map:tex.weeds,vertexColors:true,side:T.DoubleSide,alphaTest:.47,alphaToCoverage:true});
 mats.leaf.onBeforeCompile=sh=>{
 sh.uniforms.wTime=wind;sh.vertexShader="uniform float wTime;\n"+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float age=wTime*1.45 + instanceMatrix[3].x*.38 + instanceMatrix[3].z*.065 + position.y*.6;
 transformed.x+=.055*sin(age)*position.y*.11+.022*sin(1.7*age+position.x*2.);
 transformed.z+=.042*cos(age+position.z*.5);
 #endif`);
 sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb *= .49+.51*smoothstep(.32,.98,diffuseColor.a);
 diffuseColor.rgb += vec3(.004,.008,.01);
 `)
 };
 for(let id=0;id<9;id++){
 const kind=id%3,wood=batch(),leaves=batch(),trunk=.11+random()*.135,h=kind===2?7.6:10;
 const lean=(random()-.5)*.84,skew=(random()-.5)*.8;
 function base(t){return V(lean*t+.056*sin(t*11),t*h,skew*t+.057*cos(t*7))}
 function rod(start,end,r1,r2,n=4){
 let d=end.clone().sub(start).normalize(),x=d.clone().cross(V(0,0,1)).normalize(),z=x.clone().cross(d).normalize();
 for(let j=0;j<=n;j++){
 let dir=x.clone().multiplyScalar(cos(j*TAU/n)).addScaledVector(z,sin(j*TAU/n)),k=wood.p.length/3;
 pt(wood,start.clone().addScaledVector(dir,r1),j/n,start.y*.42,.84);pt(wood,end.clone().addScaledVector(dir,r2),j/n,end.y*.42,1);
 if(j)wood.idx.push(k-2,k,k+1,k-2,k+1,k-1)
 }}
 for(let j=-1;j<8;j++)rod(base(j/8),base((j+1)/8),trunk*pow(1-j/8,.7),trunk*pow(1-(j+1)/8,.7),8);
 function spray(center,aa,width,hh,light,variant,slant){
 const a=V(cos(aa)*width,slant*width,sin(aa)*width),b=V(-sin(aa)*.39*hh,hh,cos(aa)*.39*hh);
 let u=variant%2*.5+.005,v=variant<2?.511:.015,j=leaves.p.length/3,k=light*(.72+.4*random()),shift=random()*.09;
 for(let [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
 let f=y?k:k*.32;
 pt(leaves,center.clone().addScaledVector(a,x-.5).addScaledVector(b,y-.43),u+.49*x,v+.476*y,[f*(1.04+shift),f,f*.9])}
 leaves.idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 let n=kind===0?32:kind===1?18:23;
 for(let i=0;i<n;i++){
 let t=(i+.3)/n,a=2.39996*i+random()*.7,level=kind===0?.22+.75*t:kind===1?.572+.41*t:.29+.62*t;
 let w=(.72+.41*random())*(kind===0?2.51*pow(1-t,.68)+.21:kind===1?3.54*sqrt(1-t)+.38:1.57+1.42*sin(PI*t));
 let dy=(kind===0?-.75*(1-t):kind===1?1.04:1.24)+.9*(random()-.5);
 let root=base(level),tip=root.clone().add(V(w*cos(a),dy,w*sin(a))),elbow=root.clone().lerp(tip,.6);elbow.y-=.1+random()*.48;
 rod(root,elbow,trunk*.41*(1.3-.71*t),.039);rod(elbow,tip,.041,.012);
 let type=kind===2?id<4?2:3:kind;
 let c=(.42+t*.5)*(.65+.35*(cos(a)*.4-sin(a)))*(kind===2?.74:1);
 for(let j=0;j<3;j++){
 let mid=elbow.clone().lerp(tip,.16+j*.42);mid.y+=.15;
 let width=kind===0?min(2.45,w+.67):kind===1?2.19:2.68;
 spray(mid,a+j*1.42+.12,width,width*(kind===1?.64:.82),c,type,(random()-.5)*.67);
 }
 if(kind===2||kind===0&&t<.55)spray(tip.clone().lerp(root,.31),a-1.17,1.99,1.72,c*.72,type,.25)
 }
 let tmp=new T.Group;varieties.push([finish(wood,mats.bark,tmp).geometry,finish(leaves,mats.leaf,tmp).geometry])
 }
 seed=lastSeed
}
function treeShape(buf,p,x,y,h,kind,ang,k){
 let list=buf.instances??=[];let type=kind+floor(random()*3)*3;
 let size=h/10,lateral=size*(.72+.53*random());
 let a=new T.Matrix4().compose(pos(p,x,y+.76),new T.Quaternion().setFromEuler(new T.Euler(0,random()*TAU,0)),V(lateral,size,lateral));
 (list[type]??=[]).push(a)
}
function grove(buf,parent){
 if(!buf.instances)return;
 buf.instances.forEach((trees,i)=>{if(!trees)return;for(let j=0;j<2;j++){
 let o=new T.InstancedMesh(varieties[i][j],j?mats.leaf:mats.bark,trees.length);
 trees.forEach((m,k)=>o.setMatrixAt(k,m));o.castShadow=true;o.receiveShadow=!j;parent.add(o)
 }})
}
function undergrowth(obj,lo){
 let oldSeed=seed,herbs=batch();
 for(let a of [-1,1])for(let i=0;i<342;i++){
 let d=lo+random()*100;if(d>1172&&d<1445||gap(d)<6)continue;
 let x=a*(5.75+random()**1.36*2.52),h=(.35+.8*random())*min(1,(abs(x)-5.02)*.68),w=h*(.52+random()*.39),ang=a*(.31+random()*1.3);
 let x0=x-cos(ang)*w,x1=x+cos(ang)*w,s0=d-sin(ang)*w,s1=d+sin(ang)*w;
 let u=spot(s0,x0,surfaceY(s0,x0)-.28*h),v=spot(s1,x1,surfaceY(s1,x1)-.28*h),k=.33+random()*.51;
 if(abs(u.y-v.y)>h*.43)continue;
 let j=herbs.p.length/3;
 pt(herbs,u,0,0,.14);pt(herbs,v,1,0,.14);pt(herbs,v.clone().add(V(.13,h,0)),1,1,k);pt(herbs,u.clone().add(V(.1,h,.15)),0,1,k);herbs.idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 finish(herbs,mats.growth,obj,false,true);scrub(obj,lo);seed=oldSeed
}

