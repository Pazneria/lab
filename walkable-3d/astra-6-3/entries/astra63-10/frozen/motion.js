// The two walkable storeys overlap in plan. Level can change only while
// inside the enclosed stair. Angled approaches slide along obstacles.
const rise=3.4,low=-.70,high=5.35,side=-3.77,R=.216;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const entrance={x:.72,y:1.59,z:3.097,yaw:.273,pitch:.112,level:0};
export function walker(bounds) {
 const pos={...entrance};
 const walls=[
  [-12,-8,-8,-2.325,0],[-12,2.325,-8,8,0],
  [-8.12,-2.91,-7.738,-2.29,0],[-8.12,2.29,-7.738,2.91,0]
 ];
 const obstacles=bounds.concat(walls);
 function reset(){Object.assign(pos,entrance)}
 function blocked(x,z,level){
  if(x>7.855-R||x< -10.245+R||z>6.265-R||z< -6.145+R)return true;
  if(level===0){
   if(x < -7.803+R && Math.abs(z)>2.295-R)return true;
  }else{
   if(x< -4.88+R)return true;
   if(x<high && z>side && z<3.62)return true;
  }
  for(let i=0;i<obstacles.length;i++){
   const b=obstacles[i];if(b[4]!==level)continue;
   let dx=Math.max(0,b[0]-x,x-b[2]),dz=Math.max(0,b[1]-z,z-b[3]);
   if(dx*dx+dz*dz<R*R)return true;
  }
  return false
 }
 function next(x,z){
  let level=pos.level;
  if(z<side)level=x>(low+high)*.5?1:0;
  if(blocked(x,z,level))return;
  pos.x=x;pos.z=z;pos.level=level;
  let floor=z<side?clamp((x-low)/(high-low),0,1)*rise:level*rise;
  // Center the eye above the tread tops, but do not bob at every nose.
  if(floor>0&&floor<rise)floor+=Math.min(.086,floor*.33,(rise-floor)*.45);
  pos.y=1.59+floor;
 }
 function step(dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.048));
  for(let i=0;i<n;i++){
   if(dx!==0)next(pos.x+dx/n,pos.z);
   if(dz!==0)next(pos.x,pos.z+dz/n)
  }
 }
 function turn(x,y){pos.yaw-=x;pos.pitch=clamp(pos.pitch-y,-1.51,1.51)}
 return {pos,step,turn,reset,blocked}
}
