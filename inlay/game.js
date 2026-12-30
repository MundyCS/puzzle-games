// Jewel Box: drawing, touch, sound and saving. The rules are in engine.js.
{
const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY='inlay-save-1';
let save={lv:1,done:[],sound:true,moves:[],seen:false,t:0},L,S,hist=[],tray=[],fly=[],land={},press=null,sel=null,hint=null,wonAt=0,asked=false,touched=false;
let W=0,H=0,dpr=1,z=14,bx=0,by=0,tz=28,tx=0,ty=0,rows=3,raf=0,last=0;

/* ---------- saving: this browser, plus the Claude account copy when there is one ---------- */
let cloud=null,cloudT=0;
const good=s=>s&&typeof s==='object'&&Number.isInteger(s.lv)&&s.lv>0&&Array.isArray(s.done)&&Array.isArray(s.moves);
try{const s=JSON.parse(localStorage.getItem(KEY));if(good(s))save={...save,...s}}catch{}
function store(){save.t=Date.now();save.moves=hist.map(h=>h.m);try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}
 if(cloud){clearTimeout(cloudT);cloudT=setTimeout(()=>cloud.set({json:JSON.stringify(save),t:save.t}).catch(()=>{}),1200)}}
(async()=>{try{const db=await window.claude?.use?.('db'),user=await window.claude?.use?.('user');if(!db||!user)return;
 const ref=db.doc('data/users/'+await user.id()+'/inlay'),snap=await ref.get();
 if(snap.exists){const d=snap.data(),s=JSON.parse(d.json);if(good(s)&&s.t>save.t&&!touched){save={...save,...s};start(save.lv,save.moves)}}
 cloud=ref}catch{}})();

/* ---------- sound ---------- */
let ac;
function wake(){if(save.sound)try{ac??=new(window.AudioContext||window.webkitAudioContext);if(ac.state==='suspended')ac.resume()}catch{}}
function ping(f,at=0,v=.06,d=.22){if(!ac||!save.sound)return;const t=ac.currentTime+at,o=ac.createOscillator(),p=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;p.frequency.value=f*2.76;p.type=o.type='sine';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);p.connect(g);g.connect(ac.destination);o.start(t);p.start(t);o.stop(t+d);p.stop(t+d)}
const NOTE=[523,587,659,784,880,1047,1175,1319];

/* ---------- gem pictures, cut once per size ---------- */
// Screen colors. GEMS in pictures.js decides which backdrops go with which picture, so it stays as it is.
const INKS={k:'#343c41',w:'#f7f5f0',g:'#98a2a8',r:'#cf3f3a',o:'#e8812f',y:'#efc13a',l:'#8dbd4a',G:'#2c7a4c',t:'#2b968e',b:'#3480c9',n:'#33488a',s:'#97c8e6',p:'#7650ab',m:'#d14f8b',q:'#efafc0',c:'#80502f',a:'#d1a471'};
let art={};
const mix=(h,t,a)=>{const n=parseInt(h.slice(1),16),m=t?255:0;return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(m-v)*a))+')'};
function sprite(c,s,set){const k=c+s.toFixed(2)+(set?'h':'');if(art[k])return art[k];
 const q=document.createElement('canvas'),n=Math.max(2,Math.ceil(s*dpr));q.width=q.height=n;const g=q.getContext('2d'),h=INKS[c];
 const oct=(r,k)=>{const a=n/2,b=r*k;return[[-b,-r],[b,-r],[r,-b],[r,b],[b,r],[-b,r],[-r,b],[-r,-b]].map(p=>[a+p[0],a+p[1]])};
 const poly=(p,f)=>{g.fillStyle=f;g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fill()};
 if(set){g.fillStyle=h;g.fillRect(0,0,n,n)}
 const o=oct(n*(set?.5:.47),set?.72:.5),i=oct(n*.27,.52),dark=c==='k',sh=[.3,.1,-.06,-.18,-.24,-.18,-.03,.17];
 if(!set)poly(oct(n*.5,.5),mix(h,0,.34));
 for(let e=0;e<8;e++){const f=(e+1)%8,a=sh[(e+0)%8]*(set?.6:1)*(dark?.55:1);poly([o[e],o[f],i[f],i[e]],a>0?mix(h,1,a):mix(h,0,-a))}
 poly(i,mix(h,1,set?.1:dark?.12:.2));
 return art[k]=q}

/* ---------- layout ---------- */
function fit(){const r=cv.getBoundingClientRect();if(!r.width||!L)return;dpr=Math.min(3,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;art={};
 rows=S.cap/ROW;const wide=Math.min(W-20,620);tz=Math.min((wide-16)/ROW,40);
 const max=H-30-6;tz=Math.min(tz,max*.3/rows);
 const th=rows*tz+14;z=Math.min((W-18)/L.w,(H-th-32)/L.h);z=Math.floor(z*dpr)/dpr;
 const tot=z*L.h+th+18,top=Math.max(8,(H-tot)/2);bx=(W-z*L.w)/2;by=top;tx=(W-tz*ROW)/2;ty=by+z*L.h+18+7;seat(true);paint()}
const slot=i=>[tx+(i%ROW)*tz,ty+(i/ROW|0)*tz],spot=i=>[bx+(i%L.w)*z,by+(i/L.w|0)*z];
function seat(jump){tray.forEach((t,i)=>{[t.X,t.Y]=slot(i);if(jump){t.f=null;t.x=t.X;t.y=t.Y;t.s=tz;t.at=0}})}

/* ---------- drawing ---------- */
function path(p,x0,y0,s0,x1,y1,s1){            // first a quick lift, then a shallow arc
 const u=Math.min(1,p/.24),q=Math.max(0,(p-.16)/.84),e=q<.5?2*q*q:1-2*(1-q)**2,up=z*.7*u*(1-e)+Math.sin(e*Math.PI)*Math.min(34,Math.hypot(x1-x0,y1-y0)*.14),s=(s0+(s1-s0)*e)*(1+.18*Math.sin(Math.min(1,p*1.05)*Math.PI)),m=s0+(s1-s0)*e;
 return[x0+(x1-x0)*e+(m-s)/2,y0+(y1-y0)*e-up+(m-s)/2,s]}
function wake2(){if(!raf)raf=requestAnimationFrame(frame)}
const paint=()=>wake2();
function box(a,b,w,h,r,f){x.fillStyle=f;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
function frame(now){raf=0;let busy=false;const dt=Math.min(40,now-(last||now-16));last=now;
 x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const bw=z*L.w,bh=z*L.h;
 x.save();x.shadowColor='#22282a26';x.shadowBlur=22*dpr;x.shadowOffsetY=8*dpr;box(bx-7,by-7,bw+14,bh+14,12,'#fff');x.restore();
 const pulse=.5+.5*Math.sin(now/170),lift=sel&&sel.set?new Set(sel.set):null;
 const wave=wonAt?(now-wonAt)/28:0;
 for(let i=0;i<S.g.length;i++){const[a,b]=spot(i),t=L.cell[i],c=S.g[i],held=land[i]>now;
  if(held)busy=true;
  x.fillStyle=INKS[t];x.fillRect(a,b,z+.3,z+.3);
  if(!c||held){                                   // open spot: sunk into the board
   x.fillStyle=t==='k'?'#0006':'#00000030';x.fillRect(a,b,z+.3,z+.3);x.fillStyle=t==='k'?'#ffffff2b':'#ffffff3a';x.beginPath();x.arc(a+z/2,b+z/2,z*.14,0,7);x.fill();
   if(!c&&((sel&&sel.c===t)||(hint&&hint.open===t))){x.fillStyle='rgba(255,255,255,'+(.25+.5*pulse)+')';x.fillRect(a+1,b+1,z-2,z-2);busy=true}}
  else if(c===t)x.drawImage(sprite(c,z,true),a,b,z,z);
  else if(!lift?.has(i)){let d=z*.94,up=0;if(hint?.set?.has(i)){d=z*(1+.16*pulse);busy=true;x.fillStyle='#fff';x.fillRect(a,b,z,z)}
   const m=(z-d)/2;x.drawImage(sprite(c,z),a+m,b+m-up,d,d)}
  if(wave){const w=wave-(i%L.w)-(i/L.w|0);if(w>0&&w<7){x.fillStyle='rgba(255,255,255,'+.75*(1-Math.abs(w-3)/4)+')';x.fillRect(a,b,z,z)}if(w<8)busy=true}}
 if(lift)for(const i of lift){const[a,b]=spot(i);x.fillStyle='#0004';x.fillRect(a,b,z,z)}
 if(lift)for(const i of lift){const[a,b]=spot(i),d=z*1.12;x.drawImage(sprite(sel.c,z),a+(z-d)/2,b+(z-d)/2-z*.28,d,d)}
 // tray
 const th=rows*tz;x.save();x.shadowColor='#22282a1f';x.shadowBlur=18*dpr;x.shadowOffsetY=5*dpr;box(tx-8,ty-7,tz*ROW+16,th+14,14,'#fff');x.restore();
 for(let i=0;i<S.cap;i++){const[a,b]=slot(i);x.fillStyle='#e4e0d7';x.beginPath();x.arc(a+tz/2,b+tz/2,tz*.36,0,7);x.fill()}
 const k=calm?1:1-Math.exp(-dt/52);
 const air=[];
 for(const t of tray){if(t.f){busy=true;const p=(now-t.f.at)/t.f.d;if(p<1){const q=path(Math.max(0,p),t.f.x,t.f.y,t.f.s,t.X+tz*.05,t.Y+tz*.05,tz*.9);[t.x,t.y,t.s]=q;air.push(t);continue}t.f=null;t.x=t.X;t.y=t.Y;t.s=tz*.9}
  if(t.at>now){busy=true}else{t.x+=(t.X-t.x)*k;t.y+=(t.Y-t.y)*k;t.s+=(tz*.9-t.s)*k;if(Math.abs(t.X-t.x)+Math.abs(t.Y-t.y)+Math.abs(tz*.9-t.s)>.4)busy=true;else{t.x=t.X;t.y=t.Y;t.s=tz*.9}}
  const on=sel&&sel.tray&&sel.c===t.c,d=t.s*(on?1+.1*pulse:1);if(on)busy=true;const h=t.s>=tz*.88?tz:t.s/.9;x.drawImage(sprite(t.c,tz),t.x+(h-d)/2,t.y+(h-d)/2,d,d)}
 // gems in the air
 for(const t of air.reverse())x.drawImage(sprite(t.c,tz),t.x,t.y,t.s,t.s);
 fly=fly.filter(f=>f.at+f.d>now);
 for(let n=fly.length-1;n>=0;n--){const f=fly[n];busy=true;const p=Math.max(0,(now-f.at)/f.d),[X,Y]=spot(f.i),q=path(p,f.x,f.y,f.s,X,Y,z);x.drawImage(sprite(f.c,tz),q[0],q[1],q[2],q[2])}
 if(press&&press.moved&&sel){const d=tz*1.15;x.drawImage(sprite(sel.c,tz),press.x-d/2,press.y-d/2-tz*.9,d,d)}
 if(busy||(press&&!press.drag))wake2();else last=0}

/* ---------- moves ---------- */
// Gems travel as a stream: each one lifts, then follows the gem ahead of it. Big clusters stream faster, so the whole move takes about the same time.
const AIR=calm?1:330,span=n=>calm?0:Math.min((n-1)*42,540),gap=n=>n>1?span(n)/(n-1):0;
function chime(n){const m=Math.min(n,12),step=m>1?span(n)/(m-1)/1000:0;for(let k=0;k<m;k++)ping(NOTE[Math.floor(k*NOTE.length/m)],AIR/1000+k*step,.045,.2)}
function say(t,ms=2600){const e=$('say');e.textContent=t;e.classList.add('show');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('show'),ms)}
function info(){const n=S.g.reduce((a,c,i)=>a+(c!==L.cell[i]),0);$('lv').textContent='Level '+L.n;$('sub').textContent=n?n+(n===1?' gem':' gems')+' to place'+(L.hard?', small tray':''):'Finished';
 $('bUndo').disabled=!hist.length||!!wonAt;$('bRow').disabled=S.extra||!!wonAt;$('bHint').disabled=!!wonAt;$('bHint').classList.toggle('on',!!hint)}
const snap=m=>hist.push({m,s:copy(S),x:S.extra});
function build(){                                   // tray pieces from the counts, keeping the order colors arrived in
 const order=[...new Set(tray.map(t=>t.c))];for(const c in S.t)if(!order.includes(c))order.push(c);tray=[];for(const c of order)for(let i=0;i<(S.t[c]||0);i++)tray.push({c,x:0,y:0,s:tz,at:0});seat(true)}
function doPick(i){sel=null;const c=S.g[i],b=copy(S),ex=S.extra,all=pick(L,S,i);if(!all.length)return false;hist.push({m:i,s:b,x:ex});
 const now=performance.now();let at=tray.length;for(let k=tray.length-1;k>=0;k--)if(tray[k].c===c){at=k+1;break}
 tray.splice(at,0,...all.map((j,k)=>{const[X,Y]=spot(j);return{c,x:X,y:Y,s:z,at:0,f:{x:X,y:Y,s:z,at:now+k*gap(all.length),d:AIR}}}));seat();
 chime(all.length);after();
 const more=all.some(j=>L.nb[j].some(m=>S.g[m]===c&&L.cell[m]!==c));if(more)say('The tray is full, so '+all.length+(all.length===1?' gem':' gems')+' went in');return true}
const log=(m,b,ex,drag)=>hist.push({m,s:b,x:ex,drag,join:drag&&!!hist.length&&!!hist[hist.length-1].drag&&hist[hist.length-1].drag===drag});
function doMove(i,j,drag){const c=S.g[i],b=copy(S),ex=S.extra,r=move(L,S,i,j);if(!r)return false;log([i,j],b,ex,drag);
 const now=performance.now();r.to.forEach((k,n)=>{const[X,Y]=spot(r.from[n]),at=now+n*gap(r.to.length),d=AIR;land[k]=at+d;fly.push({i:k,c,x:X,y:Y,s:z,at,d})});
 chime(r.to.length);
 const rest=sel&&sel.set?sel.set.filter(k=>loose(L,S.g,k)&&S.g[k]===c):[];sel=null;if(rest.length)choose(rest[0]);after();return true}
function choose(i){sel={i,c:S.g[i],set:cluster(L,S,i)};hint=null}
function doPlace(i,drag){const c=L.cell[i],b=copy(S),ex=S.extra,all=place(L,S,i);if(!all.length)return false;log(i,b,ex,drag);if(sel&&sel.tray&&!S.t[sel.c])sel=null;
 const now=performance.now(),own=tray.filter(t=>t.c===c).slice(-all.length).reverse();tray=tray.filter(t=>!own.includes(t));
 all.forEach((j,k)=>{const t=own[k],at=now+k*gap(all.length),d=AIR;land[j]=at+d;fly.push({i:j,c,x:t.x,y:t.y,s:t.s,at,d})});seat();for(const t of tray)if(t.x!==t.X||t.y!==t.Y)t.at=now+span(all.length);
 chime(all.length);after();return true}
function after(){touched=true;hint=null;info();paint();
 if(won(L,S)){wonAt=performance.now()+(calm?0:900);if(!save.done.includes(L.n))save.done.push(L.n);hist=[];save.lv=L.n+1;store();info();
  setTimeout(()=>{NOTE.concat(1568).forEach((f,k)=>ping(f,k*.09,.06,.6))},800);const n=L.n;
  setTimeout(()=>{if(L.n!==n||!wonAt)return;$('winH').textContent=L.name;$('winT').textContent='Level '+n+' is finished. '+L.cell.length+' gems, all home.';$('win').hidden=false},2300);return}
 store();if(stuck(L,S))setTimeout(()=>say(S.extra?'The tray is full and nothing in it fits yet. Undo a step or two.':'The tray is full and nothing in it fits yet. Undo, or add a row.',5000),350)}
function undo(){if(!hist.length||wonAt)return;let h;do h=hist.pop();while(h.join&&hist.length);const cap=h.s.cap;S=h.s;S.extra=h.x;hint=sel=null;press=null;fly=[];land={};build();touched=true;store();info();if(cap!==rows*ROW)fit();paint();ping(392,0,.04,.12)}
function row(){if(S.extra||wonAt)return;snap('+');S.cap+=ROW;S.extra=true;touched=true;hint=null;store();info();fit();say('One more tray row for this level')}
function tip(){if(wonAt)return;wake();
 if(hint){const h=hint;hint=null;sel=null;if(h.from!=null)doMove(h.from,h.i);else if(h.open!=null)doPlace(h.i);else doPick(h.i);return}
 sel=null;const o=canPlace(L,S);if(o>=0){hint={open:L.cell[o],i:o};info();paint();say('These spots match gems in your tray. Tap Hint again to set them.');return}
 const p=sum(S.t)<S.cap&&solve(L,S,5,1500),q=direct(L,S);if(q&&(!p||!p.length||move(L,copy(S),...q).to.length>3)){hint={open:S.g[q[0]],i:q[1],from:q[0],set:new Set(cluster(L,S,q[0]))};info();paint();say('This cluster can go straight to those spots. Tap Hint again to move it.');return}
 if(p&&p.length){hint={i:p[0],set:new Set(pickSet(L,S,p[0]))};info();paint();say('Put this cluster in the tray next. Tap Hint again to do it.')}
 else say(S.extra?'No way through from here. Undo a few steps, then try Hint again.':'No way through from here. Undo a few steps, or add a row.',4200)}
function start(n,moves){L=level(n);S={g:L.gems.slice(),t:{},cap:L.rows*ROW};S.extra=false;hist=[];tray=[];fly=[];land={};press=sel=hint=null;wonAt=0;asked=false;$('win').hidden=true;
 for(const m of moves||[]){if(m==='+'){if(S.extra)break;snap('+');S.cap+=ROW;S.extra=true;continue}
  if(Array.isArray(m)){const b=copy(S),e=S.extra;if(!Number.isInteger(m[0])||!move(L,S,m[0],m[1]))break;hist.push({m,s:b,x:e});continue}
  if(!Number.isInteger(m)||m<0||m>=S.g.length)break;const b=copy(S),e=S.extra,a=S.g[m]?pick(L,S,m):place(L,S,m);if(!a.length)break;hist.push({m,s:b,x:e})}
 save.lv=n;build();info();fit()}

/* ---------- touch ---------- */
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function find(px,py,ok,reach){const u=(px-bx)/z,v=(py-by)/z,a=Math.floor(u),b=Math.floor(v);let best=-1,bd=reach;
 for(let j=b-2;j<=b+2;j++)for(let i=a-2;i<=a+2;i++)if(i>=0&&j>=0&&i<L.w&&j<L.h&&ok(j*L.w+i)){const d=i===a&&j===b?0:Math.hypot(u-i-.5,v-j-.5);if(d<bd){bd=d;best=j*L.w+i}}return best}
const isLoose=i=>loose(L,S.g,i),mine=i=>!!(sel&&sel.set)&&L.cell[i]===sel.c;
const fits=i=>!S.g[i]&&(mine(i)||S.t[L.cell[i]]>0),inTray=(px,py)=>py>ty-9&&py<ty+rows*tz+16;
let strokes=0;
const set=(i,drag)=>mine(i)?doMove(sel.i,i,drag):doPlace(i,drag);
function stash(){if(sum(S.t)>=S.cap){say(S.extra?'The tray is full. Set some gems on the board first, or undo.':'The tray is full. Set some gems on the board first, or add a row.');return}doPick(sel.i)}
cv.addEventListener('pointerdown',e=>{if(wonAt||press||!e.isPrimary)return;wake();const[px,py]=xy(e);$('say').classList.remove('show');try{cv.setPointerCapture(e.pointerId)}catch{}
 if(inTray(px,py)){if(sel&&sel.set){stash();return}
  const t=px>=tx&&px<tx+tz*ROW?tray[Math.max(0,Math.floor((py-ty)/tz))*ROW+Math.floor((px-tx)/tz)]:null;hint=null;
  if(!t||(sel&&sel.c===t.c))sel=null;else{sel={c:t.c,tray:true};if(!S.g.some((c,i)=>!c&&L.cell[i]===t.c))say('No open spots for this color yet')}info();paint();return}
 const a=Math.floor((px-bx)/z),b=Math.floor((py-by)/z),at=a>=0&&b>=0&&a<L.w&&b<L.h?b*L.w+a:-1;
 if(sel&&at>=0&&!S.g[at]&&!fits(at)&&find(px,py,fits,1.2)<0){say('That spot needs a different color');return}
 const i=find(px,py,j=>fits(j)||isLoose(j),1.7);if(i<0){if(at>=0&&!S.g[at])say('Pick up gems of this color first');sel=null;paint();return}
 if(fits(i)){const c=L.cell[i],id=++strokes;press={drag:id,c};set(i,id);return}
 const same=!!(sel&&sel.set&&sel.set.includes(i));choose(i);press={i,px,py,x:px,y:py,same};ping(659,0,.035,.1);info();paint();
 if(!same&&!S.g.some((c,j)=>!c&&L.cell[j]===sel.c))say('No open spots for these yet. Tap the tray to hold them.',2200)});
cv.addEventListener('pointermove',e=>{if(!press||!e.isPrimary)return;const[px,py]=xy(e);if(press.drag){const i=find(px,py,j=>fits(j)&&L.cell[j]===press.c,.9);if(i>=0)set(i,press.drag);return}
 press.x=px;press.y=py;if(Math.hypot(px-press.px,py-press.py)>22)press.moved=true;if(press.moved)paint()});
cv.addEventListener('pointerup',e=>{if(!press||!e.isPrimary)return;const p=press,[px,py]=xy(e);press=null;
 if(!p.drag&&sel){if(p.moved){if(inTray(px,py))stash();else{const i=find(px,py-tz*.9,j=>!S.g[j]&&mine(j),1.7),k=i<0?find(px,py,j=>!S.g[j]&&mine(j),1.7):i;if(k>=0)doMove(sel.i,k)}}else if(p.same)sel=null}paint()});
cv.addEventListener('pointercancel',()=>{press=null;paint()});

/* ---------- buttons and sheets ---------- */
const show=i=>{$(i).hidden=false},shut=()=>{for(const s of['help','menu','gal'])$(s).hidden=true;if(!save.seen){save.seen=true;store()}};
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=shut);
for(const s of['help','menu','gal'])$(s).onclick=e=>{if(e.target===$(s))shut()};
addEventListener('keydown',e=>{if(e.key==='Escape'){shut();sel=null;paint()}else if(e.key==='z'&&(e.metaKey||e.ctrlKey))undo()});
$('bUndo').onclick=()=>{wake();undo()};$('bHint').onclick=tip;$('bRow').onclick=row;
$('bAgain').onclick=()=>{if(hist.length>6&&!asked){asked=true;say('Tap Restart again to clear this level');setTimeout(()=>asked=false,3000);return}touched=true;start(L.n);store()};
$('bNext').onclick=()=>{wake();start(L.n+1);store()};
$('bHelp').onclick=()=>show('help');
const label=()=>$('tSound').textContent='Sound: '+(save.sound?'on':'off');
$('tSound').onclick=()=>{save.sound=!save.sound;label();store();wake();ping(880)};
const clamp=v=>Math.max(1,Math.min(9999,Math.round(+v)||1));
$('bMenu').onclick=()=>{$('lvIn').value=L.n;label();const n=save.done.length;$('stat').textContent=n?n+(n===1?' picture':' pictures')+' finished. Jump to any level you like.':'Jump to any level you like. Later ones are bigger and tighter.';show('menu')};
$('bDown').onclick=()=>$('lvIn').value=clamp($('lvIn').value-1);$('bUp').onclick=()=>$('lvIn').value=clamp(+$('lvIn').value+1);
$('bGo').onclick=()=>{const n=clamp($('lvIn').value);shut();touched=true;if(n!==L.n||wonAt){start(n);store()}};
$('lvIn').onkeydown=e=>{if(e.key==='Enter')$('bGo').click()};
$('bGal').onclick=()=>{$('menu').hidden=true;const d=save.done.slice(-90).reverse();$('galT').textContent=d.length?'Tap one to play it again.':'Nothing here yet. Finish a picture and it hangs here.';const g=$('grid');g.textContent='';
 for(const n of d){const p=picture(n),b=document.createElement('button'),q=document.createElement('canvas');q.width=p.w;q.height=p.h;const c=q.getContext('2d');p.cell.forEach((k,i)=>{c.fillStyle=INKS[k];c.fillRect(i%p.w,i/p.w|0,1,1)});b.append(q,n+'. '+p.name);b.onclick=()=>{shut();touched=true;start(n);store()};g.append(b)}show('gal')};
new ResizeObserver(fit).observe($('stage'));
start(save.lv,save.moves);if(!save.seen)show('help');
if(location.hostname.endsWith('github.io')){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
window.inlay={get L(){return L},get S(){return S},get geo(){return{bx,by,z,tx,ty,tz}},start};
}
