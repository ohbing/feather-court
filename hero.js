function advancePose(h){
  h.wing+=dt;h.launch+=dt;h.landing+=dt;
  h.turn=near(h.turn,h.dir,dt*(h.dash>0||h.stroke<.2||h.repel>0?110:24));
  if(abs(h.turn)>.001)h.face=Math.sign(h.turn);
  const speed=min(abs(h.vx)/390,1);
  const braking=h.floor>=0&&h.dash<=0&&h.hurt<=0?clamp((h.run-speed)*3.2+(h.vx*h.dir<-25?speed*1.1:0)):0;
  h.brake=mix(h.brake,braking,braking>h.brake?.28:h.floor<0||h.dash>0?.26:.095);
  const clinging=h.wall>0&&h.floor<0&&h.dash<=0&&h.hurt<=0?1:0;
  h.cling=mix(h.cling,clinging,clinging?.32:.24);
  h.tail=mix(h.tail,h.dir,.11);h.run=mix(h.run,speed,.188);
  h.lift=mix(h.lift,h.floor>=0?0:1,.234);h.pitch=mix(h.pitch,clamp(h.vy/830,-1,1),.14);
  h.stride+=dt*h.run*19;h.rush=mix(h.rush,h.dash>0?1:0,h.dash>0?.30:.132);
  h.sweep=mix(h.sweep,max(h.rush,smooth(0,.09,h.repel)*.8),.208);
}
function wing(h,d){
  const t=h.wing,open=smooth(0,.112,t)*(1-smooth(.235,.465,t))*(1-.86*h.rush)*h.lift;
  if(open<.02)return;
  const fan=smooth(.034,.17,t)*(1-smooth(.255,.449,t)),beat=smooth(.116,.315,t);
  const x=17+23*fan,y=-42+45*beat;
  c.save();c.translate(5*d,-27);c.scale(d*open,open);
  for(let j=6;j>=0;j--){
    const k=j/6,u=x*(1-.63*k),v=y*(1-.63*k),a=-1.14+.59*fan+1.05*beat+k*(.33+.82*fan);
    const l=(59-38*k)*(.72+.28*fan),w=8.3-k*3.4;
    c.save();c.translate(u,v);c.rotate(a);c.beginPath();c.moveTo(-w,0);
    c.quadraticCurveTo(l*.35,-w*1.75,l,0);c.quadraticCurveTo(l*.56,w*1.7,-w,0);
    c.fillStyle=j%2?cream:'#ffebbc';c.fill();c.lineWidth=1.4;c.strokeStyle='#ac6b2c';c.stroke();
    line(0,0,l*.78,0,gold,1.3);c.restore();
  }
  line(0,0,x,y,'#b97938',12);line(0,0,x,y,cream,9);c.restore();
}
function scarf(h,d){
  let px=-5,py=-30+2*d;const color=d?gold:'#c74425';
  const hurt=smooth(0,.32,h.hurt),hurtLocal=h.hurtDir*h.face*hurt;
  const chargeP=h.charging?clamp(h.charge/.52):0;
  for(let i=1;i<=15;i++){
    const k=i/15,drag=mix(1,h.tail*h.face,smooth(0,.9,k));
    const x=-5-k*(41+h.run*21+d*9+23*h.sweep)*drag*(1-.28*h.cling)+k*(24*h.brake-18*hurtLocal);
    const y=-30+2*d+k*(24-h.run*21-d*11-clamp(h.vy*.04,-12,30)+14*h.sweep-8*h.brake-(34+5*d)*h.cling-14*hurt-10*chargeP)
      +sin(k*6-age*8+d)*5*k*(1-.74*h.sweep)+sin(k*7-age*12+d)*3.5*k*(h.cling+chargeP*.8)+12*k*(1-abs(drag));
    line(px,py,x,y,color,(6+2*d)*(1-.88*k));px=x;py=y;
  }
}
function slashRibbon(a,tip,r,thick,col,edge,edgeW){
  const steps=10;
  c.beginPath();
  for(let i=0;i<=steps;i++){
    const ang=mix(a,tip,i/steps);
    if(!i)c.moveTo(cos(ang)*r,sin(ang)*r);else c.lineTo(cos(ang)*r,sin(ang)*r);
  }
  for(let i=steps;i>=0;i--){
    const f=i/steps,ang=mix(a,tip,f),ri=r-thick*pow(f,.72);
    c.lineTo(cos(ang)*ri,sin(ang)*ri);
  }
  c.closePath();c.fillStyle=col;c.fill();
  if(edge){c.lineWidth=edgeW;c.strokeStyle=edge;c.stroke()}
}
function slash(h){
  const t=h.stroke,spin=h.attack==='spin',heavy=h.attack==='charge',upper=h.attack==='upper';
  const span=spin?.43:heavy?.40:upper?.36:.34;
  if(!h.attack||t>span||retry>0)return;
  const u=smooth(0,spin?.355:.17,t),alpha=1-smooth(spin?.28:heavy?.19:.15,span,t);
  const [reach,a,b,grip]=swingShape(h);
  const r=reach*(.4+.6*alpha);
  c.save();c.translate(0,-grip);c.scale(h.hand,1);
  const tip=a+b*u;
  arcLight(h,tip,u,r,alpha);
  if(heavy&&u>.01){
    const tailA=a+b*max(0,u-.68),midA=mix(tailA,tip,.62);
    c.globalAlpha=alpha*.88;
    halo(cos(midA)*r*.74,sin(midA)*r*.74,78,gold);
    slashRibbon(tailA,tip,r,58,'rgba(255,204,118,.52)',cream,3);
    slashRibbon(mix(tailA,tip,.35),tip,r*.97,24,'rgba(255,248,228,.75)');
  }else if(upper&&u>.01){
    const tailA=a+b*max(0,u-.64),midA=mix(tailA,tip,.58);
    c.globalAlpha=alpha*.86;
    halo(cos(midA)*r*.72,sin(midA)*r*.72,64,jade);
    slashRibbon(tailA,tip,r,44,'rgba(99,246,244,.42)',cream,2.4);
    slashRibbon(mix(tailA,tip,.38),tip,r*.96,18,'rgba(255,236,170,.72)');
    for(let j=0;j<3;j++){
      const sx=-18+j*18,sy=24-u*58-j*14;
      line(sx,sy+26,sx+8,sy-16,j===1?cream:jade,2.2);
    }
  }
  c.globalAlpha=alpha;c.rotate(tip);
  if(heavy){
    poly([0,-4.5,26,-9,r,0,26,9,0,4.5],cream,ink,3);
    line(24,0,r*.88,0,gold,3.2);line(25,-17,25,17,gold,5);
  }else{
    poly([0,-3,23,-6,r,0,23,6,0,3],cream,ink,2.7);
    if(upper)line(23,0,r*.85,0,jade,2.3);
    line(23,-13,23,13,gold,4);
  }
  c.restore();
}
function chargeBlade(h){
  if(!h.charging||retry>0)return;
  const p=clamp(h.charge/.52),ready=h.charge>=.52,enter=smooth(0,.07,h.charge);
  const pulse=.5+.5*sin(age*16);
  const ang=mix(-1.12,-1.74,smooth(0,1,p))+sin(age*14)*(.025*p);
  const len=mix(88,116,p)+(ready?5*pulse:0);
  c.save();c.translate(0,-32);c.scale(h.dir,1);
  if(ready){
    c.globalAlpha=.46+.28*pulse;halo(0,-32,58+12*pulse,gold);
    c.globalAlpha=.78;circle(0,-4,30+8*pulse,gold,2.2);
  }else{
    const ringR=54-32*p;
    c.globalAlpha=.24+.42*p;halo(0,-14,28+18*p,gold);
    circle(0,-6,ringR,gold,1.8,age*5,age*5+2.1);
    circle(0,-6,ringR,cream,1.4,age*5+PI,age*5+PI+1.7);
  }
  c.globalAlpha=enter;c.rotate(ang);
  if(ready){
    halo(len*.62,0,44+10*pulse,'#ffe28a');
    poly([-2,-5,24,-9,len+5,0,24,9,-2,5],'rgba(255,214,112,.45)');
  }
  poly([0,-3.2,23,-6.4,len,0,23,6.4,0,3.2],ready?'#fff5cc':cream,ready?'#9b5c14':ink,2.5);
  line(23,0,len*.86,0,gold,ready?3.4:1.6+1.2*p);
  line(23,-14,23,14,gold,4.4);
  if(ready){
    const s=8+5*pulse;
    diamond(len,0,s*1.5,s*.55,cream);diamond(len,0,s*.55,s*1.5,gold);
  }
  c.restore();
}
function evadeFx(h){
  if(h.evade<=0)return;
  const e=clamp(h.evade/.34),p=1-e,ease=1-pow(1-p,3);
  c.save();
  c.globalAlpha=.58*e;
  halo(-h.face*(10+22*ease),-30,44+14*ease,jade);
  c.globalAlpha=.86*e;
  circle(0,-30,22+52*ease,jade,3.2*e+.8);
  circle(0,-30,14+38*ease,cream,1.6*e+.5);
  for(const d of [-1,1]){
    const ox=-h.face*(16+28*ease),oy=-30+d*14;
    line(ox-h.face*18,oy,ox+h.face*10,oy-d*4,d>0?cream:jade,2.2);
  }
  c.restore();
}
function bloomFx(h,front){
  if(h.bloom<=0)return;
  const b=clamp(h.bloom/.46),p=1-b,ease=1-pow(1-p,3);
  c.save();
  if(!front){
    c.globalAlpha=.55*b;halo(0,-30,40+36*ease,'#89ffda');
    c.globalAlpha=.34*b;
    rect(-12*(.4+.6*b),-96-24*ease,24*(.4+.6*b),98+24*ease,'rgba(137,255,218,.42)');
    c.globalAlpha=.75*b;
    circle(0,-30,16+42*ease,'#89ffda',2.4*b+.6);
  }else{
    const petalA=smooth(0,.16,p)*(1-smooth(.5,1,p));
    c.globalAlpha=petalA*.95;
    for(let j=0;j<5;j++){
      const a=-PI*.85+j*(PI*.7/4)+sin(p*4+j)*.15;
      const r=18+32*ease,px=cos(a)*r,py=-24+sin(a)*r*.55-36*p;
      diamond(px,py,3.5+2.5*b,6.5+3*b,j%2?cream:'#89ffda');
    }
  }
  c.restore();
}
function player(){
  const h=hero;
  if(retry>0)return;
  if(h.ripple&&h.wing<.39){
    const k=h.wing/.39,size=72+117*(1-pow(1-k,3));
    c.globalAlpha=(1-smooth(.2,1,k))*smooth(0,.08,k);
    c.drawImage(cache.tide[3],h.ripple[0]-camX-size*.5,h.ripple[1]-camY-size*.374+20*k,size,size*.61);
  }
  if(trail.length){
    const a=trail[0],b=trail.at(-1),w=64+abs(b.x-a.x);
    c.save();c.translate(b.x-camX,b.y-camY-29);c.scale(b.face,1);
    c.globalAlpha=.92*smooth(0,.115,b.t);
    c.drawImage(cache.tide[2],-w+16,-33,w,66);c.restore();
  }
  c.globalAlpha=1;c.save();c.translate(h.x-camX,h.y-camY);
  evadeFx(h);bloomFx(h,false);slash(h);chargeBlade(h);
  const hurt=smooth(0,.32,h.hurt),repel=smooth(0,.09,h.repel),chargeP=h.charging?clamp(h.charge/.52):0;
  const turnAmt=1-smooth(0,1,abs(h.turn)),hurtLocal=h.hurtDir*h.face*hurt;
  c.save();
  if(h.hurt>0)c.rotate(.27*h.hurtDir*smooth(0,.24,h.hurt));
  if(h.hp<7&&h.inv>0&&sin(age*34)>0)c.globalAlpha=.53;
  const t=h.stroke,wind=smooth(0,.04,t)*(1-smooth(.04,.11,t)),cut=smooth(.035,.125,t)*(1-smooth(.15,.34,t));
  const squash=sin(h.landing*32)*exp(-h.landing*13)*1.55,launch=sin(h.launch*19)*exp(-h.launch*9);
  const heavy=h.attack==='charge',upper=h.attack==='upper';
  const q=.1*squash+.049*wind-.09*launch+.14*h.rush+.065*h.brake+.055*chargeP-.08*repel-(upper?.075*cut:0)+(heavy?.055*cut:0);
  c.translate(3*h.cling,0);
  c.scale(h.face*(1+q-.35*turnAmt),1-q+.05*turnAmt);
  const atkTilt=(upper?-.36:h.attack==='rise'?-.22:heavy?.50:.34)*cut;
  c.rotate(atkTilt-.21*wind-.2*h.flash/.26+.12*h.rush-.20*h.brake-.14*h.cling+.22*repel-.14*chargeP-.09*turnAmt+.10*hurtLocal);
  wing(h,-1);wing(h,1);
  const gait=sin(h.stride),bob=mix(sin(age*3.5)*1.4,-abs(gait)*3.6,h.run)*(1-h.lift)+3.5*h.brake+2.4*chargeP;
  for(const d of [-1,1]){
    let x=mix(mix(d*5+d*gait*h.run*13.5,-6+d*(7+4*cut)+h.pitch*4,h.lift),-21+d*8,h.rush);
    let y=mix(mix(-1-max(0,d*cos(h.stride))*10.5*h.run,-6+d*4-3*cut,h.lift),-9+d*3,h.rush);
    if(h.brake>.01){x=mix(x,d>0?13:-9,h.brake);y=mix(y,d>0?-1:-2,h.brake)}
    if(chargeP>.01){x=mix(x,d*9,chargeP*.65);y=mix(y,-1,chargeP*.65)}
    if(heavy&&cut>.01){x=mix(x,d>0?15:-11,cut*.75)}
    if(upper&&cut>.01){x=mix(x,d>0?10:-12,cut*.75);y=mix(y,d>0?-13:1,cut*.75)}
    if(h.cling>.01){x=mix(x,11.5+d,h.cling);y=mix(y,-9-d*5,h.cling)}
    if(repel>.01){x=mix(x,d>0?9:-14,repel);y=mix(y,d>0?-12:2,repel)}
    if(hurt>.01){x+=hurtLocal*5+d*3*hurt;y-=6*hurt}
    x*=1-.42*turnAmt;
    line(0,-17,x,y,ink,5);line(x,y,x+5*(1-h.cling),y-4*h.cling,ink,3);
  }
  c.save();c.translate(h.run*3-2*h.brake-2*h.cling,bob+squash*4);
  c.rotate(h.run*.12+.25*h.rush-.14*h.brake-.08*h.cling+.12*repel-.08*chargeP+.12*hurtLocal);
  scarf(h,0);scarf(h,1);
  const strideWave=sin(h.stride*2)*1.6*h.run;
  const hem=sin(age*8)*2.4+strideWave-7*h.rush-3*h.pitch+8*h.brake-12*h.cling-6*repel-7*hurtLocal+3*sin(age*14)*chargeP;
  poly([-7,-34,7,-33,14,-13,5,-6,-9,-8,-21,-4+hem*.35,-17,-11,-31,-8+hem,-19,-21],'#23324e',ink,2.4);
  poly([-8,-27,-3,-25,-8,-13,-23,-9+hem*.64],ink);poly([4,-29,9,-26,11,-15,6,-12],'#54708e');
  line(-16,-11,2,-15,gold,1.2);c.restore();
  c.translate(5*h.run+4*h.rush-2*h.brake-2*h.cling,bob+squash*4+.86*sin(age*3.5-.6)*(1-h.run));
  c.rotate(h.pitch*.15+.19*h.rush+.055*squash+.10*h.brake-.12*h.cling+.16*hurtLocal);
  const crest=1.6*sin(age*6)+5*h.sweep-4*h.pitch-5*h.brake-8*h.cling-5*hurtLocal;
  poly([-13,-47,-31,-68+crest,-17,-64+crest*.4,-7,-60,-12,-73+crest*.7,0,-64,6,-54],'#23324e',ink,2);
  circle(0,-46,18,ink);
  poly([-15,-51,-9,-59,1,-62,10,-60,17,-53,21,-44,11,-34,3,-35,-5,-40,-14,-38,-10,-45],cream,ink,1.7);
  poly([15,-45,28,-41,16,-38],gold,ink,1.6);
  const blink=max(.08,smooth(0,.055,abs(age%4.4-4.30))*(1-.35*h.rush)*(1-.75*hurt));
  c.save();c.translate(9,-48);c.scale(1,blink);circle(0,0,4.6,ink);circle(1,-1.6,1.4,'#fff');c.restore();
  poly([-16,-36,1,-33,13,-35,10,-27,-9,-27,-18,-30],'#c74425',ink,1.5);
  line(-13,-34,7,-31,gold,3);circle(5,-29,3.5,gold);
  c.restore();
  bloomFx(h,true);
  c.restore();
}
