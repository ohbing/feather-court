const files=window.embedded||{};
const src=name=>files[name]||'assets/'+name;
const clips={
  toll:['impactBell_heavy_002.ogg',-14],slam:['impactPunch_heavy_000.ogg',-4],
  surge:['impactPunch_heavy_002.ogg',-9],sweep:['swing2.wav',-5],
  leap:['footstep_concrete_001.ogg',-12],touch:['footstep_concrete_000.ogg',-11],air:['cloth.wav',-10],wind:['swing.wav',-8],slash:['swing3.wav',-8],impact:['impactMetal_medium_001.ogg',-8],drop:['chainmail1.wav',-10],start:['metal-ringing.wav',-16]};
const voices={};
for(const [key,[name,db]] of Object.entries(clips)){
  const a=new Audio(src(name));a.preload='auto';a.volume=pow(10,db/20);voices[key]=a;
}
function sound(name){
  const a=voices[name];if(!a)return;
  if(a.currentTime>0)a.currentTime=0;
  a.play().catch(()=>{});
}
const keys=new Set('KeyM KeyU KeyI KeyF KeyC KeyA KeyD KeyW KeyS ArrowLeft ArrowRight ArrowDown ArrowUp KeyK KeyX KeyJ KeyZ KeyL KeyR Space ShiftLeft ShiftRight Escape Enter Digit2 Numpad2'.split(' '));
const STAGE1_IMAGES=['nocturne','regalia','nocturne-sketch','regalia-sketch'];
const STAGE2_IMAGES=['sky','clock','summit','city','sanctum','arch','fern','stone','warden','sentinels','plume','tide'];
const FONTS=['Serif','Sans'];
const RETRY_BANNER=[430,662,850,702];
const loadEl=document.querySelector('#load'),infoEl=document.querySelector('#info');
const decodedImages=new Set(),loadedFonts=new Set();
const imagePromises=new Map(),fontPromises=new Map();
let stage1State='idle',stage1Token=0,started=false;
let worldState='idle',worldReady=false,stage2Token=0,worldTasks=null,worldBaked=0,worldDecodeDone=false;
let retryHover=false,loadCursorForced=false;
let prevTime=0,balance=0,lastMode='';

function loadImage(name){
  if(decodedImages.has(name))return Promise.resolve();
  let p=imagePromises.get(name);
  if(!p){
    p=(async()=>{
      try{
        const a=new Image();
        a.decoding='async';
        a.src=src(name+'.webp');
        await a.decode();
        art[name]=a;
        decodedImages.add(name);
      }finally{
        imagePromises.delete(name);
      }
    })();
    imagePromises.set(name,p);
  }
  return p;
}
function loadFont(type){
  if(loadedFonts.has(type))return Promise.resolve();
  let p=fontPromises.get(type);
  if(!p){
    p=(async()=>{
      try{
        const f=new FontFace('Court'+type,'url("'+src('Noto'+type+'SC.ttf')+'")',{weight:'100 900'});
        await f.load();
        document.fonts.add(f);
        loadedFonts.add(type);
      }finally{
        fontPromises.delete(type);
      }
    })();
    fontPromises.set(type,p);
  }
  return p;
}
function canRunTask(task){
  if(task.done)return false;
  if(task.ready&&!task.ready())return false;
  for(const dep of task.deps)if(!decodedImages.has(dep))return false;
  return true;
}
function checkWorldReady(){
  if(worldReady||!worldTasks||!worldDecodeDone)return;
  if(worldBaked>=worldTasks.length){
    releaseWorldArt();
    worldReady=true;
    worldState='ready';
  }
}
function pumpWorldBake(urgent){
  if(worldReady||!worldTasks||worldState==='error')return;
  const budget=urgent?12:6,maxTasks=urgent?3:2,start=performance.now();
  let ran=0;
  for(const task of worldTasks){
    if(!canRunTask(task))continue;
    try{
      task.run();
    }catch(e){
      worldState='error';
      console.error(e);
      return;
    }
    task.done=true;
    worldBaked++;
    ran++;
    if((!urgent&&task.heavy)||ran>=maxTasks||performance.now()-start>=budget)break;
  }
  if(ran>0)checkWorldReady();
}
function startStage2(){
  if(worldReady||worldState==='loading')return;
  if(!worldTasks)worldTasks=createWorldTasks();
  worldState='loading';
  worldDecodeDone=false;
  const token=++stage2Token;
  Promise.all(STAGE2_IMAGES.map(name=>loadImage(name))).then(()=>{
    if(token!==stage2Token)return;
    worldDecodeDone=true;
    checkWorldReady();
  }).catch(e=>{
    if(token!==stage2Token)return;
    worldState='error';
    console.error(e);
  });
}
function worldProgress(){
  let decoded=0;
  for(const name of STAGE2_IMAGES)if(decodedImages.has(name))decoded++;
  const totalTasks=worldTasks?worldTasks.length:16;
  const ratio=decoded/STAGE2_IMAGES.length*.7+(totalTasks?worldBaked/totalTasks*.3:0);
  const pct=worldReady?100:min(99,Math.floor(ratio*100));
  return {decoded,totalImages:STAGE2_IMAGES.length,pct};
}
function paintLoadStatus(waitingWorld){
  if(worldReady)return;
  const isError=worldState==='error';
  if(!waitingWorld&&!(mode==='cover'&&isError))return;
  const {decoded,totalImages,pct}=worldProgress();
  const text=isError
    ?(waitingWorld?'场景载入失败，点按画面重试':'部分场景载入失败，点按此处重试')
    :(decoded<totalImages?'正在载入场景…… '+pct+'%（'+decoded+'/'+totalImages+'）':'正在准备场景缓存…… '+pct+'%');
  c.save();
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
  const w=440,h=40,cx=640,cy=682;
  ribbon(cx,cy,w,h);
  if(!isError){
    const barW=w-64,barX=cx-barW/2,barY=cy+13;
    rect(barX,barY,barW,3,'#ffffff26');
    rect(barX,barY,barW*clamp(pct/100),3,goldEdge);
  }
  label(text,cx,isError?cy+6:cy+4,17,isError?'#ffd2b8':pearl);
  c.restore();
}
function syncLoadCursor(waitingWorld){
  const want=waitingWorld&&worldState==='error';
  if(want!==loadCursorForced){
    loadCursorForced=want;
    canvas.style.cursor=want?'pointer':((mode==='cover'&&(titleHover>=0||retryHover))?'pointer':'');
  }
}
function frame(time){
  const elapsed=prevTime?clamp((time-prevTime)*.001,0,.10):0;
  prevTime=time;balance+=elapsed;
  const urgent=!worldReady&&((mode==='coloring'&&titleTime+dt>=fadeAt)||(mode!=='cover'&&mode!=='coloring'));
  pumpWorldBake(urgent);
  let waitingWorld=false;
  while(balance>=dt){
    if(!worldReady){
      if(mode==='coloring'){
        if(titleTime+dt<fadeAt){
          step();
        }else{
          if(titleTime>=fadeAt)titleTime=fadeAt-1e-4;
          age+=dt;
          waitingWorld=true;
        }
      }else if(mode==='cover'){
        step();
      }else{
        waitingWorld=true;
      }
    }else{
      step();
    }
    balance-=dt;
  }
  if(!worldReady&&mode==='coloring'&&titleTime+dt>=fadeAt){
    if(titleTime>=fadeAt)titleTime=fadeAt-1e-4;
    waitingWorld=true;
  }
  if(!worldReady&&mode!=='cover'&&mode!=='coloring')waitingWorld=true;
  score.tick(elapsed);
  if(mode!=='pause'||lastMode!==mode||!worldReady){
    if(!worldReady&&mode!=='cover'&&mode!=='coloring'){
      c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
      c.lineCap='round';c.lineJoin='round';
      cover();
    }else{
      render();
    }
    paintLoadStatus(waitingWorld);
  }
  syncLoadCursor(waitingWorld);
  lastMode=mode;
  requestAnimationFrame(frame);
}
function musicKey(){
  if(!score.started&&!score.muted)score.unlock();
  else score.toggle();
  if(mode==='pause')lastMode='';
}
function titleChoice(x, y) {
  if(x>=1006&&x<=1258&&y>=21&&y<=72)return 7;
  if (x >= 395 && x <= 885 && y >= 440 && y <= 523) {
    return 0;
  }
  if (x >= 531 && x <= 749 && y >= 530 && y <= 577) {
    return 3;
  }
  if(record&&x>=467&&x<=813&&y>=578&&y<=623)return 6;
  return -1;
}

function pointAtTitle(e){
  const box=canvas.getBoundingClientRect();
  return titleChoice((e.clientX-box.left)*1280/box.width,(e.clientY-box.top)*720/box.height);
}
function inRetryBanner(e){
  if(!e)return false;
  const box=canvas.getBoundingClientRect();
  const x=(e.clientX-box.left)*1280/box.width,y=(e.clientY-box.top)*720/box.height;
  return x>=RETRY_BANNER[0]&&x<=RETRY_BANNER[2]&&y>=RETRY_BANNER[1]&&y<=RETRY_BANNER[3];
}
function trackPointer(e){
  titleHover=mode==='cover'&&e?pointAtTitle(e):-1;
  retryHover=mode==='cover'&&worldState==='error'&&inRetryBanner(e);
  if(!loadCursorForced)canvas.style.cursor=(titleHover>=0||retryHover)?'pointer':'';
}
function bindEvents(){
  canvas.addEventListener('pointermove',e=>{if(mode==='cover')trackPointer(e)});
  canvas.addEventListener('pointerleave',()=>trackPointer(null));
  canvas.addEventListener('click',e=>{
    if(e.button!==0)return;
    if(!worldReady&&worldState==='error'){
      if((mode==='coloring'&&titleTime+dt>=fadeAt)||(mode!=='cover'&&mode!=='coloring')){
        startStage2();return;
      }
      if(mode==='cover'&&inRetryBanner(e)){
        retryHover=false;
        if(!loadCursorForced)canvas.style.cursor=titleHover>=0?'pointer':'';
        startStage2();return;
      }
    }
    if(mode!=='cover')return;
    const choice=pointAtTitle(e);
    if(choice===7){musicKey();return}
    if(choice>=0)startTitle(choice);
    score.unlock();
  });
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(!keys.has(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    if(e.repeat)return;
    if(type==='keydown'&&!worldReady&&worldState==='error'&&((mode==='coloring'&&titleTime+dt>=fadeAt)||(mode!=='cover'&&mode!=='coloring'))&&(e.code==='Enter'||e.code==='Space')){
      startStage2();return;
    }
    if(e.code==='KeyM'){if(type==='keydown')musicKey();return}
    key(e.code,type==='keydown');
    if(type==='keydown')score.unlock();
  });
  window.addEventListener('blur',()=>{held.clear();if(mode==='play')pauseGame();prevTime=0});
  document.addEventListener('visibilitychange',()=>{
    score.visibility();
    if(document.hidden&&mode==='play')pauseGame();
    prevTime=0;
  });
  window.addEventListener('pagehide',()=>{if(mode==='play'||mode==='pause')storeJourney(true)});
}
function updateStage1Info(){
  if(!infoEl||stage1State!=='loading')return;
  const total=STAGE1_IMAGES.length+FONTS.length;
  let done=0;
  for(const name of STAGE1_IMAGES)if(decodedImages.has(name))done++;
  for(const type of FONTS)if(loadedFonts.has(type))done++;
  infoEl.textContent='正在载入封面…… '+Math.round(done/total*100)+'%（'+done+'/'+total+'）';
}
async function bootStage1(){
  if(stage1State==='loading'||stage1State==='ready')return;
  stage1State='loading';
  const token=++stage1Token;
  if(loadEl)loadEl.style.cursor='';
  updateStage1Info();
  try{
    const jobs=[
      ...STAGE1_IMAGES.map(name=>loadImage(name).then(()=>{if(token===stage1Token)updateStage1Info()})),
      ...FONTS.map(type=>loadFont(type).then(()=>{if(token===stage1Token)updateStage1Info()}))
    ];
    await Promise.all(jobs);
    if(token!==stage1Token)return;
    prepareCover();
    stage1State='ready';
    if(!started){
      started=true;
      begin();mode='cover';fade=0;render();
      if(loadEl)loadEl.hidden=true;
      canvas.focus();
      bindEvents();
      startStage2();
      requestAnimationFrame(frame);
    }
  }catch(e){
    if(token!==stage1Token)return;
    stage1State='error';
    if(infoEl)infoEl.textContent='封面载入失败，点按此处重试。';
    if(loadEl)loadEl.style.cursor='pointer';
    console.error(e);
  }
}
if(loadEl)loadEl.addEventListener('click',()=>{if(stage1State==='error')bootStage1()});
bootStage1();
