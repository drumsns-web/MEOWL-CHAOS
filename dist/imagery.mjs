import * as T from './vendor/three.module.min.js';

// GSI aerial imagery (電子国土基本図オルソ画像) and optimal vector tiles.
// Positions are Web Mercator tile coordinates relative to a nearby origin.
// Only the game camera moves the cache. No device location or token is used.
const source='https://cyberjapandata.gsi.go.jp/xyz/';
const ox=3600,oy=1600;
export function tileAt(x,z,level=12){
 const k=2**level;
 return {lat:Math.atan(Math.sinh(Math.PI*(1-2*z/k)))*180/Math.PI,lon:x*360/k-180};
}
// Local metres for each 1–2 km map tile. The vectors and the aerial
// photograph share a projection, including the rotation away from Honshu.
export function frame(x,y,project,zoom=14){
 const corner=(i,j)=>{const q=tileAt(x+i,y+j,zoom);return project(q.lat,q.lon)};
 const o=corner(0,0),a=corner(1,0),b=corner(0,1);
 const dx=a.x-o.x,dz=a.z-o.z,ex=b.x-o.x,ez=b.z-o.z;
 const size=Math.hypot(dx,dz);
 return {size,at:(u,v)=>({x:o.x+u*dx+v*ex,z:o.z+u*dz+v*ez})};
}

const key=(x,y,z)=>z*4294967296+x+65536*y;
function layer(zoom){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const map=new T.CanvasTexture(canvas);
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 const stamps=Array.from({length:16},()=>new T.Vector3(-9999,-9999,0));
 return {map,stamps,zoom,put(x,y,image){
  const i=(x&3)+(y&3)*4;
  ctx.drawImage(image,(x&3)*256,(y&3)*256,256,256);
  stamps[i].set(x-ox*2**(zoom-12),y-oy*2**(zoom-12),0);
  map.needsUpdate=true;
 }};
}
// Project the real silhouette along the same light vector as the urban
// footprints. Retain one small alpha stamp per nearby static mesh.
const stamps=new WeakMap();
function landmarkShade(ctx,root){
 const geo=root.children[0].geometry;
 let stamp=stamps.get(geo);
 if(!stamp){
  const p=geo.attributes.position,index=geo.index.array;
  const u=new Float32Array(p.count),v=new Float32Array(p.count);
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(let i=0;i<p.count;i++){
   const h=Math.max(0,p.getY(i));
   const x=u[i]=p.getX(i)-1.12*h,z=v[i]=p.getZ(i)+.44*h;
   x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
  }
  const image=document.createElement('canvas'),pitch=Math.max(2.25,(x1-x0)/384,(z1-z0)/384);
  image.width=Math.ceil((x1-x0)/pitch)+2;image.height=Math.ceil((z1-z0)/pitch)+2;
  const c=image.getContext('2d');
  c.setTransform(1/pitch,0,0,1/pitch,1-x0/pitch,1-z0/pitch);
  c.fillStyle='#fff';c.beginPath();
  for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],d=index[i+2];
   if(Math.max(p.getY(a),p.getY(b),p.getY(d))<1.6)continue;
   // Keep just one winding, so overlapping faces cannot cut holes.
   if((u[b]-u[a])*(v[d]-v[a])-(u[d]-u[a])*(v[b]-v[a])<.025)continue;
   c.moveTo(u[a],v[a]);c.lineTo(u[b],v[b]);c.lineTo(u[d],v[d]);c.closePath();
  }
  c.fill();
  stamp={image,x:x0-pitch,z:z0-pitch,pitch};stamps.set(geo,stamp);
 }
 const {x,z}=root.position,{image,pitch}=stamp;
 ctx.drawImage(image,x+stamp.x,z+stamp.z,image.width*pitch,image.height*pitch);
}
// One small local contact-shadow atlas projected onto the same sloping
// terrain as the ortho imagery. Never paint a hovering flat quad.
function shadows(urban,country,scenery,budget){
 const canvas=document.createElement('canvas');
 const n=budget?512:1024,span=4608;
 canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas),center=new T.Vector2(1e7,1e7);
 map.flipY=false;
 let revision=-1,last=0,shadowVersion=-1;
 function tick(p,now){
  if(now-last<(budget?900:510)||p.y>7600||budget?.used||budget?.fast)return;
  const spacing=budget?305:145;
  if(Math.abs(p.x-center.x)<spacing&&Math.abs(p.z-center.y)<spacing&&revision===urban.revision&&country.version===shadowVersion)return;
  if(budget)budget.used=true;
  last=now;revision=urban.revision;shadowVersion=country.version;
  center.set(p.x,p.z);
  ctx.resetTransform();ctx.clearRect(0,0,n,n);
  ctx.setTransform(n/span,0,0,n/span,n*.5-p.x*n/span,n*.5-p.z*n/span);
  ctx.fillStyle='#fff';
  country.shadows(ctx);
  for(const root of scenery.children){
   if(root.visible&&root.userData.landmark&&Math.abs(root.position.x-p.x)<3100&&Math.abs(root.position.z-p.z)<3100)
    landmarkShade(ctx,root);
  }
  ctx.fillStyle='#fff';
  urban.nearby(p,b=>{
   const dx=-b.h*1.12,dz=b.h*.44;
   const ring=b.r;
   ctx.beginPath();
   for(const a of ring)ctx.lineTo(a.x+dx,a.y+dz);
   ctx.closePath();
   for(let i=0;i<ring.length;i++){
    const a=ring[i],v=ring[(i+1)%ring.length];
    if((v.x-a.x)*dz-(v.y-a.y)*dx<=0)continue;
    ctx.moveTo(a.x,a.y);ctx.lineTo(v.x,v.y);
    ctx.lineTo(v.x+dx,v.y+dz);ctx.lineTo(a.x+dx,a.y+dz);ctx.closePath();
   }
   ctx.fill();
  });
  map.needsUpdate=true;
 }
 return {tick,map,center};
}
// Differentiate the Japan projection at the current location. Matrix entries
// convert metres east/south back to fractional zoom-12 tiles, including yaw.
export function photoFrame(tile,project,origin,axes){
 const k=128;
 const grid=frame(tile.x*k,tile.y*k,project,19);
 const a=grid.at(0,0),u=grid.at(1,0),v=grid.at(0,1);
 const dx=u.x-a.x,dz=u.z-a.z,ex=v.x-a.x,ez=v.z-a.z;
 const det=(dx*ez-ex*dz)*k;
 origin.set(a.x,a.z);
 axes.set(ez/det,-ex/det,-dz/det,dx/det);
}

export function flightImagery(urban,country,scenery,project,budget){
 const origin=new T.Vector2(),axes=new T.Vector4();
 const coarse=layer(12),mid=layer(14),fine=layer(16),layers=[coarse,mid,fine];
 const shade=shadows(urban,country,scenery,budget);
 // Keep only a bounded number of compressed vector responses. Decoding and
 // tessellation must not run in a burst between two animation frames.
 const pending=new Map();
 const at=new T.Vector2(),active=new Map(),failed=new Map();
 let online=true,queue=[],wanted=new Set(),last=0,prev=null,velocity=0,loaded=0;
 try{online=localStorage.getItem('meowl-japan-tiles')!=='off'}catch{}
 const strength={value:online?1:0};
 function reset(value){
  online=value;strength.value=online?1:0;
  try{localStorage.setItem('meowl-japan-tiles',online?'on':'off')}catch{}
  for(const task of active.values())task.abort();
  last=0;failed.clear();pending.clear();wanted.clear();queue=[];prev=null;velocity=0;
  if(!online){urban.trim(new Set());country.trim(new Set());loaded=0;for(const l of layers)for(const s of l.stamps)s.set(-9999,-9999,0)}
 }
 function install(bytes,x,y,z){
  if(z===16&&!scenery.visible)return;
  const map=readMap(bytes,x,y,z===14,scenery.visible);
  if(scenery.visible)urban.add(x,y,z,map.blocks);
  if(z===14)country.add(x,y,map);
  loaded++;
 }
 async function load({x,y,z,id,l}){
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),8500);
  active.set(id,ac);
  try{
   const path=l?'ort':'optimal_bvmap-v1',ext=l?'jpg':'pbf';
   const r=await fetch(source+path+'/'+z+'/'+x+'/'+y+'.'+ext,
    {signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!r.ok)throw Error('tile '+r.status);
   const image=l?await createImageBitmap(await r.blob()):new Uint8Array(await r.arrayBuffer());
   try{
    if(!online||!wanted.has(id)||ac.signal.aborted)return;
    if(l){l.put(x,y,image);loaded++}
    else if(budget)pending.set(id,{x,y,z,image});
    else install(image,x,y,z);
   }finally{image.close?.()}
  }catch{
   if(online&&wanted.has(id))failed.set(id,performance.now()+90000);
  }finally{clearTimeout(timer);active.delete(id)}
 }
 function flush(now){
  if(!pending.size||budget.used)return;
  const [id,{x,y,z,image}]=pending.entries().next().value;
  pending.delete(id);budget.used=true;
  try{install(image,x,y,z)}catch{failed.set(id,now+90000)}
 }
 function tick(dt,p,tile){
  const now=performance.now();
  country.tick(dt,p);
  if(scenery.visible)shade.tick(p,now);
  else shade.center.set(1e7,1e7);
  if(now-last<210)flush(now);
  if(!online)return;
  for(const l of layers)for(const s of l.stamps)s.z=Math.min(1,s.z+dt*1.3);
  if(now-last<210)return;
  if(prev)velocity=Math.hypot(p.x-prev.x,p.z-prev.z)*1000/Math.max(1,now-last);
  last=now;prev={x:p.x,z:p.z};at.set(tile.x-ox,tile.y-oy);
  photoFrame(tile,project,origin,axes);
  queue=[];wanted=new Set();
  const keep=new Set();
  for(const [id,until] of failed)if(until<=now)failed.delete(id);
  // Prioritise the tile under the aircraft, then nearby streets. Drop
  // expensive detail during long supersonic crossings and above the clouds.
  function want(z,l,count,weight){
   const k=2**(z-12),u=tile.x*k,v=tile.y*k;
   const X=Math.round(u-count/2),Y=Math.round(v-count/2);
   for(let y=Y;y<Y+count;y++)for(let x=X;x<X+count;x++){
    const id=(l?'p':'b')+z+'/'+x+'/'+y;
    wanted.add(id);
    if(!l){
     // Regional tiles also locate water. A mask-only tile needs its
     // missing buildings on the first visit after switching back on.
     const id=key(x,y,z);keep.add(id);
     if(urban.has(id)||!scenery.visible&&country.has(id))continue;
    }
    else{
     const s=l.stamps[(x&3)+(y&3)*4];
     if(s.x===x-ox*k&&s.y===y-oy*k)continue;
    }
    if(active.has(id)||pending.has(id)||failed.has(id))continue;
    queue.push({x,y,z,l,id,d:weight+Math.hypot(x+.5-u,y+.5-v)});
   }
  }
  if(p.y<26000&&tile.x>3420&&tile.x<3830&&tile.y>1430&&tile.y<1820){
   want(12,coarse,4,0);
   if(p.y<6500&&velocity<1100)want(14,mid,4,.1);
   if(p.y<1900&&velocity<330)want(16,fine,4,.45);
   if(p.y<6000&&velocity<650)want(14,null,3,.13);
   if(scenery.visible&&p.y<960&&velocity<180)want(16,null,3,.87);
  }
  // Retain already decoded neighbouring buildings through a speed or
  // height threshold. Evict only after actually leaving their vicinity.
  for(const z of [14,16]){
   const k=2**(z-12),cx=Math.floor(tile.x*k),cy=Math.floor(tile.y*k);
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)keep.add(key(cx+i,cy+j,z));
  }
  urban.trim(keep);country.trim(keep);
  queue.sort((a,b)=>a.d-b.d);
  for(const id of pending.keys())if(!wanted.has(id))pending.delete(id);
  if(budget)for(const [id,task] of active)if(!wanted.has(id))task.abort();
  flush(now);
  const slots=budget?Math.min(2,2-active.size-pending.size):Math.min(2,4-active.size);
  for(let i=0;i<slots&&queue.length;i++)load(queue.shift());
 }
 // Ground, roofs and walls use the same cached photo, tile validity and fade.
 const photoUniforms={aerialFar:{value:coarse.map},aerialMid:{value:mid.map},aerialNear:{value:fine.map},
   stampFar:{value:coarse.stamps},stampMid:{value:mid.stamps},stampNear:{value:fine.stamps},flightTile:{value:at},usePhoto:strength};
 const tileSource=`
   varying vec2 tileUV;
   uniform vec2 flightTile;
   uniform sampler2D aerialFar,aerialMid,aerialNear;
   uniform vec3 stampFar[16],stampMid[16],stampNear[16];
   uniform float usePhoto;
   vec4 photoTile(vec2 q, sampler2D sheet,vec3 marks[16],float blur){
    vec2 t=floor(q),cell=mod(t,4.);
    vec3 m=marks[int(cell.x+4.*cell.y)];
    // Derivatives of wrapped UVs otherwise put a line across wide lakes.
    vec2 dx=dFdx(q)*.177,dy=dFdy(q)*.177;
    dx.x+=sign(dx.x+.0000001)*blur;dy.y+=sign(dy.y+.0000001)*blur;
    float inset=clamp(3.*max(length(dx),length(dy)),.002,.085);
    vec2 uv=(cell+clamp(fract(q),inset,1.-inset))*.25;
    vec3 rgb=textureGrad(sheet,uv,dx,dy).rgb;
    float valid=1.-step(.5,length(m.xy-t));
    return vec4(rgb,m.z*valid);
   }
`;
 const tileMix=`
    vec2 offset=tileUV-flightTile;
    vec4 basePhoto=photoTile(tileUV,aerialFar,stampFar,softness*1.);
    vec4 middlePhoto=photoTile(tileUV*4.,aerialMid,stampMid,softness*4.);
    vec4 nearPhoto=photoTile(tileUV*16.,aerialNear,stampNear,softness*16.);
    float radius=length(offset);
    float farMix=(1.-smoothstep(.78,1.5,radius))*basePhoto.a;
    float midMix=(1.-smoothstep(.172,.367,radius))*middlePhoto.a;
    float closeMix=(1.-smoothstep(.039,.092,radius))*nearPhoto.a;
    vec3 photo=mix(basePhoto.rgb,middlePhoto.rgb,midMix/max(.001,max(farMix,midMix)));
    photo=mix(photo,nearPhoto.rgb,closeMix/max(.001,max(farMix,max(midMix,closeMix))));
    float photoWeight=max(max(farMix,midMix),closeMix)*usePhoto*(1.-smoothstep(14000.,25500.,cameraPosition.y));
`;
 let localMonument;
 function tintLandmark(root){
  const mesh=root.children[0];
  if(!localMonument){
   // Never change the shared character or landmark material in another world.
   localMonument=mesh.material.clone();
   localMonument.onBeforeCompile=mesh.material.onBeforeCompile;
   tint(localMonument,'landmark');
  }
  mesh.material=localMonument;
 }
 function tint(material,kind){
  const monument=kind==='landmark';
  const prepare=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'aerial-paint-'+kind;
  material.onBeforeCompile=(s,renderer)=>{
   prepare.call(material,s,renderer);
   Object.assign(s.uniforms,photoUniforms,{photoOrigin:{value:origin},photoAxes:{value:axes}});
   s.vertexShader=`
    uniform vec2 flightTile,photoOrigin;
    uniform vec4 photoAxes;
    varying vec2 tileUV;
    varying float roofUp;
   `+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 metres=(modelMatrix*vec4(position,1.)).xz-photoOrigin;
    tileUV=flightTile+vec2(dot(metres,photoAxes.xy),dot(metres,photoAxes.zw));
    roofUp=normal.y;`);
   s.fragmentShader=tileSource+'varying float roofUp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    {
     float topFace=smoothstep(.42,.91,roofUp);
     // Read a broad local colour on walls to avoid stretching streets up them.
     // Leave roof features legible on the surfaces viewed from above.
     float softness=mix(.00035,.000020,topFace);
     ${tileMix}
     float distanceFade=smoothstep(120.,1950.,length(vViewPosition));
     vec3 weights=vec3(.213,.715,.072);
     vec3 sun=clamp(outgoingLight/max(diffuseColor.rgb,vec3(.025)),vec3(.08),vec3(1.28));
     vec3 local=mix(vec3(dot(photo,weights)),photo,.62);
     vec3 reference=clamp(local*1.14+vec3(.014,.024,.033),vec3(.047,.054,.063),vec3(.58));
     vec3 surface=mix(vec3(dot(outgoingLight,weights)),outgoingLight,${monument?'.85':'.63'});
     // Preserve identifying colours, the actual face lighting and night shading.
     vec3 reflected=reference*sun;
     float amount=mix(${monument?'.24,.35':'.40,.63'},topFace)+distanceFade*.11;
     outgoingLight=mix(outgoingLight,mix(surface,reflected,amount),photoWeight);
    }
    #include <opaque_fragment>`);
  };
 }
 function shader(s){
  Object.assign(s.uniforms,photoUniforms,{
    surfaceMap:{value:country.mask},surfaceMarks:{value:country.stamps},waveTime:country.clock,
    shadeTex:{value:shade.map},shadeOrigin:{value:shade.center}});
  s.vertexShader='attribute vec2 aerial; varying vec2 tileUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n tileUV=aerial;');
  s.fragmentShader=tileSource+`
   uniform sampler2D shadeTex,surfaceMap;
   uniform vec2 shadeOrigin;
   uniform vec3 surfaceMarks[16];
   uniform float waveTime;
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
    float softness=0.;
    ${tileMix}
    // Recover Lambert illumination without inheriting the terrain palette.
    // The ocean's linear red is .013. A .045 divisor floor cuts it by 71%
    // at the coarse elevation boundary, even across one continuous harbour.
    vec3 light=clamp(outgoingLight/max(diffuseColor.rgb,vec3(.0001)),vec3(.22),vec3(1.32));
    vec3 ortho=photo*light*1.14+vec3(.014,.024,.033);
    ortho=mix(ortho,vec3(.48,.66,.84),.52*smoothstep(3200.,17600.,length(vViewPosition)));
    // Preserve snow on mountain faces when a snow-free aerial tile loads.
    float snowMask=smoothstep(.38,.91,diffuseColor.b)*dry;
    outgoingLight=mix(outgoingLight,ortho,photoWeight*(.94-.77*snowMask));
    // The same projected mask steers traffic and keeps reflections
    // within mapped shorelines. Wave crests travel in two directions.
    vec4 hydro=photoTile(tileUV*4.,surfaceMap,surfaceMarks,0.);
    float extent=(1.-smoothstep(.176,.336,radius))*hydro.a*usePhoto;
    float offshore=(1.-dry)*(1.-smoothstep(800.,4700.,length(vViewPosition)))*usePhoto;
    // Blend coverage instead of dimming the water midway through a tile fade.
    // Only the valid part of a mask may influence the water or its colour.
    float coverage=min(hydro.r+hydro.g,1.);
    float wet=mix(offshore,coverage,extent);
    // A clipped polygon can partially cover its last pixel even at sea.
    wet=mix(wet,max(wet,offshore),extent*smoothstep(.12,.83,hydro.g));
    float street=hydro.b*extent*(1.-smoothstep(340.,1450.,length(vViewPosition)));
    outgoingLight=mix(outgoingLight,vec3(.23,.24,.245)*light,street*.39);
    if(wet>.012){
     vec3 eye=normalize(vViewPosition);
     float glancing=pow(1.-clamp(abs(dot(eye,viewMatrix[1].xyz)),0.,1.),3.);
     float salt=mix(1.,hydro.g/max(.001,coverage),extent);
     float t=waveTime;
     vec2 q=mat2(.68,-.73,.73,.68)*groundUV;
     float swell=texture2D(grainMap,vec2(.43,1.17)*q+vec2(.002,.014)*t).r;
     float chop=texture2D(grainMap,vec2(.94,4.78)*q-vec2(.008,.017)*t).r;
     float cap=texture2D(grainMap,vec2(3.8,11.)*groundUV+vec2(.014,.023)*t).r;
     float wave=swell*.36+chop*.4+cap*.24;
     float glint=smoothstep(.66,.825,wave)*(1.-smoothstep(140.,890.,length(vViewPosition)));
     vec3 pool=mix(vec3(.024,.157,.17),vec3(.012,.084,.19),salt);
     vec3 surfaceLight=mix(pool,vec3(.43,.68,.83),.04+.2*wave+.3*glancing);
     surfaceLight+=vec3(.84,.95,1.)*(.055*swell+glint*.68);
     outgoingLight=mix(outgoingLight,surfaceLight*light,wet*.72);
    }
    vec2 sh=(groundUV*2560.-shadeOrigin)/4608.;
    float shadow=texture2D(shadeTex,sh+.5,.7).a*(1.-smoothstep(.32,.493,length(sh)));
    outgoingLight*=1.-vec3(.53,.49,.4)*shadow;
    #include <opaque_fragment>`);
 }
 return {tick,shader,reset,tint,tintLandmark,get online(){return online},get loaded(){return loaded},get busy(){return active.size+pending.size>0}};
}

// GSI vector tile
// coordinates increase southward. An outer ring has positive signed area.
function integer(r){
 let n=0,f=1;
 for(let j=0;j<10&&r.i<r.b.length;j++){
  const c=r.b[r.i++];n+=(c&127)*f;
  if(c<128)return n;
  f*=128;
 }
 throw Error('Incomplete tile');
}
function fields(b,visit){
 const r={b,i:0};
 while(r.i<b.length){
  const tag=integer(r),id=tag>>>3,w=tag&7;
  if(w===0)visit(id,integer(r));
  else if(w===2){
   const n=integer(r);
   if(r.i+n>b.length)throw Error('Truncated field');
   visit(id,b.subarray(r.i,r.i+n));r.i+=n;
  }else if(w===1||w===5)r.i+=w===1?8:4;
  else throw Error('Invalid wire type');
 }
}
// A single pass over the same tiles supplies roofs, surface water, roads
// and vegetation symbols. Close-up tiles need only the building layer.
function paths(geom,extent){
 const r={b:geom,i:0},all=[];
 const signed=()=>{const a=integer(r);return (a>>>1)^-(a&1)};
 let x=0,y=0,path;
 while(r.i<geom.length){
  const cmd=integer(r),type=cmd&7;
  if(type===7)continue;
  if(type!==1&&type!==2)break;
  for(let n=cmd>>>3;n;n--){
   if(type===1){path=[];all.push(path)}
   if(!path)throw Error('Missing move');
   x+=signed();y+=signed();
   path.push([x/extent,y/extent]);
  }
 }
 return all;
}
export function readMap(bytes,x,y,local=true,objects=true){
 const out=[],roads=[],water=[],symbols=[],decoder=new TextDecoder();
 fields(bytes,(id,data)=>{
  if(id!==3)return;
  let name,extent=4096;
  const features=[],keys=[],values=[];
  fields(data,(k,v)=>{
   if(k===1)name=decoder.decode(v);
   if(k===2)features.push(v);
   if(k===3)keys.push(decoder.decode(v));
   if(k===4){
    let value;
    fields(v,(j,n)=>{
     if(j===4||j===5)value=n;
     if(j===1&&name==='RdCL')value=decoder.decode(n);
    });
    values.push(value);
   }
   if(k===5)extent=v;
  });
  if(!objects&&(name==='BldA'||name==='Anno'))return;
  if(!extent||name!=='BldA'&&(!local||!['RdCL','WA','RvrCL','Anno'].includes(name)))return;
  for(const feature of features){
   let geom,code=0,type=0,width='',major=false;
   fields(feature,(k,v)=>{
    if(k===3)type=v;
    if(k===4)geom=v;
    if(k===2){
     const tags={b:v,i:0};
     while(tags.i<v.length){
      const key=keys[integer(tags)],value=values[integer(tags)];
      if(key==='vt_code')code=value;
      if(key==='vt_rnkwidth')width=value||'';
      if(key==='vt_rdctg')major=/国道|都道府県道/.test(value);
     }
    }
   });
   if(!geom)continue;
   if(name==='Anno'&&type===1){
    if((code>=6311&&code<=6314)||code===6321||code===6322)
     for(const [[u,v]] of paths(geom,extent))if(u>=0&&u<1&&v>=0&&v<1)symbols.push({u,v,code});
   }else if(name==='RdCL'&&type===2&&(code===2701||code===2711)){
    for(const line of paths(geom,extent))if(line.length>1)
     roads.push({line,major,wide:parseFloat(width)>=5.5});
   }else if(name==='WA'&&type===3||name==='RvrCL'&&type===2){
    water.push({sea:code===5100,line:type===2,paths:paths(geom,extent)});
   }else if(name==='BldA'&&type===3){
    for(const ring of paths(geom,extent)){
     let area=0,u=0,v=0;
     for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      u+=a[0];v+=a[1];area+=a[0]*b[1]-b[0]*a[1];
     }
     u/=ring.length;v/=ring.length;
     if(area>.000018&&area<.035&&ring.length<=100&&u>=0&&v>=0&&u<1&&v<1)
      out.push({ring,u:x+u,v:y+v,code,area});
    }
   }
  }
 });
 return {blocks:out.sort((a,b)=>b.area-a.area).slice(0,850),roads,water,symbols};
}
export function buildings(bytes,x,y){return readMap(bytes,x,y,false).blocks}
