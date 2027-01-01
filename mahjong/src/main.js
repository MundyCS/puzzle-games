import*as T from'three';
import{RoundedBoxGeometry}from'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import{mergeGeometries}from'three/examples/jsm/utils/BufferGeometryUtils.js';
import{level,isFree,matches,hint as findHint,lay,LAYOUTS}from'./core.js';
import{sheet,NAMES,COLS,ROWS,CW,CH}from'./faces.js';
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TW=1,TH=1.32,TD=.76; // tile width, height and thickness

/* ---------- saving ---------- */
const KEY='mahjong-1';
let save={lv:1,done:[],sound:true,shade:true,seen:false,face:null,log:[]};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.lv>0&&Array.isArray(s.done)&&Array.isArray(s.log))save={...save,...s}}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};

/* ---------- sound ---------- */
let ac,hiss;
function wake(){if(save.sound)try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext);hiss=ac.createBuffer(1,ac.sampleRate/4,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state!=='running')ac.resume()}catch{}}
function env(n,t,v,d){const g=ac.createGain();g.gain.setValueAtTime(.0004,t);g.gain.exponentialRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0004,t+d);n.connect(g).connect(ac.destination)}
const ears=()=>ac&&save.sound&&ac.state==='running';
function ping(f,at=0,v=.07,d=.2,type='triangle',to=f){if(!ears())return;const t=ac.currentTime+at,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);env(o,t,v,d);o.start(t);o.stop(t+d+.02)}
function clack(at=0,v=.3,f=2600){if(!ears())return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=hiss;b.type='bandpass';b.Q.value=2.2;b.frequency.value=f;s.connect(b);env(b,t,v,.045);s.start(t,Math.random()*.1);s.stop(t+.06);ping(f*.42,at,v*.35,.05,'sine')}

/* ---------- the scene ---------- */
const cv=$('cv'),gl=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;gl.setClearAlpha(0);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,1,120),board=new T.Group();scene.add(board);
scene.add(new T.HemisphereLight('#ffffff','#93ad9f',1.72));
const sun=new T.DirectionalLight('#fff3dd',2.3);sun.position.set(-5.5,6.5,13);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=3.5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;
Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-9,near:1,far:32});scene.add(sun);
const felt=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({color:'#04211a',opacity:.55}));felt.receiveShadow=true;scene.add(felt);

// One shape per face: a jade back under an ivory front, with the front lined up to its square on the printed sheet.
const shapes={};
function tint(g,c){const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const ivory=tint(new RoundedBoxGeometry(.965,TH-.035,TD*.56,3,.085),'#fff6e0').translate(0,0,TD*.72),jade=tint(new RoundedBoxGeometry(.965,TH-.035,TD*.56,3,.085),'#1a9069').translate(0,0,TD*.28);
function shape(f){
  if(shapes[f])return shapes[f];const a=ivory.clone(),b=jade.clone(),blank=[(COLS-.5)/COLS,.5/ROWS];
  for(const g of[a,b]){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
    for(let i=0;i<p.count;i++)if(g===a&&n.getZ(i)>.6)u.setXY(i,(f%COLS+Math.min(.995,Math.max(.005,p.getX(i)/TW+.5)))/COLS,1-((f/COLS|0)+Math.min(.995,Math.max(.005,.5-p.getY(i)/TH)))/ROWS);else u.setXY(i,...blank)}
  return shapes[f]=mergeGeometries([a,b]);
}
const mat=o=>new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:0,...o});
const M={on:mat(),off:mat({color:'#a9b0a6'}),pick:mat({color:'#ffe39a',emissive:'#7a4a00',emissiveIntensity:.35}),hint:mat({color:'#bff0cf',emissive:'#0c6a3c',emissiveIntensity:.35})};

/* ---------- the game ---------- */
let L,on=[],face=[],mesh=[],pick=-1,tip=null,won=false,mid=[0,0],anims=[],bits=[],raf=0,tx=0,ty=0,wx=0,wy=0,ready=false;
const home=i=>{const[x,y,z]=L.P[i];return new T.Vector3((x/2+.5-mid[0])*TW,(mid[1]-y/2-.5)*TH,z*TD)};
const left=()=>on.filter(Boolean).length;
function open(n,keep){
  L=level(n);save.lv=n;if(!keep||save.face?.length!==L.P.length){save.face=null;save.log=[]}
  face=[...(save.face||L.face)];on=L.P.map(()=>true);
  for(const s of save.log)if(s.p)on[s.p[0]]=on[s.p[1]]=false;
  const X=L.P.map(p=>p[0]/2),Y=L.P.map(p=>p[1]/2);mid=[(Math.min(...X)+Math.max(...X)+1)/2,(Math.min(...Y)+Math.max(...Y)+1)/2];
  for(const m of mesh)m&&board.remove(m);anims=[];for(const b of bits)board.remove(b.m);bits=[];
  mesh=L.P.map((_,i)=>{const m=new T.Mesh(shape(face[i]),M.on);m.castShadow=m.receiveShadow=true;m.userData.i=i;m.position.copy(home(i));m.visible=on[i];board.add(m);return m});
  pick=-1;tip=null;won=false;$('win').hidden=true;hush();fit();
  if(!keep&&!still){const top=Math.max(...L.P.map(p=>p[2]));mesh.forEach((m,i)=>{const[x,y,z]=L.P[i],t=z*190+(x+y)*13,to=home(i);m.position.z+=5;m.visible=false;go(m,{p:to},240,t,null,()=>m.visible=true)});for(let z=0;z<=top;z++)for(let k=0;k<5;k++)clack((z*190+220+k*45)/1000,.13,2200+k*160)}
  info();store();
  if(!left())finish(0);else check();
}
const dress=()=>{mesh.forEach((m,i)=>{if(on[i])m.material=i===pick?M.pick:tip?.includes(i)?M.hint:save.shade&&!isFree(L.K,on,i)?M.off:M.on})};
function info(){const n=left();$('lv').textContent='Level '+L.n;$('sub').textContent=n?L.name+', '+n+' tiles':L.name+', cleared';$('bUndo').disabled=!save.log.length||won;$('bHint').disabled=$('bMix').disabled=won;$('bHint').classList.toggle('on',!!tip);dress();draw()}
// Moves a tile over time: {p position, s size, r turn}
function go(m,to,d,wait=0,done=null,start=null,arc=0){anims=anims.filter(a=>a.m!==m||a.t>performance.now());anims.push({m,to,d:still?1:d,t:performance.now()+(still?0:wait),done,start,arc});draw()}
const settle=i=>go(mesh[i],{p:home(i)},130);
function lift(i){const p=home(i);p.z+=.34;go(mesh[i],{p},120)}
function tap(i){
  if(won||i<0||!on[i])return;wake();
  if(!isFree(L.K,on,i)){clack(0,.22,900);const m=mesh[i],h=home(i);if(!still)[.07,-.07,.04,0].forEach((d,k)=>{const p=h.clone();p.x+=d;anims.push({m,to:{p},d:45,t:performance.now()+k*48})});draw();
    say(L.K[i].t.some(j=>on[j])?'There’s a tile on top of that one':'That one is held on both sides',1700);return}
  hush();if(tip&&!tip.includes(i))tip=null;
  if(pick===i){pick=-1;settle(i);clack(0,.16,1800)}
  else if(pick>=0&&face[pick]===face[i])return pair(pick,i);
  else{if(pick>=0)settle(pick);pick=i;lift(i);clack(0,.24,2500)}
  info();
}
function pair(a,b){
  pick=-1;tip=null;on[a]=on[b]=false;save.log.push({p:[a,b]});
  const A=mesh[a],B=mesh[b],c=home(a).add(home(b)).multiplyScalar(.5);c.z=Math.max(home(a).z,home(b).z)+1.9;const s=home(a).x<=home(b).x?1:-1;
  for(const[m,k]of[[A,-s],[B,s]]){m.material=M.on;const p=c.clone();p.x+=k*.95;const q=c.clone();q.x+=k*.49;
    go(m,{p},230,0,()=>go(m,{p:q},80,20,()=>{if(k===1){clack(0,.42,2900);clack(.02,.25,2300);spark(c,face[a])}go(m,{s:.01,r:k*.9},170,60,()=>{m.visible=false;if(k===1&&won)finish(250)})}))}
  ping(587,.3,.05,.16);ping(880,.37,.05,.22);if(!left()){won=true;if(!save.done.includes(L.n))save.done.push(L.n)}
  store();info();if(!won)check();
}
const chip=new T.BoxGeometry(.13,.13,.05),gold=[mat({vertexColors:false,color:'#f6c445'}),mat({vertexColors:false,color:'#1c9a72'}),mat({vertexColors:false,color:'#fff6e0'})];
function spark(c){if(still)return;for(let i=0;i<14;i++){const m=new T.Mesh(chip,gold[i%3]),a=i/14*6.283;m.position.copy(c);board.add(m);bits.push({m,t:performance.now(),v:new T.Vector3(Math.cos(a)*(1.6+Math.random()*1.6),Math.sin(a)*(1.6+Math.random()*1.6),1.5+Math.random()*2)})}draw()}
function finish(ms){won=true;[523,659,784,1047,1319].forEach((f,k)=>ping(f,.1+k*.09,.07,.4));const n=L.n;$('winH').textContent=L.name+' cleared';$('winT').textContent='All '+L.P.length+' tiles matched. That’s level '+n+' done.';setTimeout(()=>{if(L.n===n&&won)$('win').hidden=false},ms)}
function check(){if(won||matches(L,on,face).length)return;const stack=!spread();say(stack?'No matches left. Undo a few pairs to go another way.':'No matches left. Shuffle the tiles, or undo a few pairs.',7000);ping(330,.5,.06,.3,'triangle',220)}
// New faces for the tiles that are left, always with a way through. Null when the last tiles are piled so that no order works.
function spread(){const by={};face.forEach((f,i)=>{if(on[i])by[f]=(by[f]||0)+1});const q=[];for(const f in by)for(let k=0;k<by[f]/2;k++)q.push(+f);return q.length?lay(L.P,L.K,on,q,Math.random):null}
function shuffle(){
  if(won)return;wake();const f=spread();if(!f){say('These can’t be shuffled into a match. Undo a few pairs first.',3200);return}
  save.log.push({f:face});face=face.map((o,i)=>on[i]?f[i]:o);save.face=face;if(pick>=0)settle(pick);pick=-1;tip=null;hush();reface();
  for(let k=0;k<9;k++)clack(k*.05,.2,1800+Math.random()*1400);store();info();
}
function reface(){mesh.forEach((m,i)=>{if(!on[i])return;const g=shape(face[i]);if(m.geometry===g)return;if(still){m.geometry=g;return}const d=(L.P[i][0]+L.P[i][1])*9;go(m,{r:Math.PI/2},120,d,()=>{m.geometry=g;m.rotation.y=-Math.PI/2;go(m,{r:0},140)})})}
function undo(){
  if(!save.log.length||won)return;wake();const s=save.log.pop();if(pick>=0)settle(pick);pick=-1;tip=null;hush();
  if(s.f){face=s.f;save.face=face;reface()}
  else for(const i of s.p){on[i]=true;const m=mesh[i];anims=anims.filter(a=>a.m!==m);m.geometry=shape(face[i]);m.visible=true;m.scale.setScalar(1);m.rotation.y=0;m.position.copy(home(i));m.position.z+=2.2;go(m,{p:home(i)},220)}
  clack(.18,.25,2000);store();info();
}
function hint(){
  if(won)return;wake();if(tip){const[a,b]=tip;if(pick>=0&&pick!==a&&pick!==b)settle(pick);return pair(a,b)}
  const p=findHint(L,on,face);if(!p)return check();if(pick>=0)settle(pick);pick=-1;tip=p;say('Two of '+NAMES[face[p[0]]]+'. Tap Hint again to take them.',3600);ping(660,0,.05,.15);info();
}
function say(t,ms=2600){const e=$('say');e.textContent=t;e.classList.add('show');clearTimeout(say.t);say.t=setTimeout(hush,ms)}
function hush(){$('say').classList.remove('show')}

/* ---------- camera: fits the whole board, and leans when you drag ---------- */
const TILT=.36,YAW=-.1;let dist=30,cy=0;
function aim(d,x,y){const a=TILT+y,b=YAW+x,c=new T.Vector3(Math.sin(b)*Math.cos(a),-Math.sin(a),Math.cos(a)*Math.cos(b)).multiplyScalar(d);cam.position.set(c.x,c.y+cy,c.z+.6);cam.up.set(0,1,0);cam.lookAt(0,cy,.6);cam.updateMatrixWorld()}
function fit(){
  const r=cv.parentElement.getBoundingClientRect();if(!r.width||!L)return;gl.setPixelRatio(Math.min(2.5,devicePixelRatio||1));gl.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.updateProjectionMatrix();
  const pts=[];L.P.forEach((_,i)=>{const h=home(i);for(const x of[-.5,.5])for(const y of[-.66,.66])for(const z of[0,TD])pts.push(new T.Vector3(h.x+x,h.y+y,h.z+z))});
  const mx=1-20/r.width,my=1-20/r.height,v=new T.Vector3(),box=()=>{let a=9,b=-9,c=9,d=-9;for(const p of pts){v.copy(p).project(cam);a=Math.min(a,v.x);b=Math.max(b,v.x);c=Math.min(c,v.y);d=Math.max(d,v.y)}return[a,b,c,d]};
  let lo=6,hi=90;cy=0;for(let k=0;k<26;k++){dist=(lo+hi)/2;aim(dist,0,0);let[a,b,c,d]=box();cy+=(c+d)/2*dist*Math.tan(.2094);aim(dist,0,0);[a,b,c,d]=box();if(Math.max(-a,b)>mx||Math.max(-c,d)>my)lo=dist;else hi=dist}
  dist=hi;aim(dist,0,0);gl.shadowMap.needsUpdate=true;draw();
}
const draw=()=>{if(!raf&&ready)raf=requestAnimationFrame(frame)};
const ease=t=>1-(1-t)**3;let was=0;
function frame(now){
  raf=0;const dt=Math.min(.04,(now-was)/1000||.016);was=now;let busy=false,done=[];const t0=performance.now();
  for(const a of anims){if(t0<a.t){busy=true;continue}if(!a.from){a.start?.();a.from={p:a.m.position.clone(),s:a.m.scale.x,r:a.m.rotation.y}}
    const t=Math.min(1,(t0-a.t)/a.d),e=ease(t),{p,s,r}=a.to;if(p)a.m.position.lerpVectors(a.from.p,p,e);if(s!==undefined)a.m.scale.setScalar(a.from.s+(s-a.from.s)*e);if(r!==undefined)a.m.rotation.y=a.from.r+(r-a.from.r)*e;if(t===1)done.push(a);busy=true}
  if(busy)gl.shadowMap.needsUpdate=true;if(done.length){anims=anims.filter(a=>!done.includes(a));for(const a of done)a.done?.()}
  bits=bits.filter(b=>{const q=(t0-b.t)/620;if(q>=1){board.remove(b.m);return false}b.v.z-=9*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=dt*9;b.m.rotation.y+=dt*7;b.m.scale.setScalar(1-q*q);busy=true;return true});
  tx+=(wx-tx)*(1-Math.exp(-dt*14));ty+=(wy-ty)*(1-Math.exp(-dt*14));if(Math.abs(wx-tx)+Math.abs(wy-ty)>.0008)busy=true;else{tx=wx;ty=wy}
  aim(dist,tx,ty);gl.render(scene,cam);if(busy)draw();
}

/* ---------- touch: a tap picks a tile, a drag leans the table and letting go puts it back ---------- */
const ray=new T.Raycaster();
function at(x,y){const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),cam);
  for(const[a,b]of[[0,0],[5,0],[-5,0],[0,6],[0,-6]]){ray.setFromCamera(new T.Vector2((x+a-r.left)/r.width*2-1,1-(y+b-r.top)/r.height*2),cam);const h=ray.intersectObjects(mesh.filter((m,i)=>on[i]),false)[0];if(h)return h.object.userData.i}return-1}
let down=null;
cv.addEventListener('pointerdown',e=>{if(!down||!e.isPrimary&&Date.now()-down.at>4000)down={id:e.pointerId,x:e.clientX,y:e.clientY,i:at(e.clientX,e.clientY),drag:false,at:Date.now()};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!down||e.pointerId!==down.id)return;const x=e.clientX-down.x,y=e.clientY-down.y;if(!down.drag&&Math.hypot(x,y)>11)down.drag=true;if(down.drag){const k=v=>Math.tanh(v/170);wx=-.62*k(x);wy=.34*k(-y);draw()}});
const up=e=>{if(!down||e.pointerId!==down.id)return;const d=down;down=null;wx=wy=0;draw();if(!d.drag&&e.type==='pointerup')tap(d.i)};
for(const k of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(k,up);

/* ---------- buttons ---------- */
const shut=()=>{for(const s of['help','menu'])$(s).hidden=true;if(!save.seen){save.seen=true;store()}};
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=()=>{wake();shut()});
for(const s of['help','menu'])$(s).onclick=e=>{if(e.target===$(s))shut()};
$('bUndo').onclick=undo;$('bHint').onclick=hint;$('bMix').onclick=shuffle;$('bNext').onclick=()=>{wake();open(L.n+1)};$('bHelp').onclick=()=>$('help').hidden=false;
const label=()=>{$('tSound').textContent='Sound: '+(save.sound?'on':'off');$('tShade').textContent='Shade blocked tiles: '+(save.shade?'on':'off')};
const clamp=v=>Math.max(1,Math.min(9999,Math.round(+v)||1)),named=()=>{$('stat').textContent='This one is '+LAYOUTS[(clamp($('lvIn').value)-1)%LAYOUTS.length][0]+'.'};
$('bMenu').onclick=()=>{$('lvIn').value=L.n;label();named();$('menu').hidden=false};$('lvIn').oninput=named;
$('bDown').onclick=()=>{$('lvIn').value=clamp($('lvIn').value-1);named()};$('bUp').onclick=()=>{$('lvIn').value=clamp(+$('lvIn').value+1);named()};
$('bGo').onclick=()=>{const n=clamp($('lvIn').value);wake();shut();if(n!==L.n||won)open(n)};$('lvIn').onkeydown=e=>{if(e.key==='Enter')$('bGo').click()};
$('bAgain').onclick=()=>{wake();shut();open(L.n)};$('tSound').onclick=()=>{save.sound=!save.sound;store();label();wake();clack()};$('tShade').onclick=()=>{save.shade=!save.shade;store();label();info()};
addEventListener('keydown',e=>{if(e.key==='Escape')shut();else if(e.key==='z'&&e.target.tagName!=='INPUT')undo()});
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{gl.shadowMap.needsUpdate=true;draw()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){raf=0;draw()}});
(async()=>{
  const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sheet());await im.decode().catch(()=>new Promise(r=>{im.onload=r}));
  const c=document.createElement('canvas');c.width=COLS*CW;c.height=ROWS*CH;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());for(const k in M){M[k].map=t;M[k].needsUpdate=true}
  ready=true;open(save.lv,save.log.length>0);new ResizeObserver(fit).observe(cv.parentElement);if(!save.seen)$('help').hidden=false;$('wait').remove();
})();
if(location.hostname.endsWith('github.io')){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
window.mahjong={get L(){return L},get on(){return on},get face(){return face},get save(){return save},tap,pairs:()=>matches(L,on,face),hintPair:()=>findHint(L,on,face),free:i=>isFree(L.K,on,i),
  spot(i){const v=mesh[i].position.clone();v.z+=TD;v.project(cam);const r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},at,open};
