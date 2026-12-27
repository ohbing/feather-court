// Constant seeds keep the motion continuous across the city and canal.
const rainLayers=[[72,1288,744,-145,560,.35,.25,15,7,1.1,'#9ac8ff',.36,.13,.37,.21],
                  [48,1294,762,-265,980,.85,.65,26,13,1.8,'#dff0ff',.72,.59,.73,.64]];
function paintRain(ctx,t,camX,camY,strength){
  if(strength<=0)return;
  const scale=.75+.25*strength;
  ctx.save();ctx.lineCap='round';
  for(const [count,w,h,vx,vy,px,py,len,delta,width,col,alpha,u,v,seed] of rainLayers){
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.globalAlpha=alpha*strength;ctx.beginPath();
    for(let i=0;i<count;i++){
      const k=(i*.38196601125+seed)%1,speed=.88+k*.24;
      const x=mod((i*.75487766625+u)*w-camX*px+vx*speed*t,w);
      const y=mod((i*.569840291+v)*h-camY*py+vy*speed*t,h);
      const dy=(len+k*delta)*scale;
      ctx.moveTo(x,y-dy);ctx.lineTo(x+dy*vx/vy,y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle='#d6efff';ctx.lineWidth=1.3;ctx.globalAlpha=.62*strength;ctx.beginPath();
  for(let i=0;i<7;i++){
    const u=t/(.36+(i%3)*.07)+(i+.35)/7,n=Math.floor(u),phase=u-n;
    const x=mod((i+.15+mod(i*.618034+n*.754878,1)*.7)*1280/7-camX,1280);
    const y=717-mod(i*.56984+n*.381966,1)*9,r=2.5+phase*8.5,h=phase*(1-phase)*(30+8*(i%3));
    ctx.moveTo(x-r,y);ctx.lineTo(x,y-1.5);ctx.lineTo(x+r,y);
    for(let d=-1;d<=1;d+=2){ctx.moveTo(x+d*r*.42,y-h*.4);ctx.lineTo(x+d*r,y-h)}
  }
  ctx.stroke();ctx.restore();
}
