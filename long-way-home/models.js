// Models: people, ship, island, props. Each object is merged into one coloured mesh.
let seed=7; const rnd=(a=1,b)=>{ seed=(seed*16807)%2147483647; const r=seed/2147483647; return b===undefined?r*a:a+r*(b-a); };
const G={ box:(w,h,d)=>new T.BoxGeometry(w,h,d), cyl:(a,b,h,n=10,open=false)=>new T.CylinderGeometry(a,b,h,n,1,open), sph:(r,a=14,b=10,...q)=>new T.SphereGeometry(r,a,b,...q), cap:(r,l)=>new T.CapsuleGeometry(r,l,5,12), tor:(r,t,a=Math.PI*2)=>new T.TorusGeometry(r,t,6,20,a), ico:(r,d=0)=>new T.IcosahedronGeometry(r,d), cone:(r,h,n=8)=>new T.ConeGeometry(r,h,n) };
class Kit{
  constructor(){ this.p=[]; this.n=[]; this.c=[]; }
  add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,jit=0){ const m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),Array.isArray(s)?V(...s):V(s,s,s)); if(g.index)g=g.toNonIndexed(); g.applyMatrix4(m); const a=g.attributes.position.array,b=g.attributes.normal.array,c=new T.Color(col); for(let i=0;i<a.length;i+=3){ this.p.push(a[i],a[i+1],a[i+2]); this.n.push(b[i],b[i+1],b[i+2]); const k=jit&&i%9===0?1+(rnd()-.5)*jit:this.k||1; this.k=k; this.c.push(c.r*k,c.g*k,c.b*k); } this.k=1; g.dispose(); return this; }
  quad(a,b,c,d,col){ const C=new T.Color(col),A=V(...a),B=V(...b),D=V(...d),n=B.clone().sub(A).cross(D.sub(A)).normalize(); for(const q of [a,b,c,a,c,d]){ this.p.push(...q); this.n.push(n.x,n.y,n.z); this.c.push(C.r,C.g,C.b); } return this; }
  geo(){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); return g; }
  mesh(o={}){ const m=new T.Mesh(this.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,...o})); m.castShadow=m.receiveShadow=true; return m; }
}
const glow=(col,i=2)=>new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:i});

/* ---- people ---- */
let person=function(L,hat=false){
  if(L.coat) L={...L,top:L.coat,belt:null,gold:false,collar:null,sleeve:L.coat,shoes:'#5a4030',fur:'#f1e6d2'};
  const g=new T.Group(),b=new T.Group(); g.add(b); const dark=c=>'#'+new T.Color(c).multiplyScalar(.72).getHexString();
  const part=(k,x,y,z,par=b)=>{ const p=new T.Group(); p.position.set(x,y,z); p.add(k.mesh({roughness:.75})); par.add(p); return p; };
  const w=L.style==='long'?.92:1.08;
  // torso: hips, waist, chest
  const t=new Kit(); t.add(G.sph(.17),L.legs,0,-.02,0,0,0,0,[1.02,.75,.78]); t.add(G.cyl(.135*w,.16,.24,16),L.top,0,.13,0,0,0,0,[1,1,.74]); t.add(G.cap(.155*w,.12),L.top,0,.3,0,0,0,0,[1.08,1,.74]);
  if(L.belt){ t.add(G.cyl(.168,.17,.045,18),L.belt,0,.045,0,0,0,0,[1,1,.78]); t.add(G.box(.07,.05,.02),'#d9b25a',0,.045,.135); }
  t.add(G.cyl(.052,.06,.12,12),L.skin,0,.49,0);
  if(L.collar){ t.add(G.box(.11,.025,.09),L.collar,-.065,.45,.075,.5,.35,-.35); t.add(G.box(.11,.025,.09),L.collar,.065,.45,.075,.5,-.35,.35); for(const y of [.36,.28,.2]) t.add(G.sph(.013,8,6),'#a8926c',0,y,.122); t.add(G.tor(.062,.006),'#2d2a2c',0,.475,.012,1.35); }
  if(L.gold){ t.add(G.tor(.07,.005),'#e0b552',0,.45,.028,1.05); t.add(G.sph(.012,8,6),'#e0b552',0,.41,.105); t.add(G.box(.12,.02,.02),L.skin,0,.43,.095,.3); }
  if(L.fur){ t.add(G.cyl(.2,.225,.3,18),L.top,0,.02,0,0,0,0,[1.02,1,.86]); t.add(G.cap(.18,.16),L.top,0,.26,0,0,0,0,[1.1,1,.84]); for(const y of [.12,.24])t.add(G.tor(.2,.008),dark(L.top),0,y,0,Math.PI/2,0,0,[1.02,.86,1]); t.add(G.box(.02,.42,.02),'#e8e2d4',0,.17,.18); t.add(G.tor(.105,.05),L.fur,0,.455,.005,1.5); t.add(G.cyl(.225,.23,.05,18),L.fur,0,-.13,0,0,0,0,[1.02,1,.88]); }
  const torso=part(t,0,.86,0);
  const leg=x=>{ const a=new Kit(),wide=L.wide; a.add(G.cyl(.088,wide?.1:.075,.4,12),L.legs,0,-.2,0); const h=part(a,x,.84,0); const c=new Kit(); c.add(G.sph(wide?.1:.075,12,8),L.legs,0,0,0); c.add(G.cyl(wide?.1:.073,wide?.125:.06,.35,12),L.legs,0,-.17,0); c.add(G.sph(.07,12,8),L.shoes,0,-.39,.04,0,0,0,[.85,.55,1.5]); c.add(G.box(.11,.03,.22),dark(L.shoes),0,-.425,.04); h.knee=part(c,0,-.4,0,h); return h; };
  const arm=x=>{ const a=new Kit(); a.add(G.sph(.07,12,8),L.top,0,0,0); a.add(G.cyl(.062,L.gold?.07:.066,.15,12),L.top,0,-.07,0); a.add(G.cyl(L.sleeve?.068:.04,L.sleeve?.062:.037,.16,10),L.sleeve||L.skin,0,-.18,0); const s=part(a,x,.35,0,torso); const f=new Kit(); f.add(G.sph(L.sleeve?.062:.038,10,8),L.sleeve||L.skin,0,0,0); f.add(G.cyl(L.sleeve?.062:.036,L.sleeve?.056:.028,.2,10),L.sleeve||L.skin,0,-.1,0); if(L.fur)f.add(G.tor(.052,.022),L.fur,0,-.195,0,1.57); f.add(G.sph(.042,10,8),L.skin,0,-.235,.005,0,0,0,[.8,1.15,.6]); if(L.gold)f.add(G.tor(.034,.006),'#e8d6b0',0,-.18,0,1.57); s.elbow=part(f,0,-.26,0,s); return s; };
  // head
  const h=new Kit(),S_=L.skin; h.add(G.sph(.165,24,18),S_,0,.12,0,0,0,0,[.94,1.08,.96]); h.add(G.sph(.1,16,12),S_,0,.02,.045,0,0,0,[1,.75,.9]); h.add(G.sph(.022,10,8),S_,0,.09,.165,0,0,0,[.85,1,1]);
  for(const s of [-1,1]){ h.add(G.sph(.034,14,10),'#fffaf4',s*.06,.13,.135,0,0,0,[1,.95,.5]); h.add(G.sph(.021,12,10),L.eyes||'#33241c',s*.058,.128,.15,0,0,0,[1,1.1,.5]); h.add(G.sph(.01,8,6),'#120c0a',s*.058,.128,.159,0,0,0,[1,1,.4]); h.add(G.sph(.005,6,5),'#ffffff',s*.058+.007,.137,.163); h.add(G.box(.062,.013,.014),L.brow||L.hair,s*.062,.184,.147,0,s*.3,s*-.1); if(L.style==='long')h.add(G.box(.07,.008,.012),'#1c1210',s*.062,.158,.153,0,s*.3,s*-.12); h.add(G.sph(.03,10,8),S_,s*.155,.1,-.005,0,0,0,[.5,1.1,.8]); h.add(G.sph(.026,10,8),new T.Color(S_).lerp(new T.Color('#f08a80'),.4),s*.09,.075,.12,0,s*.5,0,[1,.6,.35]); }
  h.add(G.tor(.034,.009,Math.PI),L.lips||'#b9695f',0,.052,.137,.1,0,Math.PI,[1,.55,1]);
  if(L.stubble) h.add(G.sph(.103,18,10,0,Math.PI*2,Math.PI*.55,Math.PI*.45),new T.Color(S_).lerp(new T.Color(L.hair),.24),0,.018,.045,0,0,0,[1.01,.78,.92]);
  const H=L.hair;
  if(L.style!=='bald') h.add(G.sph(.182,24,14,0,Math.PI*2,0,Math.PI*.52),H,0,.135,-.018,-.38,0,0,[.98,1.08,1]);
  if(L.style==='long'){ // long, centre-parted, falling past the shoulders
    h.add(G.sph(.155,16,14),H,0,.06,-.075,0,0,0,[1.08,1.25,.75]); h.add(G.cap(.115,.34),H,0,-.18,-.105,.06,0,0,[1.3,1,.55]);
    for(const s of [-1,1]){ h.add(G.cap(.05,.36),H,s*.15,-.09,.0,-.08,0,s*.06,[.85,1,1.1]); h.add(G.cap(.036,.26),H,s*.135,-.17,.075,-.1,0,s*.04); h.add(G.sph(.085,12,10),H,s*.085,.225,.09,.2,0,s*-.75,[1.15,.42,.75]); if(L.gold)h.add(G.tor(.018,.004),'#e0b552',s*.162,.05,.03,0,.6); } }
  if(L.style==='swept'){ // full on top, fringe swept to one side
    h.add(G.sph(.12,14,10),H,0,.09,-.09,0,0,0,[1.25,1.2,.85]); h.add(G.sph(.13,14,10),H,-.02,.27,.01,0,0,.12,[1.2,.55,1.15]);
    h.add(G.sph(.12,18,12),H,.03,.222,.085,.35,0,-.32,[1.35,.5,.72]); h.add(G.sph(.075,14,10),H,-.09,.235,.09,.2,0,.5,[1.2,.55,.8]); h.add(G.cap(.026,.1),H,.115,.18,.115,.3,0,.5,[1.2,1,.7]); h.add(G.cap(.022,.09),H,.06,.2,.15,.3,0,.95,[1.2,1,.6]); for(const s of[-1,1])h.add(G.cap(.022,.06),H,s*.155,.13,.04); }
  if(L.style==='short'){ h.add(G.sph(.12,12,10),H,0,.1,-.08,0,0,0,[1.25,1.15,.85]); }
  if(L.style==='cap'){ h.add(G.cyl(.19,.18,.09,18),'#f5f2ea',0,.27,0); h.add(G.cyl(.18,.185,.03,18),'#1c2f4a',0,.22,0); h.add(G.box(.2,.015,.1),'#1c2f4a',0,.205,.19,.25); h.add(G.sph(.1,14,10),'#e8e4dc',0,.0,.06,0,0,0,[1.1,.8,.95]); }
  const head=part(h,0,.53,0,torso); head.scale.setScalar(1.1);
  const o=new Kit(),br='#8a6a48',cr='#e2d3bb'; // the otter hat
  o.add(G.sph(.215,22,16,0,Math.PI*2,0,Math.PI*.56),br,0,.15,-.015,-.22,0,0,[1,1.2,1]); o.add(G.sph(.15,16,12),br,0,.05,-.1,0,0,0,[1.25,1.2,.75]); o.add(G.tor(.185,.032),br,0,.215,.03,1.28,0,0); o.add(G.sph(.125,16,12),cr,0,.315,.105,-.5,0,0,[1.15,.75,.6]); o.add(G.sph(.035,12,8),'#4a2a20',0,.375,.165,0,0,0,[1.4,.8,.8]); o.add(G.sph(.026,10,8),'#4a2a20',0,.3,.18,0,0,0,[1.1,.8,.5]);
  for(const s of [-1,1]){ o.add(G.sph(.05,12,8),br,s*.155,.36,-.02,0,0,0,[1,1,.6]); o.add(G.sph(.016,8,6),'#1c1210',s*.095,.36,.13); o.add(G.cap(.045,.42),br,s*.19,-.14,.02,0,0,s*.03,[1.1,1,.7]); o.add(G.sph(.07,12,10),br,s*.2,-.44,.03,0,0,0,[1,1.2,.6]); o.add(G.sph(.028,10,8),'#d9b98e',s*.2,-.46,.068,0,0,0,[1,1.1,.3]); }
  const hatM=o.mesh({roughness:1}); hatM.visible=hat; head.add(hatM);
  const P={ g,b,torso,head,hat:hatM, lA:arm(-.2*w),rA:arm(.2*w), lL:leg(-.085),rL:leg(.085), ph:0,pose:'stand',pos:g.position,spd:0,vy:0,seed:Math.random()*9 };
  g.scale.setScalar(L.tall||1); return P;
};
let animate=function(P,dt){ // pose blending
  const t=S.t+P.seed,k=1-Math.exp(-dt*12); P.ph+=dt*(3+P.spd*1.9); const s=Math.sin(P.ph),c=Math.cos(P.ph),m=clamp(P.spd/5,0,1); let q={by:0,bx:0,tx:0,tz:0,hx:0,hy:0,la:0,ra:0,lz:-.12,rz:.12,le:-.15,re:-.15,ll:0,rl:0,lk:0,rk:0,y:0};
  if(P.pose==='stand'){ if(P.spd>.15){ const a=.45+m*.5; Object.assign(q,{la:-s*a*.9,ra:s*a*.9,ll:s*a,rl:-s*a,lk:Math.max(0,-c)*a*1.25,rk:Math.max(0,c)*a*1.25,le:-.35-m,re:-.35-m,tx:.05+m*.15,y:Math.abs(c)*.045*(.5+m)}); } else Object.assign(q,{tx:Math.sin(t*1.6)*.012,hy:Math.sin(t*.5)*.18,la:Math.sin(t*1.6)*.03,ra:-Math.sin(t*1.6)*.03}); }
  if(P.pose==='stand'&&P.cold&&P.spd<.3) Object.assign(q,{la:-.95,ra:-.95,lz:.42,rz:-.42,le:-1.35,re:-1.35,tx:.14+Math.sin(t*38)*.012,hx:.12}); if(P.pose==='sit') Object.assign(q,{y:-.62,ll:-1.45,rl:-1.45,lk:1.15,rk:1.15,la:-.6,ra:-.6,le:-.7,re:-.7,hy:Math.sin(t*.4)*.2});
  if(P.pose==='lie') Object.assign(q,{bx:-1.5,y:.12,lz:-.9,rz:.7,ll:.1,lk:.3});
  if(P.pose==='swim'){ const a=Math.sin(t*4); Object.assign(q,{bx:1.25,y:.35,la:-2.2+a*.8,ra:-2.2+a*.8,lz:-.5-a*.5,rz:.5+a*.5,ll:Math.sin(t*9)*.35,rl:-Math.sin(t*9)*.35,hx:-.6}); }
  if(P.pose==='rise'){ const a=Math.sin(t*5); Object.assign(q,{bx:.12,la:-2.7+a*1.1,ra:-2.7+a*1.1,lz:-.35,rz:.35,ll:Math.sin(t*9)*.45,rl:-Math.sin(t*9)*.45,hx:-.35,lk:.3,rk:.3}); }
  if(P.pose==='drift') Object.assign(q,{bx:-.9,la:-1.9+Math.sin(t)*.2,ra:-1.7,lz:-.7,rz:.7,ll:-.35,rl:.1,lk:.5,rk:.3,hx:-.3});
  if(P.pose==='panic') Object.assign(q,{la:-2.8+Math.sin(t*13)*.35,ra:-2.8-Math.sin(t*13)*.35,le:-.5,re:-.5,ll:s*.7,rl:-s*.7,lk:Math.max(0,-c),rk:Math.max(0,c)});
  if(P.pose==='wave') Object.assign(q,{ra:-2.75,rz:.35+Math.sin(t*7)*.4,re:-.2});
  if(P.pose==='point') Object.assign(q,{ra:-1.55,re:0});
  if(P.pose==='hug') Object.assign(q,{la:-1.35,ra:-1.35,lz:.35,rz:-.35,le:-.7,re:-.7,tx:.08,hx:.15});
  if(P.pose==='rail') Object.assign(q,{la:-.75,ra:-.75,le:-.85,re:-.85,tx:.12,hy:P.look||0});
  const j=P.j||(P.j={...q}); for(const n in q) j[n]+=(q[n]-j[n])*k;
  P.b.position.y=j.y; P.b.rotation.x=j.bx; P.torso.rotation.set(j.tx,0,j.tz); P.head.rotation.set(j.hx,j.hy,0); P.lA.rotation.set(j.la,0,j.lz); P.rA.rotation.set(j.ra,0,j.rz); P.lA.elbow.rotation.x=j.le; P.rA.elbow.rotation.x=j.re; P.lL.rotation.x=j.ll; P.rL.rotation.x=j.rl; P.lL.knee.rotation.x=j.lk; P.rL.knee.rotation.x=j.rk;
};
// passengers and crew with names
const FOLK={ captain:{name:'Captain Ode',look:{stubble:2,skin:'#c98f6b',hair:'#e8e4dc',style:'cap',coat:'#24405f',top:'#24405f',legs:'#1f2a3a',shoes:'#22201f',brow:'#d8d2c6'}}, cook:{name:'Bea the cook',look:{skin:'#8a5a40',hair:'#1d1514',style:'short',curl:true,femme:true,eyes:'#2a1810',coat:'#8c4a6e',top:'#f4f1ea',legs:'#b8483e',shoes:'#2b2624',lips:'#a04a48'}}, twinA:{name:'Milo',look:{skin:'#f0c9a8',hair:'#c9793c',style:'short',coat:'#4f9d8a',top:'#4f9d8a',legs:'#3c4658',shoes:'#f0ece2'}}, twinB:{name:'Ines',look:{skin:'#d8a17c',hair:'#3a2a22',style:'long',femme:true,coat:'#e5b445',top:'#e5b445',legs:'#54406e',shoes:'#f0ece2'}} };

/* ---- the ship ---- */
const halfW = z => z<8?5.4:5.4*Math.sqrt(Math.max(0,1-((z-8)/16)**2));
function plankTex(){ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); for(let i=0;i<8;i++){ const l=52+rnd(12); x.fillStyle=`hsl(${33+rnd(5)} 36% ${l+12}%)`; x.fillRect(i*32,0,32,256); x.strokeStyle='rgba(70,40,20,.16)'; for(let j=0;j<5;j++){ x.beginPath(); const a=i*32+rnd(32); x.moveTo(a,0); x.bezierCurveTo(a+rnd(-5,5),80,a+rnd(-5,5),170,a,256); x.stroke(); } x.fillStyle='rgba(50,26,14,.55)'; x.fillRect(i*32,0,1.6,256); x.fillRect(i*32,(i*97)%256,32,1.6); } const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; }
function makeShip(){
  const g=new T.Group(),k=new Kit(),wh='#f6f1e6',na='#20405e',rd='#c9503c'; const Z=[]; for(let z=-20;z<=24;z+=z<8?4:1)Z.push(z);
  const ring=z=>{ const w=Math.max(halfW(z),.03),b=z>8?(z-8)/16:0; return [[w,.6+b*.5],[w,0],[w*.96,-1],[w*.93,-1.25],[w*(.8-b*.35),-3.3],[w*.35,-4.6],[0,-4.8+b*1.5]]; };
  const cols=[wh,wh,rd,na,na,na];
  for(let i=0;i<Z.length-1;i++){ const a=ring(Z[i]),b=ring(Z[i+1]); for(let j=0;j<6;j++) for(const s of [-1,1]) k.quad([a[j][0]*s,a[j][1],Z[i]],[b[j][0]*s,b[j][1],Z[i+1]],[b[j+1][0]*s,b[j+1][1],Z[i+1]],[a[j+1][0]*s,a[j+1][1],Z[i]],cols[j]); }
  const st=ring(-20); for(let j=0;j<6;j++) k.quad([st[j][0],st[j][1],-20],[-st[j][0],st[j][1],-20],[-st[j+1][0],st[j+1][1],-20],[st[j+1][0],st[j+1][1],-20],cols[j]);
  const railBar=(x0,z0,x1,z1,y)=>{ const d=Math.hypot(x1-x0,z1-z0); k.add(G.cyl(.035,.035,d,6),y>.95?'#8a4b2c':wh,(x0+x1)/2,y,(z0+z1)/2,Math.PI/2,0,-Math.atan2(x1-x0,z1-z0)); };
  for(let i=0;i<Z.length-1;i++) for(const s of [-1,1]){ const a=halfW(Z[i])*.985*s,b=halfW(Z[i+1])*.985*s; railBar(a,Z[i],b,Z[i+1],1.12); railBar(a,Z[i],b,Z[i+1],.86); k.add(G.cyl(.035,.035,.6,6),wh,a,.85,Z[i]); }
  railBar(-5.4,-20,5.4,-20,1.12); railBar(-5.4,-20,5.4,-20,.86);
  // cabin and wheelhouse
  k.add(G.box(6.2,2.9,11),wh,0,1.45,-9.5); k.add(G.box(6.6,.14,11.5),'#d8cfbf',0,2.96,-9.5); k.add(G.box(6.24,.35,11.04),na,0,.18,-9.5);
  k.add(G.box(4.4,2.2,4),wh,0,4.1,-6.4); k.add(G.box(5,.14,4.7),rd,0,5.25,-6.3); k.add(G.cyl(.7,.85,2.8,16),rd,0,4.4,-12); k.add(G.cyl(.72,.72,.5,16),'#23262c',0,5.6,-12); k.add(G.cyl(.71,.75,.35,16),wh,0,4.9,-12);
  k.add(G.box(1.2,2.1,.08),'#7a4a2c',0,1.05,-3.97); k.add(G.sph(.05,8,6),'#d9b25a',.42,1.05,-3.9);
  k.add(G.cyl(.09,.14,9,10),'#a8683c',0,4.5,8); k.add(G.cyl(.05,.07,4.4,8),'#a8683c',0,7.2,8,0,0,Math.PI/2);
  for(const s of [-1,1]){ k.add(G.cap(.5,2),'#e9813f',s*3,3.55,-14,Math.PI/2,0,0,[1,1,.7]); for(const z of [-12.5,-6.5]){ k.add(G.tor(.33,.085),rd,s*3.18,1.45,z,0,Math.PI/2); } k.add(G.box(.6,.45,2.2),'#a8683c',s*4.75,.35,-6.5-(s>0?0:9)); }
  k.add(G.box(3,.45,.6),'#a8683c',2.2,.3,-19); k.add(G.cyl(.32,.38,.55,12),'#5d656e',0,.28,21); // stern bench, capstan
  g.add(k.mesh());
  const dk=new T.Shape(); dk.moveTo(-5.3,-20); for(const z of Z)dk.lineTo(-halfW(z)*.985,z); for(const z of [...Z].reverse())dk.lineTo(halfW(z)*.985,z); const dg=new T.ShapeGeometry(dk); dg.rotateX(Math.PI/2); const dn=dg.attributes.normal; for(let i=0;i<dn.count;i++)dn.setXYZ(i,0,1,0); const tx=plankTex(); tx.repeat.set(.42,.18);
  const deck=new T.Mesh(dg,new T.MeshStandardMaterial({map:tx,roughness:.7,side:T.DoubleSide})); deck.receiveShadow=true; deck.position.y=.01; g.add(deck);
  const wm=glow('#ffd58a',1.6); const win=(w,h,x,y,z,ry=0)=>{ const m=new T.Mesh(G.box(w,h,.06),wm); m.position.set(x,y,z); m.rotation.y=ry; g.add(m); };
  for(const x of [-1.9,1.9])win(1,.8,x,1.75,-3.98); for(const z of [-14,-10.6,-8.6,-4.9])for(const s of[-1,1])win(.9,.7,s*3.12,1.75,z,Math.PI/2); for(const x of [-1.4,0,1.4])win(1.15,.95,x,4.35,-4.38); for(const s of[-1,1])win(2.6,.95,s*2.22,4.35,-6.3,Math.PI/2);
  // festoon lights, mast to wheelhouse and bow
  const bulbs=[]; const str=(a,b,n)=>{ for(let i=0;i<=n;i++){ const u=i/n; bulbs.push([lerp(a[0],b[0],u),lerp(a[1],b[1],u)-Math.sin(u*Math.PI)*1.1,lerp(a[2],b[2],u)]); } }; for(const s of[-1,1]){ str([0,8.6,8],[s*2.3,5.2,-4.2],13); str([0,8.6,8],[s*.6,1.5,23],14); }
  const bm=glow('#ffe2a4',3),im=new T.InstancedMesh(G.sph(.07,8,6),bm,bulbs.length); bulbs.forEach((b,i)=>im.setMatrixAt(i,new T.Matrix4().setPosition(...b))); g.add(im);
  const lamp=new T.PointLight('#ffc476',26,18,1.8); lamp.position.set(0,4,3); g.add(lamp);
  const boxes=[[-3.1,3.1,-15,-4,0,3],[-.16,.16,7.84,8.16,0,9],[4.4,5.1,-7.6,-5.4,0,.58],[-5.1,-4.4,-16.6,-14.4,0,.58],[.7,3.7,-19.3,-18.7,0,.53],[-.36,.36,20.6,21.4,0,.56]].map(([x0,x1,z0,z1,y0,y1])=>({x0,x1,z0,z1,y0,y1}));
  return { g,bm,wm,lamp,boxes };
}
const crate=(s=1,c='#b98048')=>{ const k=new Kit(); k.add(G.box(s,s,s),c); const e='#8a5a30',t=s*.1; for(const a of[-1,1])for(const b of[-1,1]){ k.add(G.box(s*1.03,t,t),e,0,a*s*.47,b*s*.47); k.add(G.box(t,s*1.03,t),e,a*s*.47,0,b*s*.47); k.add(G.box(t,t,s*1.03),e,a*s*.47,b*s*.47,0); } k.add(G.box(s*1.02,s*1.15,t),e,0,0,0,.78); return k.mesh(); };
const barrel=()=>{ const k=new Kit(); k.add(G.cyl(.34,.34,.9,14),'#a5673a',0,0,0,0,0,0,1); k.add(G.sph(.4,14,10),'#a5673a',0,0,0,0,0,0,[1,1.05,1]); for(const y of[-.27,.27])k.add(G.tor(.365,.03),'#4c525a',0,y,0,Math.PI/2); return k.mesh(); };

/* ---- things to pick up ---- */
function prop(n){ const k=new Kit(),b='#8a5a34'; ({
  rope(){ for(let i=0;i<4;i++)k.add(G.tor(.26-i*.012,.045),'#d9bd84',0,.05+i*.075,0,Math.PI/2); }, torch(){ k.add(G.cyl(.05,.05,.32,10),'#d8412f',0,.1,0,0,0,1.57); k.add(G.cyl(.085,.055,.1,12),'#33383f',.2,.1,0,0,0,-1.57); k.add(G.cyl(.075,.075,.02,12),'#fff0b0',.255,.1,0,0,0,1.57); },
  aid(){ k.add(G.box(.46,.3,.2),'#f7f4ee',0,.15,0); k.add(G.box(.2,.06,.22),'#d8412f',0,.16,0); k.add(G.box(.06,.2,.22),'#d8412f',0,.16,0); k.add(G.tor(.07,.014,Math.PI),'#555',0,.3,0); }, blanket(){ for(let i=0;i<3;i++)k.add(G.box(.55,.1,.4),['#c8503c','#f1e3c8','#3b6e8c'][i],0,.06+i*.1,0); },
  matches(){ k.add(G.box(.26,.09,.17),'#d8412f',0,.06,0); k.add(G.box(.18,.092,.1),'#ffe08a',0,.062,0); }, water(){ k.add(G.cyl(.12,.12,.34,14),'#63b6d6',0,.17,0); k.add(G.cyl(.05,.09,.1,12),'#63b6d6',0,.38,0); k.add(G.cyl(.055,.055,.05,12),'#f7f4ee',0,.44,0); },
  crowbar(){ k.add(G.cyl(.03,.03,.9,8),'#c8412f',0,.06,0,0,0,1.57); k.add(G.tor(.08,.03,Math.PI),'#c8412f',.45,.06,.08,1.57,0,-1.57); }, flare(){ k.add(G.cyl(.05,.05,.35,10),'#ff6a3c',0,.1,0,0,0,1.4); k.add(G.box(.08,.22,.07),'#33383f',-.12,.0,0,0,0,.3); }, food(){ for(const x of[-.12,.12])k.add(G.cyl(.1,.1,.24,14),'#d8a13c',x,.12,0); k.add(G.cyl(.1,.1,.24,14),'#5b9a6a',0,.36,0); },
  hat(){ k.add(G.sph(.22,16,12,0,6.3,0,1.7),'#8a6a48',0,.12,0); k.add(G.sph(.12,12,10),'#e2d3bb',0,.2,.13,0,0,0,[1.1,.8,.7]); k.add(G.sph(.035,8,6),'#4a2a20',0,.26,.22); for(const s of[-1,1])k.add(G.sph(.05,8,6),'#8a6a48',s*.16,.3,0); },
  wood(){ for(const [x,y,r]of[[-.09,.07,.1],[.1,.07,-.12],[0,.2,.05]])k.add(G.cyl(.06,.07,.95,7),b,x,y,0,1.57,0,r); }, stone(){ k.add(G.ico(.24,0),'#9a9c98',0,.12,0,0,0,0,[1.2,.75,1],.2); }, berry(){ for(let i=0;i<7;i++){ const a=i*.9; k.add(G.cyl(.012,.02,.6,5),'#5a4030',Math.sin(a)*.1,.28,Math.cos(a)*.1,Math.cos(a)*.4,0,-Math.sin(a)*.4); for(let j=0;j<4;j++)k.add(G.sph(.05,8,6),'#d8303a',Math.sin(a+j)*(.12+j*.04),.28+j*.1,Math.cos(a+j)*(.12+j*.04)); } },
  log(){ k.add(G.cyl(.16,.18,2,9),'#8a5e3a',0,.17,0,1.57); for(const s of[-1,1])k.add(G.cyl(.13,.13,.02,9),'#dcb98a',0,.17,s*1.0,1.57); }, vine(){ for(let i=0;i<4;i++)k.add(G.tor(.2-i*.02,.028),'#5f9a4a',rnd(.06),.05+i*.05,0,1.5+rnd(.2)); k.add(G.sph(.06,6,4),'#7cb85a',.2,.15,0,0,0,0,[1,.3,.6]); }, cloth(){ k.add(G.box(.9,.1,.6),'#f3ead6',0,.07,0,0,.2); k.add(G.box(.6,.1,.5),'#e8dcc2',.05,.16,0,0,-.3); },
  stick(){ k.add(G.cyl(.018,.026,.95,7),'#6d4c34',0,.04,0,1.57,.2); k.add(G.cyl(.01,.015,.35,6),'#6d4c34',.09,.06,.12,1.3,1.1); }, axe(){ k.add(G.cyl(.017,.021,.62,9),'#7a5638',0,0,0); k.add(G.ico(.085,1),'#8d9299',.055,.24,0,0,0,.2,[1.25,.72,.36],.1); for(let i=0;i<4;i++)k.add(G.tor(.034,.009),'#d9bd84',.005,.2+i*.022,0,1.57,.2); }, rakija(){ k.add(G.cyl(.07,.07,.2,18),'#cfe3dc',0,.1,0,0,0,0,[1,1,.6]); k.add(G.cyl(.022,.05,.06,14),'#cfe3dc',0,.23,0); k.add(G.cyl(.025,.025,.04,12),'#8a5a34',0,.275,0); k.add(G.box(.1,.09,.005),'#f3ead6',0,.1,.043); },
  bottle(){ k.add(G.cyl(.075,.075,.24,12),'#7fc7a4',0,.12,0); k.add(G.cyl(.03,.07,.09,12),'#7fc7a4',0,.28,0); k.add(G.cyl(.032,.032,.05,8),'#b98048',0,.34,0); k.add(G.cyl(.035,.035,.18,8),'#fff3d4',0,.12,.045); }
 })[n](); return k.mesh(n==='bottle'?{emissive:'#3a7a60',emissiveIntensity:.5}:{}); }
window.beamG=new T.CylinderGeometry(.22,.3,2.6,14,1,true); const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:U.t},vertexShader:`varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float t;varying float y;void main(){gl_FragColor=vec4(1.,.72,.36,(1.-y)*(1.-y)*(.34+.1*sin(t*3.)));}`});

/* ---- island ---- */
const h2=(x,z)=>{ const s=Math.sin(x*127.1+z*311.7)*43758.5453; return s-Math.floor(s); };
const n2=(x,z)=>{ const i=Math.floor(x),j=Math.floor(z); let f=x-i,g=z-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return lerp(lerp(h2(i,j),h2(i+1,j),f),lerp(h2(i,j+1),h2(i+1,j+1),f),g); };
function islandH(I,x,z){ const dx=x-I.x,dz=z-I.z,r=Math.hypot(dx,dz),a=Math.atan2(dx,dz),R=I.r*(1+.1*Math.sin(a*3+I.s)+.06*Math.sin(a*5+I.s*2)),d=1-r/R; if(d<-.6)return -10; if(d<0)return Math.max(-10,d*I.r*.3); const beach=ss(0,.2,d)*1.7,forest=ss(.17,.42,d)*(1.6+n2(x*.06+9+I.s,z*.06)*3.6+n2(x*.19,z*.19+I.s)*.8); return beach+forest+(I.hill?I.hill*Math.exp(-((dx-I.hx)**2+(dz-I.hz)**2)/(2*I.hs**2)):0); }
const MAIN={x:0,z:0,r:114,s:1.3,hill:21,hx:9,hz:-40,hs:20};
function makeTerrain(list,sz,n,step){
  const H=(x,z)=>{ let h=-10; for(const I of list)h=Math.max(h,islandH(I,x,z)); return h; };
  const tx=new Uint8Array(1024*1024*4); for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){ const h=H((i/1023-.5)*sz,(j/1023-.5)*sz),q=(j*1024+i)*4; tx[q]=clamp((h+10)/16,0,1)*255; tx[q+3]=255; } const dt=new T.DataTexture(tx,1024,1024); dt.minFilter=dt.magFilter=T.LinearFilter; dt.needsUpdate=true; U.hmap.value=dt; U.hs.value=sz;
  const sand=new T.Color('#aeb4b8'),wet=new T.Color('#5f6d78'),gr=new T.Color('#f3f7fb'),g2=new T.Color('#d3e1ee'),rock=new T.Color('#7e8791'),c=new T.Color();
  for(const I of list){ const w=I.r*2.75,m=Math.round(w/step),g=new T.PlaneGeometry(w,w,m,m); g.rotateX(-Math.PI/2); g.translate(I.x,0,I.z); const p=g.attributes.position,co=new Float32Array(p.count*3); for(let i=0;i<p.count;i++){ const x=p.getX(i),z=p.getZ(i),h=H(x,z); p.setY(i,h); const sl=Math.hypot(H(x+.6,z)-h,H(x,z+.6)-h)/.6; c.copy(wet).lerp(sand,ss(-.1,.7,h)); c.lerp(gr.clone().lerp(g2,n2(x*.11,z*.11)),ss(.7,1.7,h+n2(x*.4,z*.4)*.6)); c.lerp(rock,ss(.8,1.15,sl)); c.multiplyScalar(.93+h2(x,z)*.12); co.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new T.BufferAttribute(co,3)); g.computeVertexNormals(); const me=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1})); me.receiveShadow=true; scene.add(me); }
  return H;
}
function treeGeos(){ const sn='#f5f9fd',a=new Kit(); // birch, bare for winter
  a.add(G.cyl(.06,.14,6.4,9),'#e4e0d8',0,2.7,0); for(let i=0;i<9;i++)a.add(G.cyl(.146-i*.008,.148-i*.008,.05+(i%3)*.03,8),'#3c3836',0,.5+i*.52,0,0,i,.05); for(let i=0;i<11;i++){ const r=i*2.4,y=3.6+i*.26,l=1.7-i*.09,ex=Math.sin(r)*l*.42,ez=Math.cos(r)*l*.42; a.add(G.cyl(.018,.05,l,5),'#b8b0a6',ex,y+l*.32,ez,Math.cos(r)*.9,0,-Math.sin(r)*.9); a.add(G.cyl(.028,.028,l*.8,4),sn,ex,y+l*.32+.05,ez,Math.cos(r)*.9,0,-Math.sin(r)*.9); a.add(G.cyl(.01,.025,l*.6,4),'#a39b92',ex*1.9,y+l*.75,ez*1.9,Math.cos(r)*.35,0,-Math.sin(r)*.35); }
  const pine=(n,w,h0,cs)=>{ const k=new Kit(); k.add(G.cyl(.09,.2,h0+1.4,9),'#54402f',0,(h0+1.4)/2,0); for(let i=0;i<n;i++){ const r=w*(1-i/(n+.6)),y=h0+i*1.02; k.add(G.cone(r,1.7,9),cs[i%cs.length],0,y+.5,0,0,i*.7,0,1,.14); k.add(G.cone(r*.86,1.18,9),sn,0,y+.83,0,0,i*.7+.2,0); } return k; };
  return [a,pine(7,1.9,4.1,['#2c5a4c','#33665a','#2f6050']),pine(5,1.55,3.7,['#3a6a5c','#417465'])]; }
function scatter(k,list,o={}){ const m=new T.InstancedMesh(k.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}),list.length),q=new T.Object3D(); m.castShadow=!o.low; m.receiveShadow=true; list.forEach(([x,y,z,s,r],i)=>{ q.position.set(x,y,z); q.rotation.set(0,r,0); q.scale.setScalar(s); q.updateMatrix(); m.setMatrixAt(i,q.matrix); }); m.frustumCulled=false; const sw=o.sway||0; if(sw)m.material.onBeforeCompile=s=>{ s.uniforms.t=U.t; s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.4;transformed.x+=sin(t*1.7+ph+position.y)*position.y*${sw.toFixed(3)};transformed.z+=cos(t*1.3+ph)*position.y*${(sw*.6).toFixed(3)};`); }; scene.add(m); return m; }
function plant(list,H,dens=1,keep=()=>true){ list=list.filter(I=>I!==list[list.length-1]); // forest, grass, ferns, rocks
  const [p,b,c]=treeGeos(),A=[],B=[],C=[],gr=[],fe=[],ro=[],fl=[]; const at=I=>{ const a=rnd(6.283),r=Math.sqrt(rnd())*I.r; return [I.x+Math.sin(a)*r,I.z+Math.cos(a)*r]; }, used=[];
  for(const I of list){ const k=(I.r/74)**2*dens; for(let i=0;i<900*k+20;i++){ const [x,z]=at(I),h=H(x,z); if(h<1.2||h>24||!keep(x,z)||used.some(u=>(u[0]-x)**2+(u[1]-z)**2<(h<2?60:33)))continue; used.push([x,z]); const s=rnd(1.9,2.9),ci={x,z,r:.25*s}; (h<2.3||i%9===0?A:n2(x*.05+3,z*.05)>.45?B:C).push([x,h-.12,z,s,rnd(6.28),ci]); S.circles.push(ci); }
    for(let i=0;i<2100*k;i++){ const [x,z]=at(I),h=H(x,z); if(h>2.1)(i%13===0?fe:i%29===0?fl:gr).push([x,h-.03,z,rnd(.7,1.4),rnd(6.28)]); } for(let i=0;i<70*k+4;i++){ const [x,z]=at(I),h=H(x,z); if(h>.4&&keep(x,z)){ const s=rnd(.4,1.3); ro.push([x,h,z,s,rnd(6.28)]); if(s>.6)S.circles.push({x,z,r:s*.75}); } } }
  const g=new Kit(); for(let i=0;i<5;i++){ const a=i*1.3,x=Math.sin(a)*.09,z=Math.cos(a)*.09,h=.32+(i%3)*.09; g.quad([x-.03,0,z],[x+.03,0,z],[x*2.2+.004,h,z*2.2],[x*2.2,h,z*2.2],i%2?'#b7a987':'#9b9279'); }
  const f=new Kit(); for(let i=0;i<8;i++){ const a=i/8*6.28,d=[Math.sin(a),Math.cos(a)],q=[d[1]*.11,-d[0]*.11]; f.quad([0,0,0],[d[0]*.4+q[0],.42,d[1]*.4+q[1]],[d[0]*.95,.3,d[1]*.95],[d[0]*.4-q[0],.42,d[1]*.4-q[1]],i%2?'#6f8a72':'#8aa08c'); }
  const w=new Kit(); w.add(G.cyl(.01,.012,.4,4),'#5a4030',0,.2,0); for(let i=0;i<5;i++)w.add(G.sph(.055,6,5),'#d8303a',Math.sin(i*1.256)*.07,.42,Math.cos(i*1.256)*.07); w.add(G.sph(.035,6,5),'#d8303a',0,.47,0);
  const r=new Kit(); r.add(G.ico(1,1),'#858b92',0,.2,0,0,0,0,[1,.72,.85],.18); r.add(G.ico(.86,1),'#f4f8fc',0,.42,0,0,0,0,[1,.62,.86]);
  for(const [k,l,w]of[[p,A,.006],[b,B,.004],[c,C,.004]]){ const me=scatter(k,l,{sway:w}); l.forEach((e,i)=>e[5].tree={me,i,x:e[0],y:e[1],z:e[2],s:e[3],r:e[4]}); } scatter(g,gr,{sway:.16,low:1}); scatter(f,fe,{sway:.08,low:1}); scatter(w,fl,{sway:.12,low:1}); scatter(r,ro);
}
function fire(x,y,z,s=1){ const g=new T.Group(); g.position.set(x,y,z); const k=new Kit(); for(let i=0;i<9;i++){ const a=i/9*6.28; k.add(G.ico(.17,0),'#8b8a86',Math.sin(a)*.62,.08,Math.cos(a)*.62,a,a,0,1,.2); } for(let i=0;i<5;i++)k.add(G.cyl(.06,.07,.95,7),'#5d3f2a',Math.sin(i*1.25)*.16,.24,Math.cos(i*1.25)*.16,.95,i*1.25,0); g.add(k.mesh()); const fl=[]; const m=new T.MeshBasicMaterial({color:'#ff9a3c',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}); for(let i=0;i<14;i++){ const p=new T.Mesh(G.ico(.2,0),m); p.o=i/14; g.add(p); fl.push(p); } const L=new T.PointLight('#ff9348',30*s,20*s,1.7); L.position.y=1.1; g.add(L); g.scale.setScalar(s); scene.add(g); S.fires.push({x,z,r:4.6*Math.max(1,s*.8)}); S.upd.push(()=>{ if(!g.visible)return; fl.forEach((p,i)=>{ const u=(S.t*.9+p.o)%1; p.position.set(Math.sin(i*7+S.t)*.16*(1-u),.25+u*1.35,Math.cos(i*5+S.t)*.16*(1-u)); p.scale.setScalar((1-u)*1.25); p.rotation.y=S.t*3+i; }); L.intensity=(26+Math.sin(S.t*11)*4+Math.sin(S.t*17)*3)*s; }); return g; }
function smoke(x,y,z,col='#e8e4e0'){ const n=16,m=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.4,depthWrite:false,fog:false}),im=new T.InstancedMesh(G.ico(1.5,1),m,n),o=new T.Object3D(); im.frustumCulled=false; scene.add(im); S.upd.push(()=>{ for(let i=0;i<n;i++){ const u=(S.t*.035+i/n)%1; o.position.set(x+u*u*9+Math.sin(i+S.t*.4)*.5,y+u*34,z+Math.sin(i*3)*u*2); o.scale.setScalar((.4+u*2)*(1-ss(.75,1,u))+.001); o.updateMatrix(); im.setMatrixAt(i,o.matrix); } im.instanceMatrix.needsUpdate=true; }); return im; }
function makeRaft(){ const g=new T.Group(),k=new Kit(); for(let i=0;i<7;i++)k.add(G.cyl(.2,.2,4.4+rnd(.5),9),i%2?'#96683f':'#855a36',-1.35+i*.45,0,0,1.57,0,0,1); for(const z of[-1.5,0,1.5])k.add(G.box(3.3,.12,.22),'#a8784a',0,.24,z); for(const z of[-1.5,1.5])for(let i=0;i<7;i++)k.add(G.tor(.215,.03),'#6fa352',-1.35+i*.45,.02,z); k.add(G.cyl(.06,.09,5,8),'#a8784a',0,2.7,.5); k.add(G.cyl(.045,.045,2.7,8),'#a8784a',0,4.95,.5,0,0,1.57); k.add(G.cyl(.04,.04,2.5,8),'#a8784a',0,2.65,.5,0,0,1.57); g.add(k.mesh()); const s=new T.PlaneGeometry(2.4,2.2,8,8),p=s.attributes.position; for(let i=0;i<p.count;i++)p.setZ(i,Math.cos(p.getX(i)*1.2)*Math.cos(p.getY(i)*1.3)*.42); s.computeVertexNormals(); const sm=new T.Mesh(s,new T.MeshStandardMaterial({color:'#f6ecd6',side:T.DoubleSide,roughness:1})); sm.position.set(0,3.8,.55); sm.castShadow=true; g.add(sm); return g; }
function boar(){ const k=new Kit(),c='#5c4335'; k.add(G.sph(.42,14,10),c,0,.62,0,0,0,0,[.85,.85,1.45]); k.add(G.sph(.28,12,10),c,0,.66,.62,0,0,0,[.85,.9,1.1]); k.add(G.cyl(.1,.13,.22,10),'#b98a76',0,.58,.92,1.57); for(const s of[-1,1]){ k.add(G.cone(.09,.2,5),'#4a3529',s*.15,.95,.5,0,0,s*-.3); k.add(G.cone(.03,.16,6),'#f7f0e0',s*.12,.6,.93,-.4,0,s*-.3); k.add(G.sph(.028,8,6),'#1a1210',s*.15,.75,.85); } for(let i=0;i<7;i++)k.add(G.cone(.05,.22,4),'#33241c',0,1-.02*i,.45-i*.15,-.4); const g=new T.Group(),b=k.mesh(); g.add(b); g.legs=[]; for(const [x,z]of[[-.2,.38],[.2,.38],[-.2,-.38],[.2,-.38]]){ const l=new Kit(); l.add(G.cyl(.08,.055,.4,7),'#443026',0,-.18,0); const m=l.mesh(); m.position.set(x,.38,z); g.add(m); g.legs.push(m); } return g; }
