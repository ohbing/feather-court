function sentry(e){
  const x=e.x-camX,y=e.y-camY;
  if((e.hp<=0&&e.recoil<=.19)||x< -156||x>1436)return;
  const i=e.kind,wind=smooth(.68,.06,e.timer),kick=e.post/.24,flinch=e.flash/.15;
  const dir=e.face<0?-1:1,scale=.16;
  const tint=i?'#6eefff':'#ffbc64';
  c.save();c.translate(x+dir*(kick+flinch)*8,y);
  if(e.hp<=0){const f=clamp((e.recoil-.19)/.21);c.globalAlpha=f;c.rotate((1-f)*dir*1.15);c.scale(.4+.6*f,.4+.6*f)}c.scale(dir*(.69+abs(e.face)*.31),1);
  c.rotate(.05*sin(e.beat*.5)-wind*.12+flinch*.21);
  // Far wing, torso, then near wing. Rotate about each painted shoulder socket.
  for(let side=-1;side<=1;side+=2){
    if(side===1){
      if(wind>.02||flinch>0)halo(0,0,60,tint);
      const body=cache['body'+i],w=i?104:66;
      c.drawImage(body,i?-34:-33,i?-48:-44,w,w*body.height/body.width);
    }
    const a=e.beat+.43*side,lift=sin(a),s=scale*(side<0?.79:1)*(1+.12*wind);
    c.save();c.translate(i?9:side*15,-2);
    if(!i)c.scale(side,1);
    c.rotate((i?.43:.39)+lift*(i?.55:.76)-wind*.38+kick*.4+(side<0&&i?-.34:0));
    const wing=cache['wing'+i],w=(i?610:466)*s;
    c.scale(1,.85+.14*cos(a));c.globalAlpha*=side<0?.84:1;
    c.drawImage(wing,-w*.056,-w*(i?.628:.69),w,w*wing.height/wing.width);c.restore();
  }
  if(flinch>0){c.globalAlpha=flinch;halo(0,0,53,'#fff2d4');circle(0,0,28*flinch,'#fff8cc9e')}
  c.restore();
  if(e.hp<=0)return;
  if(wind>.01){
    const a=atan2(hero.y-30-e.y,hero.x-e.x),px=x+27*cos(a),py=y+27*sin(a);
    c.save();c.globalAlpha=wind;halo(px,py,32,'#ff4a20');circle(px,py,5+6*wind,red);circle(px,py,3+3*wind,cream);
    for(let j=0;j<3;j++){
      const start=j*TAU/3+age*6;circle(px,py,32-wind*17,gold,2,start,start+1.15);
    }
    c.restore();
  }
  for(let j=0;j<3;j++)diamond(x+(j-1)*11,y-54,4,5,j<e.hp?gold:ink);
}
function bossArt(b){
  if(!b.active)return;
  const shift=displacement(b),x=b.x+b.rx*shift-camX,y=b.y+b.ry*shift-camY,t=b.age,h=hero;
  for(const e of echoes){
    c.save();c.translate(e.x-camX,e.y-camY);c.scale(e.face,1);c.globalAlpha=e.t*1.25;c.drawImage(cache.boss,-151,-151,302,309);c.restore();
  }
  if(b.state==='warn'){
    const danger='#ff543e',floor=ground-camY;
    c.save();c.globalAlpha=.45+.38*abs(sin(t*12));
    if(b.move===0){
      for(let j=-b.phase;j<=b.phase;j++){
        const a=atan2(h.y-32-b.y,h.x-b.x)+.29*j,dx=cos(a),dy=sin(a),r=180+t*36;
        line(x+110*dx,y+110*dy,x+dx*r,y+dy*r,danger,3);circle(x+dx*r,y+dy*r,7,danger);
      }
    }else if(b.move===1){rect(x-80,y,160,floor-y,'#ff432050');line(x-90,floor,x+90,floor,danger,6)}
    else if(b.move===2)line(0,y,1280,y,danger,5);
    else if(b.move===3)for(const j of b.columns){line(j-camX,30,j-camX,floor,danger,3);circle(j-camX,floor-6,10,danger)}
    else{
      const n=b.phase===1?8:12,r=164-39*t;
      for(let j=0;j<n;j++){const a=TAU*j/n+.14;circle(x+r*cos(a),y+r*sin(a),8,danger)}
      circle(x,y,r,danger,4);
    }
    c.restore();
  }
  c.save();c.translate(x,y);
  if(b.state==='shift')c.globalAlpha=1-.42*sin(PI*t/.48);
  if(b.state==='end')c.globalAlpha=clamp(1-t);
  const glow=b.phase===1?jade:gold;
  if(b.state==='burst')circle(0,0,t*490,jade,5);
  for(let j=0;j<3;j++)circle(0,0,113+7*j+sin(clock*4)*5,glow+['be','88','55'][j],1.6);
  c.rotate(bossTilt(b));c.scale(b.face,1);
  if(b.phase===2)halo(0,0,188,'#ff7927');
  c.drawImage(cache.boss,-151,-151,302,309);
  if(b.flash>0){c.globalAlpha=b.flash/.14;halo(0,0,144,'#fff2bf')}
  c.restore();
  if(b.state==='end')for(let j=0;j<32;j++){
    const a=j*TAU/32,r=t*385;line(x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+31),y+sin(a)*(r+31),cream,4);
  }
}
function effects(){
  for(const s of shots){
    const x=s.x-camX,y=s.y-camY;
    c.save();c.translate(x,y);
    if(s.kind===3){
      c.scale(Math.sign(s.vx),1);
      line(-96,21,36,21,'#09204aca',7);line(-88,20,36,20,'#ffb34a',3);
      c.drawImage(cache.tide[1],...waveBox);
    }else{
      c.rotate(atan2(s.vy,s.vx));
      const unit=s.r/110;
      c.drawImage(cache.tide[0],-343*unit,-148*unit,465*unit,288*unit);
    }
    c.restore();
  }
  for(const s of particles){
    const x=s.x-camX,y=s.y-camY,a=age*5+s.vx;
    c.globalAlpha=min(1,s.t*3);line(x-cos(a)*6,y-sin(a)*6,x+cos(a)*6,y+sin(a)*6,s.color||cream,3);
  }
  c.globalAlpha=1;
}
