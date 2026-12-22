const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const D='/home/user/newsdesk/long-way-home',O='/tmp/claude-0/s/894570478329/scratchpad/shots/';fs.mkdirSync(O,{recursive:true});
exports.open=async(w=1100,h=640)=>{const s=http.createServer((q,r)=>{const f=path.join(D,q.url==='/'?'index.html':q.url.slice(1));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':f.endsWith('js')?'text/javascript':'text/html'});r.end(fs.readFileSync(f));}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:w,height:h}});
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|deprecated|ERR_|404/.test(m.text()))console.log('LOG',m.text().slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.route('**/three.min.js',r=>r.fulfill({path:'/tmp/claude-0/s/894570478329/scratchpad/dl/package/build/three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
await p.goto('http://localhost:'+s.address().port);await p.waitForFunction(()=>window.GAME&&document.getElementById('menu')&&!document.getElementById('menu').hidden,null,{timeout:40000});
// manual stepping: stop realtime
await p.evaluate(()=>{window.NOR=1;GAME.S.q=1;window.rend=()=>{cam.updateMatrixWorld();GAME.draw()};window.step=async(sec)=>{for(let i=0;i<sec*30;i++){GAME.S.paused=true;GAME.tick(1/30);await null;await null;await null;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});document.getElementById('fade').style.transition='none';}GAME.S.paused=true;}});
return {p,b,s,shot:async n=>{await p.evaluate(()=>rend());await p.screenshot({path:O+n+'.png',timeout:40000});},step:t=>p.evaluate(t=>step(t),t),done:async()=>{await b.close();s.close();}}};
