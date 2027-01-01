// The parts Rummy, Euchre and the dice games share: home, inviting, joining, sound, moves and computer players.
// Each game sets up `Game` (see rummy/game.js) and has its rules in engine.js.
const $=s=>document.querySelector(s),app=$('#app'),sheetEl=$('#sheet'),KEY=Game.slug+'-1';
let keep={name:'',sound:true,seats:{},last:'',sort:'suit'},G=null,me='',mode='home',sheet='',busy=false,err='',sure='',joinName='',link='',seenQ=-1,lastTurn='',turnAt=0,turnQ=-1,overT=0,lock=null,copied=false;
try{keep={...keep,...JSON.parse(localStorage.getItem(KEY))};keep.name||=JSON.parse(localStorage.getItem('last-card-1'))?.name||''}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(keep))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),Cap=s=>s[0].toUpperCase()+s.slice(1);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,newId=()=>Math.random().toString(36).slice(2,8);
const HUB=location.hostname.endsWith('github.io')?'../':'https://mundycs.github.io/puzzle-games/';

/* ---------- pictures ---------- */
const SUIT=['<path d="M10 1C7 5 2 8 2 12a4 4 0 0 0 7 2.600C8.800 16.500 8 18 6.500 19h7C12 18 11.200 16.500 11 14.600A4 4 0 0 0 18 12C18 8 13 5 10 1z"/>','<path d="M10 18C4 13 1.500 10 1.500 6.500A4.400 4.400 0 0 1 10 5a4.400 4.400 0 0 1 8.500 1.500C18.500 10 16 13 10 18z"/>','<path d="M10 1l7 9-7 9-7-9z"/>','<path d="M10 1.500a4 4 0 0 0-3.400 6.100A4 4 0 1 0 9.100 14C8.900 16 8 18 6.500 19h7C12 18 11.100 16 10.900 14a4 4 0 1 0 2.500-6.400A4 4 0 0 0 10 1.500z"/>'];
const SUITS=['spades','hearts','diamonds','clubs'],RANK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],RANKS=['','ace','2','3','4','5','6','7','8','9','10','jack','queen','king'];
const su=n=>`<svg viewBox="0 0 20 20" aria-hidden="true">${SUIT[n]}</svg>`;
const pc=(i,tag='span',more='',k='')=>{const s=suit(i),r=rank(i);return`<${tag} class="pc ${s===1||s===2?'red':''} ${k}" ${more}><i>${RANK[r]}${su(s)}</i><b>${r>10?RANK[r]:su(s)}</b></${tag}>`};
const back=(more='')=>`<span class="pc back" ${more}>${su(0)}</span>`;
const named=i=>`${RANKS[rank(i)]} of ${SUITS[suit(i)]}`;
const I={hub:'<path d="M6 6h7v7H6zM19 6h7v7h-7zM6 19h7v7H6zM19 19h7v7h-7z"/>',menu:'<path d="M6 9h20M6 16h20M6 23h20"/>',help:'<path d="M10.500 11.500Q11 6 16.500 6T22 11.300Q22 15 16.300 17.500V20M16.300 26v.2"/>'};
const icon=k=>`<svg class="ic" viewBox="0 0 32 32">${I[k]}</svg>`;
const head=(t,s='')=>`<header><a class="sq" href="${HUB}" aria-label="All games">${icon('hub')}</a><h1>${t}${s?`<small>${s}</small>`:''}</h1><button class="sq" data-a="help" aria-label="How to play">${icon('help')}</button>${mode==='home'||mode==='join'?'':`<button class="sq" data-a="menu" aria-label="Menu">${icon('menu')}</button>`}</header>`;
// Lays a hand out in overlapping rows that fit the screen.
function handRows(hand,draw,lap=.42){
  const W=Math.min(app.clientWidth||innerWidth,720)-24,cw=innerHeight<620?56:W<340?62:W>560?78:68,per=Math.max(4,((W-cw)/(cw*lap)|0)+1),rows=Math.ceil(hand.length/per)||1,len=Math.ceil(hand.length/rows),gap=len>1?Math.min(5,(W-cw)/(len-1)-cw):0;
  let h='';for(let r=0;r<rows;r++)h+=`<div class="row">${hand.slice(r*len,r*len+len).map(draw).join('')}</div>`;
  return`<div id="hand" style="--w:${cw}px;--gap:${gap}px">${h}</div>`;
}

/* ---------- sound ---------- */
let ac,out,hiss,tapped=0;
const hear=()=>{tapped=Date.now();if(keep.sound)try{
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext);out=ac.createDynamicsCompressor();out.connect(ac.destination);
    hiss=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(ac.state!=='running')ac.resume()}catch{}}; // iPhones also stop sound after a call or a locked screen
const canHear=()=>ac&&keep.sound&&(ac.state==='running'||Date.now()-tapped<800); // don't pile sounds up while the phone has audio paused
function env(n,t,v,d){const g=ac.createGain();g.gain.setValueAtTime(.0005,t);g.gain.exponentialRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+d);n.connect(g).connect(out);return g}
function ping(f,at=0,v=.12,d=.18,to=0,type='triangle'){if(!canHear())return;const t=ac.currentTime+at,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);env(o,t,v,d);o.start(t);o.stop(t+d+.02)}
function swish(at=0,f=2400,to=1200,v=.3,d=.09){if(!canHear())return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=hiss;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+d);s.connect(b);env(b,t,v,d);s.start(t,Math.random()*.2);s.stop(t+d+.02)}
const snap=(at=0)=>{swish(at,3200,900,.55,.07);ping(190,at,.22,.07,90,'sine')}; // a card landing on the pile
const slide=(at=0)=>swish(at,1300,3400,.28,.11); // a card coming off the deck
const slides=(n,at=0)=>{for(let i=0;i<Math.min(n,8);i++)slide(at+i*.08)};
const SOUND={
  tap(){ping(620,0,.06,.05,480,'sine')},
  no(){ping(170,0,.14,.1,150,'square');ping(150,.12,.14,.14,125,'square')},
  join(){ping(523);ping(784,.1)},
  left(){ping(523);ping(392,.1)},
  deal(){for(let i=0;i<12;i++)swish(i*.06,1500+i*120,3000,.24,.07);snap(.8)},
  turn(at=0){ping(659,at,.16,.22);ping(880,at+.13,.16,.34)},
  win(){[523,659,784,1047,784,1047].forEach((f,i)=>ping(f,.25+i*.12,.17,i===5?.7:.26));[523,659].forEach(f=>ping(f,.85,.09,.7))},
  lose(){[494,440,392,330].forEach((f,i)=>ping(f,.25+i*.17,.13,i===3?.6:.24))},
  end(){},skip(){SOUND.left()}
};
function hearEvent(e,g,over){ // one sound for each thing that happens at the table; each game adds its own
  const f=Game.sounds[e.k]||SOUND[e.k];f?.(e,g,over);
  if(over){const w=Game.won(g);if(w!==null)w?SOUND.win():SOUND.lose()}
}
async function awake(){if(mode==='room'&&!lock&&!document.hidden)try{lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}catch{}}
document.addEventListener('visibilitychange',awake);

/* ---------- screens ---------- */
const who=id=>id===me?'You':esc(seat(G,id)?.name||'Someone'),myself=()=>seat(G,me);
const nameBox=v=>`<label for="name">Your name</label><input id="name" maxlength="12" autocomplete="given-name" autocapitalize="words" value="${esc(v)}">`;
function home(){
  const on=!!DB,bk=on&&keep.last&&keep.seats[keep.last]&&Date.now()-keep.seats[keep.last].t<432e5;
  return`<div class="view">${head(Game.title)}<div class="scroll"><div><div id="fan">${Game.hero?.()||Game.fan.map((i,n)=>`<span style="transform:translateY(${Math.abs(n-2)**2*5}px) rotate(${(n-2)*9}deg)">${pc(i)}</span>`).join('')}</div>
  <div class="panel">${nameBox(keep.name)}${bk?`<button class="big go" data-a="back">Back to game ${keep.last}</button>`:''}
  <button class="big ${bk?'':'go'}" data-a="create" ${on&&!busy?'':'disabled'}>Start a game</button>
  <div style="margin-top:20px"><label for="cd">Joining a friend? Type their code</label><div class="pair"><input id="cd" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" style="text-transform:uppercase;letter-spacing:.14em"><button class="big" data-a="find" ${on&&!busy?'':'disabled'}>Join</button></div></div>
  <p class="err" role="alert" style="margin:12px 0 0">${esc(err)}</p></div>
  <button class="big" style="background:#fff" data-a="practice">${Game.solo?'Practice':'Practice against the computer'}</button></div></div></div>`;
}
function join(){
  const same=G.ps.find(p=>!p.bot&&p.name.toLowerCase()===joinName.trim().toLowerCase()),full=Game.full(G),here=G.ps.filter(p=>!p.bot);
  return`<div class="view">${head('Join '+Game.title)}<div class="scroll"><div><div class="panel"><p>${here.length?'In the game: '+here.map(p=>esc(p.name)).join(', ')+'.':'Nobody is in this game yet.'}${G.phase==='play'?' '+Game.late:''}</p>
  ${same&&err==='same'?`<p><b>${esc(same.name)} is already here.</b> If that’s you on another phone or browser, take your seat back. If not, add an initial to your name.</p><button class="big go" data-a="mine" data-v="${same.id}">That’s me, take my seat</button><div style="height:18px"></div>`:full?'<p><b>This game is full.</b> If you were already in it, type the same name to get your seat back.</p>':''}
  ${nameBox(joinName)}<p class="err" role="alert" style="margin:12px 0 0">${err==='same'?'':esc(err)}</p>
  <button class="big ${err==='same'?'':'go'}" data-a="enter" ${busy?'disabled':''}>Join the game</button><button class="big" data-a="quit">Back</button></div></div></div></div>`;
}
const invite=()=>location.href.split('#')[0].split('?')[0]+'#'+Net.code;
function qr(){const q=qrcode(0,'M');q.addData(invite());q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+3} ${y+3}h1v1h-1z`;
  return`<svg id="qr" viewBox="0 0 ${n+6} ${n+6}" role="img" aria-label="QR code to join this game" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n+6}v${n+6}H0z"/><path d="${d}"/></svg>`}
const send=()=>`<div class="cols" style="margin-top:12px"><a class="big go" style="margin:0" href="sms:?&body=${encodeURIComponent(`Join my ${Game.title} game: ${invite()}`)}">Text the link</a><button class="big" style="margin:0;height:auto;color:var(--ink)" data-a="copy">${copied?'Link copied':'Copy the link'}</button></div>`;
const lobby=()=>`<div class="view">${head(Game.title,Game.count(G))}<div class="scroll"><div><div class="panel" style="text-align:center"><p style="margin:0">Friends point their phone’s camera here</p>${qr()}<p style="margin:0 0 6px">or type this code</p><p id="code">${Net.code}</p>${send()}</div>${Game.lobby()}</div></div></div>`;
const crumb=()=>mode==='room'?'Game '+Net.code:'Practice';
const skipBtn=()=>G.phase==='play'&&G.turn!==me&&mode==='room'&&!seat(G,G.turn)?.bot&&Date.now()-turnAt>40000?`<button class="quiet" data-a="skip">${Game.skipText()}</button>`:'';

/* ---------- sheets ---------- */
const two=(k,t,s)=>sure===k?s:t;
const SHEETS={
  help:()=>`<h2>How to play</h2>${Game.help}<button class="big go" data-a="shut">Got it</button>`,
  many:()=>`${Game.solo?'<h2>Practice</h2><button class="big go" data-a="bots" data-v="1">Play on my own</button><p style="margin-top:20px">Or play the computer. How many players, counting you?</p>':'<h2>How many players?</h2><p>Counting you. The rest are the computer.</p>'}<div class="nums">${[2,3,4,5,6].map(n=>`<button class="big" data-a="bots" data-v="${n}">${n}</button>`).join('')}</div>${Game.pick?.()||''}<button class="big" data-a="shut">Back</button>`,
  scores:()=>`${Game.scores()}${G.phase==='over'?`<button class="big go" data-a="start">${Game.again()}</button>${mode==='room'?'<button class="big" data-a="lobby">Change players or rules</button>':'<button class="big" data-a="quit">Finish</button>'}`:''}<button class="big" data-a="shut">Look at the table</button>`,
  menu:()=>{const o=G.ps.filter(p=>p.id!==me&&!p.bot);return`<h2>${crumb()}</h2>${mode==='room'&&G.phase!=='lobby'?qr()+send():''}
  ${mode==='room'&&o.length?`<ul class="who" style="margin-top:8px">${o.map(p=>`<li><b>${esc(p.name)}</b><button data-a="kick" data-v="${p.id}">${two(p.id,'Remove','Tap again to remove')}</button></li>`).join('')}</ul>`:''}
  ${G.round?'<button class="big" data-a="scores">Scores</button>':''}<button class="big" data-a="sound">Sound: ${keep.sound?'on':'off'}</button><button class="big" data-a="leave">${two('leave',mode==='room'?'Leave the game':'End practice','Tap again to leave')}</button><a class="big" href="${HUB}">All games</a><button class="big go" data-a="shut">Back to the game</button>`}
};

/* ---------- drawing ---------- */
function paint(){
  const d=document.activeElement?.dataset,f=d?.a?`[data-a="${d.a}"]${d.v?`[data-v="${d.v}"]`:''}`:document.activeElement?.id?'#'+document.activeElement.id:'';
  const tops=['.scroll','#hand','#melds'].map(q=>[q,$(q)?.scrollTop]),typed=$('#cd')?.value;
  const seated=G&&myself(),scr=mode==='home'?'home':!seated?'join':G.phase==='lobby'?'lobby':'table';
  if(mode==='room'&&!seated){mode='join';sheet=''} // removed from the game: don't leave the scores covering the page
  document.body.className=scr==='table'?Game.slug:'';app.innerHTML=scr==='table'?Game.table():({home,join,lobby})[scr]();
  for(const[q,y]of tops)if(y&&$(q))$(q).scrollTop=y;if(typed&&$('#cd'))$('#cd').value=typed;
  const all={...SHEETS,...Game.sheets},h=sheet?all[sheet]():'',st=sheetEl.scrollTop;sheetEl.hidden=!h;sheetEl.innerHTML=h&&`<div class="box" role="dialog" aria-modal="true">${h}</div>`;sheetEl.scrollTop=st;
  if(f)(sheet?sheetEl:document).querySelector(f)?.focus({preventScroll:true});
  if(scr==='table')Game.painted?.();
}
const spot=s=>(typeof s==='string'?$(s):s)?.getBoundingClientRect();
function fly(el,from,t=0){if(still||!el||!from?.width)return;const b=el.getBoundingClientRect(),end=getComputedStyle(el).transform;
  el.animate([{transform:`translate(${from.left+from.width/2-b.left-b.width/2}px,${from.top+from.height/2-b.top-b.height/2}px) scale(${from.width/b.width})`,zIndex:9},{transform:end,zIndex:9}],{duration:320,delay:t,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'})}
function show(g){ // a new game state, from this phone or another one
  const old=G;if(old&&g.q===old.q&&g.ev?.q===old.ev?.q&&JSON.stringify(g)===JSON.stringify(old)){G=g;return}
  const e=g.ev,live=old&&e&&e.q!==seenQ&&old.phase!=='lobby'&&g.phase!=='lobby',after=live&&!!myself()?Game.moved?.(old,g,e):null;G=g;
  if(g.q!==turnQ||g.phase!==old?.phase){turnAt=Date.now();turnQ=g.q}
  Game.changed?.(old,g);
  if(g.phase!=='over'&&sheet==='scores'&&old?.phase==='over')sheet='';if(g.phase==='lobby'&&old&&old.phase!=='lobby')sheet='';
  if(g.phase!=='over'||old?.phase!=='over'){clearTimeout(overT);if(g.phase==='over')overT=setTimeout(()=>{if(G?.phase==='over'&&!sheet&&mode!=='join'){sheet='scores';paint()}},old?2000:0)}
  paint();after?.();
  const heard=e&&e.q!==seenQ&&mode!=='join'&&(old||e.k==='deal'&&mode==='practice');if(heard)hearEvent(e,g,g.phase==='over'&&old?.phase==='play');
  if(g.phase==='play'&&g.turn===me&&(lastTurn!==me||old?.phase!=='play'))setTimeout(()=>{SOUND.turn();try{navigator.vibrate?.(70)}catch{}},!heard?250:e.k==='deal'?1050:e.won?650:350);
  lastTurn=g.phase==='play'?g.turn:'';seenQ=e?.q??g.q;
}
setInterval(()=>{if(mode==='room'&&G?.phase==='play'&&G.turn!==me&&!sheet&&!$('[data-a=skip]')&&myself()&&skipBtn())paint()},3000);
addEventListener('resize',()=>{if(mode!=='home'&&mode!=='join')paint()});

/* ---------- moves ---------- */
async function move(a){
  if(mode==='practice'){const g=act(G,me,a);if(g)show(g);return!!g}
  while(busy)await nap(40);busy=true;let r; // a tap made while the last move is still going out waits its turn
  try{r=await Net.send(me,a,show)}finally{busy=false}
  if(r==='lost'){$('#net').textContent='That didn’t go through. Try again.';$('#net').hidden=false;setTimeout(()=>Net.onLink(true),3000)}
  return r===true;
}
// Computer players. In a group game the first person's phone moves them. If that phone goes quiet, the next one steps in.
setInterval(()=>{
  if(G?.phase!=='play'||busy||document.hidden||mode!=='practice'&&mode!=='room')return;const p=seat(G,G.turn);if(!p?.bot)return;
  const line=mode==='room'?G.ps.filter(p=>!p.bot).findIndex(p=>p.id===me):0;if(line<0||Date.now()-turnAt<Game.pace(G)+line*3500)return;
  if(mode==='practice'){const g=act(G,p.id,think(G,p.id));if(g)show(g)}else move({do:'bot',who:p.id,q:G.q,m:think(G,p.id)});
},200);
Net.onGame=show;
Net.onLink=ok=>{const e=$('#net');if(ok){clearTimeout(link);link='';e.hidden=true}else if(!link)link=setTimeout(()=>{e.textContent='Reconnecting';e.hidden=false},1500)};
function seatAt(code,id){me=id;keep.seats[code]={id,t:Date.now()};keep.last=code;for(const c in keep.seats)if(Date.now()-keep.seats[c].t>1728e5)delete keep.seats[c];store();history.replaceState(null,'','#'+code);mode='room';err='';awake()}
async function enter(code){ // open a game by its code
  err='';busy=true;
  try{
    const d=await Net.read(code);busy=false;if(!d||Date.now()-d.t>1728e5)throw 0;const g=JSON.parse(d.s);
    if((g.g||'last-card')!==Game.slug){location.href=`../${g.g||'last-card'}/#${code}`;return}
    G=null;seenQ=-1;sheet='';me=keep.seats[code]?.id||newId();joinName=keep.name;mode='join';
    if(seat(g,me))seatAt(code,me);else history.replaceState(null,'','#'+code);Net.open(code,d);
  }catch(x){busy=false;mode='home';G=null;Net.shut();history.replaceState(null,'',location.pathname);if(x===0&&keep.last===code)keep.last='';err=x===0?`There’s no game with the code ${code}. Check it and try again.`:'Can’t reach the game right now. Check your connection and try again.';paint()}
}
const quit=()=>{Net.shut();clearTimeout(overT);lock?.release?.();G=null;mode='home';sheet='';err='';lastTurn='';history.replaceState(null,'',location.pathname);paint()};
const nameNow=()=>{const n=($('#name')?.value||'').trim().slice(0,12);if(n){keep.name=n;store()}return n};
const needName=()=>{err='Type your name first.';paint();$('#name').focus()};
const BOTS=['Juno','Otis','Mabel','Rex','Pip','Wanda','Hugo'];
const nope=el=>{el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope');SOUND.no()};
const DO={
  help(){sheet='help';paint()},menu(){sheet='menu';sure='';paint()},shut(){sheet='';paint()},scores(){sheet='scores';paint()},
  sound(){keep.sound=!keep.sound;store();hear();SOUND.join();paint()},
  async create(){const n=nameNow();if(!n)return needName();const id=newId();busy=true;err='';paint();G=null;me=id;mode='room';
    try{await Net.create(id,n);seatAt(Net.code,id);busy=false;paint()}catch{mode='home';G=null;busy=false;err='Can’t reach the game service right now. Check your connection and try again.';paint()}},
  find(){nameNow();const c=$('#cd').value.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(c)){err='The code is four letters.';return paint()}enter(c)},
  back(){enter(keep.last)},quit,
  async enter(){const n=joinName=nameNow();if(!n)return needName();if(G.ps.some(p=>!p.bot&&p.name.toLowerCase()===n.toLowerCase())){err='same';return paint()}
    if(Game.full(G)){err='This game is full.';return paint()}
    busy=true;const code=Net.code,r=await Net.send(me,{do:'join',name:n});busy=false;
    if(seat(G,me)){seatAt(code,me);paint()}else{err=r==='lost'?'That didn’t go through. Try again.':'Someone just took that spot or name. Try again.';paint()}},
  mine(v){if(!seat(G,v))return;seatAt(Net.code,v);seenQ=G.ev?.q??-1;paint()},
  practice(){nameNow();if(Game.seats===4)return DO.bots(1);sheet='many';paint()},
  bots(v){me='me';mode='practice';sheet='';lastTurn='';seenQ=-1;G=null;let g=act(fresh(),me,{do:'join',name:keep.name||'You'});g=Game.setup?.(g)||g;const N=mix(BOTS.filter(n=>n!==keep.name));for(let i=1;i<+v;i++)g=act(g,'b'+i,{do:'join',name:N[i],bot:true});show(act(g,me,{do:'start',round:0}))},
  start(){move({do:'start',round:G.round})},lobby(){move({do:'lobby'})},opt(v){move({do:'opt',v})},skip(){move({do:'skip',who:G.turn,q:G.q})},
  async copy(){try{await navigator.clipboard.writeText(invite())}catch{const t=document.createElement('textarea');t.value=invite();document.body.append(t);t.select();document.execCommand('copy');t.remove()}copied=true;paint();setTimeout(()=>{copied=false;if(G)paint()},2500)},
  async kick(v){if(sure!==v){sure=v;return paint()}sure='';await move({do:'leave',who:v});paint()},
  async leave(){if(sure!=='leave'){sure='leave';return paint()}sure='';if(mode==='room'){const c=Net.code;await move({do:'leave'});delete keep.seats[c];if(keep.last===c)keep.last='';store()}quit()},
  ...Game.do
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');hear();awake();if(b){if(!['sound','start','bots',...Game.loud].includes(b.dataset.a))SOUND.tap();DO[b.dataset.a](b.dataset.v,b)}else if(e.target===sheetEl){sheet='';paint()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet){sheet='';paint()}if(e.key==='Enter'&&e.target.id==='cd')DO.find();if(e.key==='Enter'&&e.target.id==='name'){e.target.blur();if(mode==='join')DO.enter()}});
document.addEventListener('gesturestart',e=>e.preventDefault());
const fromLink=()=>{const c=location.hash.slice(1).toUpperCase();if(/^[A-Z]{4}$/.test(c)&&c!==Net.code)enter(c)};
addEventListener('hashchange',fromLink);paint();fromLink();
if(location.hostname.endsWith('github.io'))navigator.serviceWorker?.register('sw.js').catch(()=>{});
