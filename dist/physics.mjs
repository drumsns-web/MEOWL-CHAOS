// World coordinates are measured at the feet. Mesh visibility is independent of contact.
export const island={x:37,z:25,pier:44,rail:3.65};
export const MIAOWL_SCALE=.70, HUMAN_SCALE=1.15;
export const radius=.48*MIAOWL_SCALE,bodyHeight=1.72*MIAOWL_SCALE,ceiling=7.2,endurance=5.2;
export const guestRadius=.42*HUMAN_SCALE,guestHeight=1.96*HUMAN_SCALE;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const eps=1e-5;

export function confine(p,oldZ){
  let edge=0;
  if(p.z>island.z){
    if(Math.abs(p.x)>island.rail && oldZ<=island.z){p.z=island.z;edge|=2}
    else{
      if(Math.abs(p.x)>island.rail){p.x=Math.sign(p.x)*island.rail;edge|=1}
      if(p.z>island.pier){p.z=island.pier;edge|=2}
    }
  }
  if(p.z< -island.z){p.z=-island.z;edge|=2}
  if(Math.abs(p.x)>island.x){p.x=Math.sign(p.x)*island.x;edge|=1}
  return edge;
}

function closeTo(s,x,z,r){
  const dx=Math.max(0,Math.abs(x-s.x)-s.w),dz=Math.max(0,Math.abs(z-s.z)-s.d);
  return dx*dx+dz*dz<(r+s.r)**2-eps;
}

// Cylinders and boxes represented as planar footprints with a vertical interval.
// A canopy has an underside, so walking below it and landing on it both work.
export class Solids{
  constructor(walkerRadius=radius){this.list=[];this.grid=new Map();this.walkerRadius=walkerRadius}
  key(x,z){return Math.floor(x/4)+256*Math.floor(z/4)}
  add(x,z,w,d,r,top,bottom){
    const shape={x,z,w,d,r,top,bottom};
    this.list.push(shape);
    // Padding includes the largest moving radius (a float) and a movement slice.
    for(let i=Math.floor((x-w-r-1)/4);i<=Math.floor((x+w+r+1)/4);i++){
      for(let j=Math.floor((z-d-r-1)/4);j<=Math.floor((z+d+r+1)/4);j++){
        const id=i+256*j;
        if(!this.grid.has(id))this.grid.set(id,[]);
        this.grid.get(id).push(shape);
      }
    }
  }
  box(x,z,width,depth,top,bottom=0){this.add(x,z,width/2,depth/2,0,top,bottom)}
  post(x,z,r,top,bottom=0){this.add(x,z,0,0,r,top,bottom)}
  near(p){return this.grid.get(this.key(p.x,p.z))||empty}
  floor(p,base,r=this.walkerRadius){
    let h=base;
    for(const s of this.near(p)){
      if(s.top>h && s.top<=p.y+eps && closeTo(s,p.x,p.z,r))h=s.top;
    }
    return h;
  }
  headroom(p,r=radius,height=bodyHeight){
    let limit=ceiling;
    for(const s of this.near(p)){
      if(s.bottom>=p.y+height-eps&&closeTo(s,p.x,p.z,r))limit=Math.min(limit,s.bottom-height);
    }
    return limit;
  }
  // Keep a short interaction from crossing a wall or a net.
  clear(a,b){
    const y=a.y+1.04,dy=b.y+.43-y,dx=b.x-a.x,dz=b.z-a.z;
    const n=Math.ceil(Math.hypot(dx,dz)/.095);
    for(let i=1;i<n;i++){
      const t=i/n,x=a.x+dx*t,z=a.z+dz*t,h=y+dy*t;
      for(const s of this.grid.get(this.key(x,z))||empty){
        if(h>s.bottom&&h<s.top&&closeTo(s,x,z,.054))return false;
      }
    }
    return true;
  }
  // Separate bodies without changing the vertical speed. Correct each small
  // move against the scenery too, so a crowd cannot push someone through a wall.
  separate(p,other,r,h,otherR,otherH,v){
    if(p===other||p.y>=other.y+otherH||other.y>=p.y+h)return false;
    const x=p.x-other.x,z=p.z-other.z,space=r+otherR;
    const d2=x*x+z*z;
    if(d2>=space*space-eps)return false;
    const l=Math.sqrt(d2),nx=l?x/l:1,nz=l?z/l:0;
    if(v){
      const approach=Math.min(0,v.x*nx+v.z*nz);
      v.x-=nx*approach;v.z-=nz*approach;
    }
    this.move(p,nx*(space-l+eps),nz*(space-l+eps),r,h,v);
    return true;
  }
  walk(p,dx,dz,guests,hero=null,v=null){
    const r=hero?guestRadius:this.walkerRadius,h=hero?guestHeight:bodyHeight;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
    for(let i=0;i<steps;i++){
      const ox=p.x,oz=p.z;
      this.move(p,dx/steps,dz/steps,r,h,v);
      for(let pass=0;pass<5;pass++){
        let contact=hero&&this.separate(p,hero,r,h,radius,bodyHeight,v);
        for(const guest of guests){
          const q=guest.position??guest;
          if(Math.abs(q.x-p.x)>1||Math.abs(q.z-p.z)>1)continue;
          if(this.separate(p,q,r,h,guest.radius??guestRadius,guest.height??guestHeight,v))contact=true;
        }
        if(!contact)break;
        if(pass===4){p.x=ox;p.z=oz}
      }
    }
  }
  // Resolve along the surface normal. The tangential velocity survives impact.
  move(p,dx,dz,r=radius,height=bodyHeight,v=null,bounce=0){
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.13));
    let hit=false;
    for(let i=0;i<count;i++){
      const ox=p.x,oz=p.z;
      p.x+=dx/count;p.z+=dz/count;
      const edge=confine(p,oz);
      if(edge){
        if(v){if(edge&1)v.x*=-bounce;if(edge&2)v.z*=-bounce}
        hit=true;
      }
      for(let pass=0;pass<4;pass++){
        let touched=false;
        for(const s of this.near(p)){
          if(p.y>=s.top-eps||p.y+height<=s.bottom+eps)continue;
          const x=p.x-s.x,z=p.z-s.z;
          let nx=x-clamp(x,-s.w,s.w),nz=z-clamp(z,-s.d,s.d);
          const rr=r+s.r,d2=nx*nx+nz*nz;
          if(d2>=rr*rr-eps)continue;
          let dist=Math.sqrt(d2);
          if(dist>eps){nx/=dist;nz/=dist}
          else if(s.w-Math.abs(x)<s.d-Math.abs(z)){
            nx=Math.sign(ox-s.x)||1;nz=0;dist=Math.abs(x)-s.w;
          }else{nx=0;nz=Math.sign(oz-s.z)||1;dist=Math.abs(z)-s.d}
          p.x+=nx*(rr-dist+eps);p.z+=nz*(rr-dist+eps);
          if(v){
            const inward=Math.min(0,v.x*nx+v.z*nz)*(1+bounce);
            v.x-=nx*inward;v.z-=nz*inward;
          }
          hit=touched=true;
        }
        if(!touched)break;
        confine(p,oz);
        // In a narrow gap prefer the last safe position to crossing either solid.
        if(pass===3){p.x=ox;p.z=oz}
      }
    }
    return hit;
  }
}
const empty=[];

// Short presses jump twice before flight. A sustained press bypasses the
// second jump. Count edges, including taps batched in a slow render frame.
export class JumpSequence{
  constructor(){this.reset()}
  reset(){
    this.hops=0;this.hold=0;this.flying=this.leap=this.launch=false;
  }
  get jumping(){return this.hops>0&&!this.flying}
  advance(dt,presses,held){
    this.leap=this.launch=false;
    if(this.flying)return;
    if(presses)this.hold=0;
    this.hold=held?this.hold+dt:0;
    if(presses)this.hops=Math.min(3,this.hops+Number(presses));
    if(this.hops>=3||this.hold>=.32){
      this.launch=this.flying=true;
    }else this.leap=!!presses;
  }
}
export class Flight{
  constructor(){this.jump=new JumpSequence();this.reset()}
  reset(){
    this.jump.reset();
    this.energy=endurance;this.wait=0;this.beats=0;this.taps=0;this.pitch=0;
    this.glide=false;this.powered=false;this.down=false;
  }
  land(){this.reset()}
  step(dt,grounded,pressed,held,diving,vy,pitch=0,speed=7.25){
    this.wait=Math.max(0,this.wait-dt);
    this.down=false;
    const j=this.jump;
    j.advance(dt,diving?0:pressed,!diving&&held);
    // Keep jump counting, manual beats and the stamina limit intact.
    if(!j.flying||grounded||pressed||held||diving||(pitch>0&&!this.energy))pitch=0;
    this.pitch=pitch;
    const flap=held||pitch>0;
    if(j.leap)vy=j.hops===1?6.75:Math.max(5.9,vy+1.6);
    const manual=pressed&&!j.launch&&this.taps<2;
    if(!diving&&j.flying&&(j.launch||manual||(flap&&this.wait<=1e-6&&this.energy>0))){
      if(j.launch)vy=j.hops>=3?5.4:3.92;
      else if(manual){vy=5.4;this.taps++}
      else if(!pitch)vy=this.beats<2?3.24:5.35;
      this.beats++;this.wait=.52;this.down=true;
    }
    this.powered=j.flying&&!diving&&flap&&this.energy>0;
    if(this.powered)this.energy=Math.max(0,this.energy-dt);
    this.glide=j.flying&&!grounded&&!diving&&!this.powered&&(vy<0||pitch<0);
    if(pitch)return vy+(speed*Math.sin(pitch)-vy)*(1-Math.exp(-dt*16));
    if(this.glide)return Math.max(-3.05,vy-9*dt);
    return vy-(this.powered?11:14)*dt;
  }
  label(grounded,diving=false){
    return diving?'急降下':grounded?'準備OK':this.jump.jumping?(this.jump.hops===2?'二段ジャンプ':'ジャンプ'):
      this.powered?'連続羽ばたき':this.glide?'滑空中':'飛行中';
  }
}

// Rotate around the torso rather than swinging the face through the floor
// on a steep dive. The feet used for collision stay on the same trajectory.
export function posePitch(actor,base,pitch,dt,rate){
  const blend=clamp(Math.abs(pitch)/1.2,0,1);
  const target=base*(1-blend)-pitch;
  actor.rotation.x+=(target-actor.rotation.x)*(1-Math.exp(-dt*(pitch?22:rate)));
  const pivot=1.08*blend;
  actor.position.y+=pivot*(1-Math.cos(actor.rotation.x));
  actor.position.z=-pivot*Math.sin(actor.rotation.x);
}
