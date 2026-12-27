// One checkpoint per browser. Only stable game state survives a reload.
const slot='feather-court:journey:1';
let writable=true,record=readJourney(),lastStone=-1,notice=0,updated=false;
function areaFor(i){
  let n=0;
  while(i>=FIRST[n+1])n++;
  return n;
}
function readJourney(){
  let raw;
  try{raw=localStorage.getItem(slot)}catch{writable=false;return null}
  if(!raw)return null;
  try{
    const s=JSON.parse(raw);
    const valid=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
    if(s.v!==1||!valid(s.stone,0,47)||!valid(s.best,s.stone,47)||!valid(s.hp,1,7)||
       !valid(s.focus,0,100)||!valid(s.fails,0,9999999)||typeof s.won!=='boolean'||
       (s.won&&s.best!==47)||!Array.isArray(s.guards)||s.guards.length!==8||
       !s.guards.every(hp=>valid(hp,0,3)))return null;
    return s;
  }catch{return null}
}
function resumeJourney(){
  const s=record;
  begin(areaFor(s.stone));
  save=lastStone=s.stone;best=s.best;fails=s.fails;crowned=s.won;
  reset();
  hero.hp=s.hp;hero.focus=s.focus;
  guards.forEach((e,i)=>{e.hp=s.guards[i]});
  camX=clamp(hero.x-425,0,left);camY=hero.y-474;
}
function storeJourney(force=false){
  if(!writable||retry>0||hero.hp<=0)return;
  const moved=save!==lastStone;
  if(!moved&&!updated&&!force)return;
  // Quitting at the title or just sampling a start point preserves the previous run.
  if(!moved&&!updated&&record&&best===FIRST[areaFor(best)]&&best!==record.stone)return;
  const s={v:1,stone:save,best,fails,won:crowned,hp:boss.active?7:hero.hp,
    focus:boss.active?0:hero.focus,guards:guards.map(e=>max(0,e.hp))};
  try{
    localStorage.setItem(slot,JSON.stringify(s));
    record=s;lastStone=save;updated=false;
    if(moved&&(FIRST.includes(save)||save===47))notice=1.3;
  }catch{writable=false}
}
function returnToStone(){
  const {hp,focus,inv}=hero;
  reset();
  Object.assign(hero,{hp,focus,inv});
}
