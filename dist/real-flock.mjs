import * as T from './vendor/three.module.min.js';
import {bindMiaowl,pose} from './miaowl-rig.mjs';
import {group,shape,ball,box,bake} from './village.mjs';

// Reduce the already aligned scans once. UV seams need distinct texture
// coordinates, but coincident vertices must move together during a flap.
export function crewGeometry(source,step){
 const {position,normal,uv,skinIndex,skinWeight}=source.attributes;
 const cells=new Map(),remap=new Int32Array(position.count);
 const points=[],normals=[],tex=[],joints=[],weights=[],index=[];
 const grid=1/step;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  const face=y>.455&&y<.72&&z>.36&&Math.abs(x)<.24;
  const s=face?grid*2.5:grid;
  const key=Math.round(x*s)+1024*Math.round(y*s)+1048576*Math.round(z*s)+(face?2**30:0);
  const u=uv.getX(i),v=uv.getY(i);
  let cell=cells.get(key);
  if(!cell)cells.set(key,cell={sample:i,ids:[]});
  let j=-1;
  for(const id of cell.ids){
   if(Math.abs(tex[id*2]-u)<.025&&Math.abs(tex[id*2+1]-v)<.025){j=id;break}
  }
  if(j<0){
   j=points.length/3;
   cell.ids.push(j);
   const a=cell.sample;
   points.push(position.getX(a),position.getY(a),position.getZ(a));
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   tex.push(u,v);
   for(let k=0;k<4;k++){
    joints.push(skinIndex.array[a*4+k]);weights.push(skinWeight.array[a*4+k]);
   }
  }
  remap[i]=j;
 }
 const src=source.index.array;
 for(let i=0;i<src.length;i+=3){
  const a=remap[src[i]],b=remap[src[i+1]],c=remap[src[i+2]];
  if(a!==b&&b!==c&&c!==a)index.push(a,b,c);
 }
 const g=new T.BufferGeometry();
 g.setIndex(index);
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 return g;
}

// A luminance ramp keeps the photographed stripes, feather edges and pale
// muzzle. Both renderers sample the same texture, including in file:// builds.
function coatMaterial(source,size){
 const cache=new Map();
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 let pixels;
 try{
  if(ctx&&source.map?.image){
   ctx.drawImage(source.map.image,0,0,size,size);
   pixels=ctx.getImageData(0,0,size,size).data;
  }
 }catch{
  // Restricted image readback should not prevent the player entering flight.
 }finally{canvas.width=canvas.height=0}
 return ({coat,tip})=>{
  const key=coat+':'+tip;
  if(cache.has(key))return cache.get(key);
  if(!pixels){
   const m=source.clone();
   m.color.setHex(coat).lerp(new T.Color(0xffffff),.38);
   cache.set(key,m);return m;
  }
  const ramp=new Uint8ClampedArray(768);
  for(let j=0;j<256;j++)for(let c=0;c<3;c++){
   const shift=16-c*8,light=coat>>shift&255,dark=tip>>shift&255;
   ramp[3*j+c]=j<54?dark*j/54:j<172?dark+(light-dark)*(j-54)/118:light+(255-light)*(j-172)/83;
  }
  const data=new Uint8Array(pixels.length);
  for(let i=0;i<data.length;i+=4){
   const r=pixels[i],g=pixels[i+1],b=pixels[i+2],j=(r*77+g*150+b*29)>>8;
   const mix=.94-.72*T.MathUtils.smoothstep(j,177,240);
   for(let c=0;c<3;c++)data[i+c]=pixels[i+c]+(ramp[j*3+c]-pixels[i+c])*mix;
   data[i+3]=pixels[i+3];
  }
  const m=source.clone(),map=new T.DataTexture(data,size,size);
  map.colorSpace=source.map.colorSpace;map.flipY=source.map.flipY;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  m.map=map;m.onBeforeCompile=source.onBeforeCompile;
  cache.set(key,m);return m;
 };
}

// A closed band with a folded edge and a longer point at the front.
// Its cross-section follows the chest as it tapers into the neck.
function fabric(g,color,scarf){
 const points=[],faces=[],count=32;
 const folds=scarf?[[.145,-.05],[.151,.01],[.184,.018],[.202,.006],[.245,.03],[.263,.019],[.27,-.03]]:
  [[.706,-.045],[.704,.008],[.739,.016],[.744,.004],[.776,.018],[.793,-.035]];
 for(let i=0;i<count;i++){
  const a=2*Math.PI*i/count,x=Math.sin(a),z=Math.cos(a);
  for(let j=0;j<folds.length;j++){
   const [level,pleat]=folds[j],k=points.length/3,next=(k+folds.length)%(count*folds.length);
   if(scarf){
    const drape=Math.pow(Math.max(0,z),5);
    const height=level+.097-drape*(.117-.014*j)+.017*x;
    const w=.34+pleat+.3*(.32-height);
    points.push(.01+x*w,height,.085+z*(w+.012)-.034*drape);
   }else{
    points.push(.005+x*(.296+pleat),level+.018*x,.294+z*(.256+pleat));
   }
   if(j>0)faces.push(k-1,next-1,k,k,next-1,next);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setIndex(faces);geo.computeVertexNormals();
 shape(g,geo,color,0,0,0,1,1,1);
}

// Keep the patch and headband on the head joint and the knotted scarf on
// the breast. The costume follows pitch, bank and head turns independently.
function pirateDress(model,color){
 const [chest,head]=model.skeleton.bones,hat=group(head),scarf=group(chest);
 hat.position.copy(head.position).negate();
 const ink=0x251e27,brass=0xe8b262;
 fabric(hat,color,false);
 ball(hat,color,.257,.753,.19,.075,.06,.072);
 box(hat,color,.303,.708,.106,.078,.046,.265,.15,-.34,-.31);
 ball(hat,ink,-.116,.616,.505,.09,.082,.032).rotation.y=-.26;
 for(const s of [-1,1])box(hat,brass,-.125,.616,.538,.093,.011,.009,s*.78,-.26);
 box(hat,ink,-.207,.67,.449,.166,.021,.017,-.55,-.59);
 box(hat,ink,-.036,.671,.527,.142,.022,.017,.62,-.38);
 fabric(scarf,color,true);
 ball(scarf,color,.291,.258,.309,.085,.084,.088);
 box(scarf,color,.335,.158,.287,.096,.239,.031,.29,-.56,-.15);
 box(scarf,color,.335,.139,.238,.111,.269,.029,.41,-.63,.51);
 ball(scarf,brass,.308,.267,.389,.035,.035,.017);
 bake(hat,true);bake(scarf,true);
}

function sharedPart(source,step,size){
 // A look can be switched during a blink. Seed all faces from open eyes.
 source.skeleton.bones[1].userData.blink?.(1);
 const geo=crewGeometry(source.geometry,step);
 const kind=source.name.slice('Miaowl-'.length);
 const material=coatMaterial(source.material,size);
 return palette=>{
  let g=geo;
  if(kind==='body'){
   // Blink writes position only. Share indices, UVs, normals and weights.
   g=new T.BufferGeometry().setIndex(geo.index);
   for(const [k,a] of Object.entries(geo.attributes))g.setAttribute(k,k==='position'?a.clone():a);
  }
  const skin=bindMiaowl(g,material(palette),kind);
  skin.boundingSphere=new T.Sphere(new T.Vector3(),kind==='body'?1.6:2.55);
  skin.frustumCulled=true;
  return skin;
 };
}

export function realFlock(miaowl,wings,soft,mobile){
 const cell=soft ? .047 : mobile ? .038 : .028,size=soft?384:512;
 const body=sharedPart(miaowl,cell,size);
 const feathers=wings&&sharedPart(wings,cell*1.27,size);
 const range=soft?27:mobile?54:78;
 function companion(palette,color){
  const root=new T.Group(),skin=body(palette),fan=feathers?.(palette);
  root.name=color?'RealPirate':'RealCompanion';
  root.add(skin);
  if(fan)root.add(fan);
  if(color)pirateDress(skin,color);
  const bones={Head:skin.skeleton.bones[1]};
  function animate(frame){
   pose(skin,frame);
   if(fan)pose(fan,frame);
   root.scale.y=frame.asleep ? .8 : 1;
  }
  return {root,bones,pose:animate,range};
 }
 const loc=new T.Vector3();
 function pirate(bird,camera,time,flap,flight){
  const {cat,outfit}=bird;
  const {coat,color,simple}=outfit;
  const near=cat.getWorldPosition(loc).distanceToSquared(camera.position)<range*range;
  simple.visible=!near;
  if(!near){if(outfit.real)outfit.real.root.visible=false;return}
  if(!outfit.real){
   const tip=new T.Color(coat).multiplyScalar(.17).getHex();
   outfit.real=companion({coat,tip},color);
   cat.add(outfit.real.root);
  }
  const r=outfit.real;
  r.root.visible=true;
  r.pose({time,flap,flight,phase:0,stride:0,glide:0,bank:0,dive:0,land:0,action:0,
   menu:false,look:.14*Math.sin(time*2.3)});
  r.root.scale.setScalar(1.13);
 }
 function update({guard,patrol,p},camera){
  if(guard.active)for(const u of guard.units){
   for(const bird of [u,u.mate]){
    if(!bird.root.visible)continue;
    const offset=u.i+(bird.lookout?2.6:0);
    const flying=!u.hp&&!u.captured;
    const flap=flying?13*(bird.flyAway||0):(guard.t||0)*8+offset;
    pirate(bird,camera,p.time+offset,flap,flying?T.MathUtils.smoothstep(bird.wings[0].scale.x,.36,.98):0);
   }
  }
  if(patrol.active)for(const a of patrol.pairs){
   pirate(a,camera,p.time+a.i,patrol.time*(patrol.time>=90?14:12)+a.i,a.caught?0:1);
  }
 }
 return {companion,update};
}

// Covers inactive vessels as well: a later encounter reuses the same crew.
export function restorePirates({guard,patrol}){
 function reset({outfit}){
  outfit.simple.visible=true;
  if(outfit.real)outfit.real.root.visible=false;
 }
 for(const u of guard.pool||guard.units){reset(u);reset(u.mate)}
 for(const a of patrol.pairs)reset(a);
}
