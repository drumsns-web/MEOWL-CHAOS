import * as T from './vendor/three.module.min.js';
import {rogue,captureGear} from './skyguard.mjs';
import {group,ball,bake,resident} from './village.mjs';
import {japan,WATER_Y,place} from './valley.mjs';
import {patrolReward} from './market.mjs';

const v=(...args)=>new T.Vector3(...args);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const aim=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
function pair(parent,source,i){
 const {cat,wings,outfit}=rogue(parent,i?0x8150cb:0xd33150,i?0x8e674d:0x47415a);
 cat.scale.setScalar(.68);
 const {net}=captureGear(parent);
 const officer=resident(source,parent,{trade:'police',hat:'police',voice:i?'woman':'man',color:0x245694});
 // The officer opens a small canopy to deflect an incoming ink ball.
 const shield=group(parent);
 ball(shield,0x255d9a,0,0,0,.99,.13,.99);
 ball(shield,0x6ee6f9,0,.05,0,.83,.16,.83);
 ball(shield,0xffdc64,0,.16,0,.23,.087,.23);
 bake(shield,true);
 const ink=group(parent);
 ball(ink,0x582194,0,0,0,.21);
 ball(ink,0xcbafff,-.073,.096,.124,.056);
 for(let j=1;j<=3;j++)ball(ink,0x9446cd,0,0,-.26*j,.15-.03*j);
 bake(ink,true);
 return {cat,wings,outfit,net,officer,shield,ink,i};
}

// The two officers share the real villagers' positions. No distant NPCs or
// projectiles are simulated between incidents.
export class GroundPatrol {
 constructor(game){
  this.g=game;this.pairs=[];this.remote=true;this.reset(14);
 }
 reset(delay=105){
  this.wait=delay;this.active=false;this.target=null;this.slow=0;
  if(this.root)this.root.visible=false;
 }
 free(x,z){
  const {world,p}=this.g,y=world.groundAt(x,z);
  if(y<=WATER_Y||world.above(x,z)>y+.38||p.block(x,z,y+.03,true))return null;
  return v(x,y+.025,z);
 }
 start(){
  const g=this.g,{p,village}=g;
  // Alternate nearby ambushes with calls from a resident within flying range.
  const incident=v(p.x,p.y,p.z);
  if(this.remote&&!japan){
   let best=82;
   for(const person of village.civilians){
    const q=person.g.getWorldPosition(v()),d=distance(p,q);
    if(d>24&&d<best&&Math.abs(p.y-q.y)<26){
     best=d;incident.copy(q);
    }
   }
  }
  const spots=[];
  for(const offset of [-.38,.38,-.96,.96]){
   let spot;
   for(let i=0;i<12&&!spot;i++){
    const a=p.heading+offset+(i%2?-1:1)*Math.floor((i+1)/2)*.38,r=(spots.length<2?8:11)-i%4;
    spot=this.free(incident.x+Math.sin(a)*r,incident.z-Math.cos(a)*r);
    if(spot&&(Math.abs(spot.y-incident.y)>4.5||spots.some(s=>distance(spot,s)<2)))spot=null;
   }
   if(!spot){this.wait=5;return}
   spots.push(spot);
  }
  if(!this.root){
   this.root=group(g.world.scene);
   this.pairs=[0,1].map(i=>pair(this.root,village.sources[i%village.sources.length],i));
  }
  this.root.visible=this.active=true;this.time=this.done=0;this.origin=incident;
  this.remote=!this.remote;this.location=place(incident.x,incident.z);
  for(const a of this.pairs){
   const {i,cat,net,ink,officer}=a;
   cat.position.copy(spots[i]);cat.position.y+=5;
   officer.g.position.copy(spots[i+2]);officer.g.visible=cat.visible=true;
   net.visible=ink.visible=a.shield.visible=false;a.cover=0;
   a.cast=null;a.caught=false;a.victim=null;a.next=2+i*1.35;
   a.home=spots[i];a.wings.forEach(w=>w.rotation.z=0);
   a.wings.forEach(w=>w.scale.setScalar(1));
  }
  g.sfx.play('ring',.29,1.32,0,.1,'radio1');
  g.sfx.play('ring',.29,1.64,0,.1,'radio2',{delay:.17});
  g.toast('警察無線　'+this.location+'で黒ひげ団が出没！　空から応援をお願いします',4);
 }
 victim(a){
  const {village,p}=this.g;
  const playerNear=distance(p,this.origin)<19&&Math.abs(p.y-this.origin.y)<16;
  if((a.i||!playerNear)&&!japan){
   const people=village.civilians;
   if(!people.includes(a.victim)||distance(a.victim.g.getWorldPosition(v()),this.origin)>22){
    a.victim=null;let best=18;
    for(const person of people){
     const pos=person.g.getWorldPosition(v()),d=distance(pos,this.origin);
     if(d<best&&Math.abs(pos.y-this.origin.y)<6){best=d;a.victim=person}
    }
   }
   if(a.victim)return a.victim.g.getWorldPosition(v());
  }
  a.victim=null;
  return playerNear?v(p.x,p.y,p.z):a.home;
 }
 shoot(a,goal,dt){
  const {ink,cat}=a,g=this.g;
  if(!ink.visible&&goal!==a.home&&this.time>=a.next&&cat.position.distanceTo(goal)<14){
   ink.visible=true;a.shot=0;a.next=this.time+5.4;
   a.from=cat.position.clone();a.from.y+=.74;
   a.to=goal.clone();a.to.y+=a.victim?1:.45;
   a.hit=a.victim;ink.rotation.y=aim(a.from,a.to);
   g.sfx.play('pop',.25,.86);
  }
  if(!ink.visible)return;
  const k=Math.min(1,a.shot+=dt/.88);
  ink.position.copy(a.from).lerp(a.to,k);ink.position.y+=.93*Math.sin(k*Math.PI);
  if(a.hit&&k>.55&&ink.position.y-a.to.y<1.65){
   const guard=this.pairs.find(b=>distance(b.officer.g.position,a.to)<2.9&&Math.abs(b.officer.g.position.y-a.to.y)<1.65);
   if(guard){
    guard.cover=.78;guard.shield.position.copy(a.to);guard.shield.position.y+=1.36;
    ink.visible=false;g.sfx.play('pop',.21,1.36);return;
   }
  }
  if(k<1)return;
  ink.visible=false;
  if(a.hit){
   if(g.village.civilians.includes(a.hit)&&distance(a.hit.g.getWorldPosition(v()),a.to)<1.4){
    a.hit.scare=2;g.sfx.play('splash',.26,.9);
   }
  }else if(distance(g.p,a.to)<1.32&&Math.abs(g.p.y-a.to.y)<1){
   this.slow=1.35;g.rescue?.hit('ink');g.sfx.play('splash',.34,.88);g.toast('インクで足が重い！',1.2);
  }
 }
 chase(a,dt){
  const pos=a.officer.g.position,enemy=a.cat.position;
  const refuge=a.victim&&this.g.village.civilians.includes(a.victim)&&enemy.y-pos.y>3?
   a.victim.g.getWorldPosition(v()):enemy;
  const dir=aim(pos,refuge),d=distance(pos,refuge);
  let moving=false;
  if(d>(refuge===enemy?2.6:1.55)){
   for(const bend of [0,.66,-.66,1.29,-1.29]){
    const h=dir+bend,step=dt*3.45;
    const q=this.free(pos.x+step*Math.sin(h),pos.z+step*Math.cos(h));
    if(!q||Math.abs(q.y-pos.y)>.4||distance(q,this.g.p)<.93||
       this.pairs.some(other=>other!==a&&distance(q,other.officer.g.position)<1.05))continue;
    pos.copy(q);moving=true;break;
   }
  }
  a.cover=Math.max(0,a.cover-dt);
  a.shield.visible=!!a.cover;
  a.shield.scale.setScalar(Math.min(1,a.cover*4));
  a.officer.g.rotation.y=aim(pos,enemy);a.officer.show(dt,moving?1:0,false,!!a.cover);
  // Officers can reach a low swoop, never a pirate circling overhead.
  if(!a.cast&&!a.caught&&this.time>=60&&distance(pos,enemy)<4.8&&
     Math.abs(enemy.y-pos.y)<2.1)this.throwNet(a,false);
 }
 throwNet(a,assisted){
  const {p,sfx}=this.g;
  const start=assisted?v(p.x,p.y+.55,p.z):a.officer.g.position.clone().add(v(0,1,0));
  a.cast={start,assisted,t:0};a.net.position.copy(start);a.net.visible=true;
  a.net.scale.setScalar(.1);sfx.play('flurry',.34,1.15);
 }
 resolve(a,dt){
  const {net,cat,cast}=a,{market,sfx,toast}=this.g;
  const k=Math.min(1,cast.t+=dt/.55);
  net.position.copy(cast.start).lerp(cat.position,k);net.position.y+=1.35*Math.sin(k*Math.PI);
  net.scale.setScalar(.08+.6*k);
  if(k<1)return;
  a.cast=null;a.caught=true;a.ink.visible=false;
  a.wings.forEach(w=>w.scale.setScalar(.36));
  sfx.play('pop',.32,1.36);
  if(cast.assisted){
   const saved=market.helpPolice();
   toast('捕獲に協力！　＋'+patrolReward+'コイン'+(saved?'':'（保存できませんでした）'),2.6);
  }
 }
 capture(){
  if(!this.target||!this.active||this.target.caught||this.target.cast||this.g.indoor||this.g.guard.active)return false;
  this.throwNet(this.target,true);this.target=null;this.g.lastUI=-1;return true;
 }
 // Short, directional radio updates work even when the map is zoomed out.
 report(){
  if(!this.active||this.done)return null;
  const {p}=this.g;
  const loose=this.pairs.filter(a=>!a.caught);
  if(!loose.length)return null;
  loose.sort((a,b)=>a.cat.position.distanceTo(p)-b.cat.position.distanceTo(p));
  const pos=(this.target||loose[0]).cat.position;
  const dx=pos.x-p.x,dz=pos.z-p.z;
  const heading=Math.atan2(dx,-dz);
  const dir=['北','北東','東','南東','南','南西','西','北西'][(8+Math.round(heading*4/Math.PI))%8];
  return {pos,dir,heading,count:loose.length,range:Math.round(pos.distanceTo(p)),
    height:Math.round(pos.y-p.y),left:Math.max(0,Math.ceil(90-this.time))};
 }
 tick(dt){
  const g=this.g,{p,world}=g;
  this.target=null;this.slow=Math.max(0,this.slow-dt);
  if(g.indoor||g.piloting||g.nest.aboard||g.guard.active||p.skis||p.boat||p.guide||p.autoClimb||p.floating||p.perch){
   if(this.active)this.reset();
   return;
  }
  if(!this.active){
   if(p.grounded&&Math.abs(p.y-world.groundAt(p.x,p.z))<.6&&(this.wait-=dt)<=0)this.start();
   if(!this.active)return;
  }
  this.time+=dt;
  if(this.origin.distanceTo(p)>240){this.reset();return}
  if(this.time>=90&&!this.done&&!this.pairs.some(a=>a.cast)){
   for(const a of this.pairs)if(!a.caught){
    a.shield.visible=false;
    a.ink.visible=false;a.cat.position.y+=dt*10;
    a.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*.64*Math.sin(this.time*14));
   }
   if(this.time>92){g.toast('残った黒ひげ団は空へ逃げていった',2.2);this.reset()}
   return;
  }
  let nearest=12;
  for(const a of this.pairs){
   const {cat,wings,i}=a,pos=cat.position;
   if(!a.caught){
    const goal=this.victim(a),h=(goal===a.home?i*Math.PI:aim(goal,pos))+dt*(i?-1:1)*.72;
    const dx=goal.x+4.1*Math.sin(h)-pos.x,dz=goal.z+4.1*Math.cos(h)-pos.z;
    const k=Math.min(1,dt*4.6/Math.max(.01,Math.hypot(dx,dz)));
    const x=pos.x+dx*k,z=pos.z+dz*k;
    if(this.free(x,z)){pos.x=x;pos.z=z}
    const high=i?8.3+1.55*Math.sin(this.time*.87):1.15+5.4*(.5-.5*Math.cos((this.time-3)*2*Math.PI/19));
    const y=world.groundAt(pos.x,pos.z)+high;
    pos.y+=(y-pos.y)*(1-Math.exp(-dt*2.6));cat.rotation.y=aim(pos,goal);
    wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*.51*Math.sin(this.time*12+i));
    this.shoot(a,goal,dt);
   }
   this.chase(a,dt);
   if(a.cast)this.resolve(a,dt);
   if(a.caught){
    pos.y=Math.max(world.groundAt(pos.x,pos.z)+.025,pos.y-dt*3.6);
    a.net.position.copy(pos);
   }else if(!a.cast&&this.time<90){
    const d=pos.distanceTo(p);
    if(Math.abs(pos.y-p.y)>(p.grounded?2.85:5))continue;
    if(d<nearest){
     let clear=true;
     for(let step=1;step<d;step++){
      const t=step/d;
      if(world.above(p.x+(pos.x-p.x)*t,p.z+(pos.z-p.z)*t)>p.y+.63+(pos.y-p.y)*t+4*t*(1-t)){
       clear=false;break;
      }
     }
     if(clear){nearest=d;this.target=a}
    }
   }
  }
  for(const a of this.pairs)g.village.walkers.push(a.officer.g.position);
  if(this.pairs.every(a=>a.caught)){
   if(!this.done){this.done=this.time;this.slow=0}
   if(this.time-this.done>3){g.toast('黒ひげ団を確保！　平和が戻ったよ',2);this.reset()}
  }
 }
}
