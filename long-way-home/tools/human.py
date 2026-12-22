"""Builds people from the CC0 MakeHuman data (as packaged in the ara3d-data npm package) and writes GLB files.
Only data files are read; none of that package's code is run."""
import gzip,json,struct,io,os,re,numpy as np
from PIL import Image
D=os.environ.get('MHDATA','/tmp/claude-0/s/894570478329/scratchpad/mh/p_ara3d-data/package/assets/')
TY={'Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1','Float32Array':'<f4'}
def pack(f):
    b=open(D+f,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
    n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; o+=(-o)%4
    a={x['name']:np.frombuffer(b,TY[x['type']],x['length'],o+x['offset']) for x in h['arrays']}
    return h['meta'],a
BM,BA=pack('base.pack'); TM,TA=pack('targets.pack'); CAT=json.load(open(D+'catalog.json'))
BASE=BA['positions'].reshape(-1,3).astype(np.float64); FV=BA['faceVerts'].reshape(-1,4); FU=BA['faceUVs'].reshape(-1,4); UV=BA['uvs'].reshape(-1,2)
def tdelta(name):
    o,n,s=TM['targets'][name]; ix=np.cumsum(TA['idx'][o:o+n],dtype=np.uint16).astype(int); d=np.zeros_like(BASE)
    for k,c in enumerate('xyz'):
        v=(TA[c+'lo'][o:o+n].astype(np.uint16)|(TA[c+'hi'][o:o+n].astype(np.uint16)<<8)); v=np.cumsum(v,dtype=np.uint16).astype(np.int16)
        d[ix,k]=v*s
    return d
def body(p):
    g='male' if p['male'] else 'female'; P=BASE.copy(); mus=p.get('muscle',.5); wt=p.get('weight',.5); ht=p.get('height',.5); old=p.get('old',0)
    lv=lambda v,n:{f'min{n}':max(0,1-2*v),f'average{n}':1-abs(2*v-1),f'max{n}':max(0,2*v-1)}
    ages={'young':1-old,'old':old}; W={}
    def add(n,w):
        if w>1e-4 and n in TM['targets']: W[n]=W.get(n,0)+w
    for r,rw in p.get('race',{'caucasian':1}).items():
        for a,aw in ages.items(): add(f'macrodetails/{r}-{g}-{a}',rw*aw)
    for a,aw in ages.items():
        for m,mw in lv(mus,'muscle').items():
            for w,ww in lv(wt,'weight').items():
                k=aw*mw*ww; add(f'macrodetails/universal-{g}-{a}-{m}-{w}',k)
                add(f'macrodetails/height/{g}-{a}-{m}-{w}-'+('maxheight' if ht>.5 else 'minheight'),k*abs(2*ht-1))
                add(f'macrodetails/proportions/{g}-{a}-{m}-{w}-idealproportions',k*p.get('ideal',.5))
                if g=='female':
                    add(f'breast/female-{a}-{m}-{w}-averagecup-averagefirmness',k)
    for n,w in p.get('mods',{}).items():
        assert n in TM['targets'],n; add(n,w)
    for n,w in W.items(): P+=tdelta(n)*w
    return P
def proxy(f):
    m,a=pack(f); return m,{k:v for k,v in a.items()}
def fit(m,a,P):
    r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3); s=np.array([abs(P[q[0],i]-P[q[1],i])/q[2] if q else 1 for i,q in enumerate(m['scale'])])
    return (P[r]*w[:,:,None]).sum(1)+o*s
def pdelta(a,d): r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); return (d[r]*w[:,:,None]).sum(1)
def quads(a):
    fs=a['faceSizes']; o=0; T=[];U=[]; fv=a['faceVerts'];fu=a['faceUVs']
    st=4 if len(fv)==4*len(fs) else None
    for n in map(int,fs):
        v=fv[o:o+n];u=fu[o:o+n]; T.append((v[0],v[1],v[2]));U.append((u[0],u[1],u[2]))
        if n==4 and v[3]!=v[0]: T.append((v[0],v[2],v[3]));U.append((u[0],u[2],u[3]))
        o+=st or n
    return np.array(T),np.array(U)
def bodytris(keep=None):
    F=FV if keep is None else FV[keep]; U=FU if keep is None else FU[keep]
    return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]),np.concatenate([U[:,[0,1,2]],U[:,[0,2,3]]])
def normals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def split(T,U,nv,uvs):
    key=T.astype(np.int64).ravel()*10000000+U.ravel(); u,inv=np.unique(key,return_inverse=True)
    return u//10000000,uvs[u%10000000],inv.reshape(-1,3)
# ---- skeleton: keep the bones that move, fold the rest into their parents
BN=[b['name'] for b in BM['bones']]; BP={b['name']:b['parent'] for b in BM['bones']}
KEEP=re.compile(r'^(root|spine0[1-5]|neck0[13]|head|clavicle\.[LR]|upperarm01\.[LR]|lowerarm01\.[LR]|wrist\.[LR]|finger[1-5]-[1-3]\.[LR]|upperleg01\.[LR]|lowerleg01\.[LR]|foot\.[LR]|toe1-1\.[LR])$')
def anc(b):
    while b and not KEEP.match(b): b='head' if re.match(r'(jaw|eye|tongue|special|orb|levator|risor|ocul|temporal|oris)',b) else ('foot.'+b[-1] if b.startswith('toe') and b!='toe1-1.'+b[-1] else BP[b])
    return b or 'root'
BONES=[b for b in BN if KEEP.match(b)]; BI={b:i for i,b in enumerate(BONES)}; MAP=np.array([BI[anc(b)] for b in BN])
nb=len(BONES); SW=np.zeros((len(BASE),nb)); 
for v in range(len(BA['wOff'])-1):
    for k in range(BA['wOff'][v],BA['wOff'][v+1]): SW[v,MAP[BA['wBone'][k]]]+=BA['wVal'][k]
SW/=np.maximum(SW.sum(1,keepdims=True),1e-9)
def joint(P,b,e='head'): return P[BM['joints'][next(x for x in BM['bones'] if x['name']==b)[e]]].mean(0)
def top4(w):
    ix=np.argsort(-w,1)[:,:4]; v=np.take_along_axis(w,ix,1); v/=np.maximum(v.sum(1,keepdims=True),1e-9); return ix.astype(np.uint8),v
if __name__=='__main__':
    print(len(BONES),BONES); print({k:[x['id'] for x in CAT[k]] for k in ('outfits','hair','shoes','eyebrows')})
    for m in (0,1):
        for h in (0,.5,1):
            P=body({'male':m,'height':h}); v=np.unique(FV); print(m,h,(P[v,1].max()-P[v,1].min())/10)
    print([t for t in TM['targets'] if t.split('/')[0] in('nose','mouth','chin','cheek','head','eyes','eyebrows','forehead')])
