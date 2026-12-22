"""Composes the soundtrack and records it with the FluidR3 GM instruments (MIT). Usage: music.py OUTDIR  (needs fluidsynth, ffmpeg, mido)"""
import mido,sys,subprocess,os,random
O=sys.argv[1]; os.makedirs(O,exist_ok=True); SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; TP=480
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def p(n): return 12*(int(n[-1])+1)+N[n[0]]+(1 if '#' in n else -1 if 'b' in n[1:] else 0)
class S:
    def __init__(s,bpm): s.bpm=bpm; s.t={}; s.r=random.Random(7)
    def inst(s,ch,prog,vol=90,pan=64,rev=70): s.t[ch]=[(0,mido.Message('program_change',channel=ch,program=prog)),(0,mido.Message('control_change',channel=ch,control=7,value=vol)),(0,mido.Message('control_change',channel=ch,control=10,value=pan)),(0,mido.Message('control_change',channel=ch,control=91,value=rev))]
    def n(s,ch,note,at,ln,v=70):
        k=p(note) if isinstance(note,str) else note; j=s.r.uniform(-.012,.012) if at>.1 else 0; v=max(1,min(127,int(v+s.r.uniform(-5,5)))); s.t[ch]+=[(int((at+j)*TP),mido.Message('note_on',channel=ch,note=k,velocity=v)),(int((at+ln)*TP),mido.Message('note_off',channel=ch,note=k))]
    def swell(s,ch,at,ln,a,b):
        for i in range(17): s.t[ch].append((int((at+ln*i/16)*TP),mido.Message('control_change',channel=ch,control=11,value=int(a+(b-a)*i/16))))
    def mel(s,ch,seq,at,v=74,leg=.96):
        for nt,l in seq:
            if nt!='-': s.n(ch,nt,at,l*leg,v)
            at+=l
        return at
    def save(s,name,beats,gain=.7):
        m=mido.MidiFile(ticks_per_beat=TP); a=mido.MidiTrack(); a.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm))); m.tracks.append(a)
        for ev in s.t.values():
            k=mido.MidiTrack(); l=0
            for t,x in sorted(ev,key=lambda e:(e[0],e[1].type!='note_off')): k.append(x.copy(time=max(0,t-l))); l=max(l,t)
            m.tracks.append(k)
        m.save('/tmp/_m.mid'); sec=beats*60/s.bpm; subprocess.run(['fluidsynth','-ni','-g',str(gain),'-r','44100','-o','synth.reverb.active=1','-o','synth.reverb.room-size=0.82','-o','synth.reverb.level=0.7','-o','synth.reverb.damp=0.3','-F','/tmp/_m.wav',SF,'/tmp/_m.mid'],check=True,capture_output=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/_m.wav','-t',f'{sec+5:.2f}','-af',f'highpass=f=32,equalizer=f=300:t=q:w=1:g=-1.5,equalizer=f=9000:t=q:w=1:g=1.5,loudnorm=I=-19:TP=-2:LRA=11,afade=t=out:st={sec+1:.2f}:d=4','-ar','44100','-b:a','112k',f'{O}/{name}.mp3'],check=True); print(name,round(sec,2),'s',os.path.getsize(f'{O}/{name}.mp3')//1024,'KB')
# the love theme, eight bars in D: up a sixth, a sigh back down
TH=[('F#5',1.5),('E5',.5),('D5',1),('A4',1), ('B4',1.5),('C#5',.5),('D5',2), ('G5',1.5),('F#5',.5),('E5',1),('D5',1), ('E5',3),('A4',1), ('F#5',1.5),('G5',.5),('A5',1),('F#5',1), ('B5',1.5),('A5',.5),('F#5',2), ('G5',1),('F#5',1),('E5',1),('C#5',1), ('D5',4)]
HA=[['D','F#','A'],['B','D','F#'],['G','B','D'],['A','C#','E'],['D','F#','A'],['B','D','F#'],['E','G','B'],['D','F#','A']]
def oct_(n,o): return n+str(o)
def tr(seq,k): return [(x if x=='-' else p(x)+k,l) for x,l in seq]
def warm():
    s=S(92); s.inst(0,24,84,50); s.inst(1,15,74,82); s.inst(2,21,58,40); s.inst(3,49,54,64,90); s.inst(4,32,72,64,30); s.inst(9,0,48,64,40)
    for r in range(3):
        for b,h in enumerate(HA):
            t=(r*8+b)*4; ar=[oct_(h[0],3),oct_(h[1],3 if h[1]>h[0] else 4),oct_(h[2],4 if h[2]<h[0] else 3),oct_(h[0],4)]
            for i,q in enumerate([0,2,3,1,2,3,1,2]): s.n(0,ar[q],t+i*.5,.9,58 if i%2 else 70)
            s.n(4,oct_(h[0],2),t,1.8,72); s.n(4,oct_(h[2],2),t+2,1.6,62)
            if r: [s.n(3,oct_(x,4),t,4,46) for x in h]
            for i in range(8): s.n(9,70 if i%2 else 82,t+i*.5,.1,26 if i%2 else 34)
            s.n(9,37,t+1,.1,30); s.n(9,37,t+3,.1,34)
        s.mel({0:1,1:2,2:1}[r],TH if r!=1 else tr(TH,0),r*32,80 if r!=1 else 70)
        if r==2: s.mel(2,tr(TH,-3-1),64,52)
    s.save('warm',96)
def night():
    s=S(60); s.inst(0,0,86,60,95); s.inst(1,49,60,64,100); s.inst(2,42,70,50,90); s.inst(3,8,46,84,110)
    for r in range(2):
        for b,h in enumerate(HA):
            t=(r*8+b)*4; ar=[oct_(h[0],2),oct_(h[2],3 if h[2]>h[0] else 3),oct_(h[0],3),oct_(h[1],4),oct_(h[2],4)]
            for i,q in enumerate([0,1,2,3,4,3,2,1]): s.n(0,ar[q],t+i*.5,1.6,46+(6 if i==0 else 0))
            [s.n(1,oct_(x,4),t,4.1,40+r*8) for x in h]; s.swell(1,t,2,70,100); s.swell(1,t+2,2,100,74)
        if r==0: s.mel(0,TH,0,66)
        else: s.mel(2,tr(TH,-12),32,72); s.mel(3,[('-',2),('A6',1),('F#6',1)]*8,32,34)
    s.save('night',64)
def calm():
    s=S(66); s.inst(0,46,66,84,110); s.inst(1,49,64,60,110); s.inst(2,73,60,70,110); s.inst(3,52,44,64,115); s.inst(4,43,64,50,80)
    A=[['B','D','F#'],['G','B','D'],['D','F#','A'],['A','C#','E'],['E','G','B'],['B','D','F#'],['G','B','D'],['F#','A#','C#']]
    M=[('F#5',3),('E5',1),('D5',4),('-',1),('A4',1),('D5',1),('E5',1),('C#5',4),('B4',3),('D5',1),('F#5',3),('E5',1),('D5',2),('B4',2),('C#5',4)]
    for r in range(2):
        for b,h in enumerate(A):
            t=(r*8+b)*4; [s.n(1,oct_(x,4 if x[0] in'CDE' else 3),t,4.2,46) for x in h]; s.swell(1,t,2,60,96); s.swell(1,t+2,2,96,66); s.n(4,oct_(h[0],2),t,4,52)
            if r: [s.n(3,oct_(x,4),t,4,38) for x in h]
            for i in range(4): s.n(0,oct_(h[[0,1,2,1][i]],5),t+i+.5,1.4,44)
        s.mel(2,M,r*32,56)
    s.save('calm',64)
def tense():
    s=S(126); s.inst(0,48,82,50,50); s.inst(1,42,86,70,50); s.inst(2,60,78,40,70); s.inst(3,116,100,64,60); s.inst(4,47,92,64,70); s.inst(5,44,56,80,70); s.inst(9,48,80,64,60)
    R=['D','D','Bb','C','D','D','Eb','A']
    for r in range(4):
        for b,h in enumerate(R):
            t=(r*8+b)*4; lo=p(h+'2')
            for i in range(8): s.n(1,lo+12*(i in(3,6))+(7 if i==5 else 0),t+i*.5,.35,80 if i in(0,3,6) else 60)
            if r>0:
                for i in range(16): s.n(0,lo+24+[0,3,7,3][i%4],t+i*.25,.2,54+(12 if i%4==0 else 0))
            for q,v in((0,104),(1.5,84),(2.5,88),(3.5,70)): s.n(3,40+(q==2.5)*5,t+q,.4,v)
            if b%4==0: s.n(4,lo+12,t,1.5,100)
            s.n(5,lo+36+[0,1,0,-1][b%4],t,4,40+r*6)
            if r>1 and b%2==0: s.n(2,lo+24,t,3,78); s.n(2,lo+31,t+3,1,82); s.n(2,lo+30,t+4,3.6,80)
    s.save('tense',128)
def home():
    s=S(76); s.inst(0,0,80,60,80); s.inst(1,48,84,64,100); s.inst(2,60,72,40,90); s.inst(3,15,60,86,80); s.inst(4,43,78,55,60); s.inst(5,21,46,40,70); s.inst(6,47,70,64,80); s.inst(7,42,64,46,80)
    for r in range(3):
        for b,h in enumerate(HA):
            t=(r*8+b)*4; ar=[oct_(h[0],2),oct_(h[2],3),oct_(h[0],4),oct_(h[1],4)]
            for i in range(8): s.n(0,ar[[0,1,2,3,1,2,3,2][i]],t+i*.5,1.2,56+r*5)
            if r: [s.n(1,oct_(x,4),t,4,56+r*12) for x in h]; s.n(4,oct_(h[0],2),t,3.9,70)
            if r==2: [s.n(2,oct_(x,3),t,4,64) for x in h[:2]]; s.n(6,oct_(h[0],2),t,1,80)
        if r==0: s.mel(3,TH,0,78)
        elif r==1: s.mel(5,TH,32,66); s.mel(7,tr(TH,-12),32,66)
        else: s.mel(1,TH,64,96); s.mel(1,tr(TH,12),64,70); s.mel(3,TH,64,72)
    s.save('home',96)
for f in(warm,night,calm,tense,home): f()
