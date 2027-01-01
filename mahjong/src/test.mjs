// node src/test.mjs : every layout is an even number of supported tiles, and every level can be finished.
import{LAYOUTS,level,isFree,links,hint,lay,matches}from'./core.js';
for(const[n,P]of LAYOUTS){const s=new Set(P.map(String)),w=Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0]))+2,h=Math.max(...P.map(p=>p[1]))-Math.min(...P.map(p=>p[1]))+2;
  const clash=P.some((a,i)=>P.some((b,j)=>i<j&&a[2]===b[2]&&Math.abs(a[0]-b[0])<2&&Math.abs(a[1]-b[1])<2));
  const air=P.filter(a=>a[2]&&!P.some(b=>b[2]===a[2]-1&&Math.abs(a[0]-b[0])<2&&Math.abs(a[1]-b[1])<2)).length;console.log(n.padEnd(14),P.length,`${w/2}x${h/2}`,P.length%2||clash||air||s.size!==P.length||w>16||h>18?'BAD '+[clash,air]:'ok')}
let bad=0,stuck=0;for(let n=1;n<=240;n++){const L=level(n);if(!L.face)bad++;else if(n<=36){const on=L.P.map(()=>true);for(;;){const p=hint(L,on,L.face,120);if(!p)break;on[p[0]]=on[p[1]]=false}if(on.some(Boolean))stuck++}}
console.log('no deal:',bad,'of 240. hints alone got stuck on',stuck,'of 36');
