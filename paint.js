const canvas=document.querySelector('canvas'),screen2d=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
let c=screen2d;
const ink='#111a2e',cream='#fff8e4',gold='#ffcc76',jade='#63f6f4',red='#ff5d40';
const art={},cache={};
function circle(x,y,r,col,w=0,a=0,b=TAU){
  c.beginPath();c.arc(x,y,r,a,b);
  if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(x,y,u,v,col,w=1){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function poly(points,col,edge=null,w=1){
  c.beginPath();c.moveTo(points[0],points[1]);for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
  c.closePath();c.fillStyle=col;c.fill();
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function diamond(x,y,w,h,col){poly([x-w,y,x,y-h,x+w,y,x,y+h],col)}
function halo(x,y,r,col){
  const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,col+'9f');glow.addColorStop(1,col+'00');rect(x-r,y-r,2*r,2*r,glow);
}
function bake(w,h,paint){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  const old=c;
  try{
    c=el.getContext('2d',{willReadFrequently:true});
    c.imageSmoothingQuality='high';
    paint();
  }finally{
    c=old;
  }
  return el;
}
function pinion(){
  c.translate(225,225);
  for(let i=0;i<36;i++){
    rect(-9,-219,18,27,ink);if(i%6===0)rect(-6,-197,12,158,ink);c.rotate(TAU/36);
  }
  circle(0,0,194,ink,19);circle(0,0,170,ink,3);circle(0,0,47,ink,12);
}
function makeBlade(){
  c.translate(105,105);c.lineJoin='round';
  for(let i=0;i<18;i++){
    poly([59,-6,96,0,62,21],cream,ink,4);
    if(i%3===0)circle(0,0,99,'#ffe5a8b0',3,-.32,0);
    c.rotate(TAU/18);
  }
  circle(0,0,72,ink);circle(0,0,63,'#dc9a58',5);
  for(let j=0;j<8;j++){line(0,25,0,55,'#936246',8);circle(0,55,5,gold);c.rotate(PI/4)}
  circle(0,0,24,cream,2);circle(0,0,17,red);
}
const coverArt=['nocturne','regalia','nocturne-sketch','regalia-sketch'];
function prepareCover(){
  // Stage 1: prepare opening plates, wash mask and HUD tiles once.
  if(cache.ui&&cache.drawing&&cache.painting&&cache.wash)return;
  prepareHud();
  for(const k of coverArt)delete art[k];
}
function createWorldTasks(){
  // Keep the 2D backing stores together, avoiding GPU readbacks in software-rendered browsers.
  cache.floors=cache.floors||new Map();
  const backNames=['sky','clock','summit','city','city','sanctum'];
  const backColors=['225,235,253','128,158,199','255,225,231','17,46,89','10,53,72','16,47,67'];
  cache.back=cache.back||new Array(backNames.length);
  const floorWidths=[...new Set(ledges.map(([, ,w])=>w))];
  const tasks=[
    {deps:[],run(){cache.gear=bake(450,450,pinion);cache.blade=bake(210,210,makeBlade)}},
    {deps:['plume','tide'],run(){prepareImpact()}},
    {deps:['fern'],run(){
      cache.fern=bake(1012,328,()=>{
        // Soften the exposed sides and roots when the player falls below the ledges.
        c.drawImage(art.fern,0,0,1012,208);
        rect(0,207,1012,121,'#0e1627');
        c.globalCompositeOperation='destination-in';
        const hx=c.createLinearGradient(1,0,1011,0);
        hx.addColorStop(0,'#0000');hx.addColorStop(.08,'#000');
        hx.addColorStop(.92,'#000');hx.addColorStop(1,'#0000');
        rect(0,0,1012,328,hx);
        const vy=c.createLinearGradient(0,0,0,327);
        vy.addColorStop(.39,'#000');vy.addColorStop(.65,'#0005');vy.addColorStop(1,'#0000');
        rect(0,0,1012,328,vy);
      });
      cache.ferns=buildFerns();
    }},
    {deps:['warden'],run(){cache.boss=bake(390,399,()=>c.drawImage(art.warden,0,0,390,399))}},
    {deps:['sentinels'],run(){
      for(let i=0;i<2;i++){
        const box=i?[836,0,618,546]:[154,0,410,536];
        cache['body'+i]=bake(Math.round(box[2]*.45),Math.round(box[3]*.45),()=>{
          if(i){c.beginPath();c.moveTo(0,0);c.lineTo(279,0);c.lineTo(279,211);c.lineTo(238,245);c.lineTo(0,245);c.clip()}
          c.drawImage(art.sentinels,...box,0,0,c.canvas.width,c.canvas.height);
        });
        const wing=i?[805,519,691,473]:[80,510,607,502];
        cache['wing'+i]=bake(Math.round(wing[2]*.4),Math.round(wing[3]*.4),()=>{
          c.beginPath();c.moveTo(0,25);c.lineTo(233,25);c.lineTo(233,0);c.lineTo(c.canvas.width,0);
          c.lineTo(c.canvas.width,c.canvas.height);c.lineTo(0,c.canvas.height);c.clip();
          c.drawImage(art.sentinels,...wing,0,0,c.canvas.width,c.canvas.height);
        });
      }
    }},
    {deps:['arch'],heavy:true,run(){cache.arch=bake(1400,1010,()=>c.drawImage(art.arch,0,0,1400,1010))}},
    {deps:['arch'],heavy:true,ready:()=>!!cache.arch,run(){
      cache.wetArch=bake(1400,1010,()=>{
        c.drawImage(cache.arch,0,0);c.globalCompositeOperation='source-atop';rect(0,0,1400,1010,'#0e314c95');
      });
    }}
  ];
  for(let i=0;i<floorWidths.length;i+=12){
    const slice=floorWidths.slice(i,i+12);
    tasks.push({deps:['stone'],run(){
      for(const w of slice){
        if(cache.floors.has(w))continue;
        const big=w>300,src=big?[1,223,1252,343]:[253,779,746,303],width=w===1280?322:w+6;
        cache.floors.set(w,bake(width,Math.round(width*(big?.277:.405)),()=>c.drawImage(art.stone,...src,0,0,c.canvas.width,c.canvas.height)));
      }
    }});
  }
  for(let n=0;n<backNames.length;n++){
    const name=backNames[n],color=backColors[n];
    tasks.push({deps:[name],heavy:true,run(){
      cache.back[n]=bake(1672,941,()=>{
        c.drawImage(art[name],0,0);
        if(n===3||n===4){c.globalCompositeOperation='multiply';rect(0,0,1672,941,n===3?'#cadaff':'#7bedcf');c.globalCompositeOperation='source-over'}
        const fog=c.createLinearGradient(0,185,0,941);
        fog.addColorStop(0,'rgba('+color+',.025)');fog.addColorStop(1,'rgba('+color+','+(n<3?.77:.45)+')');
        rect(0,0,1672,941,fog);
      });
    }});
  }
  return tasks;
}
function releaseWorldArt(){
  for(const k of Object.keys(art))delete art[k];
}
function prepare(){
  prepareCover();
  for(const task of createWorldTasks())task.run();
  releaseWorldArt();
}
function gear(x,y,size,a,opacity){
  c.save();c.globalAlpha*=opacity;c.translate(x,y);c.rotate(a);c.drawImage(cache.gear,-size,-size,2*size,2*size);c.restore();
}
function panorama(){
  const mid=camX+640;
  // Source images are prepared once. Only the two adjacent layers overlap at a seam.
  let n=0;while(mid>SEAMS[n]+650)n++;
  const w=n<5?smooth(SEAMS[n]-650,SEAMS[n]+650,mid):0;
  for(let i=n;i<=n+(w>0?1:0);i++){
    const a=i===0?640:i===4?13575:SEAMS[i-1],b=i===3?21490:SEAMS[i]||23320;
    const dx=i===5?clamp(190+(camX-left)*.14,10,190):clamp((mid-a)/(b-a))*390;
    const dy=i===5?64:clamp(137+camY*.071,0,217);
    c.globalAlpha=i===n?1:w;c.drawImage(cache.back[i],-Math.round(dx),-Math.round(dy));
  }
  c.globalAlpha=1;
  const clockWeight=smooth(3505,4885,mid)-smooth(8235,9615,mid),summit=smooth(8235,9615,mid);
  const wet=smooth(13000,14150,mid),hall=smooth(20950,22100,mid);
  if(clockWeight>0)for(let i=0;i<11;i++){
    const x=i*435-160-camX*.25;if(x< -260||x>1540)continue;
    gear(x,710-i%2*654-camY*.19,236-i%2*48,age*(i%2?-.08:.08),.24*clockWeight);
  }
  if(hall<1){
    c.globalAlpha=(.54-.21*wet)*(1-hall);
    const first=mod(-86-camX*.57,1380)-1380;
    for(let x=first;x<1280;x+=1380){
      const y=Math.round(-186-clockWeight*96-summit*342-camY*.4),opacity=(.54-.18*wet)*(1-hall);
      if(wet<1){c.globalAlpha=opacity*(1-wet);c.drawImage(cache.arch,Math.round(x),y)}
      if(wet>0){c.globalAlpha=opacity*wet;c.drawImage(cache.wetArch,Math.round(x),y)}
    }
  }
  c.globalAlpha=1;
  for(let j=0;j<7;j++){
    const x=mod(j*333-camX*.37+sin(.34*age+j)*33,2110)-230,w=[23,145,75,39][j%4];
    poly([x,0,x+w,0,x+w-288,720,x-350,720],'#fff8df16');
  }
  if(clockWeight<1)for(let i=0;i<8;i++){
    const x=mod(i*39+age*52-camX*.35,2120)-180,y=194+sin(age*.8+i*.85)*26+cos(i*3.7)*47,s=cos(age*6+i)*7;
    line(x-13,y+s,x,y,'#44537275',1.8);line(x,y,x+13,y+s,'#44537275',1.8);
  }
  motes(.48,80);
  ferns();
}
function buildFerns(){
  // Place both rows once, below the nearby ledges at their resting positions.
  // Include a margin so foliage stays clear of the lower side of a steep climb.
  const list=[],width=cache.fern.width;
  const [lastX,,lastWidth]=ledges.at(-1);
  for(let d=0;d<2;d++){
    for(let x=ledges[0][0]-940+d*450;x<lastX+lastWidth;x+=940){
      let floor=-Infinity;
      for(const [lx,ly,w] of ledges){
        if(lx+w>x-200&&lx<x+width+200)floor=max(floor,ly);
      }
      if(floor>-Infinity)list.push([x,floor+124+d*36,d?1:.42]);
    }
  }
  return list;
}
function ferns(){
  const tile=cache.fern;
  for(const [wx,wy,alpha] of cache.ferns){
    const x=Math.round(wx-camX),y=Math.round(wy-camY);
    if(x>=1280||x+tile.width<=0||y>=720||y+tile.height<=0)continue;
    c.globalAlpha=alpha;
    c.drawImage(tile,x,y);
  }
  c.globalAlpha=1;
}
function motes(rate,count){
  c.beginPath();
  for(let i=0;i<count;i++){
    const x=mod(193*i-camX*rate+age*(i%41+12)+16*sin(age+i),1390)-55,y=mod(i*273+age*(12+i%26)-camY*rate,780)-26;
    if(i%7===0){
      const a=age+i*1.8,l=rate*7;c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.lineTo(x-l*sin(a)*.4,y+l*cos(a)*.4);
    }else{const r=rate*1.7+i%2;c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}
  }
  c.fillStyle='#fff9e599';c.fill();
}
function foreground(){
  const clockWeight=smooth(3505,4885,camX+640)-smooth(8235,9615,camX+640);
  if(clockWeight>0)for(let x=mod(-camX*1.16+6*sin(age*.81),940)-940;x<1316;x+=940){
    const opacity=clockWeight*.8*(x<0?1:.42);
    gear(x+147,850,240,age*.14,opacity);gear(x+733,838,206,-age*.12,opacity);
  }
  c.globalAlpha=1;motes(1.29,39);
  paintRain(c,age,camX,camY,smooth(13020,14200,camX+640)*(1-smooth(20800,22200,camX+640)));
}
function platforms(){
  for(let i=0;i<ledges.length;i++){
    const l=ledges[i];if(l[0]-camX>1320||l[0]+l[2]+(l[3]||0)<camX-40)continue;
    const [u,v,w]=at(i,clock),x=u-camX,y=v-camY;
    if(i===47){
      rect(x,y+66,w,300,'#0b1c38');for(let j=0;j<4;j++)c.drawImage(cache.floors.get(w),x+320*j,y);continue;
    }
    if(l.length>3){
      const ax=l[0]-camX+w/2,ay=l[1]-camY;
      line(ax,ay,ax+l[3],ay+l[4],'#916437',2);
      for(let j=0;j<=10;j++)diamond(ax+l[3]*j/10,ay+l[4]*j/10,3,5,cream);
      for(let j=0;j<2;j++){diamond(ax+l[3]*j,ay+l[4]*j,10,16,ink);diamond(ax+l[3]*j,ay+l[4]*j,6,11,gold)}
    }
    if(wallEdges.has(i)){
      const end=y+wallDepth;
      poly([x,y+6,x+33,y+6,x+24,end-27,x+9,end+5,x,end-4],'#15213b','#412d2a',2);
      line(x+9,y+11,x+9,end-10,'#875738',11);line(x+4,y+10,x+4,end-5,gold,4);
      line(x+14,y+10,x+14,end-13,cream,1.3);
      for(let j=0;j<5;j++){
        const py=end-28-j*36;
        const a=.54+.46*sin(6*age-j);
        c.globalAlpha=a;halo(x+4,py,22,gold);c.globalAlpha=1;
        for(const d of [-1,1])line(x+7,py-7,x+7+d*8,py+3,cream,2.8);
      }
      diamond(x+5,end-4,7,13,ink);diamond(x+5,end-4,4,9,gold);
    }
    c.drawImage(cache.floors.get(w),Math.round(x)-3,Math.round(y)-1);
    if(l.length>3){
      line(x,y,x+w,y,gold,4);halo(x+w*.5,y+12,44,gold);
      for(let d=-1;d<=1;d+=2)for(let j=0;j<3;j++){
        const tx=x+w*(.5+d*.38);line(tx,y+9+j*4,tx+d*(18+j*6),y+15+5*j+9*sin(clock*TAU/l[5]),cream,3);
      }
    }
    if(i===28&&!crowned){
      const fx=x+w-117,fy=y-69+sin(age*2)*7;halo(fx,fy,65,gold);
      for(let j=0;j<8;j++){
        const a=fx+j*4-14,b=fy+23-j*6,m=sin(j*.37+.3);
        line(a,b,a-8*m,b-30*m,cream,4);line(a,b,a+28*m,b-12*m,gold,4);
      }
      line(fx-26,fy+39,fx+20,fy-30,'#8d6031',2);
    }else if(i&&FIRST.includes(i)){
      line(x-72,y,x+72,y,cream,5);diamond(x,y+41,32,44,ink);diamond(x,y+41,22,33,gold);gear(x,y+41,18,age*.42,1);
    }else if(i){
      line(x+18,y-22,x+18,y,ink,2);diamond(x+18,y-22,7,13,ink);diamond(x+18,y-22,4,9,i<=best?gold:cream);
    }
  }
  for(const s of blades){
    if(abs(s[0]-camX-640)>950)continue;
    const [wx,wy]=wheel(s,clock),x=wx-camX,y=wy-camY,ax=s[0]-camX,ay=s[1]-camY,r=s[2];
    line(ax,ay,x,y,ink,7);line(ax,ay,x,y,gold,2);
    for(let j=0;j<s[3];j+=42){const a=mix(ax,x,j/s[3]),b=mix(ay,y,j/s[3]);circle(a,b,6,ink);circle(a,b,3,gold)}
    circle(ax,ay,13,ink);circle(ax,ay,9,gold,2);
    const phase=clock*TAU/s[4]+s[6],hit=hero.arm===s[0]?hero.flash:0,t=.26-hit;
    const recoil=sin(t*37)*exp(-t*14)*smooth(0,.09,hit),size=r*2.33;
    c.save();c.translate(x,y+7*recoil);c.rotate(clock*2.34+.31*sin(phase)+.22*recoil);
    c.scale(1+.12*recoil,1-.12*recoil);c.drawImage(cache.blade,-size/2,-size/2,size,size);
    if(hit>0){c.globalAlpha=hit/.26;halo(0,0,r*1.4,gold);circle(0,0,11,cream)}
    c.restore();
  }
}
