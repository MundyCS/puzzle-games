//CORE: levels and solver, no page access. A bolt is a string of color letters, bottom first. One letter = a set of four nuts.
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const run=s=>{let n=0;const c=s.at(-1);while(n<s.length&&s[s.length-1-n]===c)n++;return n};
const canGo=(B,cap,a,b)=>{const s=B[a],d=B[b];if(a===b||!s||d.length>=cap[b]||d&&d.at(-1)!==s.at(-1))return 0;return Math.min(run(s),cap[b]-d.length)};
const sorted=(B,big)=>B.every(s=>!s||s.length===big&&run(s)===big);
function solve(B0,cap,big,limit=12000){
  const seen=new Set(),path=[];let n=0;
  const key=B=>B.map((s,i)=>cap[i]+s).sort().join('|');
  const go=B=>{
    if(sorted(B,big))return true;
    const k=key(B);if(seen.has(k)||++n>limit)return false;seen.add(k);
    const M=[];
    for(let a=0;a<B.length;a++){const s=B[a];if(!s)continue;const r=run(s),one=r===s.length;if(one&&s.length===big)continue;let blank=0;
      for(let b=0;b<B.length;b++){const m=canGo(B,cap,a,b);if(!m)continue;
        const post=cap[b]<big;
        if(!B[b]){if(one&&(!post||cap[a]===cap[b]))continue;const bit=post?2:1;if(blank&bit)continue;blank|=bit}
        const next=s[s.length-r-1];
        let v=B[b]?(m===r?60:12)+B[b].length*2+(run(B[b])===B[b].length?18:0):(post?(m===r?6:-8):4);
        if(m===r){if(one)v+=cap[a]<big?25:40;else if(B.some((t,i)=>i!==a&&i!==b&&t.at(-1)===next&&t.length<cap[i]))v+=10}
        M.push([v,a,b,m])}}
    M.sort((x,y)=>y[0]-x[0]);
    for(const[,a,b,m]of M){const C=B.slice();C[b]+=C[a].slice(-m);C[a]=C[a].slice(0,-m);path.push([a,b]);if(go(C))return true;path.pop();if(n>limit)return false}
    return false};
  return go(B0)?path:null;
}
function plan(L){ // how hard level L is
  const easy=L>12&&L%5===0;
  const big=L<4?3:L<10?4:L<24?5:6;
  let col=L===1?2:L<4?3:L<7?4:L<12?5:L<18?6:L<26?7:L<40?8:L<70?9:10;if(easy)col--;
  return{big,col,empty:L===1?1:2,posts:L<10?0:L<30?1:2,hide:L<8?0:easy?.12:Math.min(.45,.15+L*.006)};
}
function make(L){
  const p=plan(L),R=rng(Math.imul(L,104729)^0x51ED);
  for(let t=1;;t++){
    const bag=[];for(let c=0;c<p.col;c++)for(let i=0;i<p.big;i++)bag.push('abcdefghij'[c]);
    for(let i=bag.length-1;i;i--){const j=R()*(i+1)|0;[bag[i],bag[j]]=[bag[j],bag[i]]}
    const B=[],cap=[];
    for(let c=0;c<p.col;c++){B.push(bag.slice(c*p.big,(c+1)*p.big).join(''));cap.push(p.big)}
    if(B.some(s=>run(s)>=Math.min(3,p.big)))continue;
    for(let i=0;i<p.empty;i++){B.push('');cap.push(p.big)}
    for(let i=0;i<p.posts;i++){B.push('');cap.push(1)}
    if(!solve(B,cap,p.big,6000))continue;
    const hid=B.map(s=>[...s].map((c,i)=>i<s.length-run(s)&&R()<p.hide));
    return{...p,L,B,cap,hid,tries:t};
  }
}
export{make,solve,sorted,canGo,run};
