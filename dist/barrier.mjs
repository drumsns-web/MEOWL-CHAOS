import * as T from './vendor/three.module.min.js';
import {sunDirection} from './orbit.mjs';

const {smoothstep}=T.MathUtils;
const tau=2*Math.PI,centerZ=5.3;
// Hull-local radii include the full swept wing tips, the rudder and the
// underside of the largest nacelles. The physics and shader share this frame.
const contours={
 balloon:[27,19,26,9.5],owl:[27,16,22,5.4],
 rotor:[22,14,22,2.5],crystal:[21,15,23,1.5]
};
const shape=a=>contours[a.craft]||contours.balloon;
const contact=.967;
function local(a,p,v){
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),x=p.x-a.x,z=p.z-a.z;
 const [w,h,d,y]=shape(a);
 return v.set((c*x+s*z)/w,(p.y-a.y+.55-y)/h,(c*z-s*x-centerZ)/d);
}
export function protectedByShip(a,p){
 return a?.y>=10000&&insideVeil(a,p);
}
// Companions respect the visible shell even during deployment. Only the
// player's actual crossing can spend a pass or trigger the impact pulse.
export function insideVeil(a,p){
 if(!a||a.y<8000||Math.abs(a.y-p.y)>32)return false;
 return local(a,p,scratch).lengthSq()<=1;
}
const scratch=new T.Vector3();
export function containCompanion(a,q){
 const [w,h,d,y]=shape(a);
 // Reserve a full wing stroke, including the coarser software shell.
 const limit=1-2/Math.min(w,h,d),r=local(a,q,scratch).length();
 if(r<=limit)return;
 const k=1-limit/r;
 q.x+=(a.x-Math.sin(a.yaw)*centerZ-q.x)*k;
 q.y+=(a.y+y-.55-q.y)*k;
 q.z+=(a.z+Math.cos(a.yaw)*centerZ-q.z)*k;
}
export const shieldMessage='バリアを展開します';
export class Barrier {
 constructor(){
  this.ready=true;this.pass=false;this.hit=new T.Vector3(0,1,0);
  this.start=new T.Vector3();this.end=new T.Vector3();this.last=-10;
  this.friendCharms=[];
 }
 // Crossing the deployment altitude arms one PA per ascent. A saved
 // high-altitude berth is already protected when its pilot loads the game.
 update(a,previous,game){
  const indoors=!!(game.indoor?.ship||game.piloting&&game.inCockpit);
  game.sfx?.shieldLocation?.(indoors);
  const nearby=game.piloting||game.indoor?.ship||Math.hypot(a.x-game.p.x,previous-game.p.y,a.z-game.p.z)<65;
  if(!this.ready&&a.y<7800){
   this.ready=true;
   if(!this.defense&&nearby)game.sfx?.releaseAnnouncement?.();
  }
  if(a.y<10000||game.indoor||game.piloting)this.pass=false;
  if(this.ready&&a.y>=8000){
   this.ready=false;
   if(previous<8000&&nearby&&!this.defense){
    game.sfx?.shieldAnnouncement?.(indoors);
    game.toast?.(shieldMessage,2.65);
   }
  }
 }
 // Resolve only an outward crossing. Approaches, automatic trips and
 // a one-use pass are allowed. Damp just the outward motion, so a bird
 // following the curve can turn or fly back without sticking to the skin.
 resolve(a,p,from){
  if(!a||a.y<10000||Math.abs(from.y-a.y)>33)return false;
  const start=local(a,from,this.start),end=local(a,p,this.end);
  const before=start.length(),r=end.length();
  if(before>1||r<contact||r<=before)return false;
  if(this.pass||p.guide){
   if(r>1){this.pass=false;this.last=p.time;this.hit.copy(end).normalize()}
   return false;
  }
  const pulse=p.time-this.last>.73;
  if(pulse){this.last=p.time;this.hit.copy(end).normalize()}
  const [w,h,d,y]=shape(a),c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  end.multiplyScalar((contact-(pulse?.008:0))/r);
  const x=end.x*w,z=end.z*d+centerZ;
  p.x=a.x+x*c-z*s;p.y=a.y+y-.55+end.y*h;p.z=a.z+x*s+z*c;
  p.autoClimb=p.cruise=p.diving=false;
  if(pulse){
   const n=scratch.set(end.x/w,end.y/h,end.z/d).normalize();
   const along=Math.sin(p.heading-a.yaw)*n.x-Math.cos(p.heading-a.yaw)*n.z;
   const push=Math.max(0,along*p.speed+n.y*p.rise);
   p.speed-=1.42*push*along;p.rise-=1.42*push*n.y;
  }
  return pulse;
 }
 intercept(a,q,time){
  if(!this.defense)return false;
  const [w,h,d,y]=shape(a);
  const u=q.x/w,v=(q.y-y)/h,z=(q.z-centerZ)/d;
  if(u*u+v*v+z*z>1)return false;
  this.hit.set(u,v,z).normalize();this.last=time;
  return true;
 }
 draw(game){
  const {ship,dock:a,flock=[]}=game.nest.estate,p=game.p;
  const inside=protectedByShip(a,p);
  const outside=!game.indoor&&!game.piloting&&!inside;
  const personal=outside&&p.y>=10000;
  const soft=!!game.world.scene.userData.soft,mode=game.light.mode;
  if(ship&&a&&(this.defense||a.y>=5000)&&ship.root.visible){
   const view=this.view??=new Shell(ship.root,soft,false);
   const [w,h,d,y]=shape(a);
   view.group.visible=true;view.group.position.set(0,y,centerZ);
   view.group.scale.set(w,h,d);
   view.paint(p.time,this.defense?1:smoothstep(a.y,8000,10000),mode,this.hit,p.time-this.last);
   view.posts.visible=true;
   view.caps.opacity=smoothstep(a.y,5000,8000)*(.82+.16*Math.sin(p.time*2));
   view.caps.color.set(mode===2?0xffdc80:0xc2fffe);
  }else if(this.view){this.view.group.visible=false;this.view.posts.visible=false}
  // Share the small shell geometry, shader and light calculation. In first
  // person only Meowl's own bubble is hidden from the camera.
  const scene=game.world.scene;
  if(this.charm)this.charm.group.visible=false;
  for(const bubble of this.friendCharms)if(bubble)bubble.visible=false;
  const rescue=game.rescue;
  if(rescue?.mode==='ward')return;
  const waiting=rescue?.protectedBirds;
  if(!waiting&&(!outside||!personal&&!flock.some(f=>f.root.position.y>=10000)))return;
  const charm=this.charm??=new Shell(scene,soft,true);
  charm.paint(p.time,.88,mode,this.hit,10);
  charm.group.position.set(p.x,p.y+.56,p.z);
  charm.group.scale.set(1.56,1.42,1.56);
  charm.group.visible=personal&&!game.follow.firstPerson;
  if(waiting){
   charm.group.visible=game.player.visible&&rescue.mode!=='carry';
   charm.group.position.copy(game.player.position);charm.group.position.y+=.52;
   charm.group.scale.setScalar(rescue.prison?.68:.88);
  }
  for(const {root,i} of flock){
   const protectedPal=waiting&&rescue.isDown(i);
   if(!root.visible||!protectedPal&&(root.parent!==scene||!personal&&root.position.y<10000))continue;
   let bubble=this.friendCharms[i];
   if(!bubble){
    bubble=this.friendCharms[i]=new T.Group();
    bubble.add(charm.skin.clone(),charm.feathers.clone());
    scene.add(bubble);
   }
   bubble.scale.set(1.56,1.42,1.56);
   if(protectedPal)bubble.scale.setScalar(.84);
   bubble.visible=true;
   bubble.position.copy(root.position);bubble.position.y+=.56;
   bubble.children[1].rotation.set(.13*Math.sin(p.time*.28+i),p.time*.34+i*2.1,0);
  }
 }
}

// Shared transparent geometry for the ship and the small travelling charm.
// In software mode the mesh, flowing feathers and expanding rings are drawn
// after the sky too, without relying on custom shaders or framebuffer effects.
function veil(parent,geo,color,order){
 const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,fog:false,
  toneMapped:false,side:T.DoubleSide});
 mat.forceSinglePass=true;mat.userData.veil=true;
 const mesh=new T.Mesh(geo,mat);parent.add(mesh);
 mesh.userData.glass=true;mesh.renderOrder=order;
 return mesh;
}
function featherBand(count,size){
 const verts=[],idx=[];
 for(let i=0;i<count;i++){
  const a=i*2.4,b=.79*Math.sin(i*4.51+.4);
  const n=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));
  const east=new T.Vector3(-Math.sin(a),0,Math.cos(a)),up=east.clone().cross(n);
  function point(u,v){
   const p=n.clone().addScaledVector(up,size*(v+u*.37)).addScaledVector(east,size*(u-.37*v+.17*v*v));
   verts.push(...p.setLength(.998).toArray());
  }
  function strip(u1,u2,y1,y2,width){
   const k=verts.length/3;
   point(u1-width,y1);point(u1+width,y1);point(u2+.002,y2);point(u2-.002,y2);
   idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  strip(0,0,-1,1,.038);
  for(let j=0;j<7;j++)for(const s of [-1,1]){
   const t=j/7,v=t*1.44-.74,w=s*Math.sin(.56+t*2.35)*.29;
   const k=verts.length/3;
   point(0,v);point(w,v+.37);point(w*.92,v+.51);point(0,v+.19);
   idx.push(k,k+1,k+2,k,k+2,k+3);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);return g;
}
class Shell {
 constructor(parent,soft,small){
  const group=this.group=new T.Group();parent.add(group);
  const skin=this.skin=veil(group,new T.SphereGeometry(1,soft?26:64,soft?16:40),0x86e6ff,112);
  this.feathers=veil(group,featherBand(small?7:40,small?.124:.075),0xffefbd,113);
  this.small=small;
  this.ring=veil(group,new T.RingGeometry(.952,1,48),0xb9ffff,114);
  this.state={clock:{value:0},sunRay:{value:new T.Vector3()},night:{value:0},point:{value:new T.Vector3()},age:{value:10},power:{value:0}};
  if(!soft){
   skin.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,this.state);
    s.vertexShader=`varying vec3 unitPos,lookRay,wn;
     uniform vec3 point;uniform float age;
     `+s.vertexShader.replace('#include <begin_vertex>',`
      unitPos=position;
      float swell=exp(-35.*dot(position-point,position-point))*max(0.,1.-age*2.);
      vec3 transformed=position*(1.+.039*swell*sin(min(1.,age*3.5)*3.14159));
      lookRay=normalize(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz);
      wn=inverseTransformDirection(normalMatrix*normal,viewMatrix);`);
    s.fragmentShader=`varying vec3 unitPos,lookRay,wn;
     uniform float clock,night,power,age;
     uniform vec3 sunRay,point;
     `+s.fragmentShader.replace('#include <color_fragment>',`
      vec3 N=normalize(wn),V=normalize(lookRay);
      float edge=pow(1.-abs(dot(N,V)),2.7);
      float sun=clamp(dot(N,sunRay)*.5+.5,0.,1.);
      float glint=pow(max(0.,dot(reflect(-sunRay,N),V)),64.);
      float phase=dot(N,V)*13.+N.y*4.5+clock*.49+sun*3.;
      vec3 pastel=.56+.42*cos(phase+vec3(0.,2.09,4.19));
      vec3 blue=vec3(.14,.78,1.);
      vec3 hue=mix(mix(blue,pastel,.39+.54*sun),mix(blue,vec3(1.,.74,.24),smoothstep(.46,.92,sun)),night);
      float travel=distance(normalize(unitPos),point)-age*.70;
      float wave=(exp(-2200.*travel*travel)+.5*exp(-2800.*pow(abs(travel+.096),2.)))*max(0.,1.-age*.9);
      float band=exp(-90.*pow(abs(unitPos.y-mix(-1.15,1.23,power)),2.));
      diffuseColor.rgb=mix(hue,vec3(.84,1.,1.),min(1.,wave+glint+.32*edge));
      diffuseColor.a=power*(.015+edge*(.57+.19*night)+.33*glint+.42*wave+.24*band);
     `);
   };
  }
  if(small)return;
  const posts=this.posts=new T.Group();parent.add(posts);
  const caps=this.caps=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,fog:false});
  const sphere=new T.SphereGeometry(.197,8,6);
  // Batch every fence light into one draw call.
  const pts=[],ids=[];
  for(let i=0;i<40;i++){
   const theta=tau*i/40,base=pts.length/3;
   const pos=sphere.attributes.position;
   for(let j=0;j<pos.count;j++)pts.push(9.18*Math.sin(theta)+pos.getX(j),1.09+pos.getY(j),4.5+11.26*Math.cos(theta)+pos.getZ(j));
   for(const k of sphere.index.array)ids.push(base+k);
  }
  const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(pts,3));cap.setIndex(ids);
  posts.add(new T.Mesh(cap,caps));
 }
 paint(t,power,mode,point,age){
  this.group.visible=power>.001;
  if(!this.group.visible)return;
  const u=this.state;
  u.power.value=power;u.sunRay.value.copy(sunDirection(mode));u.clock.value=t;
  u.night.value=mode===2?1:0;u.age.value=age;u.point.value.copy(point);
  this.skin.material.opacity=power*(this.small?.092:.039);
  this.feathers.rotation.y=t*(this.small?.34:.038);
  this.feathers.rotation.x=.13*Math.sin(t*.28);
  this.feathers.material.opacity=power*(this.small?.51:.26);
  const ring=this.ring;
  ring.visible=age>=0&&age<1.15;
  if(ring.visible){
   const a=age*.69+.03;
   ring.position.copy(point).multiplyScalar(Math.cos(a));
   ring.quaternion.setFromUnitVectors(zAxis,point);ring.scale.setScalar(Math.sin(a));
   ring.material.opacity=(1-age/1.15)*.68;
  }
 }
}
const zAxis=new T.Vector3(0,0,1);
