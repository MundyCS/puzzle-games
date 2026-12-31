// The rules of euchre. No page access in here.
// A game is one plain object. act(game, player, move) gives back the next game, or null if the move isn't allowed.
// Cards are 0 to 51 (spades, hearts, diamonds, clubs, ace to king). Euchre uses 9 and up. Seats 0 and 2 play 1 and 3.
const suit=i=>i/13|0,rank=i=>i%13+1,MAX=4;
function mix(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const seat=(s,id)=>s.ps.find(p=>p.id===id),at=(s,id)=>s.ps.findIndex(p=>p.id===id);
const fresh=()=>({g:'euchre',v:1,phase:'lobby',opt:{stick:true},spot:[null,null,null,null],ps:[],turn:'',step:'',dealer:-1,up:null,turned:null,trump:null,maker:-1,alone:false,out:-1,trick:[],won:-1,tricks:[0,0],score:[0,0],round:0,champ:-1,q:0,ev:null,ids:[]});
const twin=t=>3-t; // spades and clubs, hearts and diamonds
const isRight=(i,t)=>rank(i)===11&&suit(i)===t,isLeft=(i,t)=>rank(i)===11&&suit(i)===twin(t);
const eff=(i,t)=>t!==null&&isLeft(i,t)?t:suit(i),high=i=>rank(i)===1?14:rank(i);
const power=(i,t,led)=>isRight(i,t)?200:isLeft(i,t)?199:suit(i)===t?100+high(i):suit(i)===led?high(i):0;
function best(s){const led=eff(s.trick[0][1],s.trump);return s.trick.reduce((a,b)=>power(b[1],s.trump,led)>power(a[1],s.trump,led)?b:a)[0]}
const lead=s=>s.won>=0||!s.trick.length;
function legal(s,p){
  if(s.phase!=='play'||s.step!=='play'||s.turn!==p.id)return[];
  if(lead(s))return p.hand;const led=eff(s.trick[0][1],s.trump),f=p.hand.filter(i=>eff(i,s.trump)===led);return f.length?f:p.hand;
}
const go=(s,i)=>{s.turn=s.ps[i].id},next=(s,i)=>{i=(i+1)%4;return i===s.out?(i+1)%4:i};
function deal(s){
  s.dealer=(s.dealer+1)%4;const d=mix(Array.from({length:52},(_,i)=>i).filter(i=>rank(i)===1||rank(i)>8));
  for(const p of s.ps)p.hand=d.splice(0,5);
  s.up=d[0];s.turned=null;s.trump=null;s.maker=-1;s.alone=false;s.out=-1;s.trick=[];s.won=-1;s.tricks=[0,0];s.phase='play';s.step='bid1';s.round++;go(s,(s.dealer+1)%4);s.ev={k:'deal'};
}
function begin(s){s.step='play';s.trick=[];s.won=-1;go(s,next(s,s.dealer))}
function call(s,i,t,alone){s.trump=t;s.maker=i;s.alone=!!alone;s.out=alone?(i+2)%4:-1}
function finish(s){
  const m=s.maker%2,n=s.tricks[m],win=n>2?m:1-m,pts=n<3?2:n<5?1:s.alone?4:2;
  s.score[win]+=pts;s.last={win,pts,n};s.phase='over';if(s.score[win]>=10)s.champ=win;
}
const BOT=['Juno','Otis','Mabel','Rex','Pip','Wanda'];
const free=s=>BOT.find(n=>!s.ps.some(p=>p.name===n));
const MOVES={
  join(s,id,a){
    const name=String(a.name||'').trim().slice(0,12);if(!name||seat(s,id)||s.ps.some(p=>!p.bot&&p.name.toLowerCase()===name.toLowerCase()))return false;
    if(s.phase==='lobby'){const i=[0,2,1,3].find(i=>!s.spot[i]);if(i===undefined)return false;s.spot[i]=id;s.ps.push({id,name,hand:[],bot:false})}
    else{const p=s.ps.find(p=>p.bot);if(!p)return false;if(s.turn===p.id)s.turn=id;p.id=id;p.name=name;p.bot=false}
    s.ev={k:'join',who:id};
  },
  sit(s,id,a){if(s.phase!=='lobby'||!(a.at in s.spot))return false;const i=s.spot.indexOf(id);if(i<0||i===a.at)return false;[s.spot[i],s.spot[a.at]]=[s.spot[a.at],id]},
  opt(s,id,a){if(s.phase!=='lobby'||a.v!=='stick')return false;s.opt.stick=!s.opt.stick},
  start(s,id,a){
    if(s.phase==='play'||a.round!==s.round||!s.ps.length)return false;
    if(s.phase==='lobby'){const old=s.ps;s.ps=[];for(let i=0;i<4;i++)s.ps.push(old.find(p=>p.id===s.spot[i])||{id:'c'+i,name:free({ps:[...old,...s.ps]}),hand:[],bot:true});s.dealer=Math.random()*4|0;s.score=[0,0];s.champ=-1}
    if(s.champ>=0){s.champ=-1;s.score=[0,0]}
    deal(s);
  },
  lobby(s){if(s.phase!=='over')return false;s.phase='lobby';s.spot=s.ps.map(p=>p.bot?null:p.id);s.ps=s.ps.filter(p=>!p.bot);for(const p of s.ps)p.hand=[];s.ev=null},
  // Take the turned card's suit as trump. The dealer picks the card up.
  order(s,id,a){
    if(s.phase!=='play'||s.step!=='bid1'||s.turn!==id)return false;const i=at(s,id);call(s,i,suit(s.up),a.alone);s.ev={k:'order',who:id,alone:s.alone};
    if(s.out===s.dealer)return begin(s);s.ps[s.dealer].hand.push(s.up);s.got=s.up;s.up=null;s.step='drop';go(s,s.dealer);
  },
  drop(s,id,a){const p=seat(s,id);if(s.step!=='drop'||s.turn!==id||!p.hand.includes(a.card))return false;p.hand=p.hand.filter(i=>i!==a.card);s.ev={k:'drop',who:id};begin(s)},
  name(s,id,a){if(s.phase!=='play'||s.step!=='bid2'||s.turn!==id||![0,1,2,3].includes(a.suit)||a.suit===s.turned)return false;call(s,at(s,id),a.suit,a.alone);s.ev={k:'name',who:id,alone:s.alone};begin(s)},
  pass(s,id){
    if(s.phase!=='play'||s.turn!==id||!/^bid/.test(s.step))return false;const i=at(s,id);s.ev={k:'pass',who:id};
    if(i!==s.dealer)return go(s,(i+1)%4);
    if(s.step==='bid1'){s.turned=suit(s.up);s.step='bid2';s.ev.down=true;return go(s,(i+1)%4)}
    if(s.opt.stick)return false;deal(s);s.ev={k:'deal',again:true};
  },
  play(s,id,a){
    const p=seat(s,id);if(!p||!legal(s,p).includes(a.card))return false;
    if(s.won>=0){s.trick=[];s.won=-1}
    const i=at(s,id);p.hand=p.hand.filter(c=>c!==a.card);s.trick.push([i,a.card]);s.ev={k:'play',who:id,card:a.card};
    if(s.trick.length<(s.alone?3:4))return go(s,next(s,i));
    s.won=best(s);s.tricks[s.won%2]++;s.ev.won=s.ps[s.won].id;go(s,s.won);
    if(s.tricks[0]+s.tricks[1]===5)finish(s);
  },
  // A person's phone makes the computer players' moves. The version check stops two phones from both doing it.
  bot(s,id,a){if(!seat(s,id)||a.q!==s.q||s.turn!==a.who||!seat(s,a.who)?.bot||!INNER.includes(a.m?.do))return false;return MOVES[a.m.do](s,a.who,a.m)},
  skip(s,id,a){if(!seat(s,id)||s.phase!=='play'||a.q!==s.q||s.turn!==a.who||id===a.who)return false;const m=think(s,a.who);return MOVES[m.do](s,a.who,m)},
  leave(s,id,a){
    const who=a.who||id,p=seat(s,who);if(!p||p.bot||!seat(s,id))return false;const name=p.name;
    if(s.phase==='lobby'){s.ps=s.ps.filter(o=>o!==p);s.spot=s.spot.map(x=>x===who?null:x)}
    else{const i=at(s,who);p.bot=true;p.name=free(s);p.id='c'+i+s.q;if(s.turn===who)s.turn=p.id}
    s.ev={k:'left',name,now:p.bot?p.name:''};
  }
};
const INNER=['order','drop','name','pass','play'];
function act(game,id,a){
  if(!Object.hasOwn(MOVES,a.do))return null;
  const s=structuredClone(game);if(MOVES[a.do](s,id,a)===false)return null;
  s.q++;if(s.ev)s.ev.q=s.q;return s;
}
/* What a computer player does. */
function rate(hand,t){
  let n=0;const c=[0,0,0,0];
  for(const i of hand){c[eff(i,t)]++;n+=isRight(i,t)?3.2:isLeft(i,t)?2.6:suit(i)===t?(rank(i)===1?2:rank(i)>11?1.600:1.200):rank(i)===1?1.100:rank(i)===13?.3:0}
  for(let k=0;k<4;k++)if(k!==t&&!c[k]&&c[t]>1)n+=.4;return n;
}
function junk(hand,t){
  const cost=i=>{const e=eff(i,t);if(e===t)return 50+power(i,t,t);return high(i)+(rank(i)===1?14:0)-(hand.filter(o=>eff(o,t)===e).length===1?4:0)};
  return[...hand].sort((a,b)=>cost(a)-cost(b))[0];
}
function think(s,id){
  const i=at(s,id),h=s.ps[i].hand;
  if(s.step==='drop')return{do:'drop',card:junk(h,s.trump)};
  if(s.step==='bid1'){
    const t=suit(s.up),mine=i===s.dealer,full=[...h,s.up],n=mine?rate(full.filter(c=>c!==junk(full,t)),t):rate(h,t)+((i+2)%4===s.dealer?.8:-(rate([s.up],t)*.6));
    return n>5.900?{do:'order',alone:n>9}:{do:'pass'};
  }
  if(s.step==='bid2'){
    const o=[0,1,2,3].filter(t=>t!==s.turned).map(t=>[rate(h,t),t]).sort((a,b)=>b[0]-a[0])[0];
    return o[0]>5.300||i===s.dealer&&s.opt.stick?{do:'name',suit:o[1],alone:o[0]>9}:{do:'pass'};
  }
  const t=s.trump,can=legal(s,s.ps[i]),mk=s.maker%2===i%2,val=c=>power(c,t,eff(c,t));
  const low=[...can].sort((a,b)=>val(a)-val(b)),hi=low.at(-1);
  if(lead(s)){
    const tr=low.filter(c=>eff(c,t)===t),off=low.filter(c=>eff(c,t)!==t);
    if(mk&&tr.length&&(val(hi)>=199||tr.length>2))return{do:'play',card:tr.at(-1)};
    const ace=off.find(c=>rank(c)===1);return{do:'play',card:ace??off.at(-1)??tr.at(-1)};
  }
  const led=eff(s.trick[0][1],t),b=best(s),top=power(s.trick.find(x=>x[0]===b)[1],t,led),win=can.filter(c=>power(c,t,led)>top).sort((x,y)=>power(x,t,led)-power(y,t,led)),end=s.trick.length===(s.alone?2:3);
  if(b%2===i%2&&(end||top>=14||!win.length))return{do:'play',card:low[0]};
  return{do:'play',card:win.length?(end||power(win[0],t,led)>100?win[0]:win.at(-1)):low[0]};
}
if(typeof module!=='undefined')module.exports={act,fresh,think,seat,legal,best,power,eff,MOVES};
