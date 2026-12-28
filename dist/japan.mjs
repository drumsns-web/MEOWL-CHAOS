import {monuments} from './sights.mjs';
import {enoshima,islandHeight} from './enoshima.mjs';
import {airports} from './airports.mjs';
import {aerialJapan,landscapeGrain} from './aerial.mjs';
import {urbanJapan} from './city.mjs';
import {countryside} from './rural.mjs';
import {flightImagery} from './imagery.mjs';
import {terrainRings} from './terrain.mjs';
import * as T from './vendor/three.module.min.js';
import {terrain,towns} from './japan-data.mjs';

// Local metres on a spherical azimuthal equidistant projection, +Z south.
const rad=Math.PI/180,R=6371000,lat0=33.5*rad,lon0=136.1*rad;
const sin0=Math.sin(lat0),cos0=Math.cos(lat0);
export function projectJapan(lat,lon){
 const b=lat*rad,l=lon*rad-lon0,s=Math.sin(b),c=Math.cos(b),q=c*Math.cos(l);
 const arc=Math.acos(Math.min(1,sin0*s+cos0*q)),k=arc?R*arc/Math.sin(arc):R;
 return {x:k*c*Math.sin(l),z:k*(sin0*q-cos0*s)};
}
// The same inverse is used for terrain samples, the chart and external links.
// Reuse radians in the height sampling loop to avoid per-vertex allocations.
function inverseJapan(x,z,out){
 const d=Math.sqrt(x*x+z*z)||1,angle=d/R,s=Math.sin(angle),c=Math.cos(angle);
 out.lat=Math.asin(c*sin0-z*s*cos0/d);
 out.lon=lon0+Math.atan2(x*s,d*cos0*c+z*sin0*s);
 return out;
}
export function coordinatesJapan({x,z}){
 const {lat,lon}=inverseJapan(x,z,{});
 return {lat:lat/rad,lon:lon/rad};
}
const fuji=projectJapan(35.36063,138.72736);
const capitals='札幌 青森 盛岡 仙台 秋田 山形 福島 水戸 宇都宮 前橋 さいたま 千葉 東京 横浜 新潟 富山 金沢 福井 甲府 長野 岐阜 静岡 名古屋 津 大津 京都 大阪 神戸 奈良 和歌山 鳥取 松江 岡山 広島 山口 徳島 高松 松山 高知 福岡 佐賀 長崎 熊本 大分 宮崎 鹿児島 那覇'.split(' ');
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;

function decode(encoded){
 const str=atob(encoded),cells=new Uint16Array(65536);
 let i=0,k=0,h=0;
 function read(){
  let v=0,shift=0,c;
  do{c=str.charCodeAt(i++);v|=(c&127)<<shift;shift+=7}while(c&128);
  return v;
 }
 while(i<str.length){
  const v=read();
  if(!v)k+=read();
  else cells[k++]=h+=(v&1)?v>>1:-(v>>1);
 }
 return cells;
}
export function destinationMatch(site,query){
 const text=[site.pref,site.name,site.name?.replace(/\s/g,''),site.iata,site.icao,site.aliases,site.name==='東京'?'新宿区':''].join(' ');
 return query.normalize('NFKC').toUpperCase().trim().split(/\s+/).every(word=>
   text.includes(word)||text.includes(word.replace(/(空港|飛行場|市)$/,'')||word));
}
// iPadOS may report a desktop platform and a fine primary pointer with a trackpad.
export function mobileJapan(){
 const device=globalThis.navigator;
 return !!globalThis.matchMedia?.('(pointer: coarse)').matches||
  (device?.maxTouchPoints>1&&/iPad|iPhone|MacIntel|Android/.test(device.platform+' '+device.userAgent));
}
export function makeJapan(showObjects=true){
 // All optional scenery shares one switch, including meshes created by late tile responses.
 const scenery=new T.Group();
 scenery.name='日本の立体物';
 scenery.visible=showObjects;
 const lighthouse=enoshima(projectJapan);
 const base=[],detail=[];
 for(const [level,x,y,data] of terrain)(level===8?base:detail)[x+(y<<10)]=decode(data);
 function pixel(grid,x,y){
  return grid[(x>>8)+((y>>8)<<10)]?.[(x&255)+((y&255)<<8)]??0;
 }
 function sample(grid,u,v){
  const i=Math.floor(u),j=Math.floor(v);
  return mix(mix(pixel(grid,i,j),pixel(grid,i+1,j),u-i),
    mix(pixel(grid,i,j+1),pixel(grid,i+1,j+1),u-i),v-j);
 }
 const sampleLocation={},places=monuments(projectJapan,height);
 function height(x,z,uv,i){
  const {lat,lon}=inverseJapan(x,z,sampleLocation);
  const u=65536*(.5+lon/(2*Math.PI)),v=65536*(.5-Math.asinh(Math.tan(lat))/(2*Math.PI));
  if(uv?.setXY)uv.setXY(i,u/16-3600,v/16-1600);
  let h=sample(base,u-.5,v-.5);
  const r2=(x-fuji.x)**2+(z-fuji.z)**2;
  if(r2<27000**2){
   const r=Math.sqrt(r2);
   h=mix(h,sample(detail,4*u-.5,4*v-.5),ease((27000-r)/4500));
   h=Math.max(h,3776-.61*r);
  }
  if(Math.abs(x-lighthouse.x)<2100&&Math.abs(z-lighthouse.z)<1800)
   h=islandHeight(u,v,h,(x-lighthouse.x)**2+(z-lighthouse.z)**2);
  return places.relief(x,z,u,v,h);
 }
 places.init();
 const cities=towns.map(([pref,name,lat,lon])=>({pref,name,...projectJapan(lat,lon)}));
 const sites=[{...fuji,name:'富士山',tint:0xd0854d},...cities.filter(a=>
   capitals.includes(a.name.slice(0,-1))&&a.name.endsWith('市')||['新宿区','稚内市','石垣市','佐渡市','函館市','釧路市','北九州市','屋久島町','小笠原村','松本市','高山市'].includes(a.name)
 ).map(a=>({...a,name:a.name==='新宿区'?'東京':a.name.slice(0,-1)}))];
 // Airport markers are separate from the towns used by the fallback city renderer.
 const seats=sites.filter(s=>capitals.includes(s.name));
 const fields=airports.map(([pref,name,lat,lon,iata,icao,aliases])=>({
   ...projectJapan(lat,lon),pref,name,iata,icao,aliases,airport:true,tint:0xb3702c
 }));
 sites.push(lighthouse);
 for(const q of [...sites,...fields])Object.assign(q,{waypoint:true,y:Math.ceil(height(q.x,q.z))+130});
 function place(x,z){
  for(const q of places.sights)if((q.metro||q.regional||q.venue)&&
   ((x-q.x)**2+(z-q.z)**2<Math.min(110,q.range+24)**2||q.approach?.(x-q.x,z-q.z)<=0))
   return q.pref+' '+q.name;
  if((x-lighthouse.x)**2+(z-lighthouse.z)**2<510**2)return '神奈川県 藤沢市 江の島'+(height(x,z)<.5?'沖':'');
  if((x-fuji.x)**2+(z-fuji.z)**2<5500**2)return '富士山';
  let near,dist=Infinity;
  for(const a of cities){
   const d=(x-a.x)**2+(z-a.z)**2;
   if(d<dist){near=a;dist=d}
  }
  if(dist>120000**2)return '海上';
  return near.pref+' '+near.name+(height(x,z)>.3?'付近':'沖');
 }
 const {chart,render:renderChart,tint,snowCover}=aerialJapan(height,cities,sites.filter(s=>!s.landmark));

 const urban=urbanJapan(projectJapan,height,lighthouse,places),towns3D=districts(sites,height,urban,places);
 let country;
 // Radius queries use the same polygons, roof triangles and live tiles
 // as the visible scenery. Keep them separate from the terrain altitude.
 const obstacle=(x,z,r=0)=>!scenery.visible?-Infinity:Math.max(towns3D.roof(x,z,r),
  urban.floor(x,z,false,r),country?.floor(x,z,false,r)??-Infinity);
 const above=(x,z)=>Math.max(height(x,z),obstacle(x,z));
 const flightFloor=(x,z)=>!scenery.visible?-Infinity:Math.max(towns3D.flightFloor(x,z),urban.floor(x,z,true),country?.floor(x,z,true)??-Infinity);
 // Use the same body radius on descent and when approaching from the
 // side, so landing beside a wall never strands the bird inside it.
 const body=.52;
 function footing(x,z,y=Infinity){
  const ground=height(x,z);
  if(!scenery.visible||y<places.ceiling(x,z))return ground;
  return Math.max(ground,obstacle(x,z,body));
 }
 function blocks(x,z,y,walking){
  if(!scenery.visible||y<places.ceiling(x,z))return false;
  const roof=obstacle(x,z,body);
  return roof>y+(walking?.32:.08)&&roof>height(x,z)+.05;
 }
 function tightSpace(x,z,y,heading){
  if(!scenery.visible||y<places.ceiling(x,z))return false;
  const dx=1.05*Math.cos(heading),dz=1.05*Math.sin(heading);
  return obstacle(x+dx,z+dz,.62)>y+.28||obstacle(x-dx,z-dz,.62)>y+.28;
 }
 const bridgeCeiling=(x,z)=>scenery.visible?places.ceiling(x,z):-Infinity;
 const pilgrimage=places.sights.filter(q=>q.sacred);
 return {pilgrimage,scenery,height,obstacle,get revision(){return urban.revision+(country?.version??0)},footing,blocks,tightSpace,bridgeCeiling,place,sites,seats,castles:places.castles,sights:[lighthouse,...places.sights],airports:fields,chart,renderChart,tint,snowCover,fuji,towns3D,urban,above,flightFloor,
  build(scene,soft,surface){
   scene.add(scenery);
   country=soft?null:countryside(scenery,height,projectJapan,urban,places);
   return buildJapan.call(this,scene,soft,surface,country);
  },
   spawn:{x:fuji.x+4500,z:fuji.z+19100,y:1880,yaw:Math.PI-.23,hold:true,lift:1000,craft:'rotor'}};
}

function buildJapan(scene,soft,surface,country){
 const {height,scenery}=this,localTown=new T.Vector2(1e7,1e7);
 const districts=this.towns3D.list;
 let grain;
 if(!soft){
  grain=new T.DataTexture(landscapeGrain(),512,512);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.generateMipmaps=true;grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;grain.needsUpdate=true;
 }
 const mobile=mobileJapan();
 const budget=mobile?{used:false,fast:false,x:NaN,z:NaN}:null;
 const imagery=soft?null:flightImagery(this.urban,country,scenery,projectJapan,budget);
 const tile=new T.Vector2(),coord={setXY(i,x,y){tile.set(x+3600,y+1600)}};
 const update=terrainRings(scene,soft,surface,height,'日本列島',(mesh,step)=>{
  if(grain&&step<=2048){
    const g=mesh.geometry;
    g.setAttribute('aerial',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    cityStreets(mesh.material,localTown,grain,imagery);
   }
 },this.tint,{staticTerrain:true,mobile});
 scene.userData.japan=true;scene.userData.paint=0;
 if(scene.fog){scene.fog.near=1200;scene.fog.far=19500}
 scene.userData.alpineRange=2800000;
 const skyline=cityView(scenery,this.towns3D,soft,this.urban,imagery,budget);
 return {scene,scenery,imagery,urban:this.urban,trees:[],groundAt:height,above:this.above,perchAt:()=>null,
  change(i){scene.userData.paint=i},drawView(){},
  tick(dt,p){
   if(budget){
    // A map jump should immediately reveal the destination in detail.
    const travel=Math.hypot(p.x-budget.x,p.z-budget.z);
    budget.fast=travel<800&&travel>Math.max(.001,dt)*(budget.fast?155:230);
    budget.x=p.x;budget.z=p.z;budget.used=false;
   }
   if(scenery.visible)skyline(p);
   if(imagery){height(p.x,p.z,coord,0);imagery.tick(dt,p,tile)}
   const town=scenery.visible?districts.find(c=>Math.abs(c.site.x-p.x)<4200&&Math.abs(c.site.z-p.z)<4200&&!c.covered()):null;
   localTown.set(town?.site.x??1e7,town?.site.z??1e7);
   update(p);
   return .4;
  }};
}

// Static fallback for cities without locally available building outlines.
const block=68,radius=14*block;
function districts(sites,height,urban,places){
 const regions=new Map(),list=[];
 const bucket=(x,z)=>Math.floor(x/4096)+Math.floor(z/4096)*4096;
 for(const [seed,site] of sites.entries()){
  if(!site.pref||site.landmark||['東京','大阪','名古屋','横浜','札幌','北九州','さいたま','那覇','新潟','熊本'].includes(site.name))continue;
  const city={site,seed,blocks:null};
  height(site.x,site.z,{setXY(i,u,v){city.tileX=Math.floor((u+3600)*4);city.tileY=Math.floor((v+1600)*4)}});
  city.covered=()=>urban.covered(city.tileX,city.tileY);
  list.push(city);
  for(const k of new Set([-1800,1800].flatMap(x=>[-1800,1800].map(z=>bucket(site.x+x,site.z+z))))){
   if(!regions.has(k))regions.set(k,[]);
   regions.get(k).push(city);
  }
 }
 function streets(city){
  if(city.blocks)return city.blocks;
  const {site,seed}=city;
  let state=(seed+1)*371;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const size=({大阪:.93,名古屋:.82,横浜:.86,札幌:.7,福岡:.66,神戸:.64,広島:.58,仙台:.6,
   小笠原:.08,屋久島:.09,佐渡:.14,石垣:.21,稚内:.22,高山:.22,京都:.32})[site.name]??.42;
  const cells=city.blocks=new Map();
  for(let j=-14;j<14;j++)for(let i=-14;i<14;i++){
   const x=(i+.5)*block,z=(j+.5)*block,d=Math.hypot(x,z)/radius;
   const density=1-ease((d-.2)/.8);
   if(rand()>=density*(.6+.4*size)||((i===0||i===-1)&&j%6===3))continue;
   const X=x+site.x,Z=z+site.z,w=22+rand()*27,l=21+rand()*29;
   if(places.reserve(X,Z,25))continue;
   const ys=[height(X-w/2,Z-l/2),height(X+w/2,Z-l/2),height(X-w/2,Z+l/2),height(X+w/2,Z+l/2)];
   const base=Math.min(...ys),street=Math.max(...ys);
   if(base<.4||street-base>7)continue;
   const floors=Math.round(2+rand()*5+(size*size*63+5)*density*density*rand()**3);
   const top=street+floors*3.7;
   cells.set(i+j*32,{x,z,w,l,base:base-2,top,tone:Math.floor(rand()*6),penthouse:floors>10&&rand()<.7});
  }
  return cells;
 }
 function roof(x,z,r=0){
  const row=regions.get(bucket(x,z));
  let top=-Infinity;
  if(row)for(const c of row){
   if(c.covered())continue;
   const dx=x-c.site.x,dz=z-c.site.z;
   if(Math.abs(dx)>=radius+r||Math.abs(dz)>=radius+r)continue;
   const cells=streets(c);
   for(let i=Math.floor((dx-r)/block);i<=Math.floor((dx+r)/block);i++)
    for(let j=Math.floor((dz-r)/block);j<=Math.floor((dz+r)/block);j++){
     const b=cells.get(i+32*j);
     if(!b)continue;
     const u=Math.abs(dx-b.x),v=Math.abs(dz-b.z);
     if(Math.max(0,u-b.w/2)**2+Math.max(0,v-b.l/2)**2>r*r)continue;
     const extra=b.penthouse&&Math.max(0,u-b.w*.21)**2+Math.max(0,v-b.l*.21)**2<=r*r;
     top=Math.max(top,b.top+(extra?4:0));
    }
  }
  return top;
 }
 const above=(x,z)=>Math.max(height(x,z),roof(x,z));
 // A gradual approach envelope gives the entire craft room to clear a
 // rooftop. Low hover and landing still sample the true roof footprint.
 function flightFloor(x,z){
  const row=regions.get(bucket(x,z));
  let floor=-Infinity;
  if(row)for(const city of row){
   if(city.covered())continue;
   const dx=x-city.site.x,dz=z-city.site.z;
   if(Math.abs(dx)>1800||Math.abs(dz)>1800)continue;
   for(const b of streets(city).values()){
    const distance=Math.max(0,Math.abs(dx-b.x)-b.w/2-24,Math.abs(dz-b.z)-b.l/2-24);
    floor=Math.max(floor,b.top+(b.penthouse?4:0)-distance*.38);
   }
  }
  return floor;
 }
 return {list,streets,roof,above,flightFloor};
}

// Paint avenues on the terrain itself, avoiding a second surface that
// would flicker or cut through slopes. Narrow markings fade with distance.
function cityStreets(material,localTown,grain,imagery){
 const alpine=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'japan-avenues';
 material.onBeforeCompile=shader=>{
  alpine(shader);
  shader.uniforms.localTown={value:localTown};
  shader.uniforms.grainMap={value:grain};
  shader.vertexShader='uniform vec2 localTown; varying vec2 groundUV; varying vec2 avenue; varying float dry;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 earth=(modelMatrix*vec4(position,1.)).xz;
   groundUV=earth/2560.;
   avenue=earth-localTown;
   dry=smoothstep(.35,2.,position.y);`);
  shader.fragmentShader='uniform sampler2D grainMap; varying vec2 groundUV; varying vec2 avenue; varying float dry;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 detail=texture2D(grainMap,groundUV).rgb-.5;
   vec3 patchwork=texture2D(grainMap,mat2(0.31,-0.17,0.17,0.31)*groundUV).rgb-.5;
   vec3 cover=diffuseColor.rgb;
   float fields=smoothstep(.07,.18,cover.r)*(1.-smoothstep(.11,.2,cover.b));
   float roofs=smoothstep(.19,.3,cover.b)*(1.-smoothstep(.32,.47,cover.r));
   float pattern=mix(detail.r,detail.g,fields);
   pattern=mix(pattern,detail.b,roofs);
   float strength=dry*(1.-smoothstep(.37,.88,cover.r))*(1.-smoothstep(12500.,23500.,length(vViewPosition)));
   diffuseColor.rgb*=1.+strength*(.74*pattern+.55*patchwork.r);
   float suburb=dry*(1.-smoothstep(410.,1030.,length(avenue)));
   vec2 d=abs(mod(avenue+34.,68.)-34.);
   float road=min(d.x,d.y);
   float aa=max(.2,fwidth(road)*.55);
   float tarmac=1.-smoothstep(5.-aa,5.+aa,road);
   float stripe=1.-smoothstep(.08,.24+aa,road);
   vec3 town=mix(vec3(.49,.55,.45),vec3(.22,.27,.3),tarmac);
   town+=vec3(.47,.42,.28)*stripe/(1.+3.*aa);
   diffuseColor.rgb=mix(diffuseColor.rgb,town,suburb);`);
  imagery.shader(shader);
 };
}

// An atlas of roof equipment, parapets and reflective window bands.
function cityMaterial(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d');
 g.fillStyle='#e6e8e9';g.fillRect(0,0,256,256);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const x=i*32,y=j*32;
  const tint=(37*i+51*j+i*j*3)%19;
  g.fillStyle='hsl(205 22% '+(47+tint)+'%)';g.fillRect(x+2,y+3,29,22);
  g.fillStyle='#d2e3ec';g.fillRect(x+2,y+3,29,3);
  g.fillStyle='#586678';g.fillRect(x+2,y+21,29,5);
  g.fillStyle='#9ea9ae';g.fillRect(x,y+29,32,3);
 }
 const map=new T.CanvasTexture(c);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshLambertMaterial({vertexColors:true,map});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying float isRoof;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n isRoof=normal.y;');
  s.fragmentShader='varying float isRoof;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 windowColor=texture2D(map,vMapUv).rgb;
   if(isRoof>.5){
    vec2 q=fract(vMapUv)-.5;
    vec2 panel=abs(q+vec2(.05,.01));
    float farRoof=smoothstep(650.,2100.,length(vViewPosition));
    float detail=.94;
    if(panel.x<.22&&panel.y<.14)detail=.62;
    if(abs(q.x)<.22&&abs(q.y)<.14)detail=1.22;
    if(abs(q.y-.21)<.047&&abs(q.x)<.138)detail=.65+floor(fract(q.x*12.)+.4)*.6;
    diffuseColor.rgb*=mix(detail,.93,farRoof);
   }else{
    diffuseColor.rgb*=.27+windowColor*1.32;
    diffuseColor.rgb+=vec3(.045,.07,.1)*(.7+.3*normalize(vViewPosition).y);
   }`);
 };
 return m;
}
function cityView(scene,neighborhoods,soft,urban,imagery,budget){
 const box=new T.BoxGeometry(),{position,normal,uv}=box.attributes;
 const facades=[0x95ccde,0xcad9de,0xffdfba,0xc0d9d3,0xe1e0db,0x90b0c6].map(x=>new T.Color(x));
 const roof=new T.Color(0xe8e7d9);
 let map=null;
 if(!soft){
  const c=document.createElement('canvas');c.width=64;c.height=64;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#80a4bd';ctx.fillRect(4,7,56,42);
  ctx.fillStyle='#a8c4d5';ctx.fillRect(4,7,56,6);
  ctx.fillStyle='#557692';ctx.fillRect(4,44,56,5);
  map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 }
 const material=new T.MeshLambertMaterial({map,vertexColors:true});
 const detailed=soft?material:cityMaterial();
 imagery?.tint(material,'district');
 imagery?.tint(detailed,'city');
 const updateUrban=urban.attach(scene,detailed,soft,imagery?.tintLandmark,budget);
 function build(city){
  const p=[],n=[],col=[],tex=[],indices=[];
  function add(b,lo,hi,w,l,paint){
   const offset=p.length/3,h=hi-lo;
   for(let i=0;i<position.count;i++){
    const top=normal.getY(i)!==0;
    p.push(b.x+position.getX(i)*w,lo+(position.getY(i)+.5)*h,b.z+position.getZ(i)*l);
    n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    const color=top?roof:paint;
    col.push(color.r,color.g,color.b);
    tex.push(top?.02:uv.getX(i)*Math.round((normal.getX(i)?l:w)/3.3),top?.02:uv.getY(i)*Math.round(h/3.7));
   }
   for(const j of box.index.array)indices.push(j+offset);
  }
  for(const b of neighborhoods.streets(city).values()){
   add(b,b.base,b.top,b.w,b.l,facades[b.tone]);
   if(b.penthouse)add(b,b.top,b.top+4,b.w*.42,b.l*.42,facades[1]);
  }
  const g=new T.BufferGeometry();
  for(const [name,data,stride] of [['position',p,3],['color',col,3],['normal',n,3],['uv',tex,2]])
   g.setAttribute(name,new T.Float32BufferAttribute(data,stride));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,material);
  mesh.position.set(city.site.x,0,city.site.z);mesh.name=city.site.name+' 市街地';
  scene.add(mesh);
  return mesh;
 }
 return p=>{
  updateUrban(p);
  for(const city of neighborhoods.list){
   const d2=(p.x-city.site.x)**2+(p.z-city.site.z)**2+p.y**2;
   if(!city.mesh&&d2<(budget?7100:21000)**2&&(!budget?.used||d2<1400**2)){
    city.mesh=build(city);
    if(budget)budget.used=true;
   }
   if(city.mesh)city.mesh.visible=!city.covered();
   if(city.mesh&&d2>(budget?9100:25000)**2){
    scene.remove(city.mesh);city.mesh.geometry.dispose();city.mesh=null;
   }
  }
 };
}

