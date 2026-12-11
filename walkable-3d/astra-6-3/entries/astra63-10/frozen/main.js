import * as T from './three.module.min.js';
import {valley} from './valley.js';
import {walker} from './motion.js';
import {roomVertex,roomFragment,skyVertex,skyFragment} from './light.js';
const $=id=>document.getElementById(id);
const canvas=$('view'),status=$('status');
const loading=$('loading');
const sun=new T.Vector3(-1,.44,-.39).normalize();
const uni=value=>({value});
const query=(coarse)=>matchMedia(coarse).matches;
const touch=query('(pointer:coarse)');
const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
const raf=()=>new Promise(r=>requestAnimationFrame(r));
const GET=async path=>{
 const res=await fetch('./'+path);
 if(!res.ok)throw new Error('Missing local file: '+path);
 return res
};
function controls(player){
 const keys=new Set(),p=player.pos,help=$('hud'),tools=$('tools');
 let pointer,stick,dx=0,dy=0,show=true,manual=false,autoHideAt=0;
 const lock=()=>document.pointerLockElement===canvas;
 function hud(){
  help.classList.toggle('hidden',!show);
  tools.classList.toggle('inactive',lock())
 }
 function clear(){keys.clear();pointer=null;stick=null;dx=dy=0;$('joy').style.display='none'}
 function reset(){clear();player.reset();manual=false;show=true;autoHideAt=0;hud()}
 function toggleHelp(){show=!show;manual=true;hud()}
 function active(){
  if(show&&!manual&&!autoHideAt)autoHideAt=performance.now()+3500
 }
 function mouse(dx,dy){
  player.turn(limit(dx,-175,175)*.00213,limit(dy,-175,175)*.00213)
 }
 $('reset').onclick=e=>{reset();e.currentTarget.blur()};
 $('help').onclick=e=>{toggleHelp();e.currentTarget.blur()};
 document.addEventListener('pointerlockchange',()=>{
  pointer=null;hud();if(lock())active();else if(!manual){autoHideAt=0;show=true;hud()}
 });
 document.addEventListener('pointerlockerror',()=>{if(!manual){show=true;hud()}});
 document.addEventListener('mousemove',e=>{if(lock())mouse(e.movementX,e.movementY)});
 canvas.addEventListener('pointerdown',e=>{
  if(lock()||e.button!==0)return;
  canvas.focus({preventScroll:true});active();
  const value={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0,touch:e.pointerType!=='mouse'};
  if(value.touch&&e.clientX<innerWidth*.435&&!stick){
   stick=value;const j=$('joy').style;j.display='flex';j.left=stick.x+'px';j.top=stick.y+'px';$('nub').style.transform='none';
  }else if(!pointer)pointer=value;
  try{canvas.setPointerCapture(e.pointerId)}catch{}
 });
 canvas.addEventListener('pointermove',e=>{
  if(lock())return;
  if(pointer?.id===e.pointerId){
   let vx=e.clientX-pointer.x,vy=e.clientY-pointer.y;
   pointer.dist+=Math.abs(vx)+Math.abs(vy);
   const s=pointer.touch?.0058:.00445;
   player.turn(vx*s,vy*s);pointer.x=e.clientX;pointer.y=e.clientY
  }else if(stick?.id===e.pointerId){
   let vx=e.clientX-stick.x,vy=e.clientY-stick.y;
   const r=Math.max(41,Math.hypot(vx,vy));dx=vx/r;dy=vy/r;
   $('nub').style.transform='translate('+(dx*36)+'px,'+(dy*36)+'px)'
  }
 });
 function release(e){
  if(stick?.id===e.pointerId){stick=null;$('joy').style.display='none';dx=dy=0}
  if(pointer?.id===e.pointerId){
   const request=e.type==='pointerup'&&!pointer.touch&&pointer.dist<5&&canvas.requestPointerLock;
   pointer=null;
   if(request&&!lock()){
    try{const result=canvas.requestPointerLock();result?.catch(()=>{})}catch{}
   }
  }
 }
 for(let name of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(name,release);
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  let code=e.code;
  if(code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  keys.add(code);
  if(code==='KeyR')reset();
  else if(code==='KeyH'||code==='Slash')toggleHelp();
  else if(code==='KeyF'){
   if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
   else document.documentElement.requestFullscreen?.().catch(()=>{})
  }else if(/Key[WASD]|Arrow/.test(code))active()
 });
 document.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
 const down=k=>keys.has(k)?1:0;
 return (dt,now)=>{
  if(autoHideAt&&now>=autoHideAt&&!manual&&show){show=false;hud()}
  player.turn((down('ArrowRight')-down('ArrowLeft'))*1.614*dt,(down('ArrowDown')-down('ArrowUp'))*1.164*dt);
  let x=down('KeyD')-down('KeyA')+dx,z=down('KeyS')-down('KeyW')+dy;
  const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?3.78:2.098;
  let fac=dt*speed/Math.max(1,Math.hypot(x,z));
  if(x||z)player.step((x*Math.cos(p.yaw)+z*Math.sin(p.yaw))*fac,(-x*Math.sin(p.yaw)+z*Math.cos(p.yaw))*fac)
 }
}
function contacts(scene,list){
 const quad=new T.PlaneGeometry(1,1),geom=new T.InstancedBufferGeometry();
 geom.setAttribute('position',quad.attributes.position);
 geom.index=quad.index;
 geom.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(l=>l.slice(0,4))),4));
 geom.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(l=>l.slice(4))),4));
 geom.instanceCount=list.length;
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 place;
   attribute vec4 shape;
   varying vec3 falloff;
   void main(){
    vec2 q=position.xy*2.;
    vec2 delta=vec2(shape.y*q.x*place.w+shape.z*q.y*shape.x,-shape.z*q.x*place.w+shape.y*q.y*shape.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(place.xyz+vec3(delta.x,0.,delta.y),1.);
    falloff=vec3(q,shape.w);
   }`,
  fragmentShader:`
   varying vec3 falloff;
   void main(){
    float a=max(0.,1.-dot(falloff.xy,falloff.xy));
    gl_FragColor=vec4(.077,.048,.034,falloff.z*a*a);
   }`
 });
 let mesh=new T.Mesh(geom,material);mesh.frustumCulled=false;scene.add(mesh)
}

function halos(scene,list){
 const geom=new T.PlaneGeometry(1,1);
 const group=new T.InstancedBufferGeometry();
 group.index=geom.index;group.setAttribute('position',geom.attributes.position);
 group.setAttribute('uv',geom.attributes.uv);group.instanceCount=list.length;
 group.setAttribute('centerSize',new T.InstancedBufferAttribute(new Float32Array(list.flat()),4));
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 centerSize;
   varying vec2 local;
   void main(){
    vec4 pt=viewMatrix*vec4(centerSize.xyz,1.);
    pt.xy+=position.xy*centerSize.w*1.78;
    pt.z+=centerSize.w*.217;
    local=uv-.5;
    gl_Position=projectionMatrix*pt;
   }`,
  fragmentShader:`
   varying vec2 local;
   void main(){
    float r=length(local)*2.;
    float power=pow(max(0.,1.-r),3.);
    gl_FragColor=vec4(1.,.593,.213,.24*power);
   }`
 });
 const mesh=new T.Mesh(group,mat);mesh.frustumCulled=false;scene.add(mesh)
}
function dust(scene,sunPV,dep){
 let seed=51119;
 const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const positions=[];
 for(let i=0;i<920;i++)positions.push(rand()*14-9.5,.3+rand()*6.43,rand()*11.86-5.93);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const uniforms={sunPV:uni(sunPV),sunlight:uni(dep),clock:uni(0)};
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
  uniform mat4 sunPV;
  uniform highp sampler2DShadow sunlight;
  uniform float clock;
  varying float light;
  void main(){
   float t=clock+position.z*5.1+position.y*2.6;
   vec3 p=position+.087*vec3(sin(t*.57),cos(t*.46),sin(t*.732));
   vec4 eye=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   vec3 s=(sunPV*vec4(p,1.)).xyz*.5+.5;
   light=texture(sunlight,s)*smoothstep(.22,.65,-eye.z)*(1.-smoothstep(4.,11.,-eye.z));
   gl_PointSize=clamp(6./max(.001,-eye.z),1.,3.);
  }`,fragmentShader:`
  varying float light;
  void main(){
   float b=max(0.,1.-length(gl_PointCoord-.5)*2.);
   gl_FragColor=vec4(1.,.83,.55,b*.52*light);
  }`});
 scene.add(new T.Points(geometry,mat));
 return uniforms.clock
}
async function start(){
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})}
 catch{throw new Error('A WebGL 2 capable browser with hardware acceleration is required.')}
 renderer.setClearColor(0xfbe7c5);
 const scene=new T.Scene(),view=new T.PerspectiveCamera(68,1,.035,117);
 view.layers.enable(1);
 const resize=()=>{
  let w=innerWidth,h=innerHeight;
  const pixelScale=Math.min(devicePixelRatio||1,touch?1.37:1.66,Math.sqrt((touch?1300000:2360000)/(w*h)));
  renderer.setSize(Math.round(w*pixelScale),Math.round(h*pixelScale),false);
  view.aspect=w/h;
  view.fov=view.aspect<.86?78:68;view.updateProjectionMatrix()
 };
 resize();addEventListener('resize',resize);
 const loader=new T.TextureLoader(),textures={};
 const read=async file=>{
  let tex=await loader.loadAsync('./art/'+file+(file==='copse'?'.webp':'.jpg'));
  tex.colorSpace=T.NoColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),file==='bindings'||file==='kazak'||file==='runner'||file==='oak'?8:4);
  textures[file]=tex
 };
 let [desc,data]=await Promise.all([
  GET('room.json').then(r=>r.json()),
  GET('room.dat').then(r=>{
   if(typeof DecompressionStream==='undefined')throw new Error('Please use a current browser that supports gzip decompression.');
   return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }),
  ...['bindings','oak','hide','country','plates','leaves','kazak','lime','tracery','pasture','copse','runner'].map(read)
 ]);
 if(data.byteLength!==desc.bytes)throw new Error('The local scene data is incomplete.');
 status.textContent='Lighting the gallery…';
 await raf();
 const depthSize=Math.min(2048,renderer.capabilities.maxTextureSize);
 const target=new T.WebGLRenderTarget(depthSize,depthSize,{depthBuffer:true,stencilBuffer:false});
 const dep=new T.DepthTexture(depthSize,depthSize,T.UnsignedIntType);
 dep.minFilter=dep.magFilter=T.LinearFilter;
 dep.compareFunction=T.LessEqualCompare;
 target.depthTexture=dep;
 const sunView=new T.OrthographicCamera(-10.52,10.52,9.083,-9.083,.91,43);
 const center=new T.Vector3(-1,3.666,0);
 sunView.position.copy(center).addScaledVector(sun,22.1);
 sunView.lookAt(center);sunView.updateMatrixWorld();
 const sunPV=new T.Matrix4().multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse);
 const mats={};
 for(let [name,[tex,gloss,light,power]] of Object.entries(desc.materials)){
  mats[name]=new T.ShaderMaterial({
   vertexShader:roomVertex,fragmentShader:roomFragment,
   transparent:name==='stained'||name==='pane',depthWrite:name!=='stained'&&name!=='pane',
   uniforms:{albedo:uni(textures[tex]),sunlight:uni(dep),sunPV:uni(sunPV),sun:uni(sun),
    texel:uni(1/depthSize),relief:uni(({oak:.00152,worn:.00112,hide:.00114,lime:.0028,rug:.00059,runner:.00065,brass:.00052})[name]||0),quality:uni(new T.Vector4(gloss,light,power,name==='stained'?2:name==='pane'?3:name==='cover'?1:0)),
    uvUnit:uni(name==='oak'||name==='lime'?1/1024:1/4096)}
  })
 }
 for(let b of desc.parts){
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Int16Array(data,b.pos,b.n*3),3));
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(data,b.norm,b.n*3),3,true));
  g.setAttribute('tint',new T.BufferAttribute(new Uint8Array(data,b.color,b.n*4),4,true));
  g.setAttribute('uv',new T.BufferAttribute(new Int16Array(data,b.uv,b.n*2),2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(data,b.idx,b.len),1));
  g.computeBoundingSphere();
  const obj=new T.Mesh(g,mats[b.k]);
  if(b.k==='stained'||b.k==='pane')obj.layers.set(1);
  obj.scale.setScalar(1/2048);obj.updateMatrix();obj.matrixAutoUpdate=false;
  scene.add(obj)
 }
 // Geometry does not move, so the depth pass is needed only once.
 const caster=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 function shadowPass(){
  scene.overrideMaterial=caster;
  renderer.setRenderTarget(target);renderer.render(scene,sunView);renderer.setRenderTarget(null);
  scene.overrideMaterial=null
 }
 shadowPass();
 let sky=new T.Mesh(new T.SphereGeometry(3,42,24),new T.ShaderMaterial({
  uniforms:{scenery:uni(textures.country),sun:uni(sun)},vertexShader:skyVertex,fragmentShader:skyFragment,
  side:T.BackSide,depthWrite:false
 }));
 sky.frustumCulled=false;sky.renderOrder=4;scene.add(sky);
 const haloStart=scene.children.length;
 valley(scene,textures);
 contacts(scene,desc.contacts);
 halos(scene,desc.glows);
 const clock=dust(scene,sunPV,dep);
 canvas.addEventListener('webglcontextrestored',()=>{
  sky.visible=false;
  for(let i=haloStart;i<scene.children.length;i++)scene.children[i].visible=false;
  shadowPass();sky.visible=true;
  for(let i=haloStart;i<scene.children.length;i++)scene.children[i].visible=true
 });
 const player=walker(desc.bounds),p=player.pos,move=controls(player);
 let last=performance.now();
 function tick(now){
  const dt=limit((now-last)*.001,0,.063);last=now;
  move(dt,now);
  view.position.set(p.x,p.y,p.z);view.rotation.set(p.pitch,p.yaw,0,'YXZ');
  clock.value+=dt;
  renderer.render(scene,view);
  requestAnimationFrame(tick)
 }
 tick(last);
 await raf();await raf();
 loading.classList.add('off');setTimeout(()=>loading.remove(),650)
}
start().catch(err=>{
 console.error(err);
 status.textContent=location.protocol==='file:'?'Start the local server described in the README, then visit the localhost address.':(err?.message||'The library could not load. Check the local build folder and reload.')
});
