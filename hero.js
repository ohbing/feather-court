function advancePose(h){
  h.wing+=dt;h.launch+=dt;h.landing+=dt;
  h.turn=near(h.turn,h.dir,dt*(h.dash>0||h.stroke<.2?110:24));
  if(abs(h.turn)>.001)h.face=Math.sign(h.turn);
  h.tail=mix(h.tail,h.dir,.11);h.run=mix(h.run,min(abs(h.vx)/390,1),.188);
  h.lift=mix(h.lift,h.floor>=0?0:1,.234);h.pitch=mix(h.pitch,clamp(h.vy/830,-1,1),.14);
  h.stride+=dt*h.run*19;h.rush=mix(h.rush,h.dash>0?1:0,h.dash>0?.30:.132);
  h.sweep=mix(h.sweep,h.rush,.208);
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
  for(let i=1;i<=15;i++){
    const k=i/15,drag=mix(1,h.tail*h.face,smooth(0,.9,k));
    const x=-5-k*(41+h.run*21+d*9+23*h.sweep)*drag;
    const y=-30+2*d+k*(24-h.run*21-d*11-clamp(h.vy*.04,-12,30)+14*h.sweep)+sin(k*6-age*8+d)*5*k*(1-.74*h.sweep)+12*k*(1-abs(drag));
    line(px,py,x,y,color,(6+2*d)*(1-.88*k));px=x;py=y;
  }
}
function slash(h){
  const t=h.stroke,spin=h.attack==='spin';
  if(!h.attack||t>(spin?.43:.34)||retry>0)return;
  const u=smooth(0,spin?.355:.17,t),alpha=1-smooth(spin?.28:.15,spin?.43:.34,t);
  const [reach,a,b,grip]=swingShape(h);
  const r=reach*(.4+.6*alpha);
  c.save();c.translate(0,-grip);c.scale(h.hand,1);
  const tip=a+b*u;
  arcLight(h,tip,u,r,alpha);
  c.globalAlpha=alpha;c.rotate(tip);
  poly([0,-3,23,-6,r,0,23,6,0,3],cream,ink,2.7);line(23,-13,23,13,gold,4);c.restore();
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
  c.globalAlpha=1;c.save();c.translate(h.x-camX,h.y-camY);slash(h);
  if(h.hurt>0)c.rotate(.27*h.hurtDir*smooth(0,.24,h.hurt));
  if(h.hp<7&&h.inv>0&&sin(age*34)>0)c.globalAlpha=.53;
  const t=h.stroke,wind=smooth(0,.04,t)*(1-smooth(.04,.11,t)),cut=smooth(.035,.125,t)*(1-smooth(.15,.34,t));
  const squash=sin(h.landing*32)*exp(-h.landing*13)*1.55,launch=sin(h.launch*19)*exp(-h.launch*9);
  const q=.1*squash+.049*wind-.09*launch+.14*h.rush;
  c.scale(h.face*(1+q-.35*(1-smooth(0,1,abs(h.turn)))),1-q);
  c.rotate((h.attack==='rise'?-.22:.34)*cut-.21*wind-.2*h.flash/.26+.12*h.rush);
  wing(h,-1);wing(h,1);
  const gait=sin(h.stride),bob=mix(sin(age*3.5)*1.4,-abs(gait)*3.4,h.run)*(1-h.lift);
  for(const d of [-1,1]){
    const x=mix(mix(d*5+d*gait*h.run*12,-6+d*(7+4*cut)+h.pitch*4,h.lift),-21+d*8,h.rush);
    const y=mix(mix(-1-max(0,d*cos(h.stride))*9*h.run,-6+d*4-3*cut,h.lift),-9+d*3,h.rush);
    line(0,-17,x,y,ink,5);line(x,y,x+5,y,ink,3);
  }
  c.save();c.translate(h.run*3,bob+squash*4);c.rotate(h.run*.099+.25*h.rush);
  scarf(h,0);scarf(h,1);
  const hem=sin(age*8)*2.4-7*h.rush-3*h.pitch;
  poly([-7,-34,7,-33,14,-13,5,-6,-9,-8,-21,-4+hem*.35,-17,-11,-31,-8+hem,-19,-21],'#23324e',ink,2.4);
  poly([-8,-27,-3,-25,-8,-13,-23,-9+hem*.64],ink);poly([4,-29,9,-26,11,-15,6,-12],'#54708e');
  line(-16,-11,2,-15,gold,1.2);c.restore();
  c.translate(5*h.run+4*h.rush,bob+squash*4+.86*sin(age*3.5-.6)*(1-h.run));
  c.rotate(h.pitch*.15+.19*h.rush+.055*squash);
  const crest=1.6*sin(age*6)+5*h.sweep-4*h.pitch;
  poly([-13,-47,-31,-68+crest,-17,-64+crest*.4,-7,-60,-12,-73+crest*.7,0,-64,6,-54],'#23324e',ink,2);
  circle(0,-46,18,ink);
  poly([-15,-51,-9,-59,1,-62,10,-60,17,-53,21,-44,11,-34,3,-35,-5,-40,-14,-38,-10,-45],cream,ink,1.7);
  poly([15,-45,28,-41,16,-38],gold,ink,1.6);
  const blink=max(.08,smooth(0,.055,abs(age%4.4-4.30))*(1-.35*h.rush));
  c.save();c.translate(9,-48);c.scale(1,blink);circle(0,0,4.6,ink);circle(1,-1.6,1.4,'#fff');c.restore();
  poly([-16,-36,1,-33,13,-35,10,-27,-9,-27,-18,-30],'#c74425',ink,1.5);
  line(-13,-34,7,-31,gold,3);circle(5,-29,3.5,gold);c.restore();
}
