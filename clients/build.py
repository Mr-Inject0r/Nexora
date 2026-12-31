# SPDX-License-Identifier: GPL-3.0-only
from pathlib import Path
import hashlib,json,os,subprocess,sys,zipfile,shutil
root=Path(__file__).resolve().parent
os.chdir(root)
out=root/'dist'
work=root/'build'
out.mkdir(exist_ok=True)
work.mkdir(exist_ok=True)
def run(*args):
    subprocess.run([str(a) for a in args],check=True)
def checked(path, digest):
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==digest
    return zipfile.ZipFile(path)
web=work/'web'
with zipfile.ZipFile('../Nexora-web.zip') as z:
    assert json.loads(z.read('config.json'))['brand']=='Nexora'
    zfiles=z.namelist()
    z.extractall(web)
if 'windows' in sys.argv:
    from PIL import Image
    Image.open(web/'vector-icons/512.png').save(work/'app.ico',sizes=[(n,n) for n in (16,32,48,64,128,256)])
    compiler=Path('C:/Program Files/dotnet/sdk/9.0.300/Roslyn/bincore/csc.dll')
    net=Path('C:/Program Files (x86)/Reference Assemblies/Microsoft/Framework/.NETFramework/v4.8.1')
    with checked('webview2.nupkg','70bd381c5d67f97a6a80294001cde125ab5b24b6d36098ad901d8e15efd752d0') as sdk:
        libs=['Microsoft.Web.WebView2.'+n+'.dll' for n in ['Core','WinForms']]
        for lib in libs:
            (work/lib).write_bytes(sdk.read('lib/net462/'+lib))
        for arch in ['x64','arm64','x86']:
            exe=work/'Nexora.exe'
            refs=[net/(n+'.dll') for n in ['mscorlib','System','System.Core','System.Drawing','System.Windows.Forms','System.Web']]+[work/n for n in libs]
            args=['dotnet',compiler,'/nologo','/nostdlib','/target:winexe','/optimize+','/platform:'+arch,'/win32icon:build/app.ico','/deterministic+','Desktop.cs']+['/reference:'+str(n) for n in refs]
            run(*args,'/out:'+str(exe))
            loader=sdk.read('build/native/'+arch+'/WebView2Loader.dll')
            if arch=='x64':
                (work/'WebView2Loader.dll').write_bytes(loader)
                run(*args,'/define:QA','/out:build/Smoke.exe')
            with zipfile.ZipFile(out/f'Nexora-win-{arch}.zip','w',8,compresslevel=3) as z:
                for f in libs+[exe.name]:
                    z.write(work/f,f)
                z.writestr('WebView2Loader.dll',loader)
                z.writestr('WebView2-LICENSE.txt',sdk.read('LICENSE.txt'))
                for f in (web/name for name in zfiles):
                    if f.is_file(): z.write(f,f.relative_to(work))
            print('built',arch,flush=True)
if 'android' in sys.argv:
    sdk=Path(os.environ.get('ANDROID_HOME',Path.home()/'AppData/Local/Android/Sdk'))
    bt=sdk/'build-tools/36.0.0'
    jar=sdk/'platforms/android-36/android.jar'
    classes=work/'classes'
    classes.mkdir(exist_ok=True)
    run('javac','-encoding','UTF-8','--release','8','-classpath',jar,'-d',classes,'MainActivity.java')
    run(bt/'d8.bat','--lib',jar,'--min-api',26,'--output',work,*classes.rglob('*.class'))
    icon=work/'res/drawable-xxxhdpi/icon.png'
    icon.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(web/'vector-icons/192.png',icon)
    run(bt/'aapt2.exe','compile','--dir',work/'res','-o',work/'res.zip')
    apk=work/'base.apk'
    run(bt/'aapt2.exe','link','-I',jar,'--manifest','AndroidManifest.xml','-o',apk,work/'res.zip')
    with zipfile.ZipFile(apk,'a',8,compresslevel=4) as z:
        z.write(work/'classes.dex','classes.dex')
        for f in (web/name for name in zfiles):
            if f.is_file(): z.write(f,'assets/'+f.relative_to(web).as_posix())
    aligned=work/'aligned.apk'
    run(bt/'zipalign.exe','-f','4',apk,aligned)
    target=out/'Nexora-android-universal.apk'
    key=Path.home()/'.android/debug.keystore'
    run(bt/'apksigner.bat','sign','--ks',key,'--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--key-pass','pass:android','--out',target,aligned)
    run(bt/'apksigner.bat','verify','--verbose',target)
    run(bt/'aapt2.exe','dump','badging',target)
run(sys.executable,'verify.py',*sys.argv[1:])
