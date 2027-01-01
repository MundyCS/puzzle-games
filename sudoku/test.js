// node test.js : every puzzle has one answer, is as hard as it says, and can be solved without guessing.
const S=require('./engine.js'),A=require('assert');
const ex='000300009600000000200040001016094038004078000090030170008052090400000817007000560'.split('').map(Number);console.log('sample: answers',S.count(ex),'grade',S.grade(ex),'numbers',ex.filter(Boolean).length);
for(const k in S.KIND){let t=[],n=[],g={};for(let i=0;i<40;i++){const s=Date.now(),p=S.make(k);t.push(Date.now()-s);n.push(p.n);g[p.g]=(g[p.g]||0)+1;A.equal(S.count(p.b),1);A(p.g<=3);A(p.b.every((v,i)=>!v||v===p.sol[i]));
  const b=[...p.b],c=S.cands(b);for(let q;q=S.step(c);){A.equal(q.v,p.sol[q.i]);b[q.i]=q.v;c[q.i]=0;for(const j of S.PEERS[q.i])c[j]&=~(1<<q.v)}A(b.every(Boolean))}
  console.log(k,'numbers',Math.min(...n)+'-'+Math.max(...n),'levels',g,'slowest',Math.max(...t)+'ms, average',Math.round(t.reduce((a,b)=>a+b)/40)+'ms')}
