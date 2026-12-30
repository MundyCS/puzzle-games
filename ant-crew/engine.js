// Ant Crew rules. A crew (tile) goes to a slot. Its ants take blocks of their own color that can be reached from outside the picture.
// Everything is decided at the tap, so a list of taps always replays the same way. The walking is only drawn afterwards.
if(typeof require!=='undefined'&&typeof picture==='undefined')Object.assign(globalThis,require('./pictures.js'));
const SLOTS=5;
const copy=S=>({g:S.g.slice(),o:S.o.slice(),cols:S.cols.map(c=>c.slice()),act:S.act.map(a=>({...a})),cap:S.cap,extra:S.extra,hand:S.hand});
const cleared=S=>S.g.every(c=>!c);
function begin(L,cols){const S={g:L.cell.slice(),o:new Uint8Array(L.w*L.h),cols:cols.map(c=>c.slice()),act:[],cap:SLOTS,extra:false,hand:false};
 for(let i=0;i<S.g.length;i++)if(!S.g[i]&&!S.o[i]&&L.edge[i])spread(L,S,i);return S}
function spread(L,S,i,found){const q=[i];S.o[i]=1;while(q.length){const j=q.pop();for(const k of L.nb[j]){if(S.g[k])found?.(k);else if(!S.o[k]){S.o[k]=1;q.push(k)}}}}
const reach=(L,S,i)=>S.g[i]&&(L.edge[i]||L.nb[i].some(k=>S.o[k]));
function work(L,S,log){
 const R={},seen=new Uint8Array(S.g.length),add=k=>{if(!seen[k]){seen[k]=1;(R[S.g[k]]??=[]).push(k)}};
 for(let i=0;i<S.g.length;i++)if(reach(L,S,i))add(i);
 for(let go=true;go;){go=false;for(const a of S.act){const r=R[a.c];if(!a.left||!r||!r.length)continue;
  let b=0;for(let k=1;k<r.length;k++)if(L.key[r[k]]<L.key[r[b]])b=k;const i=r[b];r[b]=r[r.length-1];r.pop();
  S.g[i]=0;a.left--;go=true;spread(L,S,i,add);log?.(a,i)}}
 S.act=S.act.filter(a=>a.left)}
function send(L,S,col,row=0,log){const t=S.cols[col]?.[row];if(!t||S.act.length>=S.cap)return null;S.cols[col].splice(row,1);S.act.push({id:t.id,c:t.c,left:t.n});work(L,S,log);return t}
const jammed=S=>S.act.length>=S.cap;
function solve(L,S0,max=2500){                // which column to tap next, tried most promising first
 const dead=new Set;let nodes=0;
 const go=S=>{if(cleared(S))return[];if(jammed(S)||++nodes>max)return null;const k=S.cols.map(c=>c.length).join()+'|'+S.act.map(a=>a.id+':'+a.left).sort().join();if(dead.has(k))return null;
  const opt=[];S.cols.forEach((c,i)=>{if(c.length){const s=copy(S),n=s.act.reduce((a,b)=>a+b.left,0)+c[0].n;send(L,s,i);const m=s.act.reduce((a,b)=>a+b.left,0);opt.push({i,s,q:s.act.length*100+m-(n-m)*.1})}});
  opt.sort((a,b)=>a.q-b.q);for(const o of opt){const p=go(o.s);if(p){p.unshift(o.i);return p}}dead.add(k);return null};
 return go(S0)}
function luck(L,cols,r){const S=begin(L,cols);while(!cleared(S)&&!jammed(S)){const c=[0,1,2].filter(i=>S.cols[i].length);if(!c.length)return 0;send(L,S,c[r()*c.length|0])}return cleared(S)?1:0}
function level(n){
 const L=picture(n),N=L.w*L.h;L.nb=Array.from({length:N},(_,i)=>{const x=i%L.w,y=i/L.w|0,o=[];if(x)o.push(i-1);if(x<L.w-1)o.push(i+1);if(y)o.push(i-L.w);if(y<L.h-1)o.push(i+L.w);return o});
 L.edge=L.cell.map((_,i)=>{const x=i%L.w,y=i/L.w|0;return!x||!y||x===L.w-1||y===L.h-1});L.key=L.cell.map((_,i)=>Math.hypot(i%L.w+.5-L.w/2,(L.h+4-(i/L.w|0)))+(i%7)*.01);
 L.hard=n>9&&n%5===0;
 const goal=n<6?1:n<15?.75:L.hard?.12:.45;let best=null,want=n<6?1:14;
 for(let t=0,made=0;;t++){                             // play a full game forward, then deal its crews into three stacks: that game is always there to be found
  const r=rng(n*50021+t*911),left={},tease=n<6?0:Math.min(.9,.15+made*.07),max=n<9?3:4;let id=0;
  const count={};for(const c of L.cell)if(c)count[c]=(count[c]||0)+1;
  const total=L.cell.filter(Boolean).length,unit=Math.max(6,Math.round(total/(n<4?14:n<9?20:n<26?34:L.hard?54:46)));
  for(const c in count){left[c]=[];let m=count[c];while(m>0){let k=Math.min(m,unit*(1+(r()*(t>14?1:2)|0)));if(m-k<unit*.4)k=m;left[c].push(k);m-=k}}
  let S=begin(L,[[],[],[]]);const seq=[];
  for(let ok=true;ok&&!cleared(S);){const opt=[];
   for(const c in left)if(left[c].length){const s=copy(S);s.cols[0]=[{id,c,n:left[c][0]}];if(!send(L,s,0))continue;const eaten=s.act.find(a=>a.id===id)?.left??0;if(eaten===left[c][0]&&!(s.act.length<max&&r()<tease))continue;if(s.act.length<=max||(s.act.length<SLOTS&&cleared(s)))opt.push({c,s})}
   if(!opt.length){ok=false;break}
   const run=seq.length&&seq[seq.length-1].c,alt=opt.filter(o=>o.c!==run),deep=Math.max(...opt.map(o=>o.s.act.length)),p=r()<tease?opt.filter(o=>o.s.act.length===deep):(alt.length&&r()<.8?alt:opt),o=p[r()*p.length|0];seq.push({id,c:o.c,n:left[o.c].shift()});id++;S=o.s;S.cols=[[],[],[]]}
  if(!cleared(S)){if(t>90&&best)break;if(t>400)throw Error('level '+n);continue}
  const cols=[[],[],[]],way=[];seq.forEach((q,k)=>{const s=cols.map(c=>c.length),lo=Math.min(...s),can=[0,1,2].filter(i=>s[i]<lo+(n<9?3:6)),i=k<3?k:can[r()*can.length|0];q.hide=n>5&&k>2&&r()<(L.hard?.34:.2);cols[i].push(q);way.push(i)});
  // how often does tapping without thinking still work? keep the deal closest to what this level should feel like
  let w=0;for(let k=0;k<12;k++)w+=luck(L,cols,r);const off=Math.abs(w/12-goal);if(!best||off<best.off)best={off,cols,way,w:w/12};if(++made>=want||off<.05)break}
 L.cols=best.cols;L.way=best.way;L.luck=best.w;L.total=L.cell.filter(Boolean).length;return L}
if(typeof module!=='undefined')module.exports={level,begin,send,solve,copy,cleared,jammed};
