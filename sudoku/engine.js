// Sudoku: making, grading and solving. No page access in here. A board is 81 numbers, 0 for empty. Candidates are bits 1 to 9.
const ROWS=[],COLSU=[],BOXES=[];for(let i=0;i<9;i++){ROWS.push([]);COLSU.push([]);BOXES.push([])}
for(let i=0;i<81;i++){const r=i/9|0,c=i%9;ROWS[r].push(i);COLSU[c].push(i);BOXES[(r/3|0)*3+(c/3|0)].push(i)}
const UNITS=[...ROWS,...COLSU,...BOXES],OF=Array.from({length:81},(_,i)=>UNITS.filter(u=>u.includes(i))),PEERS=OF.map((u,i)=>[...new Set(u.flat())].filter(j=>j!==i));
const bits=m=>{let n=0;while(m){m&=m-1;n++}return n},low=m=>31-Math.clz32(m&-m),list=m=>[1,2,3,4,5,6,7,8,9].filter(n=>m>>n&1),ALL=1022;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const options=(b,i)=>{let m=ALL;for(const j of PEERS[i])m&=~(1<<b[j]);return m&ALL};
// Counts solutions up to `max`. The last one found is left in `out`.
function count(b,max=2,out=null,mixed=false){
  b=[...b];let found=0;
  (function go(){let at=-1,m=0,best=10;for(let i=0;i<81;i++)if(!b[i]){const o=options(b,i),n=bits(o);if(n<best){best=n;at=i;m=o;if(n<2)break}}
    if(at<0){found++;if(out)for(let i=0;i<81;i++)out[i]=b[i];return}
    for(const v of mixed?shuffle(list(m)):list(m)){b[at]=v;go();b[at]=0;if(found>=max)return}})();return found;
}
// Solves the way a person would. Finds the next number and why, crossing off candidates on the way. level is the hardest idea needed: 1 singles, 2 pairs and lines, 3 triples, X-wing and XY-wing.
function cands(b){return b.map((v,i)=>v?0:options(b,i))}
function single(c){
  for(let u=18;u<45;u++){const U=UNITS[u%27];for(let v=1;v<10;v++){let at=-1,n=0;for(const i of U)if(c[i]>>v&1){n++;at=i}if(n===1)return{i:at,v,why:u%27<9?'row':u%27<18?'column':'box'}}}
  for(let i=0;i<81;i++)if(bits(c[i])===1)return{i,v:low(c[i]),why:'only'};
}
function combos(a,n){const o=[];(function go(s,p){if(p.length===n)return o.push(p);for(let i=s;i<a.length;i++)go(i+1,[...p,a[i]])})(0,[]);return o}
function cross(c,cells,m){let hit=false;for(const i of cells)if(c[i]&m){c[i]&=~m;hit=true}return hit}
function group(c,n){ // naked and hidden sets of n
  for(const U of UNITS){const e=U.filter(i=>c[i]);if(e.length<=n)continue;
    for(const k of combos(e.filter(i=>bits(c[i])<=n),n)){const m=k.reduce((x,i)=>x|c[i],0);if(bits(m)===n&&cross(c,e.filter(i=>!k.includes(i)),m))return true}
    const vs=[1,2,3,4,5,6,7,8,9].filter(v=>{const q=e.filter(i=>c[i]>>v&1).length;return q>1&&q<=n});
    for(const k of combos(vs,n)){const m=k.reduce((x,v)=>x|1<<v,0),at=e.filter(i=>c[i]&m);if(at.length===n&&cross(c,at,ALL&~m))return true}}
  return false;
}
function lines(c){for(const U of UNITS)for(let v=1;v<10;v++){const at=U.filter(i=>c[i]>>v&1);if(at.length<2||at.length>3)continue;for(const X of OF[at[0]])if(X!==U&&at.every(i=>X.includes(i))&&cross(c,X.filter(i=>!at.includes(i)),1<<v))return true}return false}
function wings(c){
  for(const[A,B]of[[ROWS,COLSU],[COLSU,ROWS]])for(let v=1;v<10;v++){const two=A.map(U=>U.map((i,k)=>c[i]>>v&1?k:-1).filter(k=>k>=0));for(let a=0;a<9;a++)if(two[a].length===2)for(let b=a+1;b<9;b++)if(two[b].join()===two[a].join())for(const k of two[a])if(cross(c,B[k].filter((_,r)=>r!==a&&r!==b),1<<v))return true}
  const pair=[];for(let i=0;i<81;i++)if(bits(c[i])===2)pair.push(i);
  for(const p of pair){const near=pair.filter(q=>PEERS[p].includes(q)&&bits(c[p]&c[q])===1);for(const[q,r]of combos(near,2)){const z=c[q]&c[r]&~c[p];if(bits(z)===1&&(c[p]&c[q])!==(c[p]&c[r])&&cross(c,PEERS[q].filter(i=>i!==p&&PEERS[r].includes(i)),z))return true}}
  return false;
}
function step(c,max=3){let level=1;for(;;){const s=single(c);if(s)return{...s,level};if(max>1&&(lines(c)||group(c,2)))level=Math.max(level,2);else if(max>2&&(group(c,3)||wings(c)))level=3;else return null}}
function grade(b){b=[...b];const c=cands(b);let level=1,left=b.filter(v=>!v).length;while(left){const s=step(c);if(!s)return 9;level=Math.max(level,s.level);b[s.i]=s.v;c[s.i]=0;for(const j of PEERS[s.i])c[j]&=~(1<<s.v);left--}return level}
const KIND={easy:{name:'Easy',level:1,clues:40},medium:{name:'Medium',level:1,clues:32},hard:{name:'Hard',level:2,clues:24},expert:{name:'Expert',level:3,clues:22}};
// A full grid, then numbers taken out two at a time, opposite each other, while there is still one answer. Every puzzle can be solved without guessing.
function make(kind,ms=2500){
  const K=KIND[kind],end=Date.now()+ms;let back=null;
  for(;;){
    const sol=Array(81).fill(0);count(Array(81).fill(0),1,sol,true);const b=[...sol];let n=81;
    for(const i of shuffle(Array.from({length:41},(_,i)=>i))){const k=i===40?[40]:[i,80-i];if(n-k.length<K.clues)continue;const was=k.map(j=>b[j]);for(const j of k)b[j]=0;if(count(b)>1||K.level===1&&n<54&&grade(b)>1)k.forEach((j,q)=>b[j]=was[q]);else n-=k.length}
    const g=grade(b);if(g===K.level&&(K.level>1||n<=K.clues+2))return{b,sol,n,g};
    if(g<=K.level&&(!back||g>back.g||g===back.g&&n<back.n))back={b,sol,n,g};if(Date.now()>end&&back)return back;
  }
}
if(typeof module!=='undefined')module.exports={make,count,grade,step,cands,KIND,PEERS};
