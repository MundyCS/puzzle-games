let alone=false;
const mySeat=()=>at(G,me),sideOf=i=>(i-mySeat()+4)%4,team=i=>i%2===mySeat()%2?'us':'them';
const symbol=n=>`<span class="s${n}">${su(n)}</span>`;
const teamName=t=>[t,t+2].map(i=>who(G.ps[i].id)).sort((a,b)=>(b==='You')-(a==='You')).join(' and ');
const Game={
  slug:'euchre',title:'Euchre',seats:4,fan:[8,22,36,26,23],late:'You’ll take over a hand from the computer.',
  full:g=>g.phase==='lobby'?g.ps.length>=4:!g.ps.some(p=>p.bot),count:g=>g.ps.length+(g.ps.length===1?' player':' players'),
  pace:g=>g.step==='play'?(g.won>=0?2300:1100):g.trick.length?1000:1400,skipText:()=>`Play for ${who(G.turn)}`,
  help:`<p>Two teams of two. Partners sit across from each other. First team to 10 points wins.</p><p><b>Cards:</b> 9 up to ace, five each. One suit is trump and beats the rest. The jack of trump is the highest card. The other jack of the same color is second highest, and it counts as a trump card.</p><p><b>Picking trump:</b> one card is turned up. Going around, each player can order it up, which makes its suit trump and puts it in the dealer’s hand, or pass. If everyone passes, you go around again and can name any other suit.</p><p><b>Playing:</b> the highest card takes the trick, and its player leads the next one. You have to follow the suit that was led if you can. Cards you can play stand up a little.</p><p><b>Points:</b> the team that picked trump gets 1 point for three or four tricks and 2 for all five. If they get fewer than three, the other team gets 2.</p><p><b>Going alone:</b> if your hand is great, turn on Alone before you pick trump. Your partner sits out, and taking all five tricks is worth 4.</p>`,
  lobby(){
    const n=G.ps.length,me0=G.spot.indexOf(me),b=i=>{const p=G.spot[i]&&seat(G,G.spot[i]);return`<button class="${p?(p.id===me?'me':''):'free'}" data-a="sit" data-v="${i}">${p?(p.id===me?'You':esc(p.name)):'Computer'}</button>`};
    return`<div class="panel"><div class="teams"><div><h3>${me0%2?'Their team':'Your team'}</h3>${b(0)}${b(2)}</div><div><h3>${me0%2?'Your team':'Their team'}</h3>${b(1)}${b(3)}</div></div><p style="margin:14px 0 0">Tap a seat to move there.${n<4?' The computer plays any seat that’s still empty.':''}</p><button class="big go" data-a="start">Deal the cards</button></div>
    <div class="panel" style="padding-block:10px"><button class="sw" role="switch" aria-checked="${G.opt.stick}" data-a="opt" data-v="stick"><span>Stick the dealer<small>If everyone passes twice, the dealer has to pick trump. Otherwise the cards are dealt again.</small></span></button></div>`;
  },
  news(){
    const e=G.ev;if(!e)return'';const W=who(e.who),go=e.alone?' and '+(e.who===me?'are':'is')+' going alone':'';
    const c=i=>RANK[rank(i)]+symbol(suit(i));
    return{deal:()=>(e.again?'Everyone passed. ':'')+who(G.ps[G.dealer].id)+(G.ps[G.dealer].id===me?' deal.':' deals.'),join:()=>W+(W==='You'?' are':' is')+' in.',left:()=>esc(e.name)+' left.'+(e.now?` ${e.now}, a computer player, took over.`:''),pass:()=>W+' passed.'+(e.down?' The card is turned down.':''),order:()=>`${W} ordered up ${symbol(G.trump)}${go}.`,name:()=>`${W} picked ${symbol(G.trump)}${go}.`,drop:()=>W+' picked up the card.',play:()=>e.won?`${who(e.won)} took the trick.`:`${W} played ${c(e.card)}.`}[e.k]?.()||'';
  },
  table(){
    const m=mySeat(),mine=myself(),turn=G.phase==='play'&&G.turn===me,can=new Set(turn?(G.step==='play'?legal(G,mine):G.step==='drop'?mine.hand:[]):[]),B=[],d=G.dealer===m,stuck=G.step==='bid2'&&d&&G.opt.stick;
    let say;
    if(G.phase==='over')say=G.champ>=0?(team(G.champ)==='us'?'Your team won the game!':'They won the game'):team(G.last.win)==='us'?'Your team scored '+G.last.pts:'They scored '+G.last.pts;
    else if(!turn)say=G.out===m?'Your partner is going alone':who(G.turn)+'’s turn';
    else say={bid1:d?'Pick it up?':'Order it up to '+who(G.ps[G.dealer].id)+(sideOf(G.dealer)===2?', your partner?':'?'),bid2:stuck?'You’re stuck. Pick trump.':'Pick trump, or pass',drop:'Pick a card to throw away',play:lead(G)?'You lead':'Your turn'}[G.step];
    if(turn&&G.step==='bid1')B.push(`<button class="go" data-a="order">${d?'Pick it up':'Order it up'}</button><button data-a="pass">Pass</button>`);
    if(turn&&G.step==='bid2')B.push([0,1,3,2].filter(t=>t!==G.turned).map(t=>`<button class="su s${t}" data-a="name" data-v="${t}" aria-label="${Cap(SUITS[t])}">${su(t)}</button>`).join('')+(stuck?'':'<button data-a="pass">Pass</button>'));
    if(turn&&/^bid/.test(G.step))B.push(`<button class="quiet" data-a="alone" aria-pressed="${alone}">Alone${alone?': on':''}</button>`);
    B.push(skipBtn());if(G.phase==='over')B.push('<button class="go" data-a="scores">See the scores</button>');
    const pos=[1,2,3].map(r=>{const i=(m+r)%4,p=G.ps[i];return`<div class="pos ${G.phase==='play'&&G.turn===p.id?'on':''} ${G.out===i?'out':''}" id="p${r}"><span>${esc(p.name)}</span><small>${[r===2?'Partner':'',G.dealer===i?'Dealer':'',G.out===i?'Sitting out':''].filter(Boolean).join(', ')||(p.bot?'Computer':'&nbsp;')}</small></div>`}).join('');
    const order=[...mine.hand].sort((a,b)=>{const k=i=>{const s=eff(i,G.trump);return(s===G.trump?-1:[0,1,3,2].indexOf(s))*1000-power(i,G.trump,suit(i))};return k(a)-k(b)});
    const us=m%2,sc=(t,n)=>`<div><span>${n}</span><b>${G.score[t]}</b><small>${G.tricks[t]} ${G.tricks[t]===1?'trick':'tricks'}${G.maker%2===t&&G.maker>=0?', called it':''}</small></div>`;
    return`<div class="view">${head('Euchre',crumb()+', hand '+G.round)}<div id="score">${sc(us,'Your team')}${sc(1-us,'Their team')}</div>
    <div id="felt">${G.trump!==null?`<div id="trump" class="s${G.trump}">${su(G.trump)}Trump</div>`:''}${pos}<div class="on-table">${G.up!==null&&/^bid/.test(G.step)?(G.step==='bid1'?pc(G.up,'span','id="up"'):back('id="up"')):''}${G.trick.map(([i,c])=>pc(c,'span',`id="c${c}"`,`t${sideOf(i)} ${G.won===i?'win':''}`)).join('')}</div></div>
    <p id="news" aria-live="polite">${Game.news()}</p><div id="say">${say}${d&&G.phase==='play'&&G.step!=='play'?' <small style="font-size:15px;font-weight:600">You’re the dealer</small>':''}</div><div id="acts">${B.join('')}</div>
    ${handRows(order,i=>pc(i,'button',`data-a="card" data-v="${i}" aria-label="${named(i)}"`,can.size?can.has(i)?'yes':'no':''))}</div>`;
  },
  changed(old,g){if(!/^bid/.test(g.step)||old?.round!==g.round)alone=false},
  moved(old,g,e){
    if(e.k==='play'){const i=g.trick.at(-1)[0],r=(i-at(g,me)+4)%4,f=e.who===me?spot(`#hand [data-v="${e.card}"]`):spot('#p'+r);return()=>{fly($('#c'+e.card),f);}}
    if(e.k==='order'){const f=spot('#up');return()=>{const c=g.got,el=$(`#hand [data-v="${c}"]`);if(el)fly(el,f)}}
  },
  loud:['practice','order','name','pass','card'],
  won:g=>g.last.win===mySeat()%2,
  sounds:{
    pass(){ping(210,0,.2,.07,150,'sine');ping(210,.11,.16,.07,150,'sine')}, // two knocks on the table
    order(e){slide();Game.sounds.name(e)},drop(){slide()},
    name(e){[523,659,784].forEach((f,i)=>ping(f,.06+i*.07,.13,.26));if(e.alone)ping(1047,.3,.15,.45)},
    play(e,g,over){snap();if(!e.won||over)return;const us=g.ps.findIndex(p=>p.id===e.won)%2===mySeat()%2;(us?[784,1047]:[392,330]).forEach((f,i)=>ping(f,.2+i*.09,.12,.2))}
  },
  scores(){
    const l=G.phase==='over'&&G.last,us=mySeat()%2,made=l&&l.n>2,T=l&&(l.win===us?'Your team':'Their team');
    return`<h2>${G.champ>=0?(G.champ===us?'Your team won the game':'They won the game'):l?`${T} scored ${l.pts}`:'Scores'}</h2>${l?`<p>${Cap(teamName(G.maker%2))} picked trump and took ${l.n} of 5 tricks${G.alone?', going alone':''}.${made?'':' That’s a euchre.'}</p>`:''}
    <table class="tab"><tr><th>Team</th><th>Points</th></tr>${[us,1-us].map(t=>`<tr><td>${teamName(t)}</td><td>${G.score[t]}</td></tr>`).join('')}</table>${G.champ>=0?'':'<p>First to 10 wins.</p>'}`;
  },
  again:()=>G.champ>=0?'Start a new game':'Deal the next hand',
  do:{
    sit(v){move({do:'sit',at:+v})},order(){move({do:'order',alone})},pass(){move({do:'pass'})},name(v){move({do:'name',suit:+v,alone})},alone(){alone=!alone;paint()},
    card(v,el){const i=+v;if(G.turn!==me||G.phase!=='play')return;if(G.step==='drop')return move({do:'drop',card:i});if(G.step!=='play')return;if(!legal(G,myself()).includes(i))return nope(el);move({do:'play',card:i})}
  }
};
