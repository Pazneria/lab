// Close hillside. The distant ridges are painted; these nearer trees and the
// slope have parallax underfoot, particularly from the oriel and the gallery.
import * as T from './three.module.min.js';
export function valley(scene,textures){
 let seed=92371;
 const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const grade=(x,z)=>-.96+(x+10.47)*.51+.37*Math.cos(.46*z+.12*x)+.143*Math.sin(x+z*.34);
 const trees=[
 [-14.83,-5.7,6.42,0],[-15.1,-7.47,5.14,1],[-19.64,-3.93,6.469,2],
 [-17.08,6.439,7.38,1],[-14.358,8.353,4.941,2],[-16.99,10.4,5.702,3],
 [-12.73,2.411,2.48,1],[-19.324,3.882,5.769,3],[-21.4,-.968,5.583,1]
 ];
 for(let i=0;i<57;i++){
  let x=-17-rand()*21,z=(rand()-.5)*57;
  trees.push([x,z,3.4+rand()*7.14,rand()<.139?3:Math.floor(rand()*3)])
 }
 const p=[],uv=[],col=[],indices=[];
 const nx=43,nz=90;
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=-9.5-i*.97,z=(j-nz/2)*1.09,s=nx+1;
  let shade=1;
  for(let [cx,cz,h] of trees){
   const fall=((x-cx-.4*h)**2*.33+(z-cz-.13*h)**2)/(h*h*.089);
   if(fall<1)shade=Math.min(shade,.49+.51*fall)
  }
  col.push(shade);
  p.push(x,grade(x,z),z);uv.push(x*.14,z*.14);
  if(i<nx&&j<nz){
   let q=i*(nz+1)+j;
   indices.push(q,q+nz+1,q+1,q+1,q+nz+1,q+nz+2)
  }
 }
 let hills=new T.BufferGeometry();
 hills.setAttribute('position',new T.Float32BufferAttribute(p,3));
 hills.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 hills.setAttribute('shade',new T.Float32BufferAttribute(col,1));hills.setIndex(indices);
 const mat=new T.ShaderMaterial({
  uniforms:{grass:{value:textures.pasture}},
  vertexShader:`
   attribute float shade;
   varying vec2 vUv;
   varying vec2 data;
   void main(){
    data=vec2(shade,smoothstep(12.,39.,-position.x));vUv=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   uniform sampler2D grass;varying vec2 vUv;varying vec2 data;
   void main(){
    vec3 c=texture2D(grass,vUv).rgb*data.x;
    gl_FragColor=vec4(mix(c,vec3(.302,.393,.268),data.y),1.);
   }
  `
 });
 const slope=new T.Mesh(hills,mat);slope.renderOrder=2;scene.add(slope);
 let geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1);
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.setAttribute('uv',quad.attributes.uv);
 const coords=[],styles=[];
 for(let [x,z,h,k] of trees){
  coords.push(x,grade(x,z)-.104,z,h);
  styles.push(k,(rand()<.5?1:-1)*(.465+rand()*.179),rand()*.24+.89)
 }
 geo.instanceCount=trees.length;
 geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(coords),4));
 geo.setAttribute('style',new T.InstancedBufferAttribute(new Float32Array(styles),3));
 let treemat=new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{pine:{value:textures.copse}},
  vertexShader:`
   attribute vec4 anchor;attribute vec3 style;
   varying vec2 vUv;
   varying vec2 haze;
   void main(){
    vec3 sight=normalize(cameraPosition-anchor.xyz);
    vec3 across=normalize(vec3(sight.z,0.,-sight.x));
    vec3 p=anchor.xyz+anchor.w*(across*position.x*style.y+vec3(0.,uv.y,0.));
    vUv=vec2((style.x+.009+uv.x*.982)*.25,uv.y);
    haze=vec2(smoothstep(4.,48.,length(p-cameraPosition))*.616,style.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   uniform sampler2D pine;
   varying vec2 vUv;varying vec2 haze;
   void main(){
    vec4 c=texture2D(pine,vUv);
    if(c.a<.392)discard;
    gl_FragColor=vec4(mix(c.rgb*haze.y,vec3(.631,.671,.586),haze.x),1.);
   }
  `
 });
 let grove=new T.Mesh(geo,treemat);grove.frustumCulled=false;grove.renderOrder=3;scene.add(grove)
}
