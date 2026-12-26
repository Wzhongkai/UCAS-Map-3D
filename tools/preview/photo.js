// Photos and composites stay local. The issue URL carries text and a reproducible camera only.
const siteURL='https://wzhongkai.github.io/UCAS-Map-3D/preview.html';
const issueURL='https://github.com/Wzhongkai/UCAS-Map-3D/issues/new';
const modeLabels={map:'总览',fly:'摄像机',walk:'人物'};
let photo=null, selection=0;
function encodeView(aspect) {
  const values=[...center,yaw%(Math.PI*2),pitch,span,aspect].map(n=>Number(n.toFixed(6)));
  return siteURL+'#view='+['1',mode,...values,Number(trees),Number(alone),keyOf(curr)].join(',');
}
function restorePhoto() {
  if(!location.hash.startsWith('#view='))return false;
  const args=location.hash.slice(6).split(',');
  if(args.length!==12 || args[0]!=='1'||!Object.hasOwn(modeLabels,args[1]))return false;
  const values=args.slice(2,11).map(Number);
  const [x,y,z,a,b,width,ratio,show,only]=values;
  const item=findFile(args[11])||null;
  if(!values.every(Number.isFinite)||Math.abs(x)>15000||Math.abs(y)>15000||Math.abs(z)>5000||
     Math.abs(a)>6.29||Math.abs(b)>1.571||width<4||width>16000||ratio<.05||ratio>20||
     ![0,1].includes(show)||![0,1].includes(only)||(args[11]&&!item))return false;
  if($('shot').open)$('shot').close();
  go(item,true,true,args[11]);
  // Older shared shots can be outside today's walking boundary. Retain their
  // exact framing as a camera view, without spawning a walker beyond the wall.
  const outside=args[1]==='walk'&&!world.inside(x,y,z-eye);
  if(args[1]!=='map')setMode(outside?'fly':args[1]);
  if(mode==='walk')putBody(x,y,z-eye);
  center=[x,y,z];yaw=a;pitch=b;span=width;trees=!!show;alone=!!only&&!!curr&&mode==='map';
  poseFrame=ratio;replay=true;updateMode();
  return true;
}

function canvasBlob(image) {
  return new Promise((resolve,reject)=>image.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
}
function surfaceImage(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}
function fileLink(id,blob) {
  const el=$(id),attr=el.tagName==='IMG'?'src':'href';
  if(el[attr]?.startsWith('blob:')) URL.revokeObjectURL(el[attr]);
  if(blob)el[attr]=URL.createObjectURL(blob);else el.removeAttribute(attr);
}
function notice(text) { $('notice').textContent=text }
function clearReal(){
  selection++;$('file').value='';$('consent').checked=false;$('submitPhoto').disabled=true;
  $('realFig').hidden=$('submitArea').hidden=true;$('localTip').hidden=false;
  $('pair').classList.remove('paired');$('pickReal').textContent='＋ 添加实景照片';
  fileLink('realImage');fileLink('savePair');
  if(photo)photo.composite=null;
  notice('');
}
async function takePhoto() {
  if(!world||$('shot').open)return;
  unlock();
  if (motionFrame)cancelAnimationFrame(motionFrame);
  motionFrame=0;
  // Copy immediately after a fresh draw, before the WebGL back buffer is discarded.
  const [x,y,w,h]=draw();
  const model=surfaceImage(w,h);
  model.drawImage(canvas,x,y,w,h,0,0,w,h);
  const compass=((yaw*180/Math.PI%360)+360)%360;
  const locationName=placeTitle() || (mode==='map'?'雁栖湖校区':'校园漫游');
  const info=[locationName,modeLabels[mode],(mode==='map'?'中心':'机位')+' XYZ ('+center.map(v=>v.toFixed(2)).join(', ')+') 米',
    '朝向 '+compass.toFixed(1)+'°','仰角 '+(-pitch*180/Math.PI).toFixed(1)+'°',
    mode==='map'?'画幅宽 '+span.toFixed(1)+' 米':'垂直视角 64°'].join(' · ');
  const snap=photo={model:model.canvas,info,link:encodeView(w/h),locationName,file:curr?.file};
  clearReal();$('shotMeta').textContent=info;
  $('modelImage').hidden=true;notice('正在生成截图…');$('shot').showModal();
  $('pickReal').disabled=true;$('saveModel').hidden=true;
  try {
    const png=await canvasBlob(model.canvas);
    if(photo!==snap)return;
    fileLink('modelImage',png);fileLink('saveModel',png);
    $('modelImage').hidden=$('saveModel').hidden=false;$('pickReal').disabled=false;notice('');
  } catch {notice('截图生成失败，请缩小窗口后重试。')}
}
$('photo').onclick=takePhoto;
$('closeShot').onclick=()=>$('shot').close();
$('shot').onclose=()=>{
  clearReal();fileLink('modelImage');fileLink('saveModel');
  photo=null;canvas.focus({preventScroll:true});
  if(mode==='walk'&&!body.grounded&&!replay)frame();
};
$('copyView').onclick=async()=>{
  const link=document.createElement('a');link.href=photo.link;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent='打开机位 ↗';
  try {await navigator.clipboard.writeText(photo.link);notice('机位链接已复制。')}
  catch {notice('请右键或长按链接进行复制。')}
  $('notice').append(' ',link);
};
$('pickReal').onclick=()=>$('file').click();
$('removeReal').onclick=clearReal;
$('consent').onchange=()=>{$('submitPhoto').disabled=!$('consent').checked||!photo?.composite};

function comparison(model,real) {
  // Preserve both frames without stretching or cropping. Portraits sit side by side.
  const sideBySide=model.width<model.height;
  const unit=sideBySide?900:1600;
  const height=sideBySide?1280:900;
  const gap=16, bar=64, offset=bar+height;
  const ctx=surfaceImage(sideBySide?2*unit+3*gap:unit+2*gap,sideBySide?offset+gap:2*offset+gap);
  ctx.fillStyle='#f9f8f2';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  for(const [i,img] of [model,real].entries()){
    const x=gap+(sideBySide?i*(unit+gap):0),y=sideBySide?0:i*offset;
    ctx.fillStyle='#184637';ctx.font='600 28px "Microsoft YaHei", sans-serif';
    ctx.fillText(i?'02   实景照片':'01   模型截图',x,y+44);
    ctx.fillStyle='#e1e7e1';ctx.fillRect(x,y+bar,unit,height);
    const s=Math.min(unit/img.width,height/img.height),w=img.width*s,h=img.height*s;
    ctx.drawImage(img,x+(unit-w)/2,y+bar+(height-h)/2,w,h);
  }
  return ctx.canvas;
}
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file||!photo)return;
  clearReal();
  const task=selection;
  notice('正在本机生成对照图…');
  let image;
  try {
    image=await createImageBitmap(file);
    if(task!==selection)return;
    const k=Math.min(1,1800/Math.max(image.width,image.height));
    const scaled=surfaceImage(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)));
    scaled.drawImage(image,0,0,scaled.canvas.width,scaled.canvas.height);
    const preview=await canvasBlob(scaled.canvas);
    if(task!==selection)return;
    const blob=await canvasBlob(comparison(photo.model,scaled.canvas));
    if(task!==selection)return;
    photo.composite=blob;
    fileLink('realImage',preview);fileLink('savePair',blob);
    $('pair').classList.add('paired');$('localTip').hidden=true;
    $('realFig').hidden=$('submitArea').hidden=false;$('pickReal').textContent='更换实景照片';
    notice('对照图已在本机生成，未上传。');
  }catch{if(task===selection)notice('无法读取照片，请选择 JPG、PNG 或 WebP 格式。')}
  finally{image?.close()}
};
function issueLink(snap){
  const issue=new URL(issueURL);
  issue.searchParams.set('title','[实景对照] '+snap.locationName+' · 模型修正');
  issue.searchParams.set('body',[
    '### 模型机位','[在三维地图中还原视角]('+snap.link+')','',snap.info,
    snap.file?'\n模型文件 '+snap.file:'','',
    '### 模型与实景','<!-- 请在此处粘贴对照图，或拖入下载的 PNG 文件。 -->','','',
    '### 建议修改','<!-- 具体位置、拍摄方向和与实景不符的地方。 -->',''
  ].join('\n'));
  return issue.href;
}
$('submitPhoto').onclick=async()=>{
  if(!photo?.composite||!$('consent').checked)return;
  const snap=photo,blob=snap.composite;
  let copied=false;
  try {
    await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
    copied=true;
  } catch { /* Download and drag into GitHub if clipboard writes are unavailable. */ }
  if(photo!==snap||photo.composite!==blob||!$('consent').checked)return;
  const href=issueLink(snap);
  notice(copied?'已复制对照图。在 Issue 正文中按 Ctrl+V 或 ⌘V 粘贴，确认后再提交。':
    '浏览器未允许复制。请下载对照图，将 PNG 拖进 Issue 正文。');
  const link=document.createElement('a');link.textContent='打开 GitHub Issue ↗';
  link.href=href;link.target='_blank';link.rel='noopener noreferrer';
  $('notice').append(' ',link);
  if(copied)link.click();
};
