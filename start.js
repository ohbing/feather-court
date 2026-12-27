const src=name=>'assets/'+name;
const clips={leap:['footstep_concrete_001.ogg',-12],touch:['footstep_concrete_000.ogg',-11],air:['cloth.wav',-10],wind:['swing.wav',-8],slash:['swing3.wav',-8],impact:['impactMetal_medium_001.ogg',-8],drop:['chainmail1.wav',-10],start:['metal-ringing.wav',-16]};
const voices={};
for(const [key,[name,db]] of Object.entries(clips)){
  const a=new Audio(src(name));a.preload='auto';a.volume=pow(10,db/20);voices[key]=a;
}
function sound(name){
  const a=voices[name];if(!a)return;
  if(a.currentTime>0)a.currentTime=0;
  a.play().catch(()=>{});
}
const keys=new Set('KeyA KeyD KeyW KeyS ArrowLeft ArrowRight ArrowDown ArrowUp KeyK KeyX KeyJ KeyZ KeyL KeyR Space ShiftLeft ShiftRight Escape Enter Digit2 Numpad2'.split(' '));
let prevTime=0,balance=0,lastMode='';
function frame(time){
  const elapsed=prevTime?clamp((time-prevTime)*.001,0,.10):0;
  prevTime=time;balance+=elapsed;
  while(balance>=dt){step();balance-=dt}
  if(mode!=='pause'||lastMode!==mode)render();
  lastMode=mode;
  requestAnimationFrame(frame);
}
function titleChoice(x, y) {
  if (x >= 395 && x <= 885 && y >= 440 && y <= 523) {
    return 0;
  }
  if (x >= 531 && x <= 749 && y >= 530 && y <= 577) {
    return 3;
  }
  return -1;
}

function pointAtTitle(e){
  const box=canvas.getBoundingClientRect();
  return titleChoice((e.clientX-box.left)*1280/box.width,(e.clientY-box.top)*720/box.height);
}
function trackPointer(e){
  titleHover=mode==='cover'&&e?pointAtTitle(e):-1;
  canvas.style.cursor=titleHover>=0?'pointer':'';
}
async function boot(){
  const images=['sky','clock','summit','city','sanctum','arch','fern','stone','warden','sentinels','plume','tide','nocturne','regalia','nocturne-sketch','regalia-sketch'].map(async name=>{
    const a=new Image();a.src=src(name+'.png');await a.decode();art[name]=a;
  });
  for(const type of ['Serif','Sans']){
    const f=new FontFace('Court'+type,'url("'+src('Noto'+type+'SC.ttf')+'")',{weight:'100 900'});
    document.fonts.add(f);images.push(f.load());
  }
  await Promise.all(images);prepare();begin();mode='cover';fade=0;render();
  document.querySelector('#load').hidden=true;canvas.focus();
  canvas.addEventListener('pointermove',e=>{if(mode==='cover')trackPointer(e)});
  canvas.addEventListener('pointerleave',()=>trackPointer(null));
  canvas.addEventListener('click',e=>{
    if(mode!=='cover'||e.button!==0)return;
    const choice=pointAtTitle(e);
    if(choice>=0)startTitle(choice);
  });
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(!keys.has(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();if(!e.repeat)key(e.code,type==='keydown');
  });
  window.addEventListener('blur',()=>{held.clear();if(mode==='play')mode='pause';prevTime=0});
  document.addEventListener('visibilitychange',()=>{prevTime=0});
  requestAnimationFrame(frame);
}
boot().catch(e=>{document.querySelector('#info').textContent='载入失败，请重新打开游戏。';console.error(e)});
