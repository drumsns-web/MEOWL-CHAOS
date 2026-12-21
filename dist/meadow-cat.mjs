import * as T from './vendor/three.module.min.js';
import {openEyes,localSkin} from './miaowl-rig.mjs';
const {lerp,smoothstep}=T.MathUtils;

// Access the same 37 joints used by the portable GLB clips. Gait, banking
// and the grasp phases here follow live movement and the fish contact time.
export function meadowCat(gltf){
 const root=gltf.scene;
 const bones={},eyes=[];
 root.traverse(o=>{
  if(o.isBone)bones[o.name]=o;
  if(!o.isSkinnedMesh)return;
  o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;
  const m=o.material;
  m.userData.miaowl=true;
  m.userData.illustrated=true;
  m.toneMapped=false;
  if(m.name==='Iris')m.roughness=.59;
  if(m.name==='Iris'||m.name==='Catchlight'){
   const pos=o.geometry.attributes.position;
   eyes.push({mesh:o,pos,base:pos.array.slice(),shine:m.name==='Catchlight'});
  }
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.08,.93,.84),.28);
    float edge=1.-abs(dot(normal,normalize(vViewPosition)));
    outgoingLight+=vec3(.82,.52,.22)*smoothstep(.57,1.,edge)*.32;
    #include <opaque_fragment>`);
  };
 });
 if(!bones.Head||!bones.Wing_L)throw Error('Incomplete character skeleton');
 localSkin(root);
 root.name='MeadowCat';
 root.scale.setScalar(.486);root.position.y=-.018;
 const feet=[];
 for(const side of ['L','R'])for(const direction of ['Front','Hind'])for(const i of [1,2]){
  const name='_'+side+'_'+direction+i;
  feet.push([direction==='Front'?1:-1,bones['Toe'+name],bones['Bend'+name],bones['Tip'+name]]);
 }
 let previousOpen=1;
 const ready=frame=>{
  const {time:t,phase,stride,flight,glide,flap,action,bank,dive,menu,look=0,catchPhase=0,wind=0,holding=false}=frame;
  const idle=Math.sin(t*2.7),wave=Math.sin(flap),lag=Math.sin(flap-.81),soar=Number(glide||0);
  const aperture=openEyes(t,frame.asleep);
  if(aperture!==previousOpen){
   previousOpen=aperture;
   for(const {mesh,pos,base,shine} of eyes){
    mesh.visible=!shine||aperture>.48;
    for(let i=0;i<pos.count;i++){
     const dx=(Math.abs(base[3*i])-.386)/.24,dy=base[3*i+1]-2.244;
     pos.setY(i,2.244+dy*(.072+.928*aperture)+(1-aperture)*(.041*dx*dx-.043));
    }
    pos.needsUpdate=true;
   }
  }
  const open=menu?1:smoothstep(flight,.02,.95);
  const curl=holding?1:smoothstep(catchPhase,.27,.62);
  const reach=holding?.5:smoothstep(catchPhase,0,.35)*(1-.5*smoothstep(catchPhase,.7,1));
  bones.Head.rotation.set(.029*idle-.11*flight+.14*dive-.09*action,
   menu?.132*Math.sin(t*1.1):look, .033*Math.sin(t*1.7)+.15*bank-.36*wind,'YXZ');
  const sit=Number(frame.seated||0);
  bones.Tail.rotation.set(.1*idle-.04*open+(holding?.382:0)+.115*wave*open+.38*sit,.16*Math.sin(t*3.4)+bank*.23,.035*idle);
  for(const side of ['L','R']){
   const s=side==='L'?1:-1;
   const arm=bones['Wing_'+side],wrist=bones['Wrist_'+side];
   const shoulder=-.165+(.45-.382*soar)*wave+.05*wind-.18*dive;
   arm.rotation.set(-.056*open,s*lerp(1.395,.026+.13*dive,open),s*lerp(-.72+.027*idle+.05*stride,shoulder,open),'YZX');
   arm.scale.setScalar(.482+.518*open);
   wrist.rotation.set(0,s*lerp(.31,-.04,open),s*lerp(-.14,-.086+.29*lag*(1-soar)-.2*dive,open));
   bones['Ear_'+side].rotation.set(.04*Math.cos(t*3.2),0,s*.046*idle-.29*wind);
   const step=stride*Math.sin(phase+(s===1?0:Math.PI));
   bones['Leg_'+side].rotation.set(.53*step+.43*flight*(1-reach)-.4*reach-1.19*sit,0,s*(.16*sit-.055*reach));
   bones['Foot_'+side].rotation.set(-.28*step-.18*flight*(1-reach)+.4*reach+.97*sit,0,s*.055*reach);
  }
  const flex=frame.perched?.74:catchPhase?curl:.27*open+.35*sit;
  for(const [s,toe,bend,tip] of feet){
   toe.rotation.x=s*.288*smoothstep(flex,0,.62);
   bend.rotation.x=s*.838*smoothstep(flex,.12,.92);
   tip.rotation.x=s*.332*smoothstep(flex,.28,.98);
  }
 };
 // The source may be mid-blink or in the middle of a wing beat when a
 // game starts. Copy the rest eye positions and bind each skin to its own
 // bones. The index, UV, normal and static position buffers stay shared.
 function companion(palette){
  const copy=root.clone(true),joints={},skins=new Map();
  copy.visible=true;
  copy.traverse(o=>{if(o.isBone)joints[o.name]=o});
  copy.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   const sk=o.skeleton;
   if(!skins.has(sk))skins.set(sk,new T.Skeleton(sk.bones.map(b=>joints[b.name]),sk.boneInverses.slice()));
   o.bind(skins.get(sk),o.bindMatrix);
   const g=o.geometry,m=o.material;
   o.visible=true;
   if(m.name==='Tabby'){
    o.material=m.clone();
    o.material.map=coatMap(m.map,palette);
    return;
   }
   const part=new T.BufferGeometry();
   part.setIndex(g.index);
   for(const [name,a] of Object.entries(g.attributes))part.setAttribute(name,a);
   const eye=eyes.find(e=>e.mesh.geometry===g);
   if(eye)part.setAttribute('position',new T.BufferAttribute(eye.base.slice(),3));
   if(m.name==='Plumage'){
    const paint=g.attributes.color.clone(),c=new T.Color(),rgb=new Float32Array(3);
    const fur=sk.bones.map(b=>/^(Chest|Tail|Ear_|Wing_|Wrist_)/.test(b.name));
    for(let i=0;i<paint.count;i++){
     // Leave the nose, mouth and the orange feet exactly as on Meowl.
     if(!fur[g.attributes.skinIndex.getX(i)])continue;
     c.fromBufferAttribute(paint,i).convertLinearToSRGB().multiplyScalar(255).toArray(rgb);
     if(rgb[0]>225&&rgb[1]-rgb[2]<(rgb[0]-rgb[1])*.65)continue;
     dye(rgb,0,palette);
     c.fromArray(rgb).multiplyScalar(1/255).convertSRGBToLinear();
     paint.setXYZ(i,c.r,c.g,c.b);
    }
    part.setAttribute('color',paint);
   }
   o.geometry=part;
  });
  const pal=meadowCat({scene:copy});
  // Enclose the full wing stroke. A hidden companion should not require
  // per-vertex CPU skinning just to compute a new bound each frame.
  copy.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   o.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,0),3.95);
   o.frustumCulled=true;
  });
  return pal;
 }
 return {root,pose:ready,companion,bones};
}

// The head and chest use a UV atlas, while ears, tail and wings use vertex
// colours. Apply the same ramp to both, preserving cream, pink and gold.
function dye(data,i,{coat,tip}){
 const r=data[i],g=data[i+1],b=data[i+2];
 if(r-b<20||g-b<9||r-g<18)return;
 const weight=smoothstep(r-g,18,43)*smoothstep(g-b,9,23);
 const u=(r-84)/126;
 for(let k=0;k<3;k++){
  const shift=16-8*k,dark=tip>>shift&255,mid=coat>>shift&255;
  data[i+k]=lerp(data[i+k],T.MathUtils.clamp(lerp(dark,mid,u),0,255),weight);
 }
}
function coatMap(source,palette){
 const size=512,canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source.image,0,0,size,size);
 const {data}=ctx.getImageData(0,0,size,size);
 for(let i=0;i<data.length;i+=4)dye(data,i,palette);
 const map=new T.DataTexture(new Uint8Array(data.buffer),size,size);
 map.colorSpace=source.colorSpace;map.flipY=source.flipY;
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.needsUpdate=true;
 return map;
}
