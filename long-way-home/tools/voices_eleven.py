# Records every line in game.js and story.js with ElevenLabs. Usage: voices_eleven.py GAME_JS OUTDIR [--dry] [--free] [--only=him,her]
# Reni ('him') is the ready-made voice Charlie, Katja ('her') is Nicole, both chosen by him; he asked for his own cloned voice to be removed, do not bring it back. --free gives unrecorded lines a free voice; --only records just those characters and leaves the rest free.
# The key is added by the environment for api.elevenlabs.io. Finished lines are kept in voice-cache/, so only new or changed lines cost credits.
import re,sys,os,json,base64,hashlib,time,subprocess,urllib.request,urllib.error,numpy as np
from concurrent.futures import ThreadPoolExecutor
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'voices.py')).read()
exec('import re,json,sys,os\n'+src[src.index('G=open(sys.argv[1])'):src.index('# each voice is a blend')])   # gives L, every (who, line)
CAST={'her':'piTKgcLEGmPE4e6mEKli','him':'IKne3meq5aSn9XLyUdCD','Captain Ode':'JBFqnCBsd6RMkjVDRZzb','Bea the cook':'pFZP5JQG7iQjIQuC4Bku','Milo':'TX3LPaxmHKxFdv7VOQHJ','Ines':'FGY2WhTYpPnrIDTdsKH5','Nils':'nPczCjzI2devNBz1zQrb','Amara':'XrExE9yKIg1WjnnlVkGX','Viktor':'N2lVS1w4EtoT3dr4eOWO','Tess':'Xb7hH8MSUJpSbSDYk0k2','Anders':'pqHfZKP75CvOlQylNhV4','story':'EXAVITQu4vr4xnSDxMaL'}
MOOD=[ ('What was that? No, no','[terrified] '),('The wall gave way','[shouting] '), ('KATJA! THE ICE','[shouting] '),('I am here!','[shouting] '),('By the rocks!','[shouting] '),('my voice, Katja','[shouting] '),('On the hill!','[shouting] '),('Get back!','[screaming] '),('Help! ','[shouting] '),('Hey! Hey','[shouting] '),('BEAR.','[terrified whisper] '),('Run!','[shouting] '),('Wolves.','[tense whisper] '),('She took our things','[shouting] '),('You idiot!','[crying] '),('woke up and you were GONE','[crying] '),('lost you again','[crying] '),('so sorry','[softly] '),('Not for anything','[softly] '),('She is going down','[scared] '),('Cold! Cold','[gasping] '),('Do not come closer','[scared] '),('Tell me they are gone','[scared] '),('Do not make that face','[weakly] '),('That is what you do','[weakly] '),('That is inconvenient','[weakly] '),('I was really fast','[weakly] '),('Stay with me!','[crying] '),('do not make that','[weakly] '),('it was an honour','[solemnly] '),('You are alive!','[joyful] '),('They are alive!','[joyful] '),('yellow armbands','[softly] '),('Goodbye, Marigold','[softly] '),('Got you!','[excited] '),('Peaches!','[excited] '), # first match wins: part of the line -> how it is said
('Dead ahead! Hold on','[shouting] '),('ICE!','[shouting] '),('Ice! That was ice','[shouting] '),('Lifeboats!','[shouting] '),("taking on water",'[panicked] '),('Everybody inside','[shouting] '),('Give me your hand','[shouting] '),('Can you hear me','[shouting] '),('Over here!','[shouting] '),('Follow my voice','[shouting] '),('RENI!','[shouting] '),("jammed. Find something",'[urgently] '),('We jump together','[urgently] '),('You did it! Stairs','[urgently] '),('current is pulling us apart','[shouting] '),("I've got you",'[breathless] '),('Watch out for those barrels','[shouting] '),('Never the red ones','[shouting] '),('Boar!','[shouting] '),('Loose barrels','[urgently] '),('watch out','[shouting] '),
('no. No, no','[scared] '),('Which way is up','[scared] '),('Swim to the light','[breathless] '),('Why is there SNOW','[shivering] '),("I'm freezing",'[shivering] '),("can't feel my fingers",'[shivering] '),('before I freeze','[shivering] '),("can't get up",'[weakly] '),("Is that...",'[scared] '),
("You're okay!",'[relieved] '),('Until I heard you','[softly] '),('called for you','[softly] '),('I heard you','[softly] '),('Are you hurt','[worried] '),('Were you scared','[softly] '),('so scared you would not','[softly] '),('Not without you','[crying] '),("Don't stop here",'[weakly] '),('right there with you','[weakly] '),('You promised','[tearful] '),('you kept it','[tearful] '),('getting us home. Both','[determined] '),("didn't make it",'[sadly] '),('finish this for him','[solemnly] '),('best thing I have ever seen','[softly] '),("glad it's you",'[softly] '),('I found you','[softly] '),('lost in the desert','[softly] '),('lost anywhere with you','[laughing softly] '),('Take me home','[softly] '),('somewhere safe','[softly] '),('Hold my hand until','[softly] '),('Volim te','[laughing softly] '),('es tevi','[softly] '),("I'd be right here",'[softly] '),('came back for me','[weakly] '),
('Come here, you dramatic','[laughing] '),('sunburned, and it is not me','[teasing] '),('suspiciously good','[teasing] '),('tan line from his phone','[laughing] '),('jar of ajvar','[laughing] '),('My eyes are sweating','[coughing] '),('That burns','[coughing] '),('Živeli','[cheerfully] '),('two of everything','[drunk, giggling] '),('everything... breathing','[dazed] '),('Timber!','[shouting] '),('It actually floats','[laughing] '),('so surprised','[laughing] '),('best honeymoon ever! We','[excited] '),('Best honeymoon ever','[excited] '),('Worst honeymoon','[groaning] '),('Smoke! There','[excited] '),('The others made it','[relieved] '),("They've seen us",'[shouting] [joyful] '),('Lights!','[excited] '),('Beautiful, warm fire','[sighs] '),('I made an axe','[excited] '),('Finders','[excited] '),('An otter hat!','[excited] '),('Got one.','[pleased] '),('Somebody see it','[desperately] '),('Snow. Why','[shivering] '),('Everything goes quiet','[quietly] '),('A hand closes','[quietly] '),('different directions','[quietly] '),('She goes on alone','[quietly] '),('seasick again','[groaning] '),('My eyes are closed','[scared] ')]
def tag(t): return next((m for k,m in MOOD if k in t),'')
CD=os.path.join(sys.argv[2],'voice-cache'); os.makedirs(CD,exist_ok=True)
def path(w,t): return f"{CD}/{hashlib.md5((CAST[w]+tag(t)+t+'v3').encode()).hexdigest()}"
todo=[(w,t) for w,t in L if not os.path.exists(path(w,t)+'.json')]; print(len(L),'lines,',len(todo),'to record,',sum(len(tag(t)+t) for w,t in todo),'characters,',sum(1 for w,t in L if tag(t)),'with a mood',flush=True)
if '--dry' in sys.argv: sys.exit()
def rec(a):
    w,t=a; body=json.dumps({'text':tag(t)+t,'model_id':'eleven_v3','voice_settings':{'stability':.5}}).encode()
    for k in range(7):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{CAST[w]}/with-timestamps?output_format=mp3_44100_128',body,{'Content-Type':'application/json'}),timeout=120)); p=path(w,t); open(p+'.mp3','wb').write(base64.b64decode(d['audio_base64'])); json.dump(d['alignment'],open(p+'.json','w')); return None
        except urllib.error.HTTPError as e:
            m=e.read()[:200]
            if e.code in(429,500,502,503): time.sleep(2*2**k); continue
            return w,t,e.code,m
        except Exception as e: time.sleep(3); m=str(e)
    return w,t,'gave up',m
FREE=set(); only=next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')),None)
match=next((a[8:].split('|') for a in sys.argv if a.startswith('--match=')),None)   # record only lines containing one of these
if match: FREE={x for x in todo if not any(m in x[1] for m in match)}; todo=[x for x in todo if x not in FREE]; print('recording',len(todo),'lines,',sum(len(tag(t)+t) for w,t in todo),'characters',flush=True)
if only: FREE={x for x in todo if x[0] not in only}; todo=[x for x in todo if x[0] in only]; print('recording',len(todo),'lines,',sum(len(tag(t)+t) for w,t in todo),'characters',flush=True)
elif '--free' in sys.argv: FREE=set(todo); todo=[]; print(len(FREE),'lines use the free voices for now')   # run from the folder with the Kokoro files
with ThreadPoolExecutor(4) as x: bad=[r for r in x.map(rec,todo) if r]
if bad: print('FAILED',len(bad),bad[:3]); sys.exit(1)
import phonemizer,espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); os.environ['ESPEAK_DATA_PATH']=espeakng_loader.get_data_path(); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
VM={**dict.fromkeys('mbp','m'),**dict.fromkeys('fv','f'),**dict.fromkeys('tdnlθðɾ','d'),**dict.fromkeys('sz','s'),**dict.fromkeys('ʃʒʧʤɹr','S'),**dict.fromkeys('kɡghŋx','k'),**dict.fromkeys('wuʊ','w'),**dict.fromkeys('oɔO','o'),**dict.fromkeys('ɑaæɐʌ','a'),**dict.fromkeys('ɛeəɜᵊɚ','e'),**dict.fromkeys('iɪjᵻy','i')}
SR=44100; words={}
def split(al):
    c,s,e=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']; out=[];cur=None;depth=0
    for ch,a,b in zip(c,s,e):
        if ch=='[':depth+=1
        if depth or not(ch.isalpha() or ch=="'"):
            if ch==']':depth-=1
            if cur:out.append(cur);cur=None
            continue
        if cur:cur[0]+=ch;cur[2]=b
        else:cur=[ch,a,b]
    if cur:out.append(cur)
    return out
if FREE:
    ns={'__file__':__file__}; sv=sys.argv; sys.argv=[sv[0],sv[1],sv[2]]; exec(src[:src.index('idx={};buf=')],ns); sys.argv=sv
W={(w,t):split(json.load(open(path(w,t)+'.json'))) for w,t in L if (w,t) not in FREE}; allw=sorted({x[0] for v in W.values() for x in v}); ph=dict(zip(allw,phonemizer.phonemize(allw,language='en-us',backend='espeak',strip=True,njobs=1)))
idx={};buf=[np.zeros(SR//5,np.float32)];pos=SR//5
for w,t in L:
    if (w,t) in FREE:
        a,tr=ns['one'](w,t); a=np.interp(np.arange(int(len(a)*SR/24000))*24000/SR,np.arange(len(a)),a).astype(np.float32); idx[w+'|'+t]=[round(pos/SR,3),round(len(a)/SR,3),tr]; buf+=[a,np.zeros(SR//5,np.float32)]; pos+=len(a)+SR//5; continue
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',path(w,t)+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy(); env=np.abs(a);on=np.where(env>.012)[0];s0=max(0,on[0]-1300);s1=min(len(a),on[-1]+4500);a=a[s0:s1]; e=np.abs(a);act=a[e>.02]; loud=.135 if 'shout' in tag(t) else .085 if any(k in tag(t) for k in('softly','weakly','quietly','tearful','crying')) else .11; a*=loud/max(.02,np.sqrt((act**2).mean()));a=np.tanh(a*1.1)/1.1;a[-900:]*=np.linspace(1,0,900)
    tr=[];off=s0/SR
    for k,(x,b,c) in enumerate(W[(w,t)]):
        q=[VM[z] for z in ph[x] if z in VM] or ['e'];wt=[1.7 if z in'aoeiw' else 1 for z in q];T=sum(wt);u=b
        for z,g in zip(q,wt):
            if not tr or tr[-1][1]!=z:tr.append([round(max(0,u-off),2),z])
            u+=(c-b)*g/T
        nxt=W[(w,t)][k+1][1] if k+1<len(W[(w,t)]) else 9e9
        if nxt-c>.09:tr.append([round(max(0,c-off),2),'_'])
    idx[w+'|'+t]=[round(pos/SR,3),round(len(a)/SR,3),tr];buf+=[a,np.zeros(SR//5,np.float32)];pos+=len(a)+SR//5
# split into packs of about two and a half minutes, so a phone never holds more than a few at once
import wave,glob
x=np.clip(np.concatenate(buf),-1,1); os.makedirs(sys.argv[2]+'/voices',exist_ok=True)
for f in glob.glob(sys.argv[2]+'/voices/*.mp3'): os.remove(f)
packs=[];st=0.0
for k in idx:
    s,d=idx[k][0],idx[k][1]
    if not packs or s+d-st>150: st=max(0,s-.1); packs.append([st,0])
    packs[-1][1]=s+d+.15; idx[k][0]=round(s-st,3); idx[k].append(len(packs)-1)
for n,(a,b) in enumerate(packs):
    f=wave.open('/tmp/_p.wav','wb');f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((x[int(a*SR):int(b*SR)]*32767).astype('<i2').tobytes());f.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/_p.wav','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=2:attack=8:release=140:makeup=1.6,alimiter=limit=.93:level=false','-ac','1','-b:a','96k',f'{sys.argv[2]}/voices/{n}.mp3'],check=True)
json.dump(idx,open(sys.argv[2]+'/voices.json','w'),ensure_ascii=False,separators=(',',':')); print('done',len(L),'lines',round(pos/SR),'s in',len(packs),'packs')
