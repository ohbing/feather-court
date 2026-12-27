const moves=['潮珠','坠钟','掠影','雨幕','星环'];
const artCost=50;
function earn(h,n){h.focus=min(100,h.focus+n)}
function spend(h,heal){
  if(h.focus<artCost||h.artLock>0||h.stun>0||h.charging||h.dash>0||heal&&h.hp===7)return;
  h.focus-=artCost;h.artLock=.45;
  if(heal){
    h.hp++;h.bloom=.46;updated=true;sound('air');spray(14,h.x,h.y-28,'#89ffda');
  }else{
    const dir=axis()||h.dir;
    arts.push({x:h.x,y:h.y-56,vx:dir*825,t:.87,hit:new Set()});
    h.kick=-dir*124;sound('wind');
  }
}
function moveArts(h){
  for(let i=arts.length-1;i>=0;i--){
    const a=arts[i];a.x+=a.vx*dt;a.t-=dt;
    if(a.t<=0){arts.splice(i,1);continue}
    for(const e of guards){
      if(e.hp<=0||a.hit.has(e)||abs(e.x-a.x)>57||abs(e.y-a.y)>100)continue;
      a.hit.add(e);e.hp=0;e.recoil=.4;e.rx=Math.sign(a.vx)*40;e.ry=-16;
      mark(e.x,e.y,1.2);sound('impact');defeated(h,e);
    }
    const b=boss;
    if(!b.active||b.state==='end'||a.hit.has(b))continue;
    if(hitFigure(bossPose(b),(x,y,r)=>max(0,abs(x-a.x)-29)**2+max(0,abs(y-a.y)-68)**2<=r*r)){
      a.hit.add(b);mark(a.x,a.y,1.5);shock(4,3,Math.sign(a.vx));sound('impact');
      hurtBoss(b,10,1);
    }
  }
}
function defeated(h,e){
  updated=true;h.hp=min(7,h.hp+1);spray(22,e.x,e.y,e.kind?'#adfcff':'#ffbe70');
}
function wound(h,x=h.x+h.dir,vx=0){
  if(h.dash>0&&h.dash>.055&&!h.evaded&&h.inv<=0&&retry<=0){
    h.evaded=true;h.evade=.34;h.inv=.32;slowTicks=24;earn(h,12);
    mark(h.x,h.y-26,.78);sound('air');spray(16,h.x,h.y-30,'#a6ffff');
  }
  if(h.inv>0||h.dash>0||h.flash>.12||retry>0)return;
  h.charging=false;h.charge=h.wall=0;
  h.inv=1.02;h.hp--;takeHit(h,x,vx);spray(9);
  if(!h.hp)miss();else sound('drop');
}
function launch(x,y,angle,speed,r=13,kind=0){
  shots.push({x,y,vx:speed*cos(angle),vy:speed*sin(angle),r,kind,age:0});
}
function sentinels(h){
  for(const e of guards){
    e.recoil=max(0,e.recoil-dt);
    const push=displacement(e);
    e.x=e.anchor+e.rx*push;
    if(e.hp<=0){e.y=e.base+sin(e.anchor+clock*2.6)*23+e.ry*push;continue}
    if(abs(e.x-h.x)>1000)continue;
    const flying=abs(e.x-h.x)<=660;
    if(flying){e.timer-=dt;e.face=near(e.face,e.x<h.x?-1:1,dt*10)}
    e.flash=max(0,e.flash-dt);e.post=max(0,e.post-dt);
    const wind=smooth(.68,.06,e.timer);
    e.beat+=(e.kind?12:9)*dt*(1+wind*.42);
    e.y=e.base+sin(e.anchor+clock*2.6)*23-8*wind+sin(e.beat)*2+e.ry*push;
    if(!flying)continue;
    const power=e.hit===h.serial?0:damage(e.x,e.y,33);
    if(power){
      e.hit=h.serial;e.hp-=power;e.flash=.15;thrust(e,e.x,e.y,power);
      if(e.hp<=0){
        defeated(h,e);continue;
      }
    }
    if(e.flash>0)continue;
    if(e.timer<=0){
      const aim=atan2(h.y-30-e.y,h.x-e.x);
      launch(e.x,e.y,aim,e.kind?210:235,13,e.kind?1:0);e.post=.24;e.timer=2.2;
    }
    if(hypot(e.x-h.x,e.y-h.y+32)<39)wound(h,e.x);
  }
}
function state(s){
  boss.state=s;boss.age=0;boss.ox=boss.x;boss.oy=boss.y;
}
function nextMove(h,b){
  const order=b.phase===1?[0,1,2,3,4]:[4,3,1,2,0,1,3];
  b.move=order[b.turn++%order.length];
  const x=clamp(h.x,left+125,left+1155),side=x<left+640?1:-1;
  b.dx=[x+side*345,x,left+(side===1?1135:145),x+side*203,left+640][b.move];
  b.dy=ground-[182,329,95,193,227][b.move];
  b.columns=[];
  for(let i=-4;i<=4;i++){
    const u=h.x+i*(b.phase===2?151:206);if(u>left+8&&u<left+1272)b.columns.push(u);
  }
  b.face=b.dx>x?1:-1;state('shift');
}
function cast(h,b){
  state('cast');
  if(b.move===2){sound('sweep');shock(0,2.7,-b.face)}
  else if(b.move===1)sound('wind');
  else {sound('surge');shock(0,b.move===4?2.8:1.8,b.face)}
  const speed=b.phase===1?1:1.22,n=b.phase;
  if(b.move===0){
    const aim=atan2(h.y-32-b.y,h.x-b.x);
    for(let i=-n;i<=n;i++)launch(b.x,b.y,aim+i*.29,275*speed,14,i?0:1);
  }else if(b.move===3){
    for(const x of b.columns)launch(x,ground-525,PI/2,585*speed,15,2);
  }else if(b.move===4){
    const count=n===1?8:12;
    for(let i=0;i<count;i++)launch(b.x,b.y,i*TAU/count+.14,223*speed,12);
  }
}
// Local to the painted figure. Sash, aura and afterimages never deal contact damage.
const bossParts=[[-18,-18,61],[-14,58,69],[-21,-88,49],[52,72,44],[-76,-40,32],[43,-17,33],[21,-89,32]];
const bossTilt=b=>(b.state==='cast'?(b.move===1?-.26:.15):.028*sin(clock*2.1))*b.face;
// Use one pose for melee, the ranged crescent and the painted boss, including recoil.
function bossPose(b){
  const t=b.age,shift=displacement(b),broken=b.state==='break';
  const bow=broken?smooth(0,.22,t)*(1-smooth(1.08,1.32,t)):0;
  return {x:b.x+b.rx*shift+(broken?sin(t*58)*exp(-t*9.5)*6*b.face:0),
    y:b.y+b.ry*shift+(12+2.5*sin(t*7))*bow,
    angle:bossTilt(b)-.24*bow*b.face,sx:b.face*(1+.05*bow),sy:1-.07*bow};
}
function hitFigure(p,test){
  const u=cos(p.angle),v=sin(p.angle);
  for(const [x,y,r] of bossParts){
    const dx=x*p.sx,dy=y*p.sy;
    if(test(p.x+u*dx-v*dy,p.y+v*dx+u*dy,r))return true;
  }
  return false;
}
function hurtBoss(b,power,force){
  b.flash=.14;b.life=max(0,b.life-power);
  if(!b.life||b.life<=total/2&&b.phase===1){
    shots=[];b.lock=0;b.still=0;b.poise=0;sound('start');
    if(!b.life){state('end');return}
    b.phase=2;b.turn=0;state('burst');shock(0,3.5,b.face);sound('slam');return;
  }
  if(b.state==='burst'||b.state==='break'||b.recover>0)return;
  b.poise+=force;
  if(b.poise>=2){
    b.poise=0;b.recover=4;state('break');mark(b.x,b.y,1.6);shock(7,4,b.face);
  }
}
// The rain gathers where the player has been standing. Once marked it never tracks.
function undertow(h,b){
  b.wake=max(0,b.wake-dt);
  if(b.lock>0){
    b.lock=max(0,b.lock-dt);
    if(!b.lock){
      sound('surge');shock(0,2.6,b.face);b.wake=.32;mark(b.mark,ground-43,1.36);spray(15,b.mark,ground-3,'#ffa355');sound('impact');
      b.still=0;b.anchor=h.x;
      if(abs(h.x-b.mark)<59)wound(h,b.mark);
    }
  }else if(abs(h.x-b.anchor)>54){b.anchor=h.x;b.still=0}
  else if((b.still+=dt)>(b.phase===1?1.30:1.1)){
    b.mark=h.x;b.lock=.84;
  }
}
function strikeBoss(h,b,pose){
  if(b.hit===h.serial||!h.attack||h.stroke>.305)return;
  hitFigure(pose,(px,py,r)=>{
    const power=damage(px,py,r);
    if(!power)return false;
    b.hit=h.serial;thrust(b,px,py,power,true);
    hurtBoss(b,power,h.attack==='charge'?1:h.attack==='upper'?.5:0);
    return true;
  });
}
// The bright crest and base are dangerous. The low spray trailing behind is clear.
const waveBox=[-104,-71,154,104];
function touchesWave(h,s){
  const dx=(h.x-s.x)*Math.sign(s.vx),dy=h.y-s.y;
  const crest=clamp(dy-32,-35,-4);
  const lineX=-crest*.55-10;
  const bodyY=clamp(crest,dy-46,dy-14);
  return (dx-lineX)**2+(bodyY-crest)**2<=33**2 ||
    (dx+23)**2+clamp(0,dy-46,dy-14)**2<=29**2;
}
function fight(h,b){
  h.x=clamp(h.x,left+32,left+1248);
  b.recoil=max(0,b.recoil-dt);b.age+=dt;b.recover=max(0,b.recover-dt);b.flash=max(0,b.flash-dt);
  const t=b.age,fast=b.phase===2;
  b.slam=max(0,(b.slam||0)-dt);
  if(b.state==='end'){
    if(t>1.13){b.active=false;crowned=true;mode='won';h.vx=h.vy=0;updated=true}
    return;
  }
  if(b.state!=='burst')undertow(h,b);
  if(retry>0)return;
  if((b.state==='shift'||(b.state==='cast'&&[1,2].includes(b.move)))&&(!echoes.length||echoes.at(-1).t<.149)){
    echoes.push({x:b.x,y:b.y,face:b.face,t:.19});
  }
  switch(b.state){
    case 'shift':
      b.x=mix(b.ox,b.dx,smooth(0,.48,t));b.y=mix(b.oy,b.dy,smooth(0,.48,t));
      if(t>.48){state('warn');if(b.move===1)sound('toll')}
      break;
    case 'warn':
      b.x=b.dx;b.y=b.dy-9*sin(t*4);
      if(t>(fast?.67:.88))cast(h,b);
      break;
    case 'cast':
      if(b.move===1){
        b.y=mix(b.oy,ground-80,smooth(0,.24,t));
        if(t>=.24){
          b.slam=.46;b.slamX=b.x;
          sound('slam');sound('impact');shock(0,fast?5:4.3,b.face);
          for(const d of [-1,1]){
            launch(b.x,ground-24,d===1?0:PI,382,20,3);
            if(fast)launch(b.x+151*d,ground-513,PI/2,330,14,2);
          }
          state('rest');
        }
      }else if(b.move===2){
        b.x=mix(b.ox,left*2+1280-b.ox,smooth(0,.92,t));if(t>.92)state('rest');
      }else{
        b.y=mix(b.oy,ground-95,smooth(0,.49,t));if(t>.49)state('rest');
      }break;
    case 'break':
      b.y=mix(b.oy,ground-91,smooth(0,.25,t));if(t>1.32)nextMove(h,b);break;
    case 'rest':
      b.y=b.oy+7*sin(4*t);if(t>(fast?.94:1.46))nextMove(h,b);break;
    case 'burst':
      b.x=mix(b.ox,left+640,smooth(0,1.2,t));b.y=mix(b.oy,ground-295,smooth(0,1.2,t));
      if(t>=1.34)nextMove(h,b);break;
  }
  const pose=bossPose(b),{x,y}=pose;
  strikeBoss(h,b,pose);
  if(b.state==='cast'&&[1,2].includes(b.move)&&hypot(x-h.x,y-h.y+37)<93)wound(h,x,b.dx-b.ox);
}
function combat(h){
  h.inv=max(0,h.inv-dt);
  moveArts(h);if(crowned)return;
  sentinels(h);
  if(!boss.active&&h.x>left+90&&h.floor===47){
    h.hp=7;h.inv=1.2;shots=[];echoes=[];
    boss={anchor:h.x,still:0,lock:0,wake:0,poise:0,recover:0,rx:0,ry:0,recoil:0,life:total,phase:1,active:true,x:left+885,y:ground-182,turn:0,hit:-1,flash:0};
    nextMove(h,boss);
  }
  if(boss.active)fight(h,boss);
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i];s.age+=dt;
    if(s.kind===1&&s.age<.92){
      const a=atan2(h.y-28-s.y,h.x-s.x);s.vx=mix(s.vx,cos(a)*315,dt*1.44);s.vy=mix(s.vy,sin(a)*315,dt*1.44);
    }
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    const dist=hypot(s.x-h.x,s.y-h.y+32);
    if(dist>1430||s.age>5||(boss.active&&s.y>ground))shots.splice(i,1);
    else if(dist<260&&s.kind===0&&damage(s.x,s.y,s.r)){
      shots.splice(i,1);mark(s.x,s.y,.63);spray(6,s.x,s.y,'#a1faff');sound('touch');
    }else if(s.kind===3?touchesWave(h,s):dist<19+s.r){wound(h,s.x,s.vx);shots.splice(i,1)}
  }
}
