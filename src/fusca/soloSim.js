const levels=[
 {name:'Fácil',speed:36.5,grip:10,think:.23,reaction:.45,attack:24,info:'Ritmo tranquilo, frenagens antecipadas e poucos ataques.'},
 {name:'Médio',speed:43.5,grip:13.3,think:.128,reaction:.25,attack:13,info:'Os rivais disputam as curvas e usam poderes para ultrapassar.'},
 {name:'Difícil',speed:56,grip:16.7,think:.066,reaction:.12,attack:6,info:'Frenagens tardias, ultrapassagens rápidas e ataques frequentes.'}
];
const fixed=1/120,gearLimits=[0,15,24,32.2,40.6,49.8,57];
function driver(id,name,color,x){
 return {id,name,color,x,gear:1,s:0,v:0,vx:0,yaw:0,steer:0,bank:0,pitch:0,rev:0,drive:0,shift:0,skid:0,brake:false,rail:0,railHold:0,wall:0,contactTime:-5,contacts:0,hits:0,shock:0,spin:0,loss:0,damage:[0,0,0,0,0,0],power:0,nextGate:0,dizzy:0,resist:0,finish:0,place:0,think:0,aim:x,go:0,slow:false,fire:0,phase:Math.random()*TAU}
}
function soloGrid(level,round,paint,crossing){
 let [a,b]=[3,1,4].filter(i=>i!==paint);
 let players=[driver(1,'Você',paint,0),driver(2,'Bia',a,-2.78),driver(3,'Rafa',b,2.78)];
 players[1].s=players[2].s=4.5;
 return makeRace(round, level, players, crossing)
}
function makeRace(round, level, players, crossing){
 return {me:1,round,level,players,crossing:crossing.slice(),walk:Array(5).fill(0),falls:Array(5).fill(null),gates:[86,378,686,1000,1284,1530,1850,2080,2400,2630,2880,3088],time:-3,partial:0,serial:0,waves:[],cooldown:{},placed:0}
}
function launchPower(r,d,sign){
 if(!d.power||d.finish||r.time<=0)return;
 let target=null,dist=180;
 for(let o of r.players){
  let gap=(o.s-d.s)*sign;
  if(!o.finish&&gap>0&&gap<=dist){target=o;dist=gap}
 }
 if(!target)return sign>0?'SEM ALVO À FRENTE':'SEM ALVO ATRÁS';
 if(target.resist>r.time)return 'ALVO PROTEGIDO';
 r.waves.push({serial:++r.serial,from:d.id,to:target.id,kind:d.power,at:r.time,arrive:r.time+.39+dist*.004,z:d.s,l:d.x,hit:false});
 target.resist=r.time+1.7;d.power=0
}
function cpu(r,d){
 const l=levels[r.level],t=r.time,side=d.id===2?-1:1;
 if(t<l.reaction+(side>0?.09:0))return;
 if(t>=d.think){
  d.think=t+l.think*(1+.1*sin(t+d.phase));
  const sharp=at(d.s+max(9,d.v*.53)).k,wet=waterAt(d.s);
  let pace=l.speed+(side>0?-1.1:0)+.95*sin(d.phase+t*.82);
  // Plan the braking point against the grip available at each coming bend.
  for(let i=0;i<=110;i+=5){
   const z=d.s+i,k=abs(at(z).k),limit=l.grip*(1-.29*waterAt(z))*(side>0?.98:1.02);
   pace=min(pace,sqrt(limit/max(k,.0001)+2*max(0,i-d.v*(l.think+.1))*(9-3.4*wet)))
  }
  let lane=side*(1.54+.43*sin(t*.84+d.phase))+clamp(sharp*110,-1.45,1.45);
  if(d.s<60)lane=side*2.78;
  let obstacle=null;
  for(let i=0;i<5;i++){
   let distance=r.crossing[i]-d.s;
   if(r.falls[i]||!r.walk[i]||distance<0||distance>42+17*r.level)continue;
   let eta=distance/max(d.v,10),q=(i%2?-1:1)*(-7.19+(t-r.walk[i]+eta)*(1.39+i%3*.13));
   if(abs(q)<5.8)obstacle=q
  }
  // Pick a clear corridor; prefer the current side while running abreast.
  let best=Infinity;
  for(let i=-7;i<=7;i++){
   let u=i*.5,cost=abs(lane-u)*.8+abs(u-d.aim)*.24+abs(u-d.x)*.17;
   if(obstacle!==null)cost+=max(0,2.75-abs(u-obstacle))*7;
   for(let o of r.players){
    if(o===d||o.finish)continue;
    let gap=o.s-d.s,closing=d.v-o.v;
    if(gap< -4.2||gap>max(9,closing*1.55+8))continue;
    cost+=max(0,2.42-abs(u-o.x-clamp(o.vx*.23,-.65,.65)))*6;
    if(gap<5&&gap> -3.8&&(u-o.x)*(d.x-o.x)<0)cost+=12
   }
   if(cost<best){best=cost;d.aim=u}
  }
  d.go=clamp((pace-d.v)*.46+.48,0,1);
  d.slow=d.v>pace+1.5;
  if(d.power&&t>d.fire){
   let front=r.players.some(o=>!o.finish&&o.s>d.s&&o.s-d.s<130);
   let rear=r.players.some(o=>!o.finish&&o.s<d.s&&d.s-o.s<(r.level===0?18:80));
   if(front||rear){
    let warn=launchPower(r,d,front?1:-1);
    d.fire=t+(warn?.47:l.attack+Math.random()*2)
   }
  }
 }
 let k=at(d.s+d.v*.14).k;
 d.wheel=clamp((.36*k*d.v*d.v+(d.aim-d.x)*(6+r.level)-d.vx*2.6)/17.7,-1,1)
}
function dent(d,text,f,side,nose){
 f=clamp(f,.06,1);side=clamp(side,-1,1);
 d.eventName=text;d.hits++;d.force=f;d.side=side;d.nose=nose;d.shock=max(d.shock,f);
 d.loss=0;
 for(let i=0;i<6;i++){
  let weight=clamp(1-.85*abs(nose-1+floor(i/2)),0,1)*clamp(1+(i%2?side:-side)*.94,.06,1);
  d.loss+=(d.damage[i]=min(1,d.damage[i]+weight*(.09*f+.75*f*f)))/6
 }
 d.spin=clamp(d.spin+side*(.2-.85*nose)*f,-1.05,1.05);
 d.pitch-=.082*nose*f;d.bank+=side*.087*f
}
function moveSolo(r,d,go,b,hand,wheel){
 let {s,x,v,vx,drive,steer,shift,gear,spin}=d;
 const dt=fixed,t=r.time,p=at(s),wet=waterAt(s)*(.91+.09*sin(s*.085+x*.84)+.12*smooth((abs(x)-3.1)/1.5));
 d.shock=max(0,d.shock-dt*2.9);shift-=dt;d.brake=b||hand;
 drive=damp(drive,d.brake?0:go,11,dt);
 let propulsion=min((shift>0?.32:1)*drive*(9.8-.061*v)*(1-.23*d.loss),9.65-2.15*wet);
 let braking=b?11.65-3.92*wet:hand?7.35-2.55*wet:0;
 let acc=propulsion-.63-.00199*v*v-(abs(x)>4.06?3.8:0)-braking-p.g*8.7;
 if(!go&&v<.27)acc=min(acc,0);
 v=clamp(v+acc*dt,0,56);
 if(gear<6&&v>gearLimits[gear]){gear++;shift=.145}
 else if(gear>1&&v<gearLimits[gear-1]-2.7){gear--;shift=.06}
 d.rev=damp(d.rev,clamp(.055+v/gearLimits[gear]*.945,.045,1),16,dt);
 steer=damp(steer,wheel,wheel===0?9:6.8,dt);
 const load=(propulsion-braking)/(14.4-4*wet),curve=p.k*v*v;
 const grip=17.9*(1-.29*wet)*sqrt(max(.32,1-load*load))*(hand?.61:1)*(d.dizzy>t?.63:1);
 const demand=curve*.64+steer*min(17.7,v*1.35)-vx*(hand?1.16:2.42-.36*wet),force=clamp(demand,-grip,grip);
 vx=clamp(vx+(force-curve)*dt,-min(.42*v,13),min(.42*v,13));
 d.skid=clamp((abs(demand)/grip-.84)*1.65+(hand?.93:b?.28+.31*wet:0),0,1)*clamp(v/13,0,1);
 spin*=exp(-dt*(4.3-1.6*wet));
 d.yaw=damp(d.yaw,atan2(vx,max(10,v))*.62+steer*min(.13,v*.0038)+(hand?.09:0)*steer*(v/40)+spin*.62,10,dt);
 d.bank=damp(d.bank,.00235*force,7,dt);d.pitch=damp(d.pitch,.0026*acc*min(v,1),8,dt);
 x+=vx*dt;if((d.railHold-=dt)<=0)d.rail=0;
 d.spin=spin;
 if(abs(x)>=4.52){
  let side=Math.sign(x);x=side*4.52;
  if(t>d.wall&&v>2){
   let f=clamp(max(0,side*vx)*.073+v*.0055,.13,1);
   v*=1-.018-.18*f*f;d.wall=t+.92;dent(d,'RASPÃO',f,side,.22);d.spin*=.12
  }
  v=max(0,v-dt*(.075*v+max(0,side*steer)*2.35));d.rail=side;d.railHold=.12;
  vx=side*min(0,side*vx);d.yaw*=.91;if(steer*side>0)steer*=.93
 }
 const ds=sqrt(max(0,v*v-vx*vx))*dt/clamp(1-p.k*x,.88,1.12);s+=ds;
 if(s+1.25>=r.gates[d.nextGate]){
  let lane=clamp(round(x/3.15),-1,1);
  if(!d.power){
   d.power=1+((d.nextGate+lane+r.round+1)%2);
   d.fire=max(d.fire,t+.58+Math.random()*.94+(2-r.level)*1.45)
  }
  d.nextGate++
 }
 for(let j=0;j<5;j++){
  let dist=r.crossing[j]-s;
  if(r.falls[j]||dist>205||dist<-.8)continue;
  if(!r.walk[j]&&dist<clamp(v*4.7,83,188))r.walk[j]=t;
  if(!r.walk[j]||dist>=2.37||v<=.3)continue;
  let dir=j%2?-1:1,q=dir*min(9.35,-7.4+(t-r.walk[j])*(1.39+j%3*.13));
  let off=(q+.21*dir-x-1.72*sin(d.yaw))/1.93;
  if(abs(off)>=1||dist>2.37-.48*off*off)continue;
  let hit=clamp(v/29,0,1),e=hit*(1-.62*off*off);
  r.falls[j]={at:t,x:q,d:r.crossing[j],off,speed:v,lateral:vx};
  dent(d,'IMPACTO COM GADO',e,off*1.45,1);d.wall=t+.38;
  v*=1-(.37+.25*hit)*(1-.72*off*off);
  vx=clamp(vx*.5-off*hit*4.5,-v*.36,v*.36);d.yaw-=off*.11*e
 }
 if(s>=lengthM){d.finish=t-dt*(s-lengthM)/max(.00001,ds);s=lengthM;v=vx=0}
 d.s=s;d.x=x;d.v=v;d.vx=vx;d.drive=drive;d.steer=steer;d.shift=shift;d.gear=gear
}
function contactSolo(r,a,b){
 if(a.finish||b.finish||abs(a.s-b.s)>4.25||abs(a.x-b.x)>3.1)return;
 let best=1.78**2,nx=0,ns=0,armA=0,armB=0;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let dx=b.x-a.x+1.11*(j*sin(b.yaw)-i*sin(a.yaw)),ds=b.s-a.s+1.11*(j*cos(b.yaw)-i*cos(a.yaw)),dist=dx*dx+ds*ds;
  if(dist<best){best=dist;nx=dx;ns=ds;armA=i;armB=j}
 }
 if(best>=1.78**2)return;
 let len=sqrt(best);
 if(len<.0001){nx=a.x>b.x?-1:1;ns=0}else{nx/=len;ns/=len}
 let push=(1.781-len)*.5,span=(b.x-a.x)*.5+nx*push;
 let center=clamp((a.x+b.x)*.5,-4.52+abs(span),4.52-abs(span));
 a.x=center-span;b.x=center+span;
 a.s=clamp(a.s-ns*push,0,lengthM-.001);b.s=clamp(b.s+ns*push,0,lengthM-.001);
 let closing=(a.vx-b.vx)*nx+(a.v-b.v)*ns,sliding=abs((a.v-b.v)*nx-(a.vx-b.vx)*ns);
 let speed=max(closing,min(sliding*.26,4.5)),impulse=max(0,closing)*(.5+.17*exp(-max(0,closing)*.08));
 a.vx=clamp(a.vx-impulse*nx,-13,13);b.vx=clamp(b.vx+impulse*nx,-13,13);
 a.v=clamp(a.v-impulse*ns,0,56);b.v=clamp(b.v+impulse*ns,0,56);
 let pair=a.id+'-'+b.id;
 if(speed<.34||r.cooldown[pair]>r.time)return;
 r.cooldown[pair]=r.time+.62;
 let f=clamp(.065+speed*.071,.07,1);
 a.contactS=b.contactS=.5*(a.s+b.s+1.11*(armA*cos(a.yaw)+armB*cos(b.yaw)));
 a.contactX=b.contactX=.5*(a.x+b.x+1.11*(armA*sin(a.yaw)+armB*sin(b.yaw)));
 a.contactTime=b.contactTime=r.time;a.contactForce=b.contactForce=f;
 a.v*=1-.085*f;b.v*=1-.085*f;a.yaw-=nx*f*.12;b.yaw+=nx*f*.12;a.contacts++;b.contacts++;
 dent(a,'BATIDA  ·  '+b.name,f,nx,.57*armA+.43*ns);dent(b,'BATIDA  ·  '+a.name,f,-nx,.57*armB-.43*ns)
}
function soloStep(r,keys,inputs=null){
 r.time+=fixed;if(r.time<.00001)return;
 for(let i=r.waves.length-1;i>=0;i--){
  let w=r.waves[i],p=r.players.find(driver=>driver.id===w.to);
  if(!p||p.finish||r.time>w.arrive+1.24){r.waves.splice(i,1);continue}
  if(w.hit||r.time<w.arrive)continue;
  p.v*=w.kind===1?.7:.885;p.shock=max(p.shock,.47);
  if(w.kind===2){let sign=p.x<0?1:-1;p.dizzy=r.time+1.08;p.spin=.68*sign;p.vx=clamp(p.vx*.44+sign*4.6,-p.v*.36,p.v*.36)}
  w.hit=true
 }
 if(!inputs)for(let d of r.players)if(d.id!==1&&!d.finish)cpu(r,d);
 let arrived=false;
 for(let d of r.players){
  if(d.finish)continue;
  if(inputs){
   const mask=inputs.get(d.id)||0;
   moveSolo(r,d,mask&1,!!(mask&2),!!(mask&16),Number(!!(mask&8))-Number(!!(mask&4)));
  }else if(d.id===1)moveSolo(r,d,+(!!(keys.KeyW||keys.ArrowUp)),!!(keys.KeyS||keys.ArrowDown),!!keys.Space,Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)));
  else moveSolo(r,d,d.go,d.slow,false,d.wheel||0);
  if(d.finish)arrived=true
 }
 if(arrived)for(let d of r.players.filter(d=>d.finish&&!d.place).sort((a,b)=>a.finish-b.finish||a.id-b.id))d.place=++r.placed;
 for(let pass=0;pass<2;pass++)for(let i=0;i<r.players.length;i++)for(let j=i+1;j<r.players.length;j++)contactSolo(r,r.players[i],r.players[j])
}
