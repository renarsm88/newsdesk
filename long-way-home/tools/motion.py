"""Reads the CMU motion-capture clips out of the ara3d package (as text, nothing is run) -> motion.json
Data from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217. Free to use, not to be resold on its own."""
import re,sys,json,base64,numpy as np
s=open(sys.argv[1]).read(); s=s[s.index('const wm={walk:'):]
B=['Hips','Spine','Spine1','Spine2','Neck','Head']+[a+b for a in('Left','Right') for b in('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot')]
def mul(a,b):
    x,y,z,w=np.moveaxis(a,-1,0); X,Y,Z,W=np.moveaxis(b,-1,0)
    return np.stack([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z],-1)
out={'bones':B,'dir':None,'clips':{}}
num=lambda t:[float(x) for x in t.split(',')]
for c in('walk','model_walk','walk_slouch','run'):
    i=s.index((',' if c!='walk' else '{')+c+':{duration'); t=s[i:i+60000]; bn=re.search(r'bones:\[(.*?)\]',t)[1].replace('`','').split(','); fr=int(re.search(r'frames:(\d+)',t)[1]); rot=np.frombuffer(base64.b64decode(re.search(r'rot:`(.*?)`',t)[1]),'<i2').reshape(fr,len(bn),4).astype(float); rot/=np.linalg.norm(rot,axis=-1,keepdims=True); hips=np.frombuffer(base64.b64decode(re.search(r'hips:`(.*?)`',t)[1]),'<i2').reshape(-1,3)/1e4
    di={k:num(v) for k,v in re.findall(r'(\w+):\[([^\]]*)\]',re.search(r'dir:\{(.*?)\}',t)[1])}; bi={k:num(v) for k,v in re.findall(r'(\w+):\[([^\]]*)\]',re.search(r'bias:\{(.*?)\}',t)[1])}
    R=np.zeros((fr,len(B),4)); 
    for k,b in enumerate(B): r=rot[:,bn.index(b)]; R[:,k]=mul(r,np.broadcast_to(np.array(bi[b])/np.linalg.norm(bi[b]),r.shape)) if b in bi else r
    for f in range(1,fr): R[f]*=np.where((R[f]*R[f-1]).sum(-1,keepdims=True)<0,-1,1)
    out['dir']=di; out['clips'][c]={'d':float(re.search(r'duration:([\d.]+)',t)[1]),'n':fr,'travel':num(re.search(r'travel:\[(.*?)\]',t)[1])[2],'q':base64.b64encode(np.round(R*32767).astype('<i2').tobytes()).decode(),'h':[[round(float(x),4) for x in h] for h in hips]}
    print(c,fr,len(bn),'hips',hips.min(0),hips.max(0))
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
