'use strict';
const {sin,cos,abs,exp,hypot,min,max,PI,atan2,sqrt,pow}=Math,TAU=PI*2,dt=1/120;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>((x%n)+n)%n;
function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function near(v,to,d){return v+clamp(to-v,-d,d)}
function assemble(groups){return groups.flatMap((zone,n)=>zone.map(([x,y,...more])=>[x+ORIGINS[n][0],y+ORIGINS[n][1],...more]))}
const ledges=assemble(REGIONS),blades=assemble(SAWS),left=22680,ground=-1215,total=132;
function at(i,t){
  const l=ledges[i]; if(l.length===3)return l;
  const s=(1-cos(t*TAU/l[5]))*.5;return [l[0]+l[3]*s,l[1]+l[4]*s,l[2]];
}
function wheel(s,t){
  const a=s[5]*sin(t*TAU/s[4]+s[6]);return [s[0]-sin(a)*s[3],s[1]+cos(a)*s[3]];
}
const held=new Set(),down=(...keys)=>keys.some(k=>held.has(k));
const verticalAim=()=>Number(down('KeyS','ArrowDown'))-Number(down('KeyW','ArrowUp'));
const axis=()=>Number(down("KeyD","ArrowRight"))-Number(down("KeyA","ArrowLeft"));
let mode,clock,age=0,zone,camX,camY,look,save,best,fails,retry,fade,crowned;
let arts,slowTicks;
let hero,boss,guards,shots,particles,trail,impacts,echoes;

// The hall widens into the arena before the fight triggers. Ease into its
// framing over the approach so a dash across the lip cannot whip the camera.
function updateCamera(snap=false){
  const h=hero,dx=h.x-left;
  const arena=boss.active?1:crowned?0:smooth(-270,140,dx);
  const edge=dx-640,pan=Math.sign(edge)*70*smooth(420,592,abs(edge));
  look=snap?0:mix(look,clamp(h.vx/390,-1,1)*140,1-exp(-dt*2.4));
  const tx=mix(clamp(h.x+look-640,0,left),left+pan,arena);
  const ty=mix(h.y-435,min(ground-545,h.y-245),arena);
  if(snap){camX=tx;camY=ty;return}

  const sy=h.y-camY;
  const rx=12+smooth(420,1210,abs(h.vx))*8;
  const walkY=(h.floor>=0?6:2.6)+smooth(335,215,sy)*10+smooth(435,540,sy)*8;
  const ry=mix(walkY,9+smooth(315,205,sy)*9,arena)+smooth(330,1000,h.vy)*5;

  // Keep the silhouette clear of the HUD even during recoil and chained dives.
  camX=near(camX,mix(camX,tx,1-exp(-dt*rx)),1450*dt);
  camX=clamp(camX,h.x-1196,h.x-84);
  camY=clamp(mix(camY,ty,1-exp(-dt*ry)),h.y-560,h.y-205);
}
function begin(start=0){
  notice=0;updated=false;lastStone=FIRST[start];
  mode='play';clock=0;zone=start;save=best=FIRST[start];fails=0;crowned=false;
  guards=[30,32,34,36,39,41,44,46].map((i,n)=>{
    const [x,y,w]=ledges[i];
    return {anchor:x+w*.58,rx:0,ry:0,recoil:0,x:x+w*.58,base:y-95,y:y-95,kind:[0,1,0,1,1,0,1,0][n],hp:3,timer:1.15,hit:-1,flash:0,post:0,face:1,beat:n};
  });
  boss={active:false};reset();fade=.5;
}
function reset(){
  if(boss.active){boss.active=false;save=47}
  const [x,y,w]=at(save,clock);retry=0;
  slowTicks=0;arts=[];
  hero={wall:0,cling:0,repel:0,brake:0,charge:0,charging:false,focus:0,artLock:0,bloom:0,evade:0,evaded:false,airHits:0,x:save===47?left+122:x+w/2,y,vx:0,vy:0,floor:save,base:y,dir:1,jump:0,dash:0,dashed:false,flown:false,grace:0,
    attack:"",stroke:1,hand:1,arm:-1,cool:0,combo:0,chain:0,queued:0,serial:0,flash:0,slash:0,hp:7,inv:1.2,
    landing:1,launch:1,wing:1,run:0,stride:0,lift:0,pitch:0,rush:0,sweep:0,turn:1,tail:1,face:1};
  clearImpact();Object.assign(hero,{kick:0,stun:0,hurt:0,hurtDir:1,lastImpact:-1});
  for(const e of guards){e.hit=-1;e.recoil=0;e.x=e.anchor}
  particles=[];shots=[];trail=[];impacts=[];echoes=[];
  updateCamera(true);
}
// Input is committed once. Gameplay and enemy clocks stay stopped until the reveal is over.
const paintTime=1.88,fadeAt=2.0,entryTime=2.70;
let titleTime=0,titleHover=-1;
function startTitle(start){
  if(mode!=='cover')return;
  if(start===6&&record)resumeJourney();else begin(start);
  fade=0;
  titleTime=0;mode='coloring';held.clear();trackPointer(null);
  sound('start');
}
function key(k,press){
  const h=hero;
  if(!press){
    held.delete(k);
    if(k==='KeyU'&&h.charging){
      h.charging=false;
      if(mode==='play'&&retry<=0&&h.stun<=0&&h.charge>=.52){
        h.queued=h.cool=0;swing(h,true);spray(17,h.x+h.hand*54,h.y-32,'#ffda84');
      }
      h.charge=0;
    }
    if(k==='Space'&&h.vy< -315&&h.dash<=0&&h.flash<=0)h.vy*=.54;
    return;
  }
  if(mode==='coloring'||held.has(k))return;
  held.add(k);
  if(mode!=='play'){
    if(mode==='cover'&&record&&k==='KeyC'){startTitle(6);return}
    if((mode==='won'&&k==='Escape')||(mode==='pause'&&['Enter','Space','Escape'].includes(k)))mode='play';
    else if(['Enter','Space','Digit2','Numpad2'].includes(k)&&mode!=='pause'){
      if(mode==='cover'){startTitle(k.endsWith('2')?3:0);return}
      begin(k.endsWith('2')?3:0);sound('start');
    }
    return;
  }
  if(k==='Escape'){pauseGame();return}
  if(retry>0)return;
  if(k==='KeyR'&&!boss.active){returnToStone();return}
  if(k==='KeyF'||k==='KeyI'){spend(h,k==='KeyI');return}
  if(k==='KeyU'&&h.stun<=0&&h.dash<=0){
    h.queued=0;h.charging=true;h.charge=0;return;
  }
  if(k==='Space')h.jump=.13;
  if(['KeyL','KeyJ','KeyZ'].includes(k)){
    h.queued=.15;h.spin=k==='KeyL';h.aim=verticalAim();h.side=axis();
  }
  if(['KeyK','KeyX','ShiftLeft','ShiftRight'].includes(k)&&!h.dashed){
    h.evaded=false;h.charging=false;h.charge=0;
    h.kick=h.stun=h.slash=h.cool=0;h.stroke=1;h.dir=axis()||h.dir;h.dash=.145;h.dashed=true;h.vx=h.dir*1210;h.vy=0;sound('wind');spray(10);
  }
}
function pauseGame(){
  held.clear();hero.charging=false;hero.charge=0;hero.queued=hero.jump=0;
  mode='pause';storeJourney(true);
}
function swing(h,charged=false){
  // Preserve short chords through the input buffer. A held J reads direction anew on each swing.
  const queued=h.queued>0,spin=queued&&h.spin;
  const aim=queued&&h.aim?h.aim:verticalAim();
  h.hand=(queued&&h.side)||h.dir;
  h.queued=0;h.serial++;h.stroke=h.slash=0;h.cool=.29;
  if(charged){h.attack='charge';h.cool=.5;h.chain=0;h.vx=h.hand*505}
  else if(spin){h.attack='spin';h.cool=.62}
  else if(aim){
    const upper=h.dash>0&&aim<0;
    if(h.dash>0){h.dash=0;h.vx=h.dir*390}
    h.attack=upper?'upper':aim<0?'rise':'dive';
    if(upper){h.vy=-500;h.floor=-1;h.grace=0;h.launch=0;h.cool=.4}
    h.groundChop=h.floor>=0&&h.jump<=0;
    if(aim>0)h.slash=.222;
  }else if(h.dash>0)h.attack='lunge';
  else{
    h.combo=h.chain>0?h.combo%3+1:1;h.chain=.61;h.attack='cut';
    if(h.combo===3)h.cool=.41;
  }
  sound('slash');
}
// Each pose defines length, start angle, signed sweep, and grip height above the feet.
// Animation and collision use this single set of dimensions.
const bladesByMove={
  cut:[127,-1.24,2.23,32],second:[127,1.22,-2.61,32],third:[163,-1.9,3,32],
  rise:[178,-.24,-2.66,32],dive:[105,.16,2.75,5],chop:[106,-.38,2.22,31],
  upper:[199,.16,-2.81,30],charge:[210,-1.72,2.85,32],
  lunge:[208,-.32,.59,32],spin:[132,-1.37,TAU*1.23,32]
};
function swingShape(h){
  if(h.attack==='cut')return h.combo===3?bladesByMove.third:h.combo===2?bladesByMove.second:bladesByMove.cut;
  if(h.attack==='dive'&&h.groundChop)return bladesByMove.chop;
  return bladesByMove[h.attack];
}
function spray(n,x=hero.x,y=hero.y-13,color=null){
  for(let i=0;i<n;i++){
    const a=Math.random()*TAU,v=55+Math.random()*(color?260:120);
    particles.push({x,y,vx:cos(a)*v,vy:sin(a)*v-105,t:.22+Math.random()*.34,color});
  }
}
function miss(){
  if(retry>0)return;
  retry=.48;hero.stroke=1;fails++;sound('drop');spray(24);
}
function bounce(x,y,r,arm){
  const h=hero;if(h.floor>=0||h.slash<=0||y<h.y+13||abs(x-h.x)>r+48)return false;
  const ox=clamp(x-h.x,-39,39),px=h.x+ox,py=h.y+57+clamp(y-h.y-57,-36,37-abs(ox)*.31);
  if(hypot(px-x,py-y)>r+5)return false;
  h.arm=arm;h.stroke=max(.105,h.stroke);h.flash=.26;h.cool=.12;h.vy=-835;
  h.slash=h.jump=h.grace=h.wing=0;h.ripple=[h.x,h.y];h.dashed=h.flown=false;
  if(arm!==-2){mark(px,py,1.07);shock(0,1.8,h.hand);sound('impact')}
  spray(17,px,py,'#ffe6a2');return true;
}
function damage(x,y,r){
  const h=hero,t=h.stroke;
  if(!h.attack)return 0;
  const [reach,start,sweep,grip]=swingShape(h);
  const dx=(x-h.x)*h.hand,dy=y-h.y+grip;
  if(h.attack==='spin')return t>=.04&&t<=.305&&hypot(dx,dy)<=reach+r+6?4:0;
  if(t<.022||t>.222)return 0;
  if(h.attack==='dive'&&h.floor<0)return bounce(x,y,r,-2)?3:0;
  if(h.attack==='dive'&&dy< -r*.48)return 0;
  // Sweep the blade from its initial angle to its current angle. Test the nearest
  // point on the sector, including the hilt and tip, with a small edge allowance.
  const pad=r+10;
  if(dx*dx+dy*dy>(reach+pad)**2)return 0;
  const end=start+sweep*smooth(0,.17,t),angle=atan2(dy,dx);
  const a=clamp(angle,min(start,end),max(start,end));
  const ux=cos(a),uy=sin(a),along=clamp(ux*dx+uy*dy,0,reach);
  if((dx-ux*along)**2+(dy-uy*along)**2>pad*pad)return 0;
  if(h.attack==='cut')return h.combo===3?3:2;
  return h.attack==='charge'?7:h.attack==='upper'?5:h.attack==='lunge'?4:3;
}
function catchWall(h,lastX,d){
  if(h.floor>=0||h.repel>0||h.stun>0||d!==1||h.vy<0)return;
  for(const i of wallEdges){
    const [x,y]=ledges[i],lip=x-15;
    if(h.y<=y+2||h.y>y+wallDepth+15||h.x<lip-3||lastX>lip+8)continue;
    h.x=lip;h.vx=h.dash=0;h.vy=min(h.vy,87);
    h.wall=.088;h.flown=h.dashed=false;h.grace=0;
    return;
  }
}
function move(h){
  h.artLock=max(0,h.artLock-dt);h.bloom=max(0,h.bloom-dt);h.evade=max(0,h.evade-dt);
  h.repel=max(0,h.repel-dt);h.wall=max(0,h.wall-dt);
  if(h.charging){
    const ready=h.charge>=.52;
    h.charge=min(.52,h.charge+dt);
    if(!ready&&h.charge>=.52){spray(8,h.x,h.y-33,'#ffdc86');sound('touch')}
  }
  h.stroke+=dt;h.slash=max(0,h.slash-dt);h.cool=max(0,h.cool-dt);h.flash=max(0,h.flash-dt);h.queued-=dt;h.chain-=dt;
  h.stun=max(0,h.stun-dt);const d=h.stun>0?0:axis();if(d&&h.dash<=0)h.dir=d;
  if(!h.charging&&h.cool<=0&&(h.queued>0||down('KeyJ','KeyZ')))swing(h);
  const prev=h.floor;
  if(prev>=0){
    const a=at(prev,clock),b=at(prev,clock-dt);h.x+=a[0]-b[0];h.y+=a[1]-b[1];h.grace=.102;
  }
  h.grace-=dt;h.jump-=dt;
  if(h.dash>0){h.dash-=dt;if(h.dash<=0)h.vx=h.dir*390}
  else{
    if(h.repel<=0)h.vx=near(h.vx,d*390,(prev>=0?5300:3700)*dt);
    if(h.stun<=0&&h.jump>0&&h.wall>0){
      h.wall=h.jump=h.grace=h.launch=0;h.repel=.09;
      h.vx=-280;h.vy=-790;h.dir=-1;h.flown=h.dashed=false;
      spray(12,h.x+10,h.y-24,'#ffe4a1');sound('leap');
    }else if(h.stun<=0&&h.jump>0&&(h.grace>0||!h.flown)){
      if(h.grace<=0){h.flown=true;h.wing=0;h.ripple=[h.x,h.y];sound('air');spray(15)}else{sound('leap');spray(6)}
      h.jump=h.grace=h.launch=0;h.vy=-755;
    }
    h.vy=min(1050,h.vy+1930*dt);
  }
  const old=h.y,lastX=h.x;
  let recoil=h.kick*dt;
  if(prev>=0&&h.hurt<=0){
    const [edge,,w]=at(prev,clock);
    recoil=clamp(recoil,min(0,edge+2-h.x),max(0,edge+w-2-h.x));
  }
  h.kick*=exp(-14*dt);
  h.x=clamp(h.x+h.vx*dt+recoil,25,left+1255);h.y+=h.vy*dt;h.floor=-1;
  if(h.vy>=0)for(let i=0;i<ledges.length;i++){
    const l=ledges[i];if(h.x<l[0]-8||h.x>l[0]+l[2]+(l[3]||0)+8)continue;
    const [x,y,w]=at(i,clock);if(h.x<x-8||h.x>x+w+8)continue;
    if(old<=(i===prev?y:at(i,clock-dt)[1])+.5&&h.y>=y-.01){
      h.wall=h.airHits=0;h.y=h.base=y;h.vy=h.slash=0;h.floor=save=i;best=max(i,best);
      if(prev<0){h.landing=0;sound('touch');spray(5)}
      if(h.dash<=0)h.dashed=h.flown=false;break;
    }
  }
  catchWall(h,lastX,d);
  if(h.y>h.base+436)miss();
  for(const s of blades){
    if(abs(h.x-s[0])>300)continue;
    const [x,y]=wheel(s,clock);
    if(bounce(x,y,s[2],s[0]))break;
    if(h.flash<.15&&hypot(h.x-x,clamp(y,h.y-48,h.y-11)-y)<s[2]+7){miss();break}
  }
  if(retry<=0){combat(h);storeJourney()}
}
function step(){
  if(mode==='pause')return;
  if(mode==='coloring'){
    age+=dt;titleTime+=dt;
    if(titleTime>=entryTime-1e-7)mode='play';
    return;
  }
  notice=max(0,notice-dt);
  if(slowTicks>0&&(--slowTicks)%3!==0)return;
  impactStep(hero);
  if(holdTicks>0){holdTicks--;return}
  age+=dt;fade=max(0,fade-dt);
  if(mode==='play'){
    clock+=dt;
    if(retry>0){retry-=dt;if(retry<=0){reset();fade=.24}}
    else{move(hero);updateCamera()}
    zone=0;while(hero.x>=SEAMS[zone])zone++;
  }
  for(const list of [particles,echoes,trail])for(let i=list.length-1;i>=0;i--){
    const s=list[i];s.t-=dt;
    if(s.t<=0)list.splice(i,1);
    else if(list===particles){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=430*dt}
  }
  if(hero.dash>0&&retry<=0)trail.push({x:hero.x,y:hero.y,face:hero.dir,t:.166});
  advancePose(hero);
}
