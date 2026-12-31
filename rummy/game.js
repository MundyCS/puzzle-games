const sel=new Set();let deep=-1,fresher=new Set();
const pts=n=>n+(Math.abs(n)===1?' point':' points');
const byHand=h=>[...h].sort(keep.sort==='suit'?(a,b)=>suit(a)-suit(b)||rank(a)-rank(b):(a,b)=>rank(a)-rank(b)||suit(a)-suit(b));
const kinds=()=>[['basic','Basic rummy','First to run out of cards wins what the others hold'],['500','Rummy 500','Points for what you lay down, first to 500']];
const pick=(v,a)=>kinds().map(([k,t,s])=>`<button class="sw" role="switch" aria-checked="${v===k}" data-a="${a}" data-v="${k}"><span>${t}<small>${s}</small></span></button>`).join('');
const Game={
  slug:'rummy',title:'Rummy',fan:[8,9,10,24,37],late:'A round is under way, so you’ll be dealt in on the next one.',
  full:g=>g.ps.length>=MAX,count:g=>g.ps.length+(g.ps.length===1?' player':' players'),pace:g=>g.step==='draw'?1300:1000,skipText:()=>`Skip ${who(G.turn)}’s turn`,
  help:`<p>Collect cards that go together and be first to run out.</p><p><b>Groups:</b> three or more of the same number, or three or more in a row in one suit. An ace can sit below a 2 or above a king.</p><p><b>Your turn:</b> draw from the deck or take the top discard. Then lay down any groups you have. Tap the cards to pick them, then tap Lay down. End your turn by picking one card and tapping Discard.</p><p><b>Adding on:</b> pick a card, and any group on the table that it fits lights up. Tap that group to add it. You can add to anyone’s group.</p><p><b>Basic rummy:</b> the first to run out scores what everyone else is holding. If the deck runs out three times, the lowest hand wins.</p><p><b>Rummy 500:</b> you score every card you lay down and lose what’s left in your hand. You can also take several discards at once, as long as you use the deepest one right away. First to 500 wins.</p><p><b>Points:</b> face cards are 10 and number cards their number. Aces are 1 in basic. In 500 they’re 15, or 1 at the bottom of a run.</p>`,
  setup:g=>act(g,'me',{do:'opt',v:keep.kind||'basic'}),pick:()=>`<div style="margin-top:10px">${pick(keep.kind||'basic','kind')}</div>`,
  lobby(){const n=G.ps.length;return`<div class="panel"><ul class="who">${G.ps.map(p=>`<li><b>${esc(p.name)}</b>${p.id===me?'You':''}${p.score?` <span>${pts(p.score)}</span>`:''}</li>`).join('')}</ul><button class="big go" data-a="start" ${n<2?'disabled':''}>${n<2?'Waiting for one more player':'Deal the cards'}</button></div><div class="panel" style="padding-block:10px">${pick(G.opt.game,'opt')}</div>`},
  news(){
    const e=G.ev;if(!e)return'';const W=who(e.who),list=c=>c.length>3?c.length+' cards':c.map(i=>RANK[rank(i)]+'<span class="s'+suit(i)+'">'+su(suit(i))+'</span>').join(' ');
    return{deal:()=>`Round ${G.round}. ${G.turn===me?'You go':who(G.turn)+' goes'} first.`,join:()=>W+(W==='You'?' are':' is')+' in.',left:()=>esc(e.name)+' left the game.',draw:()=>W+' drew from the deck.',take:()=>`${W} took ${e.n>1?e.n+' discards':'the '+list([e.card])}.`,meld:()=>`${W} laid down ${list(e.cards)}.`,lay:()=>`${W} added ${list(e.cards)}.`,discard:()=>`${W} discarded ${list([e.card])}.`,end:()=>'The deck ran out.',skip:()=>`${W} skipped ${e.hit===me?'your':who(e.hit)+'’s'} turn.`}[e.k]?.()||'';
  },
  table(){
    const mine=myself(),ps=live(G),at=ps.findIndex(p=>p.id===me),foes=at<0?ps:[...ps.slice(at+1),...ps.slice(0,at)],turn=G.phase==='play'&&G.turn===me,five=is500(G),B=[],pick=[...sel],drawing=turn&&G.step==='draw',playing=turn&&G.step==='play';
    const g=group(pick),needs=G.must!==null&&!sel.has(G.must),fit=new Set(playing&&pick.length&&!needs?G.melds.filter(m=>fits(m,pick)).map(m=>m.id):[]);
    let say;
    if(G.phase==='over')say=G.champ?(G.champ===me?'You won the game!':who(G.champ)+' won the game'):G.winner===me?'You won the round!':seat(G,G.winner)?who(G.winner)+' won the round':'Round over';
    else if(mine.wait)say='You’ll be dealt in next round';else if(!turn)say=who(G.turn)+'’s turn';
    else if(drawing)say=deep>=0?'You’ll have to use the '+named(G.pile[deep])+' right away':G.draw.length||!five?'Draw, or take a discard':'The deck is empty. Take a discard or end the round.';
    else if(needs)say=`Use the ${named(G.must)} first`;
    else if(fit.size)say=g?'Lay these down, or tap a glowing group':'Tap a glowing group to add '+(pick.length>1?'them':'it');
    else say=!pick.length?'Lay cards down, or pick one to discard':g||pick.length===1?'':'Those don’t make a group yet';
    if(drawing&&deep>=0)B.push(`<button class="go" data-a="deep">Take ${G.pile.length-deep} cards</button><button data-a="undeep">Cancel</button>`);
    if(drawing&&five&&!G.draw.length)B.push('<button data-a="end">End the round</button>');
    if(playing&&g&&!needs)B.push('<button class="go" data-a="meld">Lay down</button>');
    if(playing&&pick.length===1&&G.must===null&&(pick[0]!==G.got||mine.hand.length===1))B.push(`<button class="${fit.size?'':'go'}" data-a="discard">Discard</button>`);
    B.push(skipBtn());if(G.phase==='over')B.push('<button class="go" data-a="scores">See the scores</button>');
    else if(mine.hand.length&&!pick.length&&deep<0)B.push(`<button class="quiet" data-a="sort">Sort by ${keep.sort==='suit'?'number':'suit'}</button>`);
    const pile=five?G.pile:G.pile.slice(-1),off=G.pile.length-pile.length;
    return`<div class="view">${head(five?'Rummy 500':'Rummy',crumb()+', round '+G.round)}
    <div id="foes">${foes.map(p=>`<div class="foe ${G.turn===p.id&&G.phase==='play'?'on':''}" id="p-${p.id}"><span>${esc(p.name)}</span><em aria-label="${p.hand.length} cards">${p.hand.length}</em><small>${five?pts(p.score+(G.phase==='play'?laid(G,p.id):0)).replace('points','pts').replace('point','pt'):p.score?p.score+' pts':''}</small></div>`).join('')}</div>
    <div id="melds">${G.melds.map(m=>`<button class="meld ${fit.has(m.id)?'fit':''}" id="${m.id}" data-a="lay" data-v="${m.id}" aria-label="${ids(m).map(named).join(', ')}">${ids(m).map(i=>pc(i,'span',`data-c="${i}"`)).join('')}</button>`).join('')||'<p>Nothing on the table yet</p>'}</div>
    <div id="piles"><button id="deck" class="${drawing?'on':''}" data-a="draw" aria-label="Draw from the deck, ${G.draw.length} cards left">${back()}<small>${G.draw.length} left</small></button>
    <div id="pile" class="${five?'long':''} ${drawing?'on':''}">${pile.map((i,n)=>pc(i,'button',`data-a="take" data-v="${n+off}" aria-label="Take the ${named(i)}"`,deep>=0&&n>=deep?'sel':'')).join('')}</div></div>
    <p id="news" aria-live="polite">${Game.news()}</p>
    <div id="say">${say}${five&&!mine.wait&&!turn?` <small>You have ${pts(mine.score+(G.phase==='play'?laid(G,me):0))}</small>`:''}</div><div id="acts">${B.join('')}</div>
    ${handRows(byHand(mine.hand),i=>pc(i,'button',`data-a="card" data-v="${i}" aria-label="${named(i)}" aria-pressed="${sel.has(i)}"`,(sel.has(i)?'sel ':'')+(fresher.has(i)?'new':'')),.36)}</div>`;
  },
  painted(){const p=$('#pile.long');if(p)p.scrollLeft=p.scrollWidth},
  changed(old,g){
    const h=seat(g,me)?.hand||[],was=new Set(old&&old.round===g.round?seat(old,me)?.hand:h);
    if(g.turn!==me||g.step==='draw')fresher=new Set();else for(const i of h)if(!was.has(i))fresher.add(i);
    for(const i of sel)if(!h.includes(i))sel.delete(i);if(g.turn!==me||g.step!=='draw')deep=-1;if(g.must!==null&&g.turn===me)sel.add(g.must);
  },
  moved(old,g,e){
    const mine=e.who===me,src=c=>mine?spot(`#hand [data-v="${c}"]`):spot(`#p-${e.who} em`);
    if(e.k==='discard'){const f=src(e.card);return()=>{fly($('#pile .pc:last-child'),f)}}
    if(e.k==='meld'||e.k==='lay'){const f=e.cards.map(src);return()=>{e.cards.forEach((c,n)=>fly($(`#melds [data-c="${c}"]`),f[n],n*50));const m=g.melds.find(m=>ids(m).includes(e.cards[0]));$('#'+m.id)?.scrollIntoView({block:'nearest'})}}
    if((e.k==='draw'||e.k==='take')&&mine){const d=spot('#deck .pc'),was=new Set(seat(old,me).hand),f=new Map(old.pile.map((c,n)=>[c,spot(`#pile [data-v="${n}"]`)]));return()=>{for(const c of seat(g,me).hand)if(!was.has(c))fly($(`#hand [data-v="${c}"]`),e.k==='draw'?d:f.get(c))}}
  },
  loud:['draw','take','deep','meld','lay','discard','end'],
  won:g=>g.winner?g.winner===me:null,
  sounds:{
    draw(){slide()},take(e){slides(e.n||1)},discard(){snap()},
    meld(e){e.cards.forEach((c,n)=>n<8&&snap(n*.07));[587,740,880].forEach((f,i)=>ping(f,.1+i*.08,.13,.24))},
    lay(e){e.cards.forEach((c,n)=>n<8&&snap(n*.07));ping(587,.08,.12,.16);ping(740,.16,.12,.22)}
  },
  scores(){
    const w=G.phase==='over'&&seat(G,G.winner),five=is500(G),c=G.champ&&seat(G,G.champ);
    return`<h2>${c?(c.id===me?'You won the game':esc(c.name)+' won the game'):w?(w.id===me?'You won':esc(w.name)+' won')+' round '+G.round:'Scores'}</h2>${w?`<p>${five?`${w.id===me?'You':esc(w.name)} scored ${w.gain} this round.${c?'':' First to 500 wins.'}`:'Worth '+pts(w.gain)+'.'}</p>`:''}
    <table class="tab"><tr><th>Player</th>${five&&w?'<th>This round</th>':'<th>Rounds won</th>'}<th>Points</th></tr>${[...G.ps].sort((a,b)=>b.score-a.score).map(p=>`<tr><td>${esc(p.name)}</td><td>${five&&w?p.gain:p.wins}</td><td>${p.score}</td></tr>`).join('')}</table>`;
  },
  again:()=>G.champ?'Start a new game':'Deal the next round',
  do:{
    kind(v){keep.kind=v;store();paint()},sort(){keep.sort=keep.sort==='suit'?'rank':'suit';store();paint()},
    card(v,el){const i=+v;if(G.phase!=='play')return;if(sel.has(i))sel.delete(i);else sel.add(i);paint()},
    draw(){if(G.turn!==me||G.step!=='draw')return;if(G.draw.length||!is500(G)){deep=-1;move({do:'draw'})}},
    take(v,el){const at=+v;if(G.turn!==me||G.step!=='draw')return;const n=reach(G,myself(),at);if(!n)return nope(el),$('#news').textContent=is500(G)?`You can’t use the ${named(G.pile[at])} right away, so you can’t go that deep.`:'';if(n===1){deep=-1;return move({do:'take',at,card:G.pile[at]})}deep=at;const x=$('#pile').scrollLeft;paint();$('#pile').scrollLeft=x},
    deep(){const at=deep;deep=-1;move({do:'take',at,card:G.pile[at]})},undeep(){deep=-1;paint()},end(){move({do:'end'})},
    async meld(){const c=[...sel];sel.clear();await move({do:'meld',cards:c})},
    async lay(v){const c=[...sel];if(!c.length||G.turn!==me||G.step!=='play'||!fits(G.melds.find(m=>m.id===v),c))return;sel.clear();await move({do:'lay',cards:c,to:v})},
    async discard(){const c=[...sel][0];sel.clear();await move({do:'discard',card:c})}
  }
};
