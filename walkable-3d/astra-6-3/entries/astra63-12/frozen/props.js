import {zone,wornPile,PI,H,TAU,cos,sin,rand,sides,pose,mat,art,label,light,lamp,halo,contact,footprint,
        box,sheet,top,cutout,polygon,frame,orb,lathe,drum,disk,medallion,ring,rod,tube,cable} from './forge.js';
import {screw} from './cabinets.js';
const jet=mat(0x171725,'rubber'),shadow=mat(0x080919,'flat'),iron=mat(0x333341,'metal'),chrome=mat(0xd9d9df,'chrome'),
   gold=mat(0xf6b85a,'metal'),bronze=mat(0xac6842,'metal'),brass=mat(0xe4a458,'satin'),paper=mat(0xffedc0,'flat'),
   crimson=mat(0xd74746,'satin'),berry=mat(0x97283e,'satin'),navy=mat(0x1c2744,'shell'),mint=mat(0x397575,'shell'),
   lacquer=mat(0xa75940,'wood'),walnut=art('walnut','wood'),dark=mat(0x492d38,'wood'),aqua=light(0x65f4e0),
   butter=light(0xffdf95,1.17),vanilla=mat(0xfbe1bc,'shell'),plastic=mat(0xe7d5b5,'paint'),teal=mat(0x165966,'satin'),
   steel=art('metal','metal',0,0xc8bfd0),formica=art('formica','satin');
function softFooting(x,y,z,w,d,k=.66){contact(x,y+.0008,z,w,d,k)}
function token(x,y,z,num=1){
  const h=num*.0029;
  softFooting(x,y,z,.047,.047,.49);
  drum(x,y+h*.5,z,.014,h,gold,'y',16);
  if(num>1)for(let j=1;j<num;j++)drum(x,y+.0029*j,z,.0141,.0006,bronze,'y',12);
  ring(x,y+h+.0002,z,.0115,.0006,brass,'y',14,0,TAU,4);
  top(x,y+h+.0005,z,.006,.007,bronze);
}
function soda(x,y,z,tilt=.0){
  pose(x,y,z,tilt,()=>{
    softFooting(0,0,0,.196,.172,.56);
    drum(0,.087,0,.039,.174,vanilla,'y',28,.055);
    drum(0,.086,0,.046,.058,crimson,'y',28,.052);
    for(const h of [.035,.133,.142])drum(0,h,0,.0419+.092*h,.004,berry,'y',26);
    drum(0,.176,0,.06,.012,paper,'y',28);
    drum(0,.183,0,.051,.009,vanilla,'y',26);
    sheet(0,.085,.052,.071,.027,label(13,.19),5,2,.0012);
    tube([[.008,.183,0],[.033,.247,-.003],[.034,.256,-.007],[.065,.279,-.022]],.0041,crimson,9);
    drum(0,.003,0,.061,.006,dark,'y',26);
  });
}
function stool(x,z,col){
  pose(x,0,z,0,()=>{
    footprint(0,0,.323,.323,.071,.302);
    softFooting(0,0,0,.671,.674);
    lathe(0,0,0,[[.212,.008],[.215,.027],[.191,.041],[.132,.045],[.071,.065],[.048,.091],[.04,.118]],chrome,28);
    ring(0,.008,0,.208,.007,jet,'y');
    drum(0,.381,0,.034,.584,chrome,'y',22);
    drum(0,.168,0,.046,.102,iron,'y');
    ring(0,.29,0,.187,.013,chrome,'y',32);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      rod([0,.253,0],[.185*cos(a),.29,.185*sin(a)],.011,chrome,8);
    }
    lathe(0,.624,0,[[.038,-.019],[.057,.021],[.163,.048],[.212,.050],[.218,.075]],iron,28);
    drum(0,.702,0,.225,.039,chrome,'y',32);
    lathe(0,.719,0,[[.208,-.012],[.222,-.004],[.229,.019],[.217,.063],[.189,.078],[.144,.083],[.058,.081],[0,.079]],col,32);
    ring(0,.775,0,.218,.004,mat(0xe4a478,'satin'),'y',32,0,TAU,5);
    drum(0,.797,0,.017,.005,col,'y',16);
  });
}
function notepad(x,y,z,yaw){
  pose(x,y,z,yaw,()=>{
    softFooting(0,0,0,.325,.263);
    box(0,.007,0,.195,.014,.129,berry,.004);
    box(.002,.016,0,.188,.006,.122,paper);
    top(.002,.0194,0,.181,.112,label(12,.082));
    for(let j=0;j<7;j++)rod([-.094,.012,j*.015-.045],[-.083,.023,j*.015-.045],.002,iron,6);
    rod([.116,.004,-.068],[.122,.004,.063],.0044,brass,8);
    rod([.122,.004,.061],[.122,.004,.076],.0038,berry,7);
  });
}
function bin(x,z){
  footprint(x,z,.365,.366,.573,.282);
  lathe(x,0,z,[[.179,.018],[.197,.037],[.197,.49],[.211,.522],[.211,.553],[.193,.567]],iron,24);
  drum(x,.543,z,.192,.013,shadow,'y',24);
  ring(x,.564,z,.201,.009,chrome,'y',24);
  drum(x,.5,z,.201,.029,brass);
  for(let j=0;j<20;j++){
    const a=j*TAU/20;
    rod([x+.195*cos(a),.076,z+.195*sin(a)],[x+.195*cos(a),.469,z+.195*sin(a)],.006,jet,6);
  }
}
function ledge(){
  pose(-3.35,0,3.678,H,()=>{
    box(0,.97,.244,2.355,.117,.449,dark,.027);
    box(0,1.029,.244,2.357,.036,.455,walnut,.014);
    top(0,1.048,.244,2.337,.43,art('walnut','wood',0,0xffdfd2,[0,0,3,.63]),14,4,.024);
    box(0,1.018,.475,2.306,.017,.014,brass,.004);
    for(const s of sides){
      rod([s*.798,.548,.061],[s*.798,.928,.402],.024,iron);
      box(s*.798,.684,.082,.071,.454,.073,iron,.008);
      box(s*.798,.906,.241,.074,.049,.398,iron,.006);
    }
    soda(.708,1.049,.25,.03);
    token(.562,1.049,.327,2);token(.536,1.049,.295);
    notepad(-.511,1.049,.259,-.158);
    // Small square tabletop napkin dispenser.
    box(-.887,1.14,.241,.141,.181,.17,chrome,.026,2);
    box(-.887,1.138,.326,.126,.146,.012,jet,.005);
    box(-.887,1.128,.337,.111,.113,.016,paper,.006);
    box(-.887,1.171,.344,.104,.024,.013,vanilla,.004);
    softFooting(-.887,1.049,.238,.293,.262);
  });
  stool(-2.535,3.01,berry);stool(-2.535,4.33,mint);
  bin(-2.86,4.948);
}
function plant(){
  const x=3.008,z=4.887;
  pose(x,0,z,0,()=>{
    footprint(0,0,.352,.354,.484,.319);
    lathe(0,0,0,[[.13,.01],[.153,.031],[.167,.089],[.195,.441],[.221,.461],[.222,.511],[.196,.523]],mint,26);
    for(const y of [.155,.199,.47])ring(0,y,0,y>.409?.222:.171,.007,brass,'y',26);
    drum(0,.495,0,.195,.014,mat(0x39282d,'felt'));
    const leaves=[0x426d4e,0x34796e,0x437749,0x86a156,0x1d5551];
    for(let i=0;i<19;i++){
      const a=i*2.399,ht=.433+rand()*.686,bend=.15+rand()*.376;
      pose(.096*cos(a),.49,.096*sin(a),-a,()=>{
        const m=mat(leaves[i%5],'paint'),k=.043+rand()*.054;
        pose(0,0,0,H,()=>{
          const p=[[0,0],[k*.51,ht*.31],[k,ht*.59],[k*.78,ht*.78],[0,ht],[-k*.52,ht*.83],[-k,ht*.59],[-k*.53,ht*.31]];
          cutout(p,0,.003,m,m,mat(0x33654a,'flat'));
          rod([0,.04,.002],[0,ht*.926,.002],.0025,mat(0x88a060,'paint'),5);
        },bend);
      });
    }
  });
}
function clock(x,y,z){
  pose(x,y,z,0,()=>{
    disk(0,0,-.028,.256,.087,dark,40);
    disk(0,0,.012,.242,.028,vanilla,40);
    ring(0,0,.029,.232,.014,gold,'z',36);
    for(let j=0;j<12;j++)pose(0,0,.028,0,()=>{
      box(0,.191,0,j%3?.012:.02,j%3?.028:.039,.004,jet);
    },0,-TAU*j/12);
    rod([0,0,.037],[-.099,.074,.037],.012,navy);
    rod([0,0,.049],[.168,-.028,.049],.007,navy);
    rod([0,.025,.056],[.019,-.182,.056],.003,crimson,6);
    disk(0,0,.063,.016,.011,brass,16);
  });
}
function dome(x,y,z){
  pose(x,y,z,0,()=>{
    const len=3.18-y;
    drum(0,len-.024,0,.083,.047,iron,'y',16);
    drum(0,len*.5,0,.009,len,jet,'y',10);
    drum(0,.235,0,.053,.144,brass,'y',16);
    lathe(0,0,0,[[.202,.002],[.204,.021],[.179,.081],[.131,.141],[.088,.176],[.057,.183],[0,.186]],teal,28);
    drum(0,.004,0,.199,.016,butter,'y',28);
    ring(0,.003,0,.202,.008,brass,'y',27);
    orb(0,-.012,0,.055,.059,.055,butter,14,8);
    pose(0,-.036,.063,0,()=>halo(0,0,0,.804,.741,0xffc26b,.183));
    lamp(0,-.104,0,0xffc180,1.49,2.465);
  });
}
function plush(x,y,z,size,c,iris,style){
  const S=size;
  pose(x,y,z,rand()*.28-.14,()=>{
    const fleece=mat(c,'felt',.093),belly=mat(0xffe6ae,'felt',.167),eye=mat(0x151325,'gloss');
    softFooting(0,0,0,S*2.45,S*1.94);
    orb(0,S*.934,0,S,S*.97,S*.783,fleece,15,10);
    orb(0,S*.61,S*.49,S*.616,S*.564,S*.334,belly,14,8);
    for(const s of sides){
      orb(S*.432*s,S*.159,S*.534,S*.307,S*.148,S*.287,mat(iris,'felt'),10,7);
      pose(S*.806*s,S*.809,0,0,()=>{
        orb(0,0,0,S*.291,S*.571,S*.448,fleece,10,7);
      },0,s*.231);
      pose(S*.556*s,S*1.682,-S*.064,0,()=>{
        if(style===0){
          cutout([[-S*.361,0],[s*S*.315,S*.54],[S*.338,0]],0,S*.297,fleece);
        }else{
          orb(0,S*.21,0,S*.239,S*.525,S*.23,fleece,11,7);
          orb(0,S*.23,S*.169,S*.121,S*.331,S*.074,berry,10,6);
        }
      },0,-s*.226);
      orb(s*S*.365,S*1.181,S*.643,S*.371,S*.361,S*.165,paper,12,8);
      orb(s*S*.365,S*1.165,S*.799,S*.203,S*.211,S*.091,eye,11,7);
      orb((s*.365+.053)*S,S*1.224,S*.883,S*.049,S*.054,S*.02,vanilla,8,5);
    }
    orb(0,S*.92,S*.828,S*.126,S*.115,S*.139,mat(iris,'satin'),10,7);
  });
}
function prizes(){
  // Fluted timber alcove with two shallow, softly underlit display shelves.
  box(.675,1.969,-.982,1.277,1.56,.17,dark,.015);
  for(let i=0;i<20;i++)box(.097+i*.061,1.961,-.892,.048,1.49,.031,walnut,.004);
  for(const s of sides)box(.675+s*.618,1.946,-.815,.054,1.563,.362,dark,.009);
  for(const h of [1.215,1.787,2.37]){
    box(.675,h,-.786,1.253,.059,.409,walnut,.013);
    box(.675,h,-.576,1.26,.024,.027,brass,.005);
    box(.675,h-.029,-.647,1.121,.018,.023,butter,.006);
    lamp(.677,h-.053,-.631,0xffc977,.519,.758,[.419,0,0]);
  }
  for(let i=0;i<3;i++){
    plush(.305+i*.359,1.246,-.728,.147+i*.006,[0xd64e51,0x818ace,0x3b9994][i],0xffbb58,i===1?1:0);
    plush(.308+i*.358,1.817,-.712,.147+(1-i)*.011,[0xf58b42,0x4183ae,0xe898af][i],0xe65e43,i===0?0:1);
  }
  box(.675,2.556,-.784,1.065,.328,.092,navy,.031);
  sheet(.675,2.556,-.734,.982,.294,label(7,.774,'glass'));
  frame(.675,2.556,-.729,1.004,.308,.018,.006,brass);
}
function till(x,y,z){
  pose(x,y,z,.052,()=>{
    softFooting(0,0,0,.91,.699,.771);
    box(0,.072,0,.601,.141,.425,iron,.028,2);
    box(0,.128,0,.584,.021,.428,chrome,.006);
    box(0,.269,-.036,.539,.274,.324,plastic,.042,3);
    box(0,.392,-.058,.467,.071,.212,vanilla,.021);
    // Clerk keyboard on the sloped return, visible at the end of the desk.
    pose(0,.23,-.196,0,()=>{
      box(0,0,0,.47,.035,.167,navy,.009);
      for(let i=0;i<8;i++)for(let j=0;j<3;j++){
        box(-.185+i*.051,.026,-.052+j*.048,.043,.028,.036,(i===7?crimson:j===0?paper:plastic),.004);
      }
    },-.32);
    box(0,.267,.122,.452,.155,.031,iron,.013);
    sheet(0,.266,.139,.419,.131,label(12,.339,'ink'));
    disk(0,.065,.214,.019,.013,chrome,15);
    box(0,.065,.221,.002,.017,.003,jet);
    drum(.145,.436,-.051,.022,.192,iron,'y',14);
    box(.145,.539,-.045,.356,.126,.098,navy,.021,2);
    box(.145,.543,.006,.318,.087,.014,jet,.005);
    const digits=['1111110','1111110','1111110'];
    for(let j=0;j<3;j++){
      const xx=.123+j*.044;
      for(let k=0;k<7;k++){
        const lit=digits[j][k]==='1',X=xx+[0,.014,.014,0,-.014,-.014,0][k],Y=.544+[.029,.015,-.015,-.029,-.015,.015,0][k];
        box(X,Y,.0145,k%3?.004:.026,k%3?.024:.004,.002,lit?aqua:teal);
      }
    }
    box(.145,.517,.015,.005,.005,.002,aqua);
    sheet(.031,.546,.015,.064,.031,label(10,.835));
    box(-.136,.431,-.046,.148,.013,.033,jet,.004);
    box(-.136,.473,-.046,.116,.079,.001,paper);
  });
}
function tray(x,y,z){
  pose(x,y,z,.081,()=>{
    softFooting(0,0,0,.447,.304);
    box(0,.011,0,.366,.022,.212,brass,.01);
    box(0,.022,0,.34,.008,.184,berry,.003);
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      token(-.139+i*.038+rand()*.006,.026,-.051+j*.045+rand()*.007,1+Math.floor(rand()*6));
    }
    for(let s of sides)box(.173*s,.028,0,.012,.033,.196,gold,.004);
  });
}
function bell(x,y,z){
  softFooting(x,y,z,.174,.17);
  drum(x,y+.015,z,.073,.027,jet,'y',18);
  lathe(x,y+.024,z,[[.07,0],[.067,.018],[.059,.038],[.043,.052],[.027,.06],[.01,.064]],chrome,22);
  ring(x,y+.03,z,.07,.003,brass,'y',19);
  drum(x,y+.094,z,.005,.021,jet,'y',10);
  drum(x,y+.107,z,.019,.008,crimson,'y',16);
}
function desk(){
  pose(4.808,0,3.815,-H,()=>{
    footprint(0,0,2.746,.715,.927,.533);
    wornPile(-.226,.852,.838,.456);
    box(0,.488,0,2.706,.9,.678,teal,.026);
    for(let i=0;i<41;i++)box(-1.298+i*.0649,.509,.354,.043,.795,.046,i%2?mint:teal,.009);
    box(0,.084,0,2.717,.157,.711,iron,.019);
    for(const h of [.168,.854])box(0,h,.36,2.713,.025,.031,gold,.007);
    box(0,.919,0,2.829,.099,.797,dark,.036);
    box(0,.993,0,2.839,.089,.816,formica,.037,3);
    top(0,1.038,0,2.792,.759,art('formica','satin',0,0xffe5cd,[0,0,3.452,1]),27,10,.039);
    box(0,.98,.412,2.759,.018,.013,chrome,.005);
    box(0,.873,.393,2.705,.018,.019,butter,.006);
    disk(0,.513,.391,.316,.047,brass,44);
    medallion(0,.513,.416,.299,art('crest','satin',.292));
    ring(0,.513,.418,.298,.009,gold,'z',46);
    for(const s of sides){
      for(let j=0;j<3;j++){
        box(s*(.75+j*.057),.552-j*.058,.382,.782-j*.127,.014,.02,brass,.006);
      }
    }
    rod([-1.154,.207,.496],[1.154,.207,.496],.024,brass,12);
    for(const x of [-1.147,0,1.147])rod([x,.207,.311],[x,.207,.496],.019,brass,12);
    lamp(0,.802,.462,0xff9b5e,.708,1.344,[1.311,0,0]);
    till(-.838,1.04,-.061);
    tray(.053,1.04,.116);
    for(let j=0;j<4;j++)token(.309+j*.043,1.039,.181+rand()*.059,j===2?4:1);
    bell(-.375,1.04,.207);
    notepad(.846,1.039,.084,.227);
    box(1.118,1.121,-.095,.221,.174,.207,walnut,.016);
    for(let j=0;j<11;j++){
      box(1.117+(rand()-.5)*.012,1.214+j*.003,-.095,.183,.003,.164,j%2?paper:brass);
    }
    top(1.113,1.246,-.095,.159,.116,label(12,.091));
    for(const a of sides)dome(.968*a,2.183,.202);
    // Rate card, wall clock and a rack of soft prizes behind the teller.
    box(-.691,1.809,-.988,1.227,1.15,.153,dark,.014);
    box(-.691,1.809,-.914,1.174,1.124,.044,brass,.009);
    sheet(-.691,1.809,-.889,1.129,1.084,art('price','ink',.488),9,9);
    for(const a of sides)for(const b of sides)screw(-.691+a*.57,1.809+b*.545,-.887,.007);
    clock(-.673,2.649,-.974);
    prizes();
    lamp(0,2.681,-.314,0xffd39b,.937,2.387,[.82,0,0]);
  });
}
export function furnishings(){
  zone('stools',ledge);
  zone('palm',plant);
  zone('counter',desk);
}
