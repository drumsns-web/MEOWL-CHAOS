import {aerialJapan,landscapeGrain} from './aerial.mjs';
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
export function makeJapan(){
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
 function height(x,z){
  const d=Math.sqrt(x*x+z*z)||1,angle=d/R,s=Math.sin(angle),c=Math.cos(angle);
  const lat=Math.asin(c*sin0-z*s*cos0/d);
  const lon=lon0+Math.atan2(x*s,d*cos0*c+z*sin0*s);
  const u=65536*(.5+lon/(2*Math.PI)),v=65536*(.5-Math.asinh(Math.tan(lat))/(2*Math.PI));
  let h=sample(base,u-.5,v-.5);
  const r2=(x-fuji.x)**2+(z-fuji.z)**2;
  if(r2<27000**2){
   const r=Math.sqrt(r2);
   h=mix(h,sample(detail,4*u-.5,4*v-.5),ease((27000-r)/4500));
   h=Math.max(h,3776-.61*r);
  }
  return h;
 }
 const cities=towns.map(([pref,name,lat,lon])=>({pref,name,...projectJapan(lat,lon)}));
 const sites=[{...fuji,name:'富士山',tint:0xd0854d},...cities.filter(a=>
   capitals.includes(a.name.slice(0,-1))&&a.name.endsWith('市')||['新宿区','稚内市','石垣市','佐渡市','函館市','釧路市','北九州市','屋久島町','小笠原村','松本市','高山市'].includes(a.name)
 ).map(a=>({...a,name:a.name==='新宿区'?'東京':a.name.slice(0,-1)}))];
 for(const q of sites)Object.assign(q,{waypoint:true,y:Math.ceil(height(q.x,q.z))+130});
 function place(x,z){
  if((x-fuji.x)**2+(z-fuji.z)**2<5500**2)return '富士山';
  let near,dist=Infinity;
  for(const a of cities){
   const d=(x-a.x)**2+(z-a.z)**2;
   if(d<dist){near=a;dist=d}
  }
  if(dist>120000**2)return '海上';
  return near.pref+' '+near.name+(height(x,z)>.3?'付近':'沖');
 }
 const {chart,render:renderChart,tint}=aerialJapan(height,cities,sites);
 const towns3D=districts(sites,height);
 return {height,place,sites,chart,renderChart,tint,fuji,towns3D,above:towns3D.above,flightFloor:towns3D.flightFloor,build:buildJapan,
   spawn:{x:fuji.x+4500,z:fuji.z+19100,y:1880,yaw:Math.PI-.23,hold:true,lift:1000,craft:'rotor'}};
}

function buildJapan(scene,soft,surface){
 const height=this.height,localTown=new T.Vector2(1e7,1e7);
 const districts=this.towns3D.list;
 let grain;
 if(!soft){
  grain=new T.DataTexture(landscapeGrain(),512,512);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.generateMipmaps=true;grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;grain.needsUpdate=true;
 }
 const update=terrainRings(scene,soft,surface,height,'日本列島',(mesh,step)=>{
  if(grain&&step<=2048)cityStreets(mesh.material,localTown,grain);
 },this.tint);
 scene.userData.japan=true;scene.userData.paint=0;
 if(scene.fog){scene.fog.near=1200;scene.fog.far=19500}
 scene.userData.alpineRange=2800000;
 const skyline=cityView(scene,this.towns3D,soft);
 return {scene,trees:[],groundAt:height,above:this.above,perchAt:()=>null,
  change(i){scene.userData.paint=i},drawView(){},
  tick(dt,p){
   skyline(p);
   const town=districts.find(c=>Math.abs(c.site.x-p.x)<4200&&Math.abs(c.site.z-p.z)<4200);
   localTown.set(town?.site.x??1e7,town?.site.z??1e7);
   update(p);
   return .4;
  }};
}

// The directions and elevations are geographical. Buildings are an original,
// deterministic miniature skyline, independent of network services.
const block=68,radius=14*block;
function districts(sites,height){
 const regions=new Map(),list=[];
 const bucket=(x,z)=>Math.floor(x/4096)+Math.floor(z/4096)*4096;
 for(const [seed,site] of sites.entries()){
  if(!site.pref)continue;
  const city={site,seed,blocks:null};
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
  const size=({東京:1,大阪:.93,名古屋:.82,横浜:.86,札幌:.7,福岡:.66,神戸:.64,広島:.58,仙台:.6,
   小笠原:.08,屋久島:.09,佐渡:.14,石垣:.21,稚内:.22,高山:.22,京都:.32})[site.name]??.42;
  const cells=city.blocks=new Map();
  for(let j=-14;j<14;j++)for(let i=-14;i<14;i++){
   const x=(i+.5)*block,z=(j+.5)*block,d=Math.hypot(x,z)/radius;
   const density=1-ease((d-.2)/.8);
   if(rand()>=density*(.6+.4*size)||((i===0||i===-1)&&j%6===3))continue;
   const X=x+site.x,Z=z+site.z,w=22+rand()*27,l=21+rand()*29;
   const ys=[height(X-w/2,Z-l/2),height(X+w/2,Z-l/2),height(X-w/2,Z+l/2),height(X+w/2,Z+l/2)];
   const base=Math.min(...ys),street=Math.max(...ys);
   if(base<.4||street-base>7)continue;
   const floors=Math.round(2+rand()*5+(size*size*63+5)*density*density*rand()**3);
   const top=street+floors*3.7;
   cells.set(i+j*32,{x,z,w,l,base:base-2,top,tone:Math.floor(rand()*6),penthouse:floors>10&&rand()<.7});
  }
  return cells;
 }
 function above(x,z){
  const row=regions.get(bucket(x,z));
  if(row)for(const c of row){
   const dx=x-c.site.x,dz=z-c.site.z;
   if(Math.abs(dx)>=radius||Math.abs(dz)>=radius)continue;
   const b=streets(c).get(Math.floor(dx/block)+32*Math.floor(dz/block));
   if(!b)continue;
   const u=Math.abs(dx-b.x)/b.w,v=Math.abs(dz-b.z)/b.l;
   if(u<=.5&&v<=.5)return b.top+(b.penthouse&&u<=.21&&v<=.21?4:0);
  }
  return height(x,z);
 }
 // A gradual approach envelope gives the entire craft room to clear a
 // rooftop. Low hover and landing still sample the true roof footprint.
 function flightFloor(x,z){
  const row=regions.get(bucket(x,z));
  let floor=-Infinity;
  if(row)for(const city of row){
   const dx=x-city.site.x,dz=z-city.site.z;
   if(Math.abs(dx)>1800||Math.abs(dz)>1800)continue;
   for(const b of streets(city).values()){
    const distance=Math.max(0,Math.abs(dx-b.x)-b.w/2-24,Math.abs(dz-b.z)-b.l/2-24);
    floor=Math.max(floor,b.top+(b.penthouse?4:0)-distance*.38);
   }
  }
  return floor;
 }
 return {list,streets,above,flightFloor};
}

// Paint avenues on the terrain itself, avoiding a second surface that
// would flicker or cut through slopes. Narrow markings fade with distance.
function cityStreets(material,localTown,grain){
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
 };
}

function cityView(scene,neighborhoods,soft){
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
  for(const city of neighborhoods.list){
   const d2=(p.x-city.site.x)**2+(p.z-city.site.z)**2+p.y**2;
   if(!city.mesh&&d2<21000**2)city.mesh=build(city);
   if(city.mesh&&d2>25000**2){
    scene.remove(city.mesh);city.mesh.geometry.dispose();city.mesh=null;
   }
  }
 };
}

