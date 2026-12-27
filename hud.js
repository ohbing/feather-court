// Original sprite sheet. Source rectangles and destination sizes are shared with veil.gd.
const uiTiles={
  crest:[70,4,1396,517,458,170], seal:[70,4,1396,517,238,88],
  banner:[36,521,1464,181,490,90], jewel:[121,718,139,284,22,41],
  plume:[377,725,242,270,23,26], speed:[638,757,470,195,38,18],
  medal:[1165,708,262,310,61,72], fin:[36,521,226,181,65,52]
};
const honey='#ffdb94',pearl='#fff7de',mist='#c5ddeb',lapis='#081531f2',goldEdge='#e7b969';
function prepareHud(){
  prepareOpening();
  cache.ui={};
  for(const [id,[x,y,w,h,dw,dh]] of Object.entries(uiTiles)){
    cache.ui[id]=bake(dw,dh,()=>c.drawImage(art.regalia,x,y,w,h,0,0,dw,dh));
  }
}
function icon(id,x,y,k=1,alpha=1){
  const tile=cache.ui[id],w=tile.width*k,h=tile.height*k;
  c.save();c.globalAlpha*=alpha;c.drawImage(tile,Math.round(x-w/2),Math.round(y-h/2),w,h);c.restore();
}
function label(s,x,y,size=18,col=pearl,classic=false,align='center'){
  c.textAlign=align;c.textBaseline='alphabetic';
  c.font=(classic?'600 ':'500 ')+size+'px '+(classic?'CourtSerif, serif':'CourtSans, sans-serif');
  c.fillStyle=col;c.fillText(s,x,y);
}
function tracked(text,y,size,step,col){
  const start=640-(text.length-1)*step/2;
  for(let j=0;j<text.length;j++)label(text[j],start+j*step,y,size,col,true);
}
function sides(y,gap,r,col=goldEdge){
  for(const d of [-1,1]){
    line(640+d*(gap+6),y,640+d*r,y,col);
    diamond(640+d*gap,y,4,4,col);diamond(640+d*r,y,9,1.6,col);
  }
}
function ribbon(x,y,w,h){
  const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;
  poly([l,y,l+15,t,r-15,t,r,y,r-15,b,l+15,b],lapis,'#e1b871cd',1.3);
  for(const d of [-1,1]){
    const end=x+d*(w/2-11);
    diamond(end,y,3,5,honey);line(x+d*(w/2-21),t+4,x+d*(w/2-10),y,'#bc9a6080');
    line(x+d*(w/2-21),b-4,x+d*(w/2-10),y,'#bc9a6080');
  }
}
function title(text,y,size,step){
  tracked(text,y+3,size,step,'#603918');
  tracked(text,y,size,step,pearl);
}
function keycap(key,x,y,w=50,sketch=false){
  const l=x-w/2,r=x+w/2;
  poly([l+4,y-14,r-4,y-14,r,y-10,r,y+10,r-4,y+14,l+4,y+14,l,y+10,l,y-10],
    sketch?'#fff':'#142e49',sketch?'#141923':'#c4a875',1.2);
  label(key,x,y+5.5,15,sketch?'#141923':honey);
}
function glint(x,y,a){
  c.save();c.globalAlpha*=a;
  halo(x,y,22,'#fffbd8');diamond(x,y,2,14,'#fffef4');diamond(x,y,10,1.5,'#fffef4');c.restore();
}
// Two aligned title plates share typography. Only the small coverage map changes during the wash.
function prepareOpening(){
  cache.drawing=bake(1280,720,()=>titlePlate(false));
  cache.painting=bake(1280,720,()=>titlePlate(true));
  const mask=bake(320,180,()=>{}).getContext('2d');
  const coverage=mask.createImageData(320,180),distance=new Float32Array(320*180);
  for(let i=0;i<distance.length;i++){
    const x=i%320*4+2-640,y=(i/320|0)*4+2-148,r=hypot(x,y);
    // Uneven paper edges break up the circular outline, while keeping the ink registered.
    const wash=26*sin(x*.022+sin(y*.05))*cos(y*.017)+13*sin(x*.058-y*.039)+8*sin(y*.13+cos(x*.024)*5)+4*sin(x*.18+y*.15);
    distance[i]=r+wash*smooth(12,176,r);
  }
  cache.wash={mask,coverage,distance,layer:bake(1280,720,()=>{}).getContext('2d')};
}
function titlePlate(painted){
  const dark='#141923',lineInk='#292733',accent=painted?honey:lineInk,letter=painted?pearl:dark;
  c.drawImage(painted?art.nocturne:art['nocturne-sketch'],0,0,1280,720);
  c.lineCap='round';c.lineJoin='round';
  function emblem(name,y){
    const [sx,sy,w,h,dw,dh]=uiTiles[name];
    c.drawImage(painted?art.regalia:art['regalia-sketch'],sx,sy,w,h,640-dw/2,y-dh/2,dw,dh);
  }
  emblem('crest',145);
  if(painted)title('羽时宫',332,96,141);else tracked('羽时宫',332,96,141,dark);
  sides(378,171,219,painted?goldEdge:lineInk);
  label('F E A T H E R    C O U R T',640,386,21,accent,true);
  emblem('banner',482);
  label('ENTER',587,491,20,accent,true);
  line(640,472,640,496,painted?goldEdge:lineInk);label('开  始',691,492,23,letter,true);
  keycap('2',562,552,31,!painted);label('从暮雨街启程',655,559,20,letter);
  if(record){
    keycap('C',520,598,31,!painted);
    label('继续  ·  '+NAME[areaFor(record.stone)]+'  '+(record.won?'已通关':(record.stone+1)+'/48'),664,605,19,letter);
  }
  sides(644,70,112,painted?'#b79864':lineInk);tracked('暮雨篇',650,18,32,accent);
}
function washLayer(radius){
  const {mask,coverage,distance,layer}=cache.wash;
  for(let i=0;i<distance.length;i++){
    const v=clamp((radius-distance[i]+74)/148);
    coverage.data[4*i+3]=Math.round(255*v*v*(3-2*v));
  }
  mask.putImageData(coverage,0,0);
  layer.globalCompositeOperation='copy';
  layer.drawImage(cache.painting,0,0);
  layer.globalCompositeOperation='destination-in';
  layer.drawImage(mask.canvas,0,0,1280,720);
  c.drawImage(layer.canvas,0,0);
}
const scoreNames=['未染之羽','白昼遗梦','永雨之城','逆潮祷告','溺神','雨歇天青'];
function titleMusic(){
  const active=score.started&&!score.muted,hover=titleHover===7;
  const outline='#1c2938',fill=hover?'#fff':'#fffffff0';
  c.save();
  poly([1006,46,1027,25,1237,25,1258,46,1237,67,1027,67],fill,outline,1.5);
  for(const x of [1019,1245])diamond(x,46,3,5,outline);
  keycap('M',1049,46,32,true);
  label((active?'播放中':score.muted?'已静音':'试听')+'  ·  未染之羽',1148,52,16,outline,true);
  for(let j=0;j<3;j++){
    const x=1220+j*5,r=active?5+4*sin(age*6+j*1.6):[3,7,4][j];
    line(x,46-r,x,46+r,outline,2);
  }
  c.restore();
}
function cover(){
  const opening=mode==='coloring',time=opening?titleTime:0;
  const u=clamp(time/paintTime),radius=-74+1098*(.6*u+.4*smooth(0,1,u));
  const dissolve=smooth(fadeAt,entryTime,time);
  c.save();
  if(dissolve>0){
    const zoom=1+.075*dissolve;
    c.translate(640,360);c.scale(zoom,zoom);c.translate(-640,-360);
    c.globalAlpha=1-dissolve;
  }
  if(u>=1)c.drawImage(cache.painting,0,0);
  else{
    c.drawImage(cache.drawing,0,0);
    if(opening)washLayer(radius);
  }
  for(let j=0;j<64;j++){
    const x=mod(j*277+71,1280),y=mod(149*j+age*(195+45*(j%5)),780)-48;
    if(abs(x-640)>210)line(x,y,x-1,y+12+j%22,hypot(x-640,y-148)<radius?'#95dfff48':'#162b492f');
  }
  if(!opening)titleMusic();
  if(!opening&&titleHover>=0&&titleHover!==7){
    const y=titleHover===0?485:titleHover===6?598:552,r=titleHover===0?123:titleHover===6?164:128;
    for(const d of [-1,1])diamond(640+d*(r+3*sin(age*4)),y,4.5,7,'#141923');
  }
  if(opening){
    for(let j=0;j<48;j++){
      const x=mod(j*191+16*sin(j+age),1280),y=mod(137*j-age*(6+j%11),730);
      const a=1-smooth(10,180,abs(hypot(x-640,y-148)-radius+66));
      if(a>0&&abs(x-640)>130){
        c.globalAlpha=(1-dissolve)*a;
        diamond(x,y,2,5,'#fff4b9');diamond(x,y,4,1,'#fffadb');
      }
    }
    c.globalAlpha=1-dissolve;
    const lit=smooth(0,.32,time);
    glint(640,88,lit*(.67+.3*sin(age*1.8)));
    glint(649,146,lit*(.7+.28*sin(age*2.8)));
    const edge=smooth(.77,1.02,time)*.76;
    glint(459,485,edge);glint(821,485,edge);
  }
  c.restore();
}
function binding(x,y,key,action){
  keycap(key,x,y,90);
  label(action,x+65,y+7,19,pearl,false,'left');
}
function overlay(){
  const won=mode==='won';
  rect(0,0,1280,720,won?'#030e24d9':'#040e22e9');
  if(won){
    icon('crest',640,166);glint(640,109,.8);
    title('雨歇天青',342,68,96);
    sides(390,10,200);diamond(640,390,5,9,honey);
    label('穿过暮雨，击败听雨司祭',640,449,23,pearl,true);
    label('重试   '+fails+'   次',640,489,18,honey);
    binding(445,578,'ESC','留在殿中继续探索');binding(765,578,'ENTER','重新启程');
    return;
  }
  ribbon(1102,50,300,40);
  label('M  '+(score.muted?'开启配乐':'静音')+'    ·    '+scoreNames[score.index],1102,56,16,mist);
  icon('seal',640,80,.89);title('风暂歇',178,48,74);
  sides(217,88,315);label(NAME[zone],640,224,20,honey,true);
  const lists=[
    [['A  D','左右移动'],['空格','跳跃 / 展翼'],['贴墙 + 空格','蹬墙跳'],['Shift','冲刺 / 闪避'],['Shift + J','突刺']],
    [['J','横斩 / 连斩'],['W + J','上劈'],['S + J','下劈 / 弹起'],['冲刺 W+J','上挑'],['L','回旋斩']],
    [['长按 U','松开蓄力斩'],['F','羽刃  ·  一格'],['I','回血  ·  一格'],['R',boss.active?'战斗中禁用':'回到落脚点'],['F11','全屏']]
  ];
  for(let i=0;i<3;i++){
    if(i)line(180+i*305,263,180+i*305,472,'#e9be7159');
    lists[i].forEach(([key,action],j)=>binding(260+305*i,280+j*45,key,action));
  }
  sides(508,11,355);diamond(640,508,4,7,honey);
  label('命中积攒羽息   ·   斩碎蓝珠，闪避赤珠与浪潮   ·   蓄力重击可破防',640,554,18,mist);
  icon('banner',640,612,.85);label('ESC   继续',640,622,20,honey);
  label(writable?'落脚点自动保存    ·    标题页按 C 继续':'当前浏览器无法保存进度',640,679,16,mist);
}
function playerHud(){
  poly([45,25,300,25,324,53,300,81,45,81],lapis,goldEdge,1.2);
  diamond(310,53,3,5,honey);
  icon('medal',51,53);
  label(['I','II','III','IV','V','VI'][zone],51,60,zone===2?19:22,honey,true);
  label(NAME[zone],145,51,20,pearl,true);label(EN[zone],145,71,12,honey,true);
  line(219,36,219,70,'#dfb76f99');diamond(219,53,2.5,4,goldEdge);
  icon('plume',243,53,1,hero.flown ? .22 : 1);
  icon('speed',281,53,1,hero.dashed ? .22 : 1);
  if(notice>0||!writable){
    const msg=!writable?'此浏览器无法保存进度':'已存至此处';
    c.save();c.globalAlpha=writable?clamp(notice*3):1;
    ribbon(170,109,235,35);label(msg,170,115,16,honey);c.restore();
  }
  if(zone<3&&hero.focus===0&&hero.hp===7)return;
  ribbon(1120,53,270,56);
  ribbon(1120,103,239,35);
  label('羽息',1044,109,15,honey);
  for(let i=0;i<2;i++){
    const x=1071+i*71,f=clamp((hero.focus-50*i)/50);
    rect(x,99,66,8,'#284160');rect(x,99,66*f,8,f===1?jade:'#60bacc');
    if(f===1){rect(x,99,66,2,cream);diamond(x+33,103,4,7,cream)}
  }
  const pulse=healthPulse(warningClock,hero.hp);
  for(let j=0;j<7;j++){
    const x=1024+32*j,low=j<hero.hp&&hero.hp<=2;
    if(low)halo(x,53,24+pulse*6,'#ff3b25');
    icon('jewel',x,53,low?1+pulse*.07:1,j<hero.hp ? 1 : .21);
    if(low){
      diamond(x,53,7.5,14,'#ff4834');diamond(x,52,3.6,10,'#ff9c56');diamond(x-2,49,2,5,cream);
    }
  }
}
function foeHud(){
  const b=boss,first=b.phase===1;
  const tint=first?'#7bf9fa':'#ffd18a',edge=first?'#1e939f':'#cb5520';
  ribbon(640,620,316,42);
  label('听 雨 司 祭',598,627,20,pearl,true);diamond(679,620,3,5,goldEdge);
  label(first?'初雨':'狂澜',728,627,19,tint,true);
  const w=580*clamp(b.life/total);
  rect(346,647,588,19,'#08152e');rect(347,648,586,17,goldEdge);rect(348,649,584,15,'#142137');
  if(w>0){
    rect(350,651,w,11,edge);rect(350,652,w,7,tint);rect(350,652,w,2,'#fffdefcc');
    diamond(350+w,656.5,3,7,cream);
  }
  for(let i=1;i<8;i++)rect(350+72.5*i,651,1.5,11,'#06173766');
  icon('fin',325,655);c.save();c.translate(1280,0);c.scale(-1,1);icon('fin',325,655);c.restore();
  if(b.state!=='end'){
    const ready=b.recover<=0;
    ribbon(640,690,160,32);
    label(ready?'破防':'回稳',613,696,15,ready?honey:mist);
    for(let j=0;j<2;j++){
      const x=653+24*j;
      diamond(x,690,9,10,ink);diamond(x,690,7,8,ready?goldEdge:'#557088');
      diamond(x,690,5,6,ready&&b.poise>=j+1?cream:ink);
      if(ready&&b.poise===j+.5)poly([x,684,x-5,690,x,696],cream);
    }
    if(!ready)line(640,702,640+50*(1-b.recover/4),704,honey,2);
  }
  if(['warn','burst','rest','break'].includes(b.state)){
    // Reserve the corner displays and keep the air above the boss clear for dives.
    const y=max(b.lock>0?108:52,b.y-camY-176);
    const lo=y<110?394:84,hi=y<110?914:1196;
    let x=clamp(b.x-camX,lo,hi);
    const px=hero.x-camX;
    if(abs(hero.y-camY-34-y)<70&&abs(px-x)<106)x=px+(px<625?133:-133);
    ribbon(x,y,116,38);
    label(b.state==='break'?'破防':b.state==='rest'?'反击':b.state==='burst'?'暴雨':moves[b.move],x,y+7,20,b.state==='rest'?honey:'#ffeddd');
  }
}
function hud(){
  if(mode==='pause'||mode==='won'){overlay();return}
  edgeWarning();playerHud();
  if(boss.active){
    foeHud();
    if(boss.lock>0){
      ribbon(640,50,260,38);label('潮柱将至   ·   离开红线',640,57,17,'#ffb395');
    }else if(hero.evade>0){ribbon(640,50,158,38);label('完美闪避',640,57,18,jade)}
  }
  let tip='';const progress=best-FIRST[zone];
  if(zone===0&&progress<2)tip='A D 移动    ·    空格跳跃，空中再按一次展翼    ·    Esc 查看招式';
  else if(zone===0&&save===3)tip='向右跳，按住 D 贴金边，按空格蹬墙后可再跳';
  else if(zone===0&&progress<4)tip='在空中按  SHIFT  冲刺     ·     落地后恢复';
  else if(zone===0&&progress<8)tip='空中按 S + J 下劈刀轮   ·   弹起后可再跳和冲刺';
  else if(zone===1&&save>=10&&save<=11)tip='在平台右端起跳，按住 D 和 S + J，连续踏过双轮';
  else if(zone===1&&progress<2)tip='S + J 下劈刀轮借力弹起    ·    冲刺不能穿过刀刃';
  else if(zone===2&&progress<2)tip='乘金色升降台到高处，再跃向右侧';
  else if(zone===2&&progress<8)tip='下落时按住 D 贴金边，按空格蹬墙，再次跳跃展翼';
  else if(zone===2&&progress>=9)tip='从宫顶继续向右，前往暮雨街';
  else if(zone===3&&progress<4)tip='按住 J 连斩    W + J 上劈    S + J 下劈    L 回旋斩';
  else if(zone===3)tip='长按 U 蓄力，金光亮起后松开   ·   冲刺中按 W + J 上挑';
  else if(zone===4&&progress<4)tip='命中积攒羽息   ·   每格可按 F 放出羽刃，或按 I 回血';
  else if(zone===4)tip='蓝珠可斩，赤珠须躲   ·   迎击冲刺可触发完美闪避';
  else if(zone===5&&!boss.active&&!crowned)tip='离开红线，跳过浪潮   ·   两次蓄力斩可破防';
  if(tip){
    c.font='500 18px CourtSans,sans-serif';
    const w=Math.max(348,Math.ceil(c.measureText(tip).width)+118);
    ribbon(640,663,w,46);
    icon('plume',640-w/2+40,663,.85);
    label(tip,654,670,18);
  }
  if(fade>0||retry>0){
    c.globalAlpha=fade>0?fade*2:.65*sin(PI*retry/.48);rect(0,0,1280,720,'#edf1ff');c.globalAlpha=1;
  }
}
function render(){
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  c.lineCap='round';c.lineJoin='round';
  if(mode==='cover'||(mode==='coloring'&&titleTime<=fadeAt)){cover();return}
  if(mode==='play'&&cache.wash)cache.drawing=cache.painting=cache.wash=null;
  c.save();
  const hitZoom=boss.active&&boss.slam>0?1-smooth(0,.36,.46-boss.slam):0;
  if(shakeX||shakeY||hitZoom>0){
    const pad=max(abs(shakeX),abs(shakeY)/.5625,16*hitZoom);
    c.translate(shakeX-pad,shakeY-pad*.5625);c.scale(1+pad/640,1+pad/640);
  }
  panorama();platforms();foreground();
  for(const e of guards)sentry(e);
  bossArt(boss);effects();player();bursts();c.restore();hud();
  if(mode==='coloring')cover();
}
