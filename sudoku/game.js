// Sudoku: the page, taps, notes, sound and saving. The puzzles come from engine.js.
{
const VERSION=5; // shown under Play in How to play: raise it with the number in sw.js
const $=i=>document.getElementById(i),KEY='sudoku-1',bit=n=>1<<n;
let save={kind:'medium',sound:true,marks:true,clock:true,seen:false,best:{},done:{},g:null},S=null,sel=-1,pen=false,tip=null,paused=false,won=false,last=0,held=0,lit=0; // lit: the number picked up, if any
// A game is {kind, b: the given numbers, sol, v: what is in each square, m: notes, t: seconds, bad: mistakes, help: hints used, log}
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&KIND[s.kind])save={...save,...s}}catch{}
const store=()=>{save.g=won?null:S;try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};

/* ---------- sound ---------- */
let ac;
function wake(){if(save.sound)try{ac??=new(window.AudioContext||window.webkitAudioContext);if(ac.state!=='running')ac.resume()}catch{}}
function ping(f,at=0,v=.07,d=.14,to=f,type='triangle'){if(!ac||!save.sound)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02)}

/* ---------- drawing ---------- */
const board=$('board'),pad=$('pad'),cell=[],key=[];
for(let i=0;i<81;i++){const b=document.createElement('button');b.dataset.i=i;b.className=(i%9%3===2&&i%9<8?'r ':'')+((i/9|0)%3===2&&i<72?'d':'');board.append(b);cell.push(b)}
for(let n=1;n<10;n++){const b=document.createElement('button');b.dataset.n=n;b.innerHTML=`<b>${n}</b><small></small>`;pad.append(b);key.push(b)}
const time=s=>(s>=3600?(s/3600|0)+':'+String((s/60|0)%60).padStart(2,'0'):(s/60|0))+':'+String(Math.floor(s)%60).padStart(2,'0');
const wrong=i=>S.v[i]&&S.v[i]!==S.sol[i];
const clash=i=>S.v[i]&&PEERS[i].some(j=>S.v[j]===S.v[i]); // without mistake marks, only show what anyone could see
const spent=n=>S.v.filter((x,i)=>x===n&&(!save.marks||!wrong(i))).length>=9; // all nine are placed
function clock(){$('time').textContent=save.clock?time(S.t):'';$('bPause').hidden=!save.clock||won}
function paint(){
  const v=lit||(sel>=0?S.v[sel]:0);
  cell.forEach((b,i)=>{const n=S.v[i],m=S.m[i],red=!S.b[i]&&(save.marks?wrong(i):clash(i));b.classList.toggle('given',!!S.b[i]);b.classList.toggle('red',!!red);b.classList.toggle('sel',i===sel);b.classList.toggle('same',!!v&&n===v&&i!==sel);b.classList.toggle('near',!lit&&sel>=0&&i!==sel&&PEERS[sel].includes(i));b.classList.toggle('tip',tip?.i===i);
    const h=paused?'':n?String(n):m?'<i>'+[1,2,3,4,5,6,7,8,9].map(k=>`<u${v===k&&m&bit(k)?' class="hit"':''}>${m&bit(k)?k:''}</u>`).join('')+'</i>':'';if(b.innerHTML!==h)b.innerHTML=h;
    b.setAttribute('aria-label',`Row ${(i/9|0)+1}, column ${i%9+1}, ${n||'empty'}${red?', wrong':''}`)});
  board.classList.toggle('paused',paused);$('resume').hidden=!paused;
  key.forEach((b,k)=>{const left=9-S.v.filter((x,i)=>x===k+1&&(!save.marks||!wrong(i))).length;b.disabled=won||paused;const out=left<=0&&!pen;b.classList.toggle('out',out);b.setAttribute('aria-disabled',out);b.lastChild.textContent=left>0?left:'';b.classList.toggle('held',lit===k+1);b.setAttribute('aria-pressed',lit===k+1);b.classList.toggle('on',pen&&!lit&&sel>=0&&!S.v[sel]&&!!(S.m[sel]&bit(k+1)));b.setAttribute('aria-label',`${k+1}, ${Math.max(0,left)} left`)});
  $('kind').textContent=KIND[S.kind].name;$('bad').textContent=save.marks?S.bad+(S.bad===1?' mistake':' mistakes'):'';clock();
  const off=won||paused;$('bUndo').disabled=off||!S.log.length;$('bErase').disabled=off||sel<0||!!S.b[sel]||!(S.v[sel]||S.m[sel]);$('bFill').disabled=$('bPen').disabled=$('bHint').disabled=off;
  pad.classList.toggle('pen',pen);$('bPen').classList.toggle('on',pen);$('bPen').setAttribute('aria-pressed',pen);$('penT').textContent=pen?'Notes on':'Notes';$('bHint').classList.toggle('on',!!tip);
}
function say(t,ms=3200){const e=$('say');e.textContent=t;e.classList.add('show');clearTimeout(say.t);say.t=setTimeout(hush,ms)}
const hush=()=>$('say').classList.remove('show');

/* ---------- moves ---------- */
const mark=()=>{S.log.push({v:S.v.join(''),m:[...S.m]});if(S.log.length>300)S.log.shift()};
function put(i,n,hinted){
  if(S.b[i])return;mark();
  if(S.v[i]===n&&!hinted)S.v[i]=0;
  else{S.v[i]=n;S.m[i]=0;
    if(n===S.sol[i]||!save.marks)for(const j of PEERS[i])S.m[j]&=~bit(n);
    if(n!==S.sol[i]){S.bad++;if(save.marks){ping(190,0,.09,.16,150,'square');if(cell[i].animate)cell[i].animate([{transform:'none'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],180)}else ping(520)}
    else{ping(520+n*28,0,.07,.13);const full=UNITS.filter(u=>u.includes(i)&&u.every(j=>S.v[j]===S.sol[j]));if(full.length&&save.marks){ping(784,.09);ping(988,.17,.07,.22);sweep(new Set(full.flat()),i)}}}
  if(S.v.every((x,j)=>x===S.sol[j]))finish();else if(!S.v.includes(0)&&!save.marks)say('The board is full, but something doesn’t match yet.',5000);
}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
function sweep(set,from){if(still)return;for(const j of set){const d=Math.abs((j/9|0)-(from/9|0))+Math.abs(j%9-from%9);cell[j].animate([{backgroundColor:'#f6c445'},{backgroundColor:'#fff'}],{duration:420,delay:d*35})}}
function press(n){
  if(won||paused)return;wake();hush();tip=null;
  if(sel<0){say('Pick a square first.');return}
  if(S.b[sel]){say('That number came with the puzzle.',1800);return}
  if(pen){if(S.v[sel])return say('Erase the number first to write notes there.',2200);mark();S.m[sel]^=bit(n);ping(S.m[sel]&bit(n)?620:430,0,.045,.06)}else put(sel,n);
  store();paint();
}
// Tap a number and it is held: it goes in every square tapped after that, as a note or a full number. Tap it again to let go.
// Double-tap a number: Notes turns on and the number is held.
// The one exception: with Notes off and an empty square picked, a single tap just puts the number in that square.
let first=null; // the last number tapped, and the board before it
const tell=()=>say(`${pen?'Notes':'Numbers'}: tap every square that gets ${pen?'a small':'a'} ${lit}.`,2600);
function tapKey(n){
  if(won||paused)return;const now=performance.now(),f=first;tip=null;
  if(f&&f.n===n&&now-f.at<500){
    if(f.old){Object.assign(S,f.old);store()} // the first tap wrote in the picked square: take that back
    first={n,at:now};wake();hush();pen=true;lit=n;sel=-1;ping(620,0,.05,.06);paint();tell();return}
  first={n,at:now};
  if(!pen&&spent(n))return;
  if(!pen&&!lit&&sel>=0&&!S.b[sel]&&!S.v[sel]){first.old={v:[...S.v],m:[...S.m],bad:S.bad,log:[...S.log]};return press(n)}
  wake();hush();lit=lit===n?0:n;sel=-1;ping(lit?480:330,0,.045,.06);paint();if(lit)tell();
}
function drop(i){ // put the held number in square i, or take it out again
  const n=lit;hush();tip=null;sel=i;
  if(S.b[i]||S.v[i]&&(pen||S.v[i]!==n)){ping(300,0,.03,.06);paint();if(S.v[i]!==n)say('That square already has a number.',1600);return}
  if(pen){mark();S.m[i]^=bit(n);ping(S.m[i]&bit(n)?620:430,0,.045,.06)}else{put(i,n);if(spent(n))lit=0}
  store();paint();
}
function pick(i){first=null;wake();if(paused)return pause(false);if(won)return;if(lit)return drop(i);hush();if(tip&&tip.i!==i)tip=null;sel=sel===i&&!tip?-1:i;ping(360,0,.025,.04);paint();if(pen&&sel>=0&&!S.v[i])say('Pick a number below first, then tap squares.',2200)}
function erase(){if(sel<0||S.b[sel])return;wake();mark();S.v[sel]=0;S.m[sel]=0;tip=null;ping(300,0,.06,.1,220);store();paint()}
function undo(){const o=S.log.pop();if(!o||won)return;wake();S.v=[...o.v].map(Number);S.m=o.m;tip=null;hush();ping(440,0,.05,.12,330);store();paint()}
// Writes every number that could still go in each empty square. A second tap, when they are all there, clears them.
function fill(){
  wake();const c=S.v.map((v,i)=>v?0:options(S.v,i)),same=c.every((m,i)=>m===S.m[i]);mark();S.m=same?c.map(()=>0):c;ping(620,0,.05,.08);ping(780,.06,.05,.08);say(same?'Notes cleared.':'Notes filled in. Tap again to clear.');store();paint();
}
function hint(){
  wake();
  if(tip){const{i,v}=tip;tip=null;hush();sel=i;if(S.v[i])mark(),S.v[i]=0,S.log.pop();put(i,v,true);store();paint();return}
  const bad=S.v.findIndex((_,i)=>!S.b[i]&&wrong(i));S.help++;
  if(bad>=0){sel=bad;tip={i:bad,v:S.sol[bad]};say(`This ${S.v[bad]} isn’t right. Tap Hint again to fix it.`,7000)}
  else{const s=step(cands(S.v));if(!s)return;sel=s.i;tip={i:s.i,v:s.v};
    say((s.level>1?'This square can be worked out next. ':s.why==='only'?'Only one number fits here. ':`One number has only this spot left in its ${s.why}. `)+'Tap Hint again to fill it in.',8000)}
  ping(660,0,.05,.15);store();paint();
}
function finish(){
  won=true;sel=-1;lit=0;tip=null;hush();const k=S.kind,t=Math.floor(S.t),old=save.best[k],clean=!S.help;save.done[k]=(save.done[k]||0)+1;if(clean&&(!old||t<old))save.best[k]=t;
  [523,659,784,1047,1319].forEach((f,i)=>ping(f,.15+i*.09,.07,.4));if(!still)cell.forEach((b,i)=>b.animate([{transform:'none',backgroundColor:'#fff'},{transform:'scale(1.12)',backgroundColor:'#f6c445'},{transform:'none',backgroundColor:'#fff'}],{duration:420,delay:((i/9|0)+i%9)*38}));
  $('winT').textContent=`${KIND[k].name}${save.clock?', in '+time(t):''}${S.help?` with ${S.help} hint${S.help>1?'s':''}`:''}. ${clean&&save.clock?old&&t>=old?`Your best is ${time(old)}.`:old?'That’s your new best time!':'':''}`;
  $('bNext').textContent='Another '+KIND[k].name.toLowerCase();setTimeout(()=>{if(won)$('win').hidden=false},still?0:1100);
}
function fresh(kind){const p=make(kind);save.kind=kind;S={kind,b:p.b,sol:p.sol,v:[...p.b],m:Array(81).fill(0),t:0,bad:0,help:0,log:[]};open()}
function open(){won=false;paused=false;sel=-1;lit=0;first=null;pen=false;tip=null;last=0;for(const s of['win','menu','new'])$(s).hidden=true;hush();store();paint()}
function again(){S={...S,v:[...S.b],m:Array(81).fill(0),t:0,bad:0,help:0,log:[]};open()}
function pause(on){if(won)return;paused=on;last=0;store();paint()}

/* ---------- the clock runs only while the puzzle is showing ---------- */
const sheets=['help','menu','new'],busy=()=>sheets.some(s=>!$(s).hidden);
setInterval(()=>{const n=Date.now();if(S&&!won&&!paused&&!document.hidden&&!busy()){if(last)S.t+=Math.min(2,(n-last)/1000);last=n;clock();if(n-held>5000){held=n;store()}}else last=0},500);
document.addEventListener('visibilitychange',()=>{last=0;if(S)store()});addEventListener('pagehide',()=>{if(S)store()});

/* ---------- buttons ---------- */
board.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)pick(+b.dataset.i)});pad.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b)tapKey(+b.dataset.n)});
$('resume').onclick=()=>pause(false);$('bPause').onclick=()=>{wake();pause(!paused)};
$('bUndo').onclick=undo;$('bErase').onclick=erase;$('bFill').onclick=fill;$('bHint').onclick=hint;$('bPen').onclick=()=>{wake();pen=!pen;first=null;if(lit&&!pen&&spent(lit))lit=0;if(pen||lit)sel=-1;tip=null;ping(pen?620:430,0,.05,.06);paint();if(lit)tell();else if(pen)say('Notes on. Pick a number, then tap squares.',2600)};
const shut=()=>{for(const s of sheets)$(s).hidden=true;if(!save.seen){save.seen=true;store()}};
document.querySelectorAll('[data-shut]').forEach(b=>b.onclick=()=>{wake();shut()});for(const s of sheets)$(s).onclick=e=>{if(e.target===$(s))shut()};
const ABOUT={easy:'Lots of numbers to start',medium:'A steady solve',hard:'You’ll want notes',expert:'Needs the clever tricks'};
$('kinds').innerHTML=Object.keys(KIND).map(k=>`<button class="big" data-k="${k}">${KIND[k].name}<small></small></button>`).join('');
function choose(){document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;b.classList.toggle('go',k===save.kind);b.lastChild.textContent=save.best[k]?`Best ${time(save.best[k])}, ${save.done[k]} solved`:save.done[k]?save.done[k]+' solved':ABOUT[k]});$('lose').hidden=won||S.v.every((v,i)=>v===S.b[i]);$('win').hidden=true;$('menu').hidden=true;$('new').hidden=false}
$('kinds').onclick=e=>{const b=e.target.closest('[data-k]');if(b){wake();fresh(b.dataset.k)}};
$('bNew').onclick=$('mNew').onclick=$('bKind').onclick=choose;$('bNext').onclick=()=>{wake();fresh(S.kind)};$('bHelp').onclick=()=>$('help').hidden=false;
const label=()=>{for(const[i,k,t]of[['tMarks','marks','Point out mistakes'],['tClock','clock','Clock'],['tSound','sound','Sound']])$(i).textContent=t+': '+(save[k]?'on':'off')};
$('bMenu').onclick=()=>{label();$('menu').hidden=false};for(const[i,k]of[['tMarks','marks'],['tClock','clock'],['tSound','sound']])$(i).onclick=()=>{save[k]=!save[k];store();label();wake();ping(660);paint()};
$('bAgain').onclick=()=>{wake();again()};
addEventListener('keydown',e=>{if(e.key==='Escape')return shut();if(busy()||won||e.metaKey||e.ctrlKey&&e.key!=='z')return;
  if(/^[1-9]$/.test(e.key))(lit=0,press(+e.key));else if(e.key==='Backspace'||e.key==='Delete'||e.key==='0')erase();else if(e.key==='n')$('bPen').click();else if(e.key==='z')undo();
  else{const d={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[e.key];if(!d||paused)return;e.preventDefault();lit=0;sel=sel<0?40:Math.abs(d)===1?(sel/9|0)*9+(sel%9+d+9)%9:(sel+d+81)%81;tip=null;paint()}});
if(save.g&&save.g.v?.length===81){S=save.g;open()}else fresh(save.kind);if(!save.seen)$('help').hidden=false;$('ver').textContent='Version '+VERSION;
if(location.hostname.endsWith('github.io')){const sw=navigator.serviceWorker;
  if(sw){let had=!!sw.controller;sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
    sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}if(S)store();location.reload()})} // a new version is ready: load it, the puzzle is saved
  navigator.storage?.persist?.().catch(()=>{})}
window.sudoku={get S(){return S},get won(){return won},get save(){return save}};
}
