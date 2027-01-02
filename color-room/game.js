// Color Room: gallery, drawing, touch, sound and saving. Pictures are vector areas in pics/*.json.
{
const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LIST=[['dahlias','Dahlias',72,1004],['houses','Painted row',88,1115],['reef','Coral reef',80,1182],['library','Reading nook',110,734],['koi','Koi pond',68,1117],['lighthouse','Last light',64,578],['balloons','Morning flight',56,610],['rose','Rose window',35,513]];
const KEY='color-room-1';let save={p:{},d:{},h:{},sound:true,mark:true,seen:false},pics={},own=[];

/* ---------- saving: this browser, plus the Claude account copy when there is one ---------- */
let cloud=null,saveT=0,cloudT=0;
const okP=p=>p&&typeof p.f==='string'&&/^[0-9a-f]*$/.test(p.f)&&Number.isFinite(p.t)&&Number.isInteger(p.n);
const take=s=>{if(!s||typeof s.p!=='object'||!s.p)return[];const ch=[];for(const k in s.p)if(okP(s.p[k])&&(!save.p[k]||s.p[k].t>save.p[k].t)){save.p[k]=s.p[k];ch.push(k)}for(const k in s.d||{})if(Number.isFinite(s.d[k])&&!(save.d[k]>s.d[k]))save.d[k]=s.d[k];return ch};
// d: when a picture was last finished, kept even if it is started over. h: photos taken off the main list, still in History
const isDone=(id,n)=>{const p=save.p[id];if(p&&p.n>=n&&!save.d[id])save.d[id]=p.t;return!!save.d[id]};
try{const s=JSON.parse(localStorage.getItem(KEY));take(s);if(s)for(const k of['sound','mark','seen'])if(typeof s[k]==='boolean')save[k]=s[k];if(s?.h)for(const k in s.h)if(s.h[k]===true)save.h[k]=true}catch{}
function flush(){clearTimeout(saveT);saveT=0;if(P)pack();try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}
 if(cloud){clearTimeout(cloudT);cloudT=setTimeout(()=>{const p={};const d={};for(const k in save.p)if(k[0]!=='@')p[k]=save.p[k];for(const k in save.d)if(k[0]!=='@')d[k]=save.d[k];cloud.set({json:JSON.stringify({p,d})}).catch(()=>{})},1500)}}
const store=()=>{saveT||=setTimeout(flush,400)};addEventListener('pagehide',()=>saveT&&flush());document.addEventListener('visibilitychange',()=>document.hidden&&saveT&&flush());
function pack(){let f='';for(let i=0;i<P.n;i+=4){let v=0;for(let b=0;b<4;b++)if(P.on[i+b])v|=1<<b;f+=v.toString(16)}const o=save.p[P.id];if(!o||o.f!==f)save.p[P.id]={f,n:P.count,t:Date.now()}}
(async()=>{try{const db=await window.claude?.use?.('db'),user=await window.claude?.use?.('user');if(!db||!user)return;
 const ref=db.doc('data/users/'+await user.id()+'/colorroom'),snap=await ref.get();
 if(snap.exists){const ch=take(JSON.parse(snap.data().json)).filter(k=>!P||P.id!==k||!P.count);for(const k of ch){if(P&&P.id===k)open(k);thumb(k)}}
 cloud=ref}catch{}})();
// photos live in this browser only
const idb=(mode,fn)=>new Promise((ok,no)=>{const o=indexedDB.open('color-room',1);o.onupgradeneeded=()=>o.result.createObjectStore('pics',{keyPath:'id'});o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction('pics',mode),r=fn(t.objectStore('pics'));t.oncomplete=()=>{o.result.close();ok(r?.result)};t.onerror=t.onabort=()=>{o.result.close();no(t.error)}}});

/* ---------- sound ---------- */
let ac;const wake=()=>{if(save.sound)try{ac??=new(window.AudioContext||window.webkitAudioContext);if(ac.state==='suspended')ac.resume()}catch{}};
function ping(f,at=0,v=.05,d=.2){if(!ac||!save.sound)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f*.8,t);o.frequency.exponentialRampToValueAtTime(f,t+.04);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)}

/* ---------- picture data ---------- */
async function load(id){if(pics[id])return pics[id];let d;if(id[0]==='@')d=await idb('readonly',s=>s.get(id));else{const r=await fetch('pics/'+id+'.json');if(!r.ok)throw Error(r.status);d=await r.json()}
 const q={id,name:d.name,w:d.w,h:d.h,pal:d.pal,n:d.r.length,R:[],ink:new Path2D(),all:new Path2D(),tot:d.pal.map(()=>0)};
 const trace=(p,a,shut)=>{let X=0,Y=0,b=[1e9,1e9,-1e9,-1e9];for(let i=0;i<a.length;i+=2){X+=a[i];Y+=a[i+1];const u=X/10,v=Y/10;i?p.lineTo(u,v):p.moveTo(u,v);if(u<b[0])b[0]=u;if(v<b[1])b[1]=v;if(u>b[2])b[2]=u;if(v>b[3])b[3]=v}if(shut)p.closePath();return b};
 for(const r of d.r){const p=new Path2D();let b;for(let i=4;i<r.length;i++){const e=trace(p,r[i],1);b=b?[Math.min(b[0],e[0]),Math.min(b[1],e[1]),Math.max(b[2],e[2]),Math.max(b[3],e[3])]:e}q.all.addPath(p);q.R.push({c:r[0],x:r[1],y:r[2],r:r[3],p,b:b||[0,0,0,0]});q.tot[r[0]]++}
 for(const a of d.ink)trace(q.ink,a);q.min=Math.min(...q.R.map(r=>r.r));return pics[id]=q}
function filled(q){const on=new Uint8Array(q.n+4),f=save.p[q.id]?.f||'';let c=0;for(let i=0;i<q.n;i++)if(parseInt(f[i>>2]||'0',16)>>(i&3)&1){on[i]=1;c++}return[on,c]}
const LINE='#3b4042';
function whole(g,q,on,s){g.setTransform(s,0,0,s,0,0);g.fillStyle='#fff';g.fillRect(0,0,q.w,q.h);for(let i=0;i<q.n;i++)if(on[i]){g.fillStyle=q.pal[q.R[i].c];g.fill(q.R[i].p,'evenodd')}g.lineJoin='round';g.strokeStyle=LINE;g.lineWidth=Math.max(.5,.8*s)/s;g.stroke(q.all);g.lineWidth=Math.max(.9,2*s)/s;g.stroke(q.ink)}

/* ---------- gallery ---------- */
const pct=(n,t)=>n>=t?'Finished':n?Math.max(1,Math.floor(n/t*100))+'% done':'';
function card(id,name,cols,areas,mine){const w=document.createElement('div');w.className='wrap';w.id='c-'+id;w.innerHTML='<button class="pic"><canvas width="400" height="500"></canvas><b></b><span></span><div class="bar"><i></i></div></button>'+(mine?'<button class="del"><svg viewBox="0 0 32 32"><path d="M8 8l16 16M24 8L8 24"/></svg></button>':'');
 w.querySelector('b').textContent=name;w.dataset.t=cols+' colors, '+areas.toLocaleString()+' areas';w.dataset.n=areas;w.querySelector('.pic').onclick=()=>{wake();open(id)};
 if(mine){const d=w.querySelector('.del');d.setAttribute('aria-label','Take '+name+' off this list');d.onclick=()=>ask('Take this picture off the list?','It stays in History, with your coloring on it.','Take it off',()=>{save.h[id]=true;flush();w.remove()})}
 stat(w,id);return w}
function stat(w,id){const n=save.p[id]?.n||0,t=+w.dataset.n,s=pct(n,t);w.querySelector('span').textContent=s?s+', '+w.dataset.t.split(',')[0]:w.dataset.t;w.querySelector('.bar').style.visibility=n?'':'hidden';w.querySelector('.bar i').style.width=Math.min(100,n/t*100)+'%'}
async function thumb(id){const w=$('c-'+id);if(!w)return;stat(w,id);try{const q=await load(id);paint(w,q,filled(q)[0])}catch{w.querySelector('span').textContent="Couldn't load. Tap to try again."}}
function paint(w,q,on){const c=w.querySelector('canvas'),g=c.getContext('2d'),t=document.createElement('canvas'),s=Math.max(400/q.w,500/q.h);t.width=Math.ceil(q.w*s);t.height=Math.ceil(q.h*s);whole(t.getContext('2d'),q,on,s);g.fillStyle='#fff';g.fillRect(0,0,400,500);g.drawImage(t,(400-t.width)/2,(500-t.height)/2)}

/* ---------- history: every photo added, and every picture finished ---------- */
let inHist=false,histRun=0;const day=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}),born=id=>parseInt(id.slice(1),36)||0;
async function history(){const run=++histRun,G=$('hCards');
 const L=[...own.map(o=>({...o,mine:true,t:isDone(o.id,o.n)?save.d[o.id]:born(o.id)})),...LIST.filter(l=>isDone(l[0],l[3])).map(l=>({id:l[0],name:l[1],c:l[2],n:l[3],t:save.d[l[0]]}))].sort((a,b)=>b.t-a.t);
 $('hNone').hidden=L.length>0;
 const W=L.map(o=>{const w=card(o.id,o.name,o.c,o.n,o.mine),n=save.p[o.id]?.n||0,done=save.d[o.id];w.id='h-'+o.id;w.querySelector('span').textContent=done?'Finished '+day(done)+(n<o.n?', started over':''):'Added '+day(o.t)+(n?', '+pct(n,o.n):'');
  if(o.mine){const d=w.querySelector('.del');d.setAttribute('aria-label','Delete '+o.name+' for good');d.onclick=()=>ask('Delete this picture for good?','The picture and your coloring on it will be gone.','Delete it',async()=>{try{await idb('readwrite',s=>s.delete(o.id))}catch{return say2()}for(const k of['p','d','h'])delete save[k][o.id];delete pics[o.id];own=own.filter(v=>v.id!==o.id);flush();$('c-'+o.id)?.remove();history()})}
  return w});G.replaceChildren(...W);
 for(let i=0;i<L.length;i++){if(run!==histRun)return;try{const q=await load(L[i].id);paint(W[i],q,save.d[q.id]?new Uint8Array(q.n+4).fill(1):filled(q)[0])}catch{W[i].querySelector('span').textContent="Couldn't load. Tap to try again."}await new Promise(r=>setTimeout(r,20))}}
const say2=()=>ask("Couldn't delete it",'Please try again.','Okay',()=>{});
function showHist(v){inHist=v;histRun++;$('hist').hidden=!v;$('home').hidden=v;if(v){$('hist').scrollTop=0;history()}}
$('bHist').onclick=()=>showHist(true);$('bHBack').onclick=()=>showHist(false);
// coloring a picture again brings it back to the main list
function relist(id){const o=own.find(v=>v.id===id);if(!o||!save.h[id])return;delete save.h[id];store();if(!$('c-'+id))$('bNew').before(card(id,o.name,o.c,o.n,true))}
async function gallery(){const G=$('cards');LIST.forEach(l=>G.append(card(...l)));
 const n=document.createElement('button');n.className='new';n.id='bNew';n.innerHTML='<svg viewBox="0 0 32 32"><path d="M4 10h6l3-4h6l3 4h6v16H4z"/><circle cx="16" cy="17.500" r="5"/></svg>Color one of your photos';n.onclick=()=>{$('file').value='';$('file').click()};G.append(n);
 try{own=(await idb('readonly',s=>s.getAll())).map(d=>({id:d.id,name:d.name,c:d.pal.length,n:d.r.length}))}catch{}
 own.filter(o=>!save.h[o.id]).forEach(o=>n.before(card(o.id,o.name,o.c,o.n,true)));
 for(const id of[...LIST.map(l=>l[0]),...own.map(o=>o.id)]){await thumb(id);await new Promise(r=>setTimeout(r,20))}}

/* ---------- playing ---------- */
let P=null,sel=0,W=0,H=0,dpr=1,V={k:1,x:0,y:0},fitK=1,maxK=9,buf=document.createElement('canvas'),bg=buf.getContext('2d'),BV=null,base=document.createElement('canvas'),bs=1,anims=[],ring=null,fly=null,raf=0,sharpAt=0,cost=0,moving=false,replay=null,hatch;
async function open(id){let q;try{q=await load(id)}catch{const w=$((inHist?'h-':'c-')+id);if(w)w.querySelector('span').textContent="Couldn't load. Check your connection.";return}
 const[on,count]=filled(q);P=Object.assign(q,{on,count,got:q.pal.map(()=>0)});q.R.forEach((r,i)=>{if(on[i])P.got[r.c]++;r.a=0});
 if(count<q.n)relist(id);else isDone(id,q.n);histRun++;$('home').hidden=$('hist').hidden=true;$('play').hidden=false;$('win').hidden=true;$('ttl').textContent=q.name;anims=[];ring=fly=replay=null;V.k=0;
 bs=1500/Math.max(q.w,q.h);base.width=Math.ceil(q.w*bs);base.height=Math.ceil(q.h*bs);whole(base.getContext('2d'),q,on,bs);
 sel=q.pal.findIndex((_,i)=>P.got[i]<q.tot[i]);if(sel<0)sel=0;palette();progress();size();
 if(P.count>=P.n)finish(true);else if(!save.seen){save.seen=true;store();say('Pick a color, then tap its numbers. Pinch to zoom in.',4200)}}
function home(){if(!P)return;if(replay)P.on.fill(1,0,P.n);flush();const id=P.id;P=null;replay=null;letGo();$('play').hidden=true;$('win').hidden=true;$(inHist?'hist':'home').hidden=false;thumb(id);if(inHist)history()}
function size(){if(!P)return;const b=$('stage').getBoundingClientRect();if(!b.width)return;W=b.width;H=b.height;dpr=Math.min(2.5,devicePixelRatio||1);for(const c of[cv,buf]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
 const was=V.k/fitK,cx=(W/2-V.x)/V.k,cy=(H/2-V.y)/V.k;fitK=Math.min((W-20)/P.w,(H-20)/P.h);maxK=Math.max(fitK*5,Math.min(fitK*30,13/P.min));
 if(!V.k||was<1.02){V={k:fitK,x:(W-P.w*fitK)/2,y:(H-P.h*fitK)/2}}else{V.k=Math.min(maxK,was*fitK);V.x=W/2-cx*V.k;V.y=H/2-cy*V.k}
 const h=document.createElement('canvas'),z=Math.round(5*dpr);h.width=h.height=z*2;const g=h.getContext('2d');g.fillStyle='#d3d0ca';g.fillRect(0,0,z*2,z*2);g.fillStyle='#a9a69f';g.fillRect(0,0,z,z);g.fillRect(z,z,z,z);hatch=h;clamp();sharp();draw()}
function clamp(){V.k=Math.max(fitK*.9,Math.min(maxK,V.k));const w=P.w*V.k,h=P.h*V.k,m=60;V.x=w<=W?(W-w)/2:Math.min(m,Math.max(W-w-m,V.x));V.y=h<=H?(H-h)/2:Math.min(m,Math.max(H-h-m,V.y));$('fit').hidden=V.k<fitK*1.08}
const see=(r,x0,y0,x1,y1)=>r.b[2]>=x0&&r.b[0]<=x1&&r.b[3]>=y0&&r.b[1]<=y1;
const txt=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>140?'#22282a':'#fff'};
function lines(g,k){g.lineJoin=g.lineCap='round';g.strokeStyle=LINE}
// crisp redraw of what's on screen
function sharp(){const t0=performance.now(),g=bg,k=V.k,q=P;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,buf.width,buf.height);g.setTransform(dpr*k,0,0,dpr*k,dpr*V.x,dpr*V.y);
 const x0=-V.x/k,y0=-V.y/k,x1=x0+W/k,y1=y0+H/k,vis=[];for(let i=0;i<q.n;i++)if(see(q.R[i],x0,y0,x1,y1))vis.push(i);
 g.fillStyle='#fff';g.fillRect(0,0,q.w,q.h);let pat=null;if(save.mark&&!replay){pat=g.createPattern(hatch,'repeat');try{pat.setTransform(new DOMMatrix([1/(dpr*k),0,0,1/(dpr*k),0,0]))}catch{pat='#c6c2ba'}}
 for(const i of vis){const r=q.R[i];if(q.on[i]&&!r.a){g.fillStyle=q.pal[r.c];g.fill(r.p,'evenodd')}else if(pat&&r.c===sel&&!r.a){g.fillStyle=pat;g.fill(r.p,'evenodd')}}
 lines(g);g.lineWidth=Math.max(.55,Math.min(1.3,.8*k))/k;if(vis.length>q.n*.6)g.stroke(q.all);else for(const i of vis)g.stroke(q.R[i].p);
 g.lineWidth=Math.max(.95,Math.min(3,2*k))/k;g.stroke(q.ink);
 g.setTransform(dpr,0,0,dpr,0,0);g.textAlign='center';g.textBaseline='middle';
 for(const i of vis){const r=q.R[i];if(q.on[i])continue;const s=r.r*k,t=String(r.c+1),fs=Math.min(17,s*(t.length>2?.95:t.length>1?1.15:1.35));if(fs<7.5)continue;const X=r.x*k+V.x,Y=r.y*k+V.y,me=r.c===sel&&save.mark;g.font=(me?700:600)+' '+fs.toFixed(1)+'px Figtree,system-ui,sans-serif';if(me){g.lineWidth=3;g.strokeStyle='#ffffffd9';g.lineJoin='round';g.strokeText(t,X,Y+fs*.04)}g.fillStyle='#22282a';g.fillText(t,X,Y+fs*.04)}
 BV={...V};sharpAt=performance.now();cost=sharpAt-t0}
function put(g,s,ox,oy,i){const r=P.R[i],k=s;g.save();g.setTransform(s,0,0,s,ox,oy);const m=3;g.beginPath();g.rect(r.b[0]-m,r.b[1]-m,r.b[2]-r.b[0]+2*m,r.b[3]-r.b[1]+2*m);g.clip();g.fillStyle=P.pal[r.c];g.fill(r.p,'evenodd');lines(g);const u=g===bg?dpr:1,z=k/u;g.lineWidth=(g===bg?Math.max(.55,Math.min(1.3,.8*z)):Math.max(.5,.8*z))/z;g.stroke(r.p);g.lineWidth=(g===bg?Math.max(.95,Math.min(3,2*z)):Math.max(.9,2*z))/z;g.stroke(P.ink);g.restore()}
function draw(){raf||=requestAnimationFrame(frame)}
function frame(now){raf=0;if(!P)return;let more=false;
 if(fly){const t=Math.min(1,(now-fly.t)/fly.d),e=t<.5?4*t**3:1-(2-2*t)**3/2,k=fly.a.k*(fly.b.k/fly.a.k)**e,m=Math.abs(fly.b.k-fly.a.k)<1e-6?e:(k-fly.a.k)/(fly.b.k-fly.a.k),ax=(W/2-fly.a.x)/fly.a.k,ay=(H/2-fly.a.y)/fly.a.k,bx=(W/2-fly.b.x)/fly.b.k,by=(H/2-fly.b.y)/fly.b.k,w=fly.b.k>fly.a.k?1-(1-e)*fly.a.k/k:e*fly.b.k/k;const u=Math.abs(fly.b.k-fly.a.k)<1e-6?e:Math.max(0,Math.min(1,w));V.k=k;V.x=W/2-(ax+(bx-ax)*u)*k;V.y=H/2-(ay+(by-ay)*u)*k;more=true;if(t>=1){V={...fly.b};fly=null;clamp()}}
 if(replay){const n=Math.min(P.n,Math.ceil((now-replay.t)/replay.d*P.n));for(;replay.i<n;replay.i++){const i=replay.o[replay.i];P.on[i]=1;put(bg,dpr*V.k,dpr*V.x,dpr*V.y,i)}more=true;if(replay.i>=P.n){replay=null;$('win').hidden=false}}
 const same=BV&&BV.k===V.k&&BV.x===V.x&&BV.y===V.y;
 if(!same){if((!moving&&!fly)||now-sharpAt>Math.max(140,cost*8))sharp();else more=true}
 x.setTransform(1,0,0,1,0,0);x.fillStyle='#e7e3da';x.fillRect(0,0,cv.width,cv.height);
 if(BV.k!==V.k||BV.x!==V.x||BV.y!==V.y){x.drawImage(base,dpr*V.x,dpr*V.y,P.w*V.k*dpr,P.h*V.k*dpr);const s=V.k/BV.k;x.drawImage(buf,dpr*(V.x-BV.x*s),dpr*(V.y-BV.y*s),buf.width*s,buf.height*s)}else x.drawImage(buf,0,0);
 // color spreading out from the tap
 if(anims.length){const s=dpr*V.k;anims=anims.filter(a=>{const t=(now-a.t)/a.d,r=P.R[a.i];if(t>=1){r.a=0;put(bg,dpr*BV.k,dpr*BV.x,dpr*BV.y,a.i);put(base.getContext('2d'),bs,0,0,a.i)}
  x.save();x.setTransform(s,0,0,s,dpr*V.x,dpr*V.y);x.clip(r.p,'evenodd');x.fillStyle=P.pal[r.c];x.beginPath();x.arc(a.x,a.y,a.R*Math.min(1,1-(1-Math.max(0,t))**2)+.01,0,7);x.fill();x.restore();x.save();x.setTransform(s,0,0,s,dpr*V.x,dpr*V.y);lines(x);x.lineWidth=Math.max(.55,Math.min(1.3,.8*V.k))/V.k;x.stroke(r.p);x.restore();return t<1});more=true}
 if(ring){const t=(now-ring.t)/2600;if(t>=1||P.on[ring.i])ring=null;else{const r=P.R[ring.i],w=calm?0:Math.sin(now/170)*3;x.setTransform(dpr,0,0,dpr,0,0);x.beginPath();x.arc(r.x*V.k+V.x,r.y*V.k+V.y,Math.max(20,r.r*V.k+10)+w,0,7);x.lineWidth=7;x.strokeStyle='#fff';x.stroke();x.lineWidth=3.5;x.strokeStyle='#c8502c';x.stroke();more=true}}
 if(more)draw()}
function go(b,d=520){if(calm){V=b;clamp();fly=null}else fly={a:{...V},b,t:performance.now(),d};draw()}
const whole0=()=>({k:fitK,x:(W-P.w*fitK)/2,y:(H-P.h*fitK)/2});

function find(X,Y){x.setTransform(1,0,0,1,0,0);const u=(X-V.x)/V.k,v=(Y-V.y)/V.k;for(let i=0;i<P.n;i++){const r=P.R[i];if(u>=r.b[0]&&u<=r.b[2]&&v>=r.b[1]&&v<=r.b[3]&&x.isPointInPath(r.p,u,v,'evenodd'))return i}return-1}
function tap(X,Y){if(replay||P.count>=P.n)return;const i=find(X,Y);let hit=i>=0&&!P.on[i]&&P.R[i].c===sel?i:-1;
 if(hit<0){let m=15/V.k;const u=(X-V.x)/V.k,v=(Y-V.y)/V.k;P.R.forEach((r,j)=>{if(r.c!==sel||P.on[j]||r.r*V.k>16)return;const d=Math.hypot(r.x-u,r.y-v)-r.r;if(d<m){m=d;hit=j}})}
 if(hit>=0)return fill(hit,(X-V.x)/V.k,(Y-V.y)/V.k);if(i>=0&&!P.on[i])say('That one is '+(P.R[i].c+1)+'. Press and hold to pick it up.',1500)}
function fill(i,u,v){const r=P.R[i];P.on[i]=1;P.count++;P.got[r.c]++;const R=Math.max(...[[0,1],[2,1],[0,3],[2,3]].map(c=>Math.hypot(r.b[c[0]]-u,r.b[c[1]]-v)));
 if(calm){put(bg,dpr*BV.k,dpr*BV.x,dpr*BV.y,i);put(base.getContext('2d'),bs,0,0,i)}else{r.a=1;anims.push({i,x:u,y:v,R,t:performance.now(),d:Math.min(420,200+R*V.k*.5)})}
 const left=P.tot[r.c]-P.got[r.c];ping(440*2**([0,2,4,7,9][P.got[r.c]%5]/12)*(left?1:1));navigator.vibrate?.(8);store();progress();inkSet(r.c);
 if(P.count>=P.n){save.d[P.id]=Date.now();flush();setTimeout(()=>P&&finish(),600)}else if(!left){[659,784,1047].forEach((f,n)=>ping(f,.08+n*.08,.05,.3));doneColor(r.c)}draw()}
function finish(quiet){if(!quiet){[523,659,784,1047,1319].forEach((f,n)=>ping(f,n*.11,.06,.6))}$('winT').textContent=P.n.toLocaleString()+' areas in '+P.pal.length+' colors. Saved in History.';$('win').hidden=false;$('tray').style.visibility='hidden';go(whole0(),900)}
function progress(){const q=P.pal.filter((_,i)=>P.got[i]<P.tot[i]).length;$('sub').textContent=P.count>=P.n?'Finished':Math.floor(P.count/P.n*100)+'% done, '+q+(q===1?' color left':' colors left')}
let sayT;function say(t,ms=1800){$('say').textContent=t;$('say').classList.add('show');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('show'),ms)}

/* ---------- palette ---------- */
function dot(i){const b=document.createElement('button');b.className='ink';b.style.setProperty('--c',P.pal[i]);b.style.color=txt(P.pal[i]);b.innerHTML='<span>'+(i+1)+'</span>';dress(b,i);return b}
function dress(b,i){const l=P.tot[i]-P.got[i];b.style.setProperty('--p',P.got[i]/P.tot[i]*100);b.setAttribute('aria-label','Color '+(i+1)+', '+l+' left');b.setAttribute('aria-pressed',i===sel);b.classList.toggle('on',i===sel&&l>0)}
let dots=[];function palette(){$('tray').style.visibility='';dots=P.pal.map((_,i)=>{const b=dot(i);b.onclick=()=>{wake();choose(i)};b.hidden=P.got[i]>=P.tot[i];return b});$('pal').replaceChildren(...dots);$('pal').scrollLeft=0}
const inkSet=i=>dress(dots[i],i);
function choose(i,quiet){const o=sel;sel=i;inkSet(o);inkSet(i);const b=dots[i],p=$('pal');p.scrollTo({left:b.offsetLeft-p.offsetLeft-p.clientWidth/2+29,behavior:calm?'auto':'smooth'});sharp();draw();if(!quiet){const l=P.tot[i]-P.got[i];say(l+(l===1?' area':' areas')+' left in color '+(i+1),1300)}}
function doneColor(i){let n=-1;for(let d=1;d<P.pal.length&&n<0;d++){const j=(i+d)%P.pal.length;if(P.got[j]<P.tot[j])n=j}const q=P;setTimeout(()=>{if(P!==q)return;dots[i].hidden=true;if(n>=0&&sel===i)choose(n,true)},380);say('Color '+(i+1)+' is complete',1500)}
$('all').onclick=()=>{const l=P.pal.filter((_,i)=>P.got[i]<P.tot[i]).length;$('colT').textContent=l+' of '+P.pal.length+' colors left. Finished ones are faded.';$('grid').replaceChildren(...P.pal.map((_,i)=>{const b=dot(i);if(P.got[i]>=P.tot[i]){b.classList.add('off');b.disabled=true}else b.onclick=()=>{$('colors').hidden=true;choose(i)};return b}));$('colors').hidden=false};

/* ---------- buttons ---------- */
$('bBack').onclick=home;$('bMore').onclick=()=>{home();showHist(false)};$('fit').onclick=()=>go(whole0());
$('bHint').onclick=()=>{wake();if(P.count>=P.n||replay)return;if(P.got[sel]>=P.tot[sel])return;const u=(W/2-V.x)/V.k,v=(H/2-V.y)/V.k;let b=-1,m=1e9;P.R.forEach((r,i)=>{if(r.c!==sel||P.on[i])return;const d=Math.hypot(r.x-u,r.y-v)+(ring?.i===i?1e6:0);if(d<m){m=d;b=i}});if(b<0)return;
 const r=P.R[b],k=Math.max(Math.min(V.k,34/r.r),Math.min(maxK,Math.max(fitK*1.6,17/r.r)));go({k,x:W/2-r.x*k,y:H/2-r.y*k},700);ring={i:b,t:performance.now()+(calm?0:500)};draw()};
const opts=()=>{$('tMark').textContent='Mark matching areas: '+(save.mark?'on':'off');$('tSound').textContent='Sound: '+(save.sound?'on':'off')};
$('bMenu').onclick=()=>{opts();$('menu').hidden=false};$('tMark').onclick=()=>{save.mark=!save.mark;opts();store();sharp();draw()};$('tSound').onclick=()=>{save.sound=!save.sound;opts();store();wake();ping(660)};
$('bAgain').onclick=()=>{$('menu').hidden=true;ask('Start this picture over?',P.count>=P.n||save.d[P.id]?'The coloring will be cleared. The finished picture stays in History.':'All the coloring on it will be cleared.','Clear it',()=>{const id=P.id;P.on.fill(0);P.count=0;save.p[id]=null;pack();flush();open(id)})};
$('bReplay').onclick=()=>{$('win').hidden=true;fly=null;V=whole0();P.on.fill(0);const o=P.R.map((r,i)=>i).sort((a,b)=>P.R[a].c-P.R[b].c||a-b);replay={o,i:0,t:performance.now(),d:calm?1:7000};sharp();draw()};
let yes=null;function ask(h,t,y,f){$('askH').textContent=h;$('askT').textContent=t;$('askY').textContent=y;yes=f;$('ask').hidden=false}$('askY').onclick=()=>{$('ask').hidden=true;yes?.()};$('askN').onclick=()=>$('ask').hidden=true;
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=()=>b.closest('.sheet').hidden=true);
addEventListener('keydown',e=>{if(e.key==='Escape'){const s=[...document.querySelectorAll('.sheet:not([hidden])')].filter(s=>s.id!=='win'&&$('busy').hidden).pop();if(s)s.hidden=true;else if(P)home();else if(inHist)showHist(false)}if(!P||e.target.tagName==='INPUT')return;if(e.key==='+'||e.key==='=')zoom(W/2,H/2,1.4);if(e.key==='-')zoom(W/2,H/2,1/1.4)});

/* ---------- touch ---------- */
const pts=new Map();let press=null,pinch=null,settle;
const rel=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
function zoom(X,Y,f){const k=Math.max(fitK*.9,Math.min(maxK,V.k*f)),s=k/V.k;V.x=X-(X-V.x)*s;V.y=Y-(Y-V.y)*s;V.k=k;clamp();draw()}
const still=()=>{clearTimeout(settle);settle=setTimeout(()=>{moving=pts.size>1;draw()},90)};
// Every change of fingers starts the gesture again from where the fingers really are, so a lost "finger up" can't jam it.
function grip(){moving=pts.size>1;if(pts.size>1){clearTimeout(press?.lp);press=null;const[a,b]=[...pts.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}}else pinch=null}
function letGo(){clearTimeout(press?.lp);press=null;pinch=null;moving=false;pts.clear();if(!P||replay)return;if(V.k<fitK)go(whole0(),200);draw()}
function down(X,Y){press={X,Y,lp:setTimeout(()=>{if(!P||!press||press.moved)return;const i=find(press.X,press.Y);press=null;if(i>=0&&!P.on[i]){navigator.vibrate?.(15);choose(P.R[i].c)}},460)}}
function drag(id,X,Y){const o=pts.get(id);if(press&&!press.moved){if(Math.hypot(X-press.X,Y-press.Y)<9)return;press.moved=true;clearTimeout(press.lp)}pts.set(id,[X,Y]);V.x+=X-o[0];V.y+=Y-o[1];moving=true;clamp();draw();still()}
function squeeze(){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;moving=true;V.x+=mx-pinch.x;V.y+=my-pinch.y;zoom(mx,my,Math.max(20,d)/Math.max(20,pinch.d));pinch={d,x:mx,y:my};still()}
// fingers: the browser's own list of touches is the only record of what is down
const fingers=e=>[...e.targetTouches].map(t=>[t.identifier,rel(t)]);
const on=(t,f)=>cv.addEventListener(t,f,{passive:false});
on('touchstart',e=>{e.preventDefault();if(!P||replay)return;wake();fly=null;const f=fingers(e);pts.clear();f.forEach(([i,p])=>pts.set(i,p));if(f.length===1){clearTimeout(press?.lp);down(...f[0][1])}grip()});
on('touchmove',e=>{e.preventDefault();if(!P||replay)return;const f=fingers(e);if(f.length!==pts.size||f.some(([i])=>!pts.has(i))){pts.clear();f.forEach(([i,p])=>pts.set(i,p));return grip()}
 if(f.length===1)drag(f[0][0],...f[0][1]);else if(f.length){f.forEach(([i,p])=>pts.set(i,p));pinch?squeeze():grip()}});
const lift=e=>{e.preventDefault();const f=fingers(e);if(f.length&&P){pts.clear();f.forEach(([i,p])=>pts.set(i,p));return grip()}const q=press;letGo();if(P&&e.type==='touchend'&&q&&!q.moved)tap(q.X,q.Y)};
on('touchend',lift);on('touchcancel',lift);
// mouse and pen
const pen=e=>e.pointerType!=='touch';
on('pointerdown',e=>{if(!pen(e)||!P||replay||e.button)return;wake();fly=null;try{cv.setPointerCapture(e.pointerId)}catch{}pts.clear();const p=rel(e);pts.set(e.pointerId,p);clearTimeout(press?.lp);down(...p);grip()});
on('pointermove',e=>{if(!pen(e)||!P||!pts.has(e.pointerId))return;if(!e.buttons)return letGo();drag(e.pointerId,...rel(e))});
const up=e=>{if(!pen(e)||!pts.has(e.pointerId))return;const q=press;letGo();if(P&&e.type==='pointerup'&&q&&!q.moved)tap(q.X,q.Y)};
on('pointerup',up);on('pointercancel',up);
addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden)letGo()});
// a pinch that starts on the buttons or colors must not zoom the whole page
for(const t of['touchstart','touchmove'])document.addEventListener(t,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
cv.addEventListener('wheel',e=>{e.preventDefault();if(!P||replay)return;fly=null;const[X,Y]=rel(e);moving=true;zoom(X,Y,Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.004)));still()},{passive:false});
for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
new ResizeObserver(size).observe($('stage'));document.fonts?.ready.then(()=>{if(P){sharp();draw()}});

/* ---------- your own photos ---------- */
let photo=null,want=60,det=34;
const seg=(id,get,set)=>{const up=()=>[...$(id).children].forEach(b=>{const on=+b.dataset.v===get();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});[...$(id).children].forEach(b=>b.onclick=()=>{set(+b.dataset.v);up()});up()};
seg('sCol',()=>want,v=>want=v);seg('sDet',()=>det,v=>det=v);
$('file').onchange=()=>{const f=$('file').files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image;im.onload=()=>{const k=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight)),c=$('prev');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);photo=c;URL.revokeObjectURL(u);$('opts').hidden=false;$('busy').hidden=true;$('make').hidden=false};im.onerror=()=>{URL.revokeObjectURL(u);ask("That photo wouldn't open",'Try a JPEG or PNG picture instead.','Choose another',()=>$('file').click())};im.src=u};
$('bMake').onclick=async()=>{$('opts').hidden=true;$('busy').hidden=false;const bar=$('work').firstChild;bar.style.width='0';
 try{const d=await photoToPicture(photo,want,det,(p,t)=>{bar.style.width=p+'%';$('busyT').textContent=t});d.id='@'+Date.now().toString(36);d.name='Photo, '+new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'});
  let kept=true;try{await idb('readwrite',s=>s.put(d))}catch{kept=false}
  if(!kept){$('opts').hidden=false;$('busy').hidden=true;$('make').hidden=true;return ask("Couldn't save the picture",'This browser has no room or is in private mode.','Okay',()=>{})}
  own.push({id:d.id,name:d.name,c:d.pal.length,n:d.r.length});inHist=false;$('bNew').before(card(d.id,d.name,d.pal.length,d.r.length,true));$('make').hidden=true;await open(d.id)}
 catch(e){console.error(e);$('make').hidden=true;ask("That photo didn't work",'Something went wrong while drawing it. Try another photo.','Choose another',()=>$('file').click())}};

document.querySelectorAll('.hub,.hub2').forEach(a=>{if(location.hostname.endsWith('github.io'))a.href='../';else a.target='_blank';a.addEventListener('click',flush)});
gallery();
if(location.hostname.endsWith('github.io')){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
window.__cr={get P(){return P},get V(){return V},get sel(){return sel},choose};
}
