// Mahjong rules and layouts. No page access in here.
// A place is [x, y, z] in half tiles: a tile covers x to x+2 and y to y+2, and z is its layer.
const block=(z,x,y,c,r)=>{const o=[];for(let j=0;j<r;j++)for(let i=0;i<c;i++)o.push([x+i*2,y+j*2,z]);return o};
const rows=(z,y,w,mid=8)=>w.flatMap((n,j)=>block(z,mid-n,y+j*2,n,1)); // centred rows of n tiles
const hole=(a,x,y,c,r)=>a.filter(p=>!(p[0]>=x&&p[0]<x+c*2&&p[1]>=y&&p[1]<y+r*2));
const ring=(z,x,y,c,r)=>hole(block(z,x,y,c,r),x+2,y+2,c-2,r-2);
const four=f=>[...f(0,0),...f(10,0),...f(0,10),...f(10,10)];
// None is wider than 8 tiles or taller than 9, so the tiles stay big enough to tap on a phone.
export const LAYOUTS=[
  ['Patio',[...block(0,2,2,6,6),...block(1,4,4,4,4),...block(2,6,6,2,2)]],
  ['Bridge',[...block(0,0,0,3,7),...block(0,10,0,3,7),...block(0,6,4,2,3),...block(1,2,2,1,5),...block(1,12,2,1,5),...block(1,4,6,4,1),...block(2,2,6,1,1),...block(2,12,6,1,1)]],
  ['Diamond',[...rows(0,0,[2,4,6,8,8,6,4,2]),...rows(1,2,[2,4,6,6,4,2]),...rows(2,4,[2,4,4,2]),...rows(3,6,[2,2])]],
  ['Four corners',four((x,y)=>[...block(0,x,y,3,4),...block(1,x+1,y+1,2,3),...block(2,x+2,y+2,1,2)])],
  ['Cross',[...block(0,4,0,4,9),...block(0,0,4,2,5),...block(0,12,4,2,5),...block(1,6,2,2,7),...block(1,2,6,2,3),...block(1,10,6,2,3),...block(2,6,4,2,5),...block(3,7,7,1,2)]],
  ['Courtyard',[...hole(block(0,0,0,8,9),4,6,4,3),...ring(1,1,1,7,8),...block(2,1,1,1,1),...block(2,13,1,1,1),...block(2,1,15,1,1),...block(2,13,15,1,1)]],
  ['Hourglass',[...rows(0,0,[8,8,6,4,4,4,6,8,8]),...rows(1,0,[6,6,4,2,2,2,4,6,6]),...rows(2,1,[4,2]),...rows(2,13,[2,4])]],
  ['Turtle',[...rows(0,0,[4,6,8,8,8,8,8,6,4]),...rows(1,3,[4,6,6,6,6,4]),...rows(2,5,[4,4,4,4]),...rows(3,7,[2,2])]],
  ['Fort',[...ring(0,0,0,8,9),...ring(1,0,0,8,9),...block(2,0,0,1,1),...block(2,14,0,1,1),...block(2,0,16,1,1),...block(2,14,16,1,1),...block(0,4,4,4,5),...block(1,6,6,2,3)]],
  ['Stairs',[...block(0,0,0,8,7),...block(1,4,0,6,7),...block(2,8,0,4,7),...block(3,12,0,2,7)]],
  ['Butterfly',[...rows(0,0,[3,3,3,2],3),...rows(0,8,[2,3,3,3],3),...rows(0,0,[3,3,3,2],13),...rows(0,8,[2,3,3,3],13),...block(0,7,1,1,7),...block(1,2,1,1,2),...block(1,2,11,1,2),...block(1,12,1,1,2),...block(1,12,11,1,2),...block(1,1,5,2,1),...block(1,1,9,2,1),...block(1,11,5,2,1),...block(1,11,9,2,1),...block(1,7,2,1,6),...block(2,7,4,1,4),...block(3,7,7,1,1)]],
  ['Mountain',[...block(0,0,0,8,8),...block(1,2,2,6,6),...block(2,4,4,4,4),...block(3,6,6,2,2)]]
];
const over=(a,b)=>Math.abs(a[0]-b[0])<2&&Math.abs(a[1]-b[1])<2;
// For every place: what sits on it, and what touches its left and right sides.
export function links(P){return P.map((a,i)=>{const t=[],l=[],r=[];P.forEach((b,j)=>{if(i===j)return;
  if(b[2]===a[2]+1&&over(a,b))t.push(j);if(b[2]===a[2]&&Math.abs(a[1]-b[1])<2){if(b[0]===a[0]-2)l.push(j);if(b[0]===a[0]+2)r.push(j)}});return{t,l,r}})}
export const isFree=(K,on,i)=>{const k=K[i],q=j=>on[j];return!k.t.some(q)&&!(k.l.some(q)&&k.r.some(q))};
export function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function mix(a,R){a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
// Lays faces on the places so that there is always a way through: it takes the board apart two free tiles at a time and gives each two the same face.
export function lay(P,K,on,pairs,R){
  for(let go=0;go<400;go++){
    const o=[...on],face=P.map(()=>-1),q=mix(pairs,R);let left=o.filter(Boolean).length,ok=true;
    while(left){
      const f=[];for(let i=0;i<P.length;i++)if(o[i]&&isFree(K,o,i))f.push(i);
      if(f.length<2){ok=false;break}
      const w=mix(f,R).sort((a,b)=>P[b][2]-P[a][2]+(R()-.5)*(go>20?1:3)),[a,b]=w;face[a]=face[b]=q.pop();o[a]=o[b]=false;left-=2;
    }
    if(ok)return face;
  }
  return null;
}
export const KINDS=52,CLASSIC=34;
export function level(n){
  const[name,P]=LAYOUTS[(n-1)%LAYOUTS.length],K=links(P),R=rng(n*7919+13),on=P.map(()=>true),need=P.length/2;
  const things=mix(Array.from({length:KINDS-CLASSIC},(_,i)=>CLASSIC+i),R),old=mix(Array.from({length:CLASSIC},(_,i)=>i),R),kinds=Math.ceil(need/2),pairs=[];
  const t=Math.min(things.length,Math.ceil(kinds/2)),use=[...things.slice(0,t),...old.slice(0,kinds-t)];
  for(let i=0;i<need;i++)pairs.push(use[i%use.length]); // four of most kinds, so there is usually more than one match
  return{n,name,P,K,face:lay(P,K,on,pairs,R)};
}
export function matches(L,on,face){const by={},o=[];for(let i=0;i<on.length;i++)if(on[i]&&isFree(L.K,on,i))(by[face[i]]??=[]).push(i);for(const k in by){const b=by[k];for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++)o.push([b[i],b[j]])}return o}
// The next pair on a way through, by trying many quick games. Any pair if none of them finish.
export function hint(L,on,face,ms=160){
  const first=matches(L,on,face);if(first.length<2)return first[0]||null;
  const end=Date.now()+ms;while(Date.now()<end){const o=[...on];let start=null;for(;;){const m=matches(L,o,face);if(!m.length)break;const p=m[Math.random()*m.length|0];start??=p;o[p[0]]=o[p[1]]=false}if(!o.some(Boolean))return start}
  return first.sort((a,b)=>L.P[b[0]][2]+L.P[b[1]][2]-L.P[a[0]][2]-L.P[a[1]][2])[0];
}
