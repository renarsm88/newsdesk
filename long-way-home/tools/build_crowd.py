"""Light human bodies for the crowd -> crowd.json"""
import sys
from human import *
out={}
for nm,m in(('m',1),('f',0)):
    P=body({'male':m,'height':.5+.04*m,'muscle':.5,'weight':.5,'ideal':.4}); v=np.unique(FV); P[:,1]-=P[v,1].min(); me,a=proxy('proxies/body_proxy741.pack'); X=fit(me,a,P)/10; W=np.maximum(pdelta(a,SW),0); W/=W.sum(1,keepdims=True); T,_=quads(a); J=lambda b:joint(P,b)/10
    J0={}
    for s in'LR':
        sh,el,wr=J('upperarm01.'+s),J('lowerarm01.'+s),J('wrist.'+s); sg=1 if s=='L' else -1
        def rot(u,d):
            u=u/np.linalg.norm(u);d=d/np.linalg.norm(d);c=np.cross(u,d);k=u@d;K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+k)
        R1=rot(el-sh,np.array([sg*.12,-1,0])); R2=rot(wr-el,np.array([sg*.04,-1,.12])); fore=W[:,[i for b,i in BI.items() if b.endswith('.'+s) and b.startswith(('lowerarm','wrist','finger'))]].sum(1); up=W[:,BI['upperarm01.'+s]]
        e2=sh+R1@(el-sh); A=(X-sh)@R1.T+sh; B=(X-el)@R2.T+e2; X=X*(1-up-fore)[:,None]+A*up[:,None]+B*fore[:,None]; J0[s]=sh
    N=normals(X,T); arm={s:W[:,[i for b,i in BI.items() if b.endswith('.'+s) and b.startswith(('upperarm','lowerarm','wrist','finger'))]].sum(1) for s in'LR'}; leg={s:W[:,[i for b,i in BI.items() if b.endswith('.'+s) and b.startswith(('upperleg','lowerleg','foot','toe'))]].sum(1) for s in'LR'}
    hd=W[:,[BI['head'],BI['neck01'],BI['neck03']]].sum(1); hands=W[:,[i for b,i in BI.items() if b.startswith(('lowerarm','wrist','finger'))]].sum(1); ft=W[:,[i for b,i in BI.items() if b.startswith(('foot','toe'))]].sum(1); lg=leg['L']+leg['R']+.8*W[:,BI['root']]
    pos=[];nor=[];lim=[];sl=[]
    for t in T:
        h,ha,f,l=hd[t].mean(),hands[t].mean(),ft[t].mean(),lg[t].mean(); s=0 if h>.5 or ha>.5 else 5 if f>.5 else 3 if l>.45 else 2
        for i in t:
            i=int(i); q=[arm['R'][i],arm['L'][i],leg['R'][i],leg['L'][i]]; k=int(np.argmax(q)); w=q[k]; p=X[i]+N[i]*0; pos+=[round(float(x),4) for x in p]; nor+=[round(float(x),2) for x in N[i]]; lim+=[k+1 if w>.02 else 0,round(float(w),2)]; sl.append(s)
    hdv=X[hd>.9]; out[nm]=dict(p=pos,n=nor,l=lim,s=sl,sh=[round(float(x),3) for x in J0['L']],hip=round(float(J('upperleg01.L')[1]),3),knee=round(float(J('lowerleg01.L')[1]),3),head=[round(float(x),3) for x in (joint(P,'head')/10)],top=round(float(X[:,1].max()),3)); print(nm,len(T),out[nm]['sh'],out[nm]['hip'],out[nm]['knee'],out[nm]['head'],out[nm]['top'])
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'))
