const button=document.querySelector('#inspect'), message=document.querySelector('#state'), stage=document.querySelector('#stage');
button.addEventListener('click',async()=>{
 button.disabled=true; message.textContent='Loading the original GLB…';
 let renderer;
 try{
  const [T,{GLTFLoader}]=await Promise.all([import('../../lab-space/assets/vendor/three.module.min.js'),import('../assets/vendor/GLTFLoader.js')]);
  renderer=new T.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setClearColor(0x202a2b); renderer.toneMapping=T.ACESFilmicToneMapping;
  const gltf=await new GLTFLoader().loadAsync(button.dataset.asset || '../entries/entry-01-opus56-xhigh.glb');
  const scene=new T.Scene(), model=gltf.scene, box=new T.Box3().setFromObject(model);
  if(box.isEmpty())throw Error('The character has no visible geometry.');
  const center=box.getCenter(new T.Vector3()), radius=box.getSize(new T.Vector3()).length()/2;
  scene.add(model,new T.HemisphereLight(0xfff7ea,0x687083,2.25));
  for(const [x,y,z,energy] of [[3,4,4,3],[-3,2,-4,2.5]]){const light=new T.DirectionalLight(0xfff3dd,energy);light.position.set(x,y,z);scene.add(light)}
  const camera=new T.PerspectiveCamera(38,1,Math.max(.001,radius/100),radius*30);
  let yaw=.15,pitch=.08,distance=radius*3.35,drag=null;
  const canvas=renderer.domElement;canvas.setAttribute('aria-label','Interactive Mara Vale 3D model');stage.append(canvas);
  function draw(){const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;camera.aspect=width/height;camera.updateProjectionMatrix();camera.position.set(center.x+Math.sin(yaw)*Math.cos(pitch)*distance,center.y+Math.sin(pitch)*distance,center.z+Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(center);renderer.setSize(width,height,false);renderer.render(scene,camera)}
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(drag[0]-e.clientX)*.009;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];draw()});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null});
  canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(radius*.55,Math.min(radius*10,distance*Math.exp(e.deltaY*.001)));draw()},{passive:false});
  new ResizeObserver(draw).observe(stage);draw();message.textContent='Drag to orbit. Scroll to zoom.';button.hidden=true;
 }catch(error){renderer?.dispose();stage.replaceChildren();message.textContent='The 3D preview could not load here. Download the original GLB.';button.disabled=false;console.error(error)}
});
