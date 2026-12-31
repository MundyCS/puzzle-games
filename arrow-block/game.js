const $=i=>document.getElementById(i),KEY='arrow-block-1',on=(i,f)=>$(i).onclick=f;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let S={skill:0,lv:[1,1,1],gone:[],bumps:0,helped:false,stars:{},sound:true,seen:false};
try{S={...S,...JSON.parse(localStorage.getItem(KEY))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const lv=()=>S.lv[S.skill];
let L,at,gone,left,hint=-1,erase=false,note='',anim=[],over=false,dirty=true;

/* ---------- sound ---------- */
let ac,streak=0,lastGo=0;
const wake=()=>{if(S.sound)try{ac??=new(window.AudioContext||window.webkitAudioContext);if(ac.state!=='running')ac.resume()}catch{}};
function tone(f,a=0,d=.15,v=.1,to=0,type='triangle'){if(!ac||!S.sound)return;const t=ac.currentTime+a,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
const NOTE=[0,2,4,7,9,12,14,16,19,21,24];
function whoosh(){const n=Date.now();streak=n-lastGo<2500?Math.min(streak+1,10):0;lastGo=n;const f=392*2**(NOTE[streak]/12);tone(f,0,.16,.12,f*1.5)}
const thud=()=>{streak=0;tone(170,0,.12,.2,90,'sine');tone(120,.04,.12,.06,80,'square')};

/* ---------- the level ---------- */
const free=i=>L.A[i].r.every(c=>at[c]<0);
function play(fresh){
  over=false;L=make(lv(),S.skill);if(fresh){S.gone=[];S.bumps=0;S.helped=false}
  at=[...L.at];gone=new Set(S.gone.filter(i=>i<L.A.length));for(const i of gone)for(const c of L.A[i].b)at[c]=-1;left=L.A.length-gone.size;
  L.A.forEach(shape);hint=-1;erase=false;note='';anim=[];zoom=1;R=turn(0,.55,turn(1,-.62,[1,0,0,0,1,0,0,0,1]));vx=vy=0;face=null;$('win').hidden=true;dirty=true;save();words();kick();if(!left)won();
}

const rate=()=>S.bumps<=2?3:S.bumps<=6?2:1;
function off(i){for(const c of L.A[i].b)at[c]=-1;gone.add(i);left--;S.gone.push(i);if(hint===i)hint=-1;dirty=true;S.seen=true}
function done(){note='';save();words();kick();if(!left&&!over)setTimeout(won,still?100:650);if(!left)over=true}
function go(i){off(i);anim.push({i,k:'go',t:performance.now()});whoosh();done()}
function tap(i){
  if(over||gone.has(i))return;
  if(erase){erase=false;off(i);anim.push({i,k:'fade',t:performance.now()});tone(500,0,.2,.1,180);return done()}
  if(free(i))return go(i);
  if(anim.some(a=>a.i===i))return;
  const r=L.A[i].r,g=r.findIndex(c=>at[c]>=0);S.bumps++;anim.push({i,k:'bump',g,t:performance.now()},{i:at[r[g]],k:'hit',t:performance.now()+140});thud();try{navigator.vibrate?.(20)}catch{}dirty=true;save();words();kick();
}
function ready(){const o=[];L.A.forEach((_,i)=>{if(!gone.has(i)&&free(i))o.push(i)});return o}
const facing=i=>{const c=L.C.P[L.A[i].b[0]],f=normal(L.C.N[L.A[i].b[0]]);return mul(R,f)[2]*3+mul(R,c)[2]/L.C.n};
function doHint(){if(over)return;if(hint>=0&&!gone.has(hint))return go(hint);erase=false;const o=ready().sort((a,b)=>facing(b)-facing(a));hint=o[0];const f=normal(L.C.N[L.A[hint].b[0]]);if(mul(R,f)[2]<.45)face=f;note='This one can go. Tap it, or tap Hint again.';dirty=true;words();kick()}
function five(){if(over)return;erase=false;const o=ready().sort((a,b)=>facing(b)-facing(a)).slice(0,5);o.forEach((i,n)=>{off(i);anim.push({i,k:'go',t:performance.now()+n*110});setTimeout(whoosh,n*110)});done()}
function won(){
  over=true;const k=S.skill+'-'+lv(),s=rate();S.stars[k]=Math.max(S.stars[k]||0,s);save();
  $('stars').innerHTML=[1,2,3].map(i=>`<svg viewBox="0 0 32 32" class="${i<=s?'y':''}"><path d="M16 4l3.700 7.900 8.500 1.100-6.200 6 1.500 8.600L16 23.400l-7.500 4.200L10 19l-6.200-6 8.500-1.100z"/></svg>`).join('');$('stars').setAttribute('aria-label',s+' of 3 stars');
  $('winT').textContent=`${SKILL[S.skill]} level ${lv()}, ${S.bumps===0?'no bumps':S.bumps===1?'1 bump':S.bumps+' bumps'}.`;$('win').hidden=false;$('bNext').focus({preventScroll:true});[523,659,784,1047].forEach((f,i)=>tone(f,i*.1,.4,.12));
}
function words(){
  $('lv').textContent=SKILL[S.skill]+' '+lv();$('sub').textContent=left+(left===1?' arrow left':' arrows left');
  const t=note||(erase?'Tap any arrow to erase it.':!S.seen&&!gone.size?'Tap an arrow with a clear path to the edge.':'');if(t)$('say').textContent=t;$('say').classList.toggle('show',!!t);
  $('bHint').classList.toggle('on',hint>=0);$('bErase').classList.toggle('on',erase);$('bErase').setAttribute('aria-pressed',erase);
}

/* ---------- 3D ---------- a rotation is nine numbers, row by row */
let R,zoom=1,vx=0,vy=0,face=null,W=1,H=1,U=1,dpr=1;const D=6.5;
const mul=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function turn(axis,a,m){const c=Math.cos(a),s=Math.sin(a);return tidy(mm(axis===0?[1,0,0,0,c,-s,0,s,c]:[c,0,s,0,1,0,-s,0,c],m))}
function mm(a,b){const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(a[i*3]*b[j]+a[i*3+1]*b[j+3]+a[i*3+2]*b[j+6]);return o}
function tidy(m){const x=unit(m.slice(0,3)),z=unit(cross(x,m.slice(3,6))),y=cross(z,x);return[...x,...y,...z]}
const normal=f=>{const v=[0,0,0];v[f>>1]=f&1?-1:1;return v};
const cv=$('cv'),gl=cv.getContext('webgl',{antialias:true,alpha:false});
let prog,u,buf,big;
function setup(){
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x};prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec4 c;uniform mat3 r;uniform vec3 e;uniform vec4 v;uniform vec2 s;varying vec4 k;void main(){float f=dot(n,e)>1.?1.:-1.;vec3 q=r*p;k=vec4(c.rgb,c.a*s.y);gl_Position=f*s.x<0.?vec4(2.,2.,2.,1.):vec4(q.xy*v.xy+v.zw*(v.y>0.?1.:1.)*(${D.toFixed(1)}-q.z),0.,${D.toFixed(1)}-q.z);}`));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 k;void main(){gl_FragColor=vec4(k.rgb*k.a,k.a);}'));
  gl.linkProgram(prog);gl.useProgram(prog);u={};for(const k of['r','e','v','s'])u[k]=gl.getUniformLocation(prog,k);buf=gl.createBuffer();big=gl.createBuffer();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);['p','n','c'].forEach((k,i)=>{gl.bindAttribLocation(prog,i,k)});gl.linkProgram(prog);gl.useProgram(prog);for(const k of['r','e','v','s'])u[k]=gl.getUniformLocation(prog,k);[0,1,2].forEach(i=>gl.enableVertexAttribArray(i));dirty=true;
}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{setup();kick()});
function shape(a){ // the line an arrow follows, tail first, then on past the edge of the block
  const{C}=L,n=C.n,p=[],f=[],b=[...a.b].reverse();
  b.forEach((c,i)=>{if(i&&C.N[c]!==C.N[b[i-1]]){const q=[...C.P[c]],o=C.N[b[i-1]];q[o>>1]=o&1?-n:n;f.push(C.N[b[i-1]]);p.push(q)}if(i)f.push(C.N[c]);p.push(C.P[c])});
  const h=C.P[a.b[0]],e=[...h];e[a.d>>1]+=(a.d&1?-1:1)*n*8;p.push(e);f.push(C.N[a.b[0]]);
  let s=0;a.S=[0];a.p=p;a.f=f;for(let i=1;i<p.length;i++)a.S.push(s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2])/2);a.len=a.S.at(-2);
}
let F=new Float32Array(1<<16),fn=0;
function vert(x,y,z,n,c){if(fn+10>F.length){const o=F;F=new Float32Array(o.length*2);F.set(o)}F[fn++]=x;F[fn++]=y;F[fn++]=z;F[fn++]=n[0];F[fn++]=n[1];F[fn++]=n[2];F[fn++]=c[0];F[fn++]=c[1];F[fn++]=c[2];F[fn++]=c[3]}
const CIRC=[...Array(11)].map((_,i)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5)]);
function strip(a,off,col,w=.3){ // sizes are in half cells
  const n=L.C.n,k=1/n,s0=off,s1=off+a.len,pt=i=>a.p[i],ip=(i,s)=>{const t=(s-a.S[i])/(a.S[i+1]-a.S[i]);return[0,1,2].map(j=>pt(i)[j]+(pt(i+1)[j]-pt(i)[j])*t)};
  const disc=(p,N,r)=>{const ax=[N[1],N[2],N[0]],ay=cross(N,ax);for(let i=0;i<10;i++){vert(p[0]*k,p[1]*k,p[2]*k,N,col);for(const q of[CIRC[i],CIRC[i+1]])vert(...[0,1,2].map(j=>(p[j]+r*(ax[j]*q[0]+ay[j]*q[1]))*k),N,col)}};
  for(let i=0;i<a.p.length-1;i++){
    const A=Math.max(s0,a.S[i]),B=Math.min(s1,a.S[i+1]);if(B<=A)continue;
    const N=normal(a.f[i]),p=ip(i,A),q=ip(i,B),d=unit([0,1,2].map(j=>pt(i+1)[j]-pt(i)[j])),x=cross(N,d).map(v=>v*w),c=(o,g)=>vert(...[0,1,2].map(j=>(o[j]+g*x[j])*k),N,col);
    c(p,1);c(p,-1);c(q,1);c(q,1);c(p,-1);c(q,-1);
    if(A===s0)disc(p,N,w);else if(i&&a.f[i]===a.f[i-1]){const e=[0,1,2].map(j=>pt(i)[j]-pt(i-1)[j]);if(Math.abs(dot(e,d))<.01)disc(p,N,w)}
    if(B===s1){const h=(l,m)=>vert(...[0,1,2].map(j=>(q[j]+d[j]*l+x[j]/w*m)*k),N,col);h(.86,0);h(-.35,.74);h(-.35,-.74)}
  }
}
const INK=[.133,.157,.165,1],SUN=[.784,.314,.173,1],mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
let count=0;
function send(b,data,use){gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,use);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24)}
function block(){ // the six sides, shaded by how they face the light
  fn=0;for(let f=0;f<6;f++){const N=normal(f),a=[N[1],N[2],N[0]].map(Math.abs),b=cross(N,a),r=mul(R,N),l=.86+.14*Math.max(-1,r[0]*-.35+r[1]*.75+r[2]*.55),c=[l,l*.995,l*.975,.9],P=(x,y,o)=>vert(...[0,1,2].map(j=>N[j]+a[j]*x+b[j]*y),N,o);
    P(-1,-1,c);P(1,-1,c);P(1,1,c);P(-1,-1,c);P(1,1,c);P(-1,1,c);
    const g=[.55,.53,.49,.55],w=.006;for(const[x0,y0,x1,y1]of[[-1,-1,1,-1+w],[-1,1-w,1,1],[-1,-1,-1+w,1],[1-w,-1,1,1]]){P(x0,y0,g);P(x1,y0,g);P(x1,y1,g);P(x0,y0,g);P(x1,y1,g);P(x0,y1,g)}}
}
let raf=0,last=0;const kick=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
function size(){dpr=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;kick()}
const mid=()=>H/2-4;
const scale=()=>Math.min(W/3.4,(H-190)/3.45)*zoom;
function frame(t){
  raf=0;const dt=Math.min(50,t-last);last=t;let more=false;
  if(!touch){
    if(Math.abs(vx)+Math.abs(vy)>.0004){R=turn(1,vx*dt,turn(0,vy*dt,R));const k=Math.exp(-dt/260);vx*=k;vy*=k;more=true}
    if(face){const f=mul(R,face),y=Math.atan2(f[0],f[2]),x=Math.atan2(f[1],Math.hypot(f[0],f[2])),k=still?1:1-Math.exp(-dt/110);R=turn(0,(x-.35)*k,turn(1,(-y-.4)*k,R));if(Math.abs(x-.35)+Math.abs(y+.4)<.02)face=null;else more=true}
  }
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.906,.89,.855,1);gl.clear(gl.COLOR_BUFFER_BIT);
  const s=scale();gl.uniformMatrix3fv(u.r,false,[R[0],R[3],R[6],R[1],R[4],R[7],R[2],R[5],R[8]]);gl.uniform3f(u.e,R[6]*D,R[7]*D,R[8]*D);gl.uniform4f(u.v,s*D/(W/2),s*D/(H/2),0,1-mid()/(H/2));
  const moving=new Set(anim.map(a=>a.i));if(hint>=0)moving.add(hint);
  if(dirty){fn=0;L.A.forEach((a,i)=>{if(!gone.has(i)&&!moving.has(i))strip(a,0,INK)});count=fn/10;send(big,F.subarray(0,fn),gl.STATIC_DRAW);dirty=false}
  block();const cube=F.slice(0,fn);
  fn=0;const n=L.C.n,keep=[];
  for(const a of anim){const A=L.A[a.i],e=t-a.t;if(a.k==='hit'){if(e>260)continue;keep.push(a);if(e>0&&!gone.has(a.i))strip(A,0,mixc(INK,SUN,Math.sin(e/260*Math.PI)));else if(!gone.has(a.i))strip(A,0,INK);continue}
    if(a.k==='go'){const x=Math.max(0,e/1000),T=still?.15:.75;if(x>T)continue;keep.push(a);const c=mixc(INK,SUN,Math.min(1,x*12));c[3]=Math.min(1,(T-x)/.22);strip(A,still?0:n*(x*1.6+x*x*7),c)}
    else if(a.k==='fade'){if(e>260)continue;keep.push(a);const c=[...SUN];c[3]=1-Math.max(0,e)/260;strip(A,0,c,.3+e/900)}
    else{if(e>380)continue;keep.push(a);const p=Math.sin(Math.min(1,e/380)*Math.PI);strip(A,still?0:p*(a.g+.35),mixc(INK,SUN,Math.min(1,p*3)))}}
  if(keep.length!==anim.length)dirty=true;anim=keep;if(anim.length)more=true;
  if(hint>=0&&!gone.has(hint)){strip(L.A[hint],0,mixc([.93,.5,.3,1],SUN,still?1:.5+.5*Math.sin(t/160)),.36);if(!still)more=true}
  const live=F.slice(0,fn);
  const pass=(b,d,num,side,al)=>{if(!num)return;send(b,d,gl.DYNAMIC_DRAW);gl.uniform2f(u.s,side,al);gl.drawArrays(gl.TRIANGLES,0,num)};
  pass(big,null,count,-1,.5);pass(buf,live,live.length/10,-1,.5);pass(buf,cube,cube.length/10,1,1);pass(big,null,count,1,1);pass(buf,live,live.length/10,1,1);
  if(dirty)more=true;if(more&&!raf)raf=requestAnimationFrame(frame);
}

/* ---------- fingers ---------- drag turns, pinch zooms, a tap picks an arrow */
function pick(x,y){ // the arrow drawn closest to the finger, on the sides you can see
  const{C}=L,n=C.n,s=scale(),eye=[R[6]*D,R[7]*D,R[8]*D];let b=-1,bd=30;
  for(let c=0;c<C.P.length;c++){if(at[c]<0)continue;const N=C.N[c];if(eye[N>>1]*(N&1?-1:1)<=1)continue;const q=mul(R,C.P[c].map(v=>v/n)),k=s*D/(D-q[2]),d=Math.hypot(W/2+q[0]*k-x,mid()-q[1]*k-y);if(d<bd){bd=d;b=at[c]}}
  return b;
}
let touch=null; // rebuilt from the browser's own list of fingers every time, so a missed lift can't jam it
function fingers(list){
  const p=[...list].map(f=>[f.clientX,f.clientY]);if(!p.length){const g=touch;touch=null;cv.classList.remove('spin');if(g?.tap){const i=pick(...g.at);if(i>=0)tap(i)}else if(g&&performance.now()-g.t>80)vx=vy=0;kick();return}
  const x=p.length>1?(p[0][0]+p[1][0])/2:p[0][0],y=p.length>1?(p[0][1]+p[1][1])/2:p[0][1],gap=p.length>1?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):0,t=performance.now();
  if(!touch||touch.n!==p.length){const f=!touch&&p.length===1;touch={n:p.length,x,y,gap,t,at:[x,y],tap:f};vx=vy=0;face=null;return}
  if(touch.tap&&Math.hypot(x-touch.at[0],y-touch.at[1])<9)return;touch.tap=false;cv.classList.add('spin');
  if(gap)zoom=Math.max(1,Math.min(5,zoom*gap/(touch.gap||gap)));
  const k=1.25/(scale()/Math.sqrt(zoom)),dx=(x-touch.x)*k/Math.sqrt(zoom),dy=(y-touch.y)*k/Math.sqrt(zoom),dt=Math.max(8,t-touch.t);R=turn(1,dx,turn(0,dy,R));vx=vx*.4+dx/dt*.6;vy=vy*.4+dy/dt*.6;Object.assign(touch,{x,y,gap,t});kick();
}
for(const e of['touchstart','touchmove','touchend','touchcancel'])cv.addEventListener(e,v=>{v.preventDefault();wake();if(e==='touchcancel'&&touch)touch.tap=false;fingers(v.targetTouches)},{passive:false});
cv.addEventListener('mousedown',v=>{if(v.button)return;wake();fingers([v])});addEventListener('mousemove',v=>{if(touch)fingers(v.buttons&1?[v]:[])});addEventListener('mouseup',()=>{if(touch)fingers([])});
cv.addEventListener('wheel',v=>{v.preventDefault();zoom=Math.max(1,Math.min(5,zoom*Math.exp(-v.deltaY*.0016)));kick()},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());

/* ---------- buttons ---------- */
let want=0;
const menu=()=>{$('skill').innerHTML=SKILL.map((s,i)=>`<button class="big" data-k="${i}" aria-pressed="${i===want}">${s}</button>`).join('');const n=Object.keys(S.stars).filter(k=>k[0]==want).length;$('stat').textContent=['Small blocks, about 12 to 45 arrows.','About 50 to 110 arrows.','Big blocks, 120 to 300 arrows.'][want]+(n?` You’ve cleared ${n}.`:'');$('lvIn').value=S.lv[want];$('tSound').textContent='Sound: '+(S.sound?'on':'off');$('menu').hidden=false};
const shut=()=>{$('menu').hidden=$('help').hidden=true};
on('skill',e=>{const b=e.target.closest('[data-k]');if(b){want=+b.dataset.k;menu()}});
on('bMenu',()=>{want=S.skill;menu()});on('bHelp',()=>{$('help').hidden=false});on('bHint',doHint);on('bFive',five);on('bErase',()=>{if(over)return;erase=!erase;hint=-1;note='';dirty=true;words();kick()});
on('bAgain',()=>play(true));on('bNext',()=>{S.lv[S.skill]++;play(true)});
const step=d=>{$('lvIn').value=Math.max(1,Math.min(9999,(+$('lvIn').value||1)+d))};on('bDown',()=>step(-1));on('bUp',()=>step(1));
on('bGo',()=>{step(0);const v=Math.round(+$('lvIn').value),same=want===S.skill&&v===lv()&&!over;shut();if(same)return;S.skill=want;S.lv[want]=v;play(true)});
on('tSound',()=>{S.sound=!S.sound;save();wake();tone(660);menu()});
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=shut);
document.addEventListener('click',e=>{wake();if(e.target===$('menu')||e.target===$('help'))shut()});addEventListener('keydown',e=>{if(e.key==='Escape')shut();const a={ArrowLeft:[1,-.2],ArrowRight:[1,.2],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];if(a&&e.target.tagName!=='INPUT'){R=turn(...a,R);kick()}});
addEventListener('resize',size);
setup();play(false);size();
if(location.hostname.endsWith('github.io'))navigator.serviceWorker?.register('sw.js').catch(()=>{});
