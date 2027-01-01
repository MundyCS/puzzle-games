const sel=new Set();
const num=n=>n.toLocaleString('en-US'),vals=()=>[...sel].map(i=>G.dice[i].v);
const minRow=(v,a)=>MINS.map(k=>`<button class="sw" role="switch" aria-checked="${v===k}" data-a="${a}" data-v="${k}"><span>${k?`${num(k)} to get on the board`:'No minimum to start'}${k===500?'<small>Your first banked turn has to be at least this much</small>':''}</span></button>`).join('');
const Game={
  slug:'ten-thousand',title:'10,000',solo:true,late:'A game is under way, so you’ll be in on the next one.',
  hero:()=>[1,5,1].map(v=>die(v,'span','red')).join(''),
  full:g=>g.ps.length>=MAX,count:g=>g.ps.length+(g.ps.length===1?' player':' players'),pace:g=>g.ev?.bust?3000:g.ev?.k==='roll'?2200:1400,skipText:()=>`Skip ${who(G.turn)}’s turn`,
  help:`<p>Be the first to 10,000.</p><p><b>Your turn:</b> roll all six dice and set aside at least one that scores. Then bank your points, or roll the rest to add more.</p><p><b>Bust:</b> if a roll has nothing that scores, you lose everything from that turn.</p><p><b>All six:</b> when all six dice have scored, you can roll all of them again and keep adding.</p><table class="tab"><tr><th>Dice</th><th>Points</th></tr><tr><td>Each 1</td><td>100</td></tr><tr><td>Each 5</td><td>50</td></tr><tr><td>Three 1s</td><td>1,000</td></tr><tr><td>Three of any other</td><td>100 × the number</td></tr><tr><td>Each extra one of those</td><td>Doubles it</td></tr><tr><td>1 2 3 4 5 6</td><td>1,500</td></tr><tr><td>Three pairs</td><td>1,500</td></tr></table><p style="margin-top:12px"><b>Dice only score together from one roll.</b> Two 1s now and a 1 later isn’t three 1s.</p><p><b>The end:</b> once someone banks 10,000, everyone else gets one last turn to beat it.</p>`,
  setup:g=>act(g,'me',{do:'opt',v:keep.min??500}),pick:()=>`<div style="margin-top:10px">${minRow(keep.min??500,'min')}</div>`,
  lobby(){const n=G.ps.length;return`<div class="panel"><ul class="who">${G.ps.map(p=>`<li><b>${esc(p.name)}</b>${p.id===me?'You':''}${p.wins?` <span>${p.wins} won</span>`:''}</li>`).join('')}</ul><button class="big go" data-a="start" ${n<2?'disabled':''}>${n<2?'Waiting for one more player':'Start rolling'}</button></div><div class="panel" style="padding-block:10px">${minRow(G.opt.min,'opt')}</div>`},
  news(){
    const e=G.ev;if(!e)return'';const W=who(e.who),You=W==='You';
    return{deal:()=>G.ps.length>1?(G.turn===me?'You go':who(G.turn)+' goes')+' first.':'How few turns can you do it in?',join:()=>W+(You?' are':' is')+' in.',left:()=>esc(e.name)+' left the game.',
      roll:()=>rolling()?(You?'':W+' is rolling'):e.bust?`<b>Bust!</b> ${W} lost ${e.lost?num(e.lost):'the turn'}.`:e.hot?`All six scored, so ${You?'you':W} rolled them all again.`:You?'':`${W} rolled ${e.which.length===1?'one die':e.which.length+' dice'}.`,
      bank:()=>e.hit&&live(G).length>1?`${W} reached ${num(seat(G,e.who)?.score||0)}. One last turn for everyone else.`:`${W} banked ${num(e.n)}.`,skip:()=>`${W} skipped ${who(e.hit)==='You'?'your':who(e.hit)+'’s'} turn.`}[e.k]?.()||'';
  },
  table(){
    const mine=myself(),ps=live(G),turn=G.phase==='play'&&G.turn===me,air=rolling(),B=[],e=G.ev,bust=e?.k==='roll'&&e.bust,pick=turn&&G.step==='pick'&&!air,n=pick?worth(vals()):0,t=G.pot+n,free=loose(G),ok=pick?new Set(useful(G)):null,min=need(G,mine),left=free.length-sel.size;let say;
    const shown=air?seat(G,e.who):seat(G,G.turn),cur=G.phase==='play'?G.turn:G.winner;
    if(G.phase==='over'&&!air)say=ps.length<2?`You did it in ${mine.turns} turns`:G.winner===me?'You won!':who(G.winner)+' won';
    else if(mine.wait)say='You’ll be in on the next game';
    else if(air)say=e.who===me?'Rolling':who(e.who)+'’s turn';else if(!turn)say=who(G.turn)+'’s turn'+(G.hit?', the last one':'');
    else if(G.step==='roll')say=G.hit?`Last turn. Beat ${num(Math.max(...ps.map(p=>p.score)))}.`:'Your turn';
    else if(!sel.size)say='Tap the dice to set aside';else if(!n)say='Those don’t all score';else if(t<min)say=`${num(min)} gets you on the board`;else say=left?'Bank it, or risk it?':'All six score!';
    if(turn&&!air){
      if(G.step==='roll')B.push('<button class="go" data-a="roll">Roll all six</button>');
      else if(n){if(t>=min)B.push(`<button class="go" data-a="bank">Bank ${num(t)}</button>`);B.push(`<button class="${t>=min?'':'go'}" data-a="roll">Roll ${left===1?'one die':left?left+' dice':'all six'}</button>`)}
      else if(!sel.size)B.push('<button class="quiet" data-a="all">Take all that score</button>');
    }
    B.push(skipBtn());if(G.phase==='over'&&!air)B.push('<button class="go" data-a="scores">See the scores</button>');
    const draw=i=>{const d=G.dice[i];return die(d.v,'button',`${sel.has(i)&&turn?'sel':''} ${air?'':pick&&!ok.has(i)||!pick&&G.step==='roll'&&G.phase==='play'?'dull':''}`,`data-n="${i}" data-a="pick" data-v="${i}" aria-label="${d.v}" aria-pressed="${sel.has(i)}"`)},put=[0,1,2,3,4,5].filter(i=>G.dice[i].k);
    return`<div class="view">${head('10,000',crumb()+(G.round>1?', game '+G.round:''))}
    <div class="fill"><ol id="race">${ps.map(p=>`<li class="${p.id===cur?'on':''}"><span>${p.id===me?'You':esc(p.name)}</span><i><b style="width:${Math.min(100,p.score/100)}%"></b></i><em>${num(p.score)}</em></li>`).join('')}</ol></div>
    <div id="tray" class="red"><div class="pot"><span>${bust&&!air?'Bust':'This turn'}</span><b>${num(air?G.pot:pick&&n?t:G.pot)}</b></div><div class="dice">${free.map(draw).join('')}</div>${put.length?`<div class="aside"><span>Set aside</span>${put.map(draw).join('')}</div>`:''}</div>
    <p id="news" aria-live="polite">${Game.news()}</p><div id="say">${say}</div><div id="acts">${B.join('')}</div></div>`;
  },
  painted:spinDice,
  changed(old,g){if(rolledNow(old,g)||!old||g.turn!==old.turn||g.step==='roll')sel.clear();
    if(g.phase==='over'&&old?.phase==='play'&&live(g).length===1){const n=live(g)[0].turns;if(!(keep.best<=n)){keep.best=n;store()}}},
  loud:['roll','bank','pick','all'],won:g=>g.winner?live(g).length<2||g.winner===me:null,
  sounds:{deal(){SOUND.join()},roll(e){rattle(e.which.length);if(e.bust){ping(220,LAND,.16,.22,140,'square');ping(165,LAND+.2,.16,.4,90,'square')}else if(e.hot)[659,784,988].forEach((f,i)=>ping(f,i*.07,.1,.2))},bank(e){[587,740,880,...(e.n>=1000?[1175,1480]:[])].forEach((f,i)=>ping(f,i*.07,.14,.26))}},
  scores(){
    const a=[...live(G)].sort((a,b)=>b.score-a.score),over=G.phase==='over',w=over&&seat(G,G.winner),solo=a.length<2;
    return`<h2>${over?solo?`Done in ${a[0].turns} turns`:w?.id===me?'You won!':esc(w?.name||'')+' won':'Scores'}</h2>${over&&solo&&keep.best?`<p>Your best is ${keep.best} turns.</p>`:''}
    <table class="tab"><tr><th>Player</th><th>Best turn</th>${G.ps.length>1?'<th>Won</th>':''}<th>Score</th></tr>${a.map(p=>`<tr class="${p.id===me?'me':''}"><td>${esc(p.name)}</td><td>${num(p.best)}</td>${G.ps.length>1?`<td>${p.wins}</td>`:''}<td><b>${num(p.score)}</b></td></tr>`).join('')}</table>`;
  },
  again:()=>'Play again',
  do:{
    min(v){keep.min=+v;store();paint()},
    pick(v,el){const i=+v;if(G.turn!==me||G.step!=='pick'||G.phase!=='play'||rolling()||G.dice[i].k)return;if(!useful(G).includes(i))return nope(el);sel.has(i)?sel.delete(i):sel.add(i);ping(sel.has(i)?520:390,0,.08,.05,0,'sine');paint()},
    all(){for(const i of useful(G))sel.add(i);ping(620,0,.08,.08,0,'sine');paint()},
    async roll(){if(rolling()||G.turn!==me)return;const k=[...sel];if(G.step==='pick'&&!worth(vals()))return;await move({do:'roll',keep:k,r:toss(6)})},
    async bank(){const k=[...sel];if(rolling()||!worth(vals()))return;await move({do:'bank',keep:k})}
  }
};
