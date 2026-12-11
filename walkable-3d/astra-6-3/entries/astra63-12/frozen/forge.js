/*
 * A little static model shop. All lengths are metres.
 * Build turned parts, extrusions and bent tubes in local coordinates. Merge
 * them by finish sheet and bake diffuse radiance + proximity into the vertices.
 * Only the eye-dependent finish, glazing and CRT response run per pixel.
 */
import * as T from './vendor/three.module.min.js';
export const PI=Math.PI, TAU=PI*2, H=PI*.5;
export const cos=Math.cos,sin=Math.sin,max=Math.max,min=Math.min,abs=Math.abs;
export const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const V=T.Vector3, tmp=new V(),tn=new V();
export const sides=[-1,1];
let seed=89123;
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const colors=new Map();
function rgb(c) {
  if(Array.isArray(c))return c;
  if(colors.has(c))return colors.get(c);
  let v=typeof c==='string'?parseInt(c.replace('#',''),16):c;
  const a=[(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];
  colors.set(c,a);return a;
}
// reflectance, metallic mix
const finishes={flat:[0,0],felt:[0,0],ink:[.15,0],wood:[.24,0],paint:[.34,0],
 satin:[.48,.07],gloss:[.76,.035],rubber:[.105,0],metal:[.76,.64],
 chrome:[1,.95],glass:[.58,0],ceramic:[.68,.08],shell:[.56,.08]};
export function mat(c=0xffffff,finish='paint',em=0,tex='',uv=null,type='solid'){
  let f=finishes[finish];
  return {c:rgb(c),q:[f[0],f[1],em],tex,uv,type};
}
export const art=(key,finish='ink',em=0,c=0xffffff,uv=null)=>mat(c,finish,em,key,uv);
export const light=(c,p=1)=>mat(c,'flat',p);
export const label=(id,em=0,finish='ink')=>art('labels',finish,em,0xffffff,[(id%4+.013)/4,(3-Math.floor(id/4)+.026)/4,.974/4,.948/4]);
const fallback=new Map();
function asMat(m){if(m?.q)return m;if(!fallback.has(m))fallback.set(m,mat(m));return fallback.get(m)}
const identity=new T.Matrix4();
let transform=identity;
export function pose(x,y,z,yaw,fn,pitch=0,roll=0) {
  const prev=transform;
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
  m.setPosition(x,y,z);
  transform=new T.Matrix4().multiplyMatrices(prev,m);
  fn(); transform=prev;
}
function point(x,y,z){return new V(x,y,z).applyMatrix4(transform)}
const batches=new Map();
// Keep the high-detail opaque hardware independently cullable. Shared texture
// sheets stay merged; no per-button renders or per-frame material updates.
let zoneName='';
export function zone(name,fn){
  const previous=zoneName;
  zoneName=name; fn();
  zoneName=previous;
}
function target(m){
  m=asMat(m);
  const key=m.type+':'+m.tex+(!m.tex&&m.type==='solid'?'@'+zoneName:'');
  let b=batches.get(key);
  if(!b){b={key,type:m.type,tex:m.tex,p:[],n:[],uv:[],albedo:[],finish:[],idx:[]};batches.set(key,b)}
  b.m=m;return b;
}
function vert(b,x,y,z,nx,ny,nz,u=0,v=0){
  const p=tmp.set(x,y,z).applyMatrix4(transform), n=tn.set(nx,ny,nz).transformDirection(transform);
  const {c,q,uv}=b.m;
  b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);
  if(uv)b.uv.push(uv[0]+uv[2]*u,uv[1]+uv[3]*v);else b.uv.push(u,v);
  b.albedo.push(c[0],c[1],c[2]);b.finish.push(q[0],q[1],q[2]);
  return b.p.length/3-1;
}
function tri(b,a,c,d){
  // Set a consistent outward winding even on mirrored trim.
  const p=b.p,n=b.n,A=a*3,C=c*3,D=d*3;
  const x=p[C]-p[A],y=p[C+1]-p[A+1],z=p[C+2]-p[A+2],X=p[D]-p[A],Y=p[D+1]-p[A+1],Z=p[D+2]-p[A+2];
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
  if(nx*nx+ny*ny+nz*nz<1e-23)return;
  if((nx*n[A]+ny*n[A+1]+nz*n[A+2])>=0)b.idx.push(a,c,d);else b.idx.push(a,d,c);
}
function cell(b,a,c,d,e){tri(b,a,c,d);tri(b,a,d,e)}
function grid(b,x,y,i,j,n){if(i&&j)cell(b,x-n-1,x-n,x,x-1)}
// A rounded-edge solid with planar faces. Corners are projected onto the
// offset core rather than replaced by floating strips.
export function box(x,y,z,w,h,d,m,r=0,s=1){
  const b=target(m),half=[w/2,h/2,d/2];
  r=min(r,w*.499,h*.499,d*.499);
  const C=half.map(v=>v-r);
  const steps=half.map((h,k)=>{
    if(!r)return [-h,h];
    const a=[];
    for(let i=0;i<=s;i++)a.push(-h+r*i/s);
    for(let i=0;i<=s;i++)a.push(C[k]+r*i/s);
    return a;
  });
  const p=[0,0,0],n=[0,0,0];
  for(let a=0;a<3;a++)for(const g of sides){
    let u=(a+1)%3,v=(a+2)%3,U=steps[u],D=steps[v];
    for(let j=0;j<D.length;j++)for(let i=0;i<U.length;i++){
      p[a]=half[a]*g;p[u]=U[i];p[v]=D[j];
      if(r){
        for(let l=0;l<3;l++)n[l]=p[l]-clamp(p[l],-C[l],C[l]);
        let f=r/Math.sqrt(n[0]**2+n[1]**2+n[2]**2);
        for(let l=0;l<3;l++)p[l]+=n[l]*(f-1);
      }else{n[0]=n[1]=n[2]=0;n[a]=g}
      const I=vert(b,x+p[0],y+p[1],z+p[2],...n,U[i]/(2*half[u])+.5,D[j]/(2*half[v])+.5);
      grid(b,I,0,i,j,U.length)
    }
  }
}
// XY sheet, outward +Z. Optional spherical face and rounded corners.
export function sheet(x,y,z,w,h,m,nx=1,ny=1,bulge=0,round=0){
  const b=target(m);
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const v=j/ny,Y=(v-.5)*h,hf=max(0,abs(Y)-h*.5+round);
    const wd=w*.5-round+Math.sqrt(max(0,round*round-hf*hf));
    const X=(i/nx-.5)*2*wd,U=X/w+.5;
    const I=vert(b,x+X,y+Y,z+bulge*(1-2*(X*X/(w*w)+Y*Y/(h*h))),4*bulge*X/(w*w),4*bulge*Y/(h*h),1,U,v);
    grid(b,I,0,i,j,nx+1);
  }
}
export const top=(x,y,z,w,d,m,nx=1,ny=1,round=0)=>pose(x,y,z,0,()=>sheet(0,0,0,w,d,m,nx,ny,0,round),-H);
export const panel=(x,y,z,w,h,d,m,r=.01)=>box(x,y,z,w,h,d,m,r,2);
export function polygon(coords,z,m,dir=1,uvBounds=null){
  const b=target(m),ps=coords.map(x=>new T.Vector2(...x));
  const faces=T.ShapeUtils.triangulateShape(ps,[]);
  const xs=ps.map(p=>p.x),ys=ps.map(p=>p.y);
  const [l,bot,r,t]=uvBounds||[min(...xs),min(...ys),max(...xs),max(...ys)];
  const offset=b.p.length/3;
  for(const p of ps)vert(b,p.x,p.y,z,0,0,dir,(p.x-l)/(r-l),(p.y-bot)/(t-bot));
  for(const [a,c,d] of faces)tri(b,offset+a,offset+c,offset+d);
}
export function cutout(coords,z,depth,m,edge=m,back=edge){
  polygon(coords,z+depth/2,m,1);polygon(coords,z-depth/2,back,-1);
  const b=target(edge);let area=0;
  for(let i=0;i<coords.length;i++){const a=coords[i],c=coords[(i+1)%coords.length];area+=a[0]*c[1]-a[1]*c[0]}
  const dir=area>=0?1:-1;
  for(let i=0;i<coords.length;i++){
    const [x,y]=coords[i],[X,Y]=coords[(i+1)%coords.length],u=(Y-y)*dir,v=(x-X)*dir;
    const a=vert(b,x,y,z-depth/2,u,v,0,0,0),c=vert(b,X,Y,z-depth/2,u,v,0,1,0);
    const d=vert(b,X,Y,z+depth/2,u,v,0,1,1),e=vert(b,x,y,z+depth/2,u,v,0,0,1);cell(b,a,c,d,e);
  }
}
export function pill(w,h,r,steps=6){
  let p=[];r=min(w/2,h/2,r);
  for(let q=0;q<4;q++){
    const cx=[1,-1,-1,1][q]*(w/2-r),cy=[1,1,-1,-1][q]*(h/2-r);
    for(let j=0;j<=steps;j++){const a=(q+j/steps)*H;p.push([cx+r*cos(a),cy+r*sin(a)])}
  }
  return p;
}
export function frame(x,y,z,w,h,r,t,m,seg=5){
  let p=pill(w,h,r,seg).map(([u,v])=>[x+u,y+v,z]);
  tube(p,t,m,8,true);
}
// Turned profile: [radius,axial position]. Axial direction +y or +z.
export function lathe(x,y,z,path,m,N=24,axis='y',smooth=true){
  const b=target(m);
  const count=path.length;
  const profile=(j,k)=>{
    const [r1,h1]=path[j],[r2,h2]=path[k],len=Math.hypot(h2-h1,r2-r1)||1;
    return [(h2-h1)/len,(r1-r2)/len];
  };
  for(let j=0;j<count-1;j++){
    let [rx,ax]=profile(j,j+1);
    const [l,b0]=(smooth&&j>0)?profile(j-1,j):[rx,ax];
    const [r,b1]=(smooth&&j+2<count)?profile(j+1,j+2):[rx,ax];
    for(let k=0;k<=1;k++){
      const [rad,h]=path[j+k],u=k?r+rx:l+rx,v=k?b1+ax:b0+ax;
      for(let i=0;i<=N;i++){
        const a=i/N*TAU,co=cos(a),si=sin(a);
        const I=axis==='y'?vert(b,x+rad*co,y+h,z+rad*si,u*co,v,u*si,i/N,(j+k)/(count-1))
          :vert(b,x+rad*co,y+rad*si,z+h,u*co,u*si,v,i/N,(j+k)/(count-1));
        grid(b,I,0,i,k,N+1);
      }
    }
  }
}
export function drum(x,y,z,rad,h,m,axis='y',N=20,radTop=rad){
  lathe(x,y,z,[[0,-h/2],[rad,-h/2],[radTop,h/2],[0,h/2]],m,N,axis,false);
}
export const disk=(x,y,z,r,d,m,N=24)=>drum(x,y,z,r,d,m,'z',N);
export function medallion(x,y,z,r,m,N=48){
  const b=target(m),o=vert(b,x,y,z,0,0,1,.5,.5);
  for(let i=0;i<=N;i++){
    let c=cos(i/N*TAU),s=sin(i/N*TAU),I=vert(b,x+c*r,y+s*r,z,0,0,1,c*.5+.5,s*.5+.5);
    if(i)tri(b,o,I-1,I);
  }
}
export function orb(x,y,z,w,h,d,m,n=16,st=10){
  const b=target(m);
  for(let j=0;j<=st;j++){
    const v=j/st,a=v*PI-H;
    for(let i=0;i<=n;i++){
      const u=i/n,t=u*TAU,X=cos(a)*cos(t),Y=sin(a),Z=cos(a)*sin(t);
      const I=vert(b,x+w*X,y+h*Y,z+d*Z,X/w,Y/h,Z/d,u,v);
      grid(b,I,0,i,j,n+1)
    }
  }
}
export function tube(points,r,m,N=8,closed=false){
  if(points.length<2)return;
  const b=target(m),p=points.map(a=>new V(...a)),L=p.length;
  let a=new V(),n=new V(),v=new V(),w=new V();
  for(let i=0;i<L+(closed?1:0);i++){
    let j=i%L;
    const l=closed?p[(j+L-1)%L]:p[max(0,j-1)],h=closed?p[(j+1)%L]:p[min(L-1,j+1)];
    a.subVectors(h,l).normalize();
    if(!i)n.set(0,abs(a.y)<.90?1:0,abs(a.y)<.90?0:1);
    n.addScaledVector(a,-n.dot(a));
    if(n.lengthSq()<.0001)n.set(1,0,0).addScaledVector(a,-a.x);
    n.normalize();v.crossVectors(n,a).normalize();
    for(let k=0;k<=N;k++){
      w.copy(n).multiplyScalar(cos(k*TAU/N)).addScaledVector(v,sin(k*TAU/N));
      const I=vert(b,p[j].x+r*w.x,p[j].y+r*w.y,p[j].z+r*w.z,w.x,w.y,w.z,k/N,i/L);
      grid(b,I,0,k,i,N+1);
    }
  }
}
export const rod=(a,b,r,m,N=10)=>tube([a,b],r,m,N);
export function ring(x,y,z,r,t,m,axis='z',N=32,start=0,end=TAU,seg=8){
  const p=[];
  for(let i=0;i<=N;i++){
    const a=start+(end-start)*i/N;
    p.push(axis==='z'?[x+r*cos(a),y+r*sin(a),z]:[x+r*cos(a),y,z+r*sin(a)]);
  }
  if(abs(abs(end-start)-TAU)<.001){p.pop();tube(p,t,m,seg,true)}else tube(p,t,m,seg);
}
export function cable(points,r,m,steps=20){
  const spline=new T.CatmullRomCurve3(points.map(a=>new V(...a)));
  tube(spline.getPoints(steps).map(v=>v.toArray()),r,m,8);
}
const lamps=[],blockers=[],worn=[];
export function wornPile(x,z,w,d){
  const center=point(x,0,z),axis=point(x+1,0,z).sub(center);
  worn.push({x:center.x,z:center.z,c:axis.x,s:axis.z,w,d});
}
export function lamp(x,y,z,c,p,r,along=[0,0,0]){
  const pos=point(x,y,z),end=point(x+along[0],y+along[1],z+along[2]);
  const ext=end.sub(pos);
  const color=rgb(c).map(q=>q*p);
  lamps.push({x:pos.x,y:pos.y,z:pos.z,cr:color[0],cg:color[1],cb:color[2],rr:r*r,
    ax:ext.x,ay:ext.y,az:ext.z,s:ext.lengthSq()?1/ext.lengthSq():0});
}
export function footprint(x,z,w,d,h,blur=.44){
  const center=point(x,0,z),axis=point(x+1,0,z).sub(center);
  blockers.push({x:center.x,z:center.z,c:axis.x,s:axis.z,w:w/2,d:d/2,h,blur});
}
export function halo(x,y,z,w,h,c,amount=.18){
  sheet(x,y,z,w,h,mat(c,'flat',amount,'',null,'halo'));
}
export function contact(x,y,z,w,d,strength=.63){
  top(x,y,z,w,d,mat(0x090612,'flat',strength,'',null,'contact'));
}
export function glass(x,y,z,w,h){
  sheet(x,y,z,w,h,mat(0xffffff,'glass',0,'',null,'glass'));
}
function shade(b){
  const out=new Float32Array(b.p.length),p=b.p,n=b.n,f=b.finish;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2],nx=n[i],ny=n[i+1],nz=n[i+2];
    if(f[i+2]>=.99){out[i]=out[i+1]=out[i+2]=f[i+2];continue}
    let A=.94+.18*ny;
    let red=.423*A+.03*nx,green=.38*A+.019*nz,blue=.517*A+.044*nz;
    // Cross-fade warm reflected light at the desk and cool street light inside the door.
    if(x>3&&z>2.25){red+=.14;green+=.083;blue-=.02}
    for(let j=0;j<lamps.length;j++){
      const l=lamps[j];
      let X=l.x-x,Y=l.y-y,Z=l.z-z;
      if(l.s){
        const t=clamp(-(X*l.ax+Y*l.ay+Z*l.az)*l.s,-1,1);
        X+=t*l.ax;Y+=t*l.ay;Z+=t*l.az;
      }
      const d=X*X+Y*Y+Z*Z;
      if(d>=l.rr)continue;
      const nd=(X*nx+Y*ny+Z*nz)/Math.sqrt(d+.018);
      const fall=1-d/l.rr;
      const k=(.21+.79*max(0,nd))*fall*fall/(1+d*.59);
      red+=l.cr*k;green+=l.cg*k;blue+=l.cb*k;
    }
    if(y<.73){let a=1-y/.73;red+=.025*a;blue+=.048*a}
    let ao=1;
    const insideBooth=z>2.35;
    const eastWall=insideBooth?min(5.95-x,Math.hypot(max(0,3.35-x),z-2.35)):3.35-x;
    const distance=min(z+4.9,5.28-z,x+3.35,eastWall);
    if(ny>.72&&distance<.48)ao*=.56+.44*clamp(distance/.48);
    if(abs(ny)<.65&&y<.31)ao*=.59+.41*clamp(y/.31);
    if(y>2.925&&abs(ny)<.62)ao*=.72+.28*clamp((3.18-y)/.255);
    if(y<.06||distance<.09){
      for(let j=0;j<blockers.length;j++){
        const g=blockers[j],X=x-g.x,Z=z-g.z;
        const dx=max(0,abs(X*g.c+Z*g.s)-g.w),dz=max(0,abs(-X*g.s+Z*g.c)-g.d),dy=max(0,y-g.h);
        const D=dx*dx+dz*dz+dy*dy;
        if(D<g.blur*g.blur){
          const d=Math.sqrt(D)/g.blur;
          ao*=.26+.74*(1-(1-d)**3);
        }
      }
    }
    // Pale, compressed pile at the feet of each machine. Keep the carpet's
    // original printed motif visible through the wear.
    if(b.tex==='carpet'){
      for(const a of worn){
        const X=x-a.x,Z=z-a.z;
        const u=(X*a.c+Z*a.s)/a.w,v=(-X*a.s+Z*a.c)/a.d;
        const m=max(0,1-u*u-v*v);
        if(m>0){
          const wear=m*m*(.76+.16*sin(83*x+39*z)+.08*cos(77*z));
          red+=wear*.185;green+=wear*.203;blue+=wear*.105;
        }
      }
    }
    // Emissive faces retain their own value independent of the room bounce.
    const e=f[i+2],scale=(1-min(1,e))*ao;
    out[i]=red*scale+e;out[i+1]=green*scale+e;out[i+2]=blue*scale+e;
  }
  return out;
}
const vertShader=`
attribute vec3 baseTint;
attribute vec3 irradiance;
attribute vec3 surface;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vLight;
varying vec3 vS;
void main(){
  vP=position;
  vN=normal;
  vTint=baseTint;
  vLight=irradiance;
  vS=surface;
  vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);
}`;
const fragShader=`
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vLight;
varying vec3 vS;
uniform sampler2D sheetTex;
uniform float clockTime;

float strip(float d,float r){
  return 1.0-smoothstep(r*.28,r,d);
}
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 env(vec3 V,vec3 N,float gloss){
  vec3 R=reflect(-V,N);
  float soft=1.0-gloss;
  vec3 e=mix(vec3(.06,.042,.119),vec3(.22,.26,.39),smoothstep(-.2,.66,R.y));
  e+=vec3(.32,.156,.093)*strip(abs(R.y-.14),.19);
  e+=vec3(.16,.09,.28)*strip(abs(R.y+.41),.24);
  // Approximate reflected shop lights. Project into the actual ceiling plane,
  // not the space of the camera, so highlights travel along the curved glass.
  if(R.y>.015){
    vec2 hit=vP.xz+R.xz*(3.08-vP.y)/R.y;
    float inside=strip(abs(hit.y),5.5)*strip(abs(hit.x),4.8);
    float beam=strip(abs(abs(hit.x)-2.24),.065+soft*.16);
    e+=mix(vec3(.38,.7,1.15),vec3(1.18,.44,.21),step(0.0,hit.x))*beam*inside;
    vec2 Q=vec2(abs(hit.x)-.94,mod(hit.y+.31,2.20)-1.10);
    float bulb=strip(length(Q),.15+soft*.31)*inside;
    e+=vec3(1.40,1.01,.74)*bulb;
    e+=vec3(.8,.62,.48)*strip(abs(R.y-.91),.085+soft*.11);
  }
  e+=vec3(.80,.42,.24)*strip(abs(R.z-.90),.027+soft*.05)*strip(abs(R.y-.23),.55);
  e+=mix(vec3(.25,.65,.9),vec3(.95,.32,.38),step(0.0,R.x))*strip(abs(abs(R.x)-.88),.053+soft*.08)*strip(abs(R.y-.09),.35);
  return e;
}
void main(){
  #ifdef CONTACT
    vec2 q=abs(vUv-.5)*2.0;
    float a=1.-smoothstep(.045,1.0,dot(q,q));
    gl_FragColor=vec4(vTint,a*vS.z);
  #elif defined(HALO)
    vec2 q=abs(vUv-.5)*2.0;
    float falloff=max(0.0,1.0-dot(q,q));
    gl_FragColor=vec4(vTint,falloff*falloff*falloff*vS.z);
  #else
    vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
    float ndv=clamp(dot(V,N),0.0,1.0);
    float rim=pow(1.0-ndv,3.5);
    #ifdef WINDOW
      vec2 q=vP.xy*vec2(64.,26.);
      vec2 id=floor(q);
      float a=hash(id);
      vec2 d=fract(q)-vec2(.2+.6*hash(id+2.34),.2+a*.6);
      float drop=(1.-smoothstep(.075,.119,length(d*vec2(1.,1.3))))*step(.69,a);
      float streak=strip(abs(d.x),.032)*step(.89,a)*smoothstep(-.3,.05,d.y);
      vec3 e=env(V,N,.58);
      gl_FragColor=vec4(vec3(.09,.13,.28)+e*.4+vec3(.38,.6,.73)*(drop+streak),.135+.46*rim+.47*drop+.18*streak);
    #else
      vec3 albedo=vTint;
      #ifdef HAS_MAP
        albedo*=texture2D(sheetTex,vUv).rgb;
      #endif
      vec3 color=albedo*vLight;
      #ifdef CRT
        vec2 q=2.0*vUv-1.0;
        float edge=1.0-.116*dot(q,q);
        float row=vUv.y*282.;
        float density=1.0-smoothstep(.22,.85,fwidth(row));
        float scan=1.0+.062*density*cos(row*6.283185);
        float pulse=1.0-.21*(.5+.5*cos(clockTime*2.65))*strip(abs(vUv.y-.077),.047)*strip(abs(vUv.x-.50),.23);
        color*=edge*scan*pulse;
        color+=vec3(.012,.02,.044)+vec3(.026,.015,.03)*strip(abs(vUv.y-fract(clockTime*.075)),.055);
      #endif
      if(vS.x>.02){
        float g=vS.x,m=vS.y;
        vec3 reflection=env(V,N,g);
        vec3 metal=albedo*(.32*vLight+.78*reflection);
        color=mix(color,metal,m);
        color+=reflection*g*(.079+.27*rim+.13*g*g)*(1.-.42*m);
        color+=rim*g*.092*min(vLight,vec3(1.1));
        // Fine grain in reflected lacquer at close range.
        float nearAmount=1.0-smoothstep(.25,1.55,distance(cameraPosition,vP));
        if(nearAmount>.0)color+=(hash(floor((vP.xz+vP.yy*vec2(.433,.951))*780.))-.5)*.021*nearAmount;
      }
      // Gentle shoulder plus a hint of the room's purple haze at long distances.
      vec3 over=max(color-.825,vec3(0.0));
      color=min(color,vec3(.825))+.185*over/(.145+over);
      float haze=smoothstep(3.0,12.0,distance(cameraPosition,vP));
      color=mix(color,vec3(.12,.094,.24),haze*.069);
      gl_FragColor=vec4(color,1.0);
    #endif
  #endif
}`;
export const time={value:0};
export function compileWorld(){
  // Can be checked entirely on the CPU without constructing a renderer.
  const parts=[];
  for(const b of batches.values()){
    const g=new T.BufferGeometry();
    const bind=(name,data,n)=>g.setAttribute(name,new T.BufferAttribute(data instanceof Float32Array?data:new Float32Array(data),n));
    bind('position',b.p,3);bind('normal',b.n,3);bind('uv',b.uv,2);
    bind('baseTint',b.albedo,3);bind('surface',b.finish,3);bind('irradiance',shade(b),3);
    g.setIndex(b.idx);g.computeBoundingSphere();
    parts.push({g,type:b.type,tex:b.tex,key:b.key});
    b.p=b.n=b.uv=b.albedo=b.finish=b.idx=null;
  }
  batches.clear();return parts;
}
export async function addWorld(scene,parts,renderer){
  const loader=new T.TextureLoader(),cache=new Map();
  const aniso=min(renderer.capabilities.getMaxAnisotropy(),8);
  for(const {tex} of parts){
    if(!tex||cache.has(tex))continue;
    cache.set(tex,loader.loadAsync(new URL('./art/'+tex+'.webp',import.meta.url).href).then(t=>{
      if(['carpet','paint','felt','mesh','walnut','formica','rubber'].includes(tex))
        t.wrapS=t.wrapT=T.RepeatWrapping;
      t.anisotropy=aniso;t.colorSpace=T.NoColorSpace;
      // Upload now rather than when the player first looks over their shoulder.
      renderer.initTexture(t);return t;
    }));
  }
  await Promise.all(cache.values());
  for(const {g,tex,type,key} of parts){
    const defs={};
    if(tex)defs.HAS_MAP=1;
    if(type==='crt')defs.CRT=1;
    if(type==='halo')defs.HALO=1;
    if(type==='contact')defs.CONTACT=1;
    if(type==='glass')defs.WINDOW=1;
    const trans=type==='halo'||type==='glass'||type==='contact';
    const material=new T.ShaderMaterial({vertexShader:vertShader,fragmentShader:fragShader,defines:defs,
      uniforms:{clockTime:time,sheetTex:{value:tex?await cache.get(tex):null}},transparent:trans,depthWrite:!trans,
      blending:type==='halo'?T.AdditiveBlending:T.NormalBlending,side:T.FrontSide,toneMapped:false});
    const mesh=new T.Mesh(g,material);
    mesh.name=key;mesh.frustumCulled=true;mesh.matrixAutoUpdate=false;
    if(trans)mesh.renderOrder=type==='halo'?3:1;
    scene.add(mesh);
  }
}
