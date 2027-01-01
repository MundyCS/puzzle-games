// 3D dice, drawn with six faces each. Roll times come from the game's last move, so a redraw in the middle carries on where it was.
const ROLL=matchMedia('(prefers-reduced-motion:reduce)').matches?0:950;let rollAt=0,rolled=[],rollT=0;
const rolling=()=>Date.now()-rollAt<ROLL;
const TURN={1:'',6:'rotateY(180deg)',3:'rotateY(-90deg)',4:'rotateY(90deg)',2:'rotateX(-90deg)',5:'rotateX(90deg)'};
const TOP={1:2,2:6,3:2,4:2,5:1,6:2},SIDE={1:3,2:3,3:6,4:1,5:3,6:4}; // the faces you see above and beside each number
const cube=v=>`<span class="hop"><span class="cube" style="transform:rotateX(-20deg) rotateY(-17deg) ${TURN[v]}">${[1,2,3,4,5,6].map(n=>`<u class="c${n}"></u>`).join('')}${[1,2,3,4,5,6].map(n=>`<i class="f${n} ${n===TOP[v]?'t':n===SIDE[v]?'s':''}"></i>`).join('')}</span></span>`;
const die=(v,tag='span',k='',more='')=>`<${tag} class="die ${k}" ${more}>${cube(v)}</${tag}>`;
function rolledNow(old,g){ // notices a new roll
  const e=g.ev;if(!old||e?.k!=='roll'||old.ev?.q===e.q)return false;
  rollAt=Date.now();rolled=e.which;clearTimeout(rollT);rollT=setTimeout(()=>{if(G&&mode!=='home')paint()},ROLL+30);return true;
}
function spinDice(){ // after each redraw, puts dice that are still rolling back in the air
  if(!rolling())return;const t=Date.now()-rollAt;
  document.querySelectorAll('#tray .die[data-n]').forEach(d=>{const n=+d.dataset.n;if(!rolled.includes(n))return;
    const h=(k,m)=>((rollAt/7|0)*(n*13+k)*2654435761>>>0)%1000/1000*m,x=(h(3,1)-.5)*150,y=70+h(5,80),len=ROLL-120*((n*7)%4)/4,a=360*(1+(h(7,2)|0)),b=360*(1+(h(9,2)|0)),c=d.querySelector('.cube'),end=c.style.transform.replace('rotateX(-20deg) rotateY(-17deg)','').trim(),go=(el,k,o)=>{const A=el.animate(k,{duration:len,fill:'backwards',...o});A.currentTime=Math.min(t,len)};
    go(c,[{transform:`rotateX(${-20-a}deg) rotateY(${-17+b}deg) ${end}`},{transform:`rotateX(-20deg) rotateY(-17deg) ${end}`}],{easing:'cubic-bezier(.2,.6,.3,1)'});
    go(d.querySelector('.hop'),[{transform:`translate(${x}px,${y}px) scale(1.25)`},{transform:`translate(${x*.35}px,${y*-.35}px) scale(1.12)`,offset:.45},{transform:`translate(${x*.08}px,0) scale(.98)`,offset:.75},{transform:`translate(0,${-6}px)`,offset:.87},{transform:'none'}],{easing:'ease-out'})});
}
const rattle=n=>{for(let i=0;i<4;i++)swish(i*.06,2600+i*300,1700,.22,.05);for(let i=0;i<Math.min(6,n)*2;i++){const t=.3+i*.55/(Math.min(6,n)*2)+Math.random()*.03;swish(t,3600,2400,.3-i*.014,.035);ping(300+Math.random()*120,t,.1,.04,200,'sine')}};
const LAND=ROLL/1000;
