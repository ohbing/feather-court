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
    c.save();c.globalAlpha=wind;halo(px,py,32,i?'#ff4a20':'#28b8ff');circle(px,py,5+6*wind,i?red:'#5ce4ff');circle(px,py,3+3*wind,cream);
    for(let j=0;j<3;j++){
      const start=j*TAU/3+age*6;circle(px,py,32-wind*17,i?gold:'#9ef6ff',2,start,start+1.15);
    }
    c.restore();
  }
  for(let j=0;j<3;j++)diamond(x+(j-1)*11,y-54,4,5,j<e.hp?gold:ink);
}
function undertowFx(b){
  if(b.state==='end'||b.mark==null||(b.lock<=0&&b.wake<=0))return;
  const mx=b.mark-camX,floor=ground-camY;
  if(floor<=0)return;
  if(b.lock>0){
    const p=clamp(1-b.lock/.84),span=59*(1-p);
    const pulse=.5+.5*sin(p*p*34+age*14),peak=smooth(.78,1,p);
    c.save();
    const grad=c.createLinearGradient(0,0,0,floor);
    grad.addColorStop(0,'rgba(255,78,44,.06)');
    grad.addColorStop(.55,'rgba(255,112,52,.13)');
    grad.addColorStop(1,'rgba(255,202,108,.28)');
    c.globalAlpha=(.58+.42*p)*(.86+.14*pulse);
    rect(mx-59,0,118,floor,grad);
    c.globalAlpha=.42+.45*p;
    for(const d of [-1,1]){
      line(mx+59*d,0,mx+59*d,floor,'#ff543e',2.4);
      line(mx+56*d,0,mx+56*d,floor,gold,1.1);
    }
    c.globalAlpha=.24+.34*p;
    for(const d of [-1,1])line(mx+span*d,0,mx+span*d,floor,gold,1.5);
    c.globalAlpha=.38+.42*p;
    halo(mx,floor,44+36*p,'#ff8c3a');
    c.globalAlpha=.68+.32*p;
    line(mx-59,floor,mx+59,floor,'#ff543e',5);
    line(mx-span,floor-1,mx+span,floor-1,gold,3);
    for(const d of [-1,1]){
      const gx=mx+span*d;
      poly([gx,floor-10,gx-d*10,floor-2,gx,floor+2],cream,'#ff543e',1.4);
      line(gx,floor-18-16*p,gx,floor,gold,2);
    }
    if(peak>0){
      c.globalAlpha=peak*.75;
      rect(mx-14,0,28,floor,'rgba(255,234,166,.34)');
      line(mx,0,mx,floor,cream,2.4);
    }
    c.restore();
  }
  if(b.wake>0){
    const w=clamp(b.wake/.32),q=1-w,hw=59*(.45+.55*w);
    c.save();
    const surge=c.createLinearGradient(0,0,0,floor);
    surge.addColorStop(0,'rgba(255,86,44,.16)');
    surge.addColorStop(.5,'rgba(255,148,64,.42)');
    surge.addColorStop(1,'rgba(255,234,158,.72)');
    c.globalAlpha=w*.72;
    rect(mx-hw,0,hw*2,floor,surge);
    c.globalAlpha=w*.88;
    rect(mx-22*w,0,44*w,floor,'rgba(255,248,224,.68)');
    halo(mx,floor-10,74+48*q,'#ff9638');
    for(let j=0;j<7;j++){
      const sx=mx+(j-3)*16*(.55+.45*w),sy=floor-50-j%3*95-190*q;
      line(sx,sy+72,sx,sy-38,j%2?gold:cream,3.2*w+.8);
    }
    const wingW=58+32*q;
    line(mx-wingW,floor-2,mx+wingW,floor-2,gold,5*w+1);
    line(mx-59*w,floor-4,mx+59*w,floor-4,cream,2.6*w+.6);
    c.restore();
  }
}
function bossSlamFx(b,floor,pose,front){
  if(!(b.slam>0)||b.state==='end')return;
  const p=clamp(1-b.slam/.46),sx=(Number.isFinite(b.slamX)?b.slamX:pose.x)-camX;
  const fast=1-pow(1-p,3),fade=1-smooth(.3,1,p);
  if(fade<=0)return;
  if(!front){
    const core=clamp(1-p/.3),rise=1-pow(1-clamp(p/.36),2.5),splash=cache.tide&&cache.tide[3];
    c.save();
    if(core>0){c.globalAlpha=core*.76;halo(sx,floor-10,58+46*(1-core),gold)}
    c.save();c.translate(sx,floor-3);c.scale(1,.22);
    c.globalAlpha=fade*.56;circle(0,0,42+168*fast,'#bfefff',max(.8,4.5*fade));
    c.globalAlpha=fade*.72;circle(0,0,28+112*fast,gold,max(.7,3.2*fade));
    if(core>0){c.globalAlpha=core*.82;circle(0,0,24+56*(1-core),cream,max(.8,3.6*core))}
    c.restore();
    c.globalAlpha=fade*.42;line(sx-62-145*fast,floor-1,sx+62+145*fast,floor-1,'#d4f6ff',max(.8,3*fade));
    if(splash){
      const sw=108+82*fast,sh=(74+76*rise)*(1-.28*smooth(.45,1,p));
      for(const d of [-1,1]){
        c.save();c.translate(sx+d*(14+44*fast),floor+6);c.scale(d,1);
        c.globalAlpha=fade*.44;c.drawImage(splash,-sw*.4,-sh*1.12,sw*.84,sh*1.12);
        c.globalAlpha=fade*.88;c.drawImage(splash,-sw*.32,-sh,sw,sh);c.restore();
      }
    }
    c.restore();return;
  }
  // A short front layer keeps the strike visible in front of the robe.
  if(p<.64){
    const k=p/.64,r=1-pow(1-k,3);
    c.save();c.translate(sx,floor-11);c.globalAlpha=1-smooth(.16,1,k);
    c.drawImage(cache.fx[1],-132-93*r,-107-23*r,264+186*r,145+42*r);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(34+102*r,-8*r);c.rotate(-.24);
      c.globalAlpha*=.83;
      c.drawImage(cache.tide[3],-68,-84,161,99);
      c.restore();
    }
    c.restore();
  }
  const sp=clamp(p/.58);if(sp>=1)return;
  const se=1-pow(1-sp,3),sa=1-smooth(.34,1,sp);
  c.save();
  if(p<.22){c.save();c.translate(sx,floor-4);c.scale(1,.28);c.globalAlpha=(1-p/.22)*.84;circle(0,0,34+28*(p/.22),cream);c.restore()}
  c.globalAlpha=sa*.92;
  for(let j=0;j<10;j++){
    const a=-PI+.24+(PI-.48)*j/9,dist=22+j%3*14+(54+j%4*20)*se;
    c.save();c.translate(sx+cos(a)*dist,floor-4+sin(a)*dist+28*sp*sp);c.rotate(atan2(sin(a)*dist+56*sp,cos(a)*dist));
    diamond(0,0,(9+j%3*3.5)*sa,(2.1+j%2*.8)*sa,j%2?cream:gold);c.restore();
  }
  c.restore();
}
function bossCastFx(b,x,y,floor,h,front){
  if(b.state!=='cast')return;
  const t=b.age,danger='#ff543e',water='#45d9ff';
  if(b.move===1){
    const u=clamp(t/.24),vy=max(0,ground-80-(Number.isFinite(b.oy)?b.oy:ground-329))*6*u*(1-u)/.24,spd=clamp(vy/1500,0,1.25);
    if(spd<=.02)return;
    c.save();
    if(!front){
      const tail=56+195*spd,offs=[-74,-52,-28,-8,12,34,56,76];
      c.globalAlpha=.22+.36*spd;poly([x-86,y+30,x-34,y-tail,x+34,y-tail,x+86,y+30],'rgba(255,84,62,.24)');
      poly([x-44,y+24,x-10,y-tail*.82,x+10,y-tail*.82,x+44,y+24],'rgba(255,210,126,.22)');
      for(let j=0;j<offs.length;j++){const ox=x+offs[j],sy=y+32-j%3*24;c.globalAlpha=(.34+.56*spd)*(j%2?.85:1);line(ox,sy,ox,sy-(36+182*spd)*(.68+.16*(j%3)),j%3===0?cream:j%2?gold:danger,j%3===0?2.6:1.8)}
      c.globalAlpha=.3+.5*u;line(x-52-34*u,floor-1,x+52+34*u,floor-1,danger,4);line(x-32-24*u,floor-2,x+32+24*u,floor-2,gold,2);
    }else{
      c.translate(x,y+64);c.scale(1,.36);c.globalAlpha=.45+.48*spd;
      circle(0,0,96+14*spd,danger,4.2*spd+1.4,.18,PI-.18);circle(0,6,84+10*spd,gold,2.6*spd+1,.28,PI-.28);circle(0,12,72+6*spd,cream,1.8*spd+.7,.42,PI-.42);
    }
    c.restore();
  }else if(b.move===2){
    const span=Number.isFinite(b.ox)?left*2+1280-b.ox*2:(-Math.sign(b.face)||1)*990;
    const u=clamp(t/.92),dir=Math.sign(span)||-Math.sign(b.face)||1,spd=clamp(abs(span*6*u*(1-u)/.92)/1600,0,1.25);
    if(spd<=.04)return;
    c.save();c.translate(x,y);c.scale(dir,1);
    if(!front){
      const tail=115+265*spd,ys=[-58,-34,-12,12,34,58];
      c.globalAlpha=.26+.54*spd;poly([-16,-68,-tail,0,-16,68,-54,0],'rgba(255,84,62,.24)');poly([-10,-28,-tail*.78,0,-10,28,-32,0],'rgba(255,214,132,.3)');
      for(let j=0;j<ys.length;j++){c.globalAlpha=(.34+.56*spd)*(j%2?.86:1);line(-18-j%2*14,ys[j],-tail*(.62+.18*(j%3)),ys[j]*.14,j%3===0?cream:j%2?gold:danger,j%3===0?2.4:1.7)}
    }else{
      c.save();c.translate(42+18*spd,0);c.scale(.54,1);c.globalAlpha=.42+.52*spd;
      circle(0,0,96+14*spd,danger,3.8*spd+1.2,-1.14,1.14);circle(8,0,88+10*spd,gold,2.4*spd+.9,-.96,.96);circle(15,0,82+8*spd,cream,1.8*spd+.6,-.72,.72);c.restore();
      c.globalAlpha=.36+.44*spd;for(const d of [-1,1])line(68,58*d,-32-88*spd,88*d,gold,2*spd+.8);
    }
    c.restore();
  }else if(!front&&t>=0&&t<.26){
    const p=clamp(t/.26),e=1-pow(1-p,3),a=1-smooth(.16,1,p);
    c.save();c.globalAlpha=a*.86;
    if(b.move===0){
      const aim=atan2(h.y-32-b.y,h.x-b.x);
      circle(x,y,68+126*e,water,max(.8,3.6*a));circle(x,y,54+98*e,danger,max(.8,4.2*a),aim-.52,aim+.52);circle(x,y,48+82*e,gold,max(.6,2.2*a),aim-.34,aim+.34);
    }else if(b.move===3){
      circle(x,y,62+134*e,danger,max(.8,4*a));circle(x,y,44+94*e,gold,max(.6,2.4*a));
      if(b.columns)for(const j of b.columns){const cx=j-camX,cy=max(24,ground-525-camY);line(cx,cy-12,cx,cy+22+24*e,gold,max(.8,2.6*a));circle(cx,cy,6+14*e,danger,max(.6,2*a))}
    }else{
      const n=b.phase===1?8:12,r=72+148*e;
      circle(x,y,r,water,max(.8,3.8*a));circle(x,y,52+102*e,jade,max(.6,2.2*a));
      for(let j=0;j<n;j++){const ang=TAU*j/n+.14;line(x+cos(ang)*(r-14),y+sin(ang)*(r-14),x+cos(ang)*(r+14*a),y+sin(ang)*(r+14*a),cream,max(.6,2.2*a))}
    }
    c.restore();
  }
}
function bossArt(b){
  if(!b.active)return;
  const pose=bossPose(b),x=pose.x-camX,y=pose.y-camY,t=b.age,h=hero,floor=ground-camY;
  for(const e of echoes){
    c.save();c.translate(e.x-camX,e.y-camY);c.scale(e.face,1);c.globalAlpha=e.t*1.25;c.drawImage(cache.boss,-151,-151,302,309);c.restore();
  }
  if(b.state==='warn'){
    const danger='#ff543e',water='#45d9ff',wp=clamp(t/(b.phase===2?.67:.88));
    c.save();c.globalAlpha=.45+.38*abs(sin(t*12));
    if(b.move===0){
      for(let j=-b.phase;j<=b.phase;j++){
        const a=atan2(h.y-32-b.y,h.x-b.x)+.29*j,dx=cos(a),dy=sin(a),r=180+t*36,col=j?water:danger;
        line(x+110*dx,y+110*dy,x+dx*r,y+dy*r,col,3);circle(x+dx*r,y+dy*r,7,col);
      }
    }else if(b.move===1){
      const colH=max(0,floor-y),span=80*(1-.76*wp),ringR=max(24,162-66*wp),peak=smooth(.74,1,wp);
      rect(x-80,y,160,colH,'#ff432050');line(x-90,floor,x+90,floor,danger,6);
      c.save();c.globalAlpha=.28+.56*wp;halo(x,y,88+56*wp,'#ff6a2b');circle(x,y,ringR,gold,1.6+2.2*wp);
      if(wp>.15)circle(x,y,max(18,ringR*.74),danger,1.4+1.4*wp);
      for(let j=0;j<6;j++){const a=j*TAU/6+wp*1.1,r0=ringR+34*(1-wp),r1=max(16,ringR-22-18*wp);line(x+cos(a)*r0,y+sin(a)*r0,x+cos(a)*r1,y+sin(a)*r1,j%2?gold:cream,1.4+1.6*wp)}
      if(colH>30)for(const d of [-1,1]){line(x+span*d,y+30,x+span*d,floor,gold,1.4+1.2*wp);poly([x+span*d,floor-9,x+(span-10)*d,floor-2,x+span*d,floor+1],cream,danger,1)}
      line(x-84*(1-.5*wp),floor-2,x+84*(1-.5*wp),floor-2,gold,2.5+1.5*wp);
      if(peak>0){c.globalAlpha=peak*.75;if(colH>24)rect(x-12,y+24,24,colH-24,'rgba(255,234,174,.28)');line(x,y+20,x,floor,cream,2.2)}
      c.restore();
    }else if(b.move===2){
      const dir=Math.sign(left+640-b.x)||-Math.sign(b.face)||1,spread=56*(1-wp),peak=smooth(.72,1,wp);
      line(0,y,1280,y,danger,5);c.save();c.globalAlpha=.3+.52*wp;
      for(const d of [-1,1]){line(0,y+spread*d,1280,y+spread*d,danger,1.6);line(0,y+spread*.45*d,1280,y+spread*.45*d,gold,1.2);line(x-dir*18,y+(18+spread*.7)*d,x+dir*(88+26*wp),y+4*d,cream,1.5+wp)}
      if(peak>0){c.globalAlpha=peak*.78;line(0,y,1280,y,cream,2)}
      c.restore();
    }else if(b.move===3)for(const j of b.columns){line(j-camX,30,j-camX,floor,danger,3);circle(j-camX,floor-6,10,danger)}
    else{
      const n=b.phase===1?8:12,r=164-39*t;
      for(let j=0;j<n;j++){const a=TAU*j/n+.14;circle(x+r*cos(a),y+r*sin(a),8,water)}
      circle(x,y,r,water,4);
    }
    c.restore();
  }
  undertowFx(b);
  bossSlamFx(b,floor,pose,false);bossCastFx(b,x,y,floor,h,false);
  c.save();c.translate(x,y);
  if(b.state==='shift')c.globalAlpha=1-.42*sin(PI*t/.48);
  if(b.state==='end')c.globalAlpha=clamp(1-t);
  const glow=b.phase===1?jade:gold,brk=b.state==='break';
  if(b.state==='burst')circle(0,0,t*490,jade,5);
  const ringFade=brk?.18+.82*smooth(.96,1.32,t):1;
  c.save();c.globalAlpha*=ringFade;
  for(let j=0;j<3;j++)circle(0,0,113+7*j+sin(clock*4)*5,glow+['be','88','55'][j],1.6);
  c.restore();
  c.rotate(pose.angle);c.scale(pose.sx,pose.sy);
  if(b.phase===2)halo(0,0,188,'#ff7927');
  c.drawImage(cache.boss,-151,-151,302,309);
  if(b.flash>0){c.globalAlpha=b.flash/.14;halo(0,0,144,'#fff2bf')}
  c.restore();
  bossCastFx(b,x,y,floor,h,true);bossSlamFx(b,floor,pose,true);
  if(brk&&t<.5){
    const sh=clamp(t/.5),ease=1-pow(1-sh,3),fadeOut=1-smooth(.14,1,sh);
    c.save();c.translate(x,y-8);
    if(t<.22){c.globalAlpha=(1-t/.22)*.78;halo(0,0,152-32*sh,'#fff4c8')}
    c.globalAlpha=fadeOut*.92;
    for(let j=0;j<7;j++){
      const a=j*TAU/7+.22,r=96+98*ease;
      circle(0,0,r,j%2?gold:cream,2.8*fadeOut+.6,a,a+.42*(1-.45*sh));
    }
    for(let j=0;j<12;j++){
      const a=j*TAU/12+.19*(j%3),dist=34+158*ease*(.72+.28*(j%3)/2);
      const sx=cos(a)*dist,sy=sin(a)*dist,sz=(11-j%3*2)*fadeOut;
      c.save();c.translate(sx,sy);c.rotate(a+sh*2.4);
      diamond(0,0,sz*1.35,sz*.48,j%3===0?cream:j%2?gold:glow);
      c.restore();
    }
    c.restore();
  }
  if(b.state==='end')for(let j=0;j<32;j++){
    const a=j*TAU/32,r=t*385;line(x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+31),y+sin(a)*(r+31),cream,4);
  }
}
function drawArtBlade(a){
  const x=a.x-camX,y=a.y-camY;
  if(x<-120||x>1400)return;
  const born=smooth(0,.06,.87-a.t),alpha=born*smooth(0,.16,a.t);
  const dir=Math.sign(a.vx)||1,pulse=.5+.5*sin(age*26+a.t*20);
  c.save();c.translate(x,y);c.scale(dir*(.78+.22*born),.84+.16*born);
  c.globalAlpha=alpha*.58;halo(6,0,66,jade);
  c.globalAlpha=alpha*.74;
  for(let j=-1;j<=1;j++){
    const wy=j*38,tail=32+10*sin(age*22+j*2);
    line(-6,wy,-tail,wy+j*6,j?jade:gold,j?2.2:3);
  }
  c.globalAlpha=alpha;
  c.beginPath();c.moveTo(-16,-68);c.quadraticCurveTo(74,0,-16,68);c.quadraticCurveTo(10,0,-16,-68);
  c.closePath();c.fillStyle=jade;c.fill();c.lineWidth=2.2;c.strokeStyle='#b4ffff';c.stroke();
  c.beginPath();c.moveTo(-12,-62);c.quadraticCurveTo(68,0,-12,62);c.quadraticCurveTo(15,0,-12,-62);
  c.closePath();c.fillStyle=gold;c.fill();
  c.beginPath();c.moveTo(-6,-52);c.quadraticCurveTo(63,0,-6,52);c.quadraticCurveTo(22,0,-6,-52);
  c.closePath();c.fillStyle=cream;c.fill();
  diamond(23,0,7+3*pulse,11+4*pulse,cream);
  c.restore();
}
function spikyShot(s){
  const r=s.r,spin=age*(s.kind===1?7.5:5.5)+r,pulse=1+.06*sin(age*18+r);
  halo(0,0,r*2.15,'#ff4a20');
  c.save();c.rotate(atan2(s.vy,s.vx));
  poly([-r*2.4,0,-r*.45,-r*.62,-r*.45,r*.62],'rgba(255,86,34,.62)');
  poly([-r*1.65,0,-r*.35,-r*.34,-r*.35,r*.34],'rgba(255,196,86,.82)');
  c.restore();
  c.save();c.rotate(spin);
  const pts=[];
  for(let j=0;j<16;j++){
    const a=j*TAU/16,rad=j%2?r*.76:r*1.48*pulse;
    pts.push(cos(a)*rad,sin(a)*rad);
  }
  poly(pts,'#ff3c1f',ink,1.8);
  c.restore();
  circle(0,0,r*.92,'#ff6a2b');circle(0,0,r*.92,ink,1.8);
  circle(0,0,r*.54,'#ffd166');circle(r*.2,-r*.16,r*.24,cream);
}
function effects(){
  if(arts)for(const a of arts)drawArtBlade(a);
  for(const s of shots){
    const x=s.x-camX,y=s.y-camY;
    c.save();c.translate(x,y);
    if(s.kind===3){
      const grow=smooth(0,.14,s.age||0),tail=118+52*grow;
      c.scale(Math.sign(s.vx)||1,1);
      c.save();c.globalAlpha=.34+.3*grow;poly([-32,22,-tail,22,-tail*.78,9,-42,-6],'rgba(16,66,112,.45)');
      for(let j=0;j<3;j++){const wy=17-j*8;line(-34-j*8,wy,-tail*(.72+.14*(2-j)),wy+sin(age*16+j*2.3)*3,j===1?gold:j?cream:'#8beaff',j===2?1.6:2.4)}
      for(let j=0;j<4;j++){const f=mod(age*3.2+j*.25,1),fx=-46-f*(tail-38),fy=15-j*7-sin(f*PI)*11;c.globalAlpha=(1-f)*.78*grow;line(fx,fy,fx-14*(1-f*.4),fy+3,j%2?cream:gold,2)}
      c.restore();
      line(-96,21,36,21,'#09204aca',7);line(-88,20,36,20,'#ffb34a',3);
      c.drawImage(cache.tide[1],...waveBox);
    }else if(s.kind===1||s.kind===2){
      spikyShot(s);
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
