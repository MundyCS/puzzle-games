import * as T from 'three';
import{make,solve,sorted,canGo,run}from'./core.js';
const $=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL={a:'#c93a33',b:'#2f6fc0',c:'#eeb92c',d:'#2b7a4b',e:'#f1eee7',f:'#e3762a',g:'#6f4aa8',h:'#7fc0e4',i:'#dd7ba3',j:'#8dbb44'},
 NAME={a:'red',b:'blue',c:'yellow',d:'green',e:'white',f:'orange',g:'purple',h:'sky blue',i:'pink',j:'lime'},GRAY='#5b6367';
const NUTS=4,NH=.47; // nuts in a set, height of one nut (a nut is 1 from center to corner)
// ---- Saved state ----
const KEY='lug-nuts-1';
const good=s=>s&&s.v===1&&s.lv>0&&Array.isArray(s.m)&&Array.isArray(s.known)&&s.best&&typeof s.best==='object';
let S={v:1,t:0,lv:1,top:1,done:0,m:[],known:[],extra:0,won:false,best:{},sound:true,feel:true};
let cloud=null,wait=0,busy=false,more=false;
async function push(){clearTimeout(wait);wait=0;if(!cloud)return;if(busy){more=true;return}busy=true;try{await cloud.set(JSON.parse(JSON.stringify(S)))}catch{}busy=false;if(more){more=false;push()}}
function save(){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}if(cloud&&!wait)wait=setTimeout(push,2500)}
function merge(a,b){const[n,o]=b.t>a.t?[b,a]:[a,b],r=JSON.parse(JSON.stringify(n));r.top=Math.max(a.top,b.top);r.done=Math.max(a.done,b.done);for(const k in o.best)r.best[k]=Math.min(r.best[k]||1e9,o.best[k]);return r}
async function link(){try{
  const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;
  const doc=db.doc('data/users/'+id+'/save'),s=await doc.get();if(s.metadata?.fromCache)return;
  if(s.exists&&good(s.data())){const d=s.data(),swap=d.t>S.t;S=merge(S,d);if(swap)load()}
  cloud=doc;if(S.t)push()}catch{}}


// ---- Game ---- bolts hold sets: {c color, h hidden, id, land:[time each nut lands]}
let G,bolts,cap,pick=-1,hint=null,fly=[],caps={},sparks=[],note='';
const str=()=>bolts.map(b=>b.map(u=>u.c).join(''));
const full=i=>bolts[i].length===G.big&&bolts[i].every(u=>u.c===bolts[i][0].c&&!u.h);
const over=()=>bolts.every((b,i)=>!b.length||full(i));
// top matching sets that are not hidden
const loose=i=>{const b=bolts[i];let n=0;while(n<b.length&&!b[b.length-1-n].h&&b[b.length-1-n].c===b.at(-1).c)n++;return n};
const room=(a,b)=>canGo(str(),cap,a,b);
function open(i){ // turn over whatever has reached the top
  const b=bolts[i],o=[];for(let k=b.length-1;k>=0&&b[k].c===b.at(-1).c;k--)if(b[k].h){b[k].h=false;b[k].pop=performance.now();S.known.push(b[k].id);o.push(b[k])}return o}
function load(){
  G=make(S.lv);cap=G.cap.slice();let id=0;
  bolts=G.B.map((s,i)=>[...s].map((c,k)=>({c,h:G.hid[i][k]&&!S.known.includes(id),id:id++})));
  if(S.extra){bolts.push([]);cap.push(G.big)}
  const ok=S.m.every(([a,b,n])=>{if(!bolts[a]||!bolts[b]||bolts[a].length<n||bolts[b].length+n>cap[b])return false;for(let k=0;k<n;k++)bolts[b].push(bolts[a].pop());return true});
  if(!ok){S.m=[];S.extra=0;return load()}
  bolts.forEach((b,i)=>b.length&&open(i));
  pick=-1;hint=null;fly=[];sparks=[];caps={};bolts.forEach((b,i)=>{if(full(i))caps[i]=0});note='';
  $('win').hidden=!S.won;stand();words()
}
const hush=()=>{fly=[];bolts.flat().forEach(u=>delete u.land)};
function shift(a,b,n){ // move n sets, spinning each nut across
  hush();const t0=performance.now(),lift=lifts[a]||0,H=NH;let k=0;
  const us=bolts[a].slice(-n).reverse();
  us.forEach(u=>{const ja=bolts[a].length-1;bolts[a].pop();const jb=bolts[b].length;bolts[b].push(u);u.land=[];
    for(let q=0;q<NUTS;q++,k++){const s=t0+(still?0:k*26),d=still?1:560;
      fly.push({c:u.c,a,za:(ja*NUTS+NUTS-1-q)*H+lift,b,zb:(jb*NUTS+q)*H,t0:s,d});u.land.push(s+d);tick(s+d-t0,k)}});
  kick();return t0+(still?0:k*26+560)-t0;
}
function move(a,b){
  const n=room(a,b);if(!n)return false;
  S.m.push([a,b,n]);const ms=shift(a,b,n);pick=-1;hint=null;note='';
  if(bolts[a].length)setTimeout(kick,20),open(a);
  if(full(b)){caps[b]=performance.now()+ms;setTimeout(()=>{burst(b);chime(0)},ms+200)}
  if(over()){S.won=true;S.done++;S.top=Math.max(S.top,S.lv+1);const o=S.best[S.lv];S.best[S.lv]=o?Math.min(o,S.m.length):S.m.length;const lv=S.lv;
    setTimeout(()=>{if(S.won&&S.lv===lv){chime(1);$('win').hidden=false;words();if(!still)spinV=.035;kick()}},ms+750)}
  save();words();return true;
}
function tap(i){
  if(S.won)return;wake();
  if(hint&&hint[0]!==i&&hint[1]!==i)hint=null;
  if(hint){const[a,b]=hint;if(i===b){pick=a}else{pick=-1}hint=null}
  if(pick===i){pick=-1}
  else if(pick>=0&&move(pick,i)){buzz();return}
  else if(bolts[i].length&&!full(i)){if(pick>=0)note='';pick=i;tick(0,3)}
  else{if(pick<0&&full(i))note='That color is finished.';pick=-1;words();kick();return}
  note='';buzz();words();kick();
}
let trail=null;
function doHint(){
  if(S.won)return;wake();if(hint){move(...hint);return}
  const st=str();let p=trail&&trail.key===st.join()?trail.p:solve(st,cap,G.big,60000);
  if(!p||!p.length){trail=null;note=S.extra?'No way through from here. Undo a few moves.':'No way through from here. Undo a few moves, or add a bolt.';pick=-1;words();kick();return}
  const[a,b]=p[0],n=canGo(st,cap,a,b),nx=st.slice();nx[b]+=nx[a].slice(-n);nx[a]=nx[a].slice(0,-n);trail={key:nx.join(),p:p.slice(1)};
  hint=[a,b];pick=-1;note='Move the raised nuts to the glowing bolt. Tap Hint again to do it.';look(a,b);words();kick();
}
function undo(){if(!S.m.length||S.won)return;wake();pick=-1;hint=null;note='';const[a,b,n]=S.m.pop();delete caps[b];shift(b,a,n);save();words()}
function again(){S.m=[];S.extra=0;S.won=false;save();load()}
function play(l){S.lv=Math.max(1,Math.min(9999,l|0||1));S.m=[];S.known=[];S.extra=0;S.won=false;save();load()}
function add(){if(S.extra||S.won)return;wake();S.extra=1;bolts.push([]);cap.push(G.big);pick=-1;hint=null;trail=null;note='One spare bolt, ready to use.';hush();save();stand();words()}
function words(){
  $('lv').textContent='Level '+S.lv;$('sub').textContent=S.m.length+(S.m.length===1?' move':' moves');
  $('bUndo').disabled=!S.m.length||S.won;$('bAdd').disabled=!!S.extra||S.won;$('bHint').disabled=S.won;$('bAgain').disabled=!S.m.length&&!S.extra;$('bHint').classList.toggle('on',!!hint);
  let t=note;
  if(!t&&!S.won){const any=bolts.some((_,a)=>!full(a)&&bolts.some((_,b)=>room(a,b)));
    t=!any?(S.extra?'No moves left. Undo a few.':'No moves left. Undo a few, or add a bolt.'):!S.m.length&&S.lv<3?(pick<0?'Tap a bolt to loosen its top color.':'Now tap where it should go.'):!S.spun&&!S.m.length?'Drag to spin the table.':''}
  if($('say').textContent!==t)$('say').textContent=t;$('say').classList.toggle('show',!!t);
  $('winT').textContent=`Level ${S.lv} done in ${S.m.length} moves. Your best is ${S.best[S.lv]||S.m.length}.`;
  document.querySelectorAll('#list>*').forEach((e,i)=>{const b=bolts[i];if(!b)return;const o=[];for(const u of b.slice().reverse()){const n=u.h?'mystery':NAME[u.c];if(o.at(-1)?.[0]===n)o.at(-1)[1]++;else o.push([n,1])}
    e.setAttribute('aria-label',`${cap[i]<G.big?'Short post':'Bolt '+(i+1)}: ${o.length?'from the top, '+o.map(x=>x[1]*NUTS+' '+x[0]).join(', '):'empty'}${pick===i?', loosened':''}`)});
}


// ---- Sound and tap feel ----
let ac;function wake(){if(!S.sound)return;try{if(navigator.audioSession)navigator.audioSession.type='ambient';ac??=new AudioContext;if(ac.state!=='running')ac.resume()}catch{}}
function tone(f,at,len,vol,type='triangle'){if(!S.sound||!ac)return;try{const t=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+len)}catch{}}
const tick=(ms,k)=>{tone(1500+k*45,ms/1000,.05,.05);tone(3900+k*60,ms/1000,.03,.018,'square')};
const chime=w=>(w?[523,659,784,1047]:[784,1175]).forEach((f,i)=>tone(f,i*.09,.45,.1));
const hasSwitch='switch' in HTMLInputElement.prototype,canFeel=hasSwitch||!!navigator.vibrate;
const buzz=()=>{if(S.feel&&!hasSwitch)try{navigator.vibrate?.(8)}catch{}};
// ---- 3D scene ----
let W=0,H=0,yaw=.3,tilt=.5,spinV=0,face=null,lifts=[],spot=[],rodH=1,Rd=3,raf=0,last=0;
const cv=$('cv'),gl=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1.05;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(22,1,1,200),pm=new T.PMREMGenerator(gl);
// a photo studio to reflect: dark walls, a big overhead softbox and tall strip lights
const studio=()=>{const s=new T.Scene();s.background=new T.Color('#8f8c86');const p=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  p('#fff',7,9,7,-1,10,3);p('#fff4e2',9,2.6,14,-9,3,6);p('#ffffff',6,1.4,14,-3.5,2,11);p('#dff2ff',5,2.2,14,10,3,4);p('#fff',2.5,8,8,3,3,-11);p('#cfcac0',1,20,20,0,-9,0);return s};
const light=()=>{scene.environment=pm.fromScene(studio(),.025).texture};light();scene.environmentIntensity=.62;
const key=new T.DirectionalLight('#fffaf2',2.2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0004;key.shadow.normalBias=.03;scene.add(key,key.target);
const rim=new T.DirectionalLight('#ffffff',.7);rim.position.set(9,8,-12);scene.add(rim);

// A true hex nut: six flats, a turned chamfer top and bottom, a round bore.
function nutShape(){
  const N=48,h=NH*.485,rc=.875,bore=.5,P=[],M=[],ap=Math.cos(Math.PI/6),slope=.62;
  const at=k=>{const a=k/N*Math.PI*2,r=ap/Math.cos(((a+Math.PI/6)%(Math.PI/3))-Math.PI/6),y=h-Math.max(0,r-rc)*slope;return{a,r,y,c:Math.cos(a),s:Math.sin(a)}};
  const v=(p,r,y,n)=>{P.push(p.c*r,y,p.s*r);M.push(...n)};
  const quad=(A,B,ra,ya,rb,yb,na,nb)=>{ // between two rings a (upper) and b (lower)
    const q=[[A,ra(A),ya(A),na(A)],[B,ra(B),ya(B),na(B)],[B,rb(B),yb(B),nb(B)],[A,rb(A),yb(A),nb(A)]];for(const i of[0,1,2,0,2,3])v(...q[i])};
  const up=()=>[0,1,0],dn=()=>[0,-1,0],l=Math.hypot(slope,1),co=p=>[p.c*slope/l,1/l,p.s*slope/l],cd=p=>[p.c*slope/l,-1/l,p.s*slope/l],inn=p=>[-p.c,0,-p.s];
  for(let k=0;k<N;k++){const A=at(k),B=at(k+1),m=(Math.floor((k/N)*6+.5))*Math.PI/3,fl=()=>[Math.cos(m),0,Math.sin(m)];
    quad(A,B,()=>bore,()=>h,()=>rc,()=>h,up,up);quad(A,B,()=>rc,()=>h,p=>Math.max(rc,p.r),p=>p.y,co,co);
    quad(A,B,p=>Math.max(p.r,.866),p=>p.y,p=>Math.max(p.r,.866),p=>-p.y,fl,fl);
    quad(A,B,p=>Math.max(rc,p.r),p=>-p.y,()=>rc,()=>-h,cd,cd);quad(A,B,()=>rc,()=>-h,()=>bore,()=>-h,dn,dn);quad(A,B,()=>bore,()=>-h,()=>bore,()=>h,inn,inn)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));return g;
}
function rodShape(len){ // helical thread, rounded tip
  const r=.44,p=.2,d=.1,pts=[],n=Math.round(len/p);for(let k=0;k<n;k++){const a=k*p,q=[r,a],m=[r,a+p*.16],o=[r-d,a+p*.58];pts.push(q,m,m,o,o,[r,a+p])}
  pts.push([r,n*p],[r*.96,n*p+.06],[r*.8,n*p+.12],[0,n*p+.125]);
  const g=new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),28),a=g.attributes.position;
  for(let i=0;i<a.count;i++){const y=a.getY(i);if(y>p&&y<n*p-p)a.setY(i,y+(Math.floor(i/pts.length)/28)*p)}return g;
}
const lathe=(p,s=96)=>{const o=[];p.slice().reverse().forEach((q,i,a)=>{const v=new T.Vector2(...q);o.push(v);if(i&&i<a.length-1)o.push(v)});return new T.LatheGeometry(o,s)};
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const steel=new T.MeshStandardMaterial({color:'#c3c7c9',metalness:1,roughness:.34}),black=new T.MeshStandardMaterial({color:'#3a4043',metalness:.3,roughness:.55}),
 red=new T.MeshPhysicalMaterial({color:'#f4f1ea',metalness:0,roughness:.5,clearcoat:.3,clearcoatRoughness:.4}),brass=new T.MeshStandardMaterial({color:'#c8502c',metalness:.1,roughness:.45});
const enamel=new T.MeshPhysicalMaterial({color:'#fff',metalness:.05,roughness:.46,clearcoat:.35,clearcoatRoughness:.35});
const MAX=340,nuts=new T.InstancedMesh(nutShape(),enamel,MAX);nuts.setColorAt(0,new T.Color('#fff'));
const qTex=paint(128,64,g=>{g.fillStyle='#fff';g.font='700 62px Figtree,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',64,35)});
const qShape=(()=>{const P=[],U=[],w=.36,h=NH*.36,d=.873;for(let k=0;k<6;k++){const a=k*Math.PI/3,c=Math.cos(a),s=Math.sin(a),v=(x,y,u,t)=>{P.push(c*d+s*x,y,s*d-c*x);U.push(u,t)};
  v(-w,-h,0,0);v(w,-h,1,0);v(w,h,1,1);v(-w,-h,0,0);v(w,h,1,1);v(-w,h,0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g})();
const marks=new T.InstancedMesh(qShape,new T.MeshBasicMaterial({map:qTex,transparent:true,depthWrite:false,color:'#dfe7ea'}),MAX);
const feet=new T.InstancedMesh(lathe([[0,.2],[.95,.2],[1.08,.14],[1.12,0]],48),black,24);
const glow=new T.InstancedMesh(new T.CylinderGeometry(1.2,1.2,1,32,1,true),new T.MeshBasicMaterial({color:'#c8502c',transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,toneMapped:false}),24);
const rings=new T.InstancedMesh(new T.TorusGeometry(1.2,.06,10,48).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:'#c8502c',toneMapped:false}),24);
const crown=new T.InstancedMesh(lathe([[.0,.86],[.22,.83],[.42,.72],[.56,.54],[.6,.34],[.62,.3],[.82,.27],[.84,.22],[.84,.04],[.8,0],[0,0]],40),brass,24);
const bits=new T.InstancedMesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),160);bits.setColorAt(0,new T.Color('#fff'));
for(const m of[nuts,marks,feet,glow,rings,crown,bits]){m.frustumCulled=false;m.count=0;scene.add(m)}
for(const m of[nuts,feet,crown]){m.castShadow=m.receiveShadow=true}
let rods,stubs;const table=new T.Group(),pads0=new T.Group();scene.add(table,pads0);
const floor=new T.Mesh(new T.PlaneGeometry(120,120).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.16}));floor.position.y=-1.25;floor.receiveShadow=true;scene.add(floor);

function plate(){ // brushed steel top with an engraved dial, so you can see it turn
  return paint(1024,1024,g=>{const c=512;g.fillStyle='#d9d6cf';g.fillRect(0,0,1024,1024);let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;
    for(let r=2;r<512;r+=1.3){g.strokeStyle=`rgba(${R()>.5?'255,255,255':'0,0,0'},${R()*.05})`;g.lineWidth=1.4;g.beginPath();g.arc(c,c,r,0,7);g.stroke()}
    g.translate(c,c);for(let k=0;k<72;k++){g.save();g.rotate(k*Math.PI/36);g.fillStyle=k%6?'#22282a33':'#c8502c';g.fillRect(-1.5-(k%6?0:1.5),-500,k%6?3:6,k%6?13:22);g.restore()}
    g.strokeStyle='#22282a26';g.lineWidth=2;g.beginPath();g.arc(0,0,470,0,7);g.stroke()})}
const topMat=new T.MeshStandardMaterial({map:plate(),metalness:.15,roughness:.6});
const wipe=g=>{for(const m of[...g.children]){m.geometry.dispose();g.remove(m)}};
function stand(){ // where each bolt goes: up to six in a ring, more as two rings; short posts stay put in front
  const tall=[],posts=[];cap.forEach((c,i)=>(c===G.big?tall:posts).push(i));const n=tall.length,inner=n<=6?0:Math.max(2,Math.round(n*.31)),m=n-inner;
  const ri=inner?[0,0,1.4,1.62,1.9,2.25][inner]:0,ro=Math.max(inner?ri+2.5:n===3?1.75:2,2.7/(2*Math.sin(Math.PI/m)));
  Rd=ro+1.5;rodH=G.big*NUTS*NH+.62;spot=[];
  tall.forEach((i,k)=>{const o=k<m,a=o?k/m*Math.PI*2:(k-m+.5)/inner*Math.PI*2,r=o?ro:ri;spot[i]={r,a,y:.2,top:rodH}});
  posts.forEach((i,k)=>{spot[i]={post:true,x:(k-(posts.length-1)/2)*Math.min(5.4,Rd),z:Rd+1.55,y:-.75,top:NUTS*NH+.5}});
  for(const o of[rods,stubs])if(o){scene.remove(o);o.geometry.dispose();o.dispose()}
  rods=new T.InstancedMesh(rodShape(rodH),steel,n);stubs=new T.InstancedMesh(rodShape(NUTS*NH+.5),steel,Math.max(1,posts.length));stubs.count=posts.length;
  for(const o of[rods,stubs]){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o)}
  wipe(table);wipe(pads0);
  const add=(g,geo,mat,y=0,x=0,z=0)=>{const q=new T.Mesh(geo,mat);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q)};
  add(table,new T.CircleGeometry(Rd-.12,96).rotateX(-Math.PI/2),topMat,.004);
  add(table,lathe([[Rd-.14,0],[Rd-.12,.07],[Rd-.05,.1],[Rd+.03,.08],[Rd+.08,0],[Rd+.08,-.5],[Rd+.02,-.58],[Rd-.2,-.6]]),red);
  add(table,lathe([[Rd+.085,-.2],[Rd+.12,-.23],[Rd+.12,-.31],[Rd+.085,-.34]]),brass);
  add(table,lathe([[Rd-.2,-.6],[Rd*.8,-.62],[Rd*.76,-1.0],[Rd*.84,-1.24]]),black);
  posts.forEach(i=>{const s=spot[i];add(pads0,lathe([[0,0],[1.28,0],[1.36,-.05],[1.38,-.14],[1.38,-.42],[1.33,-.5]],64),red,s.y,s.x,s.z)});
  key.position.set(-Rd*1.2,rodH*2+8,Rd*1.5);key.target.position.set(0,rodH*.3,0);const q=key.shadow.camera,e=Math.max(Rd,rodH*.62)+3.2;Object.assign(q,{left:-e,right:e,top:e,bottom:-e,near:1,far:70});q.updateProjectionMatrix();
  lifts=cap.map(()=>0);list();size();
}
const V=new T.Vector3(),O=new T.Object3D(),C=new T.Color();
const base=i=>{const s=spot[i];if(s.post)return[s.x,s.y,s.z];const a=s.a+yaw;return[Math.sin(a)*s.r,s.y-.2,Math.cos(a)*s.r]};
function size(){
  W=innerWidth;H=innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio||1,2.5));gl.setSize(W,H,false);cam.aspect=W/H;frameUp();kick();
}
function frameUp(){ // pull the camera back just far enough that everything fits the open area
  const b=$('stage').getBoundingClientRect(),pts=[];for(let k=0;k<24;k++){const a=k/24*6.283,c=Math.cos(a),s=Math.sin(a);pts.push([c*(Rd+.15),0,s*(Rd+.15)],[c*(Rd+.15),-1.2,s*(Rd+.15)],[c*(Rd-.4),rodH+1,s*(Rd-.4)])}
  for(const s of spot)if(s.post)pts.push([s.x-1.4,s.y-.5,s.z+1.4],[s.x+1.4,s.y-.5,s.z+1.4]);
  const ty=rodH*.42,aim=d=>{cam.clearViewOffset();cam.position.set(0,ty+Math.sin(tilt)*d,Math.cos(tilt)*d);cam.lookAt(0,ty,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){V.set(...p).project(cam);const x=(V.x+1)*W/2,y=(1-V.y)*H/2;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return{x0,x1,y0,y1}};
  let lo=12,hi=160,r;for(let k=0;k<18;k++){const d=(lo+hi)/2;r=aim(d);if(r.x1-r.x0<b.width-20&&r.y1-r.y0<b.height-26)hi=d;else lo=d}
  r=aim(hi);cam.setViewOffset(W,H,(r.x0+r.x1)/2-(b.left+b.width/2),(r.y0+r.y1)/2-(b.top+b.height/2+4),W,H);cam.updateProjectionMatrix();
}
const kick=()=>{raf||=requestAnimationFrame(frame)},ease=t=>t*t*(3-2*t);
function look(a,b){ // swing the two bolts of a hint round to the front
  const v=[a,b].filter(i=>!spot[i].post).map(i=>spot[i].a);if(!v.length)return;
  let m=Math.atan2(v.reduce((s,x)=>s+Math.sin(x),0),v.reduce((s,x)=>s+Math.cos(x),0)),d=((-m-yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;face=yaw+d;spinV=0;
}
function frame(t){
  raf=0;const dt=Math.min(40,t-last||16)/16.7;last=t;let live=false;
  if(face!==null){const d=face-yaw;if(Math.abs(d)<.004||still){yaw=face;face=null}else yaw+=d*Math.min(1,.13*dt);live=true}
  else if(!drag&&Math.abs(spinV)>.0004){yaw+=spinV*dt;spinV*=Math.pow(S.won?.992:.95,dt);live=true}
  table.rotation.y=yaw;
  fly=fly.filter(f=>t<f.t0+f.d);let n=0,q=0,gN=0,cN=0,rN=0,sN=0;
  const put=(m,k,x,y,z,ry=0,s=1,sy=s)=>{O.position.set(x,y,z);O.rotation.set(0,ry,0);O.scale.set(s,sy,s);O.updateMatrix();m.setMatrixAt(k,O.matrix)};
  const one=(c,x,y,z,r,hid)=>{if(n>=MAX)return;put(nuts,n,x,y+NH/2,z,r);nuts.setColorAt(n++,C.set(hid?GRAY:COL[c]));if(hid)put(marks,q++,x,y+NH/2,z,r)};
  const P=cap.map((_,i)=>base(i));
  bolts.forEach((b,i)=>{
    const[x,y,z]=P[i],s=spot[i],turn=s.post?.26:s.a+yaw+.26,Y=y+.2,up=pick===i||hint?.[0]===i?1:0,k=up?loose(i):lifts[i]>.01?loose(i):0;
    const d=up*.62-(lifts[i]||0);if(Math.abs(d)>.004&&!still){lifts[i]+=d*Math.min(1,.26*dt);live=true}else lifts[i]=up*.62;
    put(feet,i,x,y,z);if(s.post)put(stubs,sN++,x,Y-.05,z,turn);else put(rods,rN++,x,Y-.05,z,turn);
    b.forEach((u,j)=>{const w=u.pop?(t-u.pop)/420:1;if(w<1)live=true;for(let e=0;e<NUTS;e++){if(u.land&&t<u.land[e])continue;const l=j>=b.length-k?lifts[i]:0;
      one(u.c,x,Y+(j*NUTS+e)*NH+l,z,turn+l*1.7+(w<1?ease(Math.max(0,w))*Math.PI/3*2:0),u.h||w<.45)}});
    const tgt=hint?.[1]===i; // only the Hint button marks a bolt
    if(tgt){const v=1.02+.05*Math.sin(t/170);if(!still)live=true;put(rings,gN,x,y+.12,z,0,v,1);put(glow,gN++,x,y+.1+(s.top+.3)/2,z,0,v,s.top+.3)}
    if(i in caps){if(t<caps[i])live=true;else{const p=still?1:Math.min(1,(t-caps[i])/420);if(p<1)live=true;put(crown,cN++,x,Y+G.big*NUTS*NH+(1-ease(p))*2.6,z,turn+(1-p)*9)}}
  });
  for(const f of fly){ // unscrew, swing over, screw down
    const p=Math.max(0,(t-f.t0)/f.d),A=P[f.a],B=P[f.b],ya=A[1]+.2,yb=B[1]+.2,ha=ya+spot[f.a].top+.15,hb=yb+spot[f.b].top+.15,r=p*Math.PI*7;let x,y,z;
    if(p<.36){const e=ease(p/.36);x=A[0];z=A[2];y=ya+f.za+(Math.max(ha,ya+f.za)-ya-f.za)*e}
    else if(p<.64){const e=ease((p-.36)/.28);x=A[0]+(B[0]-A[0])*e;z=A[2]+(B[2]-A[2])*e;y=ha+(hb-ha)*e+Math.sin(e*Math.PI)*.9}
    else{const e=(p-.64)/.36;x=B[0];z=B[2];y=hb+(yb+f.zb-hb)*e*e*(2-e)}
    one(f.c,x,y,z,spot[f.b].post?r:r+yaw,false)}
  sparks=sparks.filter(s=>t-s.t<900);sparks.forEach((s,k)=>{const e=(t-s.t)/1000;put(bits,k,s.x+s.vx*e,s.y+s.vy*e-9*e*e,s.z+s.vz*e,0,1-e/.9);bits.setColorAt(k,C.set(s.c))});
  nuts.count=n;marks.count=q;feet.count=cap.length;glow.count=rings.count=gN;crown.count=cN;bits.count=sparks.length;glow.material.opacity=hint?.13+.07*Math.sin(t/170):.06;
  for(const m of[nuts,marks,feet,glow,rings,crown,bits,rods,stubs]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  gl.render(scene,cam);if(live||fly.length||sparks.length)kick();
}
function burst(i){if(still)return;const[x,y,z]=base(i),c=COL[bolts[i][0]?.c];if(!c)return;for(let k=0;k<26;k++){const v=k/26*6.283,f=1.6+k%3*1.1;sparks.push({x,y:y+rodH+.6,z,vx:Math.cos(v)*f,vz:Math.sin(v)*f,vy:3+k%4,c:k%2?c:'#c8502c',t:performance.now()})}kick()}

// ---- Fingers ---- drag spins and tilts, a tap picks a bolt
let drag=null;
function hit(px,py){ // first bolt under the finger; otherwise the nearest one close by
  const m=new T.Vector2(px/W*2-1,1-py/H*2),r=new T.Raycaster();r.setFromCamera(m,cam);const o=r.ray.origin,d=r.ray.direction;let best=-1,bd=1e9,near=-1,nd=34;
  cap.forEach((_,i)=>{const[x,y,z]=base(i),nutTop=y+.2+bolts[i].length*NUTS*NH,ex=o.x-x,ez=o.z-z;
    const test=(R,y0,y1)=>{const a=d.x*d.x+d.z*d.z,b=2*(ex*d.x+ez*d.z),c=ex*ex+ez*ez-R*R,D=b*b-4*a*c;if(D<0)return;const s=(-b-Math.sqrt(D))/(2*a),h=o.y+d.y*s;if(h>=y0&&h<=y1&&s<bd){bd=s;best=i}};
    test(.95,y,nutTop+(lifts[i]||0));test(.5,nutTop,y+.2+spot[i].top);test(1.12,y-.1,y+.25);
    V.set(x,y,z).project(cam);const ax=(V.x+1)*W/2,ay=(1-V.y)*H/2;V.set(x,y+spot[i].top,z).project(cam);const bx=(V.x+1)*W/2,by=(1-V.y)*H/2,l=(bx-ax)**2+(by-ay)**2,u=Math.max(0,Math.min(1,((px-ax)*(bx-ax)+(py-ay)*(by-ay))/l)),k=Math.hypot(px-ax-(bx-ax)*u,py-ay-(by-ay)*u);
    if(k<nd){nd=k;near=i}});
  return best>=0?best:near;
}
function pads(){ // iPhones only give a tap you can feel on a real switch, so one covers the table while that is on
  const p=$('pads'),sw=hasSwitch&&S.feel,e=document.createElement(sw?'input':'div');if(sw){e.type='checkbox';e.setAttribute('switch','')}e.id='pad';e.tabIndex=-1;e.setAttribute('aria-hidden','true');
  // the newest finger down drives the table, so a resting one never blocks it
  e.onpointerdown=v=>{if(v.button>0)return;try{e.setPointerCapture(v.pointerId)}catch{}drag={id:v.pointerId,x:v.clientX,y:v.clientY,x0:v.clientX,y0:v.clientY,t:performance.now(),on:false};spinV=0;face=null;if(v.pointerType!=='touch')v.preventDefault()};
  e.onpointermove=v=>{if(!drag||v.pointerId!==drag.id)return;if(!drag.on&&Math.hypot(v.clientX-drag.x0,v.clientY-drag.y0)<9)return;
    if(!drag.on){drag.on=true;drag.x=v.clientX;drag.y=v.clientY;document.body.classList.add('spin')}
    const dx=v.clientX-drag.x,dy=v.clientY-drag.y,k=3.6/Math.min(W,620),now=performance.now();yaw+=dx*k;spinV=spinV*.5+dx*k/Math.max(8,now-drag.t)*16.7*.5;drag.x=v.clientX;drag.y=v.clientY;drag.t=now;
    const o=tilt;tilt=Math.max(.2,Math.min(1.05,tilt+dy*.0035));if(o!==tilt)frameUp();
    if(!S.spun){S.spun=true;save();words()}kick()};
  const end=(ok,v)=>{const d=drag;if(d&&d.id!==v.pointerId)return;drag=null;document.body.classList.remove('spin');if(!d)return;if(d.on){if(performance.now()-d.t>90||still)spinV=0;spinV=Math.max(-.14,Math.min(.14,spinV));kick()}else if(ok){const i=hit(d.x0,d.y0);if(i>=0)tap(i);else if(pick>=0){pick=-1;words();kick()}}};
  e.onpointerup=v=>end(true,v);e.onpointercancel=v=>end(false,v);p.replaceChildren(e);
}
document.addEventListener('touchmove',e=>{if(!e.target.closest?.('.sheet'))e.preventDefault()},{passive:false});
function list(){ // the same bolts as plain buttons, for keyboards and screen readers
  $('list').replaceChildren(...cap.map((_,i)=>{const b=document.createElement('button');b.id='bolt'+i;b.onclick=()=>tap(i);b.onfocus=()=>{if(b.matches(':focus-visible')){look(i,i);kick()}};return b}));if(!$('pads').firstChild)pads();
}
cv.addEventListener('webglcontextrestored',()=>{light();kick()});
document.fonts?.load?.('700 20px Figtree').then(()=>{const c=qTex.image,g=c.getContext('2d');g.clearRect(0,0,128,64);g.fillText('?',64,35);qTex.needsUpdate=true;kick()}).catch(()=>{});
// ---- Buttons ----
const shut=()=>{$('help').hidden=$('menu').hidden=true};
const menu=()=>{$('stat').textContent=S.done?`${S.done} solved so far. Every level number is always the same puzzle, and they get harder as you go.`:'Every level number is always the same puzzle, and they get harder as you go.';$('lvIn').value=S.lv;$('tSound').textContent='Sound: '+(S.sound?'on':'off');$('tFeel').textContent='Tap feel: '+(S.feel?'on':'off');$('tFeel').hidden=!canFeel;$('menu').hidden=false};
const on=(id,f)=>$(id).onclick=f;
on('bUndo',undo);on('bHint',doHint);on('bAdd',add);on('bAgain',again);on('bNext',()=>play(S.lv+1));on('bHelp',()=>{$('help').hidden=false});on('bMenu',menu);
on('bDown',()=>{$('lvIn').value=Math.max(1,$('lvIn').value-1)});on('bUp',()=>{$('lvIn').value=+$('lvIn').value+1});
on('bGo',()=>{const l=Math.round(+$('lvIn').value)||S.lv;shut();if(l!==S.lv||S.won)play(l)});$('lvIn').onkeydown=e=>{if(e.key==='Enter')$('bGo').click()};
on('tSound',()=>{S.sound=!S.sound;wake();save();menu()});on('tFeel',()=>{S.feel=!S.feel;save();menu();pads()});
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=shut);
for(const id of['help','menu'])$(id).addEventListener('click',e=>{if(e.target===$(id))shut()});
addEventListener('keydown',e=>{if(e.key==='Escape'){shut();pick=-1;hint=null;words();kick()}
  if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target.tagName!=='INPUT'){e.preventDefault();face=null;spinV+=e.key==='ArrowLeft'?-.05:.05;kick()}});
// Phones only click for the first finger down, so a thumb resting on the glass (or a touch the phone never ended) would leave every button dead. Click for the others here.
let real=null,realAt=-1e9,ours=null,oursAt=-1e9;const btn=v=>v.target.closest?.('button,a');
document.addEventListener('click',v=>{if(!v.isTrusted)return;const el=btn(v);if(!el)return;if(el===ours&&performance.now()-oursAt<400){ours=null;v.preventDefault();v.stopImmediatePropagation();return}real=el;realAt=performance.now()},true);
document.addEventListener('pointerup',v=>{if(v.isPrimary||v.pointerType!=='touch')return;const el=btn(v);if(!el||el.disabled||!el.contains(document.elementFromPoint(v.clientX,v.clientY))||el===real&&performance.now()-realAt<50)return;ours=el;oursAt=performance.now();el.click()});
for(const t of['gesturestart','dblclick','contextmenu'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
addEventListener('pagehide',push);document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else kick()});
function start(kept){
  let mine=null;try{mine=JSON.parse(localStorage.getItem(KEY))}catch{}
  for(const s of[mine,kept])if(good(s))S=S.t?merge(S,s):s;
  load();new ResizeObserver(()=>{if(W!==innerWidth||H!==innerHeight)size()}).observe(document.documentElement);link();
}

const hot=window.claude?.hot;hot?.snapshot?.(()=>S);
hot?.ready?hot.ready(start):start(hot?.data);
