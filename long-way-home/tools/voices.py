# Records every spoken line in game.js with Kokoro and saves voices.mp3 + voices.json (start, length, mouth shapes)
import re,json,onnx,numpy as np,onnxruntime as ort,subprocess,sys,os,hashlib,pickle
from concurrent.futures import ThreadPoolExecutor
import kokoro_onnx
from kokoro_onnx import Kokoro
import soundfile as sf
G=open(sys.argv[1]).read()+open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])),'survival.js')).read(); OUT=sys.argv[2]
STR=r"""('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")"""
who=r"'(her|him|Captain Ode|Bea the cook|Milo|Ines|Anders|Nils|Amara|Viktor|Tess)'"
L=[]
for m in re.finditer(who+r"\s*,\s*(?:(?:lost\(\)|h)\?)?"+STR,G):L.append((m[1],m[2]))
for m in re.finditer(r"say\(null,\s*"+STR,G):L.append(('story',m[1]))
for name,w in(('calls','him'),('calls2','him'),('HIML','him'),('NOPE','her')):
    b=re.search(name+r"=[\[{](.*?)[\]}]",G)[1]
    for m in re.finditer(STR,b):L.append((w,m[1]))
SG=open(os.path.dirname(sys.argv[1])+'/story.js').read(); NM={'captain':'Captain Ode','cook':'Bea the cook','twinA':'Milo','twinB':'Ines'}
b=SG[SG.index('banter:'):SG.index('// Starting stats')]
for m in re.finditer(r"\['(her|him|captain|cook|twinA|twinB|Captain Ode|Bea the cook|Milo|Ines)',\s*"+STR,b): L.append((NM.get(m[1],m[1]),m[2]))
un=lambda s:re.sub(r"\\(.)",r"\1",s[1:-1])
un_=lambda s:s[1:-1]
for n,w in(('nils','Nils'),('viktor','Viktor'),('viktorHurt','Viktor'),('amara','Amara'),('tess','Tess')):
    b=re.search(n+r":\(x,z\)=>.*?stranger\('\w+',x,z,\[(.*?)\]",G,re.S)
    for m in re.finditer(STR,b[1]):L.append((w,m[1]))
L=list(dict.fromkeys((w,un(t)) for w,t in L if len(t)>3 and un_(t) not in('Speed','Strength','Swimming','Cold','Gathering','Sailing')))
# each voice is a blend of two or three, with a base pace
V={'her':({'af_heart':.8,'af_bella':.2},.97),'him':({'am_michael':.55,'am_fenrir':.3,'am_puck':.15},.97),'Captain Ode':({'bm_george':.6,'bm_fable':.4},.93),'Bea the cook':({'bf_emma':.7,'af_bella':.3},1.0),'Milo':({'am_puck':.7,'am_fenrir':.3},1.03),'Ines':({'af_bella':.65,'af_nicole':.0,'af_sarah':.35},1.03),'Nils':({'bm_lewis':.5,'am_onyx':.5},.92),'Amara':({'bf_isabella':.7,'af_kore':.3},1.0),'Viktor':({'bm_daniel':1.0},.97),'Tess':({'af_nova':.6,'af_sky':.4},1.05),'Anders':({'bm_lewis':.6,'bm_george':.4},.86),'story':({'bf_emma':.6,'af_heart':.4},.86)}
TENDER=('best thing I have ever seen','Until I heard you','right there with you','Not without you','Seven','get lost in the desert','Everything goes quiet','A hand closes','different directions','She goes on alone','You promised','I think you kept','So I am getting us home',"didn't make it",'Were you scared','I have got you',"I've got you",'heard you behind that door','finish this for him')
FAST={'ROCKS','ICE!','Lifeboats!','Katja! Give','taking on water','Everybody inside','RENI','Over here','Can you hear'}
VM={**dict.fromkeys('mbp','m'),**dict.fromkeys('fv','f'),**dict.fromkeys('tdnlθðɾ','d'),**dict.fromkeys('sz','s'),**dict.fromkeys('ʃʒʧʤɹr','S'),**dict.fromkeys('kɡghŋ','k'),**dict.fromkeys('wuʊ','w'),**dict.fromkeys('oɔOQ','o'),**dict.fromkeys('ɑaæAIWɐY','a'),**dict.fromkeys('ɛeʌəɜᵊɚ','e'),**dict.fromkeys('iɪjᵻ','i')}
if not os.path.exists('kd.onnx'):
    m=onnx.load('kokoro-v1.0.onnx');m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0',onnx.TensorProto.FLOAT,None));onnx.save(m,'kd.onnx')
so=ort.SessionOptions();so.intra_op_num_threads=4
S=ort.InferenceSession('kd.onnx',so,providers=['CPUExecutionProvider']);K=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
SAY={'Reni':'Rennie','RENI':'Rennie','Katja':'Katya','Živeli':'Zhiveli','Jūrmala':'Yoormala','es tevi mīlu':'ess tevvy meelu','Es tevi mīlu':'Ess tevvy meelu','Volim te':'Volleem teh','ajvar':'eye-var','burek':'boorek','rakija':'rakiya','Rakija':'Rakiya','SNOW':'snow','ICE!':'Ice!','THAT':'that','COOK':'cook'}
os.makedirs('cache',exist_ok=True)
def one(w,t):
    v,sp=V[w]; txt=t; gb=w in('Captain Ode','Bea the cook','story')
    if any(f in t for f in TENDER):sp*=.9
    elif len(t)>85:sp*=1.03
    for a,b in SAY.items():txt=txt.replace(a,b)
    if any(f in t for f in FAST):sp*=1.17
    h='cache/'+hashlib.md5(f'{v}{sp:.3f}{txt}5'.encode()).hexdigest()
    if os.path.exists(h):return pickle.load(open(h,'rb'))
    ph=K.tokenizer.phonemize(txt,'en-gb' if gb else 'en-us'); ph=''.join(c for c in ph if c in K.tokenizer.vocab)
    tk=K.tokenizer.tokenize(ph); ln=max(len(tk),48); st=sum(K.get_voice_style(n)[ln]*k for n,k in v.items() if k).reshape(1,-1).astype(np.float32)
    a,d=S.run(None,{'tokens':np.array([[0,*tk,0]]),'style':st,'speed':np.array([sp],np.float32)})
    a=a.reshape(-1);d=d.reshape(-1);u=len(a)/24000/d.sum();tm=np.concatenate([[0],np.cumsum(d)])*u
    env=np.abs(a);on=np.where(env>.012)[0];s0=max(0,on[0]-600);s1=min(len(a),on[-1]+2400);a=a[s0:s1].copy();e2=np.abs(a); act=a[e2>.02]; a*=.115/max(.02,np.sqrt((act**2).mean())); a=np.tanh(a*1.15)/1.15;a[-480:]*=np.linspace(1,0,480)
    tr=[];inv={v:k for k,v in K.tokenizer.vocab.items()}
    for i,k in enumerate(tk):
        c=inv[k]; x=VM.get(c)
        if x is None:
            if c in 'ˈˌː':continue
            x='_'
        q=round(float(max(0,float(tm[i+1])-s0/24000)),2)
        if not tr or tr[-1][1]!=x:tr.append([q,x])
    tr.append([round(len(a)/24000-.06,2),'_']);r=(a,tr);pickle.dump(r,open(h,'wb'));return r
idx={};buf=[np.zeros(4800,np.float32)];pos=4800
for n,(w,t) in enumerate(L):
    a,tr=one(w,t);idx[w+'|'+t]=[round(pos/24000,3),round(len(a)/24000,3),tr];buf+=[a,np.zeros(4800,np.float32)];pos+=len(a)+4800
sf.write('all.wav',np.concatenate(buf),24000)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','all.wav','-af','highpass=f=75,equalizer=f=210:t=q:w=1.1:g=1.6,equalizer=f=3200:t=q:w=1.2:g=2,equalizer=f=7200:t=q:w=2:g=-2.2,acompressor=threshold=-22dB:ratio=2.6:attack=6:release=120:makeup=2.2,alimiter=limit=.93:level=false','-ac','1','-b:a','96k',OUT+'/voices.mp3'],check=True)
json.dump(idx,open(OUT+'/voices.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(L),'lines',round(pos/24000),'s',os.path.getsize(OUT+'/voices.mp3'),os.path.getsize(OUT+'/voices.json'))
for x in list(idx.items())[2:4]:print(x)
