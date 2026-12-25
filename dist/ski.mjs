import * as T from './vendor/three.module.min.js';
import {land,hasSnow,summit,HALF_X,HALF_Z,WATER_Y,clamp,mix} from './valley.mjs';

// Only terrain can carry snow. Decks, roofs and the river are separate
// contact surfaces. Use the same interpolated mesh as the walking player.
export function onSnow(p){
  if(!p.grounded||p.perch||p.floating||p.boat||p.onAirship?.(p.x,p.z)||p.onRoof?.(p.x,p.z))return false;
  const h=(p.terrain||land)(p.x,p.z);
  return Math.abs(p.y-h-.025)<.12&&hasSnow(p.x,p.z,h,p.winter);
}
export function approachingGrass(p){
  const s=p.skis;
  if(!p.grounded||p.speed<3||s.nextProbe>p.time)return false;
  s.nextProbe=p.time+.4;
  const x=p.x+3*p.speed*Math.sin(p.heading),z=p.z-3*p.speed*Math.cos(p.heading);
  if(hasSnow(x,z,(p.terrain||land)(x,z),p.winter))return false;
  s.nextProbe=p.time+8;
  return true;
}
function grade(p){
  const {x,z,terrain:height=land}=p;
  return {x:(height(x+1,z)-height(x-1,z))*.5,z:(height(x,z+1)-height(x,z-1))*.5};
}
export function putOnSkis(p){
  if(!onSnow(p))return false;
  const g=grade(p);
  p.clearPerch();p.jump.reset();p.pullUp();
  p.cruise=p.autoClimb=false;p.guide=null;
  p.turn=p.rise=p.groundSpeed=p.verticalSpeed=p.speed=0;
  p.heading=Math.hypot(g.x,g.z)>.075?Math.atan2(-g.x,g.z):Math.PI;
  const pitch=Math.atan(g.x*Math.sin(p.heading)-g.z*Math.cos(p.heading));
  p.skis={speed:0,trip:0,braking:false,parked:false,pitch,roll:0,look:pitch};
  return true;
}
export function takeOffSkis(p){
  p.skis=null;
  p.groundSpeed=p.speed=p.turn=p.verticalSpeed=0;
  if(p.grounded)p.rise=0;
}
export function skiTick(p,dt,{forward,turn,fast,brake,jump}){
  const s=p.skis,initial=p.y,height=p.terrain||land;
  const steps=Math.max(1,Math.ceil(dt*60)),t=dt/steps;
  p.arrived=p.edge=p.groundLanded=p.leafImpact=false;p.waterImpact=0;
  p.time+=dt;
  for(let i=0;i<steps;i++){
    const from={x:p.x,y:p.y,z:p.z};
    const g=grade(p);
    s.braking=p.grounded&&(brake||forward<-.1);
    const rate=mix(2.55,1.04,clamp(s.speed/26,0,1));
    p.turn=mix(p.turn,turn*rate*(p.grounded?1:.33),1-Math.exp(-t*10));
    p.heading+=p.turn*t;
    const dx=Math.sin(p.heading),dz=-Math.cos(p.heading);
    const pitch=Math.atan(dx*g.x+dz*g.z);
    const roll=Math.atan((dz*g.x-dx*g.z)*Math.cos(pitch));
    s.look=mix(s.look,pitch,1-Math.exp(-t*5));
    if(p.grounded){
      s.pitch=pitch;s.roll=roll;
      const push=fast?1:Math.max(0,forward);
      if(push&&!s.braking)s.parked=false;
      const thrust=push*Math.max(0,8-.6*s.speed);
      const acc=thrust-9.81*Math.sin(pitch)-.5-(fast?.0055:.0095)*s.speed*s.speed;
      s.speed=s.parked?0:clamp(s.speed+(s.braking?-17:acc)*t,0,fast?36:29);
      if(s.braking&&!s.speed)s.parked=true;
      p.speed=s.speed*Math.cos(pitch);
      if(!i&&jump){
        p.grounded=false;p.jump.hops=1;
        p.rise=5.2+s.speed*Math.sin(pitch);
      }
    }
    const x=p.x+dx*p.speed*t,z=p.z+dz*p.speed*t;
    p.edge=Math.abs(x)>HALF_X||Math.abs(z)>HALF_Z;
    if(p.edge||p.blocked(x,z,p.grounded)||p.grounded&&p.terrain&&p.ground(x,z)>height(x,z)+.1){
      s.parked=true;s.speed=p.speed=0;
    }else {p.x=x;p.z=z}
    const h=height(p.x,p.z),water=h<=WATER_Y,floor=water?WATER_Y:h+.025;
    if(p.grounded&&water)p.touchDown(floor,true);
    else if(p.grounded)p.y=floor;
    else {
      p.y+=p.rise*t-4.905*t*t;p.rise-=9.81*t;
      s.pitch=mix(s.pitch,Math.atan2(p.rise,Math.max(9,p.speed)),1-Math.exp(-5*t));
      s.roll*=Math.exp(-t*5);
      if(p.y<=floor){
        p.touchDown(floor,water);
        s.pitch=pitch;s.roll=roll;
      }
    }
    p.resolveMotion?.(p,from);
    const horizontal=Math.hypot(p.x-from.x,p.z-from.z);
    const travel=Math.hypot(horizontal,p.y-from.y);
    s.trip+=travel;p.distance+=travel;
    p.groundSpeed=t?horizontal/t:0;
    if(p.grounded&&!onSnow(p)){
      takeOffSkis(p);return false;
    }
  }
  p.verticalSpeed=dt?(p.y-initial)/dt:0;
  return true;
}

// Local +Z points toward the curved tips. The bases follow the same two
// terrain triangles used for foot contact, including when traversing a slope.
export function skiPair(bindings=[]){
  const root=new T.Group();
  const materials=new Map();
  function add(parent,geo,color,x=0,y=0,z=0){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(geo,materials.get(color));
    m.position.set(x,y,z);parent.add(m);
    return m;
  }
  const sections=[[-.92,.022,.063],[-.85,0,.09],[-.15,0,.074],[.68,0,.086],[.88,.03,.096],[1,.12,.081],[1.05,.18,.042],[1.06,.19,.012]];
  const v=[],idx=[];
  for(const [z,y,w] of sections){
    const i=v.length/3;
    v.push(-w,y,z,w,y,z,w,y+.048,z,-w,y+.048,z);
    if(i)for(let j=0;j<4;j++){
      const a=i+j,b=i+(j+1)%4;
      idx.push(a-4,b,a,b,a-4,b-4);
    }
  }
  const last=v.length/3-4;
  idx.push(0,2,1,2,0,3,last,last+1,last+2,last+2,last+3,last);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
  for(const side of [-1,1]){
    const board=add(root,geo,0xf04827,side*.135);
    for(const z of [-.745,-.65,.48,.575])add(board,new T.BoxGeometry(.161,.055,.051),z<-.7||z>.5?0xffc03e:0xfff6d5,0,.027,z);
    const binding=new T.Group();board.add(binding);bindings.push(binding);
    add(binding,new T.BoxGeometry(.165,.08,.4),0x103958,0,.083,-.046);
    for(const z of [-.19,.083])add(binding,new T.BoxGeometry(.162,.094,.083),0x06c1c2,0,.128,z);
  }
  return root;
}

function marker(side){
  const pole=new T.Group();
  function part(geo,color,x,y){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));
    m.position.set(x,y,0);pole.add(m);
  }
  part(new T.CylinderGeometry(.042,.06,2.38,6),0x1d4874,0,1.09);
  part(new T.BoxGeometry(1.18,.69,.07),side<0?0x0087ce:0xfa493a,side*.59,1.815);
  part(new T.BoxGeometry(.13,.7,.08),0xfff6d9,side*.91,1.815);
  part(new T.SphereGeometry(.109,6,5),0xffb01c,0,2.31);
  return pole;
}
// World-locked flecks of ice give the eye a speed reference even on the
// broadest faces. Recycle a small grid as the skier crosses each cell.
function sheet(root,count,color){
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*9),3);
  geo.setAttribute('position',pos);
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  o.frustumCulled=false;root.add(o);return pos;
}
const random=n=>{const v=Math.sin(n*18.741)*7843.345;return v-Math.floor(v)};
function snowDetail(root){
  const blue=sheet(root,225,0xaccce4),white=sheet(root,225,0xf8fcff);
  let cx,cz;
  return p=>{
    const height=p.terrain||land;
    const x=Math.floor(p.x/4),z=Math.floor(p.z/4);
    if(cx!==x||cz!==z){
      cx=x;cz=z;
      let n=0;
      for(let j=z-7;j<=z+7;j++)for(let i=x-7;i<=x+7;i++){
        const seed=i+j*72341;
        const u=(i+random(seed))*4,v=(j+random(seed+23))*4;
        const w=hasSnow(u,v,height(u,v),p.winter) ? .12+random(seed+11)*.65 : 0;
        const point=(pos,k,dx,dz)=>pos.setXYZ(k,u+dx,height(u+dx,v+dz)+.023,v+dz);
        point(blue,n,-w,0);point(blue,n+1,.65*w,.09);point(blue,n+2,0,.12*w);
        point(white,n,-w,0);point(white,n+1,.65*w,.09);point(white,n+2,0,-.16*w);
        n+=3;
      }
      white.needsUpdate=blue.needsUpdate=true;
    }
  };
}
// Each skier has a fixed slice in one draw call. Emit behind the two tails
// in this pair's own orientation, including while the others turn or coast.
const flecks=36;
function spray(pos,index,e,speed,p){
  const base=index*flecks*6,height=p.terrain||land;
  if(speed<.45||p.skis.parked){
    pos.array.fill(0,base*3,(base+flecks*6)*3);
    return;
  }
  const intensity=clamp(speed/16,0,1)*(p.skis.braking?1:.48+.44*Math.min(1,Math.abs(p.turn)));
  for(let i=0;i<flecks;i++){
    const seed=i+index*flecks,age=(p.time*2.23+seed*.763)%1;
    const w=(i%2?1:-1)*(.135+age*intensity*(.48+random(seed)));
    const d=.64+age*(1.05+speed*.118);
    const x=e[12]-e[8]*d+e[0]*w,z=e[14]-e[10]*d+e[2]*w;
    const y=height(x,z)+.07+intensity*(.25+random(seed+181))*(1-age)*age*3;
    const r=(.035+.073*intensity)*(1-age),n=base+i*6;
    pos.setXYZ(n,x-r,y,z);pos.setXYZ(n+1,x+r,y,z);pos.setXYZ(n+2,x,y+r*2,z);
    pos.setXYZ(n+3,x,y,z-r);pos.setXYZ(n+4,x,y,z+r);pos.setXYZ(n+5,x,y+r*2,z);
  }
}
export class SkiRig{
  constructor(scene){
    this.root=new T.Group();scene.add(this.root);
    this.bindings=[];
    this.pair=skiPair(this.bindings);this.root.add(this.pair);
    this.detail=snowDetail(this.root);
    this.flags=Array.from({length:16},(_,i)=>marker(i%2?1:-1));
    this.root.add(...this.flags);
    // One rolling path per pair of skis, all drawn in a single mesh.
    this.paths=Array.from({length:4},()=>[]);
    this.tails=this.paths.map(()=>({time:null,speed:0}));
    this.powder=sheet(this.root,this.paths.length*flecks*2,0xffffff);
    this.traces=new T.BufferGeometry();
    this.vertices=new T.BufferAttribute(new Float32Array(this.paths.length*64*2*6*3),3);
    this.traces.setAttribute('position',this.vertices);
    const tracks=new T.Mesh(this.traces,new T.MeshBasicMaterial({color:0x84badd,side:T.DoubleSide}));
    tracks.frustumCulled=false;this.root.add(tracks);
  }
  update(p,flock=[],firstPerson=false){
    const s=p.skis,height=p.terrain||land;
    this.root.visible=!!s;
    if(!s)return;
    for(const binding of this.bindings)binding.visible=!firstPerson;
    this.pair.position.set(p.x,p.y+.012,p.z);
    this.pair.rotation.set(-s.pitch,Math.PI-p.heading,s.roll,'YXZ');
    this.detail(p);
    // A few nearby pairs of flags show the fall line without a race or timer.
    const segment=Math.floor((p.z-summit.z)/62);
    const marked=Math.abs(p.x-summit.x)<350&&Math.abs(p.z-summit.z)<8320;
    if(this.segment!==segment||this.marked!==marked||this.winter!==p.winter){
      this.segment=segment;this.marked=marked;this.winter=p.winter;
      this.flags.forEach((pole,i)=>{
        const k=segment-2+(i>>1),side=i%2?1:-1;
        const x=summit.x+side*7.5,z=summit.z+32+k*62,y=height(x,z);
        pole.visible=marked&&k>=1&&hasSnow(x,z,y,p.winter);
        if(pole.visible)pole.position.set(x,y,z);
      });
    }
    if(this.run!==s){
      for(const path of this.paths)path.length=0;
      for(const tail of this.tails)tail.time=null;
      this.run=s;this.airborne=false;
    }
    for(let i=0;i<this.paths.length;i++){
      const path=this.paths[i],skis=i?flock[i-1]?.boards:this.pair;
      const tail=this.tails[i],active=skis?.visible&&skis.parent.visible;
      if(!active||!p.grounded){
        tail.time=null; spray(this.powder,i,null,0,p);
        if(!active)path.length=0;
        continue;
      }
      // Sample the actual binding and cross-ski axis after the friends
      // turn. Offsetting Meowl's path would cut across their bends.
      skis.updateWorldMatrix(true,false);
      const e=skis.matrixWorld.elements,x=e[12],z=e[14],last=path.at(-1);
      const step=last?Math.hypot(x-last.x,z-last.z):0;
      if(!last||this.airborne||step>.26){
        path.push({x,z,d:s.trip,dx:e[0],dz:e[2],break:this.airborne||step>10});
      }
      if(tail.time!==p.time){
        tail.speed=tail.time==null?0:clamp(Math.hypot(x-tail.x,e[13]-tail.y,z-tail.z)/(p.time-tail.time),0,36);
        tail.x=x;tail.y=e[13];tail.z=z;tail.time=p.time;
      }
      spray(this.powder,i,e,tail.speed,p);
      while(path.length>65||path.length&&s.trip-path[0].d>18)path.shift();
    }
    this.powder.needsUpdate=true;
    this.airborne=!p.grounded;
    let n=0;
    const edge=(q,sign,e)=>{
      const offset=sign*.135+e*.058*(1-(s.trip-q.d)/18);
      const x=q.x+q.dx*offset,z=q.z+q.dz*offset;
      this.vertices.setXYZ(n++,x,height(x,z)+.028,z);
    };
    for(const path of this.paths)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(b.break)continue;
      for(const side of [-1,1]){
        edge(a,side,-1);edge(b,side,-1);edge(b,side,1);
        edge(a,side,-1);edge(b,side,1);edge(a,side,1);
      }
    }
    if(n<this.previousCount)this.vertices.array.fill(0,n*3,this.previousCount*3);
    this.previousCount=n;
    this.vertices.needsUpdate=true;this.traces.setDrawRange(0,n);
  }
}
