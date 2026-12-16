let bodyGroup,rearBar,muffler,looseLamp,numberplate,mirrorLeft,cap,otherPaint,glassM,flaked,smokes=[],wreckBits=[],oldHits=0;
function ell(par,m,x,y,z,w,h,d,n=18){let o=mesh(new T.SphereGeometry(1,n,max(8,n/2)),m,par);o.scale.set(w,h,d);o.position.set(x,y,z);return o}
function tube(par,m,pts,r,closed=false,n=6){let curve=new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),closed);return mesh(new T.TubeGeometry(curve,max(4,pts.length*2),r,n,closed),m,par)}
function surface(par,m,rows,cols,fn,uvmap=(u,t)=>[u,t]){
 let a=batch();for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
 let t=i/rows,u=j/cols,v=fn(u,t),id=a.p.length/3,uv=uvmap(u,t,v);
 pt(a,v,uv[0],uv[1]);if(i*j)a.idx.push(id-cols-2,id-1,id,id-cols-2,id,id-cols-1)
 }let piece=finish(a,m,par,true,true);piece.geometry.userData.grid=[rows,cols];return piece
}
function strip(par,m,fn,r,n=32){return tube(par,m,Array.from({length:n+1},(_,i)=>fn(i/n)),r)}
function carPaint(i){paint.userData.tint.value.setHex(colors[i][1]);}
function buildCar(){
 const prior=seed;car=group(scene);bodyGroup=group(car);let root=bodyGroup;
 const dark=mat(0x111316,{shininess:12,specular:0x101112}),black=plain(0x090808),rust=mat(0x532816,{shininess:6}),tireMat=mat(0x191716,{shininess:10,specular:0x101010,bumpMap:tex.asphalt_02,bumpScale:.003});
 const metal=(color,r)=>new T.MeshStandardMaterial({color,metalness:.72,roughness:r,envMap:env,envMapIntensity:1.75,side:T.DoubleSide});
 const chrome=metal(0xddd6be,.235),dirty=metal(0x998978,.48),steel=metal(0x594b3b,.33);
 tex.patina.wrapS=tex.patina.wrapT=T.MirroredRepeatWrapping;tex.patina.anisotropy=8;
 paint=new T.MeshStandardMaterial({map:tex.patina,roughness:.54,metalness:.21,envMap:env,envMapIntensity:.62,bumpMap:tex.patina,bumpScale:.0018,side:T.DoubleSide,vertexColors:true});
 paint.userData.tint={value:new T.Color(0x78b5b9)};
 paint.onBeforeCompile=sh=>{sh.uniforms.tint=paint.userData.tint;sh.fragmentShader='uniform vec3 tint;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float baseCoat=smoothstep(-.05,.09,diffuseColor.g-diffuseColor.r);
 vec3 oxide=diffuseColor.rgb*vec3(.77,.58,.41);
 diffuseColor.rgb=mix(oxide,tint*(.13+diffuseColor.g*1.26),baseCoat);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.95,.385,baseCoat);')};
 flaked=paint.clone();flaked.userData.tint={value:new T.Color(0x8a5f43)};flaked.onBeforeCompile=paint.onBeforeCompile.bind(flaked);
 const glass=glassM=mat(0x0d1517,{specular:0xa5adac,shininess:94,envMap:env,combine:T.MixOperation,reflectivity:.126,side:T.DoubleSide});
 const bead=mat(0x363433,{side:T.DoubleSide,shininess:10});
 brakes=plain(0xfc3721);
 const stations=[
 [-1.974,.045,.395,.405,.033],[-1.925,.275,.47,.55,.253],[-1.778,.414,.587,.729,.356],[-1.48,.462,.742,.85,.392],[-1.112,.51,.83,.934,.454],[-.93,.584,.888,.969,.539],[-.805,.638,.94,.997,.595],
 [-.734,.668,1.002,1.046,.612],[-.592,.674,1.26,1.332,.582],[-.50,.685,1.35,1.424,.561],[-.28,.699,1.387,1.478,.564],[.10,.702,1.397,1.504,.568],[.45,.696,1.376,1.478,.573],[.725,.669,1.30,1.414,.585],[.93,.629,1.211,1.329,.569],[1.145,.565,1.064,1.202,.516],[1.34,.485,.936,1.054,.45],[1.57,.427,.781,.884,.386],[1.78,.388,.591,.684,.331],[1.9,.296,.407,.456,.229],[1.928,.034,.345,.359,.02]];
 function profile(z){
 let j=0;while(j<stations.length-2&&stations[j+1][0]<z)j++;
 let a=stations[max(j-1,0)],b=stations[j],c=stations[j+1],d=stations[min(j+2,stations.length-1)],span=c[0]-b[0],f=clamp((z-b[0])/span,0,1);
 return b.map((e,i)=>mix(e,c[i],smooth(f))+span*f*(1-f)*((1-f)*(c[i]-a[i])/(c[0]-a[0])-f*(d[i]-e)/(d[0]-b[0])))
 }
 function top(z,u,h=0){let [,w,y,H,r]=profile(z);let dent=-.024*exp(-((z-.28)**2*56+(u+.52)**2*21));return V(u*r,H-(H-y)*(.62*u*u+.38*u**6)+h+dent,z)}
 function flank(z,y,side,off=0){
 let [,w,e,H,r]=profile(z),q=min(.934,e-.01),f=clamp((y-.25)/(q-.25),0,1),l=clamp((y-q)/(e-q),0,1);
 let x=mix(w-.054,w,1-(1-f)**4)+.015*sin(f*PI)+(r-w)*(.68*l+.32*l**4)-.105*smooth((abs(z)-.62)/.46)*(1-f);
 let dent=(side===-1?.057:.021)*exp(-((z+.29)**2*14+(y-.552)**2*38));
 return V(side*(x+off-dent+.006*sin(11*z+17*y)*sin(7*y)),y,z)
 }
 const range=t=>mix(-1.974,1.928,t);
 surface(root,paint,164,36,(u,t)=>top(range(t),u*2-1),(u,t,v)=>[.12+.71*u,.38+v.z*.585]);
 for(let a of [-1,1]){
 surface(root,paint,164,32,(u,t)=>{let z=range(t),h=profile(z)[2];return flank(z,mix(.237,h,u),a)},(u,t,v)=>[v.z*.57+.3+a*.19,v.y*.67-.12]);
 }
 box(root,dark,0,.273,-.01,1.05,.108,3.25);box(root,black,0,.388,.13,.695,.30,3.34);
 function windowPane(fn){
 const f=(u,t)=>{let a=abs(t*2-1),rw=.095*(1-sqrt(max(0,1-(max(0,a-.68)/.32)**2)));return fn(mix(rw,1-rw,u),t)};
 surface(root,glass,22,26,f);let border=[];
 for(let i=0;i<4;i++)for(let j=0;j<24;j++){let r=j/24;border.push(i===0?f(r,0):i===1?f(1,r):i===2?f(1-r,1):f(0,1-r))}
 tube(root,dark,border,.017,true);tube(root,dirty,border.map(p=>p.clone().add(V(0,.009,0))),.009,true);return f
 }
 let back=windowPane((u,t)=>top(mix(.795,1.258,t)+.076*(u-.5)**2,(u*2-1)*(.827+.057*t),.011));
 let windshield=windowPane((u,t)=>top(mix(-.74,-.545,t)+.053*(u-.5)**2,(u*2-1)*(.89-.01*t),.015));
 for(let side of [-1,1]){
 for(let i=0;i<2;i++){
 let fn=(u,t)=>{
 let z=i===0?mix(-.729+.177*t,.07-.022*t,u):mix(.145-.02*t,1.098-.206*t-.037*t*t,u);
 let y=mix(.986+.008*z,profile(z)[2]-.043,t);return flank(z,y,side,.017)};
 windowPane(fn);if(!i)strip(root,dirty,t=>fn(.226,t),.011)
 }
 strip(root,chrome,t=>{let z=mix(-.81,1.21,t);return flank(z,min(profile(z)[2]-.002,.929+.012*z),side,.014)},.0085);
 strip(root,dark,t=>flank(.102-.015*t,.27+t*1.11,side,.003),.005);
 strip(root,dark,t=>flank(-.761+.06*t,.26+t*.708,side,.003),.005);
 strip(root,dirty,t=>top(mix(-.76,1.407,t),side,.004),.0125);
 tube(root,chrome,[[-.01,.85],[.006,.871],[.02,.872],[.013,.862]].map(([u,y],i)=>[side*(.699+u),y,-.123+i*.045]),.012);
 let skirt=box(root,dark,side*.713,.245,-.025,.219,.065,1.64);
 box(root,dirty,side*.821,.23,-.021,.014,.022,1.62);
 for(let i=0;i<4;i++)box(root,bead,side*(.718+i*.024),.279,-.023,.008,.009,1.57);
 let mir=group(root);if(side<0)mirrorLeft=mir;mir.position.set(side*.67,.934,-.625);
 tube(mir,dirty,[[0,0,0],[side*.08,.058,0],[side*.146,.103,-.01]],.011);
 ell(mir,chrome,side*.154,.14,0,.081,.059,.027);ell(mir,dark,side*.154,.14,.024,.078,.057,.009);
 for(let z of [-1.233,1.166]){
 let rear=z>0,fw=rear?.732:.716;
 function fender(u,t){
 let a=mix(-.121,PI+.121,t),q=sin(a),c=cos(a),bulge=sin(u*PI/2),x=.802+.035*sin(u*PI)-.326*(1-cos(u*PI/2));
 let y=.314+(.349+.191*bulge)*q-.059*bulge*abs(c);
 let l=z+c*(.354+(.39+(rear?.042:-.024)*c)*bulge),ding=rear&&side<0?.035*exp(-((u-.51)**2*46+(t-.238)**2*74)):0;
 return V(side*(x-.045*c*c-.012*cos(t*10)*u-ding),y+.008*sin(17*t+side)*u-ding,l)
 }
 surface(root,paint,62,22,fender,(u,t,v)=>[v.z*.63+.04*side,(v.y+u*.09)*.68-.025]);
 strip(root,dirty,t=>fender(.012,t),.009);
 // Dark recess behind each rolled wheel arch.
 surface(root,new T.MeshBasicMaterial({color:0x0d0c0c,side:T.DoubleSide}),42,4,(u,t)=>{let q=fender(0,t);q.x-=side*u*.299;return q});
 let mount=group(car);mount.position.set(side*.684,.307,z);let tire=group(mount);tires.push({tire,holder:mount,front:!rear});
 cylinder(tire,tireMat,0,0,0,.308,.163,'x',48);
 for(let j of [-1,1]){let tor=mesh(new T.TorusGeometry(.244,.063,12,48),tireMat,tire);tor.rotation.y=PI/2;tor.position.x=j*.045}
 for(let j of [-.051,0,.051])cylinder(tire,dark,j,0,0,.309,.01,'x',48);
 cylinder(tire,dirty,side*.105,0,0,.195,.021,'x',42);
 cylinder(tire,steel,side*.117,0,0,.172,.009,'x',42);
 let ring=mesh(new T.TorusGeometry(.181,.01,10,48),chrome,tire);ring.rotation.y=PI/2;ring.position.x=side*.12;
 for(let i=0;i<10;i++){let a=i*TAU/10;ell(tire,black,side*.123,.143*sin(a),.143*cos(a),.006,.022,.023,10)}
 cylinder(tire,rust,side*.119,0,0,.098,.028);
 if(side>0||rear){let hub=ell(tire,chrome,side*.125,0,0,.048,.126,.126,22);if(rear&&side===-1)cap=hub}
 else for(let i=0;i<5;i++)cylinder(tire,dirty,side*.14,.062*sin(i*TAU/5),.062*cos(i*TAU/5),.014,.022,'x',6);
 }
 // The classic round headlights sit in separate nacelles over the front wings.
 ell(root,paint,side*.619,.657,-1.61,.156,.153,.185);
 surface(root,paint,32,12,(u,t)=>{let z=-1.76+t*.882,w=profile(z)[4],v=top(z,side*.76);v.x=side*mix(w*.76,.76,u);v.y=mix(v.y-.006,.743-.28*(t-.59)**2,u)+.055*sin(PI*u);return v},(u,t)=>[.56+.22*u,.61+.36*t]);
 let lens=group(root);lens.position.set(side*.619,.676,-1.75);lens.rotation.x=.244;
 cylinder(lens,chrome,0,0,0,.132,.063,'z',36);
 ell(lens,mat(0xefe1b1,{emissive:0x897555}),0,0,-.035,.112,.112,.029);
 ell(root,dirty,side*.65,.818,-1.442,.053,.038,.119);
 ell(root,mat(0xe1831b),side*.65,.823,-1.527,.046,.033,.054);
 let l=group(root);l.position.set(side*.613,.585,1.732);l.rotation.x=-.424;if(side>0)looseLamp=l;
 ell(l,dark,0,0,-.042,.101,.167,.093);ell(l,dirty,0,0,.004,.091,.147,.059);
 ell(l,mat(0x8e0f06,{emissive:0x540503,shininess:55}),0,0,.024,.081,.137,.061);
 ell(l,brakes,0,-.017,.045,.076,.076,.049);ell(l,mat(0xf59720),0,.084,.037,.069,.047,.041);
 box(l,chrome,0,.045,.084,.143,.007,.007);
 if(side>0){for(let i of [-.53,.61]){let tape=box(l,bead,0,.008,.094,.023,.262,.005);tape.rotation.z=i}}
 let glow=new T.Sprite(new T.SpriteMaterial({map:tex.halo,color:0xff3517,blending:T.AdditiveBlending,opacity:.4,depthWrite:false}));glow.position.set(0,-.02,.117);glow.scale.set(.46,.4,1);l.add(glow);redGlows.push(glow)
 }
 // The engine cover is pressed into a convex shell with individual vents.
 function cover(u,t){
 let z=mix(1.367,1.917,t),width=.363-.054*t-.078*t**5,dx=(u*2-1)*width;
 let p=top(z,dx/max(.319,profile(z)[4]));p.x=dx;
 p.z+=.018+.051*sin(t*2.55)*(1-(2*u-1)**2);p.y+=.01+.018*sin(t*2.55);
 return p
 }
 surface(root,paint,32,36,cover,(u,t)=>[u*.51+.16,.58-t*.56]);
 for(let q of [0,1])strip(root,dark,t=>cover(q,t),.007);
 strip(root,dirty,t=>cover(.5,t),.006);
 for(let i=0;i<31;i++){
 let a=(i-15)*.048;
 strip(root,dark,t=>V(a,top(1.30+t*.055,a/profile(1.30+t*.055)[4]).y+.009,1.304+t*.055),.008,5)}
 for(let i=0;i<7;i++)for(let q of [0,1]){
 let a=.185+i*.031;
 strip(root,black,t=>{let p=cover(q*.411+.127+.338*t,a);p.z+=.009;p.y+=.001;return p},.0075,8)
 }
 ell(root,paint,0,.45,1.603,.58,.261,.269);let tag=numberplate=group(root);tag.position.set(-.017,.673,1.898);tag.rotation.x=-.564;
 let tagtex=graphic(768,236,(c,w,h)=>{
 c.fillStyle='#ded3b7';c.fillRect(0,0,w,h);c.strokeStyle='#3e362b';c.lineWidth=10;c.strokeRect(9,9,w-18,h-18);c.fillStyle='#151c1d';c.textAlign='center';c.font='bold 36px Arial';c.fillText('S C   •   B R A S I L',384,53);c.font='bold 158px Arial';c.fillText('VIDEIRA',384,198);
 for(let j=0;j<3600;j++){c.fillStyle='rgba(74,42,19,'+random()*.47+')';c.fillRect(random()*w,random()*h,random()*5,random()*5)}
 });
 box(tag,dark,0,0,0,.434,.149,.024);let pp=mesh(new T.PlaneGeometry(.422,.138),plain(0xffffff,{map:tagtex}),tag);pp.position.z=.013;
 ell(tag,dirty,0,.093,.006,.128,.039,.05);box(tag,plain(0xffe0b8),0,.077,.041,.162,.008,.015);
 for(let q of [-1,1])cylinder(tag,steel,q*.173,.049,.019,.006,.008,'z',8);
 ell(root,chrome,0,.524,1.924,.029,.039,.019);box(root,dirty,0,.539,1.947,.102,.011,.012);
 // Bent bumpers with guards, oxidized edges and one drooping exhaust.
 for(let q of [-1,1]){
 let g=group(root);g.position.set(0,.359,q*(q===1?1.98:2.005));if(q>0)rearBar=g;else frontBar=g;
 let fn=(u,t)=>{let a=u*2-1;return V(.793*a,.105*(t-.5)+.015*sin(7*a)-.04*(a<-.55?1:0)*smooth((-a-.55)/.45),q*(.019*sin(PI*t)-.062*a*a-.127*a**6+.025*sin(a*9)))};
 surface(g,chrome,9,68,fn);strip(g,steel,t=>fn(t,.4),.009);
 for(let a of [-1,1]){
 let block=box(g,dirty,a*.465,0,-q*.026,.053,.193,.074);block.rotation.z=-.13*a;
 box(g,dark,a*.465,-.002,q*.011,.033,.151,.017);box(g,steel,a*.409,-.025,-q*.123,.046,.038,.237)
 }
 }
 muffler=group(root);muffler.position.set(0,.212,1.66);
 cylinder(muffler,steel,0,0,0,.089,.811);
 for(let side of [-1,1]){let m=group(muffler);m.position.set(side*.209,0,0);m.rotation.x=side>0?.22:.04;m.rotation.y=.073*side;
 cylinder(m,dirty,0,0,.18,.032,.369,'z');cylinder(m,black,0,0,.366,.025,.009,'z')}
 // Star crack in the rear window.
 for(let j=0;j<7;j++){
 let pts=[];let a=TAU*j/7;
 for(let i=0;i<=5;i++){let k=i*(.022+random()*.005),p=back(.723+k*cos(a),.365+k*sin(a)*1.55);p.y+=.006;pts.push(p)}
 tube(root,dirty,pts,.0017)
 }
 car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 shadow=mesh(new T.PlaneGeometry(3.27,5.61),plain(0x080708,{map:radial([[0,'white'],[.58,'#fffffff5'],[.82,'#ffffff7c'],[1,'#ffffff00']]),transparent:true,opacity:.98,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}),car);
 shadow.rotation.x=-PI/2;shadow.position.y=.035;
 seed=prior
}
function animateFusca(){
 let shake=sin(71*since)+.52*sin(44*since),ripple=sin(s*.42)*.4+sin(s*.92)*.17;
 bodyGroup.rotation.z=bank+sin(s*.17)*.007+bump*.026*sin(since*33);
 bodyGroup.rotation.x=pitch*.93+.006*ripple;bodyGroup.position.y=.0024*shake+.021*ripple+.025*bump;
 let [fl,fr,ml,mr,rl,rr]=damage;
 rearBar.rotation.z=.042+.22*(rr-rl)+shake*.006+.016*ripple+bump*.049*sin(since*37);
 frontBar.rotation.z=.25*(fr-fl);
 numberplate.rotation.z=-.072+.015*shake-.19*max(rl,rr);
 muffler.rotation.z=-.031*shake-.13*rl;mirrorLeft.rotation.x=shake*.018+.53*ml;
 looseLamp.rotation.z=-.16-.6*rr+shake*.014;
 bodyGroup.rotation.z+=.031*(ml-mr);bodyGroup.position.y-=.035*damageLoss;
}



