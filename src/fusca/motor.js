// A cyclic pressure trace for each speed range. Each loop spans the same
// number of crank turns so that the layers stay phase locked as RPM changes.
function boxerLoop(c,rpm){
 const hz=24000,stroke=hz*30/rpm,n=stroke*96;
 const b=c.createBuffer(2,n,hz),pipe=b.getChannelData(0),caseNoise=b.getChannelData(1);
 let seed=319181;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 const pace=(rpm-900)/3100;
 for(let j=0;j<96;j++){
  const cyl=j%4,bank=cyl<2?-1:1;
  const beat=j*stroke+stroke*(.026-.020*pace)*(sin(j*TAU/24)+.48*rand());
  const start=round(beat+hz*[0,.00135,.00035,.00186][cyl]);
  const power=[1,.65,.90,.73][cyl]*(1+rand()*(.2-.10*pace)+.075*sin(j*TAU/32));
  const detune=1+.037*rand()+bank*.019,ring=1+.055*rand();
  let breath=0,airy=0,fine=0,slow=0;
  // The two outlet paths have different lengths. The short suction pulse
  // that follows each pressure peak gives the muffler its hollow sound.
  for(let k=0;k<1120;k++){
   const i=(start+k+n)%n,t=k/hz,u=t*detune,white=rand();
   breath+=.105*(white-breath);airy+=.29*(white-airy);
   fine+=.67*(white-fine);slow+=.045*(white-slow);
   const puff=(1-exp(-t*3000))*exp(-t*(114+pace*19));
   const pressure=sin(TAU*(88*u+.112*(1-exp(-u*460))))*exp(-u*105)
        +.56*sin(TAU*185*u)*exp(-u*163)
        +.34*sin(TAU*(331+bank*27)*u)*exp(-u*212);
   let blast=power*(pressure+(3.4*(breath-slow)+.62*(airy-breath))*puff);
   pipe[i]+=blast;
   pipe[(i+(bank<0?75:93))%n]-=blast*.29;
   pipe[(i+157)%n]+=blast*.145;
   // Air through the tailpipes, followed by short mechanical ticks.
   const flute=sin(TAU*((2190+bank*120)*ring*t+.47*sin(390*t))+breath*1.95);
   caseNoise[i]+=power*puff*((fine-airy)*.54+(.39-.19*pace)*flute+.37*(airy-breath));
   const tick=(fine-breath+sin(TAU*(1090+bank*110)*t)*.51)*exp(-t*880);
   caseNoise[(i+round(stroke*.53))%n]+=.68*tick;
   caseNoise[(i+round(stroke*.84))%n]+=.37*tick;
  }
 }
 for(let a of [pipe,caseNoise]){
  let mean=0,rms=0;
  for(let u of a)mean+=u/n;
  for(let u of a)rms+=(u-mean)**2/n;
  const scale=(a===pipe?.204:.052)/sqrt(rms);
  for(let j=0;j<n;j++)a[j]=(a[j]-mean)*scale
 }
 return b
}
function buildBoxer(c,main,noise){
 function gain(dest,volume=0){
  let a=c.createGain();a.gain.value=volume;a.connect(dest);return a
 }
 function filter(dest,kind,freq,q){
  let f=c.createBiquadFilter();f.type=kind;f.frequency.value=freq;f.Q.value=q;f.connect(dest);return f
 }
 function player(buffer,dest){
  let p=c.createBufferSource();p.buffer=buffer;p.loop=true;p.connect(dest);return p
 }
 const tone=filter(main,'lowpass',1250,.48);
 const pipe=gain(tone,1),clatter=gain(main,.42),intake=gain(main),fan=gain(main);
 const high=filter(pipe,'highpass',48,.58);
 const throat=filter(intake,'bandpass',230,1.25);
 const hiss=gain(main),tips=filter(hiss,'bandpass',2430,5.5);
 const rotor=filter(fan,'bandpass',590,1.6);
 const air=player(noise,rotor),rush=player(noise,throat);air.connect(tips);
 const bands=[900,2000,4000].map((rpm,j)=>{
  const data=boxerLoop(c,rpm),fader=c.createGain(),split=c.createChannelSplitter(2);
  const src=player(data,fader);src.playbackRate.value=865/rpm;
  fader.gain.value=j?0:1;fader.connect(split);split.connect(high,0);split.connect(clatter,1);
  return {src,rpm,level:fader.gain}
 });
 // Render only the two closest cars, even in a room with ten players.
 const others=[0,1].map(i=>{
  const pan=c.createStereoPanner();pan.connect(main);
  const volume=gain(pan),lp=filter(volume,'lowpass',730,.42),split=c.createChannelSplitter(2);
  let src=player(bands[1].src.buffer,split);split.connect(lp,0);
  return {src,pan:pan.pan,level:volume.gain}
 });
 const atTime=c.currentTime+.006;
 for(let b of bands)b.src.start(atTime);
 for(let [i,o] of others.entries())o.src.start(atTime,.164+i*.417);
 air.start(atTime);rush.start(atTime,.743);
 // A low pair of uneven burbles on a sudden lift, never a continuous loop.
 const burble=c.createBuffer(1,round(c.sampleRate*.31),c.sampleRate),samples=burble.getChannelData(0);
 for(let [at,amp] of [[0,.64],[.083,.28],[.181,.14]]){
  let lp=0;
  for(let i=0;i<c.sampleRate*.12;i++){
   let t=i/c.sampleRate;
   lp+=.105*(Math.random()*2-1-lp);
   samples[i+round(at*c.sampleRate)]+=amp*(sin(TAU*94*t)+.53*sin(TAU*191*t)+2.2*lp)*exp(-t*57)
  }
 }
 return {bands,others,clatter:clatter.gain,tone:tone.frequency,fan:fan.gain,rotor:rotor.frequency,
  intake:intake.gain,throat:throat.frequency,hiss:hiss.gain,burble,pipe,lastGear:0,lastGas:false,lastPop:-1}
}
function boxerRPM(speed,gear,gas){
 let coupled=speed/[1,15,24,32.2,40.6,49.8,57][gear]*4700;
 return clamp(max(coupled,865+gas*710),820,5040)
}
function driveBoxer(e,on,t,target){
 const m=e.motor;
 if(!on){
  target(e.main.gain,0,.02);m.lastGas=false;m.lastGear=0;
  for(let o of m.others)target(o.level,0,.016);
  return
 }
 let grid=state==='count',gas=grid?Number(!!throttle()):drive;
 const shifting=shiftTimer>0,load=shifting?.08:gas;
 let rpm=grid?865+gas*2340:boxerRPM(v,gear,gas);
 rpm+=sin(since*7.4)*14+sin(since*18.9)*6+sin(since*3.23)*22;
 let intensity=clamp((rpm-860)/3890,0,1);
 let releasing=m.lastGas&&load<.42&&v>10;
 if((releasing||gear>m.lastGear&&m.lastGear>0)&&t-m.lastPop>.53&&!grid){
  let a=e.c.createGain(),p=e.c.createBufferSource();p.buffer=m.burble;
  p.playbackRate.value=.89+Math.random()*.24;a.gain.value=shifting?.21:.31;
  p.connect(a);a.connect(m.pipe);p.start(t+.012);m.lastPop=t
 }
 m.lastGear=gear;m.lastGas=load>.42;
 // Equal-power transitions retain the idle flutter and the sharper top end.
 let l=smooth((rpm-1080)/730),h=smooth((rpm-2280)/1200);
 const weights=[cos(l*PI*.5),sin(l*PI*.5)*cos(h*PI*.5),sin(h*PI*.5)];
 for(let i=0;i<3;i++){
  let b=m.bands[i];
  target(b.src.playbackRate,rpm/b.rpm,grid?.132:shifting?.061:.083);
  target(b.level,weights[i],.078)
 }
 target(e.main.gain,camMode?.82:1,.058);
 target(m.pipe.gain,(.43+.2*intensity+.29*load)*(shifting?.67:1),.035);
 target(m.tone,690+intensity*550+load*1080,.052);
 target(m.clatter,(.59+.09*intensity+.12*load)*(camMode?.76:1),.05);
 target(m.hiss,(.06+.15*intensity)*(1-.8*load),.06);
 target(m.rotor,470+intensity*1480,.08);target(m.fan,.06+.123*intensity,.066);
 target(m.throat,160+230*intensity,.075);target(m.intake,.12+.59*load+.16*intensity,.057);
 const near=net?net.data.players.filter(d=>d!==net.self&&!d.finish&&abs(d.s-s)<29)
  .sort((a,b)=>abs(a.s-s)-abs(b.s-s)).slice(0,2):[];
 for(let i=0;i<2;i++){
  const o=m.others[i],d=near[i];
  if(!d){target(o.level,0,.06);continue}
  const dz=d.s-s,dx=d.x-x,dist=hypot(dx,dz);
  const approach=clamp((v-d.v)*dz/max(2,dist),-38,38);
  let pitch=boxerRPM(d.v,d.gear,d.drive)*(1+approach/343)*(i?.987:1.019);
  target(o.src.playbackRate,pitch/2000,.074);
  target(o.pan,clamp(dx/(2+.19*abs(dz)),-.87,.87),.08);
  target(o.level,(.105+d.drive*.135)*(1-smooth(dist/29))/(1+dist*.104),.075)
 }
}
