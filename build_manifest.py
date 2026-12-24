# python3 build_manifest.py "ghi chú" -> cập nhật manifest.json theo content/version.json
import hashlib,json,os,sys
v=json.load(open('content/version.json'))['version'];f={}
for d,_,n in os.walk('content'):
    for x in n:
        p=os.path.join(d,x);r=os.path.relpath(p,'content').replace(os.sep,'/')
        if r!='version.json':b=open(p,'rb').read();f[r]={'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)}
json.dump({'app':'cubelive','version':v,'notes':sys.argv[1] if len(sys.argv)>1 else '','repo':'koddrawer/cube-live-updates','branch':'main','minShell':'1.0.0','minAndroid':'1.4.0','files':dict(sorted(f.items()))},open('manifest.json','w'),ensure_ascii=False,indent=1)
