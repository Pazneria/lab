// Direct output in the palette's display RGB space. Ambient occlusion and
// local-lamp irradiance are packed at model-build time in the tint attribute.
export const roomVertex=/* glsl */`
attribute vec4 tint;
uniform float uvUnit;
uniform mat4 sunPV;
varying vec3 vN;
varying vec3 vP;
varying vec4 vC;
varying vec2 vUv;
varying vec3 vDepth;
void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 vec3 n=normal;
 vP=wp.xyz;vN=n;vC=tint;vUv=uv*uvUnit;
 vDepth=(sunPV*vec4(wp.xyz+n*.017,1.)).xyz*.5+.5;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
export const roomFragment=/* glsl */`
uniform sampler2D albedo;
uniform highp sampler2DShadow sunlight;
uniform vec3 sun;
uniform vec4 quality;
uniform float texel;
uniform float relief;
varying vec3 vN;
varying vec3 vP;
varying vec4 vC;
varying vec2 vUv;
varying vec3 vDepth;
float exposureAt(vec3 p){
 p.z-=.00012;
 vec2 o=vec2(.39,1.02)*texel;
 return .25*(texture(sunlight,p+vec3(o.xy,0.))+texture(sunlight,p-vec3(o.xy,0.))
             +texture(sunlight,p+vec3(-o.y,o.x,0.))+texture(sunlight,p+vec3(o.y,-o.x,0.)));
}
// Integrate a subtle column of light along the view ray, without drawing
// crossing alpha-blended planes that would pop as the viewer turned.
float crossing(vec2 a,vec2 invD,vec2 lo,vec2 hi){
 vec2 q0=(lo-a)*invD,q1=(hi-a)*invD;
 vec2 first=min(q0,q1),last=max(q0,q1);
 return max(0.,min(min(last.x,last.y),1.)-max(max(first.x,first.y),0.));
}
vec2 westProjection(vec3 p){return p.zy-((p.x+8.)/sun.x)*sun.zy;}
void main(){
 vec3 V=cameraPosition-vP;
 float dist=length(V);V/=max(.001,dist);
 vec3 N=normalize(vN);
 float up=N.y,facing=dot(N,sun);
 vec3 map=texture2D(albedo,vUv).rgb;
 vec3 al=map*vC.rgb;
 if(quality.w>2.5){
  float glance=pow(1.-clamp(dot(V,N),0.,1.),2.);
  float flare=pow(max(0.,dot(-V,sun)),74.);
  gl_FragColor=vec4(mix(vec3(.693,.793,.839),vec3(1.,.905,.693),flare),
     .035+.16*glance+.19*flare+.124*(1.-map.r));
  return;
 }
 if(quality.w>1.5){
   float clear=smoothstep(.34,.84,min(map.r,min(map.g,map.b)));
   gl_FragColor=vec4(map*vec3(1.15,1.11,1.055)+vec3(.024),.943-.535*clear);
   return;
 }
 if(relief>0.){
  vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,N),r2=cross(N,sx);
  float area=dot(sx,r1);
  vec3 delta=(r1*dFdx(map.r)+r2*dFdy(map.r))*relief*sign(area)/max(0.0000001,abs(area));
  N=normalize(N-clamp(delta,vec3(-.19),vec3(.19)));
  facing=dot(N,sun);
 }
 float open=facing>0.?exposureAt(vDepth):0.;
 float west=1.-smoothstep(-9.5,5.,vP.x);
 float upper=smoothstep(2.6,4.5,vP.y);
 float sky=max(0.,-.86*N.x-.24*N.z+.28*up);
 float inShade=1.-smoothstep(2.25,3.3,vP.y);
 inShade*=max(smoothstep(4.87,6.26,vP.x),smoothstep(3.04,4.42,vP.z)*smoothstep(-5.5,-4.31,vP.x));
 vec3 ambient=vec3(.735,.693,.656)+(.086*west+.047*upper+.078*sky+.095*up-.079*inShade)*vec3(.97,1.04,1.14);
 ambient+=vec3(.022,.03,.056)*west;
 ambient+=vec3(.56,.361,.122)*vC.a;
 vec3 warm=vec3(1.,.828,.579);
 float direct=open*sqrt(max(facing,0.));
 vec3 light=ambient+warm*(direct*1.05);
 vec3 color=al*light;
 float gloss=quality.x,emit=quality.y,shine=quality.z;
 // The reflected opening resolves across the long floorboards and shellac.
 vec3 ref=reflect(-V,N);
 float hit=(-8.-vP.x)/min(-.002,ref.x);
 vec2 aperture=vP.zy+ref.zy*hit;
 float sunroom=1.-smoothstep(1.19,1.97,abs(abs(aperture.x)-4.4));
 sunroom*=smoothstep(-.05,1.3,aperture.y)*(1.-smoothstep(5.8,7.5,aperture.y));
 sunroom+=.56*(1.-smoothstep(1.68,2.59,abs(aperture.x)))*smoothstep(-.5,1.28,aperture.y)*(1.-smoothstep(3.,4.34,aperture.y));
 float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float patina=clamp(dot(map,vec3(.56,.54,.3))-.32,.09,1.1);
 float gilt=quality.w*smoothstep(.52,.858,map.r)*smoothstep(.1,.386,map.r-map.b);
 float sheen=(gloss+.57*gilt)*patina;
 color+=warm*gilt*(.113+.206*max(ref.y,0.));
 color+=vec3(1.,.912,.776)*sheen*sunroom*smoothstep(0.,.32,-ref.x)*(.212+.426*fres);
 color+=sheen*warm*open*.83*pow(max(0.,dot(sun,ref)),shine);
 color+=sheen*(.048+.095*upper+.085*sky+.131*vC.a)*(.39+.61*max(0.,ref.y));
 color+=sheen*.09*fres;
 color+=.022*max(.4,west)*vec3(.903,.894,1.);
 if(emit>0.){
   color=mix(color,al*vec3(1.29,1.254,1.15)+vec3(.138,.097,.028),emit);
 }
 // Roll bright highlights into the cream-white end of the palette.
 vec3 knee=max(color-.792,vec3(0.));
 color=min(color,vec3(.792))+.237*knee/(knee+.237);
 vec2 origin=westProjection(cameraPosition);
 vec2 dv=westProjection(vP)-origin;
 vec2 slope=1./(dv+mix(vec2(-.0001),vec2(.0001),step(vec2(0.),dv)));
 float mist=crossing(origin,slope,vec2(-5.73,.77),vec2(-3.08,6.42))+
            crossing(origin,slope,vec2(3.08,.77),vec2(5.73,6.42))+
            crossing(origin,slope,vec2(-2.26,5.12),vec2(2.26,6.638));
 float haze=min(.234,dist*(.0046+mist*.0113)*(1.+.62*max(0.,-dot(V,sun))));
 color=mix(color,vec3(1.,.837,.609),haze);
 gl_FragColor=vec4(color,1.);
}`;
// Original painted, wraparound ridgeline. A position offset is applied to the
// near ground so that the hills don't move in lockstep with the camera.
export const skyVertex=/* glsl */`
varying vec3 ray;
void main(){
 ray=position;
 vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 gl_Position=clip.xyww;
}`;
export const skyFragment=/* glsl */`
uniform sampler2D scenery;
uniform vec3 sun;
varying vec3 ray;
void main(){
 vec3 d=normalize(ray);
 float parallax=clamp(-d.y*1.7,0.,1.);
 d=normalize(d+vec3(cameraPosition.x,cameraPosition.y-1.61,cameraPosition.z)*(.002+.014*parallax));
 vec2 coords=vec2(.5+atan(d.z,-d.x)*.159154943,.5+asin(clamp(d.y,-1.,1.))*.424413);
 vec3 c=texture2D(scenery,vec2(coords.x,clamp(coords.y,.003,.997))).rgb;
 float g=max(0.,dot(d,sun));
 c=c*vec3(1.09,1.077,1.039)+vec3(.039,.041,.048);
 c+=vec3(.14,.103,.069)*pow(g,21.)+vec3(.63,.516,.339)*pow(g,1100.);
 gl_FragColor=vec4(c,1.);
}`;
