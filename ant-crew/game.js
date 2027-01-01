// Ant Crew: drawing, ants, touch, sound and saving. The rules are in engine.js.
{
const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY='crumb-save-1',MAPS=3,PACE=.16,EVERY=115;     // pixels per millisecond, and the time between two ants of a crew. MAPS goes up when the pictures change
let save={lv:1,done:[],sound:true,moves:[],seen:false,fast:1,t:0},L,S,hist=[],V=[],ants=[],took=[],puffs=[],spots={},hint=null,hand=false,over=0,told=false,asked=false,touched=false;
let WALK=.02,W=0,H=0,dpr=1,z=12,bx=0,by=0,hx=0,hy=0,tw=70,th=46,deep=12,sy=0,gy=0,rowH=54,T=0,raf=0,last=0;

/* ---------- saving: this browser, plus the Claude account copy when there is one ---------- */
let cloud=null,cloudT=0;
const good=s=>s&&typeof s==='object'&&Number.isInteger(s.lv)&&s.lv>0&&Array.isArray(s.done)&&Array.isArray(s.moves);
const fresh=s=>s.maps===MAPS?s:{...s,maps:MAPS,moves:[]}; // taps from older, smaller pictures don't fit the new ones
try{const s=JSON.parse(localStorage.getItem(KEY));if(good(s))save={...save,...fresh(s)}}catch{}
function store(){save.t=Date.now();save.maps=MAPS;save.moves=hist.map(h=>h.m);try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}
 if(cloud){clearTimeout(cloudT);cloudT=setTimeout(()=>cloud.set({json:JSON.stringify(save),t:save.t}).catch(()=>{}),1200)}}
(async()=>{try{const db=await window.claude?.use?.('db'),user=await window.claude?.use?.('user');if(!db||!user)return;
 const ref=db.doc('data/users/'+await user.id()+'/crumb'),snap=await ref.get();
 if(snap.exists){const d=snap.data(),s=JSON.parse(d.json);if(good(s)&&s.t>save.t&&!touched){save={...save,...fresh(s)};start(save.lv,save.moves)}}
 cloud=ref}catch{}})();

/* ---------- sound ---------- */
let ac,lastTick=0;
function wake(){if(save.sound)try{ac??=new(window.AudioContext||window.webkitAudioContext);if(ac.state==='suspended')ac.resume()}catch{}}
function ping(f,at=0,v=.06,d=.16,type='triangle',to=f){if(!ac||!save.sound)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)}
function tick(k){const n=performance.now();if(n-lastTick<45)return;lastTick=n;ping([392,440,494,587,659][k%5],0,.035,.07,'triangle',300)}

/* ---------- pictures of blocks, ants and tiles, cut once per size ---------- */
let art={};
const mix=(h,t,a)=>{const n=parseInt(h.slice(1),16),m=t?255:0;return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(m-v)*a))+')'};
function cutout(key,w,h,draw){if(art[key])return art[key];const q=document.createElement('canvas');q.width=Math.max(1,Math.ceil(w*dpr));q.height=Math.max(1,Math.ceil(h*dpr));const g=q.getContext('2d');g.scale(dpr,dpr);draw(g);return art[key]=q}
// One molded block: a front wall, a rounded top, and a soft shine along the front lip. Used for picture blocks and number tiles.
function mold(g,h,w,d,wall,c){const dark=c==='k',lite=c==='w',rr=w*.17,lin=(a,b,p,q,st)=>{const l=g.createLinearGradient(a,b,p,q);for(const[o,v]of st)l.addColorStop(o,v);return l};
 g.fillStyle=lin(0,d*.8,0,d+wall,[[0,mix(h,0,lite?.12:.2)],[1,mix(h,0,lite?.3:.5)]]);g.beginPath();g.roundRect(0,d*.4,w,d*.6+wall,rr);g.fill();
 g.save();g.beginPath();g.roundRect(0,0,w,d,rr);g.clip();
 g.fillStyle=lin(0,0,0,d,[[0,mix(h,1,dark?.1:.14)],[.3,h],[.8,mix(h,1,dark?.05:.07)],[1,mix(h,0,lite?.07:.12)]]);g.fillRect(0,0,w,d);
 g.fillStyle=lin(0,0,w,0,[[0,'rgba(0,0,0,'+(lite?.1:.2)+')'],[.14,'rgba(0,0,0,0)'],[.88,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,'+(lite?.08:.16)+')']]);g.fillRect(0,0,w,d);
 const big=w>30,t=d*(big?.86:.76),k=d*(big?.09:.19);g.fillStyle=lin(0,t,0,t+k,[[0,'rgba(255,255,255,0)'],[.55,'rgba(255,255,255,'+(dark?.24:big?.42:.5)+')'],[1,'rgba(255,255,255,0)']]);g.beginPath();g.roundRect(w*.1,t,w*.8,k,k/2);g.fill();g.restore()}
const WALL=.42,block=c=>cutout('b'+c,z,z*(1+WALL),g=>mold(g,GEMS[c],z,z,z*WALL,c));
const A=()=>Math.max(z*1.9,19);
const ant=(c,f)=>{const s=A();return cutout('a'+c+f,s,s,g=>{const h=GEMS[c],dark=mix(h,0,c==='k'?.5:.62),u=s/20;g.translate(s/2,s/2);g.scale(u,u);g.lineCap='round';g.lineJoin='round';g.strokeStyle=dark;g.lineWidth=.95;
 for(const m of[-1,1])for(let i=0;i<3;i++){const sw=((i+(m>0?1:0)+f)%2?1:-1)*1.3,a=(i-1)*1.3;g.beginPath();g.moveTo(a,m);g.lineTo(a+(i-1)*1.7+sw*.4,m*3.6);g.lineTo(a+(i-1)*3+sw,m*5.8);g.stroke()}
 g.lineWidth=.8;for(const m of[-1,1]){g.beginPath();g.moveTo(6,m*.8);g.lineTo(7.8,m*2.5);g.lineTo(9.4,m*2.2);g.stroke()}
 for(const[a,r,t]of[[-5.2,3.6,2.5],[.1,2.3,1.35],[4.7,2.1,1.9]]){g.fillStyle=dark;g.beginPath();g.ellipse(a,0,r+.7,t+.7,0,0,7);g.fill();g.fillStyle=h;g.beginPath();g.ellipse(a,0,r,t,0,0,7);g.fill()}})};
const tile=(c,front)=>cutout('t'+c+front,tw,th+deep,g=>mold(g,c==='?'?'#a9aaa4':GEMS[c],tw,th,front?deep:deep*.6,c));
const pale=c=>c!=='?'&&'wyslqaog'.includes(c);
function word(t,a,b,s,c){x.font='700 '+s+'px Figtree,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=c;x.fillText(t,a,b)}

/* ---------- layout ---------- */
function fit(){const r=cv.getBoundingClientRect();if(!r.width||!L)return;dpr=Math.min(3,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;art={};
 const wide=Math.min(W,560);tw=th=Math.min(64,(wide-24-(S.cap-1)*8)/S.cap,H*.088);deep=th*.24;rowH=th+deep+7;
 const low=42+th+deep+16+rowH*2.2+4;z=Math.min((wide-36)/(L.w+1.2),(H-low-22)/(L.h+1.2));z=Math.floor(z*dpr)/dpr;WALK=PACE/z;
 const tot=z*(L.h+1.2)+22+low,top=Math.max(6,Math.min(26,(H-tot)/2));bx=(W-z*L.w)/2;by=top+8+z*.6;hx=W/2;hy=by+z*(L.h+.6)+31;sy=hy+24;gy=sy+th+deep+16;
 for(const a of ants)a.p=a.g.map(px);spots={};paint()}
const px=p=>p===0?[hx,hy]:[bx+p[0]*z,by+p[1]*z];
const slotX=i=>{const g=Math.min(18,(Math.min(W,560)-20-tw*S.cap)/(S.cap-1));return W/2-(tw*S.cap+g*(S.cap-1))/2+i*(tw+g)};
const colX=i=>W/2-tw/2+(i-1)*(tw+Math.min(28,W*.06));

/* ---------- drawing ---------- */
const pace=()=>over===1?3:save.fast;                   // once the last crew is sent, the finish always runs at 3x
const paint=()=>{if(!raf)raf=requestAnimationFrame(frame)};
function box(a,b,w,h,r,f){x.fillStyle=f;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
function shown(v){let n=v.n;for(const s of v.out)if(s<=T)n--;return n}
function where(a){const d=(a.t2-a.t1)?(T<a.t1?(T-a.t0)*a.v:Math.max(0,a.len-(T-a.t1)*a.v)):0,back=T>=a.t1;let k=1;while(k<a.cum.length-1&&a.cum[k]<d)k++;const p=a.p[k-1],q=a.p[k],s=a.cum[k]-a.cum[k-1]||1,f=Math.min(1,Math.max(0,(d-a.cum[k-1])/s)),dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy)||1,o=a.lane*z*(back?-1:1);
 return[p[0]+dx*f-dy/m*o,p[1]+dy*f+dx/m*o,Math.atan2(dy,dx)+(back?Math.PI:0)]}
function frame(now){raf=0;const dt=Math.min(50,now-(last||now-16));last=now;let busy=ants.length>0;if(busy||V.some(v=>v&&v.out.some(s=>s>T)))T+=dt*pace();
 const ease=1-Math.exp(-dt/70),pulse=.5+.5*Math.sin(now/170);
 x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const e=z*.6,tx=bx-e,ty=by-e,w=z*L.w+e*2,h=z*L.h+e*2;     // enamel tray
 x.save();x.shadowColor='#22282a26';x.shadowBlur=22*dpr;x.shadowOffsetY=8*dpr;box(tx-7,ty-7,w+14,h+14,16,'#fff');x.restore();box(tx,ty,w,h,10,'#d5d0c5');
 const here=i=>L.cell[i]&&(S.g[i]||took[i]>T);x.fillStyle='#22282a21';x.beginPath();for(let i=0;i<S.g.length;i++)if(here(i)&&(i+L.w>=S.g.length||!here(i+L.w)||i%L.w===L.w-1||!here(i+1)))x.rect(bx+(i%L.w)*z+z*.12,by+(i/L.w|0)*z+z*.5,z*1.08,z*1.14);x.fill();
 for(let i=0;i<S.g.length;i++){const c=L.cell[i];if(c&&(S.g[i]||took[i]>T))x.drawImage(block(c),bx+(i%L.w)*z,by+(i/L.w|0)*z,z,z*(1+WALL))}
 if(hint){busy=true}
 // ant hole
 x.fillStyle='#cfc9bc';x.beginPath();x.ellipse(hx,hy+1,34,12.5,0,0,7);x.fill();x.fillStyle='#2a2623';x.beginPath();x.ellipse(hx,hy+1.5,29,9.8,0,0,7);x.fill();
 // slots
 for(let i=0;i<S.cap;i++){const a=slotX(i);const k=x.createLinearGradient(0,sy,0,sy+th*.3);k.addColorStop(0,'#bfb9ac');k.addColorStop(1,'#d5d0c5');box(a,sy,tw,th+deep*.7,tw*.17,k);box(a+1,sy+th+deep*.7-1.5,tw-2,1.5,1,'#fff')}
 V.forEach((v,i)=>{if(!v)return;const X=slotX(i),n=shown(v);v.x+=(X-v.x)*ease;v.y+=(sy-v.y)*ease;if(Math.abs(X-v.x)+Math.abs(sy-v.y)>.5)busy=true;else{v.x=X;v.y=sy}
  if(!n){V[i]=null;puffs.push({x:X+tw/2,y:sy+th/2,c:v.c,at:now});busy=true;return}
  if(v.out.some(s=>s>T))busy=true;x.drawImage(tile(v.c,true),v.x,v.y,tw,th+deep);word(n,v.x+tw/2,v.y+th*.53,th*.4,pale(v.c)?'#22282a':'#fff')});
 // stacks, back to front
 x.save();x.beginPath();x.rect(0,gy-14,W,H-gy+14);x.clip();
 S.cols.forEach((c,k)=>{for(let r=Math.min(c.length,5)-1;r>=0;r--){const t=c[r],Y=gy+r*rowH;let q=spots[t.id]??=Y+(T?rowH:0);q+=(Y-q)*ease;if(Math.abs(Y-q)>.4)busy=true;else q=Y;spots[t.id]=q;if(q>H)continue;
   const X=colX(k),hid=t.hide&&r>0,on=(hint&&hint.col===k&&r===0)||(hand&&r<3);if(on){busy=true;x.globalAlpha=.45+.55*pulse;box(X-4,q-4,tw+8,th+deep+8,tw*.22,'#c8502c');x.globalAlpha=1}
   x.drawImage(tile(hid?'?':t.c,r===0),X,q,tw,th+deep);word(hid?'?':t.n,X+tw/2,q+th*.53,th*.4,!hid&&pale(t.c)?'#22282a':'#fff');if(r){x.globalAlpha=.38;box(X-1,q-1,tw+2,th+deep*.6+2,tw*.17,'#e7e3da');x.globalAlpha=1}}});
 x.restore();
 // ants
 const s=A();ants=ants.filter(a=>{if(T<a.t2)return true;tick(a.k);return false});
 for(const a of ants){if(T<a.t0)continue;const[X,Y,r]=where(a),f=Math.floor((T-a.t0)/70+a.k)%2;x.save();x.translate(X,Y);x.rotate(r);const g=Math.min(1,(T-a.t0)/90,(a.t2-T)/90);x.scale(g,g);x.drawImage(ant(a.c,f),-s/2,-s/2,s,s);if(T>=a.t1){x.translate(s*.42,0);x.rotate(-r);x.drawImage(block(a.c),-z*.45,-z*.5,z*.9,z*1.2)}x.restore()}
 puffs=puffs.filter(p=>now-p.at<380);for(const p of puffs){busy=true;const q=(now-p.at)/380;x.globalAlpha=1-q;x.fillStyle=GEMS[p.c];for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.arc(p.x+Math.cos(a)*(14+q*26),p.y+Math.sin(a)*(10+q*20),5*(1-q)+1,0,7);x.fill()}x.globalAlpha=1}
 if(!ants.length&&!V.some(v=>v&&v.out.some(s=>s>T))){if(over===1){over=2;finish()}else if(jammed(S)&&!told&&!cleared(S)){told=true;ping(330,0,.06,.3,'triangle',220);say(S.extra?'Every slot is waiting. Undo a tap or two and try another order.':'Every slot is waiting. Undo a tap or two, or add a slot.',6000)}}
 if(busy)paint();else last=0}

/* ---------- ant paths: shortest way round the blocks, then pulled straight ---------- */
function route(i,free){const w=L.w+2,h=L.h+2,ok=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&(!a||!b||a===w-1||b===h-1||free[(b-1)*L.w+a-1]);
 const goal=(((i/L.w|0)+1)*w)+i%L.w+1,from=(h-1)*w+(w>>1),prev=new Int32Array(w*h).fill(-1),q=[from];prev[from]=from;
 for(let k=0;k<q.length&&prev[goal]<0;k++){const j=q[k],a=j%w,b=j/w|0;for(const[c,d]of[[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){const A=a+c,B=b+d,m=B*w+A;if(!ok(A,B)||prev[m]>=0||(c&&d&&(!ok(A,b)||!ok(a,B))))continue;prev[m]=j;q.push(m)}}
 const raw=[];for(let j=goal;;j=prev[j]){raw.unshift(j);if(j===from||prev[j]<0)break}
 const at=j=>[j%w-.5,(j/w|0)-.5],see=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*4);for(let k=0;k<=n;k++){const u=p[0]+(q[0]-p[0])*k/n,v=p[1]+(q[1]-p[1])*k/n;for(const[a,b]of[[.3,0],[-.3,0],[0,.3],[0,-.3]])if(!ok(Math.floor(u+a+1),Math.floor(v+b+1)))return false}return true};
 const pts=[at(raw[0])];for(let k=0;k<raw.length-1;){let m=raw.length-1;while(m>k+1&&!see(at(raw[k]),at(raw[m])))m=k+1+((m-k-1)*.7|0);pts.push(at(raw[m]));k=m}
 return{pts:[0,...pts],cells:raw.map(j=>{const a=j%w,b=j/w|0;return!a||!b||a===w-1||b===h-1?-1:(b-1)*L.w+a-1})}}
function march(jobs){                              // turn the decided order into walking times
 for(const{a,i,free}of jobs){const v=V.find(v=>v&&v.id===a.id),{pts,cells}=route(i,free),p=pts.map(px),cum=[0];for(let k=1;k<p.length;k++)cum.push(cum[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1])/z);
  const len=cum[cum.length-1],go=len/WALK;let t0=Math.max(T+170,v.next||0);cells.forEach((c,k)=>{if(c>=0&&c!==i&&took[c])t0=Math.max(t0,took[c]+30-go*(k+2)/(cells.length+1))});
  v.next=t0+EVERY;v.out.push(t0);const t1=t0+go;took[i]=t1;ants.push({v:WALK,c:a.c,g:pts,p,cum,len,t0,t1,t2:t1+go,k:ants.length,lane:((i*7)%5-2)*.11})}}

/* ---------- moves ---------- */
function say(t,ms=2600){const e=$('say');e.textContent=t;e.classList.add('show');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('show'),ms)}
const hush=()=>$('say').classList.remove('show');
function info(){const n=S.g.filter(Boolean).length;$('lv').textContent='Level '+L.n;$('sub').textContent=over?'Cleared':n+(n===1?' block':' blocks')+(L.hard?', tricky':'');
 $('bUndo').disabled=!hist.length||!!over;$('bSlot').disabled=S.extra||!!over;$('bHand').disabled=S.hand||!!over;$('bHint').disabled=!!over;$('bHint').classList.toggle('on',!!hint);$('bHand').classList.toggle('on',hand);$('bFast').textContent=pace()+'x'}
function rebuild(){ants=[];took=[];puffs=[];V=Array(S.cap).fill(null);S.act.forEach((a,i)=>{V[i]={id:a.id,c:a.c,n:a.left,out:[],x:slotX(i),y:sy}})}
function tap(col,row=0){const t=S.cols[col]?.[row];if(!t||over)return;const i=V.findIndex((v,k)=>!v&&k<S.cap);
 if(i<0||S.act.length>=S.cap){say(jammed(S)?(S.extra?'Every slot is taken. Undo a tap or two.':'Every slot is taken. Undo a tap or two, or add a slot.'):'One moment, a slot is about to open',1800);ping(220,0,.05,.12);return}
 touched=true;const before=copy(S),jobs=[];V[i]={id:t.id,c:t.c,n:t.n,out:[],x:colX(col),y:spots[t.id]??gy+row*rowH};hist.push({m:row?[col,row]:col,s:before});
 send(L,S,col,row,(a,j)=>jobs.push({a:{id:a.id,c:a.c},i:j,free:S.g.map(c=>!c)}));if(row||hand){S.hand=true;hand=false}
 march(jobs);hint=null;told=false;ping(523,0,.06,.1,'triangle',784);
 if(cleared(S)){over=1;if(!save.done.includes(L.n))save.done.push(L.n);hist=[];save.lv=L.n+1}
 store();info();paint();if(!over&&!jobs.length&&!jammed(S))say('Buried for now, so this crew will wait',2200)}
function finish(){info();[523,659,784,1047,1319].forEach((f,k)=>ping(f,k*.09,.07,.35));$('winH').textContent=L.name;$('winT').textContent='All '+L.total+' blocks carried off. Level '+L.n+' is clean.';const n=L.n;setTimeout(()=>{if(L.n===n&&over)$('win').hidden=false},450)}
function undo(){if(!hist.length||over)return;S=hist.pop().s;hint=null;hand=false;told=false;touched=true;spots={};fit();rebuild();hush();store();info();paint();ping(440,0,.05,.12,'triangle',330)}
function addSlot(){if(S.extra||over)return;touched=true;hist.push({m:'+',s:copy(S)});S.cap++;S.extra=true;V.push(null);told=false;hint=null;fit();store();info();say('One more slot for this level')}
function tip(){if(over)return;wake();hand=false;if(hint){const c=hint.col;hint=null;info();tap(c);return}
 if(jammed(S)){say(S.extra?'Every slot is waiting. Undo a tap or two first.':'Every slot is waiting. Undo a tap or two, or add a slot.');return}
 const p=solve(L,S,3000);if(p&&p.length){hint={col:p[0]};say('Send this crew next. Tap Hint again to do it.')}else say(S.extra?'No way through from here. Undo a few taps, then try Hint again.':'No way through from here. Undo a few taps, or add a slot.',4200);info();paint()}
function start(n,moves){L=level(n);S=begin(L,L.cols);hist=[];hint=null;hand=false;over=0;told=false;asked=false;T=0;spots={};ants=[];$('win').hidden=true;hush();
 for(const m of moves||[]){const b=copy(S);if(m==='+'){if(S.extra)break;S.cap++;S.extra=true}else{const[c,r]=Array.isArray(m)?m:[m,0];if(!Number.isInteger(c)||!Number.isInteger(r)||!send(L,S,c,r))break;if(r)S.hand=true}hist.push({m,s:b})}
 save.lv=n;info();fit();rebuild();paint()}

/* ---------- touch and buttons ---------- */
cv.addEventListener('pointerdown',e=>{if(!e.isPrimary||over)return;wake();const r=cv.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;
 for(let k=0;k<3;k++){const a=colX(k),g=Math.min(14,W*.03);if(X<a-g||X>a+tw+g||Y<gy-10)continue;const row=Math.floor((Y-gy+5)/rowH);
  if(hand){const q=Math.max(0,row);if(q<3&&S.cols[k][q]){tap(k,q);return}}else if(row<=0){hush();tap(k);return}else if(S.cols[k][row]){say('Only the front crew can go. Tap Pick any to jump the line once.',2600);return}}
 if(hand){hand=false;info();paint()}});
const show=i=>{$(i).hidden=false},shut=()=>{for(const s of['help','menu','gal'])$(s).hidden=true;if(!save.seen){save.seen=true;store()}};
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=shut);
for(const s of['help','menu','gal'])$(s).onclick=e=>{if(e.target===$(s))shut()};
addEventListener('keydown',e=>{if(e.key==='Escape')shut();else if(e.target===$('lvIn'))return;else if('123'.includes(e.key))tap(+e.key-1);else if(e.key==='z')undo()});
$('bUndo').onclick=()=>{wake();undo()};$('bHint').onclick=tip;$('bSlot').onclick=()=>{wake();addSlot()};
$('bHand').onclick=()=>{if(S.hand||over)return;hand=!hand;hint=null;info();paint();if(hand)say('Tap any crew you can see')};
$('bFast').onclick=()=>{if(over===1)return;const f=[1,1.5,2,3];save.fast=f[(f.indexOf(save.fast)+1)%4];store();info()};
$('bNext').onclick=()=>{wake();start(L.n+1);store()};$('bHelp').onclick=()=>show('help');
$('bAgain').onclick=()=>{shut();touched=true;start(L.n);store()};
const label=()=>$('tSound').textContent='Sound: '+(save.sound?'on':'off');
$('tSound').onclick=()=>{save.sound=!save.sound;label();store();wake();ping(784)};
const clamp=v=>Math.max(1,Math.min(9999,Math.round(+v)||1));
$('bMenu').onclick=()=>{$('lvIn').value=L.n;label();const n=save.done.length;$('stat').textContent=n?n+(n===1?' picture':' pictures')+' cleared. Jump to any level you like.':'Jump to any level you like. Every fifth one is trickier.';show('menu')};
$('bDown').onclick=()=>$('lvIn').value=clamp($('lvIn').value-1);$('bUp').onclick=()=>$('lvIn').value=clamp(+$('lvIn').value+1);
$('bGo').onclick=()=>{const n=clamp($('lvIn').value);shut();touched=true;if(n!==L.n||over){start(n);store()}};
$('lvIn').onkeydown=e=>{if(e.key==='Enter')$('bGo').click()};
$('bGal').onclick=()=>{$('menu').hidden=true;const d=save.done.slice(-90).reverse();$('galT').textContent=d.length?'Tap one to play it again.':'Nothing here yet. Clear a picture and it shows up here.';const g=$('grid');g.textContent='';
 for(const n of d){const p=picture(n),b=document.createElement('button'),q=document.createElement('canvas');q.width=p.w;q.height=p.h;const c=q.getContext('2d');p.cell.forEach((k,i)=>{c.fillStyle=k?GEMS[k]:'#d5d0c5';c.fillRect(i%p.w,i/p.w|0,1,1)});b.append(q,n+'. '+p.name);b.onclick=()=>{shut();touched=true;start(n);store()};g.append(b)}show('gal')};
new ResizeObserver(fit).observe($('stage'));document.fonts?.ready.then(paint);
start(save.lv,save.moves);if(!save.seen)show('help');
if(location.hostname.endsWith('github.io')){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
window.crumb={get L(){return L},get S(){return S},get V(){return V},get ants(){return ants},get geo(){return{colX:[0,1,2].map(colX),gy,tw,th,rowH}},start,save};
}
