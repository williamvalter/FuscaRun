from pathlib import Path
import subprocess,sys,os,zipfile,shutil
os.chdir(Path(__file__).resolve().parent)
out=Path("outputs")
out.mkdir(exist_ok=True)
src=Path("src/fusca")
for file in ("pack.py","soloPack.py"):
    subprocess.run([sys.executable,src/file],check=True)
shutil.copyfile(out/"FuscaRun-Solo.html","docs/FuscaRun-Solo.html")
if os.name=="nt":
    csc=Path(os.environ["WINDIR"])/"Microsoft.NET/Framework64/v4.0.30319/csc.exe"
    subprocess.run([csc,"/nologo","/optimize+","/codepage:65001","/target:exe","/out:outputs/FuscaRun.exe","/r:System.Web.Extensions.dll","/resource:outputs/FuscaRun.html,game",src/"Race.cs",src/"Server.cs"],check=True)
    with zipfile.ZipFile("docs/FuscaRun-Rede.zip","w",zipfile.ZIP_DEFLATED) as z:
        z.write(out/"FuscaRun.exe","FuscaRun.exe")
        z.write(src/"LEIA-ME.txt","LEIA-ME.txt")
else:
    print("O ZIP da rede foi mantido. Para recompilá-lo, use Windows com .NET Framework 4.x.")
