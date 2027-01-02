// Moves saved progress between copies of the games (Safari, a home screen icon, another phone) as one pasted code.
// Bringing progress in never moves a game backward: the copy that is further along is kept.
const Progress=(()=>{
const sum=o=>Object.values(o||{}).reduce((a,v)=>a+(Number(v)||0),0),len=a=>Array.isArray(a)?a.length:Object.keys(a||{}).length;
const GAMES={
  'sudoku-1':['Sudoku',s=>sum(s.done),s=>sum(s.done)+' solved'],
  'mahjong-1':['Mahjong',s=>len(s.done),s=>'level '+s.lv],
  'marble-match':['Marble Match',s=>sum(s.lv)-3,s=>'level '+Math.max(...Object.values(s.lv))],
  'lug-nuts-1':['Lug Nuts',s=>(s.top||1)-1,s=>'level '+s.top],
  'patch-pups-1':['Patch Pups',s=>sum(s.solved),s=>{const[N,g]=Object.entries(s.g).sort((a,b)=>b[1].n-a[1].n)[0];return`quilt ${g.n} at ${N} × ${N}`}],
  'inlay-save-1':['Jewel Box',s=>len(s.done),s=>'level '+s.lv],
  'crumb-save-1':['Ant Crew',s=>len(s.done),s=>'level '+s.lv],
  'color-room-1':['Color Room',s=>len(s.d)+len(s.p),s=>len(s.d)+' finished'],
  'arrow-block-1':['Arrow Block',s=>sum(s.lv)-len(s.lv),s=>'level '+Math.max(...s.lv)]};
const read=k=>{try{const s=JSON.parse(localStorage.getItem(k));return s&&typeof s==='object'?s:null}catch{return null}};
const score=(k,s)=>{try{return GAMES[k][1](s)||0}catch{return -1}},label=(k,s)=>{try{return GAMES[k][0]+', '+GAMES[k][2](s)}catch{return GAMES[k][0]}};
const enc=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
// Patch Pups counts quilts separately at each size, so the two copies are combined size by size.
function quilts(a,b){const o=JSON.parse(JSON.stringify(a));for(const N in b.g){if(!o.g[N]||b.g[N].n>o.g[N].n)o.g[N]=b.g[N];o.solved[N]=Math.max(o.solved[N]||0,b.solved[N]||0);o.best[N]=Math.min(o.best[N]||1e9,b.best[N]||1e9)%1e9}o.score=Math.max(a.score||0,b.score||0);o.t=Date.now();return o}
return{
  here(){return Object.keys(GAMES).map(k=>[k,read(k)]).filter(([k,s])=>s&&score(k,s)>0)},
  out(){const o={};for(const[k,s]of this.here()){const c=JSON.parse(JSON.stringify(s));if(k==='patch-pups-1')for(const N in c.g)c.g[N].u=[];o[k]=c}return Object.keys(o).length?'GAMES1.'+enc(JSON.stringify(o)):''},
  list(){return this.here().map(([k,s])=>label(k,s))},
  into(text){
    const m=String(text).replace(/\s+/g,'').match(/GAMES1\.([\w-]+)/);if(!m)return null;let d;try{d=JSON.parse(dec(m[1]))}catch{return null}
    const moved=[],kept=[];
    for(const k in GAMES){const s=d?.[k];if(!s||typeof s!=='object'||score(k,s)<=0)continue;const mine=read(k);let put=s;
      if(k==='patch-pups-1'&&mine?.g&&mine.solved&&mine.best){put=quilts(mine,s);if(JSON.stringify(Object.values(put.g).map(g=>g.n))===JSON.stringify(Object.values(mine.g).map(g=>g.n))&&sum(put.solved)===sum(mine.solved)){kept.push(label(k,mine));continue}}
      else if(mine&&score(k,mine)>=score(k,s)){kept.push(label(k,mine));continue}
      try{localStorage.setItem(k,JSON.stringify(put));moved.push(label(k,put))}catch{return null}}
    return{moved,kept}}
}})();
if(typeof module!=='undefined')module.exports=Progress;
