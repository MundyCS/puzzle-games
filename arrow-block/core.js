// Levels for Arrow Block. No page access in here.
// Cells sit on the outside of an n x n x n block at odd coordinates, with the outward axis at +-n. Directions are 0..5: +x -x +y -y +z -z.
function cube(n){
  const P=[],N=[],key=new Map(),k=p=>(p[0]+n)*4096+(p[1]+n)*64+p[2]+n;
  for(let f=0;f<6;f++){const a=f>>1,s=f&1?-1:1;for(let u=1-n;u<n;u+=2)for(let v=1-n;v<n;v+=2){const p=[0,0,0];p[a]=s*n;p[(a+1)%3]=u;p[(a+2)%3]=v;key.set(k(p),P.length);P.push(p);N.push(f)}}
  const nb=new Int16Array(P.length*6).fill(-1);
  P.forEach((p,c)=>{for(let d=0;d<6;d++){const a=d>>1,s=d&1?-1:1;if(a===N[c]>>1)continue;const q=[...p];
    if(Math.abs(q[a]+2*s)<n)q[a]+=2*s;else{q[a]=s*n;q[N[c]>>1]=(N[c]&1?-1:1)*(n-1)} // over the edge
    nb[c*6+d]=key.get(k(q))}});
  return{n,P,N,nb};
}
function random(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const SKILL=['Easy','Medium','Hard'],FROM=[3,7,12],TO=[6,11,20];
const sizeOf=(lv,k)=>Math.min(TO[k],FROM[k]+Math.floor((lv-1)/4)); // starts small and grows a step every four levels
const ray=(C,h,d)=>{const r=[];let c=C.nb[h*6+d];while(c>=0&&C.N[c]===C.N[h]){r.push(c);c=C.nb[c*6+d]}return r};
// Arrows go on one at a time, each with a clear way off past the ones already there. Taking them off in the opposite order always works,
// and taking one off never blocks another, so no level can get stuck.
function make(lv,k=0){
  const n=sizeOf(lv,k),C=cube(n),R=random(lv*7919+k*104729+17),T=C.P.length,at=new Int16Array(T).fill(-1),A=[],nb=C.nb,rays=[];
  for(let c=0;c<T;c++)for(let d=0;d<6;d++)rays.push(nb[c*6+d]<0?null:ray(C,c,d));
  const open=c=>{let k=0;for(let d=0;d<6;d++){const m=nb[c*6+d];if(m>=0&&at[m]<0)k++}return k};
  const long=Math.min(14,3+n*.6);
  for(;;){
    let best=-1,bs=-1;
    for(let c=0;c<T;c++)if(at[c]<0)for(let d=0;d<6;d++){const r=rays[c*6+d];if(!r)continue;const neck=nb[c*6+(d^1)];if(at[neck]>=0)continue;
      const s=r.length*.55+R()*n;if(s<=bs)continue;let ok=true;for(const x of r)if(at[x]>=0){ok=false;break}if(ok){bs=s;best=c*6+d}}
    if(best<0)break;
    const h=best/6|0,d=best%6,id=A.length,own=new Set(rays[best]),b=[h,nb[h*6+(d^1)]],want=2+R()*long;at[h]=at[b[1]]=id;let dir=-1;
    while(b.length<want){const c=b.at(-1);let q=-1,qs=1e9,qd;for(let e=0;e<6;e++){const m=nb[c*6+e];if(m<0||at[m]>=0||own.has(m))continue;const s=open(m)+R()*2.4-(e===dir?.9:0);if(s<qs){qs=s;q=m;qd=e}}
      if(q<0)break;at[q]=id;b.push(q);dir=qd}
    A.push({d,b,r:rays[best]});
  }
  // Fill gaps by lengthening tails, wherever that can't block an arrow that has to leave earlier
  const way=Array.from({length:T},()=>[]);A.forEach((a,i)=>a.r.forEach(c=>way[c].push(i)));
  for(let go=true;go;){go=false;A.forEach((a,i)=>{const c=a.b.at(-1);for(let e=0;e<6;e++){const m=nb[c*6+e];if(m>=0&&at[m]<0&&way[m].every(j=>j<i)){at[m]=i;a.b.push(m);go=true;break}}})}
  return{C,A,at};
}
if(typeof module!=='undefined')module.exports={make,sizeOf,cube};
