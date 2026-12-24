import * as T from './vendor/three.module.min.js';
import {box,shape} from './village.mjs';

// Survey centres and bearings in local metres from GSI vector tiles.
// Detail is procedural. No remotely hosted model or extra textures.
export const tokyoSites=[
 // id, title, latitude, longitude, extra search terms, height, radius, preview [dx,dz,y]
 [301,'東京スカイツリー',35.71006,139.8107,'墨田区 押上 SKYTREE 東京ソラマチ',634,49,[288,857,333]],
 [302,'東京タワー',35.65859,139.74548,'港区 芝公園 TOKYO TOWER',333,64,[280,363,185]],
 [303,'六本木ヒルズ森タワー',35.66039,139.7292,'港区 六本木ヒルズ 森ビル ROPPONGI HILLS',238,65,[-134,348,148]],
 [304,'モード学園コクーンタワー',35.69159,139.69696,'新宿区 西新宿 COCOON',204,38,[251,211,140]],
 [305,'東京駅丸の内駅舎',35.68117,139.7655,'千代田区 赤レンガ 丸の内駅舎 TOKYO STATION',46.1,182,[-156,-40,175]],
 [306,'東京ドーム',35.70558,139.752,'文京区 後楽園 水道橋 TOKYO DOME',56.19,135,[-212,297,90]],
 [307,'渋谷スクランブル交差点',35.65949,139.70056,'渋谷区 ハチ公前 駅前 QFRONT センター街 スクランブル交差点 SHIBUYA',54,83,[99,62,77]],
 [308,'SHIBUYA109',35.65944,139.699028,'渋谷区 渋谷109 渋谷１０９ 道玄坂 マルキュー',51,48,[144,-6,47]],
 [309,'渋谷スクランブルスクエア',35.65846,139.70234,'渋谷区 渋谷駅 SHIBUYA SKY 渋谷スカイ',229.7,67,[-338,105,154]],
 [227,'東京都庁第一本庁舎',35.68952,139.69169,'新宿区 西新宿 都庁 都民広場 東京都庁舎',243.4,192,[358,80,222]]
];
const pi=Math.PI,tau=2*pi,white=0xf4f5f2,silver=0xc6d1d5,steel=0x8393a1,slate=0x405061,navy=0x293847,glass=0x466678,red=0xf04a1e;
const vec=(...a)=>new T.Vector3(...a),up=vec(0,1,0);
const polar=(a,r,y)=>vec(Math.sin(a)*r,y,Math.cos(a)*r);
const cylGeo=new Map();
export {barrel,line,turn,face,vec,bands};
function barrel(g,c,x,z,y,b,h,t=b,n=32){
 const ratio=t/b,key=n+'|'+ratio;
 if(!cylGeo.has(key))cylGeo.set(key,new T.CylinderGeometry(ratio,1,1,n));
 return shape(g,cylGeo.get(key),c,x,y+h*.5,z,b,h,b);
}
function line(g,c,a,b,w,d=w){
 const dir=b.clone().sub(a),mid=b.clone().lerp(a,.5);
 box(g,c,mid.x,mid.y,mid.z,w,dir.length()+w*.12,d).quaternion.setFromUnitVectors(up,dir.normalize());
}
function turn(g,yaw,from=0){
 for(let i=from;i<g.children.length;i++){
  const o=g.children[i];o.position.applyAxisAngle(up,yaw);o.rotateOnWorldAxis(up,yaw);
 }
}
function bands(g,x,z,rows,n){
 for(let i=1;i<rows.length;i++){
  const [lo,r]=rows[i-1],[hi,s,c]=rows[i];
  barrel(g,c,x,z,lo,r,hi-lo,s,n);
 }
}
function face(g,c,x,z,bot,top,w,d,pitch=4){
 box(g,c,x,(top+bot)/2,z,w,top-bot,d);
 for(let i=bot+pitch;i<top-.15;i+=pitch)box(g,silver,x,i,z,w+.22,.53,d+.22);
}
function skyTree(g,low){
 // Three trussed legs join at 50 m. The corners bow inward and
 // the middle of each face curves outward into a circle at 315 m.
 const n=low?9:18,m=n/3;
 const point=(i,y)=>{
  const side=Math.floor(i/m),f=i/m-side,a=side*tau/3-.19;
  const p=polar(a,68/Math.sqrt(3),y).lerp(polar(a+tau/3,68/Math.sqrt(3),y),f);
  const t=Math.min(1,y/315);
  return p.multiplyScalar(1-.49*t).setY(y).lerp(polar(a+f*tau/3,15.8,y),t);
 };
 const step=low?25:12.5;
 for(let y=0;y<315;y+=step){
  const hi=Math.min(y+step,315);
  for(let i=0;i<n;i++){
   const f=i%m;
   if(y<50&&f!==0&&f!==m-1&&Math.min(f,m-1-f)>Math.floor(y/15))continue;
   const a=point(i,y),b=point(i+1,y),u=point(i,hi),v=point(i+1,hi);
   const w=(f===0?2.35:1.17)*(1-.43*y/315);
   line(g,white,a,u,w);
   line(g,white,u,v,low?.85:.56);
   line(g,silver,(i+Math.round(y/step))%2?a:b,(i+Math.round(y/step))%2?v:u,low?1:.77);
   if(y<50&&f===m-1)line(g,white,a,v,1.55);
  }
 }
 for(let j=0;j<3;j++)for(let s of [-1,1])line(g,white,point(j*m,0),point(j*m+s*m/2,50),2.15);
 barrel(g,steel,0,0,-3,8.5,327,7.7,18);
 if(!low)for(let j=0;j<9;j++){
  const p=polar(tau*j/9,8.55,0);barrel(g,silver,p.x,p.z,0,1.22,319,1,6);
 }
 // The wide, inverted-cone deck has three distinct glazed levels.
 const N=low?24:64;
 bands(g,0,0,[[311,15.9],[316,17.8,steel],[317,19.8,white],[321,21.6,slate],
  [324,24.3,silver],[325,24.5,white],[329,26.6,0x8798a7],[331,28,white],
  [338,30.5,silver],[339.7,30.7,white],[343.5,31.6,glass],[344.9,31.85,white],
  [348.5,32.8,0x344d5e],[350,33,white],[354.8,34,0x476277],[356,34.3,white],
  [358,32.7,silver],[360,27,white],[360.65,26,steel]],N);
 if(!low)for(let i=0;i<64;i++){
  const a=tau*i/64;
  line(g,i%4===0?white:steel,polar(a,30.72,339.7),polar(a,34.15,355),i%4===0?.42:.21);
 }
 barrel(g,0x9baab8,0,0,358,10.5,100,9.5,18);
 for(let i=0;i<12;i++){
  const a=tau*i/12;
  line(g,white,polar(a,14.5,360),polar(a,12,443),1.02);
  for(let j=0;j<6;j++){
   const y=360+j*13.45,r=14.5-.4*j;
   line(g,silver,polar(a,r,y),polar(a+pi/6,r-.4,y+13.45),.71);
  }
 }
 for(let i=0;i<4;i++)barrel(g,white,0,0,371+i*14,14.2-i*.41,1.4,14-i*.41,18);
 bands(g,0,0,[[431,12],[437,15.5,silver],[440,17.3,white],[441,17,slate],[444.7,17.4,silver],
  [449.5,17.7,glass],[450,18,white],[454.7,18.4,navy],[456,19,white],[458,17,steel]],N);
 // A glass tube climbs five metres around the upper gallery.
 const span=1.68*pi;
 for(let i=0;i<N;i++){
  const pt=t=>polar(.56+t*span,18.5,445.9+t*5);
  line(g,glass,pt(i/N),pt((i+1)/N),3.4,3.4);
  for(const s of [-1,1])line(g,white,pt(i/N).addScaledVector(up,s*1.6),pt((i+1)/N).addScaledVector(up,s*1.6),.5);
 }
 bands(g,0,0,[[457,12],[469,12,silver],[470,13,white],[476,13,steel],[478,14.4,white],
  [486,14.4,silver],[488,14.5,white],[494,12.5,steel],[497,10,white]],N);
 for(let y=463;y<496;y+=5)barrel(g,0x697782,0,0,y,y<477?13.2:14.8,.7);
 // Stacked antenna arrays with open service gaps and a stepped tip.
 barrel(g,steel,0,0,495,3.6,139,1.35,12);
 for(const [y,r,h] of [[497,6.1,22],[525,5.3,23],[555,4.6,20],[581,4.1,19],[605,3.2,14],[623,2.1,10]]){
  barrel(g,white,0,0,y,r,h,r,12);
  for(const k of [0,h])barrel(g,slate,0,0,y+k,r+.41,.94);
  if(!low)for(let i=0;i<8;i++)line(g,silver,polar(i*pi/4,r,y),polar(i*pi/4,r,y+h),.44);
 }
 barrel(g,red,0,0,633.84,1.62,.16);
}
function tokyoTower(g,low){
 const hue=y=>y<150||Math.floor((y-150)/(183/7))%2===0?red:white;
 const levels=[[0,40],[14,34],[28,28],[42,23.5],[55,20],[68,17],[82,14.6],[96,12.7],[110,11.1],[125,9.9],[140,9],[158,8.25]];
 for(let y=168;y<250;y+=9)levels.push([y,8.25-(y-158)*.049]);
 levels.push([253,3.65],[260,3.15],[268,2.65]);
 const side=(j,f,r,y)=>vec(-r+2*r*f,y,r).applyAxisAngle(up,j*pi/2);
 for(let i=1;i<levels.length;i++){
  const [y,r]=levels[i-1],[h,s]=levels[i],c=hue((h+y)/2);
  const w=y<50?2.2:y<158?1.25:.84;
  for(let j=0;j<4;j++){
   const a=side(j,0,r,y),b=side(j,1,r,y),u=side(j,0,s,h),v=side(j,1,s,h);
   line(g,c,a,u,w);
   if(h>=55)line(g,c,u,v,w*.55);
   if(y<55){
    for(const e of [0,1]){
     const p=side(j,e,r-5.3,y),q=side(j,e,s-5.3,h);
     line(g,c,p,q,w*.65);line(g,c,e?b:a,q,.79);line(g,c,p,e?v:u,.68);
    }
   }else{
    line(g,c,a,v,.63);line(g,c,b,u,.63);
    if(!low&&y<150)line(g,c,side(j,.5,r,y),side(j,.5,s,h),.55);
   }
  }
 }
 for(let j=0;j<4;j++){
  const p=t=>side(j,t,23+11*(2*t-1)**2,53-38*(2*t-1)**2);
  for(let i=0;i<16;i++){
   line(g,red,p(i/16),p((i+1)/16),1.64);
   if(i%2===0)line(g,red,p(i/16),side(j,i/16,20,55),.78);
  }
 }
 face(g,0xe2d9c8,0,0,-5,21,48,43,5);
 box(g,red,0,82,0,5.8,124,5.8);
 for(let y=61;y<140;y+=8)box(g,red,0,y,0,9,.72,9);
 // The main deck is a chamfered square with two window ribbons.
 for(const [y,h,w,c] of [[139,3,31,red],[142,1,35,white],[143,4,34,navy],[147,2,35,white],[149,5,35,glass],[154,2,36,white],[156,2,32,white]]){
  box(g,c,0,y+h/2,0,w,h,w-5);box(g,c,0,y+h/2,0,w-5,h,w);
  for(const i of [-1,1])for(const j of [-1,1])box(g,c,i*(w/2-2.5),y+h/2,j*(w/2-2.5),3.53,h,3.53,0,pi/4);
 }
 for(let j=0;j<4;j++)for(let i=-5;i<=5;i++)line(g,white,side(j,.5+i*.076,17,143),side(j,.5+i*.076,17.6,154),.31);
 for(const y of [170,194,218,232])box(g,hue(y),0,y,0,18-(y-170)*.093,1.36,18-(y-170)*.093);
 bands(g,0,0,[[242,5],[245,9.7,white],[247,10.4,silver],[252,10.5,navy],[254,10.6,white],[256,8,silver]],24);
 for(let y=266;y<333;y+=4){
  const r=y<289?2.48:y<314?1.77:1.1;
  barrel(g,hue(y),0,0,y,r,Math.min(4,333-y),r,10);
  if(!low&&y<328)barrel(g,hue(y),0,0,y,r+.46,.43,r+.46,10);
 }
 turn(g,-.55);
}

// Bevel the corner glazing, with a continuous sill at each storey.
function bevel(g,c,x,z,b,t,w,d,clip){
 const edge=new T.CylinderGeometry(1,1,1,8);
 const pos=edge.attributes.position;
 for(let i=0;i<pos.count;i++){
  const a=pos.getX(i),b=pos.getZ(i);
  if(Math.abs(a)+Math.abs(b)<.01)continue;
  const u=a*.92388+b*.38268,v=b*.92388-a*.38268;
  pos.setX(i,Math.sign(u)*(w/2-(Math.abs(u)<.6?clip:0)));
  pos.setZ(i,Math.sign(v)*(d/2-(Math.abs(v)<.6?clip:0)));
 }
 edge.computeVertexNormals();
 shape(g,edge,c,x,(t+b)*.5,z,1,t-b,1);
 return (y,h,col=silver,k=1.012)=>shape(g,edge,col,x,y,z,k,h,k);
}
function cityHall(g,low){
 // Main office: recessed glazing, vertical piers, setback octagonal crowns.
 function grid(x,z,b,t,w,d,clip,pitch=4.1){
  const row=bevel(g,0x617381,x,z,b,t,w,d,clip);
  for(let y=b+pitch*.36;y<t-.8;y+=pitch)row(y,1.55,0xb7b9b8);
  row(t-.8,1.6,0xd7d4cb,1.025);
  for(const s of [-1,1])for(const a of [0,1]){
   const length=(a?w:d)-2*clip,n=Math.round(length/(low?6:3.2));
   for(let i=0;i<=n;i++){
    const v=length*(i/n-.5),wide=i%4===0||i===n;
    box(g,wide?0xd6d3c9:0xbcbfc1,x+(a?v:s*w*.5),(b+t)/2,z+(a?s*d*.5:v),
     a?(wide?1.45:.6):.96,t-b,a?.96:(wide?1.45:.6));
   }
  }
 }
 box(g,steel,0,-2,0,73,12,136);
 grid(0,0,4,33,72,135,4);
 grid(0,0,33,145,56,117,8);
 for(const s of [-1,1]){
  const z=32*s;
  grid(0,z,145,197,56,53,9);
  grid(0,z,197,228,49,48,8);
  grid(0,z,228,242,42,42,8,6);
  barrel(g,slate,0,z,242,15,1.4,15,8);
  for(const side of [-1,1]){
   box(g,silver,27*side,90,z,5,115,12);
   box(g,slate,29.6*side,91,z,.6,107,4);
  }
  grid(0,s*58,33,118,31,9,2);
 }
 // Plaza, curving assembly galleries and the stepped second office.
 barrel(g,steel,81,0,-6,55,6.5,55,48);
 for(const r of [45,31,18])barrel(g,r===31?steel:silver,81,0,0,r,1-r*.01,r,48);
 for(let i=-8;i<=8;i++){
  const a=i*pi/17,x=77+60*Math.cos(a),z=60*Math.sin(a);
  box(g,glass,x,10,z,15,21,12,0,-a);
  for(const y of [2,8,15,21])box(g,silver,x,y,z,16,1.4,13,0,-a);
 }
 grid(137,0,0,39,41,53,7);
 grid(0,162,-5,52,66,101,4);
 for(let i=0;i<4;i++)grid(0,127+i*23,52,163.3-23*i,49,23,3);
 turn(g,.23);
}
function mori(g,low){
 const n=low?20:40;
 barrel(g,0x416378,0,0,-7,39,224,39,n);
 for(let y=9;y<219;y+=4)barrel(g,0xa2b5c0,0,0,y,39.45,1.05,39.45,n);
 for(let i=0;i<4;i++){
  const k=g.children.length;
  face(g,0x4d7289,0,35,7,216,28,11);
  for(const s of [-1,1]){
   box(g,0xd4d3c8,s*15,114,35,4,224,10);
   box(g,0x9ca5a6,s*18,108,34,2,214,7);
   box(g,silver,s*12.6,111,41,1.1,211,1.2);
  }
  for(let j=-3;j<=3;j++)box(g,steel,j*3,113,40.6,.47,205,1);
  turn(g,i*pi/2+.31,k);
 }
 bands(g,0,0,[[215,41],[218,41,silver],[228,37,0x7295a8],[233,32,glass],[236,28,silver],[238,20,slate]],n);
 for(let i=0;i<n;i++)line(g,silver,polar(tau*i/n,41,217),polar(tau*i/n,30,234),.74);
 barrel(g,0x668286,0,0,237,13,1.05,13);
 for(const s of [-1,1])box(g,white,3*s,238.08,0,1,.08,11);
 box(g,white,0,238.08,0,6,.08,1);
}
function cocoon(g,low){
 const level=[],n=low?12:21;
 for(let i=0;i<=n;i++){
  const y=i*204/n,r=6+21*Math.sin(.32+2.79*i/n)**.72;
  level.push([y,r,0x43627a]);
  if(i)barrel(g,steel,0,0,y-1,r+.27,1,r+.27,32);
 }
 bands(g,0,0,level,32);
 for(let i=1;i<=n;i++){
  const [b,r]=level[i-1],[t,s]=level[i];
  for(let j=0;j<18;j++)for(const sign of [-1,1]){
   const a=j*tau/18,angle=y=>a+sign*y*.021;
   line(g,white,polar(angle(b),r+.4,b),polar(angle(t),s+.4,t),j%6?.65:1.25);
  }
 }
 shape(g,new T.SphereGeometry(1,24,16),white,0,11,42,19,16,19);
}
function station(g,low){
 const brick=0xad5842,cream=0xf6e0c4;
 for(const s of [-1,1]){
  box(g,brick,0,8,s*82,24,29,164);
  box(g,slate,0,23,s*82,26,3.5,165);
  for(const y of [2,9,16,21])box(g,cream,-12,y,s*82,1,1,164);
  for(let i=0;i<32;i++){
   const z=(i+.5)*5.05*s;
   for(const y of [5.5,12.5,18.5]){
    box(g,cream,-12.4,y,z,1,4.8,2.9);
    box(g,navy,-13,y,z,.32,3.85,2);
   }
  }
  for(const z of [s*155,s*100,s*48]){
   const dome=Math.abs(z)===100;
   box(g,brick,-4,12,z,37,27,25);
   for(const a of [-11,-6,0,6,11])box(g,cream,-22.6,12,z+a,1,26,1);
   for(const a of [-8,-3,3,8])box(g,glass,-22.6,14,z+a,1,15,3);
   box(g,slate,-4,26,z,39,3,26);
   if(dome)bands(g,-4,z,[[27,15],[31,15,brick],[32,16,cream],[36,14,slate],[41,10,slate],[43,4,slate],[46.1,1.5,navy]],8);
   else barrel(g,slate,-4,z,27,13,7,2,4);
  }
 }
 box(g,brick,-6,13,0,33,27,27);
 for(let i=-2;i<=2;i++){
  box(g,cream,-23,12,5*i,1,26,4);
  box(g,glass,-23.6,13,5*i,1,19,2.8);
 }
 for(const s of [-1,1])box(g,slate,-6,30,s*7,37,2,18,0,0,s*.5);
 for(let i=0;i<4;i++)box(g,i%2?steel:silver,18+i*9,10,0,8,3,335);
 turn(g,-.26);
}
function dome(g,low){
 const n=low?32:64;
 barrel(g,glass,0,0,-8,102,31,109,n);
 for(let i=0;i<n;i++){
  const p=polar(i*tau/n,106,11);
  box(g,silver,p.x,11,p.z,3,24,7,0,i*tau/n);
 }
 bands(g,0,0,[[18,110],[22,115,white],[24,114,steel],[27,110,white]],n);
 const height=r=>56.19-29.19*(r/110)**2;
 for(let r=110;r>0;r-=10)barrel(g,0xeeeae1,0,0,height(r),r,height(r-10)-height(r),r-10,n);
 for(const a of [pi/4,-pi/4])for(let i=-96;i<=96;i+=12){
  const limit=Math.sqrt(110**2-i*i);
  const point=t=>vec(i,height(Math.hypot(t,i)),t).applyAxisAngle(up,a);
  for(let j=-6;j<6;j++)line(g,0xc6c7bf,point(limit*j/6),point(limit*(j+1)/6),.6);
 }
}

function scrambleSquare(g,low){
 const floor=bevel(g,0x497088,0,0,-8,219,70,76,11);
 for(let y=6;y<219;y+=4.2)floor(y,.9);
 for(const sign of [-1,1]){
  for(let i=-23;i<=23;i+=low?5:2.6)box(g,silver,i,114,sign*38,.42,212,.77);
  box(g,silver,sign*35,114,sign*24,2,211,5);
 }
 bevel(g,0x8b9fa9,0,0,219,226,68,74,11);
 bevel(g,slate,0,0,226,229.7,61,62,10);
 barrel(g,0x708680,0,0,229,19,.82);
 for(const s of [-1,1])box(g,white,4*s,229.86,0,1.3,.1,14);
 box(g,white,0,229.86,0,8,.1,1.3);
 turn(g,-.13);
}
function shibuya109(g,low){
 face(g,0xc4c1bd,-9,0,-8,41,46,38,5);
 box(g,slate,-12,42,0,29,3,30);
 const n=low?24:56;
 bands(g,15,0,[[-6,12],[7,12,glass],[9,13,white],[31,13,0x9da9b2],[32,14,slate],[50,14,0xf1efeb],[51,14.2,silver]],n);
 for(let j=9;j<31;j+=2)barrel(g,silver,15,0,j,13.13,.32,13.13,n);
 // A curved magenta marquee, read from the east end of Dogenzaka.
 const p=(x,y)=>polar(pi/2+x/14,14.24,41+y).add(vec(15,0,0));
 function stroke(points){
  for(let i=1;i<points.length;i++)line(g,0xed1854,p(...points[i-1]),p(...points[i]),1.38);
 }
 stroke([[-10,3],[-8,5],[-8,-5]]);
 for(const nine of [0,1]){
  const loop=[];
  for(let i=0;i<=24;i++){
   const a=i*pi/12;
   loop.push([nine*8-1+3*Math.cos(a),nine?2+2.9*Math.sin(a):5*Math.sin(a)]);
  }
  stroke(loop);
 }
 stroke([[10,2],[9.6,-1],[7.9,-4],[5,-5]]);
 for(const s of [-1,1]){
  box(g,slate,14.2,19,s*15.5,1,36,7);
  for(let i=0;i<4;i++)box(g,[0xfc707d,white,0x31bacd,0xffbc27][i],14.9,6+8*i,s*15.5,1,7.4,6);
 }
}
const walks=[[-22,-13,-22,14],[-17,-13,14,15],[-8,-20,18,-15],[21,-11,18,17],[-18,18,11,22]];

// A single batch for the moving crowd. Keep it out of the landing mesh.
export function crossingCrowd(root){
 const n=16,people=n*walks.length,parts=8;
 const geometry=new T.BoxGeometry(),material=new T.MeshLambertMaterial();
 const mesh=new T.InstancedMesh(geometry,material,people*parts);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.frustumCulled=false;root.add(mesh);
 const pose=new T.Object3D(),color=new T.Color();
 const coats=[0xffbd44,0x3e6283,0x248e82,0xeee6e1,0x313951,0xd85a63,0xa4bacc,0x966d57,0x703a65];
 for(let i=0;i<people;i++){
  const coat=coats[(i*13)%coats.length],pants=i%3?navy:steel;
  [pants,pants,coat,coat,coat,i%3?0xf6c399:0xb7866a,i%5?0x332c31:0x875a39,slate].forEach((c,j)=>mesh.setColorAt(i*parts+j,color.setHex(c)));
 }
 let last=-1;
 function tick(t,near){
  mesh.visible=near;
  if(!near||Math.abs(t-last)<.045)return;
  last=t;let idx=0;
  for(const [x,z,u,v] of walks){
   const d=Math.hypot(u-x,v-z),a=(u-x)/d,b=(v-z)/d;
   for(let j=0;j<n;j++){
    const side=j%2?1:-1;
    const clock=(t+11-1.2*(j>>2)-.43*(j%4))%90;
    const go=(clock<45?1:-1)*side,seconds=clock%45;
    const speed=1.25+.076*((j*7)%5);
    const progress=Math.min(1,seconds*speed/d);
    const k=go>0?progress:1-progress;
    const offset=side*(.51+((j>>1)%4)*.76);
    const X=x+(u-x)*k+b*offset,Z=z+(v-z)*k-a*offset;
    const stride=progress<1?Math.sin(seconds*8.8+j):0;
    const scale=.9+.055*(j%4);
    function piece(dx,y,dz,w,h,l,rot=0){
     pose.position.set(X+go*(b*dx+a*dz),.43+scale*y,Z+go*(b*dz-a*dx));
     pose.rotation.set(rot,Math.atan2(go*a,go*b),0,'YXZ');
     pose.scale.set(w*scale,h*scale,l*scale);pose.updateMatrix();
     mesh.setMatrixAt(idx++,pose.matrix);
    }
    for(const s of [-1,1])piece(.116*s,.37,s*stride*.14,.19,.77,.22,s*stride*.37);
    piece(0,1,0,.48,.69,.36);
    for(const s of [-1,1])piece(.295*s,1,-s*stride*.12,.14,.57,.17,-s*stride*.46);
    piece(0,1.51,0,.36,.4,.35);
    piece(0,1.69,-.04,.4,.19,.42);
    piece(0,1.05,-.22,.38,.43,.16);
   }
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {tick,dispose(){mesh.dispose();geometry.dispose();material.dispose()}};
}
function shibuya(g,low){
 // Road surfaces sit on a level pad. The five walks follow the curbs
 // rather than a symmetric X so the open side meets Hachiko Plaza.
 const road=0x48515d;
 function strip(x,z,u,v,w,c,y,h){
  box(g,c,(x+u)/2,y-h/2,(z+v)/2,w,h,Math.hypot(u-x,v-z),0,Math.atan2(u-x,v-z));
 }
 box(g,0xa3a5a4,0,-1.8,0,126,4,116);
 const streets=[[-107,9,25],[82,9,29],[-19,76,32],[12,-83,30],[-61,-51,16]];
 for(const [x,z,w] of streets){
  strip(0,0,x,z,w+6,0x96989a,.23,.55);
  strip(0,0,x,z,w,road,.29,.39);
  for(let i=34;i<Math.hypot(x,z)-4;i+=7){
   const a=Math.atan2(x,z),u=Math.sin(a),v=Math.cos(a);
   for(const d of [0,6,-6])strip(i*u+v*d,i*v-u*d,(i+3)*u+v*d,(i+3)*v-u*d,.23,d===0?0xf9bc43:white,.39,.08);
  }
 }
 box(g,road,0,.07,0,48,.5,43,0,-.1);
 for(const [x,z,u,v] of walks){
  const n=Math.round(Math.hypot(u-x,v-z)/1.28);
  for(let j=0;j<n;j++){
   const a=j/n,b=a+.55/n;
   strip(x+(u-x)*a,z+(v-z)*a,x+(u-x)*b,z+(v-z)*b,7,white,.43,.11);
  }
 }
 // QFRONT and the two flanking displays with original illuminated ads.
 function screen(x,z,yaw,w,d,h,tint,accent){
  const k=g.children.length;
  face(g,0x344657,0,0,-5,h,w,d,4);
  const v=d/2;
  box(g,navy,0,h*.56,v,w+.5,h*.62,1.6);
  box(g,tint,0,h*.56,v+1,w-.8,h*.56,.6);
  for(let j=-2;j<=2;j++)box(g,j%2?accent:white,j*w*.18,h*.92,v+.5,w*.15,3.2,1.5);
  for(const s of [-1,1]){
   box(g,white,s*w*.14,h*.59,v+1.45,w*.085,h*.14,.35,0,0,s*.16);
   box(g,accent,s*w*.24,h*.49,v+1.45,w*.12,1.9,.45);
  }
  box(g,white,0,h*.48,v+1.5,w*.08,1.3,.35);
  if(!low){
   // Small lightbox, inset below the main billboard.
   const glyph=['101011101110101010100','111010001010101010100','101011001010101010100','101010001010101010100','101011101110010100111'];
   for(let j=0;j<glyph.length;j++)for(let i=0;i<glyph[j].length;i++)
    if(glyph[j][i]==='1')box(g,white,(i-10)*w*.034,h*.38-j*.65,v+1.55,w*.035,.67,.45);
  }
  for(let i=0;i<4;i++)box(g,[white,accent,tint,white][i],(i-1.5)*w*.24,7,v+.3,w*.225,4.5,1.4);
  turn(g,yaw,k);
  for(let i=k;i<g.children.length;i++)g.children[i].position.add(vec(x,0,z));
 }
 screen(-17,-44,.22,34,25,54,0x036ea3,0x65f5e7);
 screen(40,-36,-.99,29,25,44,0xcd3670,0xffac67);
 screen(-54,-30,.52,21,20,38,0x6943b2,0xffb737);
 face(g,0x58738d,-54,42,-5,30,32,32,4);
 for(const s of [-1,1])for(let j=0;j<4;j++){
  const x=-54+(j-1.5)*7.6;
  box(g,silver,x,15,42+s*16.45,1,30,1);
  box(g,[0xcf2859,0xffb229,0x2483ab,white][j],x,26,42+s*17,6.9,6,.8);
 }
 // The last block of the avenue divides around the cylindrical entrance.
 for(const s of [-1,1])strip(-91,8,-129,10+s*32,12,road,.31,.67);
 face(g,glass,67,-28,-5,36,21,23,4);
 for(const [x,z,s] of [[-29,19,1],[26,23,-1],[-25,-20,1],[25,-20,-1]]){
  barrel(g,slate,x,z,0,.2,7,.2,8);
  box(g,slate,x+s*3,6,z,6,.3,.3);
  box(g,navy,x+s*5,5.6,z,2.5,.95,.6);
  for(const j of [-1,0,1])box(g,j===1?0xf35141:steel,x+s*5+j*.74,5.6,z,.48,.53,.69);
 }
 const foliage=new T.SphereGeometry(1,8,6);
 for(const [x,z] of [[30,30],[35,31],[48,30],[18,47],[25,49],[50,44],[7,39]]){
  barrel(g,0x665248,x,z,.2,.31,5,.31,8);
  shape(g,foliage,0x487a4a,x,5,z,3.6,4.4,3.6);
 }
 // Bronze dog on a plinth in the plaza.
 box(g,steel,29,1,39,1.4,1.6,2);
 shape(g,foliage,0x334e4d,29,2.35,39,.3,.62,.47);
 shape(g,foliage,0x334e4d,29,2.96,38.8,.29,.31,.32);
 for(const s of [-1,1])barrel(g,0x334e4d,29+s*.16,38.86,3.1,.12,.28,0,6);
}
const builders=new Map([[301,skyTree],[302,tokyoTower],[303,mori],[304,cocoon],[305,station],
 [306,dome],[307,shibuya],[308,shibuya109],[309,scrambleSquare],[227,cityHall]]);
export function drawTokyo(g,q,low){builders.get(q.id)(g,low)}
