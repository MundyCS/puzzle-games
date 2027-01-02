const $=s=>document.querySelector(s),app=$('#app'),sheetEl=$('#sheet'),KEY='last-card-1';
let keep={name:'',sound:true,seats:{},last:''},G=null,me='',mode='home',sheet='',wild=null,busy=false,err='',sure='',joinName='',link='',seenQ=-1,lastTurn='',turnAt=0,turnQ=-1,overT=0,bots=[],lock=null,copied=false;
try{keep={...keep,...JSON.parse(localStorage.getItem(KEY))}}catch{}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(keep))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const newId=()=>Math.random().toString(36).slice(2,8);
const HUB=location.hostname.endsWith('github.io')?'../':'https://mundycs.github.io/puzzle-games/';

/* ---------- pictures ---------- */
const SHAPE={o:'<circle cx="10" cy="10" r="8"/>',t:'<path d="M10 .8L19.200 10 10 19.200 .8 10z"/>',v:'<path d="M10 1.500L19 17.500H1z"/>',y:'<rect x="2.500" y="2.500" width="15" height="15" rx="1.500"/>'};
const shape=(c,k='',f='')=>`<svg class="${k}" viewBox="0 0 20 20"${f?` fill="${f}"`:''}>${SHAPE[c]}</svg>`;
const GLYPH={s:'<circle cx="12" cy="12" r="9.500"/><path d="M5.500 18.500l13-13"/>',r:'<path d="M4 9h15l-5-5M20 15H5l5 5"/>'};
const four='<svg class="four" viewBox="0 0 44 44"><g transform="translate(1 1)" fill="#e8693c">'+SHAPE.o+'</g><g transform="translate(23 1)" fill="#3aa6ae">'+SHAPE.t+'</g><g transform="translate(1 23)" fill="#9a7bd0">'+SHAPE.v+'</g><g transform="translate(23 23)" fill="#f0b92d">'+SHAPE.y+'</g></svg>';
const face=i=>{const{c,k}=info(i);if(k==='w')return'<i>W</i>'+four;if(k==='W')return'<i>+4</i><b>+4</b>'+four;
  const g=GLYPH[k],t=k==='d'?'+2':k;return`<i>${g?`<svg class="ln" viewBox="0 0 24 24">${g}</svg>`:t}${shape(c)}</i>${shape(c,'sh')}<b>${g?`<svg viewBox="0 0 24 24">${g}</svg>`:t}</b>`};
const kls=i=>{const{c,k}=info(i);return c||(k==='W'?'w W':'w')};
const card=(i,tag='span',more='',k='')=>`<${tag} class="card ${kls(i)} ${k}" ${more}>${face(i)}</${tag}>`;
const WORD={s:'skip',r:'reverse',d:'draw two'};
const called=i=>{const{c,k}=info(i);return k==='w'?'wild':k==='W'?'wild draw four':NAMES[c]+' '+(WORD[k]||k)};
const a_=t=>(/^[aeiou]/.test(t)?'an ':'a ')+t;
const I={hub:'<path d="M6 6h7v7H6zM19 6h7v7h-7zM6 19h7v7H6zM19 19h7v7h-7z"/>',menu:'<path d="M6 9h20M6 16h20M6 23h20"/>',help:'<path d="M10.500 11.500Q11 6 16.500 6T22 11.300Q22 15 16.300 17.500V20M16.300 26v.2"/>',right:'<path d="M5 16h21M18 8l8 8-8 8"/>',left:'<path d="M27 16H6M14 8l-8 8 8 8"/>'};
const icon=k=>`<svg class="ic" viewBox="0 0 32 32">${I[k]}</svg>`;
const head=(t,s='')=>`<header><a class="sq" href="${HUB}" aria-label="All games">${icon('hub')}</a><h1>${t}${s?`<small>${s}</small>`:''}</h1><button class="sq" data-a="help" aria-label="How to play">${icon('help')}</button>${mode==='home'||mode==='join'?'':`<button class="sq" data-a="menu" aria-label="Menu">${icon('menu')}</button>`}</header>`;

/* ---------- sound ---------- */
let ac,out,hiss,tapped=0;
// iPhones in silent mode mute game sound unless the page asks to be treated like a music or video app
const loud=on=>{try{if(navigator.audioSession)navigator.audioSession.type=on?'playback':'auto'}catch{}};
const hear=()=>{tapped=Date.now();loud(keep.sound);if(keep.sound)try{
  if(ac?.state==='closed')ac=null;
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext);out=ac.createDynamicsCompressor();out.connect(ac.destination);
    hiss=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(ac.state!=='running'){const a=ac;a.resume().catch(()=>{});setTimeout(()=>{if(ac===a&&a.state!=='running'&&!document.hidden){ac=null;a.close().catch(()=>{})}},700)}}catch{}}; // stuck: the next tap starts fresh. // iPhones also stop sound after a call or a locked screen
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
  call(){[784,988,1319].forEach((f,i)=>ping(f,i*.08,.17,.24))},
  catch(){ping(880,0,.15,.16,440);ping(587,.16,.15,.3,220)},
  win(){[523,659,784,1047,784,1047].forEach((f,i)=>ping(f,.25+i*.12,.17,i===5?.7:.26));[523,659].forEach(f=>ping(f,.85,.09,.7))},
  lose(){[494,440,392,330].forEach((f,i)=>ping(f,.25+i*.17,.13,i===3?.6:.24))},
  play(e){const k=info(e.card).k;snap();
    if(k==='s'){ping(700,.09,.14,.1);ping(420,.19,.14,.16)}
    else if(k==='r'){ping(420,.08,.13,.18,900);ping(900,.26,.13,.18,420)}
    else if(k==='w'||k==='W')[523,659,784,988].forEach((f,i)=>ping(f,.08+i*.06,.12,.22));
    if(k==='d'||k==='W')ping(330,k==='W'?.36:.1,.17,.28,130,'sawtooth');
    if(e.n)slides(e.n,k==='W'?.5:.3)}
};
function hearEvent(e,over){ // one sound for each thing that happens at the table
  if(e.k==='play')SOUND.play(e);else if(e.k==='draw')slides(e.n);else if(e.k==='keep')slide();
  else if(e.k==='catch'){SOUND.catch();slides(e.n,.45)}else if(e.k==='skip')e.n?slides(e.n):SOUND.left();
  else SOUND[e.k]?.();
  if(over)G.winner===me?SOUND.win():SOUND.lose();
}
async function awake(){if(mode==='room'&&!lock&&!document.hidden)try{lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}catch{}}
document.addEventListener('visibilitychange',awake);

/* ---------- screens ---------- */
const who=id=>id===me?'You':esc(seat(G,id)?.name||'Someone');
const myself=()=>seat(G,me);
function home(){
  const on=!!DB,back=keep.last&&keep.seats[keep.last]&&Date.now()-keep.seats[keep.last].t<432e5;
  return`<div class="view">${head('Last Card')}<div class="scroll"><div><div id="fan">${[7,30,71,95,104].map((i,n)=>`<span style="transform:translateY(${Math.abs(n-2)**2*5}px) rotate(${(n-2)*9}deg)">${card(i)}</span>`).join('')}</div>
  <div class="panel"><label for="name">Your name</label><input id="name" maxlength="12" autocomplete="given-name" autocapitalize="words" value="${esc(keep.name)}">
  ${back&&on?`<button class="big go" data-a="back">Back to game ${keep.last}</button>`:''}
  <button class="big ${back&&on?'':'go'}" data-a="create" ${on&&!busy?'':'disabled'}>Start a game</button>
  <div style="margin-top:20px"><label for="cd">Joining a friend? Type their code</label><div class="pair"><input id="cd" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" ${on?'':'disabled'} style="text-transform:uppercase;letter-spacing:.14em"><button class="big" data-a="find" ${on&&!busy?'':'disabled'}>Join</button></div></div>
  <p class="err" role="alert" style="margin:12px 0 0">${esc(err)}</p>${on?'':'<p style="margin:14px 0 0">Playing together isn’t switched on yet. Practice works now.</p>'}</div>
  <button class="big" style="background:#fff" data-a="practice">Practice against the computer</button></div></div></div>`;
}
function join(){
  const same=G.ps.find(p=>p.name.toLowerCase()===joinName.trim().toLowerCase()&&joinName.trim()),full=G.ps.length>=MAX;
  return`<div class="view">${head('Join game '+Net.code)}<div class="scroll"><div><div class="panel"><p>${G.ps.length?'In the game: '+G.ps.map(p=>esc(p.name)).join(', ')+'.':'Nobody is in this game yet.'}${G.phase==='play'?' A round is under way, so you’ll be dealt in on the next one.':''}</p>
  ${same&&err==='same'?`<p><b>${esc(same.name)} is already here.</b> If that’s you on another phone or browser, take your seat back. If not, add an initial to your name.</p><button class="big go" data-a="mine" data-v="${same.id}">That’s me, take my seat</button><div style="height:18px"></div>`:full?'<p><b>This game is full.</b> Six is the most that can play. If you were already in it, type the same name to get your seat back.</p>':''}
  <label for="name">Your name</label><input id="name" maxlength="12" autocomplete="given-name" autocapitalize="words" value="${esc(joinName)}">
  <p class="err" role="alert" style="margin:12px 0 0">${err==='same'?'':esc(err)}</p>
  <button class="big ${err==='same'?'':'go'}" data-a="enter" ${busy?'disabled':''}>Join the game</button><button class="big" data-a="quit">Back</button></div></div></div></div>`;
}
const invite=()=>location.href.split('#')[0].split('?')[0]+'#'+Net.code;
function qr(){const q=qrcode(0,'M');q.addData(invite());q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+3} ${y+3}h1v1h-1z`;
  return`<svg id="qr" viewBox="0 0 ${n+6} ${n+6}" role="img" aria-label="QR code to join this game" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n+6}v${n+6}H0z"/><path d="${d}"/></svg>`}
const text=()=>`Join my Last Card game: ${invite()}`;
const send=()=>`<div class="cols" style="margin-top:12px"><a class="big go" style="margin:0" href="sms:?&body=${encodeURIComponent(text())}">Text the link</a><button class="big" style="margin:0;height:auto;color:var(--ink)" data-a="copy">${copied?'Link copied':'Copy the link'}</button></div>`;
const sw=(o,t,s)=>`<button class="sw" role="switch" aria-checked="${G.opt[o]}" data-a="opt" data-v="${o}"><span>${t}<small>${s}</small></span></button>`;
function lobby(){
  const n=G.ps.length;
  return`<div class="view">${head('Last Card',n+(n===1?' player':' players'))}<div class="scroll"><div><div class="panel" style="text-align:center"><p style="margin:0">Friends point their phone’s camera here</p>${qr()}<p style="margin:0 0 6px">or type this code</p><p id="code">${Net.code}</p>${send()}</div>
  <div class="panel"><ul class="who">${G.ps.map(p=>`<li><b>${esc(p.name)}</b>${p.id===me?'You':''}${p.wins?` <span>${p.score} points</span>`:''}</li>`).join('')}</ul>
  <button class="big go" data-a="start" ${n<2?'disabled':''}>${n<2?'Waiting for one more player':'Deal the cards'}</button></div>
  <div class="panel" style="padding-block:10px">${sw('stack','Stack draw cards','Answer a draw card with the same kind and pass the total on')}${sw('until','Draw until you can play','Otherwise you draw one card')}</div></div></div></div>`;
}
function news(){
  const e=G.ev;if(!e)return'';const W=who(e.who),hit=e.hit&&who(e.hit),n=c=>c+(c===1?' card':' cards'),is=x=>x==='You'?'You are':x+' is',dr=(x)=>x+(x==='You'?' draw ':' draws ');
  if(e.k==='deal')return`Round ${G.round}. ${who(G.turn)==='You'?'You go':who(G.turn)+' goes'} first.`;
  if(e.k==='join')return W+(W==='You'?' are':' is')+' in.';if(e.k==='left')return esc(e.name)+' left the game.';
  if(e.k==='play'){const c=info(e.card);let t=`${W} played ${a_(called(e.card))}${c.c?'':' and picked '+NAMES[e.col]}.`;
    if(e.n)t+=` ${dr(hit)}${n(e.n)}.`;else if(e.hit)t+=` ${is(hit)} skipped.`;else if(c.k==='r')t+=' Play turns around.';return t}
  if(e.k==='draw')return dr(W).replace(/ draws? $/,' drew ')+n(e.n)+'.';
  if(e.k==='keep')return W+' drew a card and kept it.';if(e.k==='call')return`${W} called last card!`;
  if(e.k==='catch')return`${W} caught ${hit==='You'?'you':hit}. ${dr(hit)}${n(e.n)}.`;
  if(e.k==='skip')return`${W} moved the game along. ${hit}${e.n?' drew '+n(e.n):' lost the turn'}.`;return'';
}
function table(){
  const ps=live(G),at=ps.findIndex(p=>p.id===me),mine=myself(),wait=mine.wait,foes=(at<0?ps:[...ps.slice(at+1),...ps.slice(0,at)]),turn=G.turn===me&&G.phase==='play',top=topCard(G);
  const can=new Set(turn?mine.hand.filter(i=>canPlay(G,mine,i)):[]);
  const hand=[...mine.hand].sort((a,b)=>a-b),W=Math.min(app.clientWidth||innerWidth,720)-24,cw=innerHeight<620?62:W<340?66:W>560?84:74,per=Math.max(4,((W-cw)/(cw*.42)|0)+1),rows=Math.ceil(hand.length/per)||1,len=Math.ceil(hand.length/rows);
  const gap=len>1?Math.min(5,(W-cw)/(len-1)-cw):0,H=[];for(let r=0;r<rows;r++)H.push(hand.slice(r*len,r*len+len));
  let say;
  if(G.phase==='over')say=G.winner===me?'You won the round!':seat(G,G.winner)?who(G.winner)+' won the round':'Round over';
  else if(wait)say='You’ll be dealt in next round';
  else if(!turn)say=who(G.turn)+'’s turn';
  else if(G.drawn!==null)say=`You drew ${a_(called(G.drawn))}. Play it?`;
  else if(G.pend)say=can.size?`Stack another, or draw ${G.pend}`:`Tap the deck to draw ${G.pend}`;
  else say=can.size?'':'Nothing fits. Tap the deck to draw.';
  if(turn&&!wait)say=`<strong>Your turn!</strong>${say?`<span>${say}</span>`:''}`;
  const B=[];
  if(!wait&&G.phase==='play'){
    if(G.risk&&G.risk!==me)B.push(`<button class="go" data-a="catch" data-v="${G.risk}">Catch ${who(G.risk)}!</button>`);
    if(!mine.called&&(G.risk===me||turn&&mine.hand.length===2&&can.size))B.push('<button class="go" data-a="call">Last card!</button>');
    if(turn&&G.drawn!==null)B.push('<button data-a="keep">Keep it</button>');
    if(!turn&&mode==='room'&&Date.now()-turnAt>40000)B.push(`<button class="quiet" data-a="skip">Skip ${who(G.turn)}’s turn</button>`);
  }
  if(G.phase==='over')B.push('<button class="go" data-a="scores">See the scores</button>');
  return`<div class="view">${head(mode==='room'?'Game '+Net.code:'Practice','Round '+G.round)}
  <div id="foes">${foes.map(p=>`<div class="foe ${G.turn===p.id&&G.phase==='play'?'on':''} ${p.hand.length===1?'one':''}" id="p-${p.id}"><span>${esc(p.name)}</span><em aria-label="${p.hand.length} cards">${p.hand.length}</em><small>${p.hand.length===1&&p.called?'Last card':''}</small></div>`).join('')}</div>
  <div id="mid"><div id="piles"><button id="deck" class="${turn&&!can.size&&G.drawn===null?'on':''}" data-a="draw" aria-label="Draw a card"><span class="card back">${four}<strong>Draw${G.pend?' '+G.pend:''}</strong></span></button>
  <div id="pile" aria-label="Top card: ${called(top)}">${G.pile.slice(-3).map((i,n,a)=>card(i,'span',`style="transform:rotate(${n===a.length-1?0:(i*7%17)-8}deg)"`)).join('')}</div></div>
  <div id="color">${shape(G.col,'s',`var(--${G.col})`)}${Cap(NAMES[G.col])}${ps.length>2?icon(G.dir>0?'right':'left'):''}</div><p id="news" aria-live="polite">${news()}</p></div>
  <div id="say" class="${turn&&!wait?'mine':''}"><div>${say}</div></div><div id="acts">${B.join('')}</div>
  <div id="hand" style="--w:${cw}px;--gap:${gap}px" class="${gap<-cw*.2||rows>1?'tight':''}">${H.map(r=>`<div class="row">${r.map(i=>card(i,'button',`data-a="play" data-v="${i}" aria-label="${called(i)}"`,turn?can.has(i)?'yes':'no':'')).join('')}</div>`).join('')}</div></div>`;
}
const Cap=s=>s[0].toUpperCase()+s.slice(1);

/* ---------- sheets ---------- */
const two=(k,t,s)=>sure===k?s:t;
const SHEETS={
  help:()=>`<h2>How to play</h2><p>Be first to get rid of all your cards.</p><p><b>Your turn:</b> play a card that matches the color or the number on the pile. A wild goes on anything, and you pick the next color. Cards you can play stand up a little.</p><p><b>Nothing fits?</b> Tap the deck. If the card you draw fits, you can play it right away.</p><p><b>Skip</b> misses the next player. <b>Reverse</b> turns play around, and with two players it works like a skip. <b>+2</b> and <b>+4</b> make the next player draw and miss their turn. You can only play +4 when you have none of the current color.</p><p><b>Last card:</b> when you have two cards and are about to play one, tap Last card! first. If you forget, anyone can catch you before the next turn, and you draw two.</p><p><b>Points:</b> the winner gets what everyone else is still holding. Numbers count their value, action cards 20 and wilds 50.</p><button class="big go" data-a="shut">Got it</button>`,
  color:()=>`<h2>Pick a color</h2><div class="cols">${[...COLS].map(c=>`<button data-a="col" data-v="${c}" style="background:var(--${c})${c==='y'?';color:var(--ink)':''}">${shape(c)}${Cap(NAMES[c])}</button>`).join('')}</div><button class="big" data-a="shut">Play something else</button>`,
  many:()=>`<h2>How many players?</h2><p>Counting you. The rest are the computer.</p><div class="nums">${[2,3,4,5,6].map(n=>`<button class="big" data-a="bots" data-v="${n}">${n}</button>`).join('')}</div><button class="big" data-a="shut">Back</button>`,
  scores:()=>{const w=G.phase==='over'&&seat(G,G.winner);return`<h2>${w?(w.id===me?'You won':esc(w.name)+' won')+' round '+G.round:'Scores'}</h2>${w?`<p>Worth ${w.won} ${w.won===1?'point':'points'}.</p>`:''}${scoreTab()}${G.phase==='over'?`<button class="big go" data-a="start">Deal the next round</button>${mode==='room'?'<button class="big" data-a="lobby">Change players or rules</button>':'<button class="big" data-a="quit">Finish</button>'}`:''}<button class="big" data-a="shut">Look at the table</button>`},
  menu:()=>`<h2>${mode==='room'?'Game '+Net.code:'Practice'}</h2>${mode==='room'&&G.phase!=='lobby'?qr()+send():''}${G.round?scoreTab():''}
  ${mode==='room'&&G.ps.length>1?`<ul class="who" style="margin-top:8px">${G.ps.filter(p=>p.id!==me).map(p=>`<li><b>${esc(p.name)}</b><button data-a="kick" data-v="${p.id}">${two(p.id,'Remove','Tap again to remove')}</button></li>`).join('')}</ul>`:''}
  <button class="big" data-a="sound">Sound: ${keep.sound?'on':'off'}</button><button class="big" data-a="leave">${two('leave',mode==='room'?'Leave the game':'End practice','Tap again to leave')}</button><a class="big" href="${HUB}">All games</a><button class="big go" data-a="shut">Back to the game</button>`
};
const scoreTab=()=>`<table class="tab"><tr><th>Player</th><th>Rounds won</th><th>Points</th></tr>${[...G.ps].sort((a,b)=>b.score-a.score).map(p=>`<tr><td>${esc(p.name)}</td><td>${p.wins}</td><td>${p.score}</td></tr>`).join('')}</table>`;

/* ---------- drawing ---------- */
function paint(){
  const f=document.activeElement?.dataset?.a?`[data-a="${document.activeElement.dataset.a}"]${document.activeElement.dataset.v?`[data-v="${document.activeElement.dataset.v}"]`:''}`:document.activeElement?.id?'#'+document.activeElement.id:'';
  const sc=$('.scroll')?.scrollTop,hs=$('#hand')?.scrollTop,typed=$('#cd')?.value;
  const seated=G&&myself(),scr=mode==='home'?'home':!seated?'join':G.phase==='lobby'?'lobby':'table';
  if(mode==='room'&&!seated){mode='join';sheet=''} // removed from the game: don't leave the scores covering the page
  document.body.className=scr==='table'?G.col+(G.phase!=='play'?'':G.turn===me?' mine':' idle'):'';app.innerHTML=({home,join,lobby,table})[scr]();
  if(sc&&$('.scroll'))$('.scroll').scrollTop=sc;if(hs&&$('#hand'))$('#hand').scrollTop=hs;if(typed&&$('#cd'))$('#cd').value=typed;
  const h=sheet?SHEETS[sheet]():'',st=sheetEl.scrollTop;sheetEl.hidden=!h;sheetEl.innerHTML=h&&`<div class="box" role="dialog" aria-modal="true">${h}</div>`;sheetEl.scrollTop=st;
  if(f)(sheet?sheetEl:document).querySelector(f)?.focus({preventScroll:true});
}
function fly(el,from,t=0){if(still||!el||!from)return;const b=el.getBoundingClientRect(),z=from.width/b.width,end=el.classList.contains('yes')?'translateY(-9px)':'none';
  el.animate([{transform:`translate(${from.left+from.width/2-b.left-b.width/2}px,${from.top+from.height/2-b.top-b.height/2}px) scale(${z})`,zIndex:9},{transform:end,zIndex:9}],{duration:300,delay:t,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'})}
// Words across the whole screen when play comes to this phone, for people who aren't looking at the message.
function splash(){if(sheet)return;const s=$('#splash');s.classList.remove('run');void s.offsetWidth;s.classList.add('run')}
let nudged=0,nudgeQ=-1;setInterval(()=>{if(G?.phase!=='play'||G.turn!==me||sheet||document.hidden||!myself())return;if(nudgeQ!==G.q){nudgeQ=G.q;nudged=0} // still waiting on this player: remind them after 12 and 30 seconds
  if(Date.now()-turnAt>[12e3,30e3][nudged]){nudged++;SOUND.turn();splash()}},1000);
const spot=s=>$(s)?.getBoundingClientRect();
function show(g){ // a new game state, from this phone or another one
  const old=G,news=!old||g.q!==old.q||g.ev?.q!==old.ev?.q||JSON.stringify(g.ps)!==JSON.stringify(old.ps);G=g;if(!news){return}
  const e=g.ev,play=old&&g.phase!=='lobby'&&e?.k==='play'&&e.q!==seenQ,from=play&&(e.who===me?spot(`#hand [data-v="${e.card}"]`):spot('#p-'+e.who+' em')),deck=spot('#deck .card'),had=new Set(old&&myself()&&old.phase==='play'?seat(old,me)?.hand:[]),drew=old?.phase==='play'&&g.phase!=='lobby';
  if(g.turn!==lastTurn||g.phase!==old?.phase||g.q!==turnQ){turnAt=Date.now();turnQ=g.q}
  if(sheet==='color'&&!(myself()&&canPlay(g,myself(),wild)))sheet='';
  if(g.phase!=='over'&&sheet==='scores')sheet='';if(g.phase==='lobby'&&sheet==='menu'&&old?.phase!=='lobby')sheet='';
  clearTimeout(overT);if(g.phase==='over'&&old?.phase!=='over')overT=setTimeout(()=>{if(G?.phase==='over'&&!sheet&&mode!=='join'){sheet='scores';paint()}},old?1400:0);
  paint();
  if(play)fly($('#pile .card:last-child'),from);
  if(drew){let n=0;for(const i of myself()?.hand||[])if(!had.has(i))fly($(`#hand [data-v="${i}"]`),deck,60*n++)}
  const fresh_=e&&e.q!==seenQ&&(old||e.k==='deal'&&mode==='practice');if(fresh_&&mode!=='join')hearEvent(e,g.phase==='over'&&old?.phase==='play');
  if(g.phase==='play'&&g.turn===me&&(lastTurn!==me||old?.phase!=='play'))setTimeout(()=>{if(G?.phase!=='play'||G.turn!==me)return;SOUND.turn();splash();try{navigator.vibrate?.([90,60,90])}catch{}},!fresh_?250:e.k==='deal'?1050:350+(e.n||0)*80);
  lastTurn=g.phase==='play'?g.turn:'';seenQ=e?.q??g.q;if(mode==='practice')runBots();
}
setInterval(()=>{if(mode==='room'&&G?.phase==='play'&&G.turn!==me&&!sheet&&Date.now()-turnAt>40000&&!$('[data-a=skip]')&&myself())paint()},3000);
addEventListener('resize',()=>{if(mode!=='home'&&mode!=='join')paint()});

/* ---------- moves ---------- */
async function move(a){
  if(mode==='practice'){const g=act(G,me,a);if(g)show(g);return!!g}
  if(busy)return false;busy=true;let r;try{r=await Net.send(me,a,show)}finally{busy=false}
  if(r==='lost'){$('#net').textContent='That didn’t go through. Try again.';$('#net').hidden=false;setTimeout(()=>Net.onLink(true),3000)}
  return r===true;
}
function runBots(){
  bots.forEach(clearTimeout);bots=[];if(G.phase!=='play')return;const later=(f,ms)=>{const q=G.q;bots.push(setTimeout(()=>{if(mode==='practice'&&G.q===q)f()},ms))};
  const others=G.ps.filter(p=>p.bot),up=seat(G,G.turn);
  if(G.risk===me&&Math.random()<.6)later(()=>show(act(G,others[Math.random()*others.length|0].id,{do:'catch',who:me})),2300);
  if(up.bot)later(()=>{const g=act(G,up.id,think(G,up.id));if(g)show(g)},G.risk?2700:1250);
}
Net.onGame=show;
Net.onLink=ok=>{const e=$('#net');if(ok){clearTimeout(link);link='';e.hidden=true}else if(!link)link=setTimeout(()=>{e.textContent='Reconnecting';e.hidden=false},1500)};
function seatAt(code,id){me=id;keep.seats[code]={id,t:Date.now()};keep.last=code;for(const c in keep.seats)if(Date.now()-keep.seats[c].t>1728e5)delete keep.seats[c];store();history.replaceState(null,'','#'+code);mode='room';err='';awake()}
async function enter(code){ // open a game by its code
  err='';busy=true;if(!DB){busy=false;err='';mode='home';return paint()}
  try{
    const d=await Net.read(code);busy=false;
    if(!d||Date.now()-d.t>1728e5)throw 0;
    const o=JSON.parse(d.s).g;if(o){location.href=`../${o}/#${code}`;return} // the code is for another card game
    G=null;seenQ=-1;sheet='';me=keep.seats[code]?.id||newId();joinName=keep.name;mode='join';const g=JSON.parse(d.s);
    if(seat(g,me))seatAt(code,me);else history.replaceState(null,'','#'+code);Net.open(code,d);
  }catch(x){busy=false;mode='home';G=null;Net.shut();history.replaceState(null,'',location.pathname);if(x===0&&keep.last===code)keep.last='';err=x===0?`There’s no game with the code ${code}. Check it and try again.`:'Can’t reach the game right now. Check your connection and try again.';paint()}
}
const quit=()=>{bots.forEach(clearTimeout);Net.shut();clearTimeout(overT);lock?.release?.();G=null;mode='home';sheet='';err='';lastTurn='';history.replaceState(null,'',location.pathname);paint()};
const nameNow=()=>{const n=($('#name')?.value||'').trim().slice(0,12);if(n){keep.name=n;store()}return n};
const needName=()=>{err='Type your name first.';paint();$('#name').focus()};
const DO={
  help(){sheet='help';paint()},menu(){sheet='menu';sure='';paint()},shut(){sheet='';paint()},scores(){sheet='scores';paint()},
  sound(){keep.sound=!keep.sound;store();hear();SOUND.join();paint()},
  async create(){const n=nameNow();if(!n)return needName();const id=newId();busy=true;err='';paint();G=null;me=id;mode='room';
    try{await Net.create(id,n);seatAt(Net.code,id);busy=false;paint()}catch{mode='home';G=null;busy=false;err='Can’t reach the game service right now. Check your connection and try again.';paint()}},
  find(){nameNow();const c=$('#cd').value.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(c)){err='The code is four letters.';return paint()}enter(c)},
  back(){enter(keep.last)},quit,
  async enter(){const n=joinName=nameNow();if(!n)return needName();if(G.ps.some(p=>p.name.toLowerCase()===n.toLowerCase())){err='same';return paint()}
    if(G.ps.length>=MAX){err='This game is full.';return paint()}
    busy=true;const code=Net.code,r=await Net.send(me,{do:'join',name:n});busy=false;
    if(seat(G,me)){seatAt(code,me);show(G);paint()}else{err=r==='lost'?'That didn’t go through. Try again.':'Someone just took that spot or name. Try again.';paint()}},
  mine(v){if(!seat(G,v))return;seatAt(Net.code,v);seenQ=G.ev?.q??-1;paint()},
  practice(){nameNow();sheet='many';paint()},
  bots(v){bots.forEach(clearTimeout);me='me';mode='practice';sheet='';lastTurn='';G=null;let g=act(fresh(),me,{do:'join',name:keep.name||'You'});const N=mix(['Juno','Otis','Mabel','Rex','Pip','Wanda','Hugo'].filter(n=>n!==keep.name));for(let i=1;i<+v;i++)g=act(g,'b'+i,{do:'join',name:N[i],bot:true});show(act(g,me,{do:'start',round:0}))},
  opt(v){move({do:'opt',o:v,on:!G.opt[v]})},start(){move({do:'start',round:G.round})},lobby(){move({do:'lobby'})},
  play(v,el){const i=+v;if(!canPlay(G,myself(),i)){el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope');SOUND.no();return}if(isWild(i)){wild=i;sheet='color';return paint()}move({do:'play',card:i})},
  col(v){sheet='';paint();move({do:'play',card:wild,col:v})},
  draw(){if(G.turn===me&&G.drawn===null)move({do:'draw'})},keep(){move({do:'keep'})},call(){move({do:'call'})},catch(v){move({do:'catch',who:v})},
  async copy(){try{await navigator.clipboard.writeText(invite())}catch{const t=document.createElement('textarea');t.value=invite();document.body.append(t);t.select();document.execCommand('copy');t.remove()}copied=true;paint();setTimeout(()=>{copied=false;if(G)paint()},2500)},
  skip(){move({do:'skip',who:G.turn,q:G.q})},
  async kick(v){if(sure!==v){sure=v;return paint()}sure='';await move({do:'leave',who:v});paint()},
  async leave(){if(sure!=='leave'){sure='leave';return paint()}sure='';if(mode==='room'){const c=Net.code;await move({do:'leave'});delete keep.seats[c];if(keep.last===c)keep.last='';store()}quit()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');hear();awake();if(b){if(!['play','draw','keep','call','catch','sound','start','bots'].includes(b.dataset.a))SOUND.tap();DO[b.dataset.a](b.dataset.v,b)}else if(e.target===sheetEl&&sheet!=='scores'){sheet='';paint()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet){sheet='';paint()}if(e.key==='Enter'&&e.target.id==='cd')DO.find();if(e.key==='Enter'&&e.target.id==='name'){e.target.blur();if(mode==='join')DO.enter()}});
document.addEventListener('gesturestart',e=>e.preventDefault());
const fromLink=()=>{const c=location.hash.slice(1).toUpperCase();if(/^[A-Z]{4}$/.test(c)&&c!==Net.code){bots.forEach(clearTimeout);enter(c);return true}};
addEventListener('hashchange',fromLink);paint();fromLink();
if(location.hostname.endsWith('github.io'))navigator.serviceWorker?.register('sw.js').catch(()=>{});
