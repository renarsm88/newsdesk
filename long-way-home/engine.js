// Engine: rendering, sky, sea, input, dialogue, sound.
const T = THREE, $ = i => document.getElementById(i), V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp = (a,b,k) => a+(b-a)*k, ss = (a,b,v) => { v=clamp((v-a)/(b-a),0,1); return v*v*(3-2*v); };
const S = { q:(window.devicePixelRatio||1)>1?1:1.35, t:0, cut:false, skip:false, paused:true, timers:[], upd:[], boxes:[], circles:[], items:[], fx:{shake:0,roll:0}, ch:-1, loot:{}, notes:[], fails:0 };
const ren = new T.WebGLRenderer({ canvas:$('c'), antialias:true });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping;
const cam = new T.PerspectiveCamera(55,1,.05,1100);
let scene = new T.Scene();
// Film look: anti-aliased high-range render, soft bloom, gentle vignette
const post=(()=>{ const rt=(s=0)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s}),A=rt(4),B=rt(),C=rt(),D=rt(),E_=rt(),q=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene(),oc=new T.OrthographicCamera(-1,1,1,-1,0,1),vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'; q.frustumCulled=false; sc.add(q); const M=(f,un)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 u;uniform sampler2D a,b,c;uniform vec2 d;uniform float k;'+f,uniforms:{a:{value:null},b:{value:null},c:{value:null},d:{value:new T.Vector2()},k:{value:1}},depthTest:false,depthWrite:false,toneMapped:!!un});
  const br=M('void main(){vec3 c=min(texture2D(a,u).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.2,l),1.);}'),bl=M('void main(){vec3 s=texture2D(a,u).rgb*.227;for(int i=1;i<5;i++){float w=i==1?.194:i==2?.121:i==3?.054:.016;vec2 o=d*float(i)*1.4;s+=(texture2D(a,u+o).rgb+texture2D(a,u-o).rgb)*w;}gl_FragColor=vec4(s,1.);}'),cp=M('uniform float tr,sk,tm;void main(){vec2 w=vec2(sin(u.y*7.+tm*1.7),cos(u.x*6.+tm*1.3))*.014*tr,o=vec2(cos(tm*.8),sin(tm*.6))*.02*tr;vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.22*k+texture2D(c,u).rgb*.26*k;vec2 v=u-.5;c*=1.-dot(v,v)*.42;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',1); cp.fragmentShader=cp.fragmentShader.replace('uniform sampler2D a,b,c;','uniform sampler2D a,b,c;').replace('vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.22*k+texture2D(c,u).rgb*.26*k;','vec3 col=(tr<.01?texture2D(a,u).rgb:(texture2D(a,u+w+o).rgb*.5+texture2D(a,u+w-o).rgb*.5)*mix(vec3(1.),vec3(.86,1.12,.78),sk*tr))+texture2D(b,u).rgb*.22*k+texture2D(c,u).rgb*.26*k;').replace('c*=1.-dot','col*=1.-dot').replace('float l=dot(c,','float l=dot(col,').replace('c=mix(vec3(l),c,1.07);gl_FragColor=vec4(c,1.);','col=mix(vec3(l),col,1.07);gl_FragColor=vec4(col,1.);');
  const run=(m,src,dst,dx=0,dy=0)=>{ m.uniforms.a.value=src.texture; m.uniforms.d.value.set(dx,dy); q.material=m; ren.setRenderTarget(dst); ren.render(sc,oc); };
  cp.uniforms.tr={value:0}; cp.uniforms.sk={value:0}; cp.uniforms.tm={value:0};
  return { trip(a,b,t){ cp.uniforms.tr.value=a; cp.uniforms.sk.value=b; cp.uniforms.tm.value=t; }, size(w,h){ A.setSize(w,h); B.setSize(w>>2,h>>2); C.setSize(w>>2,h>>2); D.setSize(w>>4,h>>4); E_.setSize(w>>4,h>>4); }, draw(){ ren.setRenderTarget(A); ren.render(scene,cam); run(br,A,B); run(bl,B,C,1/B.width,0); run(bl,C,B,0,1/B.height); run(bl,B,D,1/B.width,0); run(bl,D,E_,0,1/D.height); run(bl,E_,D,1/D.width,0); cp.uniforms.b.value=B.texture; cp.uniforms.c.value=D.texture; run(cp,A,null); } }; })();

function size(){ const w=innerWidth||1,h=innerHeight||1; const pr=clamp((devicePixelRatio||1)*S.q,.6,2.2); ren.setPixelRatio(pr); ren.setSize(w,h,false); post.size(w*pr|0,h*pr|0); cam.aspect=w/h; cam.fov=w<h?68:55; cam.updateProjectionMatrix(); }
addEventListener('resize',size); 

/* ---- sky, light and sea ---- */
const ENV = {
  sunset:{top:'#4b5fa0',hor:'#ffae78',sun:'#ffb070',sunI:3.1,amb:1.5,az:.95,el:.24,stars:0,deep:'#1d4a6b',shal:'#e08a6c',near:120,far:620,amp:.35,ex:1.05},
  storm:{top:'#1f2b38',hor:'#54656f',sun:'#b4cbdc',sunI:1.5,amb:2.3,az:.5,el:.7,stars:0,deep:'#0e2430',shal:'#3d6470',near:30,far:330,amp:1.5,ex:1.15},
  dawn:{top:'#7f9cc4',hor:'#e9d8d8',sun:'#ffdcc0',sunI:2.1,amb:1.45,az:-.9,el:.42,stars:0,deep:'#1d4c63',shal:'#8fc0cc',near:40,far:560,amp:.2,ex:.92},
  day:{top:'#7ea6cc',hor:'#dbe7ee',sun:'#fff4e2',sunI:2.2,amb:1.5,az:-.5,el:.7,stars:0,deep:'#1a4f6b',shal:'#93c6d2',near:50,far:620,amp:.22,ex:.86},
  dusk:{top:'#4a5690',hor:'#f0b3a6',sun:'#ffb28a',sunI:2,amb:1.6,az:1.1,el:.2,stars:.25,deep:'#24476e',shal:'#b795a4',near:40,far:560,amp:.2,ex:.95},
  night:{top:'#0a1430',hor:'#2a4568',sun:'#a8c4ff',sunI:.7,amb:.75,az:.9,el:.8,stars:1,deep:'#0b2040',shal:'#3a6684',near:35,far:420,amp:.15,ex:1.05}
};
for(const e of Object.values(ENV)) for(const k of ['top','hor','sun','deep','shal']) e[k]=new T.Color(e[k]);
const U = { t:{value:0}, amp:{value:.3}, top:{value:new T.Color()}, hor:{value:new T.Color()}, sun:{value:new T.Color()}, dir:{value:V(0,1,0)}, stars:{value:0}, deep:{value:new T.Color()}, shal:{value:new T.Color()}, near:{value:50}, far:{value:300}, hmap:{value:null}, hs:{value:0}, flash:{value:0} };
const sunL = new T.DirectionalLight('#fff',3), hemi = new T.HemisphereLight('#fff','#776655',1);
sunL.castShadow = true; sunL.shadow.mapSize.set(2048,2048); sunL.shadow.bias=-.0006; sunL.shadow.normalBias=.04;
Object.assign(sunL.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:190});
function setEnv(a,b=a,k=0){
  const m = q => typeof a[q]==='number' ? lerp(a[q],b[q],k) : a[q].clone().lerp(b[q],k);
  for(const q of ['top','hor','sun','deep','shal']) U[q].value.copy(m(q));
  U.amp.value=m('amp'); U.stars.value=m('stars'); U.near.value=m('near'); U.far.value=m('far'); ren.toneMappingExposure=m('ex');
  const az=m('az'),el=m('el'); U.dir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  sunL.intensity=m('sunI'); hemi.intensity=m('amb')*(sky&&sky.visible?.5:1);
  sunL.color.copy(m('sun')); hemi.color.copy(m('top')).lerp(new T.Color('#fff'),.45); hemi.groundColor.copy(m('hor')).multiplyScalar(.6);
  if(!scene.fog) scene.fog=new T.Fog('#fff',1,2); scene.fog.color.copy(m('hor')); scene.fog.near=m('near'); scene.fog.far=m('far');
}
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
const TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const skyM = new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:U,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 top,hor,sun,dir;uniform float stars,t,flash;varying vec3 d;${NOISE}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
  float s=max(dot(n,dir),0.);c+=sun*(pow(s,6.)*.22+pow(s,60.)*.35);c+=sun*smoothstep(.9988,.9993,s)*2.2;
  vec2 q=n.xz/(max(n.y,0.)+.18)*1.6+t*.008;float cl=ns(q)*.55+ns(q*2.1)*.28+ns(q*4.3)*.17;cl=smoothstep(.52,.82,cl)*smoothstep(.02,.22,y);
  c=mix(c,mix(hor,sun,.35)*1.05,cl*.55);vec2 sp=vec2(atan(n.x,n.z)*38.,asin(clamp(n.y,0.,1.))*44.),g=floor(sp);vec2 so=vec2(h2(g+3.),h2(g+7.))*.6+.2;c+=stars*step(.86,h2(g))*smoothstep(.075,.0,length((fract(sp)-so)*vec2(max(.25,sqrt(1.-n.y*n.y)),1.)))*(.6+.4*sin(t*2.+h2(g)*40.))*(1.-smoothstep(.75,.95,n.y))*smoothstep(.04,.2,y);
  c+=flash*vec3(.5,.6,.75);gl_FragColor=vec4(c,1.);${TAIL}}` });
const WV = [[.8,.6,.11,1.1,1],[-.5,.86,.19,1.5,.55],[.95,-.3,.33,2.0,.28],[.1,-1,.52,2.6,.15]];
const waveH = (x,z) => WV.reduce((s,[a,b,f,w,m]) => s+Math.sin((x*a+z*b)*f+S.t*w)*m*U.amp.value,0);
const WGL = `vec3 wave(vec2 p){vec3 r=vec3(0);float q;${WV.map(([a,b,f,w,m])=>`q=(p.x*${a.toFixed(3)}+p.y*(${b.toFixed(3)}))*${f.toFixed(3)}+t*${w.toFixed(3)};r+=vec3(sin(q),cos(q)*(${(f*a).toFixed(4)}),cos(q)*(${(f*b).toFixed(4)}))*${m.toFixed(3)};`).join('')}return r*amp;}`.replace(/\(p\.x\*(-[\d.]+)/g,'(p.x*($1)');
const DEPTH = `float depth(vec2 p){if(hs<1.)return 9.;vec2 u=p/hs+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 9.;return 10.-texture2D(hmap,u).r*16.;}`;
const seaM = new T.ShaderMaterial({ uniforms:U, transparent:true, side:T.DoubleSide,
  vertexShader:`uniform float t,amp,hs;uniform sampler2D hmap;varying vec3 w;${WGL}${DEPTH}
  void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=wave(p.xz).x*clamp(depth(p.xz)*.35,.12,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform float t,amp,near,far,hs,flash;uniform vec3 top,hor,sun,dir,deep,shal;uniform sampler2D hmap;varying vec3 w;${WGL}${DEPTH}${NOISE}
  void main(){vec3 v=cameraPosition-w;float D=length(v);v/=D;vec3 q=wave(w.xz);float k=1./(1.+D*.025);
  vec2 a0=w.xz*1.7+t*.9;vec2 e=vec2(ns(a0)-ns(a0+vec2(.35,0)),ns(a0)-ns(a0+vec2(0,.35)))*.55*k;
  vec3 n=normalize(vec3(-q.y+e.x,1.,-q.z+e.y));if(!gl_FrontFacing)n=-n;float f=pow(1.-clamp(dot(v,n),0.,1.),3.5);
  float d=depth(w.xz);float sh=exp(-max(d,0.)*.55);vec3 c=mix(deep,shal,clamp(sh*.9+smoothstep(-.3,1.6,q.x)*.28,0.,1.));
  c=mix(c,mix(hor,top,.35),f*.75);vec3 r=reflect(-v,n);float s=max(dot(r,dir),0.);c+=sun*(pow(s,220.)*2.4+pow(s,24.)*.22);
  float fn=ns(w.xz*1.1+t*.35)*.6+ns(w.xz*3.1-t*.5)*.4;float fo=smoothstep(.55,.8,fn)*smoothstep(.55,1.5,q.x)*step(.8,amp)*.8;
  if(hs>1.)fo+=(1.-smoothstep(0.,.75,abs(d-.35-sin(t*.8+fn*5.)*.25)))*smoothstep(.3,.6,fn)*.9;
  fo=clamp(fo,0.,1.);c=mix(c,mix(vec3(.95),hor,.3),fo);c+=flash*.25;float a=max(mix(1.,.45,sh*step(1.,hs)),fo);
  c=mix(c,hor,smoothstep(near,far,D));gl_FragColor=vec4(c,a);${TAIL}}` });
const seaG = (() => { const g=new T.PlaneGeometry(2,2,170,170); g.rotateX(-Math.PI/2); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const f=u=>Math.sign(u)*(Math.abs(u)*70+Math.pow(Math.abs(u),4)*560); p.setXYZ(i,f(p.getX(i)),0,f(p.getZ(i))); } return g; })();
let sky, sea, pause, teamSheet, bagSheet;
// Reflections and soft light taken from the sky itself
const pm=new T.PMREMGenerator(ren),envS=new T.Scene(); envS.add(new T.Mesh(new T.SphereGeometry(80,32,20),skyM)); { const b=new T.Mesh(new T.SphereGeometry(79,24,8,0,Math.PI*2,Math.PI*.52,Math.PI*.48),new T.MeshBasicMaterial({side:T.BackSide,toneMapped:false})); envS.add(b); envS.b=b; } let envRT=null,envT=-9;
function envMap(force){ if(!sky||!sky.visible){ return; } if(!force&&S.t-envT<1.6&&S.t>=envT)return; envT=S.t; envS.b.material.color.copy(U.deep.value).lerp(U.hor.value,scene.userData.snow?.75:.25); const o=envRT; envRT=pm.fromScene(envS,0,1,200); scene.environment=envRT.texture; if(o)o.dispose(); }
function world(o={}){ // a fresh scene
  scene.traverse(n=>{ if(n.geometry&&n.geometry!==seaG&&n.geometry!==window.beamG){ if(!n.geometry.shared)n.geometry.dispose(); if(n.isSkinnedMesh)n.skeleton.dispose(); const m=n.material; if(m&&!m.shared&&m!==skyM&&m!==seaM&&!Array.isArray(m)){ if(m.map&&!m.map.keep)m.map.dispose(); m.dispose(); } } }); envT=-9; scene=new T.Scene(); cam.clear();
  Object.assign(S,{isle:false,hungry:false,base:0,clockOn:false,bliz:0,hut:null,fish:null,hares:[],prey:[],iceAt:null,inHut:false,onEat:null,onGain:null,radio:0,upd:[],boxes:[],circles:[],items:[],ship:null,pl:null,mate:null,mark:null,water:null,free:null,bound:null,rain:null,shot:null,drive:null,air:1,showAir:false,crowd:null,got:null,wantG:null,vm:null,busy:null,lastPick:S.t,ground:()=>0,fx:{shake:0,roll:0},camMax:null,fires:[],party:[],down:null,need:null,cold:0,warm:1,hp:S.hp??1});
  U.hs.value=0; U.flash.value=0; scene.add(sunL,sunL.target,hemi,cam);
  sky=new T.Mesh(new T.SphereGeometry(700,32,20),skyM); sky.frustumCulled=false; sky.renderOrder=-2; scene.add(sky); sky.visible=!o.dark;
  sea=new T.Mesh(seaG,seaM); sea.frustumCulled=false; sea.renderOrder=1; scene.add(sea); sea.visible=!o.dark;
  sunL.visible=!o.dark; $('tint').style.opacity=0; yaw=0; pitch=.05;
}
function rainFx(){ const n=1400,p=new Float32Array(n*6),s=[]; for(let i=0;i<n;i++)s.push([Math.random()*44-22,Math.random()*24,Math.random()*44-22]); const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(p,3));
  const m=new T.LineSegments(g,new T.LineBasicMaterial({color:'#b9d2de',transparent:true,opacity:.35,fog:false})); m.frustumCulled=false; scene.add(m); S.rain=m; const w=V();
  S.upd.push(dt=>{ if(!m.visible)return; cam.getWorldPosition(w); s.forEach((q,i)=>{ q[1]-=dt*27; q[0]+=dt*5; if(q[1]<0)q[1]+=24; if(q[0]>22)q[0]-=44; const x=w.x+q[0],y=w.y+q[1]-11,z=w.z+q[2]; p.set([x,y,z,x-.11,y+.62,z],i*6); }); g.attributes.position.needsUpdate=true; }); return m; }
function snowFx(){ const n=1500,p=new Float32Array(n*3),s=[]; for(let i=0;i<n;i++)s.push([Math.random()*50-25,Math.random()*26,Math.random()*50-25,Math.random()*6.3]); const c=document.createElement('canvas'); c.width=c.height=32; const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16); gr.addColorStop(0,'#fff'); gr.addColorStop(.4,'rgba(255,255,255,.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=gr; x.fillRect(0,0,32,32);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(p,3)); const m=new T.Points(g,new T.PointsMaterial({color:'#ffffff',size:.17,map:new T.CanvasTexture(c),transparent:true,opacity:.9,depthWrite:false,fog:false})); m.frustumCulled=false; scene.add(m); const w=V(),mod=(a,b)=>((a%b)+b)%b;
  S.upd.push(dt=>{ cam.getWorldPosition(w); for(let i=0;i<n;i++){ const q=s[i]; q[1]-=dt*(1.7+3.5*(S.bliz||0)); q[0]+=dt*(17*(S.bliz||0)+1.5+Math.sin(S.t+q[3])*.6); q[2]+=dt*Math.cos(S.t*.8+q[3])*.5; p[i*3]=w.x+mod(q[0]-w.x,50)-25; p[i*3+1]=w.y+mod(q[1]-w.y,26)-12; p[i*3+2]=w.z+mod(q[2]-w.z,50)-25; } g.attributes.position.needsUpdate=true; }); }
function flash(){ U.flash.value=.9; snd('thunder'); }

/* ---- time and dialogue ---- */
const wait = s => S.skip ? Promise.resolve() : new Promise(r=>S.timers.push({t:S.t+s,r}));
const until = f => new Promise(r=>S.timers.push({f,r}));
const lost=()=>!!S.loot.himLost, gone=w=>w==='him'?lost():['captain','cook','twinA','twinB'].includes(ACT[w]||w)&&(S.loot.dead||[]).includes(ACT[w]||w);
const VO={i:{},b:null,miss:new Set()}; let voSrc=null;
VO.p={}; async function loadVoices(){ try{ VO.i=await (await fetch('voices.json')).json(); await VO.need(0); }catch(e){ console.info('voices unavailable',e&&e.message); } }
VO.need=n=>{ const h=VO.p[n]; if(h){ h.t=performance.now(); return h.w; } const o=VO.p[n]={t:performance.now(),b:null}; const O=window.OfflineAudioContext||window.webkitOfflineAudioContext; o.w=fetch('voices/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((r,x)=>new O(1,1,32000).decodeAudioData(a,r,x))).then(b=>{ o.b=b; }).catch(()=>{ o.bad=true; }); const k=Object.keys(VO.p); if(k.length>6){ k.sort((a,b)=>VO.p[a].t-VO.p[b].t); delete VO.p[k[0]]; } return o.w; };
VO.ready=(who,txt)=>{ const v=VO.i[(who||'story')+'|'+txt]; if(!v)return true; const n=v[3],h=VO.p[n]; if(h&&(h.b||h.bad)){ h.t=performance.now(); return true; } return false; };
function stopVoice(){ if(voSrc){ try{ voSrc.stop(); }catch{} voSrc=null; } }
const ACT={'Captain Ode':'captain','Bea the cook':'cook',Milo:'twinA',Ines:'twinB',Nils:'nils',Amara:'amara',Viktor:'viktor',Tess:'tess'};
function speak(who,txt){ const v=VO.i[(who||'story')+'|'+txt]; stopVoice(); if(!v){ VO.miss.add((who||'story')+'|'+txt); return null; } const id=ACT[who]||who,actor=(S.actors?S.actors():[]).find(a=>a.id===id&&a.g.visible); const pk=VO.p[v[3]]; if(ac&&pk&&pk.b&&!muted){ const s=ac.createBufferSource(),g=ac.createGain(); s.buffer=pk.b; g.gain.value=1.5; let out=g; if(S.radio&&who==='Captain Ode'){ const f=ac.createBiquadFilter(),h=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1500; f.Q.value=1.6; h.type='highpass'; h.frequency.value=600; g.connect(f); f.connect(h); out=h; g.gain.value=3; } else if(!actor&&who&&(S.ch===1||S.ch===2)){ const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=who==='him'?1100:2600; g.connect(f); out=f; g.gain.value=2; } s.connect(g); out.connect(ac.destination); s.start(0,v[0],v[1]); voSrc=s; } return {actor,track:v[2],d:v[1]}; }
let bubSrc=null; function stopBubble(){ if(bubSrc){ try{ bubSrc.stop(); }catch{} bubSrc=null; } S.tkL=null; }
function bubble(who,txt,actor,ear){ const v=VO.i[who+'|'+txt]; stopBubble(); if(!v){ VO.miss.add(who+'|'+txt); return 0; } const pk=VO.p[v[3]]; if(!pk||!pk.b)VO.need(v[3]); S.tkL={actor,track:v[2],t0:S.t,k:0}; if(ac&&pk&&pk.b&&!muted){ const s=ac.createBufferSource(),g=ac.createGain(),p=actor.g.getWorldPosition(new T.Vector3()).distanceTo(ear); s.buffer=pk.b; g.gain.value=S.near?1.3/(1+p*.05):1.15/(1+p*.28); S.near=0; s.connect(g).connect(ac.destination); s.start(0,v[0],v[1]); bubSrc=s; } return v[1]; }
const lineOf=P=>S.line&&S.line.actor===P?S.line:S.tkL&&S.tkL.actor===P?S.tkL:null;
function say(who,txt){ if(!S.skip&&!gone(who)&&!VO.ready(who,txt)){ const k=S.tok,n=VO.i[(who||'story')+'|'+txt][3]; return VO.need(n).then(()=>k===S.tok?say(who,txt):new Promise(()=>{})); } { const v=VO.i[(who||'story')+'|'+txt]; if(v&&v[0]>95)VO.need(v[3]+1); } stopBubble(); if(S.skip||gone(who)) return Promise.resolve(); const el=$('say'); el.textContent=''; if(who){ const b=document.createElement('b'); b.textContent=STORY[who]?.name||who; el.append(b); } el.append(txt); const q=speak(who,txt); return new Promise(r=>S.line={t:S.t+(q?q.d+.38:1.5+txt.length*.055),t0:S.t,k:0,actor:q&&q.actor,track:q&&q.track,r}); }
async function chat(...l){ if(S.cut)return; for(const [w,x] of l) await say(w,x); }
function endLine(){ stopVoice(); const l=S.line; S.line=null; $('say').textContent=''; l&&l.r(); }
async function fade(to,s=1){ const f=$('fade'); if(S.skip) s=0; f.style.transition=`opacity ${s}s`; f.style.opacity=to; if(s) await wait(s); }
async function cut(fn){ S.cut=true; S.skip=false; S.act=false; S.line=null; stopVoice(); $('say').textContent=''; document.body.classList.add('cut'); $('hud').hidden=$('teamB').hidden=$('bagB').hidden=true; document.exitPointerLock?.(); $('skip').hidden=false; $('touch').hidden=true; await fn(); endCut(); }
function endCut(){ stopVoice(); S.cut=false; S.skip=false; S.shot=null; document.body.classList.remove('cut'); $('skip').hidden=true; $('say').textContent=''; S.line=null; $('hud').hidden=$('teamB').hidden=$('bagB').hidden=false; $('touch').hidden=!isTouch; }
function doSkip(){ if(!S.cut||S.skip)return; S.skip=true; $('fade').style.transition='none'; $('fade').style.opacity=1; $('card').style.opacity=0; const q=S.timers.filter(x=>!x.f); S.timers=S.timers.filter(x=>x.f); if(S.line)endLine(); q.forEach(x=>x.r()); }
function shot(a,b,la,lb,d=6,ship=false){ S.shot={a:V(...a),b:V(...b),la:V(...la),lb:V(...lb),t:S.t,d,ship}; return wait(d); }
async function card(h,p){ if(S.skip)return; const c=$('card'); c.children[0].textContent=h; c.children[1].textContent=p; c.style.opacity=1; await wait(2.8); c.style.opacity=0; await wait(.6); }
function goal(txt,list=[]){ const g=$('goal'); g.textContent=''; g.style.display=txt?'':'none'; if(!txt)return; const b=document.createElement('b'); b.textContent=txt; g.append(b); for(const [n,h,w] of list){ const s=document.createElement('span'); s.textContent=w>1?`${n} ${Math.min(h,w)}/${w}`:n; if(h>=w)s.className='ok'; g.append(s);} }

/* ---- input ---- */
let isTouch = matchMedia('(pointer:coarse)').matches, yaw=0, pitch=.3, lastLook=0; const K={}, inp={x:0,y:0,sx:0,sy:0,jump:0,dive:0};
addEventListener('keydown',e=>{ if(!$('title').hidden||!$('end').hidden||!$('teamS').hidden&&e.code!=='KeyT'&&e.code!=='Escape')return; if(!$('teamS').hidden)return teamSheet(false); if(!$('bagS').hidden){ if(/KeyI|Escape/.test(e.code))bagSheet(false); return; } if(e.code==='KeyI'&&!S.paused&&!S.cut)return bagSheet(true); if(!S.paused&&/Arrow|Space/.test(e.code))e.preventDefault(); if(e.repeat)return; if(e.code==='KeyT'&&!S.paused&&!S.cut)return teamSheet(true); if(e.code==='KeyP'||e.code==='Escape')return pause(!S.paused); if(S.paused)return; K[e.code]=1; if(S.pickKey&&/^(Digit|Numpad)[1-4]$/.test(e.code))return S.pickKey(+e.code.slice(-1)-1); if(S.cut)return; if(e.code==='KeyE')S.act=true; if(e.code==='KeyF')S.fire=true; });
addEventListener('keyup',e=>K[e.code]=0); addEventListener('blur',()=>{for(const k in K)K[k]=0;});
let drag=null; const cv=$('c');
cv.addEventListener('pointerdown',e=>{ document.activeElement?.blur?.(); if(e.pointerType==='touch'&&!isTouch){isTouch=true; $('touch').hidden=S.cut||S.paused;} if(e.pointerType==='mouse'&&document.pointerLockElement===cv&&!S.cut&&!S.paused)S.fire=true; if(e.pointerType==='mouse'&&!S.cut&&!S.paused&&!document.pointerLockElement){ try{ const p=cv.requestPointerLock?.(); p?.catch?.(()=>{}); }catch{} } drag={id:e.pointerId,x:e.clientX,y:e.clientY}; try{cv.setPointerCapture(e.pointerId)}catch{} });
addEventListener('mousemove',e=>{ if(document.pointerLockElement!==cv||S.cut||S.paused)return; yaw-=clamp(e.movementX,-120,120)*.0023; pitch=clamp(pitch+clamp(e.movementY,-120,120)*.0021,-1.35,1.35); lastLook=S.t; });
cv.addEventListener('pointermove',e=>{ if(document.pointerLockElement===cv)return; if(!drag||e.pointerId!==drag.id)return; const k=e.pointerType==='touch'?.0065:.0048; yaw-=(e.clientX-drag.x)*k; pitch=clamp(pitch+(e.clientY-drag.y)*k,-1.35,1.35); drag.x=e.clientX; drag.y=e.clientY; lastLook=S.t; });
for(const n of ['pointerup','pointercancel']) cv.addEventListener(n,()=>drag=null);
{ const s=$('stick'),n=s.firstChild; let id=null; const mv=e=>{ const r=s.getBoundingClientRect(); let x=(e.clientX-r.left-62)/50,y=(e.clientY-r.top-62)/50; const l=Math.hypot(x,y); if(l>1){x/=l;y/=l;} inp.sx=x; inp.sy=-y; n.style.transform=`translate(${x*36}px,${y*36}px)`; };
  s.onpointerdown=e=>{id=e.pointerId; s.setPointerCapture(id); mv(e);}; s.onpointermove=e=>{if(e.pointerId===id)mv(e);}; s.onpointerup=s.onpointercancel=()=>{id=null;inp.sx=inp.sy=0;n.style.transform='';};
  $('pE').onpointerdown=()=>S.act=true; $('pT').onpointerdown=()=>S.fire=true; for(const [b,k] of [['pJ','jump'],['pD','dive']]){ $(b).onpointerdown=e=>{inp[k]=1;$(b).setPointerCapture(e.pointerId)}; $(b).onpointerup=$(b).onpointercancel=()=>inp[k]=0; } }

/* ---- sound, all synthesised ---- */
let ac,mas,seaN,windN,noiseB,muted=false,mood='',nextN=0,beat=0;
const MOOD={ warm:[[57,64,69,73],[54,61,66,69],[50,57,62,66],[52,59,64,68]], tense:[[38,45,50,51],[38,44,50,53]], calm:[[55,62,67,71],[52,59,64,67],[48,55,60,64],[50,57,62,66]], night:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,59]] };
function audio(){ if(ac){ac.resume();return;} try{ ac=new (window.AudioContext||webkitAudioContext)(); mas=ac.createGain(); mas.gain.value=.55; mas.connect(ac.destination); noiseB=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate); const d=noiseB.getChannelData(0); let l=0; for(let i=0;i<d.length;i++){ l=l*.97+(Math.random()*2-1)*.03; d[i]=l*5; }
  const mk=(f,q,ty)=>{ const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=noiseB; s.loop=true; fl.type=ty; fl.frequency.value=f; fl.Q.value=q; g.gain.value=0; s.connect(fl).connect(g).connect(mas); s.start(); return g; }; seaN=mk(520,.4,'lowpass'); windN=mk(1500,.6,'bandpass'); }catch{ ac=null; } }
let ambNow=[0,0]; function ambience(s,w){ ambNow=[s,w]; if(!ac)return; seaN.gain.setTargetAtTime(s,ac.currentTime,1); windN.gain.setTargetAtTime(w,ac.currentTime,1); }
function tone(f,d,v,ty='sine',at=0,to){ if(!ac)return; const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at; o.type=ty; o.frequency.setValueAtTime(f,t); if(to)o.frequency.exponentialRampToValueAtTime(to,t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+Math.min(.04+d*.2,d/2)); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g).connect(mas); o.start(t); o.stop(t+d+.05); }
function burst(f,d,v){ if(!ac)return; const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime; s.buffer=noiseB; l.type='lowpass'; l.frequency.setValueAtTime(f,t); l.frequency.exponentialRampToValueAtTime(60,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(l).connect(g).connect(mas); s.loop=true; s.start(t,Math.random()); s.stop(t+d); }
const SFX={ pick(){tone(660,.18,.12,'triangle');tone(990,.3,.12,'triangle',.09)}, step(){burst(500,.09,.22)}, thunder(){burst(900,2.6,1.6)}, hit(){burst(700,.35,1);tone(110,.3,.3,'sine',0,50)}, crash(){burst(1600,3,2.4);tone(70,1.6,.6,'sawtooth',0,28)}, splash(){burst(2600,.7,.8)}, build(){[0,.16,.32].forEach(a=>tone(190,.1,.25,'square',a,90))}, air(){tone(420,.3,.12,'sine',0,900)}, beat(){tone(62,.16,.5);tone(54,.16,.4,'sine',.2)}, done(){[523,659,784,1047].forEach((f,i)=>tone(f,.5,.09,'triangle',i*.11))} };
const snd = n => SFX[n]();
function musicSynth(){ if(ac&&mas&&!muted)mas.gain.setTargetAtTime(S.line&&voSrc?.3:.55,ac.currentTime,.25); if(!ac||!MOOD[mood]||ac.currentTime<nextN)return; const m=MOOD[mood],c=m[(beat>>3)%m.length],hz=n=>440*2**((n-69)/12),te=mood==='tense'; if(beat%8===0)c.forEach(n=>tone(hz(n),4.6,te?.05:.035,te?'sawtooth':'triangle')); if(te){ if(beat%4===0)tone(hz(26),.3,.4); } else if((beat*5)%8<5)tone(hz(c[(beat*3)%4]+12),1.1,.035,'sine'); beat++; nextN=ac.currentTime+(te?.3:.5); }
// The recorded soundtrack: one loop per mood, faded into each other, quieter under speech
const TRK={warm:62.609,night:64,calm:58.182,tense:60.952,home:75.789},VOL={warm:.5,night:.55,calm:.5,tense:.5,home:.62},tb={}; let cur=null,musG=null;
function track(n){ if(tb[n])return tb[n].b; tb[n]={b:null}; fetch('music/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>tb[n].b=b).catch(()=>{ tb[n].bad=true; }); return null; }
function music(){ if(!ac)return; if(!musG){ musG=ac.createGain(); musG.connect(ac.destination); for(const n in TRK)track(n); } const t=ac.currentTime; musG.gain.setTargetAtTime(muted?0:S.line&&voSrc?.42:1,t,.3); if(!TRK[mood]||tb[mood]?.bad){ if(cur){ cur.g.gain.setTargetAtTime(0,t,.8); cur=null; } if(mood&&tb[mood]?.bad)musicSynth(); return; } const b=track(mood); if(!b)return; if(!cur||cur.n!==mood){ if(cur){ cur.g.gain.setTargetAtTime(0,t,1.1); const o=cur; setTimeout(()=>{ try{ o.s.forEach(x=>x.stop()); }catch{} },6000); } const g=ac.createGain(); g.gain.value=0; g.gain.setTargetAtTime(VOL[mood],t,1.2); g.connect(musG); cur={n:mood,g,s:[],next:t+.05}; } if(t>cur.next-.6){ const s=ac.createBufferSource(); s.buffer=b; s.connect(cur.g); s.start(Math.max(t,cur.next)); cur.s=[...cur.s.slice(-1),s]; cur.next+=TRK[mood]; if(cur.next<t)cur.next=t+TRK[mood]; } }
document.addEventListener('visibilitychange',()=>{ if(ac)document.hidden?ac.suspend():ac.resume(); });

size();
