"""Usage: python build_people.py OUTDIR [name ...]   -> people/<name>.glb"""
import sys,colorsys
from human import *
from scipy.spatial import cKDTree
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
SHAPES={ # what each face shape is made of (MakeHuman expression units)
 'open':{'mouth-open':1.0},'wide':{'mouth-corner-puller':.45,'mouth-parling':.75},'round':{'mouth-pursing':.75,'mouth-protusion':.55},'press':{'mouth-compression':1.0},
 'fv':{'mouth-elevation':.55,'mouth-parling':.35},'smile':{'mouth-corner-puller':.8},'blinkL':{'eye-left-closure':1.0},'blinkR':{'eye-right-closure':1.0},
 'brows':{'eyebrows-left-up':.7,'eyebrows-right-up':.7,'eyebrows-left-inner-up':.6,'eyebrows-right-inner-up':.6},'fear':{'eye-left-opened-up':1.0,'eye-right-opened-up':1.0,'eyebrows-left-inner-up':1.0,'eyebrows-right-inner-up':1.0,'mouth-depression':.4}}
def cat(kind,i): return next(x for x in CAT[kind] if x['id']==i)
def tex(name): return Image.open(D+'textures/'+name)
def hexc(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def dye(im,color,mask=None,gain=1.15):
    a=np.asarray(im.convert('RGB'),float); l=a@[.299,.587,.114]; m=np.ones(l.shape,bool) if mask is None else mask; ref=np.median(l[m]) if m.any() else 128
    k=np.clip((l/ref-1)*.55+1,.35,1.5)[...,None]; out=np.clip(k*hexc(color),0,255); r=a.copy(); r[m]=out[m]; return Image.fromarray(r.astype(np.uint8))
def outfit_tex(p):
    o=cat('outfits',p['outfit']); im=tex(o['material']['diffuse']).convert('RGB'); a=np.asarray(im).astype(float); H,W=a.shape[:2]; yy,xx=np.mgrid[0:H,0:W]/H
    if p.get('raw'): return im,o['material'].get('normal')
    n=p['outfit']
    if n in('female_casualsuit01','female_sportsuit01'): top=(yy<.425)|((xx>.71)&(yy<.9)); leg=~top
    elif n=='male_casualsuit06': top=yy<.42; leg=~top
    elif n=='male_casualsuit04': top=(yy<.385)|(xx>.86); leg=~top
    elif n=='male_casualsuit03': leg=(yy<.6)&(xx>.02)&(xx<.82)&(a[...,2]>a[...,0]+8); leg=(yy<.6)&(xx<.8)&(xx>.05)|False; top=~leg
    else: top=np.ones((H,W),bool); leg=~top
    # flatten prints: keep only gentle cloth shading
    from PIL import ImageFilter
    g=a@[.299,.587,.114]; sh=np.asarray(Image.fromarray(np.clip(g,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)),float); med=np.median(sh[top]); big=np.asarray(Image.fromarray(np.where(top,np.clip(g,0,255),med).astype(np.uint8)).filter(ImageFilter.GaussianBlur(46)),float); dev=np.clip((big-np.median(big[top]))/255,-.08,.08); fab=np.random.default_rng(3).normal(0,1,(H,W))
    kind=p.get('weave','cotton'); 
    if kind=='waffle': w=np.maximum(np.cos(xx*H*.52),np.cos(yy*H*.52)); fab=w*2.2
    elif kind=='gauze': fab=np.sin(xx*H*.9+np.sin(yy*30)*2)*1.6+fab*.4
    else: fab=np.sin(xx*H*1.6)*np.sin(yy*H*1.6)*1.4+fab*.5
    c=hexc(p['top']); r=a.copy(); r[top]=np.clip(c*(1+dev*1.3+fab*.017)[...,None],0,255)[top]
    if p.get('legs'): r2=np.asarray(dye(im,p['legs'],leg),float); r[leg]=r2[leg]
    return Image.fromarray(r.astype(np.uint8)),o['material'].get('normal')
def skin_tex(p):
    im=tex(cat('skins',p['skin'])['material']['diffuse']).convert('RGB'); a=np.asarray(im,float); H=a.shape[0]
    if p.get('tone'): a=np.clip(a*np.array(p['tone']),0,255)
    # tint the scalp print to the hair colour
    yy,xx=np.mgrid[0:H,0:H]/H; sc=(xx>.63)&(yy>.18)&(yy<.86); l=a@[.299,.587,.114]; d=np.clip((185-l)/110,0,1)*sc*np.clip((.86-xx)/.06,0,1); hc=hexc(p['hairc'])*.8; a=a*(1-d[...,None]*.85)+hc*d[...,None]*.85
    if p.get('stubble'):
        P=p['_P']; v=np.unique(FV); eye=p['_eye']; m=np.zeros((H,H),np.float32); T,U=bodytris(); c=P[T].mean(1)/10; rel=c-eye; hd=(SW[T][:,:,BI['head']].mean(1)>.5); N=normals(P,T)[T].mean(1)
        lipy=p['_lip'][1]; jaw=hd&(rel[:,1]<lipy+.012)&(rel[:,2]>-.07)&(N[:,2]>-.35)&(rel[:,1]>-.125); 
        from PIL import ImageDraw,ImageFilter
        M=Image.new('L',(H,H),0); dr=ImageDraw.Draw(M)
        for t,r,ok in zip(U,rel,jaw):
            if not ok: continue
            q=UV[t]; dl=np.hypot(r[0]/.026,(r[1]-lipy)/.0115)
            if dl<1: continue
            s=np.clip((lipy+.02-r[1]-abs(r[0])*.05)/.03,0,1) if abs(r[0])>.03 else 1
            dr.polygon([(x*H,(1-y)*H) for x,y in q],fill=int(255*s))
        M=np.asarray(M.filter(ImageFilter.GaussianBlur(9)),float)/255; rs=np.random.default_rng(5); n=rs.random((H,H)); n=np.asarray(Image.fromarray((n*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)),float)/255; hair=np.clip((n-.5)*7,0,1); k=(M*(.16+.5*hair)*p['stubble'])[...,None]; k=np.clip(k,0,.92); a=a*(1-k)+hexc(p.get('beardc',p['hairc']))*k
    mm=((xx>.72)&(yy>.855)&(yy<.985)&(xx<.97))|((xx<.17)&(yy>.34)&(yy<.47)); a[mm]*=np.array([.5,.36,.36])
    if p.get('lips'):
        lc=hexc(p['lips']); red=np.clip((a[...,0]-a[...,1]-52)/40,0,1)*((xx>.84)&(xx<.94)&(yy>.42)&(yy<.6)); l=a@[.299,.587,.114]; a=a*(1-red[...,None]*.7)+np.clip(lc*(l/150)[...,None],0,255)*red[...,None]*.7
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
class GLB:
    def __init__(s): s.b=bytearray(); s.v=[]; s.a=[]; s.im=[]; s.tx=[]; s.mt=[]; s.me=[]; s.nd=[]
    def view(s,d,t=None):
        while len(s.b)%4: s.b.append(0)
        s.v.append({'buffer':0,'byteOffset':len(s.b),'byteLength':len(d),**({'target':t} if t else {})}); s.b+=d; return len(s.v)-1
    def acc(s,x,ty,norm=False,t=34962):
        x=np.asarray(x); c={'float32':5126,'uint8':5121,'uint16':5123,'uint32':5125,'int16':5122,'int8':5120}[x.dtype.name]
        if x.dtype==np.int16 and ty=='VEC3': x=np.c_[x,np.zeros(len(x),np.int16)]; 
        q={'bufferView':s.view(x.tobytes(),t),'componentType':c,'count':len(x) if ty!='SCALAR' else x.size,'type':ty}
        if x.shape[-1]==4 and ty=='VEC3': s.v[-1]['byteStride']=8
        if norm:q['normalized']=True
        if ty=='VEC3' and x.dtype==np.float32:q['min']=x.min(0).tolist();q['max']=x.max(0).tolist()
        s.a.append(q); return len(s.a)-1
    def image(s,im,size,q=86,png=False):
        im=im.resize((size,size),Image.LANCZOS) if im.size[0]!=size else im; f=io.BytesIO()
        if png: im.save(f,'WEBP',quality=88)
        else: im.convert('RGB').save(f,'JPEG',quality=q)
        s.im.append({'bufferView':s.view(f.getvalue()),'mimeType':'image/webp' if png else 'image/jpeg'}); s.tx.append({'source':len(s.im)-1,'sampler':0}); return len(s.tx)-1
    def write(s,f,extras,skin):
        j={'asset':{'version':'2.0','generator':'the long way home, from CC0 MakeHuman data'},'scene':0,'scenes':[{'nodes':[len(s.nd)-1]}],'nodes':s.nd,'meshes':s.me,'accessors':s.a,'bufferViews':s.v,'materials':s.mt,'textures':s.tx,'images':s.im,'samplers':[{'wrapS':10497,'wrapT':10497}],'skins':[skin],'buffers':[{'byteLength':len(s.b)}],'extras':extras}
        while len(s.b)%4:s.b.append(0)
        j['buffers'][0]['byteLength']=len(s.b); t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(t)+len(s.b))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(s.b),0x4E4942)+bytes(s.b))
def outside(X,Q,N,m,k=5):
    """Pushes X out so it stays at least m beyond the surface points Q with normals N."""
    d,i=cKDTree(Q).query(X,k); w=1/(d+.05); w/=w.sum(1,keepdims=True); n=(N[i]*w[...,None]).sum(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); h=((X[:,None]-Q[i])*N[i]*w[...,None]).sum((1,2)); near=d[:,0]<1.2
    return X+n*np.clip(m-h,0,1.2)[:,None]*near[:,None]
def loops(T):
    e={}
    for t in T:
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): e[(a,b)]=e.get((a,b),0)+1
    nx={a:b for (a,b) in e if (b,a) not in e}; out=[]; seen=set()
    for s0 in list(nx):
        if s0 in seen: continue
        l=[s0];seen.add(s0);c=nx[s0]
        while c!=s0 and c in nx and c not in seen: l.append(c);seen.add(c);c=nx[c]
        if len(l)>8: out.append(l)
    return out
def coat(P,color,SK=None):
    """A puffer jacket grown from the body surface: smoothed, pushed out, quilted, with fur at the openings."""
    J=lambda b,e='head':joint(P,b,e); v=np.unique(FV); arm=SW[:,[BI[x+s] for x in('upperarm01.','lowerarm01.') for s in'LR']].sum(1); hand=SW[:,[i for b,i in BI.items() if b.startswith(('wrist','finger'))]].sum(1); hipY=J('upperleg01.L')[1]; neckY=J('neck01')[1]
    torso=SW[:,[BI[b] for b in BI if b.startswith(('spine','clavicle','root'))]].sum(1); legs=SW[:,[BI['upperleg01.L'],BI['upperleg01.R']]].sum(1); shY=J('upperarm01.L')[1]
    ok=np.zeros(len(P),bool); wr={s:J('wrist.'+s) for s in'LR'}; el={s:J('lowerarm01.'+s) for s in'LR'}
    fwd=np.zeros(len(P)); 
    for s in 'LR': d=wr[s]-el[s]; t=((P-el[s])@d)/(d@d); mk=(np.sign(P[:,0])==np.sign(wr[s][0]))&(arm+hand>.5); fwd[mk]=t[mk]
    ok|=(arm+hand>.5)&(fwd<.93); ok|=(torso+arm+legs>.5)&(np.abs(P[:,0])<3.2)&(P[:,1]>hipY+.12)&(P[:,1]<neckY+.35)&(SW[:,BI['neck01']]+SW[:,BI['neck03']]+SW[:,BI['head']]<.6)&(hand<.2)
    F=FV[ok[FV].all(1)]; 
    # fill the crotch: work on a smoothed copy, subdivided once
    ids,inv=np.unique(F,return_inverse=True); F=inv.reshape(-1,4); X=P[ids].copy(); S=SW[ids].copy()
    ed={}; nV=len(X); XX=[X];SS=[S]; add=[]; addS=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in ed: ed[k]=nV+len(add); add.append((X[a]+X[b])/2); addS.append((S[a]+S[b])/2)
        return ed[k]
    Q=[]
    for q in F:
        m=[mid(q[i],q[(i+1)%4]) for i in range(4)]; c=nV+len(add); add.append(X[q].mean(0)); addS.append(S[q].mean(0))
        for i in range(4): Q.append((q[i],m[i],c,m[i-1]))
    X=np.r_[X,add]; S=np.r_[S,addS]; Q=np.array(Q); n=len(X)
    from scipy.sparse import coo_matrix
    e=np.r_[Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]; e=np.r_[e,e[:,::-1]]; A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); A.data[:]=1; deg=np.asarray(A.sum(1)); T=np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]]; N0=normals(X,T); X0=X.copy(); X=X+N0*.16
    ar0=np.clip((S[:,[BI[x+s] for x in('upperarm01.','lowerarm01.') for s in'LR']].sum(1)-.2)/.4,0,1)[:,None]; Y0=X.copy(); X1=X.copy(); X2=X.copy()
    for i in range(150):
        if i<24: X1=X1*.45+(A@X1/deg)*.55
        X2=X2*.45+(A@X2/deg)*.55
    X=X1*ar0+X2*(1-ar0)
    for _ in range(12): S=S*.5+(A@S/deg)*.5
    N=normals(X,T); armw=S[:,[BI[x+s] for x in('upperarm01.','lowerarm01.') for s in'LR']].sum(1); a=np.clip((armw-.35)/.4,0,1); tt=np.zeros(n); 
    for s in'LR':
        sh=J('upperarm01.'+s); mk=np.sign(X[:,0])==np.sign(sh[0]); L=np.linalg.norm(el[s]-sh); d1=(el[s]-sh)/L; d2=(wr[s]-el[s])/np.linalg.norm(wr[s]-el[s]); u1=(X-sh)@d1; u2=L+(X-el[s])@d2; tt[mk]=np.where(u1<L,u1,u2)[mk]
    qt=np.where(a>.5,tt*3.0,(X[:,1]-hipY)*2.35); puff=np.abs(np.sin(qt))**.55; rs=np.random.default_rng(2); wob=np.sin(X[:,0]*9+X[:,1]*4)*np.sin(X[:,2]*8-X[:,1]*7); th=(.20+.13*puff+.03*wob)*(1-.1*a)+.12*(1-a)
    if SK is not None:
        for _ in range(3): X=outside(X,SK[0],SK[1],.17); X=X*.6+(A@X/deg)*.4
        X=outside(X,SK[0],SK[1],.12); N=normals(X,T)
    lp=loops(T); edge=np.zeros(n); 
    for l in lp: edge[l]=1
    for _ in range(3): edge=np.maximum(edge,(A@edge)/deg[:,0]*.9)
    X=X+N*(th*(1-.35*np.clip(edge,0,1)))[:,None]
    V=[X];W=[S];C=[np.tile(hexc(color)/255,(n,1))*(.82+.2*puff)[:,None]];TT=[T]; off=n
    # hem: hang rows of cloth from the waist opening
    hem=max((l for l in lp if len(l)>20 and abs(X[l].mean(0)[0])<.6 and X[l].mean(0)[1]<shY-2),key=len); c=X[hem].copy(); K=len(hem); rows=20; pv=np.arange(K)+0; prev=np.array(hem); cen=c.mean(0); 
    for _ in range(30): c=(np.roll(c,1,0)+np.roll(c,-1,0)+2*c)/4
    f0=X[hem]; rad=c-cen; rad[:,1]=0; rl=np.linalg.norm(rad,axis=1,keepdims=True); rad/=rl; an=np.arctan2(rad[:,0],rad[:,2]); rx,rz=np.abs(c[:,0]-cen[0]).max(),np.abs(c[:,2]-cen[2]).max(); el_=1/np.sqrt((np.sin(an)/rx)**2+(np.cos(an)/rz)**2)
    for q in range(1,rows+1):
        t=q/rows; R_=(rl[:,0]*(1-min(1,t*2.5))+el_*min(1,t*2.5))*(1+.05*t)+.09*np.abs(np.sin(t*np.pi*2))**.55-.02*t; row=np.c_[cen[0]+rad[:,0]*R_,cen[1]-t*1.75+(f0[:,1]-cen[1])*(1-t),cen[2]+rad[:,2]*R_]
        if SK is not None: row=outside(row,SK[0],SK[1],.2)
        V.append(row); W.append(S[hem]*.6+.4*np.eye(nb)[BI['root']]); C.append(np.tile(hexc(color)/255,(K,1))*(.82+.2*abs(np.sin(t*np.pi*2))**.55)); cur=off+np.arange(K); TT.append(np.r_[np.c_[prev,cur,np.roll(prev,-1)],np.c_[np.roll(prev,-1),cur,np.roll(cur,-1)]]); prev=cur; off+=K
    HEM=(row,S[hem]*.6+.4*np.eye(nb)[BI['root']])
    furs=[]
    for l in lp:
        c=X[l]; SL=S[l]
        if l is hem: c,SL=HEM
        m=c.mean(0); K=len(l); 
        if K<20: continue
        c2=c.copy()
        for _ in range(8): c2=(np.roll(c2,1,0)+np.roll(c2,-1,0)+2*c2)/4
        top=m[1]>neckY-.6 and abs(m[0])<.5; R=.36 if top else .22 if abs(m[0])>2 else .24; tan=np.roll(c2,-1,0)-np.roll(c2,1,0); tan/=np.linalg.norm(tan,axis=1,keepdims=True); rad=c2-m; rad-=(rad*tan).sum(1,keepdims=True)*tan; rad/=np.linalg.norm(rad,axis=1,keepdims=True); b=np.cross(tan,rad); M=12; ring=[]
        base=c2-rad*(.12 if top else .1)+(np.array([0,.12,0]) if top else 0)
        for k in range(M):
            an=k/M*2*np.pi; ring.append(base+(rad*np.cos(an)+b*np.sin(an))*(R*(1+.16*rs.random((K,1)))))
        ring=np.array(ring); V.append(ring.reshape(-1,3)); W.append(np.tile(SL,(M,1))); C.append(np.tile([.93,.87,.76],(K*M,1))*(.86+.2*rs.random((K*M,1)))); t=[]
        for k in range(M):
            for i in range(K): p,q=off+k*K+i,off+k*K+(i+1)%K; r,s_=off+((k+1)%M)*K+i,off+((k+1)%M)*K+(i+1)%K; t+=[(p,r,q),(q,r,s_)]
        TT.append(np.array(t)); furs.append((off,off+K*M)); off+=K*M
    X=np.concatenate(V); return X,np.concatenate(TT),np.concatenate(W),np.concatenate(C)
def build(name,p):
    p=dict(p); lo,hi=0,1; tgt=p['cm']/100; v=np.unique(FV)
    for _ in range(16):
        p['height']=(lo+hi)/2; P=body(p); h=np.ptp(P[v,1])/10
        if h<tgt: lo=p['height']
        else: hi=p['height']
    P=body(p); y0=P[v,1].min(); P[:,1]-=y0; race='caucasian' if 'african' not in p.get('race',{}) or p['race']['african']<.5 else 'african'
    ds={k:sum(tdelta(f'expression/units/{race}/{u}')*w for u,w in d.items()) for k,d in SHAPES.items()}; keys=list(ds)
    em,ea=proxy(CAT['eyeMesh']); E=fit(em,ea,P); eye=E.mean(0)/10; p['_P']=P;p['_eye']=eye
    # lips: where the open shape splits
    d=ds['open'][:,1]; hd=SW[:,BI['head']]>.5; fr=[i for i in v if hd[i] and P[i,2]/10>eye[2]+.005 and abs(P[i,0])<.06 and P[i,1]/10<eye[1]-.04]; q=np.array([P[i]/10 for i in fr]); dd=np.array([d[i] for i in fr]); lowm=q[dd<dd.min()*.55]; lip=np.array([0,lowm[:,1].max(),lowm[:,2].max()]); p['_lip']=lip-eye
    # hide the body under clothes
    drop=set(); parts=[]
    G=GLB(); ts=p.get('ts',1024)
    def mat(t=None,color=(1,1,1),rough=.8,mode=None,nrm=None,ds_=False,vc=False,extra=None):
        m={'pbrMetallicRoughness':{'baseColorFactor':[*color,1],'metallicFactor':0,'roughnessFactor':rough}}
        if t is not None:m['pbrMetallicRoughness']['baseColorTexture']={'index':t}
        if nrm is not None:m['normalTexture']={'index':nrm}
        if mode:m['alphaMode']=mode
        if mode=='MASK':m['alphaCutoff']=.42
        if ds_:m['doubleSided']=True
        m['extras']=extra or {}; G.mt.append(m); return len(G.mt)-1
    prims={}
    def addp(node,X,T,U,uvs,W,material,morph=None,col=None,nrmT=None):
        if not len(T): return
        N=normals(X,T) if nrmT is None else nrmT
        if U is not None: vi,uv,I=split(T,U,len(X),uvs)
        else: vi=np.unique(T); inv=np.zeros(len(X),int); inv[vi]=np.arange(len(vi)); I=inv[T]; uv=None
        ix,w=top4(W[vi]); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1); at={'POSITION':G.acc((X[vi]/10).astype(np.float32),'VEC3'),'NORMAL':G.acc(N[vi].astype(np.float32),'VEC3'),'JOINTS_0':G.acc(ix,'VEC4'),'WEIGHTS_0':G.acc(wq.astype(np.uint8),'VEC4',True)}
        if uv is not None: at['TEXCOORD_0']=G.acc(np.c_[uv[:,0],1-uv[:,1]].astype(np.float32),'VEC2')
        if col is not None: c=np.clip(col[vi],0,1)**2.2; at['COLOR_0']=G.acc(c.astype(np.float32),'VEC3')
        pr={'attributes':at,'indices':G.acc(I.astype(np.uint32 if len(vi)>65535 else np.uint16).ravel(),'SCALAR',t=34963),'material':material}
        if morph: pr['targets']=[{'POSITION':G.acc((m[vi]/10).astype(np.float32),'VEC3'),**({'NORMAL':G.acc((normals(X+m,T)-N)[vi].astype(np.float32),'VEC3')} if node=='head' else {})} for m in morph]
        prims.setdefault(node,[]).append(pr)
    of=cat('outfits',p['outfit']); om,oa=proxy(of['file']); OX=fit(om,oa,P)
    if p.get('flare'):
        ow=np.maximum(pdelta(oa,SW),0)
        for sd in'LR':
            hp_,kn,an=joint(P,'upperleg01.'+sd),joint(P,'lowerleg01.'+sd),joint(P,'foot.'+sd); m=np.sign(OX[:,0])==np.sign(kn[0]); m&=OX[:,1]<hp_[1]-.6; y=OX[:,1]; ax=np.where((y>kn[1])[:,None],kn+(hp_-kn)*((y-kn[1])/(hp_[1]-kn[1]))[:,None],an+(kn-an)*((y-an[1])/(kn[1]-an[1]))[:,None]); ax[:,1]=y; t=np.clip((hp_[1]-.6-y)/(hp_[1]-.6-an[1]),0,1.05); k=1+p['flare']*t**.8; OX[m]=(ax+(OX-ax)*k[:,None]+np.c_[np.sin(y*2.1+OX[:,2]*3)*.03,y*0,np.cos(y*1.7)*.02]*t[:,None])[m]; low=m&(y<an[1]+.25); OX[low,1]-=.28*np.clip((an[1]+.25-y[low])/.5,0,1)
    drop|=set(oa['deleteVerts'].tolist()); sm,sa=proxy(cat('shoes',p['shoes'])['file']); drop|=set(sa['deleteVerts'].tolist())
    # skin that lies well under the clothes is never seen, so leave it out
    ot0,_=quads(oa); on0=normals(OX,ot0); ot_=cKDTree(OX); bl=np.unique(np.concatenate([np.array(l) for l in loops(ot0)])) if loops(ot0) else np.array([0]); bt_=cKDTree(OX[bl]); FN0=normals(P,bodytris()[0]); dd_,ii_=ot_.query(P,3); near_=dd_[:,0]<.45; out_=((OX[ii_]-P[:,None])*FN0[:,None]).sum(-1).max(1)>-.06; far_=bt_.query(P)[0]>.42; hid=near_&out_&far_&(SW[:,BI['head']]<.2)
    dm=np.zeros(len(P),bool); dm[list(drop)]=True; dm|=hid; lg=SW[:,[BI[b] for b in BI if b.startswith(('upperleg','lowerleg'))]].sum(1); dm|=(lg>.6)&(P[:,1]>.75); keep=~dm[FV].all(1); aff=np.max([np.abs(x).max(1) for x in ds.values()],0)>2e-3; face=aff[FV].any(1)|(SW[FV][:,:,BI['head']].mean(1)>.6)
    ft,_=bodytris(); FN=normals(P,ft); st=G.image(skin_tex(p),2048 if p.get('hero') else 1024,80 if p.get('extra') else 88); sk=mat(st,rough=.5,extra={'k':'skin'}); MO=[ds[k] for k in keys]
    T,U=bodytris(keep&face); 
    def fullmorph(T,U,node,m): addp(node,P,T,U,UV,SW,m,MO,nrmT=FN)
    # morph normals must come from the whole head
    fullmorph(T,U,'head',sk); wy=np.zeros(len(P))
    for sd in'LR': e_,w_=joint(P,'lowerarm01.'+sd),joint(P,'wrist.'+sd); mk=np.sign(P[:,0])==np.sign(w_[0]); wy[mk]=((P-e_)@(w_-e_)/((w_-e_)@(w_-e_)))[mk]
    armw=SW[:,[i for b,i in BI.items() if b.startswith(('upperarm','lowerarm','wrist','finger'))]].sum(1); cov=((armw>.5)&(wy<.86))|((armw<=.5)&(P[:,1]<joint(P,'neck01')[1]-.1)&(P[:,1]>joint(P,'upperleg01.L')[1]-.6)); cv=cov[FV].all(1)
    T,U=bodytris(keep&~face&~cv); addp('body',P,T,U,UV,SW,sk,nrmT=FN); T,U=bodytris(keep&~face&cv); addp('bodyU',P,T,U,UV,SW,sk,nrmT=FN)
    def prx(node,item,m,morph=False,X=None,W=None,lock=None):
        mm,a=proxy(item['file'] if isinstance(item,dict) else item); X=fit(mm,a,P) if X is None else X; T,U=quads(a); W=pdelta(a,SW) if W is None else W; W=np.maximum(W,0); W/=np.maximum(W.sum(1,keepdims=True),1e-9); addp(node,X,T,U,a['uvs'].reshape(-1,2),W,m,[pdelta(a,ds[k])*(lock[:,None] if lock is not None else 1) for k in keys] if morph else None)
    Whead=lambda n:np.eye(nb)[[BI['head']]*n]
    # eyes: two separate balls so they can look around
    T,U=quads(ea); ei=np.asarray(tex(cat('eyes',p['eyes'])['material']['diffuse']).convert('RGBA'))[...,3]; eu=ea['uvs'].reshape(-1,2)[U].mean(1); ok=ei[np.clip(((1-eu[:,1])*ei.shape[0]).astype(int),0,ei.shape[0]-1),np.clip((eu[:,0]*ei.shape[1]).astype(int),0,ei.shape[1]-1)]>128; T,U=T[ok],U[ok]; et=G.image(tex(cat('eyes',p['eyes'])['material']['diffuse']).convert('RGB'),512,92); em_=mat(et,rough=.08,extra={'k':'eye'}); ec={}
    for s,sg in(('L',1),('R',-1)):
        ks=np.sign(E[T[:,0],0])==sg; tt=T[ks]; vs=np.unique(tt); c=(E[vs].min(0)+E[vs].max(0))/2; ec[s]=(c/10).tolist(); addp('eye'+s,E-c,tt,U[ks],ea['uvs'].reshape(-1,2),Whead(len(E)),em_)
    def ptex(t,color=None,size=512,boost=1):
        im=tex(t).convert('RGBA')
        if color: a=np.asarray(im,float).copy(); l=a[...,:3]@[.299,.587,.114]; op=a[...,3]>60; ref=np.percentile(l[op],60) if op.any() else 100; a[...,:3]=np.clip(hexc(color)*np.clip(l/ref,.25,2.2)[...,None],0,255); a[...,3]=np.clip(a[...,3]*boost,0,255); im=Image.fromarray(a.astype(np.uint8),'RGBA')
        return G.image(im,size,png=True)
    b=cat('eyebrows',p['brows']); prx('brows',b,mat(ptex(b['material']['diffuse'],p['browc'],512,1.9),rough=.9,mode='BLEND',ds_=True,extra={'k':'brow'}),True)
    b=cat('eyelashes',p.get('lashes','eyelashes01')); prx('lashes',b,mat(ptex(b['material']['diffuse'],'#140c0a'),rough=.9,mode='BLEND',ds_=True,extra={'k':'brow'}),True)
    if not p.get('extra'): b=cat('teeth',p.get('teeth','teeth_base')); tm_,ta_=proxy(b['file']); tx_=fit(tm_,ta_,P); tc=tx_.mean(0); tx_=(tx_-tc)*[.93,.96,.95]+tc-[0,0,.03]; prx('teeth',b,mat(ptex(b['material']['diffuse']),rough=.25,ds_=True),True,X=tx_,lock=(tx_[:,1]<tc[1]-.02).astype(float)); prx('tongue',CAT['tongue'],mat(G.image(tex('tongue_tongue01.jpg'),256),rough=.4),True)
    if p.get('hair'):
        b=cat('hair',p['hair']); hx=None
        if p.get('hairlong'):
            hm_,ha=proxy(b['file']); hx=fit(hm_,ha,P); y1=joint(P,'head')[1]-.2; d_=np.clip(y1-hx[:,1],0,None); hx[:,1]-=d_*(p['hairlong']-1); sy=joint(P,'upperarm01.L')[1]; u_=np.clip((sy+1.0-hx[:,1])/1.4,0,1); fr=hx[:,2]>joint(P,'neck01')[2]+.1; hx[:,0]=np.where(fr,np.sign(hx[:,0])*np.maximum(np.abs(hx[:,0]),.55*u_+np.abs(hx[:,0])*(1-u_)),hx[:,0]); bv=np.unique(FV[(SW[FV][:,:,BI['head']].max(1)<.3)]); BQ=np.r_[P[bv],OX]; BN_=np.r_[FN[bv],normals(OX,quads(oa)[0])]
            for m_ in(.14,.12): hx=np.where((hx[:,1]<y1)[:,None],outside(hx,BQ,BN_,m_),hx)
        prx('hair',b,mat(ptex(b['material']['diffuse'],p['hairc'],512 if p.get('extra') else 1024 if not p.get('hero') else 2048),rough=.78 if p['male'] else .58,mode='MASK',ds_=True,extra={'k':'hair'}),X=hx)
    im,nm=outfit_tex(p); OW=np.maximum(pdelta(oa,SW),0); OW/=OW.sum(1,keepdims=True); hd_=SW[:,BI['head']]>.3; OT,OU=quads(oa); up=(OW[:,[i for b,i in BI.items() if b.startswith(('spine01','spine02','spine03','clavicle','upperarm','lowerarm'))]].sum(1)>.5)|(OX[:,1]>joint(P,'upperleg01.L')[1]+.9); uf=up[OT].any(1); omt=mat(G.image(im,2048 if p.get('hero') else 1024,88),rough=.92,nrm=G.image(tex(nm).convert('RGB'),1024,86) if nm else None,ds_=True,extra={'k':'cloth'}); ouv=oa['uvs'].reshape(-1,2); ON=normals(OX,OT); addp('outfitU',OX,OT[uf],OU[uf],ouv,OW,omt,nrmT=ON); addp('outfit',OX,OT[~uf],OU[~uf],ouv,OW,omt,nrmT=ON)
    s=cat('shoes',p['shoes']); si=tex(s['material']['diffuse']).convert('RGB'); si=dye(si,p['shoec']) if p.get('shoec') else si; prx('shoes',s,mat(G.image(si,512),rough=.55,ds_=True))
    if p.get('coat'):
        PC=P.copy()
        if not p['male']:
            bt=[t for t in TM['targets'] if t.startswith('breast/female-young-averagemuscle-averageweight-mincup-minfirm')]; PC=P+sum(tdelta(t) for t in bt[:1]) if bt else P
        sv=np.unique(FV[(~hd_[FV]).all(1)]); X,T,W,C=coat(PC,p['coat'],(np.r_[PC[sv],OX[~up]],np.r_[FN[sv],ON[~up]])); addp('coat',X,T,None,None,W,mat(rough=.62,vc=True,ds_=True,extra={'k':'coat'}),col=C)
    # head map: where the skin is in every direction, for planting hair
    cen=eye+np.array([0,-.014,-.0745]); hv=[i for i in v if SW[i,BI['head']]>.5]; hp=P[hv]/10-cen; r=np.linalg.norm(hp,axis=1); un=hp/r[:,None]; tr=cKDTree(un); gm=[]
    for j in range(33):
        for i in range(64):
            az=i/64*2*np.pi; al=-np.pi/2+j/32*np.pi; d_=[np.sin(az)*np.cos(al),np.sin(al),np.cos(az)*np.cos(al)]; dd,ii=tr.query(d_,14); rr=r[ii]; big=rr>rr.max()-.012; w=1/(dd[big]+.02); gm.append(round(float((rr[big]*w).sum()/w.sum()),4))
    # nodes
    nodes=[]; jn={b:joint(P,b)/10 for b in BONES}; par={}
    for b in BONES:
        q=BP[b]
        while q and q not in BI: q=BP[q]
        par[b]=q
    for b in BONES: G.nd.append({'name':b,'translation':(jn[b]-(jn[par[b]] if par[b] else 0)).tolist(),'children':[BI[c] for c in BONES if par[c]==b]})
    for x in G.nd:
        if not x['children']: del x['children']
    ibm=np.zeros((nb,16),np.float32)
    for i,b in enumerate(BONES): m=np.eye(4); m[:3,3]=-jn[b]; ibm[i]=m.T.ravel()
    skin={'joints':list(range(nb)),'inverseBindMatrices':G.acc(ibm,'MAT4',t=None),'skeleton':BI['root']}; top=[BI['root']]
    for k,pr in prims.items():
        me={'primitives':pr,'name':k}
        if 'targets' in pr[0]: me['extras']={'targetNames':keys}
        G.me.append(me); G.nd.append({'name':k,'mesh':len(G.me)-1,'skin':0}); top.append(len(G.nd)-1)
    G.nd.append({'name':name,'children':top}); ft_={b:(joint(P,b,'tail')/10).tolist() for b in('wrist.L','wrist.R','foot.L','head')}
    G.write(f'{OUT}/{name}.glb',{'height':round(np.ptp(P[v,1])/10,3),'eye':eye.tolist(),'eyes':ec,'lip':lip.tolist(),'cen':cen.tolist(),'map':gm,'shapes':keys},skin); print(name,p['cm'],round(np.ptp(P[v,1])/10,3),os.path.getsize(f'{OUT}/{name}.glb')//1024,'KB',{k:sum(G.a[q['indices']]['count'] for q in pr)//3 for k,pr in prims.items()})
R=lambda k,v:{f'{k.replace("/","/"+s+"-",1)}':v for s in'lr'}
PEOPLE={
 'her':dict(hero=1,male=0,cm=167,muscle=.55,weight=.47,ideal=.75,skin='young_caucasian_female2',eyes='brown',hair='long01',flare=.62,hairlong=1.12,brows='eyebrow001',browc='#2a1a15',lashes='eyelashes02',hairc='#140d0c',lips='#c9666a',outfit='female_casualsuit01',top='#f6f0e4',weave='gauze',shoes='shoes04',shoec='#ece6da',coat='#e2603f',
   mods={'head/head-oval':.35,'nose/nose-width2-decr':.2,'mouth/mouth-lowerlip-volume-incr':.35,'mouth/mouth-upperlip-volume-incr':.3,'mouth/mouth-scale-horiz-incr':.12,'eyes/l-eye-scale-incr':.22,'eyes/r-eye-scale-incr':.22,'cheek/l-cheek-bones-incr':.2,'cheek/r-cheek-bones-incr':.2}),
 'him':dict(hero=1,male=1,cm=190,muscle=.5,weight=.45,ideal=.7,skin='young_caucasian_male2',eyes='grey',brows='eyebrow008',browc='#4a3323',lashes='eyelashes01',hairc='#5b3c28',hair='culturalibre_hair_05',stubble=.62,lips='#b9706a',outfit='male_casualsuit06',top='#d9c7a2',legs='#5a5f68',weave='waffle',shoes='shoes01',coat='#476a50',
   mods={'head/head-rectangular':.25,'chin/chin-width-incr':.2,'chin/chin-prominent-incr':.15,'nose/nose-hump-incr':.15,'head/head-age-decr':.15}),
 'captain':dict(male=1,cm=180,old=.55,muscle=.5,weight=.62,skin='middleage_caucasian_male',tone=(.93,.86,.8),eyes='blue',brows='eyebrow008',browc='#c9c2b6',hairc='#d8d2c6',beardc='#e4dfd4',hair='short04',stubble=1.9,outfit='male_casualsuit03',top='#22395a',legs='#1f2836',shoes='shoes02',coat='#24405f'),
 'cook':dict(male=0,cm=163,old=.3,muscle=.5,weight=.66,race={'african':1},skin='middleage_african_female',eyes='darkbrown',brows='eyebrow004',browc='#160f0d',hairc='#1b1311',hair='afro01',lips='#8c4644',outfit='female_casualsuit01',top='#f2eee6',legs='#b0463c',shoes='shoes05',coat='#8c4a6e'),
 'twinA':dict(male=1,cm=176,muscle=.42,weight=.42,skin='young_caucasian_male',eyes='green',brows='eyebrow007',browc='#a8622f',hairc='#c0703a',hair='short02',outfit='male_casualsuit04',top='#3f9483',legs='#45526b',shoes='shoes03',coat='#4f9d8a',mods={'head/head-invertedtriangular':.3,'nose/nose-point-up':.3}),
 'twinB':dict(male=0,cm=170,muscle=.5,weight=.45,race={'caucasian':.6,'african':.2,'asian':.2},skin='young_caucasian_female',tone=(.9,.82,.74),eyes='brownlight',brows='eyebrow001',browc='#2b1c15',hairc='#3b271c',hair='ponytail01',lips='#b5605c',outfit='female_sportsuit01',top='#e2ab3a',legs='#54406e',shoes='shoes04',coat='#d9a437')}
PEOPLE.update({
 'nils':dict(male=1,cm=184,old=.8,muscle=.5,weight=.6,skin='old_caucasian_male',eyes='lightblue',brows='eyebrow009',browc='#bdb6aa',hairc='#cfc9be',beardc='#d9d3c8',hair='short01',stubble=1.7,outfit='male_casualsuit03',top='#6b4a36',legs='#3a3d3a',shoes='shoes02',coat='#c9a227'),
 'amara':dict(male=0,cm=172,old=.25,muscle=.5,weight=.48,race={'african':.85,'caucasian':.15},skin='young_african_female',eyes='darkbrown',brows='eyebrow001',browc='#15100e',hairc='#1a1210',hair='braid01',lips='#8a4744',outfit='female_casualsuit01',top='#3f7f8f',legs='#2f3a48',shoes='shoes04',shoec='#3a332e',coat='#2f7f8c'),
 'viktor':dict(male=1,cm=181,old=.2,muscle=.55,weight=.42,skin='middleage_caucasian_male',eyes='ice',brows='eyebrow005',browc='#1d1714',hairc='#221a17',hair='short04',stubble=1.1,outfit='male_casualsuit03',top='#3b2f45',legs='#22242a',shoes='shoes01',shoec='#1d1a18',coat='#2b2b33',mods={'head/head-invertedtriangular':.45,'cheek/l-cheek-bones-incr':.5,'cheek/r-cheek-bones-incr':.5,'nose/nose-hump-incr':.35}),
 'tess':dict(male=0,cm=165,muscle=.55,weight=.4,race={'asian':.7,'caucasian':.3},skin='young_asian_female',eyes='brown',brows='eyebrow011',browc='#1c1412',hairc='#241815',hair='bob01',lips='#b8605c',outfit='female_sportsuit01',top='#7a9a3f',legs='#2c2f36',shoes='shoes04',coat='#7a9a3f')})
# passengers on the cruise: invented faces, no speaking parts, so no teeth and no winter coat
E=lambda **k:dict(extra=1,ts=768,**k)
PEOPLE.update({
 'p0':E(male=0,cm=171,muscle=.5,weight=.45,skin='young_caucasian_female',eyes='blue',brows='eyebrow002',browc='#7a5a38',hairc='#c79a5c',hair='toigo_curled_under_bob',lips='#c4525a',outfit='toigo_halter_dress_midi',top='#a8283a',shoes='shoes04',shoec='#2b2226',mods={'head/head-oval':.4,'nose/nose-point-up':.25}),
 'p1':E(male=1,cm=183,old=.35,muscle=.6,weight=.52,race={'african':1},skin='middleage_african_male',eyes='darkbrown',brows='eyebrow006',browc='#15100e',hairc='#15110f',hair='short01',stubble=.8,outfit='toigo_suit_with_dinner_jacket',top='#22242c',raw=1,shoes='shoes02',mods={'head/head-square':.4}),
 'p2':E(male=0,cm=162,old=.75,muscle=.45,weight=.6,skin='old_caucasian_female',eyes='grey',brows='eyebrow003',browc='#a89f94',hairc='#d5cfc6',hair='toigo_inverted_bob',lips='#b0585a',outfit='toigo_female_suit',top='#6d86a8',shoes='shoes05',mods={'head/head-round':.4}),
 'p3':E(male=1,cm=176,old=.8,muscle=.42,weight=.66,race={'asian':.8,'caucasian':.2},skin='old_asian_male',eyes='brown',brows='eyebrow009',browc='#8f8a84',hairc='#aaa59e',hair='short04',outfit='male_casualsuit04',top='#8a9468',legs='#4a4238',shoes='shoes01',mods={'head/head-round':.3}),
 'p4':E(male=0,cm=168,muscle=.5,weight=.5,race={'african':.7,'caucasian':.3},skin='young_african_female',eyes='brown',brows='eyebrow001',browc='#17110e',hairc='#1d1412',hair='elvs_reverse_french_braid_bun',lips='#8f3f4c',outfit='toigo_dress_with_tiered_skirt',top='#e0a63a',shoes='shoes04',shoec='#2b2226',mods={'head/head-oval':.3,'mouth/mouth-lowerlip-volume-incr':.4}),
 'p5':E(male=1,cm=179,muscle=.55,weight=.46,race={'caucasian':.6,'asian':.4},skin='young_asian_male',eyes='darkbrown',brows='eyebrow005',browc='#1a1412',hairc='#1c1512',hair='culturalibre_hair_02',outfit='male_casualsuit04',top='#e9e4d8',legs='#2e3a52',shoes='shoes03',mods={'head/head-rectangular':.3}),
 'p6':E(male=0,cm=174,old=.35,muscle=.5,weight=.47,race={'asian':1},skin='middleage_asian_female',eyes='darkbrown',brows='eyebrow011',browc='#1b1412',hairc='#1a1413',hair='rehmanpolanski_hair_bun_brown',lips='#b04452',outfit='toigo_halter_dress_midi',top='#1f5f5a',shoes='shoes04',shoec='#2b2226',mods={'head/head-invertedtriangular':.3}),
 'p7':E(male=1,cm=187,muscle=.7,weight=.5,skin='young_caucasian_male2',tone=(.9,.8,.7),eyes='green',brows='eyebrow008',browc='#2f2018',hairc='#3a281d',hair='short03',stubble=1.0,outfit='male_casualsuit06',top='#4a7a9a',legs='#d8ccb4',shoes='shoes01',mods={'chin/chin-prominent-incr':.3,'nose/nose-hump-incr':.3}),
 'p8':E(male=0,cm=165,old=.4,muscle=.45,weight=.68,race={'caucasian':.6,'african':.4},skin='middleage_caucasian_female',tone=(.86,.74,.64),eyes='brown',brows='eyebrow004',browc='#2b1c15',hairc='#4a2a1c',hair='toigo_blunt_bob_with_bangs',lips='#a84650',outfit='female_casualsuit01',top='#2f5f9a',legs='#f0eadc',shoes='shoes05',mods={'head/head-round':.4}),
 'p9':E(male=1,cm=172,old=.45,muscle=.45,weight=.72,skin='middleage_caucasian_male',eyes='brownlight',brows='eyebrow007',browc='#6a4a30',hairc='#6e4c33',beardc='#7a5638',hair='short02',stubble=1.7,outfit='toigo_suit_with_jacket_and_bowtie',top='#3a3a40',raw=1,shoes='shoes02',mods={'head/head-fat-incr':.3} if 'head/head-fat-incr' in str(TM) else {})})
if __name__=='__main__':
    for n in (sys.argv[2:] or PEOPLE): build(n,PEOPLE[n])
