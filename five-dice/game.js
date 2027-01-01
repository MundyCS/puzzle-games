let hold=new Set(),picked='';
const LABEL={1:'Ones',2:'Twos',3:'Threes',4:'Fours',5:'Fives',6:'Sixes',k3:'Three of a kind',k4:'Four of a kind',fh:'Full house',ss:'Small straight',ls:'Large straight',k5:'Five of a kind',ch:'Chance'};
const pts=n=>n+(n===1?' point':' points');
// One scorecard. `play` shows what the dice would score and lets you pick a box.
function sheetOf(p,play){
  const box=b=>{const done=b in p.card,can=play&&may(p,G.dice,b),n=done?p.card[b]:can?points(p,G.dice,b):'';
    return`<${play&&!done?'button':'div'} class="bx ${done?'done':''} ${can?'can':''} ${can&&!n?'nil':''} ${picked===b&&play?'pick':''}" ${play&&!done?`data-a="box" data-v="${b}" ${can?'':'disabled'} aria-label="${LABEL[b]}${can?', '+pts(n):''}"`:''}><span>${LABEL[b]}</span><b>${n}</b></${play&&!done?'button':'div'}>`};
  const u=upper(p),x=bonus(p);
  return`<div class="card"><div>${BOXES.slice(0,6).map(box).join('')}<div class="bx sumup"><span>${x?'Bonus':`Bonus at 63`}</span><b>${x?35:u+'/63'}</b></div></div><div>${BOXES.slice(6).map(box).join('')}</div></div><p class="tot">${p.extra?`Extra five of a kind: ${p.extra*100}. `:''}Total <b>${total(p)}</b></p>`;
}
let peek='';
const Game={
  slug:'five-dice',title:'Five Dice',solo:true,late:'A game is under way, so you’ll be in on the next one.',
  hero:()=>[5,5,5].map(v=>die(v)).join(''),
  full:g=>g.ps.length>=MAX,count:g=>g.ps.length+(g.ps.length===1?' player':' players'),pace:g=>g.ev?.k==='roll'?2000:1300,skipText:()=>`Let the computer finish ${who(G.turn)}’s turn`,
  help:`<p>Fill all thirteen boxes on your card. The highest total wins.</p><p><b>Your turn:</b> roll up to three times. Between rolls, tap the dice you want to keep.</p><p><b>Score:</b> tap a box to see it marked, then tap the Score button. Every turn fills one box, even if it’s a zero.</p><p><b>Ones to sixes:</b> add up the dice with that number. Reach 63 in those six boxes and you get 35 more.</p><p><b>Three and four of a kind, chance:</b> add up all five dice.<br><b>Full house:</b> 25, for three of one number and two of another.<br><b>Small straight:</b> 30, for four in a row.<br><b>Large straight:</b> 40, for five in a row.<br><b>Five of a kind:</b> 50.</p><p><b>Another five of a kind</b> is worth 100 extra if that box already has your 50. Put it in its own number if that’s open. If not, it counts as anything.</p>`,
  lobby(){const n=G.ps.length;return`<div class="panel"><ul class="who">${G.ps.map(p=>`<li><b>${esc(p.name)}</b>${p.id===me?'You':''}${p.wins?` <span>${p.wins} won</span>`:''}</li>`).join('')}</ul><button class="big go" data-a="start" ${n<2?'disabled':''}>${n<2?'Waiting for one more player':'Start rolling'}</button></div>`},
  news(){
    const e=G.ev;if(!e)return'';const W=who(e.who),last=e.k==='roll'&&rolling();
    return{deal:()=>G.ps.length>1?(G.turn===me?'You go':who(G.turn)+' goes')+' first.':'Thirteen turns. Good luck.',join:()=>W+(W==='You'?' are':' is')+' in.',left:()=>esc(e.name)+' left the game.',
      roll:()=>e.who===me?'':last?W+' is rolling':`${W} rolled ${G.rolls===1?'once':G.rolls===2?'twice':'three times'}.`,
      score:()=>`${W} scored ${e.n} in ${LABEL[e.box].toLowerCase()}${e.top?', and got the bonus':''}.`,skip:()=>`The computer finished ${who(e.hit)==='You'?'your':who(e.hit)+'’s'} turn: ${e.n} in ${LABEL[e.box].toLowerCase()}.`}[e.k]?.()||'';
  },
  table(){
    const mine=myself(),ps=live(G),at=ps.findIndex(p=>p.id===me),foes=at<0?ps:[...ps.slice(at+1),...ps.slice(0,at)],turn=G.phase==='play'&&G.turn===me,air=rolling(),B=[];let say;
    const can=turn&&G.rolls>0&&!air,left=3-G.rolls;
    if(G.phase==='over')say=ps.length<2?`You finished with ${total(mine)}`:G.winner===me?'You won!':who(G.winner)+' won';
    else if(mine.wait)say='You’ll be in on the next game';else if(!turn)say=who(G.turn)+'’s turn';
    else if(air)say='Rolling';else if(!G.rolls)say=ps.length>1?'Your turn':'Turn '+(14-open(mine).length)+' of 13';
    else say=picked?'':left?hold.size?`Keeping ${hold.size}`:'Tap dice to keep, or pick a box':'Pick a box to score';
    if(turn){
      if(can&&picked)B.push(`<button class="go" data-a="score">Score ${points(mine,G.dice,picked)} in ${LABEL[picked].toLowerCase()}</button>`);
      if(left)B.push(`<button class="${picked?'':'go'}" data-a="roll" ${air||hold.size>4?'disabled':''}>${!G.rolls?'Roll the dice':`Roll again, ${left} left`}</button>`);
    }
    B.push(skipBtn());if(G.phase==='over')B.push('<button class="go" data-a="scores">See the scores</button>');
    return`<div class="view">${head('Five Dice',crumb()+(G.round>1?', game '+G.round:''))}
    ${foes.length?`<div id="foes">${foes.map(p=>`<button class="foe ${G.turn===p.id&&G.phase==='play'?'on':''}" id="p-${p.id}" data-a="peek" data-v="${p.id}" aria-label="${esc(p.name)}, ${pts(total(p))}. See the card."><span>${esc(p.name)}</span><em>${total(p)}</em></button>`).join('')}</div>`:''}
    <div class="fill"><div>${mine.wait?'':sheetOf(mine,can)}</div></div>
    <div id="tray"><div class="dice">${G.dice.map((v,i)=>{const k=turn?hold.has(i)&&G.rolls>0:G.kept.includes(i);return die(v,'button',`${k?'kept':''} ${G.rolls||G.phase==='over'?'':'dull'}`,`data-n="${i}" data-a="hold" data-v="${i}" aria-label="${v}${k?', keeping':''}" aria-pressed="${k}"`)}).join('')}</div></div>
    <p id="news" aria-live="polite">${Game.news()}</p><div id="say">${say}</div><div id="acts">${B.join('')}</div></div>`;
  },
  painted:spinDice,
  changed(old,g){
    rolledNow(old,g);if(!old||g.turn!==old.turn||!g.rolls||g.round!==old.round){hold=new Set();picked=''}else if(g.ev?.k==='roll'&&old.ev?.q!==g.ev.q){hold=new Set(g.kept);picked=''}
    if(g.phase==='over'&&old?.phase==='play'){const p=seat(g,me);if(p&&!p.wait&&!(keep.best>=total(p))){keep.best=total(p);store()}}
  },
  loud:['roll','score','hold'],won:g=>g.winner&&live(g).length>1?g.winner===me:g.winner?true:null,
  sounds:{deal(){SOUND.join()},roll(e){rattle(e.which.length);const d=G.dice;if(d.every(v=>v===d[0]))[659,784,988,1319].forEach((f,i)=>ping(f,LAND+i*.08,.15,.3))},score(e){if(!e.n)return ping(262,0,.12,.25,196);[587,e.n>20?784:698,...(e.n>=30?[988]:[]),...(e.n>=50?[1175,1568]:[])].forEach((f,i)=>ping(f,i*.08,.13,.24))},skip(e){Game.sounds.score(e)}},
  sheets:{peek:()=>{const p=seat(G,peek);return p?`<h2>${esc(p.name)}</h2>${sheetOf(p)}<button class="big go" data-a="shut">Back to the game</button>`:''}},
  scores(){
    const a=[...live(G)].sort((a,b)=>total(b)-total(a)),over=G.phase==='over',w=over&&seat(G,G.winner);
    return`<h2>${over?a.length<2?'You scored '+total(a[0]):w?.id===me?'You won!':esc(w?.name||'')+' won':'Scores'}</h2>${over&&keep.best&&mode==='practice'?`<p>Your best so far is ${keep.best}.</p>`:''}
    <table class="tab"><tr><th>Player</th>${G.ps.length>1?'<th>Games won</th>':'<th>Bonus</th>'}<th>Total</th></tr>${a.map(p=>`<tr class="${p.id===me?'me':''}"><td>${esc(p.name)}</td><td>${G.ps.length>1?p.wins:bonus(p)+p.extra*100}</td><td><b>${total(p)}</b></td></tr>`).join('')}</table>`;
  },
  again:()=>'Play again',
  do:{
    hold(v){const i=+v;if(G.phase!=='play'||G.turn!==me||!G.rolls||G.rolls>2||rolling())return;hold.has(i)?hold.delete(i):hold.add(i);picked='';ping(hold.has(i)?520:390,0,.08,.05,0,'sine');paint()},
    box(v){if(picked===v)return Game.do.score();picked=v;paint()},peek(v){peek=v;sheet='peek';paint()},
    async roll(){if(rolling()||G.turn!==me||G.rolls>2)return;const k=G.rolls?[...hold]:[];if(k.length>4)return;picked='';await move({do:'roll',keep:k,r:toss(5-k.length)})},
    async score(){const b=picked;if(!b||rolling())return;picked='';await move({do:'score',box:b})}
  }
};
