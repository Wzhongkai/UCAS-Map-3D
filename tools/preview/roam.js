// X east, Y north, Z up. A positive pitch looks down.
let mode = 'map', world, overview, poseFrame = 0, mapMoved = false, mapZoomed = false, replay = false;
const body = {x:0,y:0,z:0,vz:0,grounded:true}, eye = 1.64;
const held = new Set(), taps = new Set(), stick = {x:0,y:0}, help = document.querySelector('footer .help');
const mapHelp = help.textContent;
let lastTime = 0, motionFrame = 0, smoothZ = 0, respawn, dragOnly = false;
const locked = () => document.pointerLockElement === canvas;
const keyOf = item => item ? (item===curr && entrance) || item.file.split('/').pop().slice(0,-6) : '';
const presets = {
  // Start X,Y, aim X,Y, target height above ground, optional upper limit on floor Z.
  '': [124,-168,111,-129,21],
  'clock-tower': [135.5,-162,111,-129,19,7.5],
  'library': [22,-209.41,-26.10,-209.11,9],
  'library-court': [-48.80417,-213.96306,-65.61,-220.85,-2.2,11],
  'teaching-01': [67,-179.5,36,-136,10,7.3],
  'teaching-03': [-1.6,-62.4,4,-36,7,4.1],
  'teaching-03-f1': [-24.4901,-36.9925,-18.3751,-24.3360,1.76,2.85],
  'teaching-03-f2': [-20.7150,-22.3617,-30.8630,-21.9496,-.94,7.0],
  'teaching-03-f3': [5.5998,-31.2468,-11.9399,-39.5518,1.13,11.06],
  'memorial-tower': [-43.56,118.56,-78.47,82.65,15.7,9.35],
  'west-gate-in': [138.1,-188.2,106.3,-143.7,4.0,5.8],
  'west-north-road': [107.89,-51,101.55,-12,2.79,4.25],
  'teaching-01-south': [124.3,-156.52,102.8,-143.5,2.25,6.8],
  'canteen-02-south': [-121.3,37.4,-151,50,2.25,6],
  'college-01-west': [-43.56,118.56,-78.47,82.65,15.7,9.35],
  'college-02-north': [-7.51,102.8,-7.51,83.19,-2.78,8.8],
  'student-12': [727.19,-687.14,727.19,-716,6],
  'student-14': [603.55,-687.30,603.55,-716,6],
  'conference-center': [75.91,-258,75.91,-283.4,7.7],
  'administration': [0,-257,0,-280,7],
  'canteen-05': [-195,65,-191,83,4.6],
  'canteen-01': [-18,344,-29.5,368,5.4,2],
  'badminton-hall': [-32.88,329.3,-44.7,327.66,3.12,2],
  'fitness-workshop': [2.6,309,1.1,322.7,2.45,2],
  'ucas-bridge': [113,-71.66,245,-49.8,1.6,8],
  'underpass': [179,-379.3,242,-378.9,.4,4],
  'sports-center': [399,-99,350,-75,9,4],
  'auditorium': [391,-96,435,-96,9],
  'science-and-art': [335,-381,362,-374.13,9,2],
  'science-west': [346.2,-374.13,362,-374.13,7,2],
  'science-east': [438.5,-377.3,430.9,-378,2.45,2],
  'canteens-west': [535,-464.04,554,-464.04,5,1],
  'sino-danish-center': [411,-512,391,-465,8],
  'canteens-03-04': [526,-464.04,554,-464.04,6,1],
  'guoke-cafe': [-50,205,-43,184,4],
  'field-station': [-122,135,-133,161,4.8],
  'main': [166,-209.4,145.6,-209.4,2.5],
  'west-north-01': [78.74,364.78,72.94,364.07,1.6],
  'west-north-02': [-67.93,689,-72.95,686.1,1.6],
  'east-southwest': [355.05,-753.65,359.75,-750.23,1.6],
  'east-north': [289,-206.8,268.54,-198.4,1.9]
};

// Fly views need a clear line of sight above the approach trees. The pedestrian
// start is separate, so changing modes never spawns someone on a roof.
const aerial={
 'canteen-01':[12,309,38,-28,368,3],
 'badminton-hall':[-13,345,14,-45,328,3],
 'fitness-workshop':[13,279,24,5,333,2],
 'teaching-01':[97,-219,43,40,-132,14],
 'teaching-03':[22,-76,29,4,-33,13],
 'library':[47,-222,38,-55,-209,14],
 'memorial-tower':[-36,119,26,-78.47,82.65,24],
 'ucas-bridge':[112,-100,29,189,-60,9],
 'sports-center':[413,-118,38,341,-74,11],
 'science-and-art':[308,-390,27,364,-374,10],
 'canteens-03-04':[492,-478,29,576,-462,8]
};
function startPoint(item) {
  const key = keyOf(item);
  if (mapMoved && mode === 'map') {
    const [x,y] = center;
    const ground = world.landing(x,y);
    if (ground) return [x,y,ground[2],yaw,0];
  }
  let spot = presets[key];
  if (!spot) {
    const [a,b,c] = item.origin, [w,h,k] = item.size;
    const x = a+w/2, y = b+h/2;
    const offset=Math.min(36,Math.max(w,h)*.38+5);
    spot = [x,b-offset,x,y,Math.min(11,k*.38),c+5];
  }
  const [x,y,tx,ty,tz,ceiling] = spot;
  for (const [u,v] of [[0,0],[2,0],[0,3],[-3,0],[0,-4],[6,4],[-5,-5],[12,0],[0,14]]) {
    const p = world.landing(x+u,y+v,ceiling) || world.landing(x+u,y+v);
    if (p) return [...p,Math.atan2(tx-p[0],ty-p[1]),Math.atan2(eye-tz,Math.hypot(tx-p[0],ty-p[1]))];
  }
  return [124,-168,world.surface(124,-168),-.33,-.4];
}
function stopInput() {
  held.clear(); taps.clear(); fingers.clear();
  stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = '';
  lastTime = 0;
}
function unlock() {
  stopInput();
  if (locked()) document.exitPointerLock();
  if (world) updateMode();
}
function updateMode() {
  const roaming = mode !== 'map', walking = mode === 'walk';
  document.body.classList.toggle('roaming',roaming);
  for (const b of $('modes').children) b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  $('departure').textContent = '起点 · ' + (placeTitle() || (mapMoved ? '选定位置' : '钟塔广场'));
  $('rise').textContent = walking ? '跳跃' : '上升';
  $('sink').hidden = walking;
  $('lookTip').textContent = locked() ? 'Esc 释放鼠标' : dragOnly ? '拖动环视 · 点击重试锁定' : '点击锁定鼠标，或拖动环视';
  help.textContent = !roaming ? mapHelp : 'WASD 移动　' +
    (walking ? '空格 跳跃　Shift 奔跑' : '空格 / E 上升　Q 下降　Shift 加速') + '　V 切换　P 拍照　R 复位';
  updateUI();
}
function changeView() {
  poseFrame = 0;
  if (replay) {
    replay = false;
    const anchor = curr ? '#'+keyOf(curr) : '';
    if (/^https?:$/.test(location.protocol)) history.replaceState(null,'',location.pathname+location.search+anchor);
  }
}
function putBody(x,y,z) {
  Object.assign(body,{x,y,z,vz:0,grounded:true});
  smoothZ=z; center=[x,y,z+eye];
}
function resetRoam() {
  if (!respawn) return;
  stopInput(); changeView();
  const [x,y,z,a,b]=respawn;
  yaw=a; pitch=b;
  putBody(x,y,z);
  if (mode==='fly' && !/^teaching-03-f[123]$/.test(keyOf(curr))) {
    const shot=!mapMoved&&aerial[keyOf(curr)];
    if(shot){
      const [u,v,w,i,j,k]=shot;
      center=[u,v,w];yaw=Math.atan2(i-u,j-v);pitch=Math.atan2(w-k,Math.hypot(i-u,j-v));
      paint();return;
    }
    // Start above the same approach, facing the selected landmark.
    const bridge = ['ucas-bridge','underpass'].includes(keyOf(curr));
    const gate = curr?.file.startsWith('models/gates/') && keyOf(curr)!=='perimeter';
    const court=keyOf(curr)==='library-court';
    const lift = bridge ? 1.25 : court ? 2 : gate ? 3 : 18;
    center[2]+=lift;
    pitch = bridge ? .10 : court ? b+.12 : gate ? (keyOf(curr)==='main' ? .15 : .39) : Math.max(.08,b+.40);
  }
  paint();
}
function setMode(next) {
  if (!world || next===mode) return;
  stopInput(); changeView();
  if (mode==='map') {
    overview={center:center.slice(),yaw,pitch,span,alone};
    respawn=startPoint(curr);
    alone=false;mode=next;resetRoam();
  } else if (next==='map') {
    unlock(); mode=next;
    ({center,yaw,pitch,span,alone}=overview);
  } else if (next==='walk') {
    mode=next;
    const [x,y,z]=center;
    const p=world.landing(x,y,z-eye+.4) || world.landing(x,y);
    if (p) putBody(...p); else resetRoam();
    pitch=clamp(pitch,-1.1,1.1);
  } else {
    mode=next;
  }
  canvas.focus({preventScroll:true}); updateMode();
}
for (const btn of $('modes').children) btn.onclick=()=>setMode(btn.dataset.mode);
$('reset').onclick=()=>{resetRoam();canvas.focus()};
function look(dx,dy,speed=.00245) {
  if (!dx && !dy) return;
  changeView();
  yaw+=dx*speed; pitch=clamp(pitch+dy*speed,-1.54,1.54); paint();
}
function frame() {
  if (!motionFrame) motionFrame=requestAnimationFrame(advance);
}
function jump() {
  if (mode==='walk' && body.grounded) {
    body.vz=6.45;body.grounded=false;
    changeView();frame();
  }
}
function advance(now) {
  motionFrame=0;
  if (mode==='map' || $('shot').open || document.hidden) return;
  const dt=lastTime ? clamp((now-lastTime)/1000,0,.12) : 1/60;
  lastTime=now;
  const down=code=>Number(held.has(code)||taps.has(code));
  const x=down('KeyD')-down('KeyA')+stick.x, y=down('KeyW')-down('KeyS')+stick.y;
  const z=mode==='fly' ? Math.max(down('Space'),down('KeyE'))-down('KeyQ') : 0;
  const length=Math.max(1,Math.hypot(x,y,z));
  const fast=down('ShiftLeft')||down('ShiftRight');
  const speed=(mode==='walk' ? (fast?7.6:4.5) : (fast?45:13))*dt/length;
  const sin=Math.sin(yaw), cos=Math.cos(yaw);
  if (x||y||z) changeView();
  if (mode==='fly') {
    // Pitch affects framing only. The stick and WASD travel parallel to the ground.
    center[0]=clamp(center[0]+(x*cos+y*sin)*speed,-920,1220);
    center[1]=clamp(center[1]+(y*cos-x*sin)*speed,-870,830);
    if (z) center[2]=clamp(center[2]+z*speed,-78,700);
  } else {
    const n=Math.max(1,Math.ceil(dt*90));
    for(let i=0;i<n;i++) world.walk(body,(x*cos+y*sin)*speed/n,(y*cos-x*sin)*speed/n,dt/n);
    smoothZ=body.grounded ? body.z+(smoothZ-body.z)*Math.exp(-dt*22) : body.z;
    center=[body.x,body.y,smoothZ+eye];
    if (!Number.isFinite(body.z)||body.z < -82) resetRoam();
  }
  taps.clear();paint();
  if (held.size||stick.x||stick.y||(mode==='walk'&&(!body.grounded||Math.abs(smoothZ-body.z)>.001))) frame();
  else lastTime=0;
}
const motionKeys=['KeyW','KeyA','KeyS','KeyD','Space','KeyQ','KeyE','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{
  if (e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.matches('input,textarea,[contenteditable]')||
      $('shot').open||!world) return;
  const code=e.code;
  const next={Digit1:'map',Digit2:'fly',Digit3:'walk',KeyV:mode==='walk'?'fly':'walk'}[code];
  if (next||code==='KeyP') {
    e.preventDefault();
    if (!e.repeat) {if (next) setMode(next); else takePhoto()}
    return;
  }
  if(mode==='map')return;
  if(code==='Escape'){unlock();return}
  if(code==='KeyR'){if(!e.repeat) resetRoam();return}
  if(!motionKeys.includes(code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(code==='Space'&&mode==='walk'){jump();return}
  if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
  held.add(code);taps.add(code);frame();
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',unlock);
document.addEventListener('visibilitychange',()=>{
  stopInput();
  if(!document.hidden && mode==='walk'&&!body.grounded&&!replay)frame();
});
search.addEventListener('focus',unlock);
function beginLook() {
  if (mode==='map'||$('shot').open) return;
  if (locked()) {unlock();return}
  canvas.focus({preventScroll:true});
  // If lock is denied, dragging still works. Passive cursor motion must not pan.
  try { canvas.requestPointerLock()?.catch(lockFailed) }
  catch { lockFailed() }
}
function lockFailed(){dragOnly=true;updateMode()}
document.addEventListener('pointerlockerror',lockFailed);
$('lookTip').onclick=beginLook;
canvas.addEventListener('click',e=>{
  if(!locked()&&!dragged&&!touchTap&&e.pointerType!=='touch')beginLook();
});
document.addEventListener('pointerlockchange',()=>{
  if(locked() && (mode==='map'||$('shot').open)){document.exitPointerLock();return}
  dragOnly=false;stopInput();updateMode();
});
document.addEventListener('mousemove',e=>{
  if (locked() && mode!=='map' && !$('shot').open)
    look(e.movementX,e.movementY);
});
// Prefer native full screen. When rotation is unavailable (including in-app
// browsers), rotate the layout instead and project touch input into its axes.
const smallScreen=matchMedia('(pointer:coarse),(max-width:700px),(max-height:520px)');
let forceWide=false, sideways=false, enteredFullscreen=false;
const screenDelta=(x,y)=>sideways ? [y,-x] : [x,y];
function updateScreen() {
  const landscape=innerWidth>innerHeight;
  const rotate=forceWide&&!landscape;
  const wide=rotate || (landscape && smallScreen.matches);
  const full=!!document.fullscreenElement;
  if (sideways!==rotate || document.body.classList.contains('wide')!==wide) {
    stopInput();
    sideways=rotate;
    document.body.classList.toggle('sideways',rotate);
    document.body.classList.toggle('wide',wide);
  }
  const button=$('landscape');
  button.hidden=!world || (landscape && !full && !forceWide && !document.fullscreenEnabled);
  button.lastElementChild.textContent=forceWide ? '退出横屏' : full ? '退出全屏' : landscape ? '全屏' : '横屏';
}
window.addEventListener('resize',updateScreen);
smallScreen.addEventListener('change',updateScreen);
document.addEventListener('fullscreenchange',()=>{
  if (enteredFullscreen && !document.fullscreenElement) forceWide=false;
  enteredFullscreen=!!document.fullscreenElement;
  updateScreen();
});
$('landscape').onclick=async()=>{
  const button=$('landscape');
  button.disabled=true;
  try {
    if (forceWide || document.fullscreenElement) {
      forceWide=false;
      if (document.fullscreenElement) await document.exitFullscreen();
    } else {
      forceWide=innerWidth<=innerHeight;
      // A portrait-only browser needs no full-screen permission for the CSS fallback.
      const canRotate=screen.orientation?.lock && matchMedia('(pointer:coarse)').matches;
      if (document.fullscreenEnabled && (!forceWide || canRotate)) await document.documentElement.requestFullscreen();
      if (forceWide && document.fullscreenElement) await screen.orientation?.lock?.('landscape');
    }
  } catch {
    // The button also works in portrait when the browser denies either API.
  } finally {
    updateScreen();
    button.disabled=false;
  }
};
function touchControl(el,move,release) {
  let pointer=null;
  el.onpointerdown=e=>{
    if(pointer!==null)return;
    e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);move(e);
  };
  el.onpointermove=e=>{if(e.pointerId===pointer)move(e)};
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
    if(e.pointerId===pointer){pointer=null;release()}
  };
}
touchControl($('stick'),e=>{
  const b=$('stick').getBoundingClientRect();
  const [x,y]=screenDelta(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);
  const r=Math.max(32,Math.hypot(x,y));
  stick.x=x/r;stick.y=-y/r;
  $('stick').firstElementChild.style.transform='translate('+stick.x*32+'px,'+(-stick.y*32)+'px)';
  frame();
},()=>{stick.x=stick.y=0;$('stick').firstElementChild.style.transform=''});
for(const [id,key] of [['rise','KeyE'],['sink','KeyQ']]){
  touchControl($(id),e=>{
    if (mode==='walk') {if(e.type==='pointerdown')jump()}
    else {held.add(key);frame()}
  },()=>held.delete(key));
}
