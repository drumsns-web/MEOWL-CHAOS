import * as T from './vendor/three.module.min.js';
import {bake,box,cyl,shape} from './village.mjs';
import {tokyoSites,drawTokyo,crossingCrowd} from './tokyo.mjs';
import {landmarks,drawLandmark,bridgeCeiling,bridgeReserve,approachEdge,approachViews,approachCeiling,thunderZ} from './landmarks.mjs';
import {shrines} from './shrines.mjs';
import {venues,drawVenue} from './venues.mjs';
import {forts,spires} from './castle-data.mjs';

// Visible tiers, not internal storeys. Ruins without a standing keep
// have earthworks, stonework or enclosures only.
const tiers={3:3,4:3,12:5,23:3,29:5,36:2,39:3,42:3,43:3,44:5,45:3,47:3,50:3,54:5,59:5,62:3,64:4,68:2,70:5,71:5,73:5,74:4,78:3,79:5,81:3,82:4,83:3,84:4,90:3,91:5,92:3,105:3,122:3,130:3,134:3,138:3,141:4,144:4,148:3,149:3,158:3,161:3,164:2,181:4,185:5,191:5};
const trim={13:3,31:3,118:3,132:3,151:3,35:2,58:3,77:3,27:2,41:2,85:2};
const intact=[4,29,36,43,50,59,64,68,78,81,83,84];
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const key=(x,z)=>Math.floor(x/2048)*4096+Math.floor(z/2048);
function inset(q,u,v,h,d){
 const raw=q.data;
 if(!raw)return h;
 const x=u*32-.5-q.i+16,z=v*32-.5-q.j+16;
 const edge=Math.min(x,z,32-x,32-z);
 if(edge<=0)return h;
 if(!q.grid){
  const s=atob(raw),grid=q.grid=new Int16Array(1089);
  for(let i=0,k=0,y=0;i<s.length;){
   let b,n=0,j=0;
   do{b=s.charCodeAt(i++);n|=(b&127)<<j;j+=7}while(b&128);
   y+=(n>>1)^-(n&1);grid[k++]=y;
  }
 }
 const a=Math.floor(x),b=Math.floor(z),k=a+b*33,g=q.grid;
 const row=i=>g[i]+(g[i+1]-g[i])*(x-a);
 const sample=row(k)*(1-z+b)+row(k+33)*(z-b);
 const t=smooth((d-q.flat)/28);
 return h+(g[544]*(1-t)+sample*t-h)*smooth(edge/5);
}
export function monuments(project,height){
 const bins=new Map(),castles=[],sights=[];
 function add(list,id,name,pref,lat,lon,kindLabel,aliases,extra){
  const q={...project(lat,lon),id,name,pref,kindLabel,aliases,landmark:true,waypoint:true,tint:0xb09651,...extra};
  list.push(q);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const k=key(q.x+i*2048,q.z+j*2048);
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(q);
  }
 }
 for(const [id,name,pref,lat,lon,aliases,type,data] of forts){
  const kind=intact.includes(id)?'現存天守':tiers[id]?'天守・天守風建築':trim[id]?'櫓':id===53||id===100?'御殿':id===2||id===129?'星形の城郭':'城跡・史跡';
  add(castles,id,name,pref,lat,lon,kind,aliases+' '+kind+' '+name+'跡 '+(id===12?'鶴ヶ城':id===8?'青葉城':id===54?'大坂城':''),{
   data,type,i:Math.floor(2097152*(.5+lon/360)),j:Math.floor(2097152*(.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI))),
   flat:id===2?140:id===129?74:type==='山城'?23:48,range:id===2?222:id===129?124:78});
 }
 for(const [id,name,pref,lat,lon,h] of spires)if(id!==227)add(sights,id,name,pref,lat,lon,'展望施設',id===211?'中部電力 MIRAI TOWER':'',{h,range:65});
 for(const [id,name,lat,lon,aliases,h,range,view] of tokyoSites)
  add(sights,id,name,'東京都',lat,lon,id===307?'駅前広場':'東京の名所',aliases+(id===306?' 野球 球場 スタジアム 大型会場 東京ドームシティ 巨人':''),{h,range,view,metro:true});
 for(const [id,name,pref,lat,lon,aliases,h,range,view] of landmarks){
  const kind=aliases.includes('神社')?'神社':aliases.includes('寺院')?'寺院':'名所';
  const sacred=kind==='神社'||kind==='寺院';
  const more=id===461?' 皇大神宮 ないくう いせじんぐう 伊勢神宮内宮 二十二社':
   id===457||id===465?' 二十二社':'';
  add(sights,id,name,pref,lat,lon,kind,aliases+more+(sacred?' パワースポット':''),{
   h,range,view,regional:true,sacred,shrineStyle:id===461?'ise':null});
 }
 for(const [id,name,pref,lat,lon,shrineStyle,aliases] of shrines){
  const h=shrineStyle==='nachi'?32:shrineStyle==='stage'?28:shrineStyle==='ise'?22:25;
  const view=shrineStyle==='steps'?[22,100,36]:[39,103,42];
  add(sights,id,name,pref,lat,lon,'神社',aliases+' 神社 パワースポット',{
   h,range:76,view,regional:true,sacred:true,shrineStyle});
 }
 for(const [id,name,pref,lat,lon,aliases,h,range,view] of venues){
  const kind=id<=511?'球場':id<=516?'スタジアム':id<=523?'大型会場':id<=530?'遊園地':'高層ビル';
  add(sights,id,name,pref,lat,lon,kind,aliases,{h,range,view,venue:true});
 }
 const rainbow=sights.find(q=>q.id===453),yasukuni=sights.find(q=>q.id===466);
 // The outer approach is long and narrow. Do not clear a 490 m circle
 // through Kitanomaru Park or the surrounding streets.
 yasukuni.approach=approachEdge;
 const asakusa=sights.find(q=>q.id===455);
 asakusa.approach=(x,z)=>Math.max(124-z,z-thunderZ-64,
  Math.abs(x)-(z>thunderZ+12&&z<thunderZ+44?42:16));
 let low=false;
 const all=castles.concat(sights);
 function relief(x,z,u,v,h){
  const candidates=bins.get(key(x,z));
  if(candidates)for(const q of candidates)if(Math.abs(x-q.x)<580&&Math.abs(z-q.z)<580)
  {
   const d=Math.hypot(x-q.x,z-q.z);
   if(q.approach&&Number.isFinite(q.base)){
    const blend=Math.max(smooth((209-d)/59),smooth((16-q.approach(x-q.x,z-q.z))/20));
    h+=(q.base-h)*blend;
   }else if(q.id===450&&Number.isFinite(q.base)){
    const shore=Math.hypot(x-q.x-160,z-q.z-145);
    h+=(q.base-h)*smooth((127-shore)/53);
   }else if((q.regional||q.venue||q.id===310)&&Number.isFinite(q.base)&&q.id!==453){
    h+=(q.base-h)*smooth((q.range*1.14-d)/(.32*q.range));
   }else if(q.id===307&&Number.isFinite(q.base))h+=(q.base-h)*smooth((119-d)/36);
   else if(q.id===227&&Number.isFinite(q.base)){
    const plaza=Math.hypot(x-q.x-79,z-q.z+18);
    h+=(q.base-h)*smooth((98-plaza)/32);
   }else h=inset(q,u,v,h,d);
  }
  return h;
 }
 function reserve(x,z,r=0){
  const list=bins.get(key(x,z));
  return list?.some(q=>{
   const dx=x-q.x,dz=z-q.z;
   if(q.approach)return dx*dx+dz*dz<(183+r)**2||q.approach(dx,dz)<r;
   if(q.id===453)return bridgeReserve(dx,dz,r);
   if(q.id===227){
    const u=dx*.9737-dz*.228,v=dx*.228+dz*.9737;
    return (u>-43-r&&u<166+r&&Math.abs(v)<70+r)||(Math.abs(u)<44+r&&Math.abs(v-162)<55+r);
   }
   if(q.id===310){
    const u=dx*.92866-dz*.37092,v=dx*.37092+dz*.92866;
    return u>-47-r&&u<78+r&&Math.abs(v)<108+r;
   }
   if(q.id===305)return Math.abs(dx*.9664+dz*.2571-15)<42+r&&Math.abs(dz*.9664-dx*.2571)<171+r;
   return dx*dx+dz*dz<(q.range+r)**2;
  });
 }
 function init(){
  for(const q of all){
   q.base=height(q.x,q.z);
   const h=q.h||((tiers[q.id]||trim[q.id]||0)*7+10),d=q.h?Math.max(180,h*1.48):q.range>90?380:125;
   q.aim=q.id===452?97:q.id===450?10:h*.5;
   q.y=q.base+Math.max(130,h+80);
   const x=q.x+d*.55,z=q.z+d*.835;
   q.preview={x,z,y:Math.max(height(x,z)+37,q.base+(q.h?h*.66+12:q.range>90?170:h*.57+18)),yaw:Math.atan2(.55,-.835)};
   if(q.id===409){q.view=[30,149,48];q.aim=5}
   if(q===yasukuni)q.views=approachViews(q);
   if(q===asakusa){
    const {x,base}=q,z=q.z+thunderZ;
    q.gateView={name:q.name+' 雷門',x,z,base,aim:5.4,eye:{x,y:base+3.62,z:z+16.2},
     preview:{x,y:base+76,z:z+53,yaw:Math.PI}};
   }
   if(q.id===517)q.aim=14;
   if(q.shrineStyle==='ise'){q.view=[32,110,39];q.aim=2}
   if(q.id===59)q.view=[-100,45,79];
   if(q.id===29)q.view=[87,57,59];
   if(q.id===92||q.id===44)q.view=[98,-56,72];
   if(q.view){
    const [dx,dz,dy]=q.view;
    q.preview={x:q.x+dx,z:q.z+dz,y:Math.max(height(q.x+dx,q.z+dz)+10,q.base+dy),yaw:Math.atan2(dx,-dz)};
   }
  }
 }
 function floor(x,z,flight,radius=0){
  const list=bins.get(key(x,z));let top=-Infinity;
  if(list)for(const q of list){
   const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz);
   if(flight){
    const reach=q.approach?Math.min(d-183,q.approach(dx,dz)):
     q.id===453?Math.max(0,Math.abs(dx*.33349-dz*.94275)-Math.max(0,d-600)*.54,d-1210):d-q.range;
    top=Math.max(top,q.base+(q.h||55)-.38*Math.max(0,reach-24));
   }
   else if(d<q.range+radius){
    if(!q.sample)make(q,low);
    top=Math.max(top,q.base+q.sample(dx,dz,radius));
   }
  }
  return top;
 }
 function attach(scene,soft,tintLandmark,budget){
  low=soft;
  function release(q){
   if(q.id===301)delete scene.userData.skyTree;
   if(q.id===302)delete scene.userData.redTower;
   q.people?.dispose();q.people=null;
   q.root.removeFromParent();q.root.children[0].geometry.dispose();q.root=q.sample=null;
  }
  function show(q,compact){
   if(q.root&&compact!==q.compact)release(q);
   if(!q.root)make(q,compact);
   if(q.root.parent!==scene){tintLandmark?.(q.root);scene.add(q.root)}
   if(q.id===301)scene.userData.skyTree=q.root.position;
   if(q.id===302)scene.userData.redTower=q.root.position;
   q.root.visible=true;
  }
  return p=>{
   let next=null,score=Infinity,detail;
   for(const q of all){
    // Keep skyline silhouettes at long range. Small sites need only
    // a few kilometres, with a margin to avoid rebuilding on each turn.
    const limit=q.approach?(soft?1766:3266):q.shrineStyle?(soft?1000:2100):(q.regional||q.venue)&&q.h<90
     ?(soft?1400:5400)+q.range*2
     :soft?2800:q.id===301||q.id===302?19700:12500;
    const reach=budget&&q.id!==301&&q.id!==302?Math.min(limit,q.h>=150?7900:q.h>=90?5200:3100+q.range):limit;
    const d=Math.hypot(q.x-p.x,q.z-p.z,q.base-p.y);
    if(d<reach+(q.root?.parent===scene?240:0)){
     // Keep the same skyline at a distance but omit fine mullions and vents.
     // Separate thresholds prevent rebuilds while hovering near the boundary.
     const detailed=q.root&&!q.compact;
     const compact=low||(budget?!detailed&&(budget.fast||d>Math.max(q.range+180,760)):
      q.shrineStyle?d>(detailed?980:840):
      (q.id===227||q.id===310||q.id===466||q.id===455||q.id===517)&&d>(detailed?1840:1560));
     if(!q.root||compact!==q.compact||q.root.parent!==scene){
      // Re-evaluate priority each frame instead of queuing stale meshes
      // during fast travel. Keep the old LOD visible until replacement.
      if(budget&&d>q.range+120){
       if(d<score){next=q;score=d;detail=compact}
       continue;
      }
      show(q,compact);
      if(budget)budget.used=true;
     }
     if(!soft&&q.id===307){
      const near=Math.hypot(q.x-p.x,q.z-p.z,q.base-p.y)<385;
      if(near&&!q.people)q.people=crossingCrowd(q.root);
      q.people?.tick(p.time??0,near);
     }
    }else if(q.root)release(q);
   }
   if(next&&!budget.used){show(next,detail);budget.used=true}
  };
 }
 return {castles,sights,relief,reserve,init,attach,floor,
  ceiling(x,z){
   const dx=Math.abs(x-asakusa.x),dz=z-asakusa.z-thunderZ;
   if(dx<2.14&&Math.abs(dz)<5.04)return Math.abs(dz-1.26)<2.23?asakusa.base+2:asakusa.base+6.47;
   return Math.max(bridgeCeiling(rainbow,x,z),approachCeiling(yasukuni,x,z));
  }};
}

// Index the actual top triangles in local metres, so a roof can be landed
// on at the eaves, ridge or steps without treating an entire site as a box.
// Highest point of an edge clipped to the horizontal contact circle.
function edgeHeight(x,z,y,dx,dz,dy,r2){
 const d=dx*dx+dz*dz,along=-(x*dx+z*dz);
 const discriminant=along*along-d*(x*x+z*z-r2);
 if(discriminant<0||!d)return -Infinity;
 const span=Math.sqrt(discriminant);
 if(along+span<0||along-span>d)return -Infinity;
 return y+dy*(dy>=0?Math.min(1,(along+span)/d):Math.max(0,(along-span)/d));
}
function roofIndex(geo){
 const cells=new Map(),pos=geo.attributes.position,idx=geo.index.array;
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k],b=idx[k+1],c=idx[k+2],x=pos.getX(a),z=pos.getZ(a),y=pos.getY(a);
  const bx=pos.getX(b)-x,bz=pos.getZ(b)-z,cx=pos.getX(c)-x,cz=pos.getZ(c)-z;
  const det=bx*cz-bz*cx;if(det>=-1e-6)continue;
  const by=pos.getY(b)-y,cy=pos.getY(c)-y;
  const gx=(by*cz-cy*bz)/det,gz=(cy*bx-by*cx)/det,len=Math.hypot(gx,gz)||1;
  const plane={x,z,y,bx,bz,by,cx,cz,cy,det,gx:gx/len,gz:gz/len,max:y+Math.max(0,by,cy)};
  for(let i=Math.floor((x+Math.min(0,bx,cx))/8);i<=Math.floor((x+Math.max(0,bx,cx))/8);i++)
   for(let j=Math.floor((z+Math.min(0,bz,cz))/8);j<=Math.floor((z+Math.max(0,bz,cz))/8);j++){
    const id=i*512+j;
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(plane);
   }
 }
 return (x,z,r=0)=>{
  let top=-Infinity;
  // A clipped triangle reaches its maximum either on an edge or at
  // the uphill point of the circle. This also catches very thin spires.
  for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
   for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
    const planes=cells.get(i*512+j);
    if(!planes)continue;
    for(const p of planes){
     if(p.max<=top)continue;
     const {bx,bz,by,cx,cz,cy,det}=p,dx=x-p.x,dz=z-p.z;
     const a=dx+p.gx*r,b=dz+p.gz*r,u=(a*cz-b*cx)/det,v=(b*bx-a*bz)/det;
     if(u>=-1e-5&&v>=-1e-5&&u+v<1.00001){
      top=Math.max(top,p.y+u*by+v*cy);
     }else if(r){
      top=Math.max(top,p.y+edgeHeight(-dx,-dz,0,bx,bz,by,r*r),
       p.y+edgeHeight(-dx,-dz,0,cx,cz,cy,r*r),
       p.y+edgeHeight(bx-dx,bz-dz,by,cx-bx,cz-bz,cy-by,r*r));
     }
    }
   }
  return top;
 };
}
function make(q,low){
 q.compact=low;
 const g=q.root=new T.Group();
 if(q.venue)drawVenue(g,q,low);else if(q.regional)drawLandmark(g,q,low);else if(q.metro)drawTokyo(g,q,low);else if(q.h)spire(g,q);else fort(g,q);
 bake(g,true,true);
 // Compute collision planes only when a character actually comes close.
 q.sample=(x,z,r)=>{
  q.sample=roofIndex(g.children[0].geometry);
  return q.sample(x,z,r);
 };
 g.position.set(q.x,q.base,q.z);g.name=q.name;
}

const steel=0xcad1c8,glass=0x557a8c,white=0xf9f3df,stone=0x888576,timber=0x553c2a;
const taper=new Map();
function slope(g,c,x,y,z,w,h,d,t){
 if(!taper.has(t))taper.set(t,new T.CylinderGeometry(t,1,1,4,1,false,Math.PI/4));
 shape(g,taper.get(t),c,x,y+h/2,z,w*Math.SQRT1_2,h,d*Math.SQRT1_2);
}
function fort(g,q){
 const n=q.id,black=[29,64,70,73,92].includes(n);
 const tile=n===44||n===54?0x537f73:n===100?0xbe522a:n===12?0x733d30:0x35444d;
 const walls=n===100?0xb44124:black?0x343537:white;
 const bank=(x,z,w,d,y,top)=>{
  slope(g,stone,x,y-5,z,w,top-y+5,d,.8);
  box(g,0x839453,x,top,z,w*.8,.16,d*.8);
 };
 function span(x,z,X,Z,c,w,y,h){
  box(g,c,(x+X)/2,y,(z+Z)/2,w,h,Math.hypot(x-X,z-Z)+w*.19,0,Math.atan2(X-x,Z-z));
 }
 function keep(x,z,y,count,w,high){
  const rise=high/count;
  for(let i=0;i<count;i++){
   const size=w*(1-.49*i/count),d=size*.81,lo=y+i*rise,edge=lo+rise*.63;
   box(g,walls,x,(lo+edge)/2,z,size,edge-lo,d);
   const roofWidth=size+3;
   if(black)box(g,white,x,edge-rise*.21,z,size+.08,rise*.26,d+.08);
   if(n===23&&i===count-1&&w===20){
    const deck=size+2.7,side=d+2.7;
    box(g,0x494339,x,lo+.17,z,deck,.34,side);
    for(const s of [-1,1]){
     box(g,timber,x,lo+1.32,z+s*side/2,deck+.18,.17,.19);
     box(g,timber,x+s*deck/2,lo+1.32,z,.19,.17,side);
     for(let m=-6;m<=6;m++){
      box(g,timber,x+m*deck/12,lo+.8,z+s*side/2,.13,1.12,.13);
      box(g,timber,x+s*deck/2,lo+.8,z+m*side/12,.13,1.12,.13);
     }
    }
   }
   for(const side of [-1,1]){
    for(let j=-2;j<=2;j++){
     box(g,0x202b32,x+j*size*.154,lo+.39*rise,z+side*d*.501,.067*size,.21*rise,.12);
     box(g,0x202b32,x+side*size*.501,lo+.39*rise,z+j*d*.154,.12,.21*rise,.061*d);
    }
    if(i===count-1||i%2===0){
     const vz=z+side*d*.52;
     slope(g,i===count-1?white:walls,x,lo+.48*rise,vz,size*.52,rise*.4,2,.04);
     for(const sign of [-1,1])box(g,tile,x+sign*size*.13,lo+.691*rise,vz,size*.32,.42,2.46,-sign*.54);
    }
   }
   box(g,black?white:0xe1d6bd,x,edge-.35,z,size+.31,.35,d+.32);
   slope(g,tile,x,edge,z,roofWidth,rise*.37,d+3,i===count-1?.11:.62);
   box(g,tile,x,edge,z,roofWidth,.28,d+3);
   if([29,44,54,59,92].includes(n)){
    box(g,white,x,edge-.22,z,roofWidth-.36,.18,d+2.63);
    for(const s of [-1,1]){
     for(const u of [-1,1]){
      const px=x+s*(size*.52),pz=z+u*d*.218;
      slope(g,white,px,lo+rise*.49,pz,size*.27,rise*.35,d*.34,.07);
      for(const k of [-1,1])box(g,tile,px,lo+rise*.664,pz+k*d*.089,size*.31,.28,d*.221,0,0,k*.49);
     }
    }
   }
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const a=new T.Vector3(x+sx*roofWidth/2,edge+.22,z+sz*(d+3)/2);
    const b=new T.Vector3(x+sx*roofWidth*(i===count-1?.055:.31),edge+rise*.37,z+sz*(d+3)*(i===count-1?.055:.31));
    const m=a.clone().lerp(b,.5),v=b.sub(a);
    box(g,0x536468,m.x,m.y,m.z,.32,v.length(),.32).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    box(g,tile,a.x-sx*.64,edge+.25,a.z,1.55,.26,.4,sx*.29);
   }
   if(i===count-1){
    box(g,tile,x,lo+rise,z,size*.71,.46,.64);
    for(const s of [-1,1])box(g,0xd8ae49,x+s*size*.32,lo+rise+.48,z,.54,1,.59,s*.35);
   }
  }
 }
 if(n===2||n===129){
  const r=n===2?202:116;
  for(let i=0;i<10;i++){
   const pt=j=>[Math.sin(j*Math.PI/5)*r*(j%2?.56:1),Math.cos(j*Math.PI/5)*r*(j%2?.56:1)];
   const [x,z]=pt(i),[X,Z]=pt(i+1);
   span(x,z,X,Z,0x437583,r*.146,1.05,2.6);
   span(.87*x,.87*z,.87*X,.87*Z,stone,r*.097,2.1,6);
   span(.87*x,.87*z,.87*X,.87*Z,0x779752,r*.093,5.26,.45);
  }
  if(n===2)keep(0,0,0,1,28,9);
  return;
 }
 if(n===53||n===100){
  bank(0,0,82,61,0,3);
  keep(0,0,3,n===100?2:1,32,n===100?16:10);
  for(const i of [-1,1])keep(i*24,10,3,1,14,8);
  if(n===100){
   for(const s of [-1,1]){
    box(g,0xc03314,s*4,6,22,1.27,7,1.27);
    box(g,0xe4b355,s*4,8.4,22,2,.5,2);
   }
   for(let j=0;j<2;j++)slope(g,tile,0,8+j*2.1,22,14-j,1.44,6,.46);
  }
  return;
 }
 const count=tiers[n]||trim[n];
 if(count){
  const w=trim[n]?11:n===23?20:count*3.7+8,h=n===23?27.2:n===59?31.5:n===44?36:count*6.6;
  bank(0,0,82,68,0,2);
  slope(g,stone,0,2,0,w+12,7,w*.81+12,.76);
  for(let k=0;k<4;k++)slope(g,0x726f62,0,2+k*1.7,0,(w+12)*(1.01-.058*k),.18,(w*.81+12)*(1.01-.058*k),1);
  keep(0,0,9,count,w,h);
  function wing(x,z,size,levels,tall){
   slope(g,stone,x,1,z,size+9,7,size+9,.8);
   keep(x,z,8,levels,size,tall);
  }
  function passage(x,z,X,Z,y=9){
   span(x,z,X,Z,stone,6,4,8);
   span(x,z,X,Z,walls,4,y,4);
   span(x,z,X,Z,tile,5.2,y+2.33,1.1);
  }
  if(n===59){ // Himeji: an enclosed court with three smaller keeps.
   for(const [x,z] of [[-23,0],[-23,-20],[0,-20]])wing(x,z,11,3,16);
   passage(-23,-20,0,-20);passage(-23,-20,-23,0);
   passage(-23,0,-12,0);passage(0,-20,0,-9);
   for(const z of [-26,23]){
    box(g,white,0,3.7,z,63,4,2.5);
    box(g,tile,0,5.82,z,64,.6,3);
    for(let i=-8;i<=8;i++)box(g,0x30373a,i*3.35,4,z,.51,.69,2.61);
   }
   return;
  }
  if(n===29){ // Matsumoto: northwest tower and the red moon-viewing balcony.
   shape(g,new T.CylinderGeometry(1,1,1,36),0x417779,0,-.34,28,57,1.44,24);
   wing(-14,-21,13,3,16);passage(-14,-18,-6,-7);
   wing(19,3,11,2,12);passage(12,3,19,3);
   keep(19,14,7,1,12,6);
   box(g,stone,19,4,14,14,7,12);
   box(g,0xc83920,19,9,20,14,.29,.38);
   for(let i=-6;i<=6;i++)box(g,0xbc3820,19+i,8.2,20,.17,1.63,.19);
   return;
  }
  if(n===92||n===44){
   wing(-9,-23,n===44?15:17,3,n===44?17:22);
   passage(-9,-18,-4,-9);
  }
  if(n===54||n===44){
   for(const s of [-1,1]){
    const x=s*w*.193;
    box(g,0xebbb37,x,9+h+1.04,0,.89,2.28,1.21,s*.48);
    box(g,0xf4c94b,x-s*.63,9+h+2,0,1.34,.7,1.11,-s*.2);
    if(n===54){
     box(g,0x242b31,0,h+5.64,s*6.33,15,2.9,.4);
     for(let i=-4;i<=4;i++)box(g,0xeabb4a,i*1.75,h+5.58,s*6.6,.31,2.81,.2);
    }
   }
  }
  for(const i of [-1,1]){
   const x=26*i;
   box(g,white,x,3.48,-4,2.1,3.1,34);
   box(g,tile,x,5.17,-4,2.82,.52,34);
   if(n===81||i===1&&n===23)keep(x,14,2,2,11,11);
  }
  if(n===23)box(g,white,18,4,10,12,4,4);
  return;
 }
 const steep=q.type==='山城'||n===56,earth=[1,5,7,15,16,18,20,24,40,46,88,119,120,121].includes(n);
 const stonework=earth?0x827b50:stone;
 for(let i=-1;i<=1;i++){
  const x=steep?i*26:0,z=steep?i*11:0,w=steep?39:92-i*23,d=steep?36:78-i*19;
  const y=steep?9-4*Math.abs(i):(i+2)*2.1;
  slope(g,stonework,x,-15,z,w,y+15,d,.8);
  box(g,earth?0x93a65b:0x899054,x,y,z,w*.8,.15,d*.8);
  if(!steep&&i<1)continue;
  for(const s of [-1,1]){
   box(g,stonework,x+s*w*.36,y+.61,z,1.8,1.4,d*.74);
   box(g,stonework,x+s*w*.223,y+.61,z+d*.36,w*.29,1.4,1.8);
  }
  box(g,stonework,x,y+.6,z-d*.36,w*.74,1.3,1.9);
  if(!earth)for(let j=-2;j<=2;j++)box(g,0xb3aa96,x+j*3.1,y+.23,z-5,1.04,.36,1.03);
 }
 if([21,25,69,89,97].includes(n)){
  for(const s of [-1,1])box(g,timber,s*4,9,14,1.2,6,2.7);
  slope(g,tile,0,12,14,14,3,7,.3);
 }
}

function spire(g,q){
 const n=q.id,h=q.h,red=0xc34431;
 if([202,209,214,215,217,218].includes(n)){
  function facade(x,z,y,w,d,top,c){
   box(g,c,x,(y+top)/2,z,w,top-y,d);
   for(let j=y+4;j<top;j+=5)box(g,steel,x,j,z,w+.22,.64,d+.22);
   for(const s of [-1,1])box(g,steel,x+s*(w/2-1),.5*(y+top),z,2,top-y,d+1);
  }
  if(n===215){for(let i=0;i<19;i++)facade(0,0,i*4,103-i*5.3,24,i*4+4,glass);return}
  if(n===217){
   for(const s of [-1,1])facade(23*s,0,0,29,32,h,glass);
   facade(0,0,h-23,75,33,h-5,steel);
   cyl(g,glass,0,h-4,0,13,7);
   for(const s of [-1,1])box(g,steel,s*12,63,0,3,138,4,s*.45);
  }else if(n===209||n===214)facade(0,0,0,23,20,h,glass);
  else for(let i=0;i<3;i++)facade(0,0,h*i/3,64-i*9,54-i*7,h*(i+1)/3,glass);
  return;
 }
 const k=n===206||n===210||n===212?red:steel;
 if(n===207)for(let i=0;i<9;i++)box(g,i%2?glass:white,0,i*4+2,0,42,4,42);
 const deck=n===222?91:n===210?90:n===211?93:n===207?100:h*.79;
 const r=n===222?17:n===206?10:8;
 if(n===207||n===222)cyl(g,white,0,deck*.5,0,5.2,deck);
 else for(let i=0;i<12;i++){
  const a=i*Math.PI/6,angle=n===206?2.35:.45;
  const pt=(b,l,y)=>new T.Vector3(l*Math.sin(b),y,l*Math.cos(b));
  const p=pt(a,n===206?15:14,0);
  for(const s of [-1,1]){
   const b=pt(a+s*angle,r*.91,deck),m=b.clone().lerp(p,.5),d=b.clone().sub(p);
   box(g,k,m.x,m.y,m.z,1.12,d.length(),1.12).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
 }
 cyl(g,steel,0,deck,0,r,12);
 for(let j=-1;j<=1;j++)cyl(g,glass,0,deck+j*3.6,0,r+.2,2.65);
 cyl(g,k,0,deck+6,0,r+1.2,1.5);
 for(let i=0;i<6;i++)cyl(g,i%2?white:k,0,deck+(h-deck)*(i+.5)/6,0,2.2-i*.33,(h-deck)/6);
}
