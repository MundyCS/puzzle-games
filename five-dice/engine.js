// The rules of five dice: thirteen boxes, three rolls a turn. Seats and turns are in ../dice/table.js.
const BOXES=['1','2','3','4','5','6','k3','k4','fh','ss','ls','k5','ch'];
const fresh=()=>({g:'five-dice',v:1,phase:'lobby',ps:[],dice:[1,2,3,4,5],kept:[],rolls:0,turn:'',first:'',q:0,round:0,winner:'',ev:null,ids:[]});
const newcomer=()=>({card:{},extra:0});
const begin=s=>{s.rolls=0;s.kept=[]};
const sum=a=>a.reduce((n,v)=>n+v,0),open=p=>BOXES.filter(b=>!(b in p.card));
const upper=p=>sum(['1','2','3','4','5','6'].map(b=>p.card[b]||0)),bonus=p=>upper(p)>62?35:0;
const total=p=>sum(Object.values(p.card))+bonus(p)+p.extra*100;
const five=d=>d.every(v=>v===d[0]);
// Five of a kind again, once that box is used: it can stand in for anything, but its own number comes first.
const wild=(p,d)=>five(d)&&'k5'in p.card;
function may(p,d,b){if(b in p.card)return false;if(!wild(p,d))return true;const own=String(d[0]);if(!(own in p.card))return b===own;return+b?!open(p).some(o=>!+o):true}
function points(p,d,b){
  const c=counts(d),top=Math.max(...c),joker=wild(p,d);if(+b)return c[b]*b;
  const run=n=>{for(let a=1;a+n<8;a++)if(Array.from({length:n},(_,i)=>c[a+i]).every(Boolean))return true;return false};
  return{k3:top>2?sum(d):0,k4:top>3?sum(d):0,fh:joker||c.includes(3)&&c.includes(2)?25:0,ss:joker||run(4)?30:0,ls:joker||run(5)?40:0,k5:top>4?50:0,ch:sum(d)}[b];
}
// The turn passes to the next person who still has a box to fill.
function pass(s){begin(s);const n=after(s).find(p=>open(p).length);if(n)s.turn=n.id;else{s.phase='over';const w=live(s).sort((a,b)=>total(b)-total(a))[0];s.winner=w.id;w.wins++}}
const gone=(s,who)=>{if(s.turn===who){pass(s);if(s.turn===who)s.phase='lobby'}};
function roll(s,id,kept,r){const which=[0,1,2,3,4].filter(i=>!s.rolls||!kept.includes(i));which.forEach((i,n)=>s.dice[i]=r[n]);s.kept=s.rolls?[...kept]:[];s.rolls++;s.ev={k:'roll',who:id,which}}
function fill(s,id,b){const p=seat(s,id),n=points(p,s.dice,b),more=five(s.dice)&&p.card.k5===50,had=bonus(p);if(more)p.extra++;p.card[b]=n;s.ev={k:'score',who:id,box:b,n:n+(more?100:0),top:bonus(p)>had};pass(s)}
const mine=(s,id)=>s.phase==='play'&&s.turn===id&&seat(s,id);
const MOVES={...RULES,
  roll(s,id,a){const k=s.rolls?[...new Set(a.keep)]:[];if(!mine(s,id)||s.rolls>2||k.some(i=>!(i>=0&&i<5))||k.length>4||!fair(a.r,5-k.length))return false;roll(s,id,k,a.r)},
  score(s,id,a){const p=mine(s,id);if(!p||!s.rolls||!BOXES.includes(a.box)||!may(p,s.dice,a.box))return false;fill(s,id,a.box)},
  // When someone's phone has gone quiet, the computer finishes their turn, so they keep a full card.
  skip(s,id,a){
    if(s.phase!=='play'||a.q!==s.q||s.turn!==a.who||id===a.who||!seat(s,id))return false;
    const r=Array.isArray(a.r)?a.r:[];for(let n=0;n<3;n++){const m=think(s,a.who);if(m.do==='score')break;const x=(r[n]||toss(5)).slice(0,5-m.keep.length);if(!fair(x,5-m.keep.length))return false;roll(s,a.who,m.keep,x)}
    const m=think(s,a.who,true),b=m.box;fill(s,a.who,b);s.ev={k:'skip',who:id,hit:a.who,box:b,n:seat(s,a.who).card[b]};
  }
};
// The computer works out, for every set of dice it could keep, how many points that is worth on average.
const PAR={1:2.1,2:5.3,3:8.6,4:12.2,5:15.7,6:19.2,k3:21.7,k4:13.1,fh:22.6,ss:29.5,ls:32.7,k5:16.9,ch:22};
function best(p,d){let o=null;for(const b of BOXES)if(may(p,d,b)){const n=points(p,d,b),v=n-PAR[b]+(+b?(counts(d)[b]-3)*b*.35:0);if(!o||v>o.v)o={b,v}}return o}
function think(s,id,last){
  const p=seat(s,id);if(!s.rolls)return{do:'roll',keep:[],r:toss(5)};
  const key=d=>[...d].sort().join('');let V=new Map();const now=d=>{const k=key(d);if(!V.has(k))V.set(k,best(p,d).v);return V.get(k)};
  let value=now;
  for(let left=3-s.rolls;left>0&&!last;left--){
    const E=new Map(),next=value,ev=d=>{if(d.length===5)return next(d);const k=key(d);if(!E.has(k)){let n=0;for(let v=1;v<7;v++)n+=ev([...d,v]);E.set(k,n/6)}return E.get(k)};
    const keep=d=>{let o=null;for(let m=0;m<32;m++){const k=[0,1,2,3,4].filter(i=>m>>i&1),v=ev(k.map(i=>d[i]));if(!o||v>o.v+1e-9||Math.abs(v-o.v)<1e-9&&k.length>o.k.length)o={k,v}}return o};
    if(left===1){const o=keep(s.dice);if(o.k.length<5)return{do:'roll',keep:o.k,r:toss(5-o.k.length)};break}
    const W=new Map();value=d=>{const k=key(d);if(!W.has(k))W.set(k,keep([...k].map(Number)).v);return W.get(k)};
  }
  return{do:'score',box:best(p,s.dice).b};
}
if(typeof module!=='undefined')module.exports={act,fresh,think,live,seat,points,may,total,bonus,upper,open,BOXES};
