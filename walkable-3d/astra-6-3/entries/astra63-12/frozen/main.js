import * as T from './vendor/three.module.min.js';
import {addWorld,time,clamp} from './forge.js';
import {loadGeometry} from './unpack.js';
import {start,slide} from './layout.js';
const $=id=>document.getElementById(id);
const canvas=$('room'),hud=$('hud'),controls=$('controls');
const state={...start}, keys=new Set();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.022,30);
let renderer,fov=64,baseFov=64,manualFov=null,old=0;
let mouse=null,touchpad=null,joystickX=0,joystickY=0,feedbackTimer;
let started=false,lost=false;
function notify(text){
  const f=$('feedback');f.textContent=text;f.classList.add('on');
  clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>f.classList.remove('on'),1800);
}
function showHelp(on){
  $('help').setAttribute('aria-expanded',String(on));
  controls.classList.toggle('off',!on);controls.classList.toggle('expanded',on);
}
function hideHint(){
  if(!started||controls.classList.contains('expanded'))showHelp(false);
  started=true;
}
function toggleHelp(){
  const open=controls.classList.contains('expanded')&&!controls.classList.contains('off');
  showHelp(!open);canvas.focus({preventScroll:true});
}
function resize(){
  const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;
  const pixelRatio=Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(2430000/(width*height)));
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width,height,false);
  camera.aspect=width/height;
  baseFov=clamp(65+Math.max(0,1.6-camera.aspect)*15,65,81);
  if(!manualFov)camera.fov=fov=baseFov;
  camera.updateProjectionMatrix();
}
function clearInput(){
  keys.clear();mouse=null;touchpad=null;
  joystickX=joystickY=0;$('stick').hidden=true;
}
function reset(){
  clearInput();Object.assign(state,start);manualFov=null;
  camera.fov=fov=baseFov;camera.updateProjectionMatrix();
  canvas.focus({preventScroll:true});notify('Back at the entrance');
}
function look(dx,dy){
  const sensitivity=.00212*fov/65;
  state.yaw-=dx*sensitivity;
  state.pitch=clamp(state.pitch-dy*sensitivity,-1.47,1.47);
}
function wireInput(){
  $('help').addEventListener('click',toggleHelp);
  $('reset').addEventListener('click',reset);
  window.addEventListener('resize',resize);
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{old=0;clearInput()});
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const c=e.code;
    if(c==='KeyH'||c==='Slash'){if(!e.repeat)toggleHelp();return}
    if(c==='KeyR'){if(!e.repeat)reset();return}
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','KeyC','KeyF'].includes(c))return;
    e.preventDefault();hideHint();keys.add(c);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('pointerlockchange',()=>{
    const captured=document.pointerLockElement===canvas;
    mouse=null;document.body.classList.toggle('captured',captured);
    if(captured){hideHint();notify('Esc to release mouse · H for controls')}
    else clearInput();
  });
  const failedCapture=()=>notify('Drag to look · Arrow keys also work');
  document.addEventListener('pointerlockerror',failedCapture);
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(document.pointerLockElement===canvas)return;
    e.preventDefault();
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    const p={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0};
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.445&&!touchpad){
      touchpad=p;
      const joystick=$('stick');joystick.hidden=false;
      joystick.style.left=p.x+'px';joystick.style.top=p.y+'px';
      joystick.firstElementChild.style.transform='none';
      hideHint();
    }else if(!mouse)mouse=p;
  });
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===canvas)return;
    if(touchpad&&touchpad.id===e.pointerId){
      const dx=e.clientX-touchpad.x,dy=e.clientY-touchpad.y;
      const length=Math.max(49,Math.hypot(dx,dy));
      joystickX=dx/length;joystickY=-dy/length;
      $('stick').firstElementChild.style.transform='translate('+(joystickX*39)+'px,'+(-joystickY*39)+'px)';
    }else if(mouse&&mouse.id===e.pointerId){
      const dx=e.clientX-mouse.x,dy=e.clientY-mouse.y;
      mouse.dist+=Math.abs(dx)+Math.abs(dy);
      if(mouse.dist>2){
        hideHint();
        const k=e.pointerType==='touch'?2.24:1.39;
        look(dx*k,dy*k);
      }
      mouse.x=e.clientX;mouse.y=e.clientY;
    }
  });
  function up(e){
    if(touchpad?.id===e.pointerId){
      joystickX=joystickY=0;touchpad=null;$('stick').hidden=true;return;
    }
    if(mouse?.id!==e.pointerId)return;
    const click=mouse.dist<4&&e.type==='pointerup'&&e.pointerType==='mouse'&&e.button===0;
    mouse=null;
    if(click){
      try{
        if(!canvas.requestPointerLock)return failedCapture();
        const result=canvas.requestPointerLock();
        result?.catch(failedCapture);
      }catch{failedCapture()}
    }
  }
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();hideHint();
    manualFov=clamp((manualFov??fov)+Math.sign(e.deltaY)*3,39,85);
  },{passive:false});
}
const held=k=>Number(keys.has(k));
function draw(ts){
  if(lost)return;
  const dt=old?clamp((ts-old)/1000,0,.062):0;old=ts;
  time.value=(time.value+dt)%3600;
  state.yaw+=(held('ArrowLeft')-held('ArrowRight'))*1.89*dt;
  state.pitch=clamp(state.pitch+(held('ArrowUp')-held('ArrowDown'))*1.49*dt,-1.47,1.47);
  const right=held('KeyD')-held('KeyA')+joystickX,forward=held('KeyW')-held('KeyS')+joystickY;
  if(right||forward){
    const speed=held('KeyC')?1.15:(held('ShiftLeft')||held('ShiftRight'))?3.31:1.945;
    const d=speed*dt/Math.max(1,Math.hypot(right,forward)),c=Math.cos(state.yaw),s=Math.sin(state.yaw);
    slide(state,(right*c-forward*s)*d,(-forward*c-right*s)*d);
  }
  state.y+=((held('KeyC') ? .983 : start.y)-state.y)*(1-Math.exp(-13*dt));
  camera.position.set(state.x,state.y,state.z);
  camera.rotation.set(state.pitch,state.yaw,0,'YXZ');
  const target=held('KeyF')?37:(manualFov??baseFov);
  if(Math.abs(target-fov)>.01){
    fov+=(target-fov)*(1-Math.exp(-15*dt));
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  renderer.render(scene,camera);
}
async function boot(){
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false,stencil:false});
  renderer.setClearColor(0x141223,1);renderer.sortObjects=true;
  renderer.debug.onShaderError=(gl,prog,vs,fs)=>{
    console.error(gl.getProgramInfoLog(prog),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
    throw Error('One of the display shaders could not be compiled.');
  };
  resize();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;notify('Graphics paused')});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;old=0;notify('Graphics restored')});
  await addWorld(scene,await loadGeometry(),renderer);
  wireInput();
  camera.position.set(state.x,state.y,state.z);camera.rotation.set(state.pitch,0,0,'YXZ');
  await renderer.compileAsync(scene,camera);
  draw(performance.now());
  $('loading').hidden=true;hud.hidden=false;
  renderer.setAnimationLoop(draw);
}
boot().catch(e=>{
  console.error(e);
  $('loadtext').textContent='The arcade needs WebGL 2 and its local files. Open it via the included localhost instructions. '+e.message;
});
