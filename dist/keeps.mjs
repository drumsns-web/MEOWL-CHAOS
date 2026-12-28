// Original game silhouettes, dimensions in local metres. See CASTLES.md.
// Storey widths are fractions of the footprint. Marks in order from the
// ground up: . plain, ^ triangular, M paired, ~ ogee, A large cross gable.
// The two strings describe the front/back and the sides independently.
import * as T from './vendor/three.module.min.js';
import {box,shape} from './village.mjs';
import {line,vec} from './tokyo.mjs';

const plaster=0xfff9eb,slate=0x34404a,soot=0x202227,grille=0x172029,
      cedar=0x533b2d,bronze=0x417967,gilt=0xf2b631,lacquer=0xb82919;
const design=(w,d,h,levels,front,side,extra={})=>({w,d,h,levels,front,side,...extra});
export const keeps={
 // The twelve surviving keeps.
 4:design(11,13,14.5,[1,.84,.67],'^^.','^^.',{asymmetric:true}),
 29:design(21,17,29.4,[1,.94,.8,.58,.53],'.A.^.','...^.',{skirt:soot,ratio:.61}),
 36:design(13,11,12.5,[1,.54],'A.','..',{tile:0x626260,skirt:cedar,ratio:.77,rail:cedar,step:[.57,.43]}),
 43:design(14,13,19,[1,.83,.49],'.A~','.^.',{rail:0x55302a,skirt:0x362820,ratio:.28,step:[.31,.4,.29]}),
 50:design(16,13,20.1,[1,.81,.59],'MA~','~^.',{rail:soot}),
 59:design(25,19,31.5,[1,.91,.82,.62,.47],'M~AM~','M^M~.',{tile:0x53616a,whiteRidge:true}),
 64:design(23,18,30,[1,.9,.73,.49],'.A^.','.^..',{skirt:0x302825,ratio:.69,rail:soot,step:[.25,.31,.22,.22]}),
 68:design(13,11,11,[1,.64],'~.','^.',{skirt:0x48392c,ratio:.31}),
 78:design(11,9.5,14.6,[1,.83,.65],'^~.','.^.',{base:14}),
 81:design(16,14,20,[1,.85,.63],'M^~','~^.',{skirt:0x48372a,ratio:.39}),
 83:design(11,11,15.7,[1,5/6,4/6],'M^~','.^.'),
 84:design(16,13,18.5,[1,.84,.62,.47],'.^A.','..^.',{rail:0x352925,step:[.23,.22,.3,.25]}),
 // Rebuilt, reconstructed and museum towers.
 3:design(14,12,16,[1,.8,.64],'.^.','.^.',{tile:0x49584d}),
 12:design(21,18,27,[1,.86,.73,.59,.46],'.^.^.','..^..',{tile:0x813832}),
 23:design(20,16.2,27.2,[1,.79,.55],'M^.','^~.',{rail:0x392a23,step:[.34,.38,.28]}),
 39:design(13,11,17,[1,.78,.59],'^~.','.A.',{rail:soot}),
 42:design(15,12,19,[1,.8,.48],'^A.','.~.',{rail:soot}),
 44:design(33,28,36,[1,.9,.78,.63,.47],'M^M~.','^M^~.',{tile:0x49776a,fish:gilt,step:[.23,.2,.2,.19,.18]}),
 45:design(16,14,19,[1,.84,.56],'.A.','^~.',{rail:soot}),
 47:design(16,13,21,[1,.8,.55],'M^~','^M.'),
 54:design(30,26,41.3,[1,.88,.72,.51,.42],'M^A~.','^M^~.',{tile:bronze,fish:gilt,rail:gilt,step:[.21,.21,.24,.17,.17]}),
 62:design(17,15,21,[1,.8,.58],'^A.','^~.'),
 70:design(23,17,27,[1,.88,.78,.52,.4],'~.A^.','.^.^.',{skirt:0x181719,ratio:.91,fish:gilt}),
 71:design(21,17,29,[1,.88,.76,.61,.48],'^M^~.','.^M~.',{iron:true,rail:soot}),
 73:design(19,16,26.6,[1,.88,.71,.57,.45],'.^.A.','..^..',{skirt:0x59392a,ratio:.64,rail:cedar}),
 74:design(15,12,21,[1,.78,.68,.75],'.^..','.^..',{skirt:0x463329,ratio:.3}),
 79:design(19,16,28,[1,.86,.74,.58,.46],'..^..','...^.',{rail:soot}),
 82:design(15,12,19.2,[1,.84,.7,.56],'M^.~','.^..'),
 90:design(14,12,18,[1,.82,.57],'.^.','^~.',{tile:0x3b5261}),
 91:design(20,19,33,[1,.86,.72,.58,.44],'.....','.....',{base:12}),
 92:design(27,22,29.5,[1,.79,.51],'MA~','M^~',{skirt:0x211e1e,ratio:.55,step:[.32,.39,.29],base:13}),
 105:design(13,10,16,[1,.83,.59],'.^.','^..'),
 122:design(14,11,17,[1,.82,.66],'^~.','.^.'),
 130:design(16,13,19,[1,.69,.52],'A^.','.^.',{tile:0x675440,rail:0x6f3729}),
 134:design(15,12,18,[1,.76,.51],'^A.','.^.',{tile:0x486357}),
 138:design(17,13,17,[1,.87,.46],'.A.','.^.',{skirt:cedar,ratio:.45}),
 141:design(15,13,21,[1,.84,.72,.57],'^M^.','.^~.',{rail:soot}),
 144:design(16,15,22,[1,.85,.69,.54],'.M~.','^^..'),
 148:design(13,11,15,[1,.85,.57],'A^.','.^.',{skirt:0x282728,ratio:.54,rail:soot}),
 149:design(14,12,18,[1,.79,.6],'.^.','^..',{tile:0x614637,rail:cedar}),
 158:design(17,14,18,[1,.81,.54],'.A.','^..',{skirt:0x693e2a,ratio:.42}),
 161:design(16,14,20,[1,.78,.57],'M~.','^A.'),
 164:design(10,9,11,[1,.63],'^.','..',{rail:soot,skirt:cedar,ratio:.25}),
 181:design(20,17,28,[1,.86,.68,.79],'.^~.','.^..',{skirt:0x483d33,ratio:.24}),
 185:design(19,16,27,[1,.88,.73,.58,.46],'.^M~.','..^..',{rail:lacquer}),
 191:design(16,13,23,[1,.86,.72,.6,.47],'.^.^.','..^..',{skirt:0x241f1a,ratio:.62})
};

// Accumulate roofs, shutters and stone courses by colour. These are transient
// surfaces: village.bake merges them with the towers into one render mesh.
function surfaces(g){
 const batches=new Map();
 function quad(c,a,b,d,e){
  let group=batches.get(c);
  if(!group)batches.set(c,group={xyz:[],idx:[]});
  const {xyz,idx}=group,k=xyz.length/3;
  xyz.push(...a,...b,...d,...e);
  idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 function finish(){
  for(const [c,{xyz,idx}] of batches){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setIndex(idx);geo.computeVertexNormals();
   shape(g,geo,c,0,0,0,1,1,1);
  }
 }
 return {quad,finish};
}
const signs=[-1,1];
// Walk the four faces counter-clockwise. +Z is the principal facade.
function facade(x,z,w,d,side){
 const sx=[1,0,-1,0][side],sz=[0,-1,0,1][side],r=(side%2?w:d)/2;
 return (u,y,out=0)=>[x+sx*u-sz*(r+out),y,z+sz*u+sx*(r+out)];
}
function strip(quad,pt,c,u,v,y,Y,out){
 quad(c,pt(u,y,out),pt(v,y,out),pt(v,Y,out),pt(u,Y,out));
}
function rod(g,c,a,b,w,d=w){line(g,c,vec(...a),vec(...b),w,d)}

// Each hip has its own arc at both the eaves and the ridge. The upper
// ring meets the next storey, including the outward flare at Kokura.
function hip(g,quad,x,z,edge,crown,w,d,W,D,tile,trim,low){
 const divisions=low?6:12,rise=crown-edge,lip=Math.min(.56,rise*.17);
 for(let side=0;side<4;side++){
  const ring=(t,k)=>{
   const a=[0,.47,1][k],b=[0,.31,1][k],u=w+(W-w)*a,v=d+(D-d)*a;
   return facade(x,z,u,v,side)(t*(side%2?v:u)/2,edge+rise*b+lip*(1-b)*t**4);
  };
  for(let i=0;i<divisions;i++){
   const t=2*i/divisions-1,U=2*(i+1)/divisions-1;
   const a=ring(t,0),b=ring(U,0);
   const down=(p,h)=>[p[0],p[1]-h,p[2]];
   quad(trim,down(a,.29),down(b,.29),down(b,.13),down(a,.13));
   quad(tile,down(a,.13),down(b,.13),b,a);
   for(let k=0;k<2;k++)
    quad(tile,ring(t,k),ring(U,k),ring(U,k+1),ring(t,k+1));
   if(!low&&i%2===1){
    for(let k=0;k<2;k++){
     const p=(u,j)=>{const v=ring(u,j);v[1]+=.037;return v};
     quad(trim,p(t,k),p(t+.008,k),p(t+.008,k+1),p(t,k+1));
    }
   }
  }
  for(let k=0;k<2;k++)rod(g,trim,ring(-1,k),ring(-1,k+1),.19);
  // Solid soffits instead of a floating line behind each lifted corner.
  const a=facade(x,z,w,d,side),L=(side%2?d:w)/2;
  for(let i=0;i<divisions;i++){
   const u=i*2/divisions-1,v=(i+1)*2/divisions-1;
   const p=t=>a(t*L,edge-.29+lip*t**4);
   quad(0x50463b,p(v),p(u),a(u*L*.63,edge-.33,-Math.min(3,L*.44)),a(v*L*.63,edge-.33,-Math.min(3,L*.44)));
  }
 }
 box(g,tile,x,crown-.1,z,W,.21,D);
}
function gable(g,quad,p,tile,trim,wall,kind,span,y,rise,out,low){
 const curved=kind==='~',steps=curved?(low?6:12):2;
 const w=span*(kind==='M'?.33:kind==='A'?.86:curved ? .48:.52);
 const h=Math.min(w*(curved ? .32:.43),rise*(kind==='A'?.62:.49));
 for(const c of kind==='M'?[-span*.238,span*.238]:[0]){
  const height=t=>y+h*(curved?(1-t*t)**3:1-Math.abs(t));
  const at=(t,l=0,depth=0)=>p(c+t*w/2,height(t)+l,out+depth);
  for(let i=0;i<steps;i++){
   const t=i*2/steps-1,v=(i+1)*2/steps-1;
   quad(wall,p(c+t*w/2,y-.23,out),p(c+v*w/2,y-.23,out),at(v),at(t));
   quad(tile,at(t,.18,.28),at(v,.18,.28),at(v,.18,-out-1.25),at(t,.18,-out-1.25));
   quad(trim,at(t,-.12,.28),at(v,-.12,.28),at(v,.18,.28),at(t,.18,.28));
  }
  if(w>3.8){
   const r=w*.083;
   strip(quad,p,grille,c-r,c+r,y,y+h*.46,out+.04);
   strip(quad,p,wall,c-.074,c+.074,y,y+h*.46,out+.06);
   if(!low)strip(quad,p,trim,c-w*.31,c+w*.31,y-.06,y+.044,out+.058);
  }
  if(!curved)rod(g,trim,at(0,.24,.36),at(0,.24,-out-1.32),.23);
 }
}
function cladding(g,quad,style,id,x,z,w,d,y,e,side,top,low){
 const p=facade(x,z,w,d,side),length=side%2?d:w,rise=e-y;
 const iron=style.iron&&side===2,skirt=iron||id===54&&top?soot:style.skirt;
 const tint=skirt||plaster,half=length*.5;
 if(skirt){
  const edge=y+rise*(iron||id===54?1:style.ratio);
  strip(quad,p,skirt,-half,half,y-.04,edge,.018);
  if(!low){
   const rows=Math.floor(length/.68);
   for(let j=1;j<rows;j++){
    const u=length*j/rows-half;
    strip(quad,p,iron?0x46525b:0x382e27,u,u+.046,y,edge,.034);
   }
  }
 }
 const n=Math.max(2,Math.min(8,Math.round(length/3.1)));
 for(let i=0;i<n;i++){
  const u=(i+.5)*length*.86/n-half*.86,r=Math.min(.74,length/n*.24);
  const lo=y+rise*(top ? .21 : .33),hi=y+rise*(top ? .86 : .76);
  strip(quad,p,grille,u-r,u+r,lo,hi,.06);
  if(!low||top){
   const color=id===54&&top?gilt:skirt?0x8a7b66:0xe3ddcc;
   for(const k of [-.48,0,.48])strip(quad,p,color,u+k*r-.046,u+k*r+.046,lo,hi,.078);
   strip(quad,p,tint,u-r-.12,u+r+.12,lo-.12,lo,.1);
  }
 }
 if(!low){
  for(let j=1;j<n;j++){
   const u=(j/n-.5)*length*.86;
   if(!top)strip(quad,p,grille,u-.111,u+.111,y+.39,y+.68,.089);
  }
  for(const s of signs){
   const u=s*(half-.35);
   strip(quad,p,skirt||0xc8bfa8,u-.11,u+.11,y+.1,e-.1,.056);
  }
 }
 // Narrow band of shadow below the projecting rafters.
 strip(quad,p,0x554b40,-half,half,e-.21,e,.04);
 if(top&&style.rail){
  const R=half+.99,c=style.rail;
  for(const h of [.5,1.06])rod(g,c,p(-R,y+h,.99),p(R,y+h,.99),.14);
  for(let j=0,n=low?6:12;j<n;j++)rod(g,c,p((2*j/n-1)*R,y,.99),p((2*j/n-1)*R,y+1.14,.99),.115);
 }
}
function finials(g,x,y,z,r,c,big){
 const s=big?1:.46;
 for(const t of signs){
  const u=x+t*r;
  rod(g,c,[u-.59*t*s,y+.31*s,z],[u+.26*t*s,y+.79*s,z],.66*s,.76*s);
  rod(g,c,[u+.22*t*s,y+.79*s,z],[u+.39*t*s,y+1.59*s,z],.48*s);
  rod(g,c,[u+.39*t*s,y+1.59*s,z],[u-.16*t*s,y+2.28*s,z],.34*s);
  if(big){
   box(g,c,u-.49*t,y+.71,z,1.11,.63,.83);
   for(const a of signs)rod(g,c,[u-.13*t,y+.89,z],[u+.28*t,y+1.25,z+a*.61],.21);
  }
 }
}
function masonry(quad,x,z,w,d,y,h,low){
 const courses=low?4:7,stone=[0x887f70,0x756f63,0x9d9685,0x787769,0x948e7e,0x6b695f];
 for(let s=0;s<4;s++){
  const n=Math.ceil((s%2?d:w)/(low?4.8:2.89));
  for(let j=0;j<courses;j++){
   const edge=(t,i)=>{
    const k=i/courses,f=1-.24*k;
    return facade(x,z,w*f,d*f,s)(t*(s%2?d:w)*f*.5,y+h*k,.047);
   };
   const seam=i=>Math.min(1,Math.max(-1,(i-(j%2)*.5)*2/n-1));
   for(let i=0;i<n+j%2;i++){
    const u=seam(i),v=seam(i+1);
    quad(stone[(i*19+j*7+s+(i*j)%5)%stone.length],edge(u,j),edge(v,j),edge(v,j+1),edge(u,j+1));
   }
  }
 }
}

export function drawKeep(g,low,id,x,z,base,aux){
 const main=keeps[id],q=aux||main,small=!!aux;
 const tile=q.tile??main?.tile??slate,trim=main?.whiteRidge?0xfff9e9:tile===bronze?0x86a596:0x696d70;
 const {quad,finish}=surfaces(g);
 if(!small)masonry(quad,x,z,q.w+12,q.d+12,2,base-2,low);
 let y=base;
 for(const [i,k] of q.levels.entries()){
  const top=i===q.levels.length-1,w=q.w*k,d=q.d*k,next=q.levels[i+1];
  const rise=q.h*(q.step?.[i]??1/q.levels.length),edge=y+rise*(top ? .57:.66),eave=Math.min(1.95,Math.max(.91,w*.123));
  const W=top?w*.63:q.w*next-.07,D=top ? .4:q.d*next-.07;
  box(g,plaster,x,(y+edge)/2-.04,z,w,edge-y+.08,d);
  if(top&&q.rail)box(g,soot,x,y+.09,z,w+2.22,.24,d+2.22);
  for(let s=0;s<4;s++){
   cladding(g,quad,q,id,x,z,w,d,y,edge,s,top,low);
   const code=(s%2?q.side:q.front)[i];
   if(code!=='.'&&(!q.asymmetric||s<2))
    gable(g,quad,facade(x,z,w,d,s),tile,main?.fish||trim,q.skirt&&q.ratio>.8?cedar:plaster,
     code,s%2?d:w,edge-.04,rise,eave+.12,low);
  }
  hip(g,quad,x,z,edge,y+rise,w+eave*2,d+eave*2,W,D,tile,trim,low||small);
  if(top&&!small){
   // Extend the ridge over the gable at each short end of the hip roof.
   for(const s of [1,3]){
    const p=facade(x,z,w*.94,D,s);
    const t=d*.214,b=edge+rise*.095;
    const f=(u,Y)=>p(u,Y,.17);
    quad(plaster,f(-t,b),f(t,b),f(.09,y+rise),f(-.09,y+rise));
    for(const k of signs){
     const back=(W-w*.94)/2,u=Math.min(0,k*t),v=Math.max(0,k*t);
     const Y=a=>a===0?y+rise:b;
     quad(tile,f(u,Y(u)),f(v,Y(v)),p(v,Y(v),back),p(u,Y(u),back));
     rod(g,tile,f(0,y+rise),f(t*k,b),.23);
    }
    strip(quad,p,grille,-t*.27,t*.27,b,b+.12*rise,.2);
   }
  }
  y+=rise;
  if(top){
   box(g,tile,x,y,z,(small?W:w*.94)+.42,.46,.61);
   if(main&&(!small||q.levels.length>1))finials(g,x,y,z,(small?W:w*.94)*.46,small?slate:q.fish??slate,!!q.fish&&!small);
  }
 }
 finish();
}
export function annex(style,size,count,h){
 const levels=Array.from({length:count},(_,i)=>1-.52*i/count);
 return {...style,rail:null,iron:false,step:null,w:size,d:size*.83,h,levels,
  front:count===3?'^~.':count===2?'^.':'.',side:count===3?'.^.':'..'};
}
function corridor(g,x,z,w,d,y,wall,tile){
 box(g,wall,x,y+1.85,z,w,3.7,d);
 box(g,tile,x,y+3.83,z,w+.83,.49,d+.83);
 const long=w>d,n=Math.floor((long?w:d)/3.25);
 for(let i=0;i<n;i++){
  const v=(i+.5)/n-.5;
  box(g,grille,x+(long?v*w:0),y+2.18,z+(long?0:v*d),long ? .56:w+.13,1.08,long?d+.14:.56);
 }
}
// Entrance turrets, bridges, connecting passages and castles with a palace.
export function enclosure(g,id,low,keep,wing,passage){
 const q=keeps[id],base=q.base||9,t=q.tile||slate;
 if(id===4||id===12){
  if(id===4){
   box(g,0x406f77,0,-.31,36,88,1.22,23);
   for(let i=-7;i<=7;i++){
    const h=2.6-.027*i*i;
    box(g,cedar,18,h,36+i*1.61,5,.35,1.78,0,0,.034*i);
    for(const s of signs){
     box(g,lacquer,18+s*2.34,h+.69,36+i*1.61,.18,1.52,.18);
     for(const k of [.43,1.29])box(g,lacquer,18+s*2.34,h+k,36+i*1.61,.19,.18,1.73,0,0,.034*i);
    }
   }
  }else{
   corridor(g,0,-20,48,5,2,plaster,t);
   keep(-24,-20,2,2,11,11);
  }
 }else if(id===64||id===68||id===83){
  const z=q.d*.5+4;
  box(g,0x867863,0,4,z,9,8,10);
  keep(0,z,8,1,8.45,5.5);
  box(g,cedar,0,9.66,z+3.56,3.43,3.36,.22);
  const {quad,finish}=surfaces(g);
  gable(g,quad,facade(0,z,8.45,7,0),slate,cedar,plaster,id===64?'A':'~',9,11.05,4.56,1.61,low);
  finish();
  for(let i=0;i<12;i++)box(g,0xa6a094,0,2.04+i*.26,z+14-i*.77,5.8,.45+i*.52,1.02);
 }else if(id===81||id===62||id===82||id===47||id===45||id===158||id===191){
  const s=id===82||id===45?1:-1;
  wing(s*21,0,10,2,11);
  passage(s*q.w*.44,0,s*21,0);
  if(id===81||id===62){
   for(const x of [-21,0])wing(x,-20,10,2,10);
   passage(-21,-20,0,-20);passage(-21,-20,-21,0);passage(0,-20,0,-6);
  }
  if(id===82){
   wing(0,-18,10,2,10);passage(0,-18,0,-4);
  }
 }else if(id===84){
  keep(-18,11,2,1,21,9);
  keep(-17,-7,2,1,17,8);
  corridor(g,-25,2,5,12,2,plaster,t);
 }else if(id===70){
  // Slanting section on the lower west face.
  const off=vec(-10.5,0,1.65);
  const c=g.children.length;
  box(g,soot,0,11.06,0,6.23,4.14,14);
  box(g,t,0,13.3,0,7,.54,15);
  for(let j=-2;j<=2;j++)box(g,gilt,-3.14,11.71,2.61*j,.1,1.22,.42);
  for(const p of g.children.slice(c)){
   p.position.applyAxisAngle(vec(0,1,0),-.31).add(off);
   p.rotateY(-.31);
  }
 }else if(id===78||id===91){
  for(const x of [-24,24])keep(x,17,2,2,9,9);
  corridor(g,0,17,42,3,2,plaster,t);
 }
}

// The six connected halls recede toward the NW. Courtyard, gate and
// garden are compressed into the footprint reserved in the flight map.
export function nijo(g,low){
 const {quad,finish}=surfaces(g);
 const timber=0x674837,roof=0x3d484c;
 box(g,0xb2a284,0,3.13,1,72,.23,72);
 const halls=[[20,13,24,17,10],[6,9,10,14,7.1],[-7,1,21,17,10.8],
  [-8,-11,9,10,6.2],[-15,-18,18,12,8.8],[-26,-26,15,12,8.2]];
 for(const [x,z,w,d,h] of halls){
  const e=3.18+h*.52;
  box(g,timber,x,3.69,z,w+1,.97,d+1);
  box(g,0xe2d9bf,x,(e+4)/2,z,w,e-4,d);
  for(let s=0;s<4;s++){
   const p=facade(x,z,w,d,s),length=s%2?d:w;
   const n=Math.round(length/2.42);
   for(let i=0;i<n;i++){
    const a=i*length/n-length/2,b=a+length/n;
    strip(quad,p,timber,a,a+.18,4,e,.075);
    strip(quad,p,0x453b33,a+.22,b-.08,4.3,e-.66,.06);
    if(!low)for(let j=1;j<6;j++)
     strip(quad,p,0x8b745d,a+j*(b-a)/6,a+j*(b-a)/6+.06,4.3,e-.66,.079);
   }
   strip(quad,p,timber,-length/2,length/2,e-.37,e,.06);
  }
  hip(g,quad,x,z,e,3.18+h,w+4,d+4,w*.53,.48,roof,0x747e81,low);
 }
 const gate=(z,h,w)=>{
  for(const s of signs)for(const v of signs){
   box(g,soot,3.15*s+20,h*.5+3,z+v*1.74,.58,h,.58);
   for(const y of [4.12,h+2.22])box(g,gilt,3.15*s+20,y,z+v*1.74,.64,.26,.64);
  }
  box(g,soot,20,3+h,z,w,.89,5);
  box(g,gilt,20,h+3.3,z,w+.16,.16,5.16);
  for(let i=-5;i<=5;i++)box(g,gilt,20+i*.68,2.92+h,z+2.54,.33,.4,.19);
  gable(g,quad,facade(20,z,w,5,0),soot,gilt,timber,'~',w*2,3+h+.38,5,1.1,low);
  hip(g,quad,20,z,h+3.5,h+5.21,w+2.6,7,w*.58,.46,roof,0x987236,low);
 };
 gate(23,4.8,9.5);gate(34,4.5,8.12);
 for(const [x,w] of [[-6,44],[30.25,11.5]])corridor(g,x,34,w,1.56,3,plaster,roof);
 const pond=new T.CylinderGeometry(1,1,.16,18);
 shape(g,pond,0x3c706d,-16,3.31,20,14.36,1,8.41);
 for(const [x,z,r] of [[-16,20,2.25],[-7,19,1.7],[-26,15,2.2]]){
  shape(g,pond,0x6b8040,x,3.51,z,r,4,r*.7);
  box(g,timber,x,4.27,z,.32,2.55,.32);
  for(let j=0;j<3;j++)shape(g,pond,0x3d653a,x+Math.cos(j*4)*.75,4.97+j*.8,z,1.85-.37*j,5.39,1.67-.35*j);
 }
 finish();
}

// Shuri's main hall represents the completed historical silhouette.
// The striped ceremonial forecourt and gate face the same axis.
export function shuri(g,low){
 const scarlet=0xbf3021,tile=0xbc5533,trim=0xeea34d,cream=0xf6e1bf;
 const {quad,finish}=surfaces(g);
 for(let i=-9;i<=9;i++)box(g,i%2?0xb77262:0xe9cfb0,i*2.34,3.12,29,2.34,.14,35.8);
 box(g,0xb54939,0,3.21,29,2.32,.11,35.6);
 for(const [y,w,d,h] of [[3,31,17,8.55],[11.55,24,13.4,7.45]]){
  const edge=y+h*.62;
  box(g,scarlet,0,(y+edge)/2,0,w,edge-y,d);
  for(const s of signs){
   for(let j=-5;j<=5;j++){
    const x=j*w*.087;
    box(g,0x60271d,x,y+2.1,s*(d/2+.03),w*.07,3.42,.19);
    for(const k of signs)box(g,scarlet,x+w*.04*k,y+2.33,s*(d/2+.29),.32,4.62,.46);
    if(!low)for(let k=-2;k<=2;k++)box(g,trim,x+k*.29,y+2.07,s*(d/2+.16),.076,3.46,.097);
   }
   box(g,cream,0,edge-.49,s*(d/2+.34),w+.09,.26,.2);
  }
  hip(g,quad,0,0,edge,y+h,w+4.5,d+4.5,y===3?23.7:16,y===3?13.1:.54,tile,trim,low);
  gable(g,quad,facade(0,0,w,d,0),tile,trim,scarlet,'~',w,edge,h,2.56,low);
 }
 for(const s of signs){
  rod(g,trim,[7*s,19,0],[9*s,20.25,0],.58);
  box(g,trim,s*9.15,20.21,0,.78,.75,.91);
  corridor(g,25*s,15,8,40,3,cream,tile);
  for(let i=0;i<9;i++)box(g,scarlet,21*s,4.91,-4+i*4.5,.4,3.8,.4);
 }
 for(let i=0;i<5;i++)box(g,0xbab1a5,0,3.21+i*.23,14.5-i*.83,11,.35+.46*i,.98);
 for(const x of [-5,-2,2,5])box(g,scarlet,x,6.2,42,.64,6,.64);
 box(g,scarlet,0,8.73,42,12.72,.9,1.12);
 hip(g,quad,0,42,9.17,11,14,6,8,.37,tile,trim,low);
 box(g,scarlet,0,11,42,8.3,1.85,1.34);
 box(g,0x49342c,0,10.92,42.78,3.46,1.16,.16);
 hip(g,quad,0,42,11.94,13.54,11,4.8,6,.36,tile,trim,low);
 finish();
}
