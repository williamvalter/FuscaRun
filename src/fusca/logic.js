const colors=[['Turquesa',0x80c3c4],['Vermelho',0xce452b],['Marfim',0xf2e3c7],['Amarelo',0xffbd26],['Azul',0x3d75ad],['Verde',0x76bd50],['Rosa',0xf485ac],['Violeta',0xac87e2],['Laranja',0xf68633],['Prata',0x9fa9bc]];
let best=0,topSpeed=0,sector=1,impacts=0,elapsed=0,hitTimer=0,braked=0,rev=0,gear=1,shiftTimer=0,drive=0,mute=false,paintIndex=0,shiftTime=0,notice='',noticeUntil=0;
const medal=t=>t<=85?'OURO':t<=99?'PRATA':t<=115?'BRONZE':'CONCLUÍDO';
const txt=(id,str)=>{let el=$(id);if(el.textContent!==String(str))el.textContent=str};
const format=n=>{let k=round(n*1000);return floor(k/60000)+':'+String(floor(k/1000)%60).padStart(2,'0')+','+String(k%1000).padStart(3,'0')};
const active=()=>state==='race'||state==='count';
function message(n,seconds){notice=n;noticeUntil=since+seconds}
function soundSetup(){
 if(engine){engine.c.resume().catch(()=>{});return}
 try{
 let c=new AudioContext(),out=c.createGain(),main=c.createGain(),limiter=c.createDynamicsCompressor();
 limiter.threshold.value=-8;limiter.knee.value=7;limiter.ratio.value=8;limiter.attack.value=.003;limiter.release.value=.115;
 out.gain.value=mute?0:.56;out.connect(limiter);limiter.connect(c.destination);main.gain.value=0;main.connect(out);
 let noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),arr=noise.getChannelData(0);
 for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
 function hiss(f,q){let o=c.createBufferSource(),a=c.createGain(),l=c.createBiquadFilter();o.buffer=noise;o.loop=true;l.type='bandpass';l.frequency.value=f;l.Q.value=q;a.gain.value=0;o.connect(l);l.connect(a);a.connect(out);o.start();return a.gain}
 let motor=buildBoxer(c,main,noise);
 let echo=c.createDelay(.3),reverb=c.createGain();echo.delayTime.value=.117;reverb.gain.value=0;main.connect(echo);echo.connect(reverb);reverb.connect(out);
 engine={c,out,main,motor,reverb:reverb.gain,metal:hiss(2900,1.68),spray:hiss(870,.58),wind:hiss(430,.66),skid:hiss(1220,5.6),bump:hiss(110,.86),rain:hiss(2400,.5),rattle:hiss(720,8)};
 }catch(e){mute=true}
}
function beep(f,d=.12,amp=.1,type='sine'){
 if(!engine||mute)return;let {c,out}=engine,o=c.createOscillator(),a=c.createGain(),n=c.currentTime;
 o.frequency.value=f;o.type=type;a.gain.setValueAtTime(amp,n);a.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(a);a.connect(out);o.start(n);o.stop(n+d+.05)
}
function audio(){
 if(!engine)return;
 let e=engine,t=e.c.currentTime,on=active()&&!mute;
 function target(p,x,s=.045){p.setTargetAtTime(x,t,s)}
 target(e.out.gain,mute?0:.63);
 driveBoxer(e,on,t,target);
 target(e.reverb,on?inTunnel(s)*.37:0,.09);
 target(e.metal,on&&railSide?min(.52,v*.018)*(.75+.21*sin(since*83)):0,.016);
 target(e.spray,on?waterAt(s)*min(.237,v*.0058):0);
 target(e.rain,on?rainRate(s)*(1-inTunnel(s))*.126:0);target(e.rattle,on?.024*(1+min(impacts,12)*.13)*(.7+.47*sin(since*55))+.085*bump:0);target(e.wind,on?pow(v/56,1.7)*.46:0);
 target(e.skid,on?(max(0,abs(vx)-4.9)*.095+braked*.31)*(1-.66*waterAt(s)):0);
 target(e.bump,on?bump*1.07:0,.013)
}
function update(dt){
 const p=at(s),key=k=>driveKeys[k]?1:0,go=key('KeyW')||key('ArrowUp'),b=key('KeyS')||key('ArrowDown'),hand=key('Space');
 const wheel=(key('KeyD')||key('ArrowRight'))-(key('KeyA')||key('ArrowLeft'));
 if(state==='count'){
 let last=Math.ceil(countdown);countdown-=dt;rev=damp(rev,go?.7:.04,8,dt);drive=go;steer=damp(steer,wheel,11,dt);
 if(countdown<=0){state='race';message('VAI!',.7);beep(963,.47,.28)}
 else if(last!==Math.ceil(countdown))beep(525,.2,.21);
 return
 }
 if(state!=='race')return;
 clock+=dt;hitTimer-=dt;shiftTimer-=dt;
 const oldV=v;
 stop=!!(b||hand);drive=damp(drive,go&&!stop?1:0,11,dt);
 let resistance=.63+.00199*v*v+(abs(x)>4.06?3.8:0);
 let wet=waterAt(s)*(.91+.09*sin(s*.085+x*.84)+.12*smooth((abs(x)-3.1)/1.5));
 let throttle=(shiftTimer>0?.32:1)*drive*(9.8-.061*v)*(1-.23*damageLoss);
 let braking=b?11.65-3.92*wet:hand?7.35-2.55*wet:0,propulsion=min(throttle,9.65-2.15*wet);
 let acc=propulsion-resistance-braking-p.g*8.7;
 if(!go&&v<.27)acc=min(acc,0);
 v=clamp(v+acc*dt,0,56);topSpeed=max(topSpeed,v);
 let limits=[0,15,24,32.2,40.6,49.8,57];
 if(gear<6&&v>limits[gear]){gear++;shiftTimer=.145}
 else if(gear>1&&v<limits[gear-1]-2.7){gear--;shiftTimer=.06}
 rev=damp(rev,clamp(.055+v/limits[gear]*.945,.045,1),16,dt);
 steer=damp(steer,wheel,wheel===0?9:6.8,dt);
 const load=(propulsion-braking)/(14.4-4*wet),curve=p.k*v*v,grip=17.9*(1-.29*wet)*sqrt(max(.32,1-load*load))*(hand?.61:1);
 const demand=curve*.64+steer*min(17.7,v*1.35)-vx*(hand?1.16:2.42-.36*wet);
 const force=clamp(demand,-grip,grip);
 vx+=(force-curve)*dt;vx=clamp(vx,-min(.42*v,13),min(.42*v,13));
 braked=clamp((abs(demand)/grip-.84)*1.65+(hand?.93:b?.28+.31*wet:0),0,1)*clamp(v/13,0,1);
 crashSpin*=exp(-dt*(4.3-1.6*wet));yaw=damp(yaw,atan2(vx,max(10,v))*.62+steer*min(.13,v*.0038)+(hand?.09:0)*steer*(v/40)+crashSpin*.62,10,dt);
 bank=damp(bank,.00235*force,7,dt);pitch=damp(pitch,.0026*acc*min(v,1),8,dt);
 x+=vx*dt;bump=max(0,bump-dt*2.9);
 if((railHold-=dt)<=0)railSide=0;
 if(abs(x)>=4.52){
 let side=Math.sign(x);x=side*4.52;
 if(hitTimer<=0&&v>2){
 let intensity=clamp(max(0,side*vx)*.073+v*.0055,.13,1);
 v*=1-.018-.18*intensity*intensity;bump=intensity;hitTimer=.92;impacts++;
 soloDamage(intensity,side,.22);crashSpin*=.12;clock+=2.5;message('RASPÃO  +2,5 s',.94)
 }
 v=max(0,v-dt*(.075*v+max(0,side*steer)*2.35));railSide=side;railHold=.12;
 vx=side*min(0,side*vx);yaw*=.91;if(steer*side>0)steer*=.93
 }
 s+=sqrt(max(0,v*v-vx*vx))*dt/clamp(1-p.k*x,.88,1.12);
 livestock(dt);if(s>=lengthM){s=lengthM;endRace();return}
 let next=floor(s/800)+1;
 if(next!==sector){sector=next;message('SETOR 0'+sector,.9);beep(712,.22,.14)}
}
function drawTrack(){
 const ctx=$('navMap').getContext('2d'),p=at(s);
 ctx.clearRect(0,0,360,400);ctx.save();ctx.translate(180,306);
 let pts=[],range=min(262,lengthM-s),far=0;
 for(let d=-50;d<=range;d+=2){let q=at(s+d),x=(q.x-p.x)*cos(p.a)+(q.z-p.z)*sin(p.a),y=(q.z-p.z)*cos(p.a)-(q.x-p.x)*sin(p.a);pts.push([x,y,d]);far=max(far,abs(x))}
 let f=min(1.1,149/max(far,1));
 ctx.lineJoin='round';ctx.lineCap='round';
 function path(color,w,a,b){ctx.beginPath();for(let [x,y,d] of pts)if(d>=a&&d<=b)ctx.lineTo(x*f,y*1.04);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
 path('#04111aca',23,-50,300);path('#d6e1ea8f',10,-50,0);path('#fff',10,0,300);
 if(lengthM-s<262){let [u,v]=pts[pts.length-1];ctx.fillStyle='#fff';ctx.fillRect(u*f-12,v*1.04-9,24,18);ctx.fillStyle='#080b0c';ctx.fillRect(u*f-12,v*1.04-9,12,9);ctx.fillRect(u*f,v*1.04,12,9)}
 if(net)netMap(ctx,p,f);
 ctx.translate(x*1.95,0);ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();ctx.fillStyle='#ff5c23';ctx.strokeStyle='white';ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.restore()
}
function hud(){
 txt('timer',format(clock));txt('speed',round(v*3.6));txt('gear',gear);
 $('rev').style.width=(rev*100)+'%';$('rev').style.background=rev>.9?'#ff6326':'white';
 txt('sector','Setor '+sector+' / 4');txt('remain',Math.ceil(lengthM-s).toLocaleString('pt-BR')+' m');$('fill').style.width=(s*100/lengthM)+'%';
 let a=turns.find(q=>q.s>s+5),show=a&&a.s-s<max(120,v*4.8);
 $('pace').hidden=!show;
 if(nearAnimal){document.getElementById('pace').hidden=false;document.getElementById('arrow').style.display='none';txt('turn','GADO NA PISTA · '+max(1,round(nearAnimal.d-s))+' m')}else document.getElementById('arrow').style.display='';if(show&&!nearAnimal){txt('turn',(abs(a.k)>.01?'FECHADA':'CURVA')+' · '+(Math.ceil((a.s-s)/10)*10)+' m');$('arrow').style.transform=a.k>0?'':'scaleX(-1)'}
 document.getElementById("msg").classList.toggle('note',state==='race'&&notice!=='VAI!');txt('msg',state==='count'?Math.ceil(countdown):since<noticeUntil?notice:'');
 $('flash').style.opacity=bump*.67;drawTrack()
}
function loop(t){
 requestAnimationFrame(loop);
 let dt=prev?clamp((t-prev)/1000,0,.105):.016;prev=t;
 if(state==='pause'||state==='finish'||state==='help'||state==='network'||document.hidden)return;
 since+=dt;frame++;
 if(active()){
 if(net)netUpdate(dt);else{let parts=Math.ceil(dt*120);for(let j=0;j<parts&&active();j++)update(dt/parts)}
 if(active()){hud();audio()}
 }
 draw(dt);
 if(!forceDetail&&active()){
  // A stable 30 FPS used to leave the automatic setting stuck at full load.
  if(autoRoom()){
   if(dt>.029)log=min(25,max(0,log)+(dt>.043?2:1));
   else if(dt<.020)log=max(-100,log-.5);
   else log*=.94;
  }else if(dt>.046)log=min(25,log+1);else if(dt<.025)log=max(-100,log-.7);else log*=.94;
  if(log>(autoRoom()?14:24)&&quality>.64){quality=max(.64,quality-.12);log=0;fit()}
  if(log< -96&&quality<1){quality=min(1,quality+.12);log=0;fit()}
 }
}







