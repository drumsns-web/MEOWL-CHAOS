import * as T from './vendor/three.module.min.js';
import {fauna} from './valley-assets.mjs';
import {channel,slope,width,land,random,shoal,catchable,clamp,smooth,WATER_Y,HALF_X,SHOALS,thermals,mix} from './valley.mjs';

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function animal(kind){
  const data=fauna[kind],bird=!!data.span;
  const v=Float32Array.from(new Int16Array(bytes(data.p).buffer),q=>q/30000);
  const index=new Uint16Array(bytes(data.i).buffer),color=bytes(data.c);
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.BufferAttribute(v.slice(),3).setUsage(T.DynamicDrawUsage));
  mesh.setIndex(new T.BufferAttribute(index,1));
  mesh.computeVertexNormals();mesh.computeBoundingSphere();
  mesh.boundingSphere.radius*=1.35;
  const palette=document.createElement('canvas');palette.width=128;palette.height=2;
  const c=palette.getContext('2d'),ramp=c.createLinearGradient(0,0,128,0);
  const colors={
    bird:['#272336','#674539','#bb824a','#ffda94','#fff7cf'],
    kite:['#181d32','#423044','#875639','#db9a58','#fff1bd'],
    bass:['#0d3646','#185566','#44946b','#b6d96b','#f5ffcb'],
    salmon:['#182d50','#425578','#e96450','#ffa679','#fff2c8']
  }[kind];
  colors.forEach((v,i)=>ramp.addColorStop(i/4,v));
  c.fillStyle=ramp;c.fillRect(0,0,128,2);
  const tex=new T.CanvasTexture(palette);tex.colorSpace=T.SRGBColorSpace;
  const uv=[];
  for(let j=0;j<color.length;j+=3){
    let light=(color[j]+color[j+1]+color[j+2])/765;
    if(!bird)light=light*.68+.26-clamp(v[j+1]/data.len,-.2,.2);
    uv.push(clamp(light,.01,.99),.5);
  }
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const material=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,flatShading:true});
  function pose(g,t,flap){
    const a=g.attributes.position,p=a.array;
    for(let j=0;j<p.length;j+=3){
      if(bird){
        const x=Math.abs(v[j]),y=v[j+1]-data.sy;
        const w=smooth((x-.75*data.sx)/(data.sx*.9))*smooth((v[j+2]-data.tail)/.06);
        const r=x-data.sx;
        const angle=w*(.065+flap*(.55*Math.sin(t)+.28*Math.sin(t-.78)*x/data.span)-data.rest);
        p[j]=Math.sign(v[j])*(data.sx+r*Math.cos(angle)-y*Math.sin(angle));
        p[j+1]=data.sy+r*Math.sin(angle)+y*Math.cos(angle);
      }else{
        const f=.5-v[j+2]/data.len;
        p[j]=v[j]+data.len*(.016+.18*f*f)*Math.sin(t-f*2.4);
      }
    }
    a.needsUpdate=true;
  }
  return {mesh,material,pose};
}
// Each kite has a territory, an elliptical turn and a slower drift of its own.
// The player only affects visibility and audibility, never the route.
const territories=[
  [-198,-150,80,62,.113,.29,82],
  [-54,12,114,61,-.1,2.65,65],
  [186,-147,104,73,.092,-1,115],
  [-213,94,86,96,-.113,.9,88],
  [171,30,121,61,.086,2.15,76],
  [85,150,132,68,-.09,.8,100],
  ...thermals.map(({x,z,r,top,spin},i)=>[x,z,r*.53,r*.47,spin*.48,i*1.73,top-36])
];
export const KITES=territories.length;
export function kiteFlight(index,t,out={}){
  const [cx,cz,rx,rz,w,start,alt]=territories[index];
  const a=t*w+start,u=.033*t+index*2.3,v=.024*t+index*1.7;
  const c=Math.cos(a),s=Math.sin(a),h=.073*t+index*3;
  const circling=index>=territories.length-thermals.length;
  const driftX=circling?2:17,driftZ=circling?2:15;
  out.x=cx+rx*c+driftX*Math.sin(u);
  out.z=cz+rz*s+driftZ*Math.sin(v);
  out.y=alt-12*Math.cos(h)+3.5*Math.sin(v);
  const dx=-w*rx*s+.033*driftX*Math.cos(u),dz=w*rz*c+.024*driftZ*Math.cos(v);
  const dy=.876*Math.sin(h)+.084*Math.cos(v);
  const speed=Math.hypot(dx,dz);
  out.yaw=Math.atan2(dx,dz);out.pitch=-Math.atan2(dy,speed);
  out.bank=Math.atan2(w*w*(dz*rx*c-dx*rz*s),9.81*speed);
  return out;
}
// Centres sit 33–51 cm below the surface. Even the salmon's dorsal fin
// (22 cm above its centre) stays submerged while swimming.
export function swimFish(f,t){
  const {j,phase,site}=f;
  const time=site?Math.max(0,t-site.time):t;
  const a=time*(.54+j*.065)+phase;
  const cx=site?clamp(site.x,-HALF_X+2,HALF_X-2):f.home.x+(j-1.5)*1.9;
  const x=cx+1.95*Math.sin(a);
  const half=width(x)*Math.hypot(1,slope(x));
  const side=site?clamp(site.z-channel(site.x),-.48*half,.48*half):(j%2?1:-1)*.86;
  const radius=Math.min(site?1.65:2.7,half*.25);
  const z=channel(x)+side+radius*Math.cos(a);
  const depth=.42+.09*Math.sin(phase+t*1.28);
  const dx=1.95*Math.cos(a),dz=-radius*Math.sin(a)+slope(x)*dx;
  f.yaw=Math.atan2(dx,dz);
  if(!site){f.x=x;f.z=z;f.y=WATER_Y-depth;return}
  // Join a new swimming circuit at the splash, even far from the old shoal.
  const u=smooth(time/1.8);
  f.x=mix(site.x,x,u);f.z=mix(site.z,z,u);
  f.y=WATER_Y-depth*smooth(time/.42);
  if(time<1.8){
    const heading=Math.atan2(x-site.x,z-site.z);
    f.yaw=heading+Math.atan2(Math.sin(f.yaw-heading),Math.cos(f.yaw-heading))*u;
  }
}
// One translucent mesh for all nearby fish. Project each outline on
// the actual bed and draw it under the surface, before the ripples.
function fishShadows(scene,groundAt){
  const shape=[[0,.49],[.12,.26],[.12,.04],[.04,-.28],[.115,-.49],[-.115,-.49],[-.04,-.28],[-.12,.04],[-.12,.26]];
  const g=new T.BufferGeometry(),n=shape.length;
  const points=new T.BufferAttribute(new Float32Array(SHOALS*4*n*3),3).setUsage(T.DynamicDrawUsage);
  const faces=[];
  for(let i=0;i<SHOALS*4;i++)for(const j of [0,1,8,1,2,7,1,7,8,2,3,6,2,6,7,3,4,5,3,5,6])faces.push(i*n+j);
  g.setAttribute('position',points);g.setIndex(faces);
  const mat=new T.MeshBasicMaterial({color:0x125265,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=-2;scene.add(mesh);
  return (fish,p)=>{
    let offset=0;
    for(const f of fish){
      if(!f.o.visible||f.mode&&f.mode!=='released'||(p.x-f.x)**2+(p.z-f.z)**2+p.y*p.y>42**2)continue;
      const gap=f.y-groundAt(f.x,f.z);
      if(gap<.16)continue;
      const length=f.type==='salmon'?1.35:1.02;
      const c=Math.cos(f.yaw)*length,s=Math.sin(f.yaw)*length;
      for(const [u,v] of shape){
        const x=f.x+gap*.41+u*c+v*s,z=f.z-gap*.28-u*s+v*c;
        points.setXYZ(offset++,x,Math.min(-.01,groundAt(x,z)+.023),z);
      }
    }
    mesh.visible=offset>0;g.setDrawRange(0,offset/n*21);
    points.needsUpdate=mesh.visible;
  };
}
// Keep the drop site and the pickup test in the same world coordinates,
// including frames where a moving ship comes back into view.
export function syncDeckFish(f){
  const {ship,local}=f.site,c=Math.cos(ship.yaw),s=Math.sin(ship.yaw);
  f.site.x=f.x=ship.x+c*local.x-s*local.z;
  f.site.z=f.z=ship.z+s*local.x+c*local.z;
  f.y=ship.y+(f.type==='salmon'?.15:.125);
  f.yaw=local.yaw-ship.yaw;
}
export function wildlife(scene,soft,groundAt=land){
  const shadows=fishShadows(scene,groundAt);
  const rnd=random(504),models={};
  for(const k of ['bird','kite','bass','salmon'])models[k]=animal(k);
  const birds=[],fish=[],kites=[];
  const ring=new T.RingGeometry(.91,1,24);ring.rotateX(-Math.PI/2);
  const white=new T.MeshBasicMaterial({color:0xb5ffff,transparent:true,opacity:.65,side:T.DoubleSide});
  function swimmer(i,j){
    const type=(i+j)%2?'bass':'salmon',m=models[type],home=shoal(i);
    const o=new T.Mesh(m.mesh,m.material);
    o.visible=false;
    const size=type==='bass'?1.02:1.35;
    o.scale.setScalar(size/fauna[type].len);
    const ripple=new T.Mesh(ring,white);
    fish.push({o,type,m,ripple,home,j,phase:rnd()*6.28,cool:0,x:home.x,z:home.z});
  }
  for(let i=0;i<SHOALS;i++)for(let j=0;j<4;j++)swimmer(i,j);
  for(let i=0;i<KITES*4;i++){
    const kite=i%4===0,kind=kite?'kite':'bird',m=models[kind];
    if(!kite&&(i>=48||(i>=24&&i%4===3)||(soft&&i%24>=14)))continue;
    const o=new T.Mesh(m.mesh.clone(),m.material);
    o.rotation.order='YXZ';o.scale.setScalar(kite?1.38:2.22);
    const b={o,kite,m,i,phase:rnd()*6.28};
    scene.add(o);birds.push(b);
    if(kite){
      b.index=kites.length;b.route={};b.callAt=3+b.index*2.7;
      kites.push(b);
    }
  }
  const focus=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xffea69,side:T.DoubleSide,depthWrite:false,transparent:true}));
  focus.renderOrder=4;scene.add(focus);
  const glow=new T.MeshBasicMaterial({color:0xffed68,side:T.DoubleSide,depthWrite:false});
  function tick(p,dt,busy=false,riverEye=false){
    const t=p.time;
    for(const b of birds){
      const {o,m,kite,i,phase}=b,flock=i%4;
      if(kite){
        const q=kiteFlight(b.index,t,b.route);
        o.position.set(q.x,q.y,q.z);
        o.rotation.set(q.pitch,q.yaw,q.bank,'YXZ');
        o.visible=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<(soft?150:240);
        if(o.visible)m.pose(o.geometry,t*6.1+phase,b.index>=KITES-thermals.length?.055:.055+.91*smooth((Math.cos(t*.74+phase)-.52)*3));
      }else{
        const k=(i%24/4)|0,a=t*.195+k*.066+flock*1.34;
        const center=i>=24?(flock===1?-512:529):[-270,-192,41,210][flock];
        const x=center+76*Math.cos(a)-k*3.8;
        const z=channel(x)+Math.sin(a)*33+(k%2?1:-1)*k*2.45;
        const floor=land(x,z),target=Math.max(floor+14,19+6*flock+3*Math.cos(t*.5+phase)+k*.48);
        b.height??=target;
        const y=b.height=Math.max(floor+3,b.height+clamp(target-b.height,-3*dt,3*dt));
        o.visible=Math.hypot(x-p.x,z-p.z,y-p.y)<(soft?125:225);
        if(!o.visible)continue;
        const u=-76*Math.sin(a),v=33*Math.cos(a)+u*slope(x);
        o.position.set(x,y,z);o.rotation.y=Math.atan2(u,v);o.rotation.z=.19*Math.cos(a);
        m.pose(o.geometry,t*16+phase,.82);
      }
    }
    for(const f of fish){
      const {o,phase,m,ripple}=f;
      if(f.mode==='carried'||f.mode==='falling'){
        ripple.visible=false;
        continue; // The claws and the drop animation own the transform and visibility.
      }
      f.cool=Math.max(0,f.cool-dt);
      if(f.site?.ship)syncDeckFish(f);
      const at=f.site||f.home;
      if(f.cool>0||Math.abs(at.x-p.x)>122||Math.abs(at.z-p.z)>116||!f.mode&&p.y>85){
        o.visible=ripple.visible=false;
        if(o.parent===scene)scene.remove(o,ripple);
        if(o.geometry!==m.mesh){o.geometry.dispose();o.geometry=m.mesh}
        continue;
      }
      if(!o.parent)scene.add(o,ripple);
      if(o.geometry===m.mesh)o.geometry=m.mesh.clone();
      const ground=f.mode==='ground';
      if(!ground)swimFish(f,t);
      o.visible=Math.abs(f.x-p.x)<110&&Math.abs(f.z-p.z)<100&&
        (f.mode==='released'||ground||p.y<85);
      ripple.visible=false;
      if(!o.visible)continue;
      if(ground){
        const age=t-f.site.time;
        const twitch=Math.max(0,Math.cos(age*2.7))**8;
        o.position.set(f.x,f.y+.042*twitch,f.z);
        o.rotation.set(.1*twitch*Math.sin(t*14),f.yaw,1.46+.16*twitch);
        m.pose(o.geometry,t*3+twitch*2+phase);
        continue;
      }
      o.position.set(f.x,f.y,f.z);o.rotation.set(0,f.yaw,0);
      m.pose(o.geometry,t*8+phase);
      const marked=riverEye&&p.y<45&&Math.hypot(f.x-p.x,f.z-p.z)<48;
      ripple.material=marked?glow:white;
      ripple.visible=marked||Math.sin(phase+t*1.65)>.24;
      ripple.position.set(f.x,WATER_Y+.018,f.z);
      ripple.scale.setScalar((marked?1.42:.62)+.23*Math.sin(t*2+phase));
    }
    shadows(fish,p);
    const target=busy?null:catchable(p,fish);
    focus.visible=!!target;
    if(target){
      focus.position.set(target.x,target.mode==='ground'?target.y-.08:WATER_Y+.045,target.z);
      focus.scale.setScalar(1.06+.09*Math.sin(t*6));
    }
    return target;
  }
  return {fish,kites,tick,reset(){
    for(const f of fish){
      f.cool=0;f.mode=f.site=null;
      if(f.baseScale)f.o.scale.copy(f.baseScale);
    }
    for(const b of kites)b.callAt=3+b.index*2.7;
  }};
}
