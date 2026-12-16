using System;
using System.Collections.Generic;
using System.Linq;
using System.Diagnostics;
using System.Text.RegularExpressions;


public class Race {
    public const int Capacity=10;
    class Driver {
        public string key, name, eventName="";
        public int id, color, gear=1, keys, hits, contacts,place,rail;
        public double scrapeUntil,contactX,contactS,contactTime=-5,contactForce;
        public double last,x,s,v,vx,yaw,steer,bank,pitch,rev,drive,shift,skid,finish,wall,shock,force,side,nose,spin,loss;
        public double[] damage=new double[6];
        public bool brake;
        public int power,nextGate;
        public double dizzy,resist;
        public object Snapshot(){
            return new {id,name,color,gear,hits,contacts,eventName,brake,x=R(x),s=R(s),v=R(v),vx=R(vx),yaw=R(yaw),steer=R(steer),bank=R(bank),pitch=R(pitch),rev=R(rev),drive=R(drive),shift=R(shift),skid=R(skid),place,finish=R(finish),shock=R(shock),damage=(double[])damage.Clone(),side=R(side),nose=R(nose),force=R(force),loss=R(loss),rail,contactX=R(contactX),contactS=R(contactS),contactTime=R(contactTime),contactForce=R(contactForce),power,nextGate};
        }
        public void Hit(string text,double strength,double lateral,double longitudinal) {
            eventName=text;hits++;force=Clamp(strength,.06,1);shock=Math.Max(shock,force);
            side=Clamp(lateral,-1,1);nose=Clamp(longitudinal,-1,1);
            loss=0;
            for(int i=0;i<6;i++){
                double row=1-i/2,dist=Math.Abs(nose-row);
                double weight=Clamp(1-.85*dist,0,1)*Clamp(1+(i%2==0?-side:side)*.94,.06,1);
                damage[i]=R(Math.Min(1,damage[i]+weight*(.09*force+.75*force*force)));
                loss+=damage[i]/6;
            }
            spin=Clamp(spin+side*(.2-.85*nose)*force,-1.05,1.05);
            pitch-=.082*nose*force;bank+=side*.087*force;
        }
    }
    static double R(double a){return Math.Round(a,4);}
    static double Clamp(double a,double lo,double hi){return Math.Max(lo,Math.Min(hi,a));}
    static double Smooth(double t){ t=Clamp(t,0,1);return t*t*(3-2*t); }
    static double Damp(double a,double b,double k){return a+(b-a)*(1-Math.Exp(-k*dt));}
    static double Heading(double s){
        return (.53*Math.Sin(s*.0074)+.205*Math.Sin(s*.017-.68)+.165*Math.Sin(s*.030-.45)+.09*Math.Sin(s*.041+1.2))*(.25+.75*Smooth((s+30)/175))+.29*Math.Sin(s*.0095+1)*Smooth(s/145);
    }
    static double Height(double s){return 4.7*Math.Cos((s+49)*.0108)+2.3*Math.Cos(.018*s-.3)+1.45*Math.Sin(.026*s+1.9)-.009*s;}
    const double dt=1.0/120;
    double[] curve=new double[1602], grade=new double[1602];
    double[] limits={0,15,24,32.2,40.6,49.8,57};
    static readonly int[][] sites={
        new[]{264,332,416,492,560,628},
        new[]{856,912,968,1024,1080,1136},
        new[]{1580,1644,1712,1792,1872,1936},
        new[]{2132,2204,2280,2344,2424,2504},
        new[]{2672,2752,2824,2904,2992,3072}
    };
    Random shuffle=new Random();
    int[] crossing=new int[5];
    int[] gates={86,378,686,1000,1284,1530,1850,2080,2400,2630,2880,3088};
    class Wave {
        public int serial,from,to,kind;
        public double at,arrive,z,l;
        public bool hit;
    }
    List<Wave> waves=new List<Wave>();
    int serial;
    string UsePower(Driver p,int dir){
        if(start<0||t<=0||p.finish>0||p.power==0)return "";
        var target=players.Where(o=>o!=p&&o.finish==0&&(o.s-p.s)*dir>0&&Math.Abs(o.s-p.s)<=180)
            .OrderBy(o=>Math.Abs(o.s-p.s)).FirstOrDefault();
        if(target==null)return dir>0?"SEM ALVO À FRENTE":"SEM ALVO ATRÁS";
        if(target.resist>t)return "ALVO PROTEGIDO";
        waves.Add(new Wave{serial=++serial,from=p.id,to=target.id,kind=p.power,at=R(t),arrive=R(t+.39+Math.Abs(target.s-p.s)*.004),z=R(p.s),l=R(p.x)});
        target.resist=t+1.7;p.power=0;return "";
    }
    void PowerStep(){
        for(int i=waves.Count-1;i>=0;i--){
            var w=waves[i];
            if(t>w.arrive+1.24){waves.RemoveAt(i);continue;}
            if(w.hit||t<w.arrive)continue;
            var p=players.Find(o=>o.id==w.to);
            if(p==null||p.finish>0){waves.RemoveAt(i);continue;}
            p.v*=w.kind==1?.70:.885;p.shock=Math.Max(p.shock,.47);
            if(w.kind==2){
                p.dizzy=t+1.08;double dir=p.x<0?1:-1;
                p.spin=.68*dir;p.vx=Clamp(p.vx*.44+dir*4.6,-p.v*.36,p.v*.36);
            }
            w.hit=true;
        }
    }
    void Relocate(){
        int[] next=new int[sites.Length];
        for(int i=0;i<next.Length;i++){
            do{next[i]=sites[i][shuffle.Next(sites[i].Length)];}while(next[i]==crossing[i]);
        }
        crossing=next;
    }
    double[] walk=new double[5];
    object[] falls=new object[5];
    List<Driver> players=new List<Driver>();
    List<Driver> podium=new List<Driver>();
    Dictionary<int,double> cooldown=new Dictionary<int,double>();
    double start=-1,t;
    int round,id;
    Stopwatch timer=Stopwatch.StartNew();
    public Race(){
        for(int i=0;i<curve.Length;i++){
            double s=2*i;curve[i]=(Heading(s+2)-Heading(s-2))/4;grade[i]=(Height(s+2)-Height(s-2))/4;
        }
    }
    void Move(Driver p,double now){
        if(p.finish>0)return;
        int keys=now-p.last>.65?0:p.keys;
        bool go=(keys&1)>0,b=(keys&2)>0,hand=(keys&16)>0;
        int wheel=((keys&8)>>3)-((keys&4)>>2);
        int i=(int)(p.s/2);double f=p.s/2-i,k=curve[i]*(1-f)+curve[i+1]*f,g=grade[i]*(1-f)+grade[i+1]*f;
        double tunnel=Smooth((p.s-1170)/12)*Smooth((1446-p.s)/12);
        double water=Smooth((p.s-724)/355)*(1-.47*Smooth((p.s-2600)/633))*(1-.93*tunnel);
        double wet=water*(.91+.09*Math.Sin(p.s*.085+p.x*.84)+.12*Smooth((Math.Abs(p.x)-3.1)/1.5));
        p.shock=Math.Max(0,p.shock-dt*2.9);p.shift-=dt;p.brake=b||hand;
        p.drive=Damp(p.drive,go&&!p.brake?1:0,11);
        double throttle=(p.shift>0?.32:1)*p.drive*(9.8-.061*p.v)*(1-.23*p.loss);
        double braking=b?11.65-3.92*wet:hand?7.35-2.55*wet:0;
        double propulsion=Math.Min(throttle,9.65-2.15*wet);
        double acc=propulsion-.63-.00199*p.v*p.v-(Math.Abs(p.x)>4.06?3.8:0)-braking-g*8.7;
        if(!go&&p.v<.27)acc=Math.Min(acc,0);
        p.v=Clamp(p.v+acc*dt,0,56);
        if(p.gear<6&&p.v>limits[p.gear]){p.gear++;p.shift=.145;}
        else if(p.gear>1&&p.v<limits[p.gear-1]-2.7){p.gear--;p.shift=.06;}
        p.rev=Damp(p.rev,Clamp(.055+p.v/limits[p.gear]*.945,.045,1),16);
        p.steer=Damp(p.steer,wheel,wheel==0?9:6.8);
        double load=(propulsion-braking)/(14.4-4*wet);
        double grip=17.9*(1-.29*wet)*Math.Sqrt(Math.Max(.32,1-load*load))*(hand?.61:1)*(p.dizzy>t?.63:1),turn=k*p.v*p.v;
        double demand=turn*.64+p.steer*Math.Min(17.7,p.v*1.35)-p.vx*(hand?1.16:2.42-.36*wet),force=Clamp(demand,-grip,grip),maxV=Math.Min(.42*p.v,13);
        p.vx=Clamp(p.vx+(force-turn)*dt,-maxV,maxV);
        p.skid=Clamp((Math.Abs(demand)/grip-.84)*1.65+(hand?.93:b?.28+.31*wet:0),0,1)*Clamp(p.v/13,0,1);
        p.spin*=Math.Exp(-dt*(4.3-1.6*wet));
        p.yaw=Damp(p.yaw,Math.Atan2(p.vx,Math.Max(10,p.v))*.62+p.steer*Math.Min(.13,p.v*.0038)+(hand?.09:0)*p.steer*(p.v/40)+p.spin*.62,10);
        p.bank=Damp(p.bank,.00235*force,7);p.pitch=Damp(p.pitch,.0026*acc*Math.Min(p.v,1),8);
        p.x+=p.vx*dt;
        if(t>p.scrapeUntil)p.rail=0;
        if(Math.Abs(p.x)>=4.52){
            int side=Math.Sign(p.x);p.x=side*4.52;
            double normal=Math.Max(0,side*p.vx);
            if(p.wall<t&&p.v>2){
                double intensity=Clamp(normal*.073+p.v*.0055,.13,1);
                p.v*=1-.018-.18*intensity*intensity;p.wall=t+.92;
                p.Hit("RASPÃO",intensity,side,.22);p.spin*=.12;
            }
            p.v=Math.Max(0,p.v-dt*(.075*p.v+Math.Max(0,side*p.steer)*2.35));
            p.rail=side;p.scrapeUntil=t+.12;
            p.vx=side*Math.Min(0,side*p.vx);p.yaw*=.91;
            if(p.steer*side>0)p.steer*=.93;
        }
        double ds=Math.Sqrt(Math.Max(0,p.v*p.v-p.vx*p.vx))*dt/Clamp(1-k*p.x,.88,1.12);
        p.s+=ds;
        if(p.nextGate<gates.Length&&p.s+1.25>=gates[p.nextGate]){
            int lane=(int)Clamp(Math.Round(p.x/3.15),-1,1);
            if(p.power==0&&Math.Abs(p.x-3.15*lane)<=1.58)p.power=1+((p.nextGate+lane+round+1)%2);
            p.nextGate++;
        }
        for(int j=0;j<5;j++){
            double d=crossing[j]-p.s;
            if(falls[j]!=null||d>205||d<-.8)continue;
            if(walk[j]==0&&d<Clamp(p.v*4.7,83,188))walk[j]=t;
            if(walk[j]==0||d>=2.37||p.v<=.3)continue;
            int dir=j%2==0?1:-1;
            double q=dir*Math.Min(9.35,-7.4+(t-walk[j])*(1.39+j%3*.13));
            double off=(q+.21*dir-p.x-1.72*Math.Sin(p.yaw))/1.93;
            if(Math.Abs(off)>=1||d>2.37-.48*off*off)continue;
            double hit=Clamp(p.v/29,0,1),e=hit*(1-.62*off*off);
            falls[j]=new {at=t,x=q,d=crossing[j],off,speed=p.v,lateral=p.vx};
            p.Hit("IMPACTO COM GADO",e,off*1.45,1);p.wall=t+.38;
            p.v*=1-(.37+.25*hit)*(1-.72*off*off);
            p.vx=Clamp(p.vx*.5-off*hit*4.5,-p.v*.36,p.v*.36);p.yaw-=off*.11*e;
        }
        if(p.s>=3200){p.finish=t-dt*(p.s-3200)/Math.Max(.00001,ds);p.s=3200;p.v=p.vx=0;}
    }
    // A rounded body is modelled by three overlapping discs aligned to the car.
    void Contact(Driver a,Driver b){
        if(a.finish>0||b.finish>0||Math.Abs(a.s-b.s)>4.25||Math.Abs(a.x-b.x)>3.1)return;
        double best=1.78*1.78,nx=0,ns=0,armA=0,armB=0;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            double dx=b.x-a.x+1.11*(j*Math.Sin(b.yaw)-i*Math.Sin(a.yaw)),ds=b.s-a.s+1.11*(j*Math.Cos(b.yaw)-i*Math.Cos(a.yaw)),dist=dx*dx+ds*ds;
            if(dist<best){best=dist;nx=dx;ns=ds;armA=i;armB=j;}
        }
        if(best>=1.78*1.78)return;
        double len=Math.Sqrt(best);
        if(len<.0001){nx=a.x>b.x?-1:1;ns=0;}else{nx/=len;ns/=len;}
        double push=(1.781-len)*.5;
        double center=Clamp((a.x+b.x)*.5,-4.52+Math.Abs((b.x-a.x)*.5+nx*push),4.52-Math.Abs((b.x-a.x)*.5+nx*push));
        double span=(b.x-a.x)*.5+nx*push;
        a.x=center-span;b.x=center+span;
        a.s=Clamp(a.s-ns*push,0,3199.999);b.s=Clamp(b.s+ns*push,0,3199.999);
        double closing=(a.vx-b.vx)*nx+(a.v-b.v)*ns;
        double sliding=Math.Abs((a.v-b.v)*nx-(a.vx-b.vx)*ns);
        double impactSpeed=Math.Max(closing,Math.Min(sliding*.26,4.5));
        double impulse=Math.Max(0,closing)*(.5+.17*Math.Exp(-Math.Max(0,closing)*.08));
        a.vx=Clamp(a.vx-impulse*nx,-13,13);b.vx=Clamp(b.vx+impulse*nx,-13,13);
        a.v=Clamp(a.v-impulse*ns,0,56);b.v=Clamp(b.v+impulse*ns,0,56);
        int pair=a.id*100000+b.id;
        if(impactSpeed<.34||cooldown.ContainsKey(pair)&&cooldown[pair]>t)return;
        cooldown[pair]=t+.62;
        double force=Clamp(.065+impactSpeed*.071,.07,1),twist=nx*force*.12;
        a.contactS=b.contactS=.5*(a.s+b.s+1.11*(armA*Math.Cos(a.yaw)+armB*Math.Cos(b.yaw)));
        a.contactX=b.contactX=.5*(a.x+b.x+1.11*(armA*Math.Sin(a.yaw)+armB*Math.Sin(b.yaw)));
        a.contactTime=b.contactTime=t;a.contactForce=b.contactForce=force;
        a.v*=1-.085*force;b.v*=1-.085*force;
        a.yaw-=twist;b.yaw+=twist;a.contacts++;b.contacts++;
        double zoneA=.57*armA+.43*ns,zoneB=.57*armB-.43*ns;
        if(Math.Abs(a.s-b.s)<.45&&Math.Abs(ns)<.18)zoneA=zoneB=0;
        a.Hit("BATIDA  ·  "+b.name,force,nx,zoneA);b.Hit("BATIDA  ·  "+a.name,force,-nx,zoneB);
    }
    void Advance(double now){
        players.RemoveAll(p=>now-p.last>12);
        if(players.Count==0){start=-1;podium.Clear();}
        if(start<0)return;
        double target=now-start;
        while(t+dt<=target){
            t+=dt;
            if(waves.Count>0)PowerStep();
            foreach(var p in players)Move(p,t+start);
            // Resolve sub-tick crossings before rounding times for display.
            if(players.Any(d=>d.finish>0&&d.place==0))
                foreach(var p in players.Where(d=>d.finish>0&&d.place==0).OrderBy(d=>d.finish).ThenBy(d=>d.id)){
                    podium.Add(p);p.place=podium.Count;
                }
            for(int pass=0;pass<2;pass++)
            for(int i=0;i<players.Count;i++)for(int j=i+1;j<players.Count;j++)Contact(players[i],players[j]);
        }
    }
    public object Request(string key,string action,string name,int color,int keys){
        lock(players){
            double now=timer.Elapsed.TotalSeconds;
            Advance(now);
            Driver p=players.Find(d=>d.key==key);
            if(action=="leave"){if(p!=null)players.Remove(p);return new {ok=true};}
            if(p==null){
                if(action!="join")return new {error="A conexão com a sala expirou. Entre novamente."};
                if(start>=0)return new {error="Corrida em andamento. Aguarde a próxima largada."};
                if(players.Count>=Capacity)return new {error="Sala cheia. Os "+Capacity+" lugares já estão ocupados."};
                name=Regex.Replace(name??"",@"[^\p{L}\p{N} _.-]","").Trim();
                if(name.Length==0||name.Length>16)return new {error="Escolha um nome com até 16 letras ou números."};
                if(players.Any(d=>String.Equals(d.name,name,StringComparison.OrdinalIgnoreCase)))return new {error="Esse nome já está em uso. Escolha outro."};
                if(color<0||color>=Capacity)color=0;
                while(players.Any(d=>d.color==color))color=(color+1)%Capacity;
                p=new Driver{key=key,id=++id,name=name,color=color};players.Add(p);
            }
            p.last=now;p.keys=keys&31;
            string warning=(action=="ahead"||action=="behind")?UsePower(p,action=="ahead"?1:-1):"";
            if(action=="start"&&players[0]==p&&players.Count>=2&&start<0){
                start=now+3.3;t=0;round++;cooldown.Clear();podium.Clear();waves.Clear();walk=new double[5];falls=new object[5];Relocate();
                int count=players.Count;
                int[] rows=count<=4?new[]{count}:count<=8?new[]{(count+1)/2,count/2}:new[]{3,count-6,3};
                double[][] grid={null,null,new double[]{-1.45,1.45},new double[]{0,-2.75,2.75},new double[]{-1.16,1.16,-3.48,3.48}};
                for(int i=0;i<players.Count;i++){
                    int slot=(i+(round-1)*(count-rows[0]))%count,row=0;
                    while(slot>=rows[row]){slot-=rows[row];row++;}
                    double lane=grid[rows[row]][slot];
                    Driver old=players[i];players[i]=new Driver{key=old.key,id=old.id,name=old.name,color=old.color,last=old.last,x=lane,s=6.5*(rows.Length-row-1)};
                }
                p=players[0];
            }
            bool complete=start>=0&&players.All(d=>d.finish>0);
            if(action=="reset"&&players[0]==p&&complete){start=-1;complete=false;podium.Clear();}
            return new {me=p.id,host=players[0].id,round,complete,racing=start>=0,time=start<0?0:now-start,crossing,walk,falls,gates,warning,waves=waves.Select(w=>new {w.serial,w.from,w.to,w.at,w.arrive,w.z,w.l,w.kind,w.hit}).ToArray(),players=players.Union(podium).Select(d=>d.Snapshot()).ToArray()};
        }
    }
}


