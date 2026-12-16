from pathlib import Path
import os,re,base64,json
os.chdir(Path(__file__).resolve().parent)
def read(f):return (Path(f) if Path(f).exists() else Path('../'+f)).read_text(encoding='utf-8-sig')
def b64(f):return base64.b64encode(Path('../'+f).read_bytes()).decode('ascii')
def part(text,start,end):
 a=text.index(start)
 return text[a:text.index(end,a)]
def replace(text,a,b,new):return text.replace(part(text,a,b),new,1)

base=read('pack.py')
network=read('network.js')
render=network[network.index('// Bake fixed parts'):]
render=replace(render,'function estimate','function netUpdate','function estimate(d){return [d.s,d.x]}\n')
render=render.replace('function netUpdate','function readGrid').replace('r.time+clamp((performance.now()-n.stamp)/1000,0,.15)','r.time').replace('s=abs(a-s)>5?a:damp(s,a,52,dt);x=damp(x,b,51,dt);','s=a;x=b;').replace('o.s=abs(a-o.s)>5?a:damp(o.s,a,52,dt);o.x=damp(o.x,b,51,dt);','o.s=a;o.x=b;')
netcode=part(network,'let net=null','function initLan')+part(network,'function dropCar','function notifyLeave')+part(network,'function rowHTML','function lobby')+render
logic=replace(read('logic.js'),'function update(dt)','function drawTrack','')
logic=replace(logic,'if(net)netUpdate(dt);','if(active()){hud();audio()}','netUpdate(dt);')
ev=read('events.js')
ev=replace(ev,'function start(){','function menu(){','').replace("state='menu';reset();","unloadSolo();state='menu';reset();")
ev=replace(ev,'function endRace','let resumeState','')
ev=replace(ev,'function pause(){','function help()','')
ev=replace(ev,"screen('Contrarrelógio",'<ul><li>',"""screen('Corrida solo','COMO JOGAR',`<p>Vença Bia e Rafa na Serra do Poente, uma pista de 3,20 km inspirada em Santa Catarina. A ordem de chegada decide a classificação. O jogo salva seu melhor tempo por dificuldade neste navegador.</p>
 <ul><li><kbd>E</kbd> usar poder à frente &nbsp; <kbd>Q</kbd> usar poder atrás</li></ul>""")
ev=replace(ev,'<p>São cinco travessias','<details><summary>Créditos',"""<p>Passe pelos símbolos na pista. O <b>Pulso</b> reduz a velocidade do rival e o <b>Vórtice</b> faz o carro derrapar. Você pode atingir o rival mais próximo a até 180 m na direção escolhida.</p>
 <p>Desvie das vacas, freie antes das curvas e reduza a velocidade na chuva. Batidas danificam o Fusca e reduzem a potência. No celular, use a tela na horizontal.</p>
 """)
ev=replace(ev,"if(e.target.tagName==='INPUT'","if(e.altKey","")
ev=ev.replace('if(active()&&!net)pause()', 'if(active())pause()').replace('document.hidden&&active()&&!net','document.hidden&&active()')
ev=ev.replace('initLan();','initLevels();').replace('best=Number(localStorage.getItem(storeKey))||0;','').replace("const storeKey='fuscarun.record.v2';","")
ev=ev.replace("if((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'&&!active())return;","if((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'&&!active()&&!(k==='Enter'&&document.activeElement.closest('#levels,#colors')))return;")
powers=read('powers.js').replace('r.time+clamp((performance.now()-net.stamp)/1000,0,.11)','r.time')
game={'network':netcode,'events':ev,'logic':logic,'powers':powers,'cattle':replace(read('cattle.js'),'function livestock','function cattleFrame',''),'impact':replace(read('impact.js'),'function strike','function bodyMotion','')}
modules='road beetle forest cattle impact weather extras scene tunnel motor logic damage network ride valley stormfx powers soloSim soloUI events'.split()
code='\n'.join(game[k] if k in game else read(k+'.js') for k in modules)
page=read('serra.html').replace('FuscaRun — Edição Ferrugem','FuscaRun Solo — Serra do Poente').replace('Contrarrelógio','Corrida solo')
page=page.replace('<label>Ouro</label><b>1:25,000</b>','<label>Rivais</label><b>Bia e Rafa</b>')
page=page.replace('<div id="launch">','<div id="launch"><label id="levelLabel">Dificuldade</label><div id="levels" role="group" aria-labelledby="levelLabel"></div><div id="levelHint" aria-live="polite"></div>')
page=page.replace('<button class="soft" id="lan">Em rede</button>','').replace('id="start">Correr','id="start">Correr')
files=part(base,"files='","'.split()")[7:].split()
sites=[list(map(int,group.split(','))) for group in re.findall(r'new\[\]\{([0-9,]+)\}',read('Race.cs').split('static readonly int[][] sites=')[1].split('};')[0])]
assert len(sites)==5
code=code.replace('!!sites!!',json.dumps(sites))
# Base85 keeps the standalone HTML below the GitHub browser upload limit.
# Substitute the less-than sign so no texture can close the script element.
def embed(file):
 raw=Path('../'+file).read_bytes()
 packed=base64.b85encode(raw,pad=True).decode('ascii').replace('<',':')
 return [file.split('.')[0], 'png' if file.endswith('.png') else 'jpeg',len(raw),packed]
alphabet=''.join(base64.b85encode(i.to_bytes(4,'big')).decode('ascii')[-1] for i in range(85)).replace('<',':')
decode="""function unpackTextures(files){
 const result={}, digits=new Uint8Array(128);
 Array.from(!!alphabet!!).forEach((c,i)=>digits[c.charCodeAt(0)]=i);
 for(const [name,format,size,encoded] of files){
  const data=new Uint8Array(size);
  for(let i=0,j=0;i<encoded.length;){
   let n=0;
   for(let k=0;k<5;k++)n=n*85+digits[encoded.charCodeAt(i++)];
   data[j++]=n>>>24;data[j++]=n>>>16;data[j++]=n>>>8;data[j++]=n
  }
  let parts=[];
  for(let j=0;j<size;j+=16383)parts.push(btoa(String.fromCharCode(...data.subarray(j,j+16383))));
  result[name]='data:image/'+format+';base64,'+parts.join('')
 }
 return result
}
""".replace('!!alphabet!!',json.dumps(alphabet))
page=page.replace('const assets=!!assets!!;',decode+'const assets=unpackTextures(!!assets!!);')
data=[embed(f) for f in files]
license=read('three-license.txt')+'\n'+read('fontlicense.txt')
page=page.replace('!!code!!',code).replace('!!license!!',license).replace('!!three!!',read('three.min.js')).replace('!!assets!!',json.dumps(data))
for i in ['title.woff2','text.woff2']:page=page.replace('!!'+i+'!!',b64(i))
page=page.replace('!!art!!',read('prompts.txt').split('</p><p>')[0]+'</p><p>'+read('art.txt'))
page=page.replace('</style>',read('online.css')+read('solo.css')+'</style>')
assert '!!art!!' not in page and "fetch('sync'" not in page
Path('../../outputs/FuscaRun-Solo.html').write_text(page,encoding='utf-8')
print(len(page))
