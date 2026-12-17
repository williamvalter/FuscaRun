from pathlib import Path
import base64,json,os,re
os.chdir(Path(__file__).resolve().parent)
def read(f):return (Path(f) if Path(f).exists() else Path('../'+f)).read_text(encoding='utf-8-sig')
def b64(f):return base64.b64encode(Path('../'+f).read_bytes()).decode('ascii')
files='bark.jpg branches.png ridge.png weeds.png patina.png asphalt_02_n.jpg rock_face_n.jpg aerial_grass_rock_n.jpg asphalt_02.jpg aerial_grass_rock.jpg rock_face.jpg rocky_terrain_02.jpg'.split()
code='\n'.join(read(k+'.js') for k in ('road','beetle','forest','cattle','impact','weather','extras','scene','tunnel','motor','logic','damage','network','ride','valley','stormfx','powers','mobile','invite','events'))
sites=[list(map(int,group.split(','))) for group in re.findall(r'new\[\]\{([0-9,]+)\}',read('Race.cs').split('static readonly int[][] sites=')[1].split('};')[0])]
assert len(sites)==5 and all(len(row)==6 for row in sites)
code=code.replace('!!sites!!',json.dumps(sites))
data={file.split('.')[0]:'data:image/'+('png' if file.endswith('.png')else 'jpeg')+';base64,'+b64(file) for file in files}
license=read('qrcode-license.txt')+'\n'+read('three-license.txt')+'\n'+read('fontlicense.txt')
page=read('serra.html').replace('!!code!!',code).replace('!!license!!',license).replace('!!three!!',read('three.min.js')+'\n;'+read('qrcode.js')).replace('!!assets!!',json.dumps(data))
for i in ['title.woff2','text.woff2']:page=page.replace('!!'+i+'!!',b64(i))
page=page.replace('!!art!!',read('prompts.txt').split('</p><p>')[0]+'</p><p>'+read('art.txt'))
page=page.replace('</style>',read('online.css')+read('mobile.css')+'</style>')
Path('../../outputs/FuscaRun.html').write_text(page,encoding='utf-8')
print(len(page))









