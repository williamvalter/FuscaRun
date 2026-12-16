function scrub(obj,lo){
 let leaf=batch(),stones=batch();
 for(let i=0;i<148;i++){
 let d=lo+random()*100;if(gap(d)<6||d>1175&&d<1443)continue;
 let side=random()<.5?1:-1,x=side*(7.25+random()**1.2*10.5),h=surfaceY(d,x),p=spot(d,x,h-.16);
 let size=.44+random()**2*2.1;
 if(i%5===0){
 const scale=V(size*.51,.28+.64*size,.52+size*.55),n=8;
 for(let j=0;j<=5;j++)for(let a=0;a<=n;a++){
 let u=a*TAU/n,b=j*PI/5,r=1+.174*sin(u*2+1.75*b)+.087*cos(5*u+b*2),q=V(sin(b)*cos(u),cos(b),sin(b)*sin(u)).multiplyScalar(r).multiply(scale).add(p),k=stones.p.length/3;
 pt(stones,q,a/n,j/5,.58+.32*cos(b));
 if(a&&j)stones.idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
 }continue
 }
 for(let j=0;j<8;j++){
 let a=(j*2.4)+.4*sin(d),c=cos(a),w=sin(a),r=size*(.36+random()*.37),center=p.clone().add(V(c*size*.264,size*(.24+random()*.32),w*size*.264)),j0=leaf.p.length/3;
 let u=random()<.5?.006:.507,b=.025,l=.17+.34*random();
 for(let [xx,yy] of [[0,0],[1,0],[1,1],[0,1]]){
 let dir=(xx*2-1)*r;
 pt(leaf,center.clone().add(V(dir*w+c*.25*yy,(yy-.5)*size,-dir*c+w*.25*yy)),u+xx*.48,b+yy*.45,yy?l:.036)}
 leaf.idx.push(j0,j0+1,j0+2,j0,j0+2,j0+3)
 }
 }
 finish(leaf,mats.leaf,obj,false,false);finish(stones,mats.rock,obj,true,true)
}

