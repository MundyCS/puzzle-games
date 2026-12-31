// The rules of Last Card. No page access in here.
// A game is one plain object. act(game, player, move) gives back the next game, or null if the move isn't allowed.
const NAMES={o:'orange',t:'teal',v:'violet',y:'gold'},COLS='otvy',MAX=6;
const isWild=i=>i>=100;
// 108 cards: per color one 0, two of 1 to 9, two each of skip (s), reverse (r), draw two (d). Then four wild (w), four wild draw four (W).
function info(i){
  if(i>=100)return{c:'',k:i<104?'w':'W'};
  const k=i%25;return{c:COLS[i/25|0],k:k===0?'0':k<19?String((k-1)%9+1):k<21?'s':k<23?'r':'d'};
}
const points=i=>{const k=info(i).k;return/\d/.test(k)?+k:isWild(i)?50:20};
const plus=i=>({d:2,W:4})[info(i).k]||0;
function mix(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const seat=(s,id)=>s.ps.find(p=>p.id===id);
const live=s=>s.ps.filter(p=>!p.wait);
const topCard=s=>s.pile.at(-1);
const fresh=()=>({v:1,phase:'lobby',opt:{stack:false,until:false},ps:[],draw:[],pile:[],col:'',turn:'',dir:1,pend:0,drawn:null,risk:'',first:'',q:0,round:0,ev:null,ids:[]});

function canPlay(s,p,i){
  if(s.phase!=='play'||s.turn!==p.id||!p.hand.includes(i))return false;
  if(s.drawn!==null&&i!==s.drawn)return false;
  const c=info(i),t=info(topCard(s));
  if(s.pend)return s.opt.stack&&c.k===t.k;
  if(c.k==='w')return true;
  if(c.k==='W')return!p.hand.some(h=>info(h).c===s.col);
  return c.c===s.col||c.k===t.k;
}
function after(s,id,n){const a=live(s),i=a.findIndex(p=>p.id===id);return a[(((i+n*s.dir)%a.length)+a.length)%a.length].id}
function pass(s,n=1){s.turn=after(s,s.turn,n);s.drawn=null}
function take(s,p,n){
  let got=0;
  for(;got<n;got++){
    if(!s.draw.length){const t=s.pile.pop();s.draw=mix(s.pile);s.pile=[t];if(!s.draw.length)break}
    p.hand.push(s.draw.pop());
  }
  return got;
}
function deal(s){
  for(const p of s.ps){p.wait=false;p.hand=[];p.called=false}
  s.draw=mix(Array.from({length:108},(_,i)=>i));
  for(let n=0;n<7;n++)for(const p of s.ps)p.hand.push(s.draw.pop());
  let i=s.draw.length-1;while(!/\d/.test(info(s.draw[i]).k))i--;
  s.pile=s.draw.splice(i,1);s.col=info(s.pile[0]).c;
  s.phase='play';s.dir=1;s.pend=0;s.drawn=null;s.risk='';s.round++;
  const f=s.ps.findIndex(p=>p.id===s.first);s.first=s.turn=s.ps[(f+1)%s.ps.length].id;
  s.ev={k:'deal'};
}
function finish(s,p){
  p.won=0;for(const o of live(s))if(o!==p)p.won+=o.hand.reduce((n,i)=>n+points(i),0);
  p.score+=p.won;p.wins++;s.phase='over';s.winner=p.id;s.risk='';s.pend=0;s.drawn=null;
}
const MOVES={
  join(s,id,a){
    const name=String(a.name||'').trim().slice(0,12);
    if(!name||seat(s,id)||s.ps.length>=MAX||s.ps.some(p=>p.name.toLowerCase()===name.toLowerCase()))return false;
    s.ps.push({id,name,hand:[],score:0,wins:0,called:false,wait:s.phase!=='lobby',bot:!!a.bot});s.ev={k:'join',who:id};
  },
  opt(s,id,a){if(s.phase!=='lobby'||!(a.o in s.opt))return false;s.opt[a.o]=!!a.on},
  start(s,id,a){if(s.phase==='play'||a.round!==s.round||s.ps.length<2)return false;deal(s)},
  lobby(s){if(s.phase!=='over')return false;s.phase='lobby';for(const p of s.ps){p.wait=false;p.hand=[]}s.ev=null},
  play(s,id,a){
    const p=seat(s,id),i=a.card;if(!p||!canPlay(s,p,i))return false;
    if(isWild(i)&&!NAMES[a.col])return false;
    const c=info(i),n=plus(i),two=live(s).length===2;
    p.hand=p.hand.filter(h=>h!==i);s.pile.push(i);s.col=c.c||a.col;s.risk='';
    const ev=s.ev={k:'play',who:id,card:i,col:s.col},hit=()=>after(s,id,1);
    if(c.k==='r')s.dir*=-1;
    if(!p.hand.length){
      if(n){ev.hit=hit();ev.n=take(s,seat(s,ev.hit),s.pend+n)}
      return finish(s,p);
    }
    if(p.hand.length===1&&!p.called)s.risk=id;
    if(n&&s.opt.stack){s.pend+=n;pass(s);ev.pend=s.pend}
    else if(n){ev.hit=hit();ev.n=take(s,seat(s,ev.hit),n);pass(s,2)}
    else if(c.k==='s'||c.k==='r'&&two){ev.hit=hit();pass(s,2)}
    else pass(s);
  },
  draw(s,id){
    const p=seat(s,id);if(!p||s.phase!=='play'||s.turn!==id||s.drawn!==null)return false;
    s.risk='';
    if(s.pend){s.ev={k:'draw',who:id,n:take(s,p,s.pend),forced:true};s.pend=0;return pass(s)}
    let n=0,i;
    do{if(!take(s,p,1))break;n++;i=p.hand.at(-1);if(canPlay(s,p,i)){s.drawn=i;break}}while(s.opt.until);
    s.ev={k:'draw',who:id,n};if(s.drawn===null)pass(s);
  },
  keep(s,id){if(s.phase!=='play'||s.turn!==id||s.drawn===null)return false;s.ev={k:'keep',who:id};pass(s)},
  call(s,id){
    const p=seat(s,id);if(!p||p.called||s.phase!=='play')return false;
    if(!(s.risk===id||s.turn===id&&p.hand.length===2))return false;
    p.called=true;if(s.risk===id)s.risk='';s.ev={k:'call',who:id};
  },
  catch(s,id,a){
    if(s.phase!=='play'||!s.risk||s.risk!==a.who||id===a.who||!seat(s,id)||seat(s,id).wait)return false;
    s.ev={k:'catch',who:id,hit:a.who,n:take(s,seat(s,a.who),2)};s.risk='';
  },
  // The others can move things along when someone's phone has gone quiet.
  skip(s,id,a){
    if(s.phase!=='play'||a.q!==s.q||s.turn!==a.who||id===a.who||!seat(s,id))return false;
    let n=0;if(s.drawn===null)n=take(s,seat(s,a.who),s.pend||1);
    s.pend=0;s.risk='';s.ev={k:'skip',who:id,hit:a.who,n};pass(s);
  },
  leave(s,id,a){
    const who=a.who||id,p=seat(s,who);if(!p||!seat(s,id))return false;
    if(s.phase==='play'&&!p.wait){
      if(live(s).length<=2){s.phase='lobby';for(const o of s.ps){o.wait=false;o.hand=[]}}
      else{if(s.turn===who)pass(s);s.draw.unshift(...p.hand);if(s.risk===who)s.risk=''}
    }
    if(s.first===who)s.first='';
    s.ps=s.ps.filter(o=>o!==p);s.ev={k:'left',name:p.name};
    if(s.phase==='over'&&s.ps.length<2){s.phase='lobby';for(const o of s.ps){o.wait=false;o.hand=[]}} // nobody left to deal to, so go back to inviting
  }
};
function act(game,id,a){
  if(!Object.hasOwn(MOVES,a.do))return null;
  const s=structuredClone(game);
  if(MOVES[a.do](s,id,a)===false)return null;
  for(const p of s.ps)if(p.hand.length>2||p.hand.length===2&&s.turn!==p.id)p.called=false;
  s.q++;if(s.ev)s.ev.q=s.q;return s;
}
// What a computer player does on its turn.
function think(s,id){
  const p=seat(s,id);
  if(p.hand.length===2&&!p.called&&p.hand.some(i=>canPlay(s,p,i))&&Math.random()<.45)return{do:'call'};
  const can=p.hand.filter(i=>canPlay(s,p,i));
  if(!can.length)return{do:s.drawn!==null?'keep':'draw'};
  const n={};for(const i of p.hand){const c=info(i).c;if(c)n[c]=(n[c]||0)+1}
  const close=live(s).some(o=>o!==p&&o.hand.length<3),worth=i=>isWild(i)?(close?30:-30):points(i)*(close?2:1)+(n[info(i).c]||0)*3;
  const card=can.sort((a,b)=>worth(b)-worth(a))[0];
  return{do:'play',card,col:Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||COLS[Math.random()*4|0]};
}
if(typeof module!=='undefined')module.exports={act,fresh,info,canPlay,think,live,seat,points,take};
