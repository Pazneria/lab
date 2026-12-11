import {zone,PI,H,TAU,cos,sin,rand,sides,pose,mat,art,label,light,lamp,halo,glass,footprint,
        box,sheet,top,cutout,frame,orb,lathe,drum,disk,medallion,ring,rod,tube,cable} from './forge.js';
const iron=mat(0x252436,'metal'),shadow=mat(0x101022,'flat'),inox=mat(0xc3c6d4,'metal'),chrome=mat(0xcfcbdc,'chrome'),
      walnut=art('walnut','wood'),wood=mat(0x955441,'wood'),dark=mat(0x4d3038,'wood'),gold=mat(0xe6a753,'metal'),
      brass=mat(0xcf8b51,'satin'),wine=mat(0x93344e,'satin'),teal=mat(0x14616c,'satin'),navy=mat(0x20213b,'satin'),
      cream=mat(0xf6dfb9,'paint'),wall=0x65526a,ice=light(0x75e7ee,1.05),peach=light(0xff9661,1.09),vanilla=light(0xffdf9e,1.13);
const width=6.7,depth=10.18,height=3.18,mid=.19;
function carpet(){
  // Matching texture coordinates continue through the change in plan.
  top(0,0,mid,width,depth,art('carpet','felt',.102,0xffffff,[0,0,width/1.82,depth/1.82]),118,178);
  top(4.65,0,3.815,2.60,2.93,art('carpet','felt',.102,0xffffff,[width/1.82,0,2.6/1.82,2.93/1.82]),49,53);
  // Woven inlay around the feature. Broken thread bands, not a light source.
  const tan=mat(0xac754e,'felt'),aqua=mat(0x358587,'felt'),faded=mat(0x864b69,'felt');
  ring(0,.001,-2.61,1.39,.009,aqua,'y',92,0,TAU,5);
  ring(0,.001,-2.61,1.52,.011,tan,'y',100,0,TAU,5);
  ring(0,.001,-2.61,1.559,.005,faded,'y',100,0,TAU,5);
  for(let j=0;j<24;j++){
    const a=j*TAU/24;
    ring(0,.001,-2.61,1.448,.006,j%2?aqua:faded,'y',5,a+.046,a+.209,5);
    pose(1.45*cos(a),.004,-2.61+1.45*sin(a),-a,()=>{
      top(0,0,0,.046,.046,j%3?tan:aqua);
    },0,0);
  }
}
// Local +z always faces into the arcade.
function lower(w,h=.845){
  sheet(0,h*.5,.018,w,h,art('walnut','wood',0,0xd5bdc1,[0,0,w/.83,h/.92]),Math.ceil(w*10),8);
  const count=Math.max(2,Math.round(w/.588));
  for(let i=0;i<=count;i++)box(-w*.5+w*i/count,h*.53,.04,.044,h*.86,.042,dark,.005);
  box(0,.088,.052,w,.174,.082,iron,.009);
  box(0,.168,.072,w,.015,.054,brass,.004);
  box(0,h-.059,.042,w,.063,.054,dark);
  box(0,h,.056,w,.065,.097,wood,.009);
  box(0,h+.022,.102,w,.008,.012,gold);
}
function wallRun(w,tint=wall,h=.845){
  sheet(0,height*.5,0,w,height,art('paint','flat',0,tint,[0,0,w/1.3,height/1.3]),Math.ceil(w*8),32);
  lower(w,h);
  box(0,2.945,.062,w,.269,.149,navy,.018);
  box(0,2.815,.106,w,.041,.146,dark,.007);
  box(0,2.798,.156,w,.009,.041,brass);
}
function pilaster(x,h=2.857,depth=.123){
  box(x,h*.5,.066,.182,h,depth,walnut,.009);
  for(const s of sides)box(x+s*.074,h*.48,.068+depth*.5,.012,h*.91,.014,brass);
  for(const y of [.144,.895,h-.112])box(x,y,.072,.222,.067,depth+.032,dark,.009);
  box(x,.084,.077,.233,.145,depth+.046,iron,.012);
}
function poster(i,x,y,w,h,z=.052){
  box(x,y,z-.009,w+.071,h+.071,.071,dark,.016);
  box(x,y,z+.025,w+.034,h+.035,.018,cream,.007);
  sheet(x,y,z+.036,w,h,art('poster'+i,'ink',.193),6,9);
  frame(x,y,z+.036,w+.061,h+.061,.009,.007,gold,2);
}
function sconce(x,y,z=.142){
  box(x,y,z-.065,.213,.564,.097,iron,.028);
  box(x,y,z,.147,.494,.056,brass,.015);
  lathe(x,y,z+.065,[[0,-.231],[.077,-.202],[.078,.202],[0,.231]],light(0xffc582,1.158),18);
  for(const s of sides){
    drum(x,y+s*.201,z+.063,.086,.043,gold,'y',16);
    drum(x,y+s*.241,z+.063,.069,.045,iron,'y',16);
    rod([x+s*.054,y-.192,z+.124],[x+s*.054,y+.192,z+.124],.005,brass);
  }
  halo(x,y,z+.163,.799,1.16,0xff9851,.22);
  lamp(x,y,z+.179,0xffad68,1.42,2.172,[0,.187,0]);
}
function bankWall(s){
  const strip=s<0?light(0x66cdfb,1.03):light(0xff8660,1.08);
  const hue=s<0?0x5ea8ff:0xff6c58;
  // Decorative acoustical slats and recessed lighting conceal the service gap.
  box(0,1.258,.225,2.763,2.51,.425,shadow,.036);
  for(let j=0;j<32;j++){
    const x=-1.307+j*.0844;
    box(x,1.311,.441,.053,2.281,.061,j%3===0?dark:walnut,.006);
  }
  for(const k of sides){
    box(k*1.349,1.223,.233,.074,2.426,.461,dark,.008);
    box(k*1.344,1.443,.47,.017,1.817,.02,strip,.005);
  }
  box(0,2.504,.29,2.868,.136,.629,navy,.031);
  box(0,2.487,.603,2.79,.031,.022,brass,.006);
  box(0,2.431,.589,2.716,.019,.029,strip,.008);
  box(0,.091,.281,2.774,.173,.478,iron,.014);
  lamp(0,2.395,.629,hue,.97,1.949,[1.126,0,0]);
  // Twin inlaid chevron rails on the front of the valance
  for(let j=-6;j<=6;j++){
    const x=j*.193;
    tube([[x-.057,2.358,.493],[x,2.297,.493],[x+.057,2.358,.493]],.009,j%2?brass:strip,6);
  }
  halo(0,2.409,.623,3.426,.512,hue,.126);
  for(const a of sides)lamp(1.383*a,1.376,.353,hue,.57,1.397,[0,.53,0]);
}
function walls(){
  pose(0,0,-4.9,0,()=>{
    wallRun(width,0x433456,.509);
    box(0,1.68,.051,6.482,2.28,.083,dark,.018);
    sheet(0,1.675,.096,6.36,2.187,art('mural','flat',.223),66,27);
    for(const s of sides){
      box(0,1.675+s*1.108,.095,6.424,.029,.041,brass,.006);
      box(s*3.196,1.675,.095,.027,2.202,.041,brass,.006);
      pilaster(s*3.256);
      box(s*1.831,2.785,.13,2.472,.019,.073,peach,.008);
      lamp(s*1.836,2.726,.232,0xff8859,.823,1.871,[1.153,0,0]);
      lamp(s*1.65,.504,.272,0x27cee8,.563,1.535,[1.31,0,0]);
    }
    box(0,.529,.143,6.349,.071,.173,dark,.01);
    box(0,.487,.202,6.324,.014,.022,ice,.005);
  });
  pose(-3.35,0,mid,H,()=>wallRun(depth));
  pose(3.35,0,-1.275,-H,()=>wallRun(7.25,0x534560));
  for(const s of sides){
    const yaw=s<0?H:-H;
    pose(s*3.35,0,.671,yaw,()=>bankWall(s));
    pose(s*3.35,0,-2.79,yaw,()=>{
      pilaster(0,2.88,.174);
      sconce(0,1.879,.224);
      for(let a of sides){
        const x=a*.948;
        poster(s<0?(a===1?1:0):(a===1?3:4),x,1.806,.836,1.179,.084);
        box(x,1.063,.025,1.105,.017,.02,brass);
        for(let k=0;k<3;k++)disk(x+(k-1)*.051,1.128,.037,k===1?.012:.007,.011,k===1?gold:brass,12);
      }
      for(const u of sides)pilaster(1.882*u);
      lamp(0,2.516,.865,s<0?0x83abf4:0xfe956b,.662,2.321,[1.465,0,0]);
      box(0,2.783,.169,3.663,.018,.024,s===1?peach:ice,.006);
    });
  }
  // Left-hand high ledge and the two wall returns of the open booth.
  pose(-3.35,0,3.677,H,()=>{
    for(const a of sides)pilaster(1.311*a);
    poster(2,0,1.869,.81,1.143,.056);
    for(const a of sides)sconce(.877*a,1.949);
    lamp(0,2.642,.468,0xffd7aa,.568,1.83);
  });
  pose(4.65,0,2.35,0,()=>wallRun(2.6,0x9a5960));
  pose(4.65,0,5.28,PI,()=>wallRun(2.6,0x9a5960));
  pose(5.95,0,3.815,-H,()=>wallRun(2.93,0xa76555));
  pose(3.35,0,3.815,-H,()=>{
    box(0,2.823,0,2.961,.721,.315,walnut,.025);
    for(const s of sides){
      box(s*1.423,1.299,0,.143,2.601,.348,dark,.024);
      box(s*1.414,1.28,.171,.036,2.46,.029,brass,.009);
      box(s*1.423,2.492,0,.226,.14,.447,wood,.011);
    }
    box(0,2.528,.02,2.85,.128,.391,dark,.012);
    box(0,2.681,.18,2.453,.529,.142,brass,.063,3);
    box(0,2.681,.224,2.43,.484,.072,navy,.034,2);
    sheet(0,2.681,.262,2.369,.451,art('tokens','glass',1.172),22,9,.003,.05);
    box(0,2.473,.204,2.33,.013,.065,peach,.005);
    halo(0,2.667,.286,3.482,1.048,0xff8551,.09);
    lamp(0,2.704,.376,0xff8b54,1.04,2.27,[.956,0,0]);
  });
}
function ceiling(){
  const tile=art('felt','flat',0,0x594e66,[0,0,11,17]);
  pose(0,3.18,.19,0,()=>sheet(0,0,0,6.7,10.18,tile,72,99),H);
  pose(4.65,3.18,3.815,0,()=>sheet(0,0,0,2.6,2.93,art('felt','flat',0,0x855e5a,[0,0,4,5]),27,28),H);
  for(const x of [-2.24,2.24]){
    const c=x<0?0x5daadb:0xff8459;
    box(x,3.076,.19,.229,.202,10.18,navy,.022);
    box(x,2.976,.19,.126,.026,10.18,iron,.008);
    for(let j=0;j<5;j++){
      const z=-3.883+j*2.036;
      box(x,2.965,z,.035,.025,1.888,x<0?ice:peach,.009);
      pose(x,2.947,z,0,()=>halo(0,0,0,.43,2.502,c,.118),H);
    }
    lamp(x,2.87,.161,c,.758,3.88,[0,0,4.752]);
    lamp(x+(x>0?.26:-.26),2.993,.161,c,.61,.924,[0,0,4.69]);
  }
  // Low-profile duct grilles; dark baffles behind the slots.
  for(const z of [-4.32,2.025,4.731]){
    box(0,3.144,z,4.357,.071,.096,navy,.009);
    for(const s of sides)box(2.881*s,3.14,z,1.175,.07,.096,navy,.009);
  }
  for(const z of [-2.353,3.929]){
    box(0,3.157,z,.814,.041,.446,iron,.009);
    box(0,3.13,z,.75,.024,.385,shadow);
    for(let i=0;i<10;i++)box(0,3.101,z-.164+i*.036,.72,.039,.014,inox);
  }
  for(const s of sides)for(const z of [-3.61,-1.41,.79,2.99]){
    const x=s*.94;
    drum(x,3.153,z,.148,.052,iron,'y',24);
    drum(x,3.122,z,.126,.023,gold,'y',24);
    drum(x,3.108,z,.11,.015,shadow,'y',24);
    drum(x,3.098,z,.096,.012,vanilla,'y',24);
    pose(x,3.089,z,0,()=>halo(0,0,0,.799,.799,0xffc276,.18),H);
    lamp(x,2.996,z,0xffd0a1,1.23,5.01);
  }
  lamp(0,2.095,.491,0xffcfab,.56,4.759,[0,0,2.561]);
  lamp(0,1.815,-3.574,0x64c8ed,.44,3.336);
  lamp(0,1.867,4.838,0x738ef8,.675,3.785,[1.933,0,0]);
}
function outside(){
  // Closed street-facing windows with a layered, non-traversable night backdrop.
  pose(0,1.693,8.719,PI,()=>sheet(0,0,0,15.04,6.69,art('street','flat',.954),8,4));
  for(const s of sides)pose(s*7.519,1.693,7,s===1?-H:H,()=>{
    sheet(0,0,0,3.51,6.69,art('street','flat',.734,0xb6aed7,[s<0?.714:0,0,.25,1]));
  });
  box(0,5.111,7,15.12,.25,3.627,mat(0x13132c,'flat',.813));
  top(0,-.077,7,15.12,3.62,art('paint','ink',.151,0x353350,[0,0,9,3]),35,12);
  for(let i=-5;i<=5;i++)box(i*1.116,-.024,5.997,1.108,.081,1.434,mat(0x505777,'satin'),.01);
  box(0,-.031,6.717,12.31,.087,.126,mat(0x686a83,'satin'),.009);
  for(const s of sides){
    const x=s*2.462,z=6.53;
    drum(x,.169,z,.11,.434,iron);
    drum(x,1.234,z,.041,2.524,iron);
    for(const h of [.374,2.24,2.416])drum(x,h,z,.068,.046,gold);
    rod([x,2.267,z],[x+s*.34,2.557,z],.021,iron);
    rod([x,2.467,z],[x+s*.448,2.467,z],.028,iron);
    drum(x+s*.421,2.412,z,.207,.152,iron,'y',20,.054);
    drum(x+s*.421,2.316,z,.153,.061,vanilla);
    lamp(x+s*.422,2.275,z,0xf7945c,1.36,3);
    pose(x+s*.421,2.279,z,PI,()=>halo(0,0,0,1.65,1.31,0xff9b53,.214));
    // Iron guard and wet street studs.
    for(let j=0;j<6;j++){
      const xx=s*(.8+j*.662);
      drum(xx,.304,6.698,.024,.691,iron,'y',10);
      orb(xx,.659,6.698,.04,.047,.04,iron,10,6);
    }
    for(const yy of [.21,.569])rod([s*.8,yy,6.698],[s*4.109,yy,6.698],.021,iron);
  }
}
function storefront(){
  outside();
  pose(0,0,5.28,PI,()=>{
    box(0,2.856,0,width,.65,.193,dark,.011);
    box(0,2.919,.103,width,.253,.023,walnut);
    box(0,2.735,.1,width,.044,.051,brass,.008);
    box(0,2.519,0,width,.119,.194,iron,.012);
    box(0,2.503,.098,width,.014,.02,gold);
    const frameM=mat(0x344158,'metal');
    for(const s of sides){
      box(s*3.214,1.274,0,.282,2.548,.224,walnut,.019);
      box(s*.638,1.254,.01,.113,2.508,.177,iron,.01);
      box(s*.588,1.23,.028,.041,2.442,.13,gold,.007);
      box(s*.547,1.228,.043,.052,2.447,.097,frameM,.005);
      box(s*1.888,.264,0,2.39,.53,.189,dark);
      box(s*1.888,.498,.054,2.432,.083,.271,walnut,.012);
      box(s*1.888,.54,.048,2.401,.034,.192,gold,.006);
      box(s*1.888,1.507,.011,.057,1.923,.109,frameM,.005);
      for(const y of [1.146,2.187]){
        box(s*1.892,y,.016,2.398,.044,.119,frameM,.004);
        box(s*1.892,y-.018,.077,2.393,.006,.007,brass);
      }
      glass(s*1.882,1.502,-.008,2.406,1.946);
      lamp(s*1.779,.683,.217,0x5ca8f9,.603,1.821,[.686,0,0]);
      for(let j=-4;j<=4;j++)box(1.879*s+j*.244,.256,.099,.024,.395,.019,wood);
    }
    box(0,.123,.047,1.083,.246,.093,frameM,.009);
    sheet(0,.124,.096,.976,.164,art('metal','metal',0,0x9493a9));
    box(0,2.38,.051,1.097,.152,.093,frameM,.007);
    box(0,.954,.056,1.108,.142,.08,frameM,.004);
    glass(0,1.286,.022,1.055,2.103);
    // Latch, offset handle and door closer.
    for(const x of [-.431,.431])rod([x,.954,.096],[x,.954,.203],.024,chrome);
    box(0,.954,.201,.93,.059,.048,chrome,.017);
    sheet(0,.954,.226,.145,.048,label(5,.36));
    for(const y of [.282,1.226,2.111])drum(-.563,y,.106,.016,.114,chrome,'y',12);
    box(-.31,2.372,.121,.334,.087,.091,iron,.014);
    rod([-.261,2.408,.163],[.012,2.464,.207],.012,inox);
    rod([.012,2.464,.207],[-.197,2.492,.132],.012,iron);
    for(const a of sides)disk(a*.196,1.568,.036,.014,.011,gold,14);
    box(0,1.566,.041,.389,.149,.022,iron,.009);
    sheet(0,1.566,.054,.371,.139,label(6,.34));
    box(0,2.72,.126,.544,.224,.103,cream,.016);
    sheet(0,2.723,.183,.512,.192,label(3,1.17));
    halo(0,2.714,.188,1.12,.634,0x57ffd1,.12);
    lamp(0,2.685,.229,0x67efb0,.48,1.23);
    // Open sign suspended from its chain.
    pose(-1.293,1.784,.139,0,()=>{
      for(const s of sides)rod([s*.284,.125,0],[s*.388,.706,-.08],.006,iron,7);
      box(0,0,0,.853,.339,.049,navy,.023,2);
      frame(0,0,.024,.814,.309,.057,.009,light(0xff5558,1.16));
      sheet(0,0,.028,.757,.279,label(4,1.18,'glass'));
      halo(0,0,.06,1.57,.822,0xff4057,.165);
      lamp(0,0,.161,0xff4e61,.702,1.632);
    });
    // Enamel medallion on the opposite window.
    disk(1.314,1.692,.042,.334,.041,brass,44);
    medallion(1.314,1.692,.065,.318,art('crest','satin',.366));
    box(1.314,1.337,.043,.789,.122,.045,dark,.012);
    sheet(1.314,1.337,.068,.759,.109,label(11,.478));
    box(0,.006,.736,2.024,.014,.809,iron,.006);
    top(0,.014,.736,1.986,.775,art('mat','felt',.137),26,11,.025);
    for(let j=0;j<2;j++)box(0,.005,.109+j*.036,1.168,.014,.027,inox,.004);
  });
}
export function architecture(){
  zone('floor',carpet);
  zone('walls',walls);
  zone('ceiling',ceiling);
  zone('street',storefront);
}
