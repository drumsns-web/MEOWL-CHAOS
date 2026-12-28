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
 [310,'国会議事堂',35.67583,139.74486,'千代田区 永田町 衆議院 参議院 国会 議事堂 NATIONAL DIET BUILDING',65.45,137,[237,-32,91]],
 [227,'東京都庁第一本庁舎',35.68952,139.69169,'新宿区 西新宿 都庁 都民広場 東京都庁舎',243.4,219,[352,95,192]]
];
const pi=Math.PI,tau=2*pi,white=0xf4f5f2,silver=0xc6d1d5,steel=0x8393a1,slate=0x405061,navy=0x293847,glass=0x466678,red=0xf04a1e;
const vec=(...a)=>new T.Vector3(...a),up=vec(0,1,0);
const polar=(a,r,y)=>vec(Math.sin(a)*r,y,Math.cos(a)*r);
const cylGeo=new Map();
export {barrel,line,turn,face,vec,bands};

// Share the small, shaded crowns between the two parks near Kudan.
// Colour is baked into the vertices so the light and full renderers agree.
const foliage=new Map();
export function parkTree(g,x,z,h,seed){
 const low=g.userData.low;
 barrel(g,0x473728,x,z,0,.49,h,.31,6);
 for(let j=0;j<(low?1:4);j++){
  const k=(seed*5+j)%6,key=(low?6:0)+k;
  if(!foliage.has(key)){
   const geo=new T.SphereGeometry(1,low?6:7,low?4:5),p=geo.attributes.position;
   const top=new T.Color([0x486832,0x748f42,0x596f35,0x497248,0x375c3f,0x78873c][k]);
   const paint=[];
   for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
    const n=Math.sin(a*14+c*12+b*9+k),r=1+.13*n;
    p.setXYZ(i,a*r,b*r,c*r);
    const tint=top.clone().multiplyScalar(.65+.43*b+.17*n);
    paint.push(tint.r,tint.g,tint.b);
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
   foliage.set(key,geo);
  }
  const angle=seed*1.68+2.095*j,d=j?3.5:0,w=(low?5.7:j?4.15:4.95)+.54*Math.sin(angle);
  shape(g,foliage.get(key),0xffffff,x+d*Math.sin(angle),h+(j?-.91:1.37),z+d*Math.cos(angle),w,w*.9,w,0,angle);
 }
}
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
// Thin facade inlays are batched by colour before the site's final bake.
// Each panel is upright, so it never adds a ledge to the landing surface.
function facadePanels(g){
 const batches=new Map();
 function wall(x,z,nx,nz){
  return (color,u,y,w,h,offset=.065)=>{
   if(!batches.has(color))batches.set(color,{p:[],idx:[]});
   const {p,idx}=batches.get(color),i=p.length/3;
   const X=x+nx*offset+nz*u,Z=z+nz*offset-nx*u,a=nz*w/2,b=-nx*w/2;
   p.push(X-a,y-h/2,Z-b,X+a,y-h/2,Z+b,X+a,y+h/2,Z+b,X-a,y+h/2,Z-b);
   idx.push(i,i+1,i+2,i,i+2,i+3);
  };
 }
 function finish(){
  for(const [color,{p,idx}] of batches){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setIndex(idx);geo.computeVertexNormals();
   shape(g,geo,color,0,0,0,1,1,1);
  }
 }
 return {wall,finish};
}

function cityHall(g,low){
 const {wall,finish}=facadePanels(g);
 const pale=0xe2dfd8,granite=0xc3c3c1,deep=0x374255,grey=0x878996;
 const panes=[0x506881,0x425564,0x63798b,0x40536b],signs=[-1,1];
 // Local +X faces the plaza. Group the windows into paired storeys,
 // leaving narrow stone piers and recessed mechanical floors.
 function lattice(x,z,nx,nz,b,t,w,cols,rows,style=0){
  const pane=wall(x,z,nx,nz),pitch=(t-b)/rows;
  const bays=low?Math.ceil(cols/2):cols;
  for(let j=0;j<rows;j++){
   const y=b+pitch*(j+.5),vent=style===1&&(j%8===0||j===rows-1);
   const blocks=low?1:bays,step=w/blocks;
   for(let k=0;k<blocks;k++){
    const u=(k+.5)*step-w/2;
    const c=vent?deep:panes[(k*3+j+Math.floor(j/3))%4];
    pane(c,u,y,step*(vent?.59:style===1?.87:.91),pitch*(vent?.39:style===1?.76:.58));
   }
   if(!low&&!vent&&style!==1)pane(0x8ca0ad,0,y+.17*pitch,w-.3,.29,.105);
   if(!low&&j%2===1)pane(grey,0,y-pitch*.43,w,.19,.12);
  }
  for(let i=0;i<=bays;i+=low?1:2){
   const u=w*(i/bays-.5);
   pane(pale,u,(b+t)/2,i%4===0?.73:.36,t-b,.14);
  }
 }
 function office(x,z,b,t,w,d,rows){
  box(g,granite,x,(b+t)/2,z,w,t-b,d);
  for(const s of signs){
   lattice(x+s*w/2,z,s,0,b+.5,t-.8,d-1,Math.round(d/3),rows);
   lattice(x,z+s*d/2,0,s,b+.5,t-.8,w-1,Math.round(w/3),rows);
  }
  box(g,pale,x,t-.46,z,w+.4,.92,d+.4);
 }
 // Recessed central block and the low entrance podium.
 office(0,0,-5,25,62,121,7);
 box(g,granite,0,85,0,32,120,68);
 for(const s of signs){
  const x=16*s;
  lattice(x,0,s,0,25,144,46,16,27,1);
  for(let i=-2;i<=2;i++)box(g,pale,x,84.5,i*10.8,.77,119,1.02);
  for(const y of [42,77,112,143])box(g,pale,x,y,0,.81,1.32,46);
 }
 box(g,pale,0,144.4,0,32.8,1.2,68);
 box(g,deep,31.2,7.8,0,.6,15.5,48);
 for(let i=-5;i<=5;i++)box(g,pale,33,7.7,i*4.45,4,15.4,1);
 box(g,granite,33.8,16,0,6.8,1.3,50);
 for(let i=0;i<5;i++)box(g,silver,37+i*1.1,.68-i*.14,0,1.2,1.48-i*.28,42);
 for(const side of signs){
  const z=32*side;
  // The shaft has a cross-shaped footprint. The wide office bays stop
  // below the observation floor, exposing four tall granite spines.
  bevel(g,deep,0,z,24.9,205,31,31,8.5);
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const outward=nz===side,inward=nz===-side;
   const b=inward?145:25,d=outward?25.3:inward?19.5:24.3;
   const end=inward?185:183,mid=(b+end)/2;
   const thick=d-12,span=inward?15:19.8;
   box(g,granite,nx*(d-thick/2),mid,z+nz*(d-thick/2),nx?thick:span,end-b,nx?span:thick);
   lattice(nx*d,z+nz*d,nx,nz,b+.7,end-.5,span-1,6,inward?9:35);
   for(const s of signs){
    const X=nx*d+nz*s*(span/2-.38),Z=z+nz*d-nx*s*(span/2-.38);
    box(g,pale,X,mid,Z,.86,end-b,.86);
    if(!low){
     lattice(X-nx*4.45+nz*s*.38,Z-nz*4.45-nx*s*.38,nz*s,-nx*s,b+.5,end-.5,7.4,3,inward?9:35);
    }
   }
   box(g,granite,nx*16.4,192,z+nz*16.4,nx?5.6:12.6,32,nx?12.6:5.6);
   lattice(nx*19.2,z+nz*19.2,nx,nz,end,207.8,12.3,4,6);
  }
  // Slim octagonal crowns. Each recessed equipment bay faces diagonally,
  // with an exposed frame, a dark back wall and offset microwave dishes.
  const tier=bevel(g,0x626877,0,z,201,233,28.8,28.8,10.4);
  tier(202,1.4,deep,1.043);
  tier(232,1.8,pale,1.035);
  for(const sx of signs)for(const sz of signs){
   const nx=sx*Math.SQRT1_2,nz=sz*Math.SQRT1_2,a=Math.atan2(nx,nz);
   const block=(c,u,y,r,w,h,d)=>box(g,c,(nx*r+nz*u)*.9,y,z+(nz*r-nx*u)*.9,w*.9,h,d*.9,0,a);
   block(pale,0,114,20,8.1,190,3.2);
   block(grey,0,114,21.7,4.3,187,.21);
   block(granite,0,114,21.84,3.45,187,.23);
   if(!low){
    for(const s of signs)block(0x757d84,s*3.6,114,21.67,.47,184,.16);
    const joint=wall(nx*19.8,z+nz*19.8,nx,nz);
    for(let j=0;j<40;j++)joint(0xa4a6a8,0,30+j*4.47,3.1,.18);
    for(let j=0;j<3;j++)block(0x767d81,0,200+j*1.17,21.99,2.3,.56,.1);
   }
   block(0x253142,0,218,14.52,14.5,25,.5);
   block(0x757f8a,0,229.6,15,11,.62,.7);
   for(const s of signs){
    block(0x8c9199,s*7.1,217,15.9,3.5,32,4.3);
    block(pale,s*5.51,218,18.07,.62,27,.55);
    lattice(nx*16.245+nz*s*6.45,z+nz*16.245-nx*s*6.45,nx,nz,202,232,2.39,1,10);
   }
   block(pale,0,231.9,16.37,18,2.3,4.4);
   block(slate,0,232.2,18.62,12,.75,.2);
   for(const [u,y,r] of [[-2.6,226,1.14],[1.9,226,1.39],[-.65,222.8,1.48],[2.5,220,.92]]){
    if(low&&r<1)continue;
    block(grey,u,y,15.3,.65,1.13,1.6);
    shape(g,dish,white,nx*14.88+nz*u,y,z+nz*14.88-nx*u,r,r,.61,0,a);
   }
  }
  for(const s of signs){
   lattice(s*14.4,z,s,0,208,231,3.9,1,8);
   lattice(0,z+s*14.4,0,s,208,231,3.9,1,8);
  }
  tier(233.7,1.4,grey,.94);
  barrel(g,slate,0,z,234.4,9.7,1.2,9.7,8);
  for(const s of signs)box(g,granite,3*s,236,z+4,4,2.3,4);
  for(let i=0;i<5;i++)barrel(g,i%2?white:0xaf2d21,0,z,235.6+1.56*i,1.52-i*.22,1.56,1.3-i*.22,6);
  if(!low)for(const s of signs)barrel(g,grey,s*1.42,z,235.6,.14,6.3,.1,5);
 }
 // A fan of steps, curved galleries and colonnades around Citizens' Plaza.
 barrel(g,0x868b90,81,0,-5,56,5.31,56,48);
 for(const [r,y,c] of [[48,.36,granite],[44,.41,grey],[42.5,.46,0xc8c1b4],[31,.51,granite],[29.8,.56,0xc8c1b4],[14,.61,grey],[12.6,.66,granite]])
  barrel(g,c,81,0,.26,r,y-.26,r,48);
 for(let i=-8;i<=8;i++){
  const a=i*pi/17,x=77+60*Math.cos(a),z=60*Math.sin(a);
  box(g,glass,x,10,z,15,21,12,0,-a);
  for(const y of [2,8,15,21])box(g,silver,x,y,z,16,1.4,13,0,-a);
  for(const b of [-.25,.25]){
   const u=a+b*pi/17;
   box(g,granite,77+51*Math.cos(u),10,51*Math.sin(u),1.4,20,1.4,0,-u);
  }
 }
 for(const s of signs){
  box(g,0x6e787c,57,8,s*59,71,4,7);
  box(g,granite,57,10,s*59,71,1,8);
  for(let i=0;i<6;i++)box(g,granite,34+10*i,2.5,s*59,1.8,7,2.5);
  box(g,0x556b4e,53,.4,s*36,18,1.1,4);
 }
 office(137,0,0,39,40,53,8);
 // Keep the stepped silhouette of the neighbouring south office.
 office(0,162,-5,52,66,101,11);
 for(let i=0;i<4;i++)office(0,127+i*23,52,163.3-23*i,49,23,24-i*5);
 finish();
 turn(g,.23);
}
const dish=new T.SphereGeometry(1,8,6);

// National Diet Building. The entrance faces the approach from the east.
// The two courts are open all the way to the ground between the wings.
function diet(g,low){
 const {wall,finish}=facadePanels(g);
 const stone=0xd3caba,trim=0xeee5d6,plinth=0xa89f94,roof=0x948e85,
  shadow=0x4e4d4b,bronze=0x596e68,signs=[-1,1];
 function wing(x,z,w,d,h,front,side){
  box(g,stone,x,h/2-1,z,w,h+2,d);
  box(g,plinth,x,1.4,z,w+.5,3,d+.5);
  box(g,trim,x,6.6,z,w+.58,.6,d+.58);
  box(g,trim,x,h-1.02,z,w+1.2,.9,d+1.2);
  box(g,roof,x,h+.04,z,w-1.9,.14,d-1.9);
  function bays(nx,nz,width,count){
   const pane=wall(x+nx*w/2,z+nz*d/2,nx,nz);
   const pitch=(width-3)/count,rise=h-10;
   for(let j=0;j<count;j++){
    const u=(j+.5-count/2)*pitch;
    pane(shadow,u,7.6+rise*.5,pitch*.54,rise);
    pane(bronze,u,7.6+rise*.49,pitch*.43,rise*.88,.096);
    pane(stone,u,7.6+rise*.49,pitch*.56,.81,.125);
    if(!low){
     pane(plinth,u,4.47,pitch*.58,2.06);
     pane(shadow,u,4.47,pitch*.46,1.6,.11);
     pane(trim,u,7.6+rise*.5,.16,rise,.13);
    }
   }
  }
  for(const s of signs){bays(0,s,w,front);bays(s,0,d,side)}
 }
 function portico(x,z,w,h,count){
  box(g,shadow,x,h*.52,z,w,h*.92,1.5);
  if(!low)for(let i=0;i<count-1;i++){
   const u=x+(w-2)*((i+.5)/(count-1)-.5);
   box(g,0x354444,u,h*.62,z+.8,3.44,h*.44,.25);
   box(g,plinth,u,h*.66,z+.95,3.44,.32,.13);
   box(g,bronze,u,h*.62,z+.95,.21,h*.44,.15);
  }
  for(let i=0;i<count;i++){
   const u=x+(w-2)*(i/(count-1)-.5);
   barrel(g,trim,u,z+1.54,3.45,1.03,h-5,.87,low?6:12);
   for(const y of [3.45,h-1.7])box(g,stone,u,y,z+1.54,2.36,1.07,2.36);
  }
  box(g,stone,x,h-.63,z+.8,w+2,2,5.4);
  box(g,trim,x,h+.36,z+.9,w+3,.55,5.8);
  for(let i=0;i<9;i++)box(g,plinth,x,1.59-i*.18,z+3.5+i*.67,w+2,3.48-i*.36,1);
 }
 wing(0,-31.7,205.16,23.6,18.75,40,5);
 wing(0,12.4,205.16,18.2,19.4,42,4);
 wing(0,-4,29,74,25.1,6,14);
 for(const s of signs){
  const x=s*85.3;
  wing(x,-3,34.56,77,20.6,7,15);
  wing(x,25.3,35.16,21,23.1,7,4);
  portico(x,35.7,25.1,18,6);
  box(g,roof,x,21,-6,27,1.2,43);
  box(g,bronze,x,22.2,-6,20,1.4,32);
  for(let k=-4;k<=4;k++)box(g,plinth,x,22.94,-6+k*3.6,20.3,.18,.36);
  // Projecting committee rooms break up the long porticoes.
  wing(s*39,15,13,19,20,3,4);
  for(let k=0;k<8;k++)box(g,trim,s*(47.1+k*2.59),12.4,21.7,1.15,11.25,1.28);
 }
 wing(0,27.2,40.6,26,25.9,8,5);
 portico(0,40.1,31,22.1,6);
 for(const x of [-6,0,6])box(g,bronze,x,7.25,40.95,4.55,8.08,.45);
 // The square lantern has a high colonnade below a stepped stone pyramid.
 wing(0,0,28,28,30.8,6,6);
 box(g,shadow,0,39.5,0,22.4,17.5,22.4);
 for(const s of signs){
  for(const y of [33,44.8]){
   box(g,plinth,0,y,s*11.25,24,.62,.4);
   box(g,plinth,s*11.25,y,0,.4,.62,24);
  }
  for(const k of [-3,-1,1,3]){
   box(g,0x736c61,k*2.96,39,s*11.26,.35,12,.5);
   box(g,0x736c61,s*11.26,39,k*2.96,.5,12,.35);
  }
 }
 for(const x of [-78,78]){
  barrel(g,steel,x,34,23.1,.126,10.8,.083,6);
  box(g,white,x+2.1,32.1,34,4.2,2.8,.08);
  barrel(g,0xb02338,x+2.1,34,31.99,.85,.22,.85,12).rotation.x=pi/2;
 }
 for(const s of signs)for(let i=-2;i<=2;i++){
  const u=i*5.91;
  for(const [x,z] of [[s*12,u],[u,s*12]]){
   box(g,stone,x,39,z,2.2,17.5,2.2);
   box(g,trim,x,46.9,z,2.55,1.2,2.55);
  }
 }
 box(g,stone,0,48.5,0,26.3,2.4,26.3);
 box(g,trim,0,49.93,0,27.7,.76,27.7);
 const n=low?9:16,rise=13.33/n;
 for(let i=0;i<n;i++){
  const w=25-19*i/(n-1);
  box(g,i%4?stone:0xc2b8aa,0,50.31+(i+.5)*rise,0,w,rise,w);
 }
 box(g,trim,0,64.545,0,5.4,1.81,5.4);
 // Forecourt, divided drive and clipped lawns.
 box(g,0xb7ac9d,0,-.22,57,211,.72,38);
 for(const s of signs)for(const x of [36,63]){
  box(g,0x7c8c5c,s*x,.24,58,23,.4,27);
  for(const k of signs)box(g,0x51644b,s*x,.86,58+k*12,22,1.13,1.8);
  for(let i=0;i<3;i++){
   const X=s*(x+6.5*(i-1)),z=65+(i%2)*2;
   barrel(g,0x615344,X,z,.43,.38,4,.32,6);
   shape(g,dish,i%2?0x61784e:0x425e44,X,4.7+i*.4,z,3.73,3.1+.2*i,3.4);
   if(!low)shape(g,dish,i%2?0x5b7247:0x526b44,X+1.22,5.46+.45*i,z+1,2.38,2.98,2.24);
  }
 }
 finish();
 turn(g,pi/2+.38);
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
 [306,dome],[307,shibuya],[308,shibuya109],[309,scrambleSquare],[310,diet],[227,cityHall]]);
export function drawTokyo(g,q,low){builders.get(q.id)(g,low)}
