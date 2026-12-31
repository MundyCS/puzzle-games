// The rules of rummy, basic and 500. No page access in here.
// A game is one plain object. act(game, player, move) gives back the next game, or null if the move isn't allowed.
// Cards are 0 to 51 (spades, hearts, diamonds, clubs, ace to king). A second deck, for big games of 500, is 52 to 103.
const MAX=6,suit=i=>(i%52)/13|0,rank=i=>i%13+1;
function mix(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const seat=(s,id)=>s.ps.find(p=>p.id===id),live=s=>s.ps.filter(p=>!p.wait),is500=s=>s.opt.game==='500';
const fresh=()=>({g:'rummy',v:1,phase:'lobby',opt:{game:'basic'},ps:[],draw:[],pile:[],melds:[],turn:'',step:'draw',must:null,got:null,first:'',q:0,round:0,champ:'',ev:null,ids:[]});

// Puts cards in order if they make a group: {type, cards}, or null. An ace is low or high, never both.
function group(cards){
  if(cards.length<3)return null;
  if(cards.every(i=>rank(i)===rank(cards[0])))return{type:'set',cards:[...cards].sort((a,b)=>a-b)};
  if(!cards.every(i=>suit(i)===suit(cards[0])))return null;
  for(const high of[false,true]){
    const v=i=>high&&rank(i)===1?14:rank(i),c=[...cards].sort((a,b)=>v(a)-v(b));
    if(c.every((i,n)=>!n||v(i)===v(c[n-1])+1))return{type:'run',cards:c};
  }
  return null;
}
const ids=m=>m.cards.map(c=>c[0]);
function fits(m,cards){if(!cards.length)return null;const a=group(ids(m)),b=group([...ids(m),...cards]);return b&&a.type===b.type?b:null}
// Every group you could lay down from a hand. With two of the same card, the one named in `want` is used.
function groups(hand,want=-1){
  const out=[],h=[...hand].sort((a,b)=>(a===want)-(b===want)),by={};
  for(const i of h)(by[rank(i)]??=[]).push(i);
  for(const k in by)if(by[k].length>2){out.push(by[k]);if(by[k].length>3)for(const x of by[k])out.push(by[k].filter(i=>i!==x))}
  for(let s=0;s<4;s++){
    const at={};for(const i of h)if(suit(i)===s){at[rank(i)]=i;if(rank(i)===1)at[14]=i}
    for(let a=1;a<13;a++)for(let b=a;at[b]!==undefined&&b<=14;b++)if(b-a>1&&b-a<13)out.push(Array.from({length:b-a+1},(_,n)=>at[a+n]));
  }
  return out;
}
const usable=(s,i,hand)=>groups(hand,i).some(g=>g.includes(i))||s.melds.some(m=>fits(m,[i]));
const worth=(s,i)=>rank(i)===1?(is500(s)?15:1):Math.min(10,rank(i));
function inMeld(s,m,i){return rank(i)===1&&is500(s)&&group(ids(m)).type==='run'&&ids(m)[0]===i?1:worth(s,i)}
const laid=(s,id)=>s.melds.reduce((n,m)=>n+m.cards.reduce((k,[i,by])=>k+(by===id?inMeld(s,m,i):0),0),0);
const held=(s,p)=>p.hand.reduce((n,i)=>n+worth(s,i),0);

// How many cards come along when you take the discard at place `at` (0 is the bottom), or 0 if you can't.
function reach(s,p,at){
  const n=s.pile.length-at;if(at<0||n<1||s.phase!=='play'||s.turn!==p.id||s.step!=='draw')return 0;
  if(n===1)return 1;if(!is500(s))return 0;
  return usable(s,s.pile[at],[...p.hand,...s.pile.slice(at)])?n:0;
}
function pass(s){const a=live(s),i=a.findIndex(p=>p.id===s.turn);s.turn=a[(i+1)%a.length].id;s.step='draw';s.must=s.got=null}
function deal(s){
  if(s.champ){s.champ='';for(const p of s.ps)p.score=p.wins=0}
  for(const p of s.ps){p.wait=false;p.hand=[];p.gain=0}
  const n=s.ps.length,each=is500(s)?(n===2?13:7):n===2?10:n<5?7:6;
  s.draw=mix(Array.from({length:is500(s)&&n>4?104:52},(_,i)=>i));
  for(let k=0;k<each;k++)for(const p of s.ps)p.hand.push(s.draw.pop());
  s.pile=[s.draw.pop()];s.melds=[];s.phase='play';s.step='draw';s.must=s.got=null;s.round++;s.winner='';s.turned=0;
  const f=s.ps.findIndex(p=>p.id===s.first);s.first=s.turn=s.ps[(f+1)%n].id;s.ev={k:'deal'};
}
function finish(s,out){
  const a=live(s);s.phase='over';s.out=out;s.must=s.got=null;
  if(is500(s)){
    for(const p of a){p.gain=laid(s,p.id)-held(s,p);p.score+=p.gain}
    s.winner=[...a].sort((x,y)=>y.gain-x.gain)[0].id;
    const top=[...a].sort((x,y)=>y.score-x.score);if(top[0].score>=500&&top[0].score>top[1].score)s.champ=top[0].id;
  }else{const w=seat(s,out);for(const p of a)if(p!==w)w.gain+=held(s,p);w.score+=w.gain;s.winner=out}
  seat(s,s.winner).wins++;
}
const MOVES={
  join(s,id,a){
    const name=String(a.name||'').trim().slice(0,12);
    if(!name||seat(s,id)||s.ps.length>=MAX||s.ps.some(p=>p.name.toLowerCase()===name.toLowerCase()))return false;
    s.ps.push({id,name,hand:[],score:0,wins:0,gain:0,wait:s.phase!=='lobby',bot:!!a.bot});s.ev={k:'join',who:id};
  },
  opt(s,id,a){
    if(s.phase!=='lobby'||!['basic','500'].includes(a.v)||a.v===s.opt.game)return false;
    s.opt.game=a.v;s.champ='';for(const p of s.ps)p.score=p.wins=0;
  },
  start(s,id,a){if(s.phase==='play'||a.round!==s.round||s.ps.length<2)return false;deal(s)},
  lobby(s){if(s.phase!=='over')return false;s.phase='lobby';for(const p of s.ps){p.wait=false;p.hand=[]}s.melds=[];s.ev=null},
  draw(s,id){
    const p=seat(s,id);if(!p||s.phase!=='play'||s.turn!==id||s.step!=='draw')return false;
    if(!s.draw.length){if(is500(s)||s.pile.length<2)return false;if(++s.turned>2){s.ev={k:'end',who:id};return finish(s,[...live(s)].sort((x,y)=>held(s,x)-held(s,y))[0].id)}const t=s.pile.pop();s.draw=mix(s.pile);s.pile=[t]}
    p.hand.push(s.draw.pop());s.step='play';s.ev={k:'draw',who:id};
  },
  take(s,id,a){
    const p=seat(s,id),n=p?reach(s,p,a.at):0;if(!n||s.pile[a.at]!==a.card)return false;
    p.hand.push(...s.pile.splice(a.at));s.step='play';if(n>1)s.must=a.card;else s.got=a.card;
    s.ev={k:'take',who:id,n,card:a.card};
  },
  meld(s,id,a){
    const p=seat(s,id),c=[...new Set(a.cards)],g=group(c);
    if(!p||s.phase!=='play'||s.turn!==id||s.step!=='play'||!g||!c.every(i=>p.hand.includes(i))||s.must!==null&&!c.includes(s.must))return false;
    p.hand=p.hand.filter(i=>!c.includes(i));s.must=null;s.melds.push({id:'m'+s.q,cards:g.cards.map(i=>[i,id])});
    s.ev={k:'meld',who:id,cards:g.cards};if(!p.hand.length)finish(s,id);
  },
  lay(s,id,a){
    const p=seat(s,id),m=s.melds.find(m=>m.id===a.to),c=[...new Set(a.cards)];
    if(!p||!m||s.phase!=='play'||s.turn!==id||s.step!=='play'||!c.every(i=>p.hand.includes(i))||s.must!==null&&!c.includes(s.must))return false;
    const g=fits(m,c);if(!g)return false;
    const by=new Map(m.cards);p.hand=p.hand.filter(i=>!c.includes(i));s.must=null;m.cards=g.cards.map(i=>[i,by.get(i)??id]);
    s.ev={k:'lay',who:id,cards:c,to:m.id};if(!p.hand.length)finish(s,id);
  },
  discard(s,id,a){
    const p=seat(s,id);if(!p||s.phase!=='play'||s.turn!==id||s.step!=='play'||s.must!==null||!p.hand.includes(a.card)||s.got===a.card&&p.hand.length>1)return false;
    p.hand=p.hand.filter(i=>i!==a.card);s.pile.push(a.card);s.ev={k:'discard',who:id,card:a.card};
    if(p.hand.length)pass(s);else finish(s,id);
  },
  // In 500 the round is over when the deck is empty and the next player doesn't want a discard.
  end(s,id){if(s.phase!=='play'||s.turn!==id||s.step!=='draw'||!is500(s)||s.draw.length)return false;s.ev={k:'end',who:id};finish(s,'')},
  // The others can move things along when someone's phone has gone quiet.
  skip(s,id,a){
    if(s.phase!=='play'||a.q!==s.q||s.turn!==a.who||id===a.who||!seat(s,id))return false;
    const p=seat(s,a.who);s.ev={k:'skip',who:id,hit:a.who};
    if(s.step==='play'){s.pile.push(p.hand.pop());if(!p.hand.length)return finish(s,a.who)}
    else if(is500(s)&&!s.draw.length)return finish(s,'');
    pass(s);
  },
  leave(s,id,a){
    const who=a.who||id,p=seat(s,who);if(!p||!seat(s,id))return false;
    if(s.phase==='play'&&!p.wait){
      if(live(s).length<=2){s.phase='lobby';s.melds=[];for(const o of s.ps){o.wait=false;o.hand=[]}}
      else{if(s.turn===who)pass(s);s.draw.unshift(...p.hand)}
    }
    if(s.first===who)s.first='';
    s.ps=s.ps.filter(o=>o!==p);s.ev={k:'left',name:p.name};
    if(s.phase==='over'&&s.ps.length<2){s.phase='lobby';s.melds=[];for(const o of s.ps){o.wait=false;o.hand=[]}} // nobody left to deal to, so go back to inviting
  }
};
function act(game,id,a){
  if(!Object.hasOwn(MOVES,a.do))return null;
  const s=structuredClone(game);if(MOVES[a.do](s,id,a)===false)return null;
  s.q++;if(s.ev)s.ev.q=s.q;return s;
}
// What a computer player does next. A turn is several of these.
function think(s,id){
  const p=seat(s,id),val=c=>c.reduce((n,i)=>n+worth(s,i),0);
  if(s.step==='draw'){
    const t=s.pile.length-1;
    for(let at=t;at>=0&&at>t-(is500(s)?6:1);at--)if(reach(s,p,at)&&usable(s,s.pile[at],[...p.hand,...s.pile.slice(at)]))return{do:'take',at,card:s.pile[at]};
    if(s.draw.length||!is500(s)&&s.pile.length>1)return{do:'draw'};
    return is500(s)?{do:'end'}:{do:'take',at:t,card:s.pile[t]};
  }
  const g=groups(p.hand,s.must??-1).filter(c=>s.must===null||c.includes(s.must)).sort((a,b)=>val(b)-val(a))[0];
  if(g)return{do:'meld',cards:g};
  for(const i of s.must!==null?[s.must]:p.hand)for(const m of s.melds)if(fits(m,[i]))return{do:'lay',cards:[i],to:m.id};
  const hope=i=>p.hand.reduce((n,o)=>n+(o===i?0:rank(o)===rank(i)?7:suit(o)===suit(i)&&Math.abs(rank(o)-rank(i))<3?5:0),0);
  const can=p.hand.filter(i=>i!==s.got||p.hand.length===1);
  return{do:'discard',card:can.sort((a,b)=>worth(s,b)-hope(b)-worth(s,a)+hope(a))[0]};
}
if(typeof module!=='undefined')module.exports={act,fresh,group,groups,fits,think,live,seat,laid,held,reach,usable};
