// What both dice games' rules share: seats, joining, leaving and whose turn it is. No page access in here.
// act(game, player, move) gives back the next game, or null if the move isn't allowed. A roll brings its own numbers,
// so if two phones move at once and the move has to be tried again, it is still the same roll.
const MAX=6;
function mix(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const seat=(s,id)=>s.ps.find(p=>p.id===id),live=s=>s.ps.filter(p=>!p.wait);
const toss=n=>Array.from({length:n},()=>1+Math.random()*6|0),fair=(r,n)=>Array.isArray(r)&&r.length===n&&r.every(v=>Number.isInteger(v)&&v>0&&v<7);
const counts=d=>{const c=[0,0,0,0,0,0,0];for(const v of d)c[v]++;return c};
const after=s=>{const a=live(s),i=a.findIndex(p=>p.id===s.turn);return[...a.slice(i+1),...a.slice(0,i+1)]}; // everyone in turn order, the current player last
const RULES={
  join(s,id,a){
    const name=String(a.name||'').trim().slice(0,12);
    if(!name||seat(s,id)||s.ps.length>=MAX||s.ps.some(p=>p.name.toLowerCase()===name.toLowerCase()))return false;
    s.ps.push({id,name,wins:0,wait:s.phase!=='lobby',bot:!!a.bot,...newcomer()});s.ev={k:'join',who:id};
  },
  start(s,id,a){
    if(s.phase==='play'||a.round!==s.round||!s.ps.length)return false;
    for(const p of s.ps)Object.assign(p,newcomer(),{wait:false});
    const f=s.ps.findIndex(p=>p.id===s.first);s.first=s.turn=s.ps[(f+1)%s.ps.length].id;s.phase='play';s.round++;s.winner='';begin(s);s.ev={k:'deal'};
  },
  lobby(s){if(s.phase!=='over')return false;s.phase='lobby';for(const p of s.ps)p.wait=false;s.ev=null},
  leave(s,id,a){
    const who=a.who||id,p=seat(s,who);if(!p||!seat(s,id))return false;
    const playing=s.phase==='play'&&!p.wait;
    if(playing&&live(s).length<2)s.phase='lobby';else if(playing)gone(s,who);
    if(s.first===who)s.first='';s.ps=s.ps.filter(o=>o!==p);s.ev={k:'left',name:p.name};
    if(s.phase==='lobby'||s.phase==='over'&&s.ps.length<2){s.phase='lobby';for(const o of s.ps)o.wait=false}
  }
};
function act(game,id,a){
  if(!Object.hasOwn(MOVES,a.do))return null;
  const s=structuredClone(game);if(MOVES[a.do](s,id,a)===false)return null;
  s.q++;if(s.ev)s.ev.q=s.q;return s;
}
