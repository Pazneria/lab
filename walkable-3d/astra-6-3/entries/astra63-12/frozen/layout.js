// Plan view: +z toward storefront, local +z is the player face of a machine.
export const cabinets=[
  {kind:'moon',id:0,x:0,z:-2.61,yaw:0},
  {kind:'stick',id:1,x:-2.286,z:1.365,yaw:1.105},
  {kind:'stick',id:2,x:-2.286,z:-.025,yaw:1.105},
  {kind:'race',id:3,x:2.286,z:1.365,yaw:-1.105},
  {kind:'race',id:4,x:2.286,z:-.025,yaw:-1.105}
];
export const start={x:0,z:4.625,y:1.57,yaw:0,pitch:-.106};
export const obstacles=[];
export function obb(x,z,w,d,yaw=0,name='wall'){
  obstacles.push({x,z,w:w/2,d:d/2,c:Math.cos(yaw),s:Math.sin(yaw),name});
}
for(const a of cabinets){
  const [w,zmin,zmax]=a.id===0?[1.63,-.655,.785]:a.id<3?[.99,-.485,.585]:[1.04,-.508,.726];
  const zc=(zmax+zmin)*.5;
  obb(a.x+Math.sin(a.yaw)*zc,a.z+Math.cos(a.yaw)*zc,w,zmax-zmin,a.yaw,'machine '+a.id);
}
obb(0,-5.10,12,.5);obb(0,5.49,14,.5);obb(-3.58,0,.53,16);
obb(3.60,-1.33,.59,7.51);obb(6.20,3.85,.57,3.2);obb(4.68,2.18,2.82,.46);
obb(4.79,3.81,.80,3,0,'token desk');
for(const s of [-1,1]){
  obb(s*3.13,.666,.49,2.85,0,'bank back');
  // Trim projecting from the walls.
  obb(s*3.21,-2.79,.30,.26);
}
obb(0,5.158,1.137,.216,0,'door rail');
obb(-3.108,3.68,.46,2.21,0,'ledge');
for(const z of [3.01,4.33])obb(-2.535,z,.45,.45,0,'stool');
obb(-2.86,4.952,.48,.45,0,'bin');
obb(3.008,4.887,.506,.493,0,'planter');
// Resolve a disc against oriented rectangles. Small substeps on long frames
// and iterative projection at corners preserve tangential motion.
export const radius=.201;
export function slide(p,dx,dz){
  const N=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.064));
  for(let j=0;j<N;j++){
    p.x+=dx/N;p.z+=dz/N;
    for(let pass=0;pass<3;pass++){
      let hit=false;
      for(const a of obstacles){
        const X=p.x-a.x,Z=p.z-a.z;
        let x=a.c*X-a.s*Z,z=a.s*X+a.c*Z;
        if(Math.abs(x)>=a.w+radius||Math.abs(z)>=a.d+radius)continue;
        const vx=x-Math.max(-a.w,Math.min(a.w,x)),vz=z-Math.max(-a.d,Math.min(a.d,z));
        const dd=vx*vx+vz*vz;
        if(dd>=radius*radius)continue;
        if(dd>.0000000001){
          const q=radius/Math.sqrt(dd)-1;x+=q*vx;z+=q*vz;
        }else if(a.w-Math.abs(x)<a.d-Math.abs(z)){
          x=(x<0?-1:1)*(a.w+radius);
        }else z=(z<0?-1:1)*(a.d+radius);
        p.x=a.x+a.c*x+a.s*z;p.z=a.z-a.s*x+a.c*z;hit=true;
      }
      if(!hit)break;
    }
  }
}
