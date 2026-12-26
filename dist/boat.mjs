import * as T from './vendor/three.module.min.js';
import {japan,land,beyondValley,HALF_X,HALF_Z,channel,slope,width,bank,clamp,mix,source,pier,WATER_Y,smooth,random} from './valley.mjs';
import {soundSpeed,jetBrake,jetSpeed,hyperSpeed,hyperAccel,hyperBrake,jetAccel,ignite,stopHyper,hyperVelocity} from './propulsion.mjs';
import {airframes} from './market.mjs';
import {bridges} from './roads.mjs';
import {bake,shape,group,box,ball,cyl,cone} from './village.mjs';

export {source,pier};
// Distances follow the bends of the river, not the east-west map scale.
const spacing=4,arcs=new Float64Array(Math.ceil((pier.x-source)/spacing)+1);
for(let i=1;i<arcs.length;i++){
 const x=source+i*spacing;
 arcs[i]=arcs[i-1]+Math.hypot(spacing,channel(x)-channel(x-spacing));
}
function lengthAt(x){
 const u=clamp((x-source)/spacing,0,arcs.length-1),i=Math.min(arcs.length-2,Math.floor(u));
 return mix(arcs[i],arcs[i+1],u-i);
}
export const remaining=x=>lengthAt(pier.x)-lengthAt(x);
export const stops=[['源流',source],['月鏡湖',-3180],['翡翠湖',3850],['天鏡湖',11900]];
export const boatSeats=[[-.535,.99],[.535,.99],[0,1.99]];
// Feet tuck forward in front of the cushion. Keep the same reference at
// the player and passenger seats, including the lateral sway in a turn.
const seatBase=.146;
export function boatSeat(b,index=-1){
 if(b.yacht)return b.seat(index);
 const [left,z]=index<0?[0,0]:boatSeats[index];
 const x=left*Math.cos(b.rock)-seatBase*Math.sin(b.rock);
 const h=b.heading;
 return {x:b.x-x*Math.cos(h)+z*Math.sin(h),z:b.z-x*Math.sin(h)-z*Math.cos(h),
  y:WATER_Y+b.heave+seatBase*Math.cos(b.rock)+left*Math.sin(b.rock)};
}
export const bridgeGap=x=>Math.min(...bridges.map(b=>Math.abs(b.x-x)));
export function pierFloor(x,z){
 const dx=Math.abs(x-pier.x),d=z-pier.z;
 if(dx<=5&&d>=1.38&&d<=5.58)return pier.height;
 if(dx<=1.65&&d>=5.58&&d<=24)return pier.height+Math.max(0,d-17)*.38;
 return -Infinity;
}
export function pierBlocked(x,z,y){
 const dx=Math.abs(x-pier.x),d=z-pier.z;
 if(dx>5.2||d<1||d>18)return false;
 if(Math.abs(dx-2.18)<.41&&Math.abs(d-5.1)<.42&&y<4.56)return true;
 if(y>1.46)return false;
 if(Math.abs(dx-1.48)<.42&&d>5.74&&d<17.27)return true;
 return Math.abs(dx-4.65)<.47&&(Math.abs(d-1.72)<.47||Math.abs(d-5.26)<.47);
}
export function canLaunch(p){
 return p.x>=source-40&&p.x<pier.x-8&&p.y<5&&bank(p.x,p.z)<2&&!p.perch;
}
// Ease into a single open span and then back out into the full channel.
// The last stretch lines up the starboard gunwale with the landing stage.
function lane(x){
 const gap=bridgeGap(x),approach=smooth((gap-9)/50)*smooth((pier.x-x-12)/70);
 return {limit:Math.min(14,width(x)-4.25)*approach,gap};
}
export function boatState(x=source,offset=0,upstream=false){
 x=clamp(x,source,pier.x);
 const {limit,gap}=lane(x);
 offset=clamp(offset,-limit,limit);
 const course=Math.PI/2+(x===pier.x?0:Math.atan(slope(x)));
 const spin=upstream?Math.PI:0;
 return {x,z:channel(x)+offset,offset,gap,heading:course+spin,course,spin,upstream,speed:0,side:0,
  anchored:false,finished:x===pier.x,trip:0,phase:0,power:0,rock:0,heave:0};
}
function seatPlayer(p,b){
 Object.assign(p,{x:b.x,z:b.z,y:WATER_Y+seatBase*Math.cos(b.rock)+b.heave,heading:b.heading,speed:b.speed,
  groundSpeed:Math.hypot(b.speed,b.side),turn:b.side*.16,grounded:true,floating:false});
}
export function board(p,b){
 p.clearPerch();p.pullUp();p.jump.reset();
 b.excursion=null;b.wait=8.5+Math.random()*4;
 p.boat=b;p.cruise=p.autoClimb=false;p.guide=null;p.rise=p.verticalSpeed=0;
 p.arrived=p.edge=p.groundLanded=p.leafImpact=false;p.waterImpact=0;p.wing=Math.PI/2;
 b.anchored=b.boost=b.accelerating=false;seatPlayer(p,b);
}
export function turnBoat(b){
 // The bow needs room to swing clear of the landing stage.
 if(!b||b.sea||pier.x-b.x<14)return false;
 b.upstream=!b.upstream;
 b.boost=false;
 return true;
}
// Allow one passenger to explore at a time. A full-speed boat still has
// over two seconds to recover the bird before a bridge or the jetty.
function excursions(b,dt){
 const room=b.sea?Infinity:Math.min(b.gap,pier.x-b.x);
 if(b.excursion){
  const trip=b.excursion;
  trip.time+=dt;
  trip.left-=dt;
  if(room<92)trip.left=Math.min(trip.left,2.1);
  if(trip.left<=0||room<12||b.finished){
   b.excursion=null;b.wait=4+Math.random()*8;
  }
 }else if(!b.finished&&(b.wait-=dt)<=0&&room>135){
  const i=b.lastFlier==null?Math.floor(3*Math.random()):(b.lastFlier+1+Math.floor(2*Math.random()))%3;
  b.lastFlier=i;
  b.excursion={i,time:0,left:8+Math.random()*5,side:i===0?1:i===1?-1:Math.random()<.5?1:-1};
 }
}
export function disembark(p,fly=false){
 const b=p.boat;
 if(!b)return;
 b.speed=b.side=b.rock=b.heave=b.power=0;b.excursion=null;b.boost=b.accelerating=false;
 p.boat=null;p.groundSpeed=p.speed=p.turn=p.rise=0;
 p.jump.reset();
 if(b.finished){
  p.z=pier.z+3.3;p.heading=Math.PI;p.touchDown(pier.height+.025,false);
 }else if(b.sea){
  p.x+=2.45*Math.cos(b.heading);p.z+=2.45*Math.sin(b.heading);p.touchDown(WATER_Y,true);
 }else{
  // Leave space for the hull and stand clear of the oars.
  const sign=b.offset>0?-1:1;
  p.z+=sign*2.35;p.touchDown(WATER_Y,true);
 }
 if(fly){p.floating=p.grounded=false;p.y+=.54;p.jump.flying=true;p.rise=5.6}
}
// Open water has no downstream axis. Probe a disc containing the hull,
// including the bow when turning at rest, before committing a move.
export function openSea(x,z,pad=3.5){
 const margin=Math.ceil(pad);
 if(japan||!(Math.abs(x)<=HALF_X-margin&&Math.abs(z)<=HALF_Z-margin)||beyondValley(x,z)<=1200)return false;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
   if(land(x+i*pad,z+j*pad)>WATER_Y)return false;
 return true;
}
export function seaBoat(x,z,heading=0){
 if(!openSea(x,z))return null;
 return {...boatState(),sea:true,x,z,heading,course:heading,gap:Infinity,express:false};
}
// Look ahead once per tick for braking. The 3 m hull sweep below still
// checks every step, even on turns, thin islands and very slow frames.
function clearWater(b,distance){
 const dx=Math.sin(b.heading),dz=-Math.cos(b.heading);
 const steps=Math.ceil(distance/60);
 for(let i=1;i<=steps;i++){
  const d=distance*i/steps;
  if(!openSea(b.x+dx*d,b.z+dz*d,17))return false;
 }
 return true;
}
export function startSeaJet(b){
 const a=b.engine;
 if(a.hyper||b.mode!=='helm'||!clearWater(b,600))return false;
 ignite(a);b.speed=a.v;b.blocked=b.anchored=false;
 return true;
}
export function resetSeaJet(b){
 Object.assign(b.engine,{v:0,speedLock:0,sonic:0,spool:0,hyper:null});
}
function seaThrottle(b,dt,input,fast){
 const a=b.engine;
 if(input<0||b.anchored){
  stopHyper(a);a.speedLock=0;
 }
 const v=Math.max(0,b.speed),brake=a.hyper?hyperBrake:jetBrake;
 // Reserve the distance for this tick's acceleration as well as the
 // subsequent stop, so a slow frame cannot postpone braking until landfall.
 const next=a.hyper==='run'?Math.min(hyperSpeed,v+hyperAccel*dt):
  fast&&!a.hyper?Math.max(v,Math.min(a.machLimit*soundSpeed,v+jetAccel*dt)):v;
 const reserve=next*next/(2*brake)+next*dt+55;
 if((v>35||a.hyper==='run')&&!clearWater(b,reserve)){
  stopHyper(a);a.speedLock=0;b.anchored=true;
 }
 a.sonic=a.hyper||b.anchored||input<0?0:a.speedLock||(fast?soundSpeed*a.machLimit:0);
 return b.anchored?0:input<0?8*input:a.sonic||airframes.balloon.speed*input;
}
function advanceSeaJet(a,target,dt){
 if(a.hyper){
  const warm=Math.min(dt,a.spool);
  a.spool-=warm;
  a.v=hyperVelocity(a.v,a.hyper==='run'?hyperSpeed:0,dt-warm);
  if(a.hyper==='brake'&&!a.v)a.hyper=null;
 }else if(a.sonic||a.v>airframes.balloon.boost){
  a.v=jetSpeed(a.v,target,dt);
 }else{
  a.v=mix(a.v,target,1-Math.exp(-dt*(a.v>40?4.8:2.65)));
  if(!target&&Math.abs(a.v)<.05)a.v=0;
 }
 return a.v;
}
function sail(p,b,dt,turn,input,fast){
 // Ferry boost requires an explicit second switch. Reduce rudder
 // sensitivity at speed, but always let the boat pivot to leave shore.
 const count=Math.ceil(dt*45);
 const drive=b.yacht?seaThrottle(b,Math.min(dt,.22),input,fast):
  b.anchored?0:input<0?8*input:fast?(b.express?1000:32):input*13;
 for(let i=0;i<count;i++){
  const step=dt/count;
  const rudder=b.yacht?.69/(1+Math.abs(b.speed)/1750):1.67/(1+Math.abs(b.speed)/96);
  b.heading+=turn*step*rudder;
  b.course=b.heading;
  const prior=b.speed;
  if(b.yacht)b.speed=advanceSeaJet(b.engine,drive,step);
  else{
   const rate=b.anchored?6:Math.abs(drive)>32?1.25:2.5;
   b.speed=mix(b.speed,drive,1-Math.exp(-step*rate));
   if(!drive&&Math.abs(b.speed)<.05)b.speed=0;
  }
  const dx=Math.sin(b.heading),dz=-Math.cos(b.heading);
  const travel=(b.yacht?(prior+b.speed)*.5:b.speed)*step;
  const n=Math.ceil(Math.abs(travel)/3);
  for(let k=0;k<n;k++){
   const ds=travel/n,x=b.x+dx*ds,z=b.z+dz*ds;
   if(!openSea(x,z,b.yacht?17:3.5)){
    b.edge=Math.abs(x)>HALF_X-4||Math.abs(z)>HALF_Z-4;
    b.blocked=b.anchored=true;b.speed=0;b.boost=false;
    if(b.yacht)resetSeaJet(b);
    break;
   }
   b.x=x;b.z=z;b.trip+=Math.abs(ds);b.blocked=false;
  }
  if(b.blocked)break;
 }
 const goal=b.engine?.hyper==='run'&&!b.engine.spool?hyperSpeed:b.engine?.sonic;
 b.accelerating=b.yacht?!!goal&&b.speed<goal:fast&&!b.anchored&&drive>0;
 b.power=mix(b.power,Math.min(1,Math.abs(b.speed)/10),1-Math.exp(-6*dt));
 b.phase+=dt*(b.speed<0?-1:1)*(2+6*b.power);
 b.rock=.044*Math.sin(p.time*1.91)+.019*Math.cos(p.time*2.89)-turn*.082*b.power;
 b.heave=.046*Math.sin(p.time*2.06)+.022*Math.cos(p.time*3.2)+.012*b.power*Math.sin(b.phase);
 if(!b.yacht)excursions(b,dt);
 seatPlayer(p,b);
 return false;
}
export function boatTick(p,dt,{turn=0,forward=0,brake=false,fast=false,reverseKey=false}={}){
 const b=p.boat,wasFinished=b.finished;
 p.time+=dt;
 // While cruising, a diagonal stick movement is steering. Require a
 // firm pull near straight back to disengage, or an explicit reverse key.
 if(b.yacht&&b.engine.speedLock&&forward<0&&!reverseKey&&
    (forward>-.72||Math.abs(turn)>.4))forward=0;
 // Shift/touch is momentary. Only the separate cruise button latches.
 if(brake||forward<-.2)b.boost=false;
 fast=fast||b.boost;
 const input=Math.abs(forward)>.18?forward:0;
 if(brake)b.anchored=true;
 else if(input||fast)b.anchored=false;
 if(b.sea)return sail(p,b,dt,turn,input,fast);
 if(b.finished&&!brake&&input*Math.cos(b.spin)<-.2)b.finished=false;
 const count=Math.ceil(dt*45),step=dt/count;
 for(let i=0;i<count&&!b.finished;i++){
  const x=b.x,dx=pier.x-x,grade=slope(x);
  const spin=b.upstream?Math.PI:0;
  b.spin+=clamp(spin-b.spin,-step*1.9,step*1.9);
  const facing=Math.cos(b.spin);
  // Input is relative to the bow. Speed and current are signed downstream,
  // even when drifting stern first. Only the paddle thrust rotates.
  const thrust=input*facing;
  const bend=Math.abs(slope(x+(thrust<0?-12:12))-grade);
  const flow=8+1.4*Math.sin(x*.019)+1.2*Math.cos(x*.004)-2.2*smooth((width(x)-25)/74);
  const against=clamp(6.8-.52*flow+(fast?1.7:0),1.25,5.8);
  const drive=thrust<0?mix(flow,-against,-thrust):fast?mix(flow,30,input?thrust:1):flow+8*thrust;
  const target=b.anchored?0:clamp(drive,-Math.sqrt(9*(x-source)),
   Math.min(30/(1+bend*.96),10+20*smooth((b.gap-6)/55),Math.sqrt(9*dx)));
  const accel=b.anchored?20:target<b.speed?(thrust<0?15:9):6;
  b.speed+=clamp(target-b.speed,-accel*step,accel*step);
  const advance=b.speed*step;
  b.x=clamp(x+advance/Math.hypot(1,slope(x+advance*.5)),source,pier.x);
  if(b.spin!==spin&&pier.x-b.x<10){b.x=Math.max(x,pier.x-10);b.speed=0}
  if(b.x===source)b.speed=Math.max(0,b.speed);
  if(pier.x-b.x<.012&&!b.anchored&&drive>=0)b.x=pier.x;
  const {limit,gap}=lane(b.x);
  b.gap=gap;
  const steer=turn*Math.min(6,Math.abs(b.speed)*.56);
  const recenter=Math.abs(turn)<.06?b.offset*.25:0;
  b.side=mix(b.side,steer-recenter,1-Math.exp(-step*5));
  if(!b.speed)b.side=0;
  const offset=b.offset+b.side*step;
  b.offset=clamp(offset,-limit,limit);
  if(b.offset!==offset)b.side=0;
  b.z=channel(b.x)+b.offset;
  b.trip+=Math.abs(lengthAt(b.x)-lengthAt(x));
  const track=Math.PI/2+Math.atan(slope(b.x+Math.min(5,b.speed*.18)));
  b.course=mix(b.course,track+Math.atan2(b.side*Math.sign(b.speed),Math.max(8,Math.abs(b.speed))),1-Math.exp(-step*6));
  b.heading=b.course+b.spin;
  if(b.x===pier.x){
   b.finished=true;b.boost=false;b.speed=b.side=0;b.course=Math.PI/2;b.heading=b.course+b.spin;
  }
 }
 b.accelerating=fast&&!b.anchored&&!b.finished;
 b.power=mix(b.power,b.anchored||b.finished?0:fast?1:Math.abs(input)*.8,1-Math.exp(-dt*6));
 b.phase+=dt*(input<0||!input&&fast&&b.upstream?-1:1)*(3.1+5.6*b.power);
 b.rock=.024*Math.sin(p.time*2.2)-b.side*.013;
 b.heave=.025*Math.sin(p.time*3)+.014*b.power*Math.sin(b.phase);
 excursions(b,dt);
 seatPlayer(p,b);
 return !wasFinished&&b.finished;
}

const teak=0xad552d,honey=0xffbd62,cream=0xfff3ce,sea=0x008c99,navy=0x154569,red=0xf05836;
function ring(g,x,y,z,r){
 for(let i=0;i<8;i++){
  const torus=new T.TorusGeometry(r,r*.27,6,5,Math.PI/4+.005);
  shape(g,torus,i%2?cream:red,x,y,z,1,1,1,i*Math.PI/4);
 }
}
function buildHull(g){
 // Each strip wraps from stern to bow. Taper both ends and curl up the nose.
 const ribs=[[-1.54,.56,.105],[-1.29,.88,.062],[-.76,1.12,.025],[0,1.19,0],[.94,1.2,0],[1.66,1.08,.025],[2.23,.88,.07],[2.73,.52,.16],[3.16,.035,.31]];
 const rim=[[.54,-.29],[.84,.074],[.94,.32],[.96,.407],[.99,.649],[1.012,.683],[1.012,.754],[.906,.754],[.906,.69],[.80,.105],[0,.09]];
 const stripe=[0,navy,sea,cream,sea,teak,honey,0xffdd91,teak,0xbd673d,teak];
 for(const side of [-1,1]){
  for(let k=1;k<rim.length;k++){
   const coords=[],idx=[];
   for(const [z,w,h] of ribs){
    const n=coords.length/3;
    for(const [r,y] of [rim[k-1],rim[k]])coords.push(side*r*w,y+h,z);
    if(n)idx.push(n-2,n-1,n,n,n-1,n+1);
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));geom.setIndex(idx);geom.computeVertexNormals();
   shape(g,geom,stripe[k],0,0,0,1,1,1);
  }
  for(const [z,w,h] of ribs.slice(1,-1)){
   ball(g,cream,side*w*.985,.54+h,z,.036);
   box(g,0xf3a554,side*w*.843,.432+h,z,.065,.57,.066,-side*.175);
  }
  cyl(g,navy,side*1.136,.773,.14,.081,.14);
  ball(g,honey,side*1.136,.845,.14,.102);
 }
 for(let i=0;i<18;i++){
  const z=-1.32+.22*i;
  box(g,i%2?honey:0xe09244,0,.123,z,Math.min(1.9,1.97+z*.56,3.08-z*.79),.044,.215);
 }
 // Recessed individual seats. Open backs leave space for the folded tails.
 for(const [x,z] of [[0,0],...boatSeats]){
  const dir=z>1.5?-1:1;
  ball(g,teak,x,.191,z,.433,.078,.356);
  ball(g,cream,x,.235,z,.417,.079,.348);
  ball(g,red,x,.266,z,.405,.086,.333);
  for(const side of [-1,1]){
   ball(g,0xae402c,x+side*.31,.349,z-dir*.16,.093,.155,.193);
   ball(g,0xff8552,x+side*.31,.41,z-dir*.16,.094,.112,.188);
  }
 }
 box(g,sea,0,.345,-1.51,1.13,.966,.115);
 box(g,cream,0,.439,-1.577,1.13,.082,.028);
 for(const x of [-.45,.45])ball(g,honey,x,.682,-1.573,.044);
 for(let i=0;i<6;i++){
  const z=2.52+.11*i;
  box(g,i%2?honey:0xe09244,0,.841+i*.036,z,1.264-i*.206,.063,.12,0,0,-.3);
 }
 box(g,honey,0,.825,-1.51,1.18,.086,.16);
 ring(g,0,.44,-1.6,.246);
 ball(g,honey,0,1.08,3.122,.106);
 bake(g,true);
}
function jetty(scene){
 const g=group(scene);g.position.set(pier.x,0,pier.z);
 for(let i=0;i<25;i++)box(g,i%2?0xeb9b55:0xffbd72,-4.8+.4*i,.46,3.48,.388,.2,4.2);
 for(let i=0;i<46;i++){
  const z=5.78+.4*i;
  box(g,i%2?honey:0xe79b53,0,pierFloor(pier.x,pier.z+z)-.1,z,3.3,.2,.41,0,0,z>17?-.36:0);
 }
 for(const side of [-1,1]){
  for(const z of [1.72,5.26]){
   cyl(g,teak,side*4.65,-.54,z,.16,3.48);
   cyl(g,cream,side*4.65,1.08,z,.167,.12);
   ball(g,honey,side*4.65,1.32,z,.174);
  }
  for(const z of [6,10,14,17]){
   cyl(g,teak,side*1.48,-.45,z,.115,3.75);
   cyl(g,sea,side*1.48,1.34,z,.125,.29);
  }
  box(g,teak,side*1.48,1.33,11.5,.13,.12,11);
  const x=side*2.18;
  cyl(g,teak,x,2.47,5.1,.088,4);
  ball(g,honey,x,4.56,5.1,.15);
  box(g,side<0?sea:red,x+side*.83,3.8,5.1,1.63,.88,.04);
  box(g,cream,x+side*1.4,3.8,5.1,.15,.9,.055);
  ring(g,side*3.67,.46,1.28,.29);
 }
 box(g,teak,0,4.07,5.1,4.46,.072,.08);
 for(let j=0;j<7;j++)shape(g,cone,[red,honey,sea][j%3],(j-3)*.6,3.77,5.1,.29,.57,.16,Math.PI);
 return bake(g,true);
}
function oar(root,side){
 const g=group(root);g.position.set(side*1.136,.847,.14);
 box(g,teak,side*.29,0,0,1.92,.074,.08);
 ball(g,honey,side*.27,0,0,.98,.036,.046);
 ball(g,sea,side*1.23,0,0,.43,.063,.145);
 box(g,cream,side*1.29,0,0,.069,.126,.28);
 return bake(g,true);
}
// One translucent water surface, shared by WebGL and the software renderer.
// Bake broken crests, their darker troughs and entrained air once, on launch.
function wakeMap(){
 const w=320,h=448,rgba=new Uint8Array(w*h*4),rand=random(1931);
 const cells=Float32Array.from({length:65536},rand);
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
  const k=(i+j*257)&65535;
  return mix(mix(cells[k],cells[(k+1)&65535],a),mix(cells[(k+257)&65535],cells[(k+258)&65535],a),b);
 }
 const band=x=>Math.exp(-x*x);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const t=j/(h-1),u=2*i/(w-1)-1,r=Math.abs(u),n=4*(j*w+i);
  const swell=noise(i*.045,j*.036)-.5,foam=noise(i*.18,j*.14),fine=noise(i*.57,j*.49);
  const q=r+swell*(.052+.13*t)+.028*(foam-.5)+.014*(fine-.5);
  const crest=band((q-.54)/.032)+.55*band((q-.71)/.019)+.3*band((q-.86)/.014);
  const trough=band((q-.61)/.049)+.54*band((q-.76)/.033);
  const stir=smooth((t-.27)/.14)*(1-smooth(r/.52));
  const ripple=band(Math.sin(53*t+6*r*r+3*swell+foam)/.38);
  const eddy=band((q-.47)/.12)+stir*(.42+.6*ripple);
  const froth=smooth((foam*.57+fine*.43-.36)*3.1);
  const light=clamp(crest*(.67+.47*fine)+eddy*froth+.28*stir*ripple,0,1);
  const alpha=(.24*trough+.52*crest+eddy*(.18+.72*froth)+.17*stir*ripple)
    *smooth(t/.14)*(1-smooth((t-.38)/.62))*(1-smooth((r-.85)/.15));
  rgba[n]=20+225*light;rgba[n+1]=149+106*Math.sqrt(light);
  rgba[n+2]=192+63*Math.sqrt(light);rgba[n+3]=255*Math.min(1,alpha);
 }
 const map=new T.DataTexture(rgba,w,h);
 map.colorSpace=T.SRGBColorSpace;map.userData.softAlpha=true;
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.needsUpdate=true;
 return map;
}
const wakeSteps=48,wakeAcross=12;
export function wake(root){
 const geo=new T.PlaneGeometry(1,1,wakeAcross,wakeSteps);
 geo.attributes.position.setUsage(T.DynamicDrawUsage);
 geo.attributes.uv.setUsage(T.DynamicDrawUsage);
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geo,mat);root.add(mesh);
 mesh.userData.glass=true;mesh.frustumCulled=false;mesh.renderOrder=1;
 mesh.visible=false;
 return mesh;
}
export function trail(rig,b,time){
 const mesh=rig.foam,path=rig.track,speed=Math.abs(b.speed),sign=Math.sign(b.speed);
 if(b!==rig.riding||rig.direction!==sign||speed<.12)path.length=0;
 rig.riding=b;rig.direction=sign;
 mesh.visible=speed>=.12;
 if(!mesh.visible)return;
 if(!mesh.material.map)mesh.material.map=wakeMap();
 const force=clamp(speed/24,0,1);
 mesh.material.opacity=smooth(speed/2.4)*(.61+.39*force);
 // The hull can turn around while the current carries it downstream.
 const course=b.course+(sign<0?Math.PI:0),s=Math.sin(course),c=Math.cos(course);
 mesh.rotation.y=b.heading-course;
 const facing=sign*Math.cos(b.spin),nose=2.1+.68*facing;
 const rush=b.yacht&&sign>0?smooth(speed/1300)*.52+smooth(speed/320)*.48:0;
 const length=4.85+force*7.1+rush*95;
 // Keep a short distance-sampled centreline to bend the wash around turns.
 const last=path[0];
 if(!last||Math.hypot(last.x-b.x,last.z-b.z)>.32+rush*6){
  path.unshift({x:b.x,z:b.z});
  if(path.length>52)path.pop();
 }
 let k=0,prior=0,bend=0;
 const {position:pos,uv}=mesh.geometry.attributes;
 const flow=b.yacht?time*5.6:time*3.8+b.trip*.17;
 for(let j=0;j<=wakeSteps;j++){
  const t=j/wakeSteps,tail=Math.max(0,(t-1/3)*1.5);
  const d=4.2*Math.min(1,t*3)+length*tail-nose;
  const alongScale=b.yacht?2.6:1;
  // Project old positions onto the current course, ignoring folds behind a sharp turn.
  let x=bend;
  while(k<path.length&&d*alongScale>prior){
   const dx=path[k].x-b.x,dz=path[k].z-b.z,along=-dx*s+dz*c;
   if(along<=prior){k++;continue}
   const lateral=-dx*c-dz*s;
   if(along>d*alongScale){x=mix(bend,lateral,(d*alongScale-prior)/(along-prior));break}
   prior=along;x=bend=lateral;k++;
  }
  x*=smooth(d/3)/(b.yacht?4:1);
  const z=-d+.085*Math.sin(30*t-time*5)*smooth(t*4);
  const reach=.26+.79*smooth(t*5)+.44*Math.min(1,t*3)+tail*(1.55+.95*force+10*rush);
  for(let i=0;i<=wakeAcross;i++){
   const u=i*2/wakeAcross-1;
   const phase=t*39-flow+u*4;
   const flutter=.036*Math.sin(phase)+.026*Math.cos(phase*1.73+u*9);
   const crest=Math.exp(-((Math.abs(u)-.52)**2)*82);
   const y=.024+crest*(.055+.12*force+flutter)*smooth(t*6)*(1-tail);
   const n=j*(wakeAcross+1)+i;
   pos.setXYZ(n,x+u*(reach/.54+flutter),y,z+.09*Math.sin(phase+u*7));
   // Let foam swirl independently of the crests, keeping both ends fixed.
   uv.setY(n,t+.068*t*(1-t)*Math.sin(t*23-flow*1.2+u*6));
  }
 }
 pos.needsUpdate=uv.needsUpdate=true;
}
export class BoatRig{
 constructor(scene){
  this.jetty=jetty(scene);this.root=group(scene);
  this.hull=group(this.root);buildHull(group(this.hull));
  this.oars=[oar(this.hull,-1),oar(this.hull,1)];
  this.foam=wake(this.root);this.track=[];
  this.root.visible=this.jetty.visible=false;
 }
 update(p,moored){
  this.jetty.visible=Math.abs(p.x-pier.x)<650&&Math.abs(p.z-pier.z)<650;
  const b=p.boat?.yacht?moored:p.boat||moored;
  this.root.visible=!!b&&Math.hypot(p.x-b.x,p.z-b.z,p.y)<410;
  if(!this.root.visible)return;
  this.root.position.set(b.x,WATER_Y,b.z);this.root.rotation.y=Math.PI-b.heading;
  this.hull.position.y=b.heave;
  this.hull.rotation.z=b.rock;
  for(const [i,o] of this.oars.entries()){
   const s=i?1:-1;
   o.rotation.set(0,s*(.46*Math.sin(b.phase)*b.power+(1-b.power)*(b.finished?1.54:1.31)),-s*(.08+.37*b.power*(1+Math.cos(b.phase))),'YXZ');
  }
  // The open ocean is part of the translucent horizon pass.
  this.foam.renderOrder=b.sea?101:1;
  trail(this,b,p.time);
 }
}
