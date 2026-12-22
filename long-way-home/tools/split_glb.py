"""people/*.glb -> people/<name>.json (shapes) + people/<name>_N.jpg/webp (textures), which every visitor can load."""
import sys,json,struct,base64,glob,os,numpy as np
for f in sorted(glob.glob(sys.argv[1]+'/*.glb')):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=28+n; nm=f[:-4]; out=bytearray(); vs=j['bufferViews']; imv={i['bufferView'] for i in j['images']}; names=[]
    for k,i in enumerate(j['images']):
        v=vs[i['bufferView']]; e='webp' if 'webp' in i['mimeType'] else 'jpg'; g=f'{nm}_{k}.{e}'; open(g,'wb').write(b[o+v['byteOffset']:o+v['byteOffset']+v['byteLength']]); names.append(os.path.basename(g))
    morph={t[x] for m in j['meshes'] for p in m['primitives'] for t in p.get('targets',[]) for x in t}; norm={p['attributes']['NORMAL'] for m in j['meshes'] for p in m['primitives']}; A=[]
    for q,a in enumerate(j['accessors']):
        v=vs[a['bufferView']]; d=b[o+v['byteOffset']:o+v['byteOffset']+v['byteLength']]; r={'c':a['componentType'],'t':a['type'],'n':a['count'],'z':int(a.get('normalized',False))}
        if (q in morph or q in norm) and a['componentType']==5126:
            x=np.frombuffer(d,'<f4'); s=float(np.abs(x).max()) or 1; T=(np.int8,127) if q in norm else (np.int16,32767); d=np.round(x/s*T[1]).astype(T[0]).tobytes(); r['c']=5120 if q in norm else 5122; r['s']=s/T[1]
        while len(out)%4: out.append(0)
        r['o']=len(out); r['l']=len(d); out+=d; A.append(r)
    J={'x':j['extras'],'nodes':j['nodes'],'skins':j['skins'],'materials':j['materials'],'textures':[t['source'] for t in j['textures']],'images':names,'meshes':j['meshes'],'acc':A,'bin':base64.b64encode(bytes(out)).decode()}
    json.dump(J,open(nm+'.json','w'),separators=(',',':')); print(os.path.basename(nm),os.path.getsize(nm+'.json')//1024,'KB +',sum(os.path.getsize(os.path.join(sys.argv[1],x)) for x in names)//1024,'KB'); os.remove(f)
