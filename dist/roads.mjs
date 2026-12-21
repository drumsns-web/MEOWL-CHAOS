import * as T from './vendor/three.module.min.js';
import {villages,homes,channel,width,slope,bank,clamp,mix,smooth} from './valley.mjs';

// The same centre lines drive terrain markings, navigation charts and walkers.
// Leave the six squares on their east/west lanes, clear of doors and moorings.
const [snow,star,west,east,maple,cherry]=villages.map(v=>[v.x,v.z]);
const centre=[-116,-106],meadow=[104,2580];
const paths=[
 [snow,[-3380,-2640],[-2900,-2810],[-1570,-2650],[-660,-2950],star],
 [star,[76,-2950],[1020,-2700],[2090,-2140],[2970,-960],[3470,-270],east],
 [east,[3490,-270],[3100,-480],[2860,-260],[2860,350],[3080,1280],[3070,2080],[3360,2560],cherry],
 [cherry,[3730,2560],[3760,2810],[3570,2990],[2700,3020],[1830,2660],[850,2790],meadow],
 [meadow,[-630,2540],[-1680,2760],[-2550,2480],[-3080,2600],maple],
 [maple,[-3340,2600],[-3500,2170],[-3350,1540],[-3620,910],[-3350,203],west],
 [west,[-2910,203],[-2590,290],[-2280,195],[-2280,-210],[-2590,-1080],[-3250,-1700],[-3730,-2150],[-3740,-2640],snow],
 [star,[-298,-2950],[-546,-2440],[-240,-1550],[-392,-910],[-300,-534],[-170,-328],[-82,-216],[-79,-149],centre],
 [centre,[-116,68],[-116,109],[-64,109],[42,117],[59,132],[79,346],[-12,630],[168,1240],[-60,1880],meadow],
 [[-224,-73],[-177,-83],[-150,-106],centre,[-45,-114],[34,-91],[110,-80],[200,-90],[271,-129]],
 [[-248,133],[-179,106],[-116,109]],
 [[42,117],[158,162],[224,134],[276,109]]
];
const cells=new Map(),key=(x,z)=>Math.floor(x/64)*65536+Math.floor(z/64);
const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const toward=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function route(nodes){
 const pts=[nodes[0]],legs=[];
 // Round corners while keeping long bridge approaches straight.
 for(let i=1;i<nodes.length-1;i++){
  const a=nodes[i-1],b=nodes[i],c=nodes[i+1],d=Math.min(84,span(a,b)*.25,span(b,c)*.25);
  const from=toward(b,a,d/span(a,b)),to=toward(b,c,d/span(b,c));
  for(let j=0;j<=6;j++){
   const t=j/6;pts.push(toward(toward(from,b,t),toward(b,to,t),t));
  }
 }
 pts.push(nodes.at(-1));
 let length=0;
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],d=span(a,b),n=Math.ceil(d/58);
  for(let j=0;j<n;j++){
   const [x,z]=toward(a,b,j/n),[u,v]=toward(a,b,(j+1)/n);
   const leg={x,z,u,v,dx:(b[0]-a[0])/d,dz:(b[1]-a[1])/d,len:d/n,start:length};
   length+=leg.len;legs.push(leg);
   for(let X=Math.floor((Math.min(x,u)-22)/64);X<=Math.floor((Math.max(x,u)+22)/64);X++)
    for(let Z=Math.floor((Math.min(z,v)-22)/64);Z<=Math.floor((Math.max(z,v)+22)/64);Z++){
     const id=X*65536+Z;
     if(!cells.has(id))cells.set(id,[]);
     cells.get(id).push(leg);
    }
  }
 }
 for(const [i,q] of legs.entries()){
  const a=legs[i-1]||q,b=legs[i+1]||q;
  q.left=[a.dx+q.dx,a.dz+q.dz];q.right=[q.dx+b.dx,q.dz+b.dz];
 }
 return {pts,legs,length};
}
export const roads=paths.map(route);
function roadDistance(x,z){
 const list=cells.get(key(x,z));if(!list)return Infinity;
 let best=Infinity;
 for(const q of list){
  const t=clamp((x-q.x)*q.dx+(z-q.z)*q.dz,0,q.len);
  best=Math.min(best,(x-q.x-q.dx*t)**2+(z-q.z-q.dz*t)**2);
 }
 return Math.sqrt(best);
}
export const onRoad=(x,z,pad=0)=>roadDistance(x,z)<=2.95+pad;
export function walkingPoint(path,d){
 d=(d%(2*path.length)+2*path.length)%(2*path.length);
 const sign=d<path.length?1:-1;
 if(sign<0)d=path.length*2-d;
 let lo=0,hi=path.legs.length;
 while(hi-lo>1){
  const k=(lo+hi)>>1;
  if(path.legs[k].start<=d)lo=k;else hi=k;
 }
 const q=path.legs[lo],along=d-q.start;
 const side=sign*.86*Math.min(1,d/2,(path.length-d)/2);
 return {x:q.x+q.dx*along-q.dz*side,z:q.z+q.dz*along+q.dx*side,yaw:Math.atan2(q.dx*sign,q.dz*sign)};
}
export const bridges=[-2280,-116,2860].map(x=>({
 x,z:channel(x),r:Math.ceil((width(x)+7)*Math.hypot(1,slope(x)))
}));
export const spanY=(b,z)=>1.45+1.51*(1-((z-b.z)/b.r)**2);
// Ease the abrupt edges of cottage terraces and the steep banks at the
// bridgeheads. The renderer and the walking surface use the same vertices.
export function roadGrade(x,z,y){
 if(y<=0)return y;
 const d=roadDistance(x,z);
 if(d>=21)return y;
 const weight=1-smooth((d-7)/14);
 for(const b of bridges)if(Math.abs(x-b.x)<22){
  const run=Math.abs(z-b.z)-b.r;
  if(run<76)return mix(y,Math.min(y,1.55+Math.max(0,run)*.61),weight*smooth((76-run)/32));
 }
 if(Math.abs(x)>620||Math.abs(z)>450)return y;
 let grade=y;
 for(const h of homes){
  if(Math.abs(x-h.x)>85||Math.abs(z-h.z)>85)continue;
  const run=Math.hypot(x-h.x,z-h.z);
  if(run>=85)continue;
  const rise=Math.max(0,run-15)*.62;
  grade=mix(grade,clamp(grade,h.y-rise,h.y+rise),smooth((85-run)/27));
 }
 return mix(y,grade,weight*smooth(bank(x,z)/18));
}
export function bridgeTop(x,z,rail=false){
 for(const b of bridges){
  const dx=Math.abs(x-b.x);
  if(dx<3.04&&Math.abs(z-b.z)<=b.r)return spanY(b,z)+(rail&&dx>2.29?1.04:0);
 }
 return -Infinity;
}
export function drawRoads(c,w){
 c.save();c.lineJoin=c.lineCap='round';c.beginPath();
 for(const {pts} of roads){
  c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
 }
 c.strokeStyle='#966136';c.lineWidth=w*1.52;c.stroke();
 c.strokeStyle='#ffe7a5';c.lineWidth=w;c.stroke();
 c.restore();
}

// Clip each road segment to actual terrain triangles. No draped ribbons
// floating over gullies. A streamed tile owns and retires its own mesh.
const dirt=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
const sand=new T.Color(0xf5cf89),edge=new T.Color(0xb07545);
function clip(poly,x,z,nx,nz,pad=0){
 if(!poly.length)return poly;
 const out=[];
 let a=poly.at(-1),da=(a[0]-x)*nx+(a[2]-z)*nz+pad;
 for(const b of poly){
  const db=(b[0]-x)*nx+(b[2]-z)*nz+pad;
  if((da<0)!==(db<0))out.push(toward(a,b,da/(da-db)));
  if(db>=0)out.push(b);
  a=b;da=db;
 }
 return out;
}
export function roadMesh(parent,geo){
 const p=geo.attributes.position.array,idx=geo.index.array,positions=[],colors=[],indices=[];
 const pt=i=>[p[i],p[i+1],p[i+2]];
 for(let f=0;f<idx.length;f+=3){
  const a=idx[f]*3,b=idx[f+1]*3,c=idx[f+2]*3;
  const X=(p[a]+p[b]+p[c])/3,Z=(p[a+2]+p[b+2]+p[c+2])/3;
  const list=cells.get(key(X,Z));if(!list)continue;
  const reach=Math.max(Math.abs(p[a+2]-Z),Math.abs(p[b+2]-Z),Math.abs(p[c+2]-Z))+4;
  for(const q of list){
   const {dx,dz,x,z,u,v}=q;
   if(X<Math.min(x,u)-10||X>Math.max(x,u)+10||Z<Math.min(z,v)-reach||Z>Math.max(z,v)+reach)continue;
   // End the dirt at plaza inlays and under the first planks.
   const start=q.start===0&&villages.some(h=>x===h.x&&z===h.z)?4.08:0;
   const end=villages.some(h=>u===h.x&&v===h.z)?4.08:0;
   let poly=clip([pt(a),pt(b),pt(c)],x+dx*start,z+dz*start,...q.left);
   poly=clip(poly,u-dx*end,v-dz*end,-q.right[0],-q.right[1]);
   for(const b of bridges)if(Math.abs(X-b.x)<10&&Math.abs(Z-b.z)<b.r+reach){
    const s=Math.sign(Z-b.z)||1;
    poly=clip(poly,0,b.z+s*(b.r-3.6),0,s);
   }
   poly=clip(poly,x,z,dz,-dx,2.95);poly=clip(poly,x,z,-dz,dx,2.95);
   if(poly.length<3)continue;
   const base=positions.length/3;
   for(const [px,py,pz] of poly){
    const rim=Math.abs((px-x)*dz-(pz-z)*dx)/2.95;
    const tone=.96+.026*Math.sin(px*.63+pz*.76);
    const shade=rim**4*.52;
    positions.push(px,py+.022,pz);
    colors.push(mix(sand.r,edge.r,shade)*tone,mix(sand.g,edge.g,shade)*tone,mix(sand.b,edge.b,shade)*tone);
   }
   for(let i=2;i<poly.length;i++)indices.push(base,base+i-1,base+i);
  }
 }
 if(!positions.length)return;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);
 parent.add(new T.Mesh(g,dirt));
}
