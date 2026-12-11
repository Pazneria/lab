import {zone,wornPile,PI,H,TAU,cos,sin,rand,sides,pose,mat,art,label,light,lamp,halo,footprint,
        box,sheet,top,cutout,polygon,frame,orb,lathe,drum,disk,medallion,ring,rod,tube,cable} from './forge.js';
import {cabinets} from './layout.js';
const black=mat(0x171724,'rubber'),shadow=mat(0x090914,'flat'),rubber=mat(0x28242f,'rubber'),
      chrome=mat(0xd2d5e6,'chrome'),steel=mat(0x9a9aa9,'metal'),gold=mat(0xffbc58,'metal'),
      darkGold=mat(0xb87133,'metal'),copper=mat(0xf48150,'metal'),bronze=mat(0x654038,'satin'),
      brass=mat(0xf7c172,'satin'),white=mat(0xf9ecd2,'shell'),ivory=mat(0xffebcb,'ceramic'),
      navy=mat(0x15203d,'gloss'),teal=mat(0x135059,'gloss'),red=mat(0xe5443e,'gloss'),
      metal=art('metal','metal'),mesh=art('mesh','rubber',0,0xffffff,[0,0,2,1]);
const aqua=light(0x6cffe6,1.1),amber=light(0xffbf61,1.1),cream=light(0xffefb0,1.15),tangerine=light(0xff6b4a,1.08);
const palettes=[
  [0x155b65,0xffba53,0x55efd1,0xfb503c,0x083446],
  [0x3c1c61,0x74fff1,0x31e9fd,0xff409b,0x1e153a],
  [0x152759,0xffc354,0x61eaff,0xff5149,0x191831],
  [0xe64072,0xffc05c,0xff4174,0xed425d,0x411a42],
  [0x116778,0x5cf5e1,0x61e3f1,0xff722d,0x103d4c]
];
function roundedProfile(p,f=.04,n=3){
  const a=[];
  for(let i=0;i<p.length;i++){
    const cur=p[i],prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length];
    const toward=([x,y])=>{
      const dx=x-cur[0],dy=y-cur[1],l=Math.hypot(dx,dy)||1;
      const k=Math.min(.39,f/l);return [cur[0]+k*dx,cur[1]+k*dy];
    };
    const A=toward(prev),B=toward(next);
    for(let j=0;j<=n;j++){
      const t=j/n,u=1-t;
      a.push([u*u*A[0]+2*u*t*cur[0]+t*t*B[0],u*u*A[1]+2*u*t*cur[1]+t*t*B[1]]);
    }
  }
  return a;
}
export function screw(x,y,z,r=.009,material=steel){
  disk(x,y,z,r,.003,material,10);
  pose(x,y,z+.0018,0,()=>{box(0,0,0,r*1.32,r*.22,.0006,shadow);box(0,0,0,r*.22,r*1.32,.0006,shadow)},0,rand()*PI);
}
function fasteners(x,y,z,w,h,r=.0086,m=steel){
  for(const a of sides)for(const b of sides)screw(x+w*a*.5,y+h*b*.5,z,r,m);
}
function badge(i,x,y,z,w,em=0){
  sheet(x,y,z,w,w*.375,label(i,em));
}
function cheek(id,profile,w,t,inside,edge,strip,trimRadius=.012){
  const paper=art('side'+id,'satin',.085);
  for(const s of sides)pose(s*w/2,0,0,s*H,()=>{
    const p=profile.map(([z,y])=>[-s*z,y]);
    cutout(p,0,t,paper,edge,inside);
    tube(p.map(([x,y])=>[x,y,t*.5-.002]),trimRadius,strip,8,true);
    for(const [x,y] of [[.36,.15],[.34,1.82],[-.23,.27],[-.08,1.64]]){
      disk(x*s,y,t/2+.001,.012,.003,black,12);
      screw(x*s,y,t/2+.003,.008,edge);
    }
    if(!id){
      for(const q of [-1,1]){
        const px=(q===1?.586:-.446)*s;
        for(let j=0;j<(q===1?6:3);j++){
          const py=.238+j*.28;
          disk(px,py,t*.5+.003,.016,.006,darkGold,12);
          screw(px,py,t*.5+.007,.009,gold);
        }
      }
    }
  });
}
function wear(x,y,z,w,h,n,c){
  for(let j=0;j<n;j++)pose(x+(rand()-.5)*w,y+(rand()-.5)*h,z,0,()=>{
    sheet(0,0,0,.004+rand()*.029,.0005+rand()*.0011,c);
  },0,(rand()-.5)*.49);
}
function hatch(x,y,z,w,h,N=2,hero=false){
  pose(x,y,z,0,()=>{
    box(0,0,0,w+.032,h+.032,.038,shadow,.014);
    box(0,0,.023,w,h,.027,mat(0x33313a,'satin'),.012);
    box(0,0,.037,w-.022,h-.023,.009,black,.004);
    frame(0,0,.042,w-.032,h-.035,.012,.003,steel);
    fasteners(0,0,.043,w-.056,h-.061,.006);
    const spacing=N===1?0:w*.4;
    for(let i=0;i<N;i++){
      let xx=(i-(N-1)*.5)*spacing,yy=h*.13;
      box(xx,yy,.052,.094,.156,.027,mat(0x646171,'metal'),.009);
      box(xx,yy+.028,.071,.063,.064,.024,black,.008);
      box(xx,yy+.037,.085,.012,.045,.005,chrome);
      box(xx,yy+.037,.088,.006,.037,.004,shadow);
      box(xx,yy-.038,.075,.081,.046,.032,mat(0xe93e30,'gloss',.64),.009);
      sheet(xx,yy-.038,.0915,.071,.027,label(0,1.13));
      box(xx,yy-.077,.058,.068,.004,.023,shadow);
      const yy0=-h*.28;
      box(xx,yy0,.059,.086,.082,.036,steel,.012);
      box(xx,yy0,.079,.071,.063,.015,shadow,.006);
      box(xx,yy0-.022,.086,.067,.012,.024,black,.003);
      if(hero)box(xx,yy0+.014,.087,.045,.003,.003,amber);
    }
    const k=N===2?0:w*.31;
    disk(k,h*.16,.053,.019,.018,chrome,16);
    box(k,h*.16,.063,.003,.017,.003,shadow);
  });
}
function rear(id,width,z,height,depth=.08){
  const side=palettes[id][4],hero=!id;
  pose(0,0,z,PI,()=>{
    box(0,height*.5+.04,-depth/2,width,height,depth,mat(side,'paint'),.012);
    const w=width*.83;
    box(0,.715,.004,w,1.096,.017,black,.006);
    box(0,.716,.014,w-.022,1.072,.016,mat(hero?0x163349:0x292739,'satin'),.006);
    fasteners(0,.716,.024,w-.061,1.019,.009,hero?darkGold:steel);
    for(let n=0;n<3;n++)box(-w*.5+.013,.284+n*.42,.023,.042,.074,.022,steel,.004);
    disk(w*.5-.064,.74,.029,.024,.026,chrome,16);
    box(w*.5-.064,.74,.044,.004,.025,.004,black);
    for(const y of [.365,height-.286]){
      const span=w*.72;
      box(0,y,.024,span,.191,.027,black,.009);
      sheet(0,y,.038,span-.023,.164,art('mesh','flat',0,0xc0c0cb,[0,0,4,1]));
      for(let j=0;j<6;j++)box(0,y-.069+.0275*j,.042,span-.029,.009,.018,mat(hero?0x335464:0x524760,'metal'));
    }
    badge(1,0,1.025,.0235,.307,.07);badge(2,0,.899,.0236,.222);
    box(.222,.153,.021,.145,.078,.039,black,.005);
    badge(14,.241,.155,.043,.078);
    box(.175,.155,.045,.028,.042,.013,rubber,.005);
    box(.175,.168,.052,.009,.004,.001,light(0x53f273));
    if(hero){
      for(const s of sides)box(s*.632,1.037,.006,.018,1.901,.02,darkGold,.004);
      badge(11,0,1.423,.006,.432,.1);
      cable([[-.273,.156,.018],[-.277,.064,.089],[-.31,.022,.18],[-.447,.012,.258],[-.576,.013,.237],[-.641,.018,.151]],.012,black);
      box(-.657,.012,.145,.145,.024,.106,steel,.009);
      box(-.649,.025,.152,.045,.026,.057,black,.006);
    }
  });
}
function toe(w,z,hero=false){
  box(0,.087,z,w,.158,.054,black,.014);
  sheet(0,.102,z+.028,w-.048,.083,art('metal','metal',0,hero?0xd69352:0x9d99a8));
  for(const s of sides)screw(s*(w*.5-.041),.105,z+.031,.007);
  wear(0,.102,z+.0292,w*.82,.069,37,mat(0x55494e,'rubber'));
  wear(0,.102,z+.0293,w*.81,.075,19,mat(0xebe5de,'metal'));
}
function speaker(x,y,z,w,h,trim){
  box(x,y,z,w,h,.012,black,.005);
  sheet(x,y,z+.007,w-.016,h-.016,art('mesh','rubber',0,0xffffff,[0,0,w/.077,h/.077]));
  for(const s of sides)box(x+s*(w*.5-.003),y,z+.008,.005,h,.006,trim);
}
// The phosphor is a gently convex, rounded rectangular sheet. Four steps in
// the surround keep the glass and its dark optical mask visually separate.
function monitor(id,x,y,z,w,h,bezelW,bezelH,tilt,outer,rim){
  pose(x,y,z,0,()=>{
    box(0,0,-.102,bezelW,bezelH,.209,outer,.039,2);
    box(0,0,.007,w+.098,h+.097,.053,black,.025,2);
    box(0,0,.028,w+.063,h+.065,.024,mat(0x090e1c,'glass'),.011);
    frame(0,0,.039,w+.059,h+.059,.035,.005,rim);
    const q=id===0?.034:.026;
    sheet(0,0,.041,w,h,mat(0xffffff,'glass',1.06,'game'+id,null,'crt'),30,26,q,.035);
    frame(0,0,.048,w+.006,h+.006,.036,.011,mat(0x111222,'satin'));
    for(const s of sides)screw(s*(bezelW*.5-.043),bezelH*.5-.043,.004,.008);
    lamp(0,-.052,.158,palettes[id][2],.58,.913,[w*.293,0,0]);
    lamp(0,-h*.27,.171,id===3?0xff9954:id===0?0xffad68:0xb8cfff,.43,.674,[w*.219,0,0]);
    halo(0,0,.087,w*1.72,h*1.76,palettes[id][2],.043);
  },tilt);
}
function marquee(id,x,y,z,w,h,shell,trim,tilt=.04){
  const color=palettes[id][1];
  pose(x,y,z,0,()=>{
    box(0,0,-.081,w+.071,h+.062,.151,shell,.026,2);
    box(0,0,-.008,w+.017,h+.016,.016,black,.007);
    sheet(0,0,.001,w,h,art('title'+id,'glass',1.19),22,10,.007,.015);
    for(const s of sides){
      box(0,s*(h*.5+.006),.005,w+.036,.019,.024,trim,.006);
      box(s*(w*.5+.008),0,.003,.018,h,.022,trim,.005);
      screw(s*(w*.5-.029),h*.5+.007,.019,.006);
      screw(s*(w*.5-.029),-h*.5-.007,.019,.006);
    }
    halo(0,0,.027,w*1.54,h*2.81,color,.065);
    lamp(0,0,.074,color,.57,.962,[w*.312,0,0]);
  },tilt);
}
function button(x,z,r,c,ringM=black){
  // A dark contact flange, threaded bezel, concave cap and a glint on the rim.
  drum(x,.001,z,r*1.24,.002,shadow,'y',18);
  lathe(x,0,z,[[r*1.18,.002],[r*1.15,.009],[r*.98,.012],[r*.94,.008]],ringM,20);
  lathe(x,0,z,[[r*.932,.007],[r*.96,.015],[r*.81,.02],[r*.69,.019],[r*.38,.017],[0,.016]],mat(c,'gloss',.11),20);
  ring(x,.017,z,r*.899,.0014,mat(c,'ceramic',.34),'y',22,0,TAU,5);
}
function stick(x,z,col,base,hero=false){
  const r=hero?.046:.043;
  drum(x,.0015,z,.062,.003,shadow,'y',22);
  lathe(x,0,z,[[.058,.003],[.053,.01],[.038,.012],[.028,.017],[.018,.019]],rubber,24);
  ring(x,.01,z,.048,.002,base,'y',24);
  drum(x,.073,z,.012,.127,chrome,'y',16);
  drum(x,.116,z,.019,.015,black,'y',16);
  orb(x,.152,z,r,r,r,mat(col,'gloss',.075),22,14);
  if(hero)ring(x,.151,z,r,.0014,brass,'y',24);
}
function deck(id,x,y,z,w,d,tilt,m,trim){
  const [base,tag,fill,accent]=palettes[id];
  pose(x,y,z,0,()=>{
    box(0,-.057,0,w,.108,d,m,.024,2);
    box(0,-.008,0,w-.026,.014,d-.022,black,.006);
    top(0,0,0,w-.047,d-.04,art('deck'+id,'satin',.105),14,10,.013);
    box(0,-.038,d*.5-.001,w-.018,.019,.015,trim,.005);
    wear(0,-.04,d*.5+.0068,w*.75,.013,19,mat(0xceab98,'metal'));
    for(const s of sides)for(const a of sides)pose(s*(w*.5-.042),.002,a*(d*.5-.038),0,()=>screw(0,0,0,.007),-H);
    if(id===0){
      for(const a of [-1,1]){
        const cx=w*.247*a;
        stick(cx-.157,-.016,a===-1?accent:fill,gold,true);
        for(let j=0;j<3;j++)button(cx+.071+j*.077,-.006-.023*sin(j*1.35),.029,j===0?tag:a<0?accent:fill,darkGold);
        button(cx+.249,-.114,.018,0xffefbe,steel);
      }
    }else if(id<3){
      stick(-.178,-.013,accent,steel);
      for(let j=0;j<3;j++)for(let i=0;i<2;i++){
        const col=(i===0?[accent,fill,tag]:[0xf9f0d5,tag,accent])[j];
        button(.075+j*.075,-.058+i*.078-.018*sin(j*1.2),.028,col);
      }
      for(const s of sides)button(.262+s*.028,-.135,.015,s===1?0xfdeccd:tag);
    }
  },tilt);
}
function classic(id){
  const [base,tag,fill,accent,dark]=palettes[id],edge=mat(tag,'satin',.27),paint=mat(base,'paint'),deep=mat(dark,'paint');
  const p=roundedProfile([[-.475,.064],[.325,.064],[.348,.735],[.539,.904],[.558,1.039],[.292,1.103],[.153,1.672],[.378,1.752],[.43,2.015],[.374,2.073],[-.388,2.073],[-.475,1.875]],.034,2);
  cheek(id,p,.913,.047,deep,paint,edge,.012);
  footprint(0,-.072,.957,.806,1.98);
  rear(id,.889,-.457,1.928);
  box(0,.051,-.055,.882,.1,.765,black,.018);
  box(0,.478,-.044,.878,.846,.767,deep,.012);
  box(0,1.322,-.167,.872,.933,.531,deep);
  box(0,1.882,-.036,.873,.342,.784,paint,.019);
  box(0,2.027,-.006,.885,.073,.773,black,.021);
  toe(.867,.345);
  box(0,.528,.341,.86,.695,.014,paint,.006);
  for(const s of sides){
    box(s*.389,.529,.357,.022,.703,.012,edge,.005);
    box(s*.351,.529,.357,.006,.703,.012,mat(accent,'paint',.27));
    for(let k=0;k<3;k++)pose(s*.305,.317+k*.082,.356,0,()=>box(0,0,0,.026,.093,.011,edge),0,-s*.73);
  }
  hatch(0,.512,.357,.392,.45);
  badge(11,0,.805,.352,.247,.17);
  box(0,.868,.439,.87,.126,.208,deep,.017);
  deck(id,0,1.035,.403,.944,.365,.091,deep,edge);
  monitor(id,0,1.404,.171,.666,.497,.87,.652,-.233,mat(0x23202f,'satin'),steel);
  for(const s of sides)pose(s*.223,1.733,.314,0,()=>speaker(0,0,0,.284,.081,edge),.30);
  marquee(id,0,1.904,.416,.814,.209,deep,steel,.142);
  box(0,2.052,.301,.887,.031,.182,paint,.011);
  box(0,.903,.53,.826,.009,.018,light(fill,.94),.003);
  lamp(0,.86,.5,fill,.46,.68,[.336,0,0]);
  lamp(0,.113,.393,accent,.4,.75,[.302,0,0]);
  lamp(0,2.073,.123,id===1?0xb455ff:fill,.59,1.73,[.315,0,0]);
}
function wheel(id){
  const [base,tag,fill,accent]=palettes[id];
  // Turned steering boss with two rubber grips, spokes and centre enamel.
  pose(-.081,1.087,.556,0,()=>{
    disk(0,0,-.13,.078,.291,black);
    ring(0,0,-.079,.081,.009,steel);
    disk(0,0,.019,.067,.058,chrome);
    for(let j=0;j<3;j++)pose(0,0,.028,0,()=>{
      cutout([[-.031,.028],[-.022,.164],[.022,.164],[.031,.028]],0,.016,steel,black);
      for(let k=0;k<3;k++)disk(0,.082+.026*k,.009,.007,.003,black,12);
    },0,PI+j*TAU/3);
    ring(0,0,.035,.172,.023,black,'z',46,0,TAU,10);
    ring(0,0,.035,.171,.024,mat(base,'rubber'),'z',12,-.616,.618,10);
    ring(0,0,.035,.171,.024,mat(base,'rubber'),'z',12,PI-.616,PI+.618,10);
    ring(0,0,.035,.172,.0245,mat(tag,'gloss'),'z',4,H-.086,H+.086,10);
    disk(0,0,.052,.061,.034,rubber);
    disk(0,0,.073,.043,.012,chrome);
    medallion(0,0,.08,.039,art('crest','gloss',.106));
    for(const s of sides)disk(s*.082,-.059,.043,.012,.011,mat(accent,'gloss'),14);
  },-.56);
  pose(.328,.978,.457,0,()=>{
    box(0,-.016,0,.156,.086,.172,black,.023);
    box(0,.026,0,.124,.015,.134,steel,.006);
    box(0,.035,0,.038,.009,.108,shadow,.004);
    drum(0,.112,.012,.012,.165,chrome);
    lathe(0,.184,.012,[[.018,-.009],[.034,.001],[.037,.049],[.029,.06],[0,.063]],mat(accent,'gloss'),20);
    drum(0,.243,.012,.024,.008,black);
    top(0,.2475,.012,.027,.013,label(8,.72));
  });
}
function racer(id){
  const [base,tag,fill,accent,dark]=palettes[id],accentM=mat(accent,'shell'),paint=mat(base,'shell'),deep=mat(dark,'paint');
  const p=roundedProfile([[-.48,.056],[.402,.056],[.425,.179],[.246,.37],[.251,.683],[.502,.844],[.559,1.008],[.334,1.091],[.218,1.338],[.199,1.676],[.385,1.847],[.317,1.988],[.185,2.036],[-.364,1.972],[-.498,1.734]],.096,4);
  cheek(id,p,.956,.051,deep,paint,white,.019);
  footprint(0,-.087,.993,.75,1.92);
  rear(id,.948,-.471,1.816);
  box(0,.093,-.012,1.008,.154,.901,deep,.038,2);
  box(0,.439,-.142,.912,.686,.659,white,.052,3);
  box(0,1.332,-.151,.935,1.188,.583,white,.054,3);
  box(0,.841,.184,.991,.217,.616,paint,.056,2);
  box(0,.947,.228,1.035,.159,.685,white,.048,2);
  toe(.713,.406);
  // Stainless toe rest and separate hinged accelerator and stop pedal.
  pose(-.07,.153,.349,0,()=>{
    box(0,0,0,.622,.028,.231,metal,.01);
    for(let j=0;j<9;j++)box(0,.015,-.096+j*.024,.586,.004,.007,rubber);
  },.165);
  for(const s of sides)pose(-.07+s*.132,.292,.292,0,()=>{
    box(0,0,-.046,.066,.225,.066,black,.01);
    const w=s<0?.148:.099;
    box(0,0,0,w,.177,.042,steel,.014);
    sheet(0,0,.0216,w-.022,.145,art('rubber','rubber',0,0x776974));
    for(let j=0;j<5;j++)box(0,-.058+j*.027,.024,w-.031,.013,.012,rubber,.004);
  },-.486);
  hatch(.248,.57,.194,.218,.359,1);
  box(-.185,.531,.194,.456,.226,.047,paint,.023,2);
  badge(11,-.184,.537,.219,.326,.12);
  box(-.185,.653,.205,.406,.022,.014,light(fill,.97),.004);
  deck(id,0,1.024,.369,.958,.375,.066,deep,steel);
  wheel(id);
  for(const s of sides)pose(s*.435,1.0207,.428,0,()=>button(0,0,.023,s===1?tag:accent),.066);
  monitor(id,0,1.449,.174,.691,.518,.1+.879,.728,-.17,white,chrome);
  for(const s of sides){
    pose(s*.446,1.448,.186,0,()=>{
      box(0,0,0,.065,.478,.082,paint,.026,2);
      box(0,0,.043,.017,.341,.012,light(fill,.95),.005);
    },-.17);
    box(s*.314,1.803,.197,.117,.056,.172,steel,.012);
    for(let k=0;k<4;k++)box(s*.314+(k-1.5)*.022,1.804,.284,.012,.026,.004,black,.002);
  }
  box(0,1.911,-.032,1.014,.306,.727,white,.103,4);
  marquee(id,0,1.922,.363,.821,.185,paint,chrome,-.085);
  box(0,2.064,-.014,.728,.021,.356,paint,.009);
  box(0,.813,.491,.787,.012,.018,light(accent,.94),.004);
  lamp(0,.734,.473,accent,.62,.917,[.368,0,0]);
  lamp(0,.147,.488,fill,.51,.81,[.263,0,0]);
  lamp(0,2.06,.142,fill,.64,1.563,[.302,0,0]);
}
function fin(s){
  // Stepped fan-shaped outriggers like the ribs on a folding paper fan.
  const reflect=pts=>pts.map(([x,y])=>[s*x,y]);
  const wing=roundedProfile(reflect([[.626,1.069],[.765,1.161],[.825,1.351],[.894,1.429],[.856,1.542],[.954,1.765],[1.043,2.292],[.806,2.101],[.802,2.340],[.626,2.193]]),.025,2);
  cutout(wing,.038,.208,navy,darkGold,teal);
  tube(wing.map(([x,y])=>[x,y,.149]),.016,gold,8,true);
  const p=reflect([[.745,1.355],[.816,1.476],[.893,1.811],[.983,2.192],[.868,2.042],[.782,1.862]]);
  cutout(p,.154,.021,red,copper,navy);
  for(let j=0;j<4;j++){
    const a=1.789+j*.104,b=.795+j*.018;
    const pts=reflect([[b,a-.117],[b+.09,a+.054],[b+.108,a+.133],[b+.021,a+.054]]);
    cutout(pts,.173,.029,j%2?aqua:cream,darkGold);
  }
  tube(reflect([[.729,1.23],[.816,1.423],[.804,1.653],[.75,2.014]]).map(([x,y])=>[x,y,.186]),.013,aqua);
  for(let j=0;j<4;j++){
    const x=s*(.826+j*.036),y=1.43+j*.153;
    disk(x,y,-.075,.026,.016,darkGold,18);
  }
  rod([s*.696,1.61,-.24],[s*.836,1.781,-.07],.026,gold);
  lamp(s*.911,1.92,.184,0x41ffe4,.64,1.066,[0,.205,0]);
}
function casting(points,x,y,z,depth,finish,edge=darkGold){
  const q=points.map(([a,b])=>[x+a*.0021,y+b*.0021]);
  cutout(q,z,depth,finish,edge);
}
function moonCrest(){
  // Recessed orrery, brass halo and an individually cut enamel koi. The
  // opposite face has a second enamel inlay rather than a blank backboard.
  disk(0,2.106,-.072,.626,.167,teal,70);
  disk(0,2.106,.019,.598,.043,navy,72);
  ring(0,2.106,.047,.604,.028,gold,'z',68);
  ring(0,2.106,.056,.566,.011,aqua,'z',64);
  disk(0,2.106,.048,.495,.024,mat(0xfbad55,'satin',.82),60);
  disk(.115,2.031,.066,.454,.017,mat(0xdf4644,'satin',.4),58);
  ring(0,2.106,.067,.495,.007,cream,'z',64);
  for(let j=0;j<29;j++){
    const a=j*PI/28;
    pose(.54*cos(a),2.106+.54*sin(a),.067,0,()=>{
      box(0,0,0,j%4?.024:.049,.008,.009,j%4?darkGold:cream);
    },0,a);
  }
  for(let s of sides){
    for(let k=0;k<2;k++)pose(s*(.452+k*.04),2.354-k*.069,.084,0,()=>{
      cutout([[-.045,0],[-.009,.011],[0,.062],[.009,.011],[.045,0],[.009,-.011],[0,-.062],[-.009,-.011]],0,.019,cream,gold);
    });
  }
  pose(.039,2.408,.108,0,()=>{
    const P=(p,z,d,m,edge)=>casting(p,0,0,z,d,m,edge);
    P([[-94,-4],[-151,4],[-207,53],[-189,15],[-157,-11],[-135,-15],[-173,-22],[-190,-55],[-152,-54],[-119,-39],[-96,-23]],0,.062,red);
    P([[-115,-15],[-158,-3],[-188,32],[-158,10]],.035,.012,amber);
    P([[-129,-26],[-153,-35],[-181,-49],[-156,-46]],.035,.012,ivory);
    P([[-89,-7],[-107,32],[-70,26],[-68,53],[-19,45],[14,68],[59,45]],.008,.054,red);
    for(let j=0;j<4;j++)rod([-.195+.062*j,.066,.04],[-.125+.062*j,.006,.04],.004,amber);
    const body=[[-118,-8],[-89,-4],[-55,17],[-13,46],[44,54],[91,47],[125,28],[151,6],[138,-4],[149,-13],[116,-33],[78,-48],[25,-46],[-35,-22],[-72,-23],[-105,-31]];
    P(body,.037,.071,mat(0xffefba,'ceramic',.54));
    tube(body.map(([a,b])=>[a*.0021,b*.0021,.074]),.0064,darkGold,8,true);
    const vermilion=mat(0xf44936,'ceramic',.37);
    P([[-89,-4],[-50,16],[-28,29],[-34,-6],[-55,-14]],.077,.012,vermilion,vermilion);
    P([[-15,38],[24,47],[51,49],[48,23],[31,18],[51,0],[9,-17],[-18,3],[-3,6]],.077,.012,vermilion,vermilion);
    P([[60,48],[87,42],[116,26],[138,8],[116,-3],[97,8],[77,3]],.077,.012,vermilion,vermilion);
    P([[20,-9],[6,-52],[-26,-69],[-62,-64],[-30,-45],[-20,-21]],.088,.029,vermilion);
    P([[-46,-59],[4,-40],[-24,-62]],.105,.008,amber);
    tube([[.142,.04,.094],[.118,-.011,.094],[.155,-.055,.094],[.181,-.055,.094]],.006,darkGold);
    disk(.229,.024,.096,.036,.012,darkGold,22);
    disk(.229,.024,.104,.029,.01,cream,22);
    disk(.233,.024,.114,.019,.012,navy,20);
    orb(.239,.031,.123,.006,.006,.004,cream,10,6);
    cable([[.265,-.022,.097],[.313,-.061,.09],[.37,-.045,.086],[.389,-.004,.089]],.0045,brass);
    cable([[.261,-.029,.101],[.308,-.079,.098],[.389,-.081,.098]],.004,gold);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      ring(-.06+i*.05+.015*(j%2),.036-.027*j,.091,.016,.0024,amber,'z',6,H,H+PI,5);
    }
  },0,.321);
  pose(0,2.106,-.164,PI,()=>{
    ring(0,0,0,.604,.022,gold,'z',62);
    ring(0,0,.003,.557,.009,amber,'z',56);
    disk(0,0,0,.477,.022,navy,56);
    // Keep the rear enamel well above the back of the shell.
    disk(0,.344,.021,.186,.021,gold,38);
    medallion(0,.344,.032,.176,art('crest','satin',.34));
    for(let s of sides){
      tube([[.198*s,.229,.024],[.248*s,.246,.024],[.354*s,.326,.024]],.007,brass,7);
      tube([[.21*s,.29,.024],[.256*s,.31,.024],[.304*s,.363,.024]],.005,aqua,6);
    }
    for(let j=0;j<22;j++)disk(.516*cos(j*TAU/22),.516*sin(j*TAU/22),.005,.014,.013,brass,10);
  });
  lamp(0,2.548,.219,0xffb76c,.88,1.24,[.275,0,0]);
  lamp(0,2.559,-.225,0x56eee7,.52,1.67,[.31,0,0]);
  halo(0,2.453,.253,1.75,.965,0xffab62,.082);
}
function moonfin(){
  const w=1.458;
  const p=roundedProfile([[-.646,.069],[.534,.069],[.513,.478],[.509,.719],[.73,.931],[.727,1.081],[.392,1.126],[.208,1.806],[.426,1.941],[.403,2.182],[.256,2.253],[-.483,2.253],[-.638,1.978]],.072,4);
  cheek(0,p,w,.062,navy,teal,gold,.016);
  footprint(0,-.067,1.518,1.168,2.242,.61);
  rear(0,1.399,-.635,2.001,.116);
  box(0,.061,-.039,1.448,.116,1.155,shadow,.023);
  box(0,.483,-.065,1.399,.871,1.142,teal,.035,2);
  box(0,1.365,-.169,1.392,1.422,.757,navy,.042,2);
  box(0,2.039,-.088,1.407,.354,.878,teal,.056,2);
  box(0,2.189,-.083,1.352,.122,.74,navy,.045,2);
  // The metal footrail is separate from the rubbed toe plate.
  toe(1.313,.517,true);
  rod([-.591,.206,.656],[.591,.206,.656],.021,gold,16);
  for(const s of sides){
    rod([.577*s,.206,.642],[.577*s,.206,.50],.022,darkGold);
    orb(.58*s,.206,.657,.032,.032,.032,gold,12,8);
  }
  box(0,.537,.513,1.314,.716,.039,navy,.018,2);
  frame(0,.54,.536,1.292,.663,.044,.009,gold);
  for(const s of sides){
    pose(.452*s,.567,.547,0,()=>{
      speaker(0,0,0,.266,.415,brass);
      for(let j=-2;j<=2;j++)box(j*.045,0,.018,.009,.382,.018,gold,.004);
      for(const u of sides)box(0,u*.214,.018,.246,.009,.019,u===1?aqua:darkGold);
    });
    box(.661*s,.534,.52,.046,.68,.062,darkGold,.019,2);
    box(.661*s,.527,.554,.015,.571,.012,tangerine,.005);
    for(let i=0;i<3;i++)box((.618-i*.026)*s,.857,.557,.018,.025,.024,amber,.007);
  }
  hatch(0,.524,.54,.441,.48,2,true);
  badge(10,0,.826,.538,.231,.47);
  box(0,.889,.565,1.389,.151,.315,teal,.053,2);
  box(0,.934,.726,1.346,.016,.021,aqua,.007);
  deck(0,0,1.07,.563,1.589,.425,.088,navy,gold);
  monitor(0,0,1.497,.256,1.042,.652,1.388,.829,-.190,teal,gold);
  for(const s of sides){
    pose(s*.629,1.495,.283,0,()=>{
      box(0,0,0,.079,.701,.048,navy,.018);
      for(let j=0;j<3;j++){
        let y=-.24+j*.237;
        disk(0,y,.028,.033,.016,gold,16);
        orb(0,y,.041,.021,.021,.015,j===1?tangerine:aqua,12,7);
      }
      for(const u of sides)box(u*.036,0,.027,.007,.603,.012,brass);
    },-.19);
    fin(s);
  }
  moonCrest();
  box(0,2.037,.297,1.482,.413,.328,darkGold,.069,3);
  box(0,2.035,.43,1.448,.391,.094,navy,.044,3);
  marquee(0,0,2.041,.487,1.284,.300,teal,gold,-.041);
  for(let s of sides){
    for(let j=0;j<5;j++){
      let x=.683*s,y=1.907+j*.064;
      disk(x,y,.479,.024,.02,darkGold,14);
      orb(x,y,.494,.017,.017,.014,j%2?amber:cream,10,7);
    }
  }
  lamp(0,.877,.771,0x35ffc6,.83,1.11,[.563,0,0]);
  lamp(0,.165,.635,0xff7c42,.67,1.324,[.554,0,0]);
  for(const s of sides){
    lamp(s*.85,.842,-.015,0xff905c,.64,1.42,[0,.38,0]);
    lamp(s*.777,1.75,-.58,0x5dcee6,.56,1.64);
    lamp(s*.719,.142,-.087,0x48e4eb,.47,.883,[0,0,.406]);
  }
}
export function machines(){
  for(const a of cabinets)zone('machine'+a.id,()=>pose(a.x,0,a.z,a.yaw,()=>{
    if(!a.id){
      for(const s of sides)wornPile(s*.379,1.066,.44,.434);
    }else wornPile(0,a.kind==='race' ? .936 : .862,.457,.452);
    if(a.kind==='moon')moonfin();
    else if(a.kind==='race')racer(a.id);
    else classic(a.id);
  }));
}
