// The rules of 10,000 with six dice. Seats and turns are in ../dice/table.js.
const GOAL=10000,MINS=[0,500,1000];
const fresh=()=>({g:'ten-thousand',v:1,phase:'lobby',opt:{min:500},ps:[],dice:[1,2,3,4,5,6].map(v=>({v,k:0})),step:'roll',pot:0,turn:'',first:'',hit:'',final:[],q:0,round:0,winner:'',ev:null,ids:[]});
const newcomer=()=>({score:0,turns:0,best:0});
const begin=s=>{s.step='roll';s.pot=0;s.hit='';s.final=[]};
// What a set of dice is worth, or 0 unless every one of them counts.
function worth(d){
  if(!d.length)return 0;const c=counts(d);if(d.length===6&&c.slice(1).every(n=>n===1))return 1500;
  let n=0;for(let v=1;v<7;v++){const k=c[v];if(k>2)n+=(v===1?1000:v*100)*2**(k-3);else if(v===1)n+=k*100;else if(v===5)n+=k*50;else if(k){n=-1;break}}
  const pairs=d.length===6&&c.every(k=>k%2===0);return Math.max(0,n,pairs?1500:0);
}
const loose=s=>[0,1,2,3,4,5].filter(i=>!s.dice[i].k);
// The dice that can be part of something that scores.
function useful(s){const a=loose(s),c=counts(a.map(i=>s.dice[i].v));if(a.length===6&&(c.slice(1).every(n=>n===1)||c.every(k=>k%2===0)))return a;return a.filter(i=>{const v=s.dice[i].v;return v===1||v===5||c[v]>2})}
const need=(s,p)=>p.score?0:s.opt.min;
function pass(s){
  s.step='roll';s.pot=0;seat(s,s.turn).turns++;
  if(s.hit){const n=s.final.shift();if(n){s.turn=n;return}s.phase='over';const w=[...live(s)].sort((a,b)=>b.score-a.score||(b.id===s.hit)-(a.id===s.hit))[0];s.winner=w.id;w.wins++;return}
  s.turn=after(s)[0].id;
}
const gone=(s,who)=>{s.final=s.final.filter(i=>i!==who);if(s.turn===who)pass(s);if(s.phase==='over'&&s.winner===who){const w=live(s).filter(p=>p.id!==who).sort((a,b)=>b.score-a.score)[0];s.winner=w.id;w.wins++}};
function aside(s,keep){const k=[...new Set(keep)];if(s.step!=='pick'||k.some(i=>!(i in s.dice)||s.dice[i].k))return 0;return worth(k.map(i=>s.dice[i].v))}
const mine=(s,id)=>s.phase==='play'&&s.turn===id&&seat(s,id);
const MOVES={...RULES,
  opt(s,id,a){const v=+a.v;if(s.phase!=='lobby'||!MINS.includes(v)||v===s.opt.min)return false;s.opt.min=v},
  roll(s,id,a){
    if(!mine(s,id))return false;let hot=false;
    if(s.step==='roll')for(const d of s.dice)d.k=0;
    else{const n=aside(s,a.keep||[]);if(!n)return false;s.pot+=n;for(const i of a.keep)s.dice[i].k=1;if(!loose(s).length){hot=true;for(const d of s.dice)d.k=0}}
    const which=loose(s);if(!Array.isArray(a.r)||!fair(a.r.slice(0,which.length),which.length))return false;which.forEach((i,n)=>s.dice[i].v=a.r[n]);
    s.step='pick';s.ev={k:'roll',who:id,which,hot};if(!useful(s).length){s.ev.bust=true;s.ev.lost=s.pot;pass(s)}
  },
  bank(s,id,a){
    const p=mine(s,id),n=p?aside(s,a.keep||[]):0,t=s.pot+n;if(!n||t<need(s,p))return false;
    for(const i of a.keep)s.dice[i].k=1;p.score+=t;p.best=Math.max(p.best,t);s.ev={k:'bank',who:id,n:t};
    if(p.score>=GOAL&&!s.hit){s.hit=id;s.final=after(s).filter(o=>o!==p).map(o=>o.id);s.ev.hit=true}pass(s);
  },
  skip(s,id,a){if(s.phase!=='play'||a.q!==s.q||s.turn!==a.who||id===a.who||!seat(s,id))return false;s.ev={k:'skip',who:id,hit:a.who};pass(s)}
};
const BUST=[0,.667,.444,.278,.157,.077,.031],GAIN=[0,50,85,130,190,270,390]; // by how many dice are rolled
function think(s,id){
  const p=seat(s,id);if(s.step==='roll')return{do:'roll',keep:[],r:toss(6)};
  const a=loose(s),lead=Math.max(0,...live(s).filter(o=>o!==p).map(o=>o.score));let o=null;
  for(let m=1;m<1<<a.length;m++){
    const k=a.filter((_,i)=>m>>i&1),n=worth(k.map(i=>s.dice[i].v));if(!n)continue;
    const t=s.pot+n,left=a.length-k.length||6,go=(1-BUST[left])*(t+GAIN[left]),can=t>=need(s,p),must=!can||s.hit&&p.score+t<=lead,v=must?go:Math.max(t,go);
    if(!o||v>o.v)o={k,v,left,roll:must||!(s.hit||p.score+t>=GOAL)&&go>t};
  }
  return o.roll?{do:'roll',keep:o.k,r:toss(o.left)}:{do:'bank',keep:o.k};
}
if(typeof module!=='undefined')module.exports={act,fresh,think,live,seat,worth,useful,GOAL};
