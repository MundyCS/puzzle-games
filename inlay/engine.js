// Jewel Box rules. A board cell holds a gem or is open; loose gems go to the tray, tray gems go to open cells of their color.
if(typeof require!=='undefined'&&typeof picture==='undefined')Object.assign(globalThis,require('./pictures.js'));
const ROW=12;
function near(L,i){const o=[],x=i%L.w,y=i/L.w|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&x+a>=0&&x+a<L.w&&y+b>=0&&y+b<L.h)o.push(i+a+b*L.w);return o}
function flood(L,i,pass,take,max){           // nearest first, 8 directions
 const seen=new Uint8Array(L.w*L.h),q=[i],o=[];seen[i]=1;
 for(let k=0;k<q.length&&o.length<max;k++){const j=q[k];if(take(j))o.push(j);for(const m of L.nb[j])if(!seen[m]&&pass(m)){seen[m]=1;q.push(m)}}return o}
const sum=t=>{let n=0;for(const k in t)n+=t[k];return n};
const loose=(L,g,i)=>g[i]&&g[i]!==L.cell[i];
function pickSet(L,S,i){const g=S.g,c=g[i];if(!loose(L,g,i))return[];const f=j=>g[j]===c&&L.cell[j]!==c;return flood(L,i,f,f,S.cap-sum(S.t))}
function placeSet(L,S,i){const g=S.g,c=L.cell[i];if(g[i]||!S.t[c])return[];return flood(L,i,j=>L.cell[j]===c&&(!g[j]||g[j]===c),j=>!g[j],S.t[c])}
function pick(L,S,i){const a=pickSet(L,S,i),c=S.g[i];if(a.length){S.t[c]=(S.t[c]||0)+a.length;for(const j of a)S.g[j]=0}return a}
function place(L,S,i){const a=placeSet(L,S,i),c=L.cell[i];if(a.length){S.t[c]-=a.length;if(!S.t[c])delete S.t[c];for(const j of a)S.g[j]=c}return a}
const copy=S=>({g:S.g.slice(),t:{...S.t},cap:S.cap});
const won=(L,S)=>S.g.every((c,i)=>c===L.cell[i]);
const canPlace=(L,S)=>S.g.findIndex((c,i)=>!c&&S.t[L.cell[i]]);
// Board to board: gems of the cluster at i go straight to open spots of their color around j, without using the tray.
function cluster(L,S,i){const g=S.g,c=g[i],f=j=>g[j]===c&&L.cell[j]!==c;return loose(L,g,i)?flood(L,i,f,f,1e9):[]}
function move(L,S,i,j){const g=S.g,c=g[i];if(!loose(L,g,i)||g[j]||L.cell[j]!==c)return null;
 const to=flood(L,j,k=>L.cell[k]===c&&(!g[k]||g[k]===c),k=>!g[k],1e9),from=cluster(L,S,i),n=Math.min(to.length,from.length);to.length=from.length=n;for(const k of from)g[k]=0;for(const k of to)g[k]=c;return{from,to}}
function direct(L,S){const open={};S.g.forEach((c,i)=>{if(!c)open[L.cell[i]]=i});const i=S.g.findIndex((c,i)=>loose(L,S.g,i)&&open[c]!==undefined);return i<0?null:[i,open[S.g[i]]]}
const stuck=(L,S)=>sum(S.t)>=S.cap&&canPlace(L,S)<0&&!direct(L,S);
function placeAll(L,S){for(let i=0;i<S.g.length;i++){const c=L.cell[i];if(!S.g[i]&&S.t[c]){S.g[i]=c;if(!--S.t[c])delete S.t[c]}}}
// Beam search. Returns the list of cells to pick up, in order, or null. Matching tray gems are always set as soon as they can be.
function solve(L,S0,width=5,limit=4000){
 const N=L.w*L.h,s=copy(S0),end=Date.now()+limit;placeAll(L,s);let beam=[{s,path:null,sc:0}];
 for(let step=0;step<400;step++){
  const next=[];
  for(const B of beam){
   const g=B.s.g,T=sum(B.s.t),free=B.s.cap-T;
   if(!T&&won(L,B.s)){const o=[];for(let p=B.path;p;p=p[1])o.unshift(p[0]);return o}
   if(!free)continue;
   const open={};for(let i=0;i<N;i++)if(!g[i])open[L.cell[i]]=(open[L.cell[i]]||0)+1;
   const seen=new Uint8Array(N);
   for(let i=0;i<N;i++)if(!seen[i]&&loose(L,g,i)){
    const c=g[i],f=j=>g[j]===c&&L.cell[j]!==c,all=flood(L,i,f,f,1e9);for(const j of all)seen[j]=1;
    let tries=[i];
    if(all.length>free){const want=all.filter(j=>B.s.t[L.cell[j]]);tries=[i,all[all.length-1],all[all.length>>1],...(want.length?[want[0],want[want.length>>1]]:[])]}
    for(const j of tries){
     const set=all.length>free?flood(L,j,f,f,free):all,op={...open},t={...B.s.t};t[c]=(t[c]||0)+set.length;
     for(const k of set)op[L.cell[k]]=(op[L.cell[k]]||0)+1;
     let put=0,left=0;for(const k in t){const m=Math.min(t[k],op[k]||0);put+=m;left+=t[k]-m}
     if(left>=B.s.cap&&put===0)continue;
     next.push({B,j,sc:B.sc+put+set.length*.15,rank:B.sc+put*1.0-left*.9-left*left/B.s.cap*.6})}}}
  if(!next.length)return null;
  next.sort((a,b)=>b.rank-a.rank);const out=[],keys=new Set;
  for(const c of next){if(out.length>=width)break;const k=c.rank.toFixed(3)+c.sc;if(keys.has(k))continue;keys.add(k);
   const s=copy(c.B.s);pick(L,s,c.j);placeAll(L,s);out.push({s,path:[c.j,c.B.path],sc:c.sc})}
  beam=out;if(Date.now()>end)return null}
 return null}
function scramble(L,r,big){                   // clusters of one color, laid where they do not belong
 const N=L.w*L.h,cnt={};for(const c of L.cell)cnt[c]=(cnt[c]||0)+1;
 let bag=[];for(const c in cnt){let n=cnt[c];while(n>0){let k=Math.min(n,3+(r()*big|0));if(n-k<3)k=n;bag.push([c,k]);n-=k}}
 shuffle(bag,r);const g=new Array(N).fill(0),dist=(a,b)=>Math.hypot(a%L.w-b%L.w,(a/L.w|0)-(b/L.w|0));let rest=[];
 while(bag.length){
  let s=-1,best=-1;for(let i=0;i<N;i++)if(!g[i]){let q=r()*.9;for(const j of L.nb[i])if(g[j])q++;q+=(8-L.nb[i].length);if(q>best){best=q;s=i}}
  if(s<0)break;
  const adj=new Set(L.nb[s].map(j=>g[j]));let k=bag.findIndex(b=>b[0]!==L.cell[s]&&!adj.has(b[0]));if(k<0)k=bag.findIndex(b=>b[0]!==L.cell[s]);
  if(k<0){rest=bag;break}
  const[c,m]=bag.splice(k,1)[0],got=flood(L,s,j=>!g[j]&&L.cell[j]!==c&&dist(j,s)<9,()=>true,m);for(const j of got)g[j]=c;if(got.length<m)bag.push([c,m-got.length])}
 const pile=[];for(const[c,m]of rest)for(let i=0;i<m;i++)pile.push(c);for(let i=0;i<N;i++)if(!g[i])g[i]=pile.pop();
 for(let i=0;i<N;i++)if(g[i]===L.cell[i]){const o=r()*N|0;for(let k=0;k<N;k++){const j=(o+k)%N;if(g[j]!==L.cell[i]&&L.cell[j]!==g[i]&&g[j]!==L.cell[j]){[g[i],g[j]]=[g[j],g[i]];break}}}
 return g}
function level(n){
 const L=picture(n);L.nb=Array.from({length:L.w*L.h},(_,i)=>near(L,i));
 const N=L.w*L.h,r=rng(n*104729+7),big=n<4?10:n<9?13:n<26?17:n%5===0?30:22;
 L.gems=scramble(L,r,big);
 let k=2;while(k<6&&!solve(L,{g:L.gems,t:{},cap:k*ROW},3,900))k++;
 L.min=k;L.hard=n>9&&n%5===0;L.rows=Math.max(k,L.hard?2:n<15?4:3);return L}
if(typeof module!=='undefined')module.exports={level,solve,pick,place,placeAll,copy,won,stuck,sum,canPlace,move,direct};
