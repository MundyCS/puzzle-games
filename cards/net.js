// Shared by Rummy, Euchre and the dice games. Links the phones through one record per game: {n: version, s: the game as text, t: time}.
// The database only takes version n+1, so when two phones move at once, the second one is turned down,
// reads the new game and tries its move again. No phone is the host, so any of them can drop out.
const Net={code:'',n:0,s:'',onGame(){},onLink(){},es:null,beat:0,queue:Promise.resolve()};
const roomUrl=c=>`${DB.replace(/\/+$/,'')}/rooms/${c}.json`;
const nap=ms=>new Promise(r=>setTimeout(r,ms));
Net.read=async c=>{
  const stop=new AbortController(),t=setTimeout(()=>stop.abort(),8000);
  try{const r=await fetch(roomUrl(c),{cache:'no-store',signal:stop.signal});if(!r.ok)throw Error('read '+r.status);return await r.json()}finally{clearTimeout(t)}
};
Net.write=async(c,n,s)=>{ // true, or false when another phone got there first
  const stop=new AbortController(),t=setTimeout(()=>stop.abort(),8000);
  try{
    const r=await fetch(roomUrl(c),{method:'PUT',body:JSON.stringify({n,s,t:{'.sv':'timestamp'}}),signal:stop.signal});
    if(r.ok)return true;if(r.status===401||r.status===403)return false;throw Error('write '+r.status);
  }finally{clearTimeout(t)}
};
Net.take=d=>{if(!d||!(d.n>Net.n))return;Net.n=d.n;Net.s=d.s;Net.onGame(JSON.parse(d.s))};
Net.open=(code,d)=>{Net.shut();Net.code=code;Net.n=0;Net.take(d);Net.listen()};
Net.shut=()=>{Net.es?.close();Net.es=null;Net.code='';Net.n=0;Net.s='';Net.onLink(true)};
Net.listen=()=>{
  if(!Net.code)return;Net.es?.close();const c=Net.code,es=Net.es=new EventSource(roomUrl(c)),mine=()=>Net.es===es;
  const alive=()=>{if(mine()){Net.beat=Date.now();Net.onLink(true)}};Net.beat=Date.now();
  es.addEventListener('put',e=>{if(!mine())return;alive();const m=JSON.parse(e.data);if(m.path==='/')Net.take(m.data);else Net.look()});
  es.addEventListener('patch',()=>{alive();Net.look()});es.addEventListener('keep-alive',alive);es.onopen=alive;
  es.onerror=()=>{if(!mine())return;Net.onLink(false);if(es.readyState===2)setTimeout(()=>{if(mine())Net.listen()},2500)};
};
Net.look=async()=>{const c=Net.code;if(!c)return;try{const d=await Net.read(c);if(Net.code===c){Net.take(d);Net.onLink(true)}}catch{Net.onLink(false)}};
// The database sends a sign of life every 30 seconds. If that stops, or the phone wakes up, connect again.
setInterval(()=>{if(Net.code&&!document.hidden&&Date.now()-Net.beat>45000){Net.look();Net.listen()}},5000);
const wake=()=>{if(Net.code&&!document.hidden){Net.look();Net.listen()}};
document.addEventListener('visibilitychange',wake);addEventListener('online',wake);addEventListener('pageshow',e=>{if(e.persisted)wake()});
// Makes a move. show(game) draws it at once. Resolves to true, false (not allowed any more) or 'lost' (no connection).
Net.send=(id,a,show)=>Net.queue=Net.queue.catch(()=>{}).then(async()=>{
  const c=Net.code,key=Math.random().toString(36).slice(2,9);let shown=false,fails=0;if(!c)return false;
  for(let i=0;i<14&&Net.code===c;i++){
    const base=JSON.parse(Net.s);if(base.ids.includes(key))return true;
    const g=act(base,id,a);if(!g){if(shown)Net.onGame(base);return false}
    g.ids=[...base.ids,key].slice(-12);const s=JSON.stringify(g),n=Net.n+1;if(!shown&&show){shown=true;show(g)}
    try{if(await Net.write(c,n,s)){if(Net.code===c)Net.take({n,s});return true}fails=0}catch{Net.onLink(false);await nap(600+400*fails++)}
    const d=await Net.read(c).catch(()=>null);if(Net.code===c)Net.take(d);
    if(fails>4)break;await nap(40+Math.random()*160);
  }
  if(Net.code===c)Net.onGame(JSON.parse(Net.s));return'lost';
});
Net.create=async(id,name)=>{
  const L='ABCDEFGHJKLMNPRSTUVWXYZ';
  for(let i=0;i<8;i++){
    const c=Array.from({length:4},()=>L[Math.random()*L.length|0]).join(''),old=await Net.read(c);
    if(old&&Date.now()-old.t<864e5)continue; // someone is using this code today
    const n=(old?.n||0)+1,s=JSON.stringify(act(fresh(),id,{do:'join',name}));
    if(await Net.write(c,n,s)){Net.open(c,{n,s});return c}
  }
  throw Error('no room');
};
