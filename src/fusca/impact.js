function animalImpact(h,q){
 let {x,d,off,speed,lateral}=q;
 let energy=min(1,speed/29)*(1-.62*off*off),side=abs(off)>.12?Math.sign(off):h.dir;
 let fall=speed*(1-.72*off*off)>4.8;
 return {age:0,x,d,energy,side,fall,roll:0,rot:0,y:0,phase:0,
  vx:h.dir*h.rate*.72+off*energy*6.3+lateral*.28,vs:min(16.2,speed*(.53-.21*off*off)),
  spin:(off*3.8+h.dir*.3)*energy,vy:fall?max(0,energy-.27)*3.2:0,
  omega:fall?1.14+4.95*energy:0,rest:fall?2.15+energy*1.75:.59,exit:0};
}
function strike(h,q,off=(q+.21*h.dir-x-1.72*sin(yaw))/1.93){
 let hit=min(1,v/29);
 h.hit=animalImpact(h,{x:q,d:h.d,off,speed:v,lateral:vx});
 h.blocked=true;h.done=true;animalStops++;impacts++;clock+=4;
 message('IMPACTO  +4 s',1.27);
 let e=h.hit.energy;bump=e;hitTimer=.38;
 v*=1-(.37+.25*hit)*(1-.72*off*off);vx=clamp(vx*.5-off*hit*4.5,-v*.36,v*.36);
 yaw-=off*.11*e;stop=true;soloDamage(e,off*1.45,1)
}
function bodyMotion(h,dt){
 const p=h.hit;p.age+=dt;
 if(p.age<p.rest){
  let airborne=p.y>0||p.vy>0;
  if(airborne){
   p.vy-=dt*9.81;p.y+=dt*p.vy;
   if(p.y<0){p.y=0;p.vy=p.vy< -1?-p.vy*.13:0}
  }
  if(p.fall){
   p.omega+=dt*(8.8*sin(p.roll)-1.42*p.omega);
   p.roll+=dt*p.omega;
   if(p.roll>1.49){p.roll=1.49;p.omega=-max(0,p.omega)*.2}
  }else p.roll=.24*sin(PI*p.age/p.rest);
  p.rot+=dt*p.spin;
  p.x+=dt*p.vx;p.d+=dt*p.vs;
  let friction=airborne?.13:6.65,speed=hypot(p.vs,p.vx);
  let loss=max(0,1-friction*dt/max(.001,speed));
  p.vx*=loss;p.vs*=loss;p.spin*=exp(-dt*(airborne?.62:2.46));
  if(abs(p.x)>5.04&&abs(p.d-h.d)>4.5){p.x=Math.sign(p.x)*5.04;p.vx*=-.19}
  p.baseAngle=p.roll;p.baseRot=p.rot;
 }else{
  let duration=p.fall?1.72:.5,rise=clamp((p.age-p.rest)/duration,0,1);
  if(!p.exit)p.exit=abs(p.x)>1.2?Math.sign(p.x):h.dir;
  p.roll=p.baseAngle*(1-smooth(rise));p.y=0;
  let target=p.exit===h.dir?0:(p.baseRot<0?-PI:PI);
  p.rot=mix(p.baseRot,target,smooth((rise-.28)/.72));
  if(rise===1&&abs(p.x)<8.6){
   p.phase+=dt;p.x+=p.exit*dt*(1.35+.55*smooth(p.phase))
  }
 }
}
function drawImpact(h){
 let p=h.hit,o=h.model.obj,a=at(p.d),dir=h.dir;
 o.visible=p.d-s> -15&&abs(p.x)<8.3&&p.d-s<176;if(!o.visible)return;
 let off=1.016,c=cos(p.roll),sn=sin(p.roll),height=max(.436,.96*c+.21*sn-.23*sn*c)+.038;
 o.rotation.order='YXZ';o.rotation.set(-p.roll*dir,-a.a+(dir<0?PI:0)+p.rot,a.b*dir);
 o.position.copy(pos(a,p.x,height+p.y)).sub(V(0,off,0).applyQuaternion(o.quaternion));
 h.model.walk(p.phase+min(1,p.age)*.33,p.phase>0,p);
 let sh=h.model.sh;sh.visible=true;sh.material.opacity=.7/(1+p.y*3);
 let inv=o.quaternion.clone().invert();
 sh.position.copy(pos(a,p.x,.031)).sub(o.position).applyQuaternion(inv);
 sh.quaternion.copy(inv).multiply(new T.Quaternion().setFromEuler(new T.Euler(-PI/2,-a.a+p.rot,a.b,'YXZ')));
}
