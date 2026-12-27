// Freeze only simulation ticks. Input, the impact burst and the HUD still update.
let holdTicks=0,shake=0,shakeX=0,shakeY=0,shakeAge=0,danger=0,warningClock=0;
function clearImpact(){
  holdTicks=shake=shakeX=shakeY=shakeAge=danger=warningClock=0;
}
function shock(ticks,amount,dir){
  holdTicks=max(holdTicks,ticks);
  if(abs(shake)<=amount||shakeAge>.04){shake=amount*dir;shakeAge=0}
}
function impactStep(h){
  shakeAge+=dt;
  const m=shake*(1-smooth(0,.145,shakeAge));
  shakeX=Math.round(m*cos(shakeAge*110));shakeY=Math.round(abs(m)*sin(shakeAge*132)*.52);
  // Vertical impulse on landing. Keep the HUD stable and the physics clock running.
  if(boss.active&&boss.slam>.28){
    const u=(.46-boss.slam)/.18;
    shakeY=Math.round(7*cos(u*PI*3)*(1-u)**2);
  }
  if(shakeAge>=.145)shake=0;
  h.hurt=max(0,h.hurt-dt);
  const target=!crowned&&h.hp>0&&h.hp<=2?(h.hp===1?1:.58):0;
  danger=near(danger,target,dt*(target>danger?5:2.7));
  warningClock=target||danger?warningClock+dt:0;
  for(let i=impacts.length-1;i>=0;i--)if((impacts[i].t-=dt)<=0)impacts.splice(i,1);
}
function mark(x,y,strength,angle=0,hurt=false){
  const span=hurt?.36:.205;
  impacts.push({x,y,strength,angle,hurt,t:span,span});
}
function thrust(target,x,y,power,large=false){
  const h=hero,direction=Math.sign(x-h.x)||h.hand;
  const lift=h.attack==='rise'||h.attack==='upper',dive=h.attack==='dive',force=power>=3;
  target.recoil=.4;
  target.rx=direction*(large?8:force?51:32)*(lift||dive?.36:1);
  target.ry=(lift?-1:dive?1:-.3)*(large?7:force?34:21);
  const a=atan2(h.y-32-y,h.x-x),dist=min(large?59:24,hypot(h.y-32-y,h.x-x)*.65);
  mark(x+cos(a)*dist,y+sin(a)*dist,force?1.24:.96,a+PI*.18);
  if(h.lastImpact===h.serial)return;
  h.lastImpact=h.serial;earn(h,h.attack==='charge'?14:8);
  if(h.attack==='cut'&&h.floor<0&&h.vy>0&&h.airHits<2){
    h.vy=-143;h.airHits++;
  }
  if(!dive&&!lift&&h.dash<=0)h.kick=-direction*(force?142:88);
  shock(force?5:3,force?3:1.9,direction);
  sound('impact');
}
function displacement(e){
  const t=.4-(e.recoil||0);
  return smooth(0,.075,t)*(1-smooth(.085,.4,t));
}
function takeHit(h,x,velocity){
  const dir=Math.sign(h.x-x)||Math.sign(velocity)||-h.dir;
  h.kick=dir*(boss.active?640:480);h.vx=0;
  h.vy=h.floor>=0?-217:min(h.vy,-145);h.floor=-1;h.grace=.09;
  h.stun=.09;h.hurt=.32;h.hurtDir=dir;
  h.slash=h.queued=h.chain=0;h.stroke=1;h.cool=.095;
  mark(h.x,h.y-32,1,dir*.32,true);shock(7,4.8,dir);
  if(h.hp<=2)warningClock=0;
}
function prepareImpact(){
  const tile=art.plume.width/2;
  cache.fx=[0,1,2,3].map(i=>bake(328,328,()=>c.drawImage(art.plume,(i%2)*tile,(i>>1)*tile,tile,tile,0,0,328,328)));
  cache.tide=[[50,184,465,288,112,69],[628,116,626,394,159,100],[0,834,622,238,312,119],[634,731,605,426,237,167]].map(
    ([x,y,w,h,cw,ch])=>bake(cw,ch,()=>c.drawImage(art.tide,x,y,w,h,0,0,cw,ch))
  );
  // Recolor kind=0 orb once to ice/cyan-blue while keeping alpha, dark ink lines and bright highlights.
  const orb=cache.tide[0],ox=orb&&orb.getContext('2d');
  if(ox){
    try{
      const img=ox.getImageData(0,0,orb.width,orb.height),d=img.data;
      for(let i=0;i<d.length;i+=4){
        const r=d[i],g=d[i+1],b=d[i+2];
        if(!d[i+3]||r<=b)continue;
        d[i]=b*.65+g*.35;
        d[i+1]=r*.65+g*.35;
        d[i+2]=min(255,r+(r-b)*.14);
      }
      ox.putImageData(img,0,0);
    }catch(err){
      // Some browsers restrict pixel reads for sibling assets opened via file://.
      if(err.name!=='SecurityError')throw err;
      ox.save();ox.globalCompositeOperation='source-atop';ox.fillStyle='#28caffdc';
      ox.fillRect(0,0,orb.width,orb.height);ox.restore();
    }
  }
  // Cache the edge mask so the clear centre never needs a full-screen filter.
  cache.shade=bake(1280,720,()=>{
    c.translate(640,360);c.scale(1,.5625);
    const mask=c.createRadialGradient(0,0,342,0,0,826);
    mask.addColorStop(0,'rgba(8,8,29,0)');mask.addColorStop(.51,'rgba(11,6,29,.35)');
    mask.addColorStop(.75,'rgba(54,4,27,.76)');mask.addColorStop(1,'#0c0614');rect(-640,-640,1280,1280,mask);
  });
}
function edgeWarning(){
  if(mode==='cover')return;
  const h=hero,pulse=healthPulse(warningClock,h.hp),hurt=h.hurt/.32;
  if(danger<=0&&hurt<=0)return;
  c.save();c.globalAlpha=clamp((.77+.23*pulse)*danger+.42*hurt);
  c.drawImage(cache.shade,0,0);
  if(danger>0){
    const width=(168+125*danger)*(1+pulse*.057);
    for(const side of [-1,1])for(const edge of [-1,1]){
      c.save();c.translate(side===1?0:1280,edge===1?720:0);c.scale(side,edge);
      c.globalAlpha=.94*danger;
      c.drawImage(cache.fx[3],-26,-width*.608,width,width*.83);
      c.rotate(-.83);c.globalAlpha=.72*danger;
      c.drawImage(cache.fx[3],-23,-width*.394,width*.77,width*.51);c.restore();
    }
  }
  c.restore();
}
function arcLight(h,angle,u,r,alpha){
  if(u<=.001)return;
  const spin=h.attack==='spin',rush=h.attack==='lunge';
  const reverse=h.attack==='upper'||h.attack==='rise'||(h.attack==='cut'&&h.combo===2);
  const dir=reverse?-1:1;
  const vertical=h.attack==='upper'||h.attack==='rise'||h.attack==='dive';
  const phase=spin?angle-1.02:rush?angle*.4:angle-dir*(vertical?.74:1.02)*min(1,u*2.4);
  const reach=r*(rush?1.09:1.15),width=r*(rush?.47:1.19),height=r*(rush?.51:1.68);
  c.save();c.rotate(phase);c.scale(1,dir);
  c.globalAlpha=clamp(alpha*smooth(0,.14,u));
  c.drawImage(cache.fx[0],reach-width,-height*.5,width,height);
  if(spin){
    c.rotate(PI);c.scale(.91,.91);c.globalAlpha*=.82;
    c.drawImage(cache.fx[0],reach-width,-height*.5,width,height);
  }
  c.restore();
}
function bursts(){
  for(const p of impacts){
    const k=1-p.t/p.span,x=p.x-camX,y=p.y-camY;
    const size=(p.hurt?205:146)*p.strength*(.42+.58*(1-pow(1-clamp(k*2.6),3))+.18*k);
    c.save();c.translate(x,y);c.rotate(p.angle+(p.hurt?.38*k:.12*k));
    c.globalAlpha=1-smooth(.28,1,k);
    if(!p.hurt){halo(0,0,size*.38,'#ffe294');circle(0,0,5+24*k,cream,2)}
    c.drawImage(cache.fx[p.hurt?2:1],-size/2,-size/2,size,size);
    c.restore();
  }
}
