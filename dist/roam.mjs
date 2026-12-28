import {ChartTiles,mapLink} from './chart-tiles.mjs';
import {AtlasView,bindAtlas,sameLocation} from './atlas.mjs';
import {English} from './english.mjs';
import {Twilight} from './twilight.mjs';
import {MarketDesk,patrolReward} from './market.mjs';
import {Village,flowerTop,Courier,errands,mailbag} from './village.mjs';
import {drawRoads,bridgeTop} from './roads.mjs';
import {villages,landmarks,summit,land,region,villageAt,takeoff,nearby,roof} from './valley.mjs';
import {meetingSpot} from './locals.mjs';
import {Nest} from './nest.mjs';
import {protectedByShip} from './barrier.mjs';
import {SkiRig,onSnow,putOnSkis,takeOffSkis,skiTick,approachingGrass} from './ski.mjs';
import {Cruiser,carrierLanding,cruiserState,onCruiser} from './cruiser.mjs';
import {BoatRig,boatState,startSeaJet,openSea,seaBoat,board,boatSeat,turnBoat,canLaunch,disembark,boatTick,pier,pierFloor,pierBlocked,stops,remaining} from './boat.mjs';
import {SkyGuard} from './skyguard.mjs';
import {GroundPatrol} from './patrol.mjs';
import {PrizeFlight} from './prize.mjs';
import {Rescue} from './rescue.mjs';
import {JetAudio} from './jets.mjs';
import {helmZ,chartFlight,toggleSpeedLock,soundSpeed,dock,NestRoom,ignitionDelay,deckHeight,weatherNames,aboard,mapPoint,fieldLanding,setCourse,shipHit,deckSpot,canPlaceOnDeck,deckLanding,ridgeBlocksShip,projectHull,hyperAltitude,hyperActive,startHyper,stopHyper,pickupRange,callShip,shipArrivalSeconds} from './homestead.mjs';
import {Cockpit} from './cockpit.mjs';
import {showControls,keyName,inputName,japanObjects,setJapanObjects} from './bindings.mjs';
import {posePitch,MIAOWL_SCALE} from './physics.mjs';
import * as T from './vendor/three.module.min.js';
import {destinationMatch} from './japan.mjs';
import {stampBook,blessing,shrineLights} from './pilgrimage.mjs';
import {DRY_LAND,japan,VALLEY_X,beyondValley,Soar,homes,hostName,visitRoute,thermals,SHOALS,drift,channel,bank,width,slope,shoal,clamp,mix,place,seasons,closestShoal,WATER_Y,HALF_X,HALF_Z} from './valley.mjs';
import {buildMeadow} from './meadow.mjs';
import {skyView,upperSky,skyDepth,moonDirection,sunDirection,solarExposure,bearing} from './orbit.mjs';
import {ports,atPort,MAX_ALT,lowCloudTop,localHeight,worldHeight} from './valley.mjs';
import {wildlife,syncDeckFish} from './wildlife.mjs';
import {kiteMix,shipWingMix} from './sound.mjs';
import {brook} from './valley-assets.mjs';
const $=id=>document.getElementById(id);
const set=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text};
// Keep the rowing camera and wind mix in range when crossing an ocean.
const apparentSpeed=p=>p.boat?.sea?Math.min(Math.abs(p.speed),52):Math.abs(p.speed);
const range=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Keep the lens on the same side of the surface as the character. The
// camera can slide through the gap over the cabin without cutting a hole
// in the balloon or hiding a whole cottage.
export function safeView(camera,p,ship,ground,boom=null,dt=0){
  const clip=clearStructures(camera,p,ship,ground,boom,dt);
  clearTerrain(camera,p,ground);
  if(clip>camera.near){
    camera.near=clip;
    camera.updateProjectionMatrix();
  }
}

// The flight zoom, manual orbit and collision adjustments all move the
// camera after the initial height probes. Check the final sightline too.
export function clearTerrain(camera,p,ground,first=false){
  const eye=camera.position;
  if(Math.min(eye.y,p.y)>summit.height+2)return;
  const dx=eye.x-p.x,dz=eye.z-p.z,len=Math.hypot(dx,dz);
  let bottom=ground(eye.x,eye.z)+.42;
  if(!first){
    const steps=Math.min(32,Math.ceil(len/.65));
    const focus=p.y+.82;
    for(let i=1;i<steps;i++){
      const t=i/steps;
      const floor=ground(p.x+dx*t,p.z+dz*t);
      bottom=Math.max(bottom,focus+(floor+.28-focus)/t);
    }
  }
  if(eye.y<bottom){
    eye.y=bottom;
    if(!first)camera.lookAt(p.x,p.y+.82,p.z);
  }
  // Lifting and aiming the camera rotates the near plane. Check its final
  // corners, including the software renderer's 22 cm clip, before drawing.
  if(eye.y-bottom<1.8){
    camera.updateMatrixWorld();
    const m=camera.matrixWorld.elements,d=Math.max(.22,camera.near);
    const h=d*Math.tan(camera.fov*Math.PI/360),w=h*camera.aspect;
    for(let i=0;i<4;i++){
      const u=i&1?w:-w,v=i&2?h:-h;
      const x=eye.x+m[0]*u+m[4]*v-m[8]*d,z=eye.z+m[2]*u+m[6]*v-m[10]*d;
      bottom=Math.max(bottom,ground(x,z)+.08-m[1]*u-m[5]*v+m[9]*d);
    }
  }
  if(eye.y>=bottom)return;
  eye.y=bottom;
  camera.updateMatrixWorld();
}
function clearStructures(camera,p,ship,ground,boom,dt){
  const eye=camera.position;
  const start=new T.Vector3(p.x,p.y+.82,p.z);
  const length=start.distanceTo(eye);
  if(length<.1)return;
  const reach=length+11;
  const houses=nearby(p.x,p.z,reach);
  const deck=ship&&p.y>=ship.y-.12&&p.y<ship.y+2.2&&distance(p,ship)<17;
  if(boom&&!deck)boom.range=null;
  if(!houses&&(!ship||distance(p,ship)>length+21))return;
  function clear(end){
    let hit=shipHit(ship,start,end,true);
    if(houses){
      const n=Math.ceil(start.distanceTo(end)/.24);
      for(let i=1;i<=n&&i/n<=hit;i++){
        const t=i/n,x=mix(start.x,end.x,t),z=mix(start.z,end.z,t);
        const h=nearby(x,z,10);
        if(h&&mix(start.y,end.y,t)<roof(h,x,z,.23)+.18){
          hit=(i-1)/n;break;
        }
      }
    }
    return hit;
  }
  // Manual deck orbits keep the requested pitch, even when the camera
  // backs into the cabin. Cut away only the foreground between the lens
  // and the obstacle instead of forcing the view up over the doorway.
  if(deck&&boom?.manual){
    eye.y=Math.max(eye.y,ship.y+1.1);
    const radius=start.distanceTo(eye);
    const space=clear(eye)*radius;
    const demand=Math.min(radius,Math.max(camera.aspect<.85?4.6:3.9,space));
    const range=boom.ship===ship&&boom.range!=null?
      T.MathUtils.damp(Math.max(3.9,boom.range),demand,8,dt):demand;
    boom.ship=ship;boom.range=range;
    eye.lerpVectors(start,eye,Math.min(range/radius,1));
    const tight=1-T.MathUtils.smoothstep(space,1.8,5);
    camera.lookAt(p.x,p.y+1.05-.23*tight,p.z);
    if(space<radius){
      // Both renderers use the same plane. Leave room for the folded
      // wings and tail, even with Meowl standing right at the threshold.
      return Math.max(0,Math.min(range,radius)-Math.max(.53,space-.28));
    }
    return;
  }
  // On deck, preserve the requested azimuth. Trade horizontal space
  // for height and a wider lens when backing against a cabin wall.
  if(deck){
    const probe=new T.Vector3(),focus=new T.Vector3();
    const dx=eye.x-start.x,dz=eye.z-start.z;
    const yaw=Math.atan2(dx,dz),flat=Math.hypot(dx,dz);
    camera.getWorldDirection(focus);
    const slope=focus.y/Math.max(.001,Math.hypot(focus.x,focus.z));
    const focusOffset=eye.y-start.y+slope*flat;
    // A vertical mouse stroke would otherwise collapse the horizontal arm
    // when the lens reaches the deck. Rotate it along a constant radius.
    if(eye.y<ship.y+1.48){
      const h=Math.min(ship.y+1.48-start.y,length*.8);
      const radius=Math.sqrt(length*length-h*h);
      eye.set(start.x+Math.sin(yaw)*radius,start.y+h,start.z+Math.cos(yaw)*radius);
      camera.lookAt(start.x,start.y+focusOffset,start.z);
    }
    const span=Math.hypot(eye.x-start.x,eye.z-start.z);
    const gap=clear(eye);
    let range=gap<1?Math.max(.035,gap*length-.065):length;
    // Fixed ship-space probes avoid a stair-step zoom as a moving ray
    // alternately catches and clears the same corner of the cabin.
    for(let j=0;j<40;j++){
      const a=j*Math.PI/20-ship.yaw;
      const offset=Math.acos(clamp(Math.cos(a-yaw),-1,1));
      const penalty=offset*(2.52+1.12*offset);
      if(penalty>=range)continue;
      probe.set(start.x+Math.sin(a)*span,eye.y,start.z+Math.cos(a)*span);
      const hit=shipHit(ship,start,probe,true);
      if(hit<1)range=Math.min(range,Math.max(.035,hit*length-.065)+penalty);
    }
    // Retract immediately for collisions, ease back to the chosen framing
    // as the player leaves a corner. Only store distance, never mouse yaw.
    if(boom){
      if(boom.ship===ship&&boom.range!=null&&range>boom.range){
        range=T.MathUtils.damp(boom.range,range,6.4,dt);
        if(length-range<.006)range=length;
      }
      boom.ship=ship;boom.range=range;
    }
    if(range>=length)return;
    const tight=1-T.MathUtils.smoothstep(range,.5,6.5),k=range/length;
    focus.set(start.x,start.y+focusOffset*k,start.z);
    // Leave space in front of the near plane for mouldings and window rims.
    const y=mix(start.y,eye.y,k);
    eye.lerpVectors(start,eye,k*(1-.28*tight));eye.y=y;
    // Stay below the small awning above the doorway even at full lift.
    const height=Math.max(1.2,ship.y+3.28-start.y);
    eye.y=Math.max(eye.y,mix(eye.y,start.y+height,tight));
    const limit=clear(eye);
    if(limit<1)eye.lerpVectors(start,eye,Math.max(.01,limit-.012));
    camera.lookAt(focus);
    // Maintain a usable amount of deck in frame on narrow walkways.
    const halfHeight=camera.aspect<.85?2.66:2.35;
    const fov=2*Math.atan2(halfHeight,eye.distanceTo(focus))*180/Math.PI;
    const wide=Math.min(camera.aspect<.85?90:85,fov);
    if(wide>camera.fov){camera.fov=wide;camera.updateProjectionMatrix()}
    return;
  }
  const limit=clear(eye);
  if(limit>=1)return;
  const best=eye.clone().lerp(start,1-Math.max(0,limit-.1/length));
  const yaw=Math.atan2(eye.x-start.x,eye.z-start.z);
  const span=Math.min(5.3,length),test=new T.Vector3();
  let score=length*limit;
  if(score<3.35){
    // Prefer a level line below the balloon, or a high view along a wall,
    // over pushing the camera through the player at a tight corner.
    for(const [angle,tilt] of [[0,.02],[0,.82],[0,1.38],[0,1.54],[1.52,.16],[-1.52,.16],[Math.PI,.14]]){
      const flat=span*Math.cos(tilt);
      test.set(start.x+Math.sin(yaw+angle)*flat,start.y+span*Math.sin(tilt),start.z+Math.cos(yaw+angle)*flat);
      if(test.y<ground(test.x,test.z)+.28)continue;
      const t=clear(test),value=t*span-.44*tilt-.7*Math.abs(angle);
      if(value>score){score=value;best.copy(start).lerp(test,Math.max(0,t-.018))}
      if(score>3.7)break;
    }
  }
  eye.copy(best);
  camera.lookAt(start);
}
// Meowl's final approach slows within 20 m. Horizontal and vertical
// guidance run together, with an extra leg to clear the stern on return.
export function guideSeconds(p,q){
 const target=q.meet||q,d=distance(p,target);
 const height=target.y??q.home?.y??1.65;
 const delta=localHeight(height)-localHeight(p.y);
 const vertical=Math.abs(delta)/(delta>0?18:28);
 const cruise=q.survey?d/35:Math.max(0,d-600)/35+Math.min(d,600)/30;
 const slow=Math.max(0,Math.log(clamp(d,.7,20)/.7)/1.55-Math.min(20,d)/30);
 return Math.max(cruise+slow,vertical)+(q.ship&&!q.final?3:0);
}
const twoDigits=n=>String(n).padStart(2,'0');
export function arrivalText(time,seconds){
 const end=new Date(time+seconds*1000),left=Math.max(1,Math.ceil(seconds));
 const clock=[end.getHours(),end.getMinutes(),end.getSeconds()].map(twoDigits).join(':');
 return {clock,left:'あと'+(left>=60?Math.floor(left/60)+'分':'')+left%60+'秒'};
}
const shipRemaining=(a,route)=>Math.hypot(distance(a,route),a.y-route.y-(route.waypoint?0:deckHeight));
const outlooks=landmarks.slice(9);
// Permanent positions in the new country, also available from the
// destination list even when the map is zoomed into a single valley.
export const farSpots=[
 ['薄明の台地',-1770,-1220],['北風の入江',-880,-1220],['真珠の高地',160,-1220],
 ['朝焼けの岬',1770,-1220],['風琴の山',-460,-370],['東風の海',1310,-370],
 ['西の群島',-1350,320],['青葉の丘',-880,320],['雲渡りの峰',420,320],
 ['東の高原',1310,320],['夕映えの丘',-1770,1230],['南の大海',830,1230],
 ['天の川高原',1310,1230],['灯りの丘',1770,1230],['風の草原',160,0]
].map(([name,u,v])=>{
  const x=u*1000,z=v*1000;
  return {name,x,z,y:Math.ceil(land(x,z))+105,waypoint:true,remote:true};
});
const summitStop={...summit,y:summit.height+85,waypoint:true};
const destinations=[villages[0],villages[1],landmarks[2],villages[2],landmarks[4],villages[3],villages[4],landmarks[7],villages[5],...outlooks];
function chart(season,cx=0,cz=0,rx=HALF_X,w=512){
  // One overview per season and small, replaceable close-ups. Never allocate
  // an image proportional to the square of the zoom factor.
  if(rx===HALF_X)w=japan?1200:880;
  const map=document.createElement('canvas'),h=w*3/4;
  map.width=w;map.height=h;
  Object.assign(map,{season,cx,cz,rx});
  if(japan){japan.chart(map.getContext('2d'),w,h,cx,cz,rx);return map}
  const c=map.getContext('2d'),pixels=c.createImageData(w,h),buf=pixels.data;
  const unit=2*rx/w,prev=new Float32Array(w),shore=new Uint8Array(w*h);
  const relief=clamp(1-unit/40,0,1),shade=clamp(15/unit,.32,4.5);
  const colors=[[184,219,147],[161,213,129],[225,192,115],[227,241,243]][seasons.indexOf(season)];
  for(let j=0;j<h;j++){
    let left=0;
    for(let i=0;i<w;i++){
      const x=cx+(i+.5-w/2)*unit,z=cz+(j+.5-h/2)*unit,k=(i+j*w)*4;
      const y=land(x,z,relief),outer=beyondValley(x,z)>1200;
      const light=clamp((i&&j?y*2-prev[i]-left:0)*(outer?Math.min(1,140/unit):shade),-31,30);
      prev[i]=left=y;
      if(outer){
        const dry=y>=DRY_LAND,slope=clamp(y/1250,0,1),ice=clamp((y-1750)/1300,0,1);
        if(!dry)shore[i+j*w]=255;
        buf[k]=dry?mix(163-66*slope,236,ice)+light:38;
        buf[k+1]=dry?mix(211-84*slope,246,ice)+light:125;
        buf[k+2]=dry?mix(145-30*slope,253,ice)+light:174;
        buf[k+3]=255;continue;
      }
      const a=clamp(y/114,0,1),snow=clamp((y-112)/50,0,1);
      const hue=region(x,z),f=clamp((Math.abs(z)-1120)/1120,0,1)*clamp((Math.abs(x)-1450)/1250,0,1);
      const t=(hue===6?24:hue===8?20:hue===2?-23:0)*f;
      buf[k]=mix(colors[0]-a*89+t,240,snow)+light;
      buf[k+1]=mix(colors[1]-a*59-Math.abs(t)*.54,247,snow)+light;
      buf[k+2]=mix(colors[2]-a*13+(hue===8?23*f:0),250,snow)+light;
      buf[k+3]=255;
    }
  }
  // A short, scale-dependent coastal band separates islands from
  // deep water. Never sample outside the chart or tint the river.
  for(let i=0;i<shore.length;i++){
    if(!shore[i])continue;
    if(i%w)shore[i]=Math.min(shore[i],shore[i-1]+1);
    if(i>=w)shore[i]=Math.min(shore[i],shore[i-w]+1);
  }
  for(let i=shore.length-1;i>=0;i--){
    if(!shore[i])continue;
    let d=shore[i];
    if(i%w!==w-1)d=Math.min(d,shore[i+1]+1);
    if(i<shore.length-w)d=Math.min(d,shore[i+w]+1);
    shore[i]=d;
    const rim=Math.exp(-d*.151),k=i*4;
    buf[k]=23+52*rim;buf[k+1]=104+106*rim;buf[k+2]=161+53*rim;
  }
  c.putImageData(pixels,0,0);
  return map;
}
const shoalPoints=Array.from({length:SHOALS},(_,i)=>shoal(i));
function covers(image,x,z,extent,season){
  return image&&image.season===season&&image.rx<extent*3&&Math.abs(image.cx-x)+extent<=image.rx
    &&Math.abs(image.cz-z)+extent*.75<=image.rx*.75;
}
// A north-up chart stays still while the vessel crosses it. Scroll to
// the next stretch of the route only as the arrow nears the edge.
export function navigationFrame(map,a,time){
  const span=a.hyper||a.y>20000?144000:a.sonic?54000:18000;
  const route=a.route;
  let frame=map.frame;
  if(!frame||frame.route!==route||frame.span!==span||time<frame.time){
    frame=map.frame={x:a.x,z:a.z,time,span,route,from:{x:a.x,z:a.z}};
  }
  frame.time=time;
  if(!frame.scroll&&(Math.abs(a.x-frame.x)>.35*span||Math.abs(a.z-frame.z)>.237*span)){
    const d=Math.max(1,distance(a,route)),ahead=Math.min(d*.5,span*.17);
    frame.scroll={time,x:frame.x,z:frame.z,toX:a.x+(route.x-a.x)*ahead/d,toZ:a.z+(route.z-a.z)*ahead/d};
  }
  const s=frame.scroll;
  if(s){
    const t=clamp((time-s.time)/1.32,0,1),k=t*t*(3-2*t);
    frame.x=s.x+(s.toX-s.x)*k;frame.z=s.z+(s.toZ-s.z)*k;
    if(t>=1)frame.scroll=null;
  }
  return frame;
}

function mapBase(c,p,map,nest,local,target,view,pilot=null,incident=null){
  const w=c.canvas.width,h=c.canvas.height;
  const wide=japan||pilot?.hyper||pilot?.sonic||beyondValley(p.x,p.z)>0;
  const nav=local&&wide&&pilot?.route?navigationFrame(map,pilot,p.time):null;
  if(local&&!nav)map.frame=null;
  const scale=nav?w/nav.span:local&&incident?1.24:local ? (wide?w/(p.y>20000?640000:48000):.255):w/(2*view.rx);
  const x=local?clamp(nav?.x??p.x,-HALF_X+w/(2*scale),HALF_X-w/(2*scale)):view.x;
  const z=local?clamp(nav?.z??p.z,-HALF_Z+h/(2*scale),HALF_Z-h/(2*scale)):view.z;
  const pos=a=>[w/2+(a.x-x)*scale,h/2+(a.z-z)*scale];
  const extent=w/(2*scale),detail=extent<1650;
  let layer=map;
  if(local){
    if(!covers(map.near,x,z,extent,map.season))map.near=chart(map.season,x,z,extent*1.8,japan?244:160);
    layer=map.near;
  }else if(covers(view.detail,x,z,extent,map.season))layer=view.detail;
  c.drawImage(layer,...pos({x:layer.cx-layer.rx,z:layer.cz-layer.rx*.75}),layer.rx*scale*2,layer.rx*scale*1.5);
  if(!japan){
  // The same shoreline at every scale. Keep a visible blue thread at full extent.
  if(extent<170000&&Math.abs(x)<VALLEY_X+extent&&Math.abs(z)<h/(2*scale)+650){
    c.fillStyle='#319ac2';c.beginPath();
    const count=local?110:480;
    for(const sign of [1,-1])for(let i=-count;i<=count;i++){
      const a=clamp(x+sign*i*extent/count,-VALLEY_X,VALLEY_X);
      c.lineTo(w/2+(a-x)*scale,h/2+(channel(a)-z)*scale+sign*Math.max(1.7,width(a)*Math.sqrt(1+slope(a)**2)*scale));
    }
    c.fill();
  }
  if(detail){
    for(const a of shoalPoints){
      if(Math.abs(a.x-x)>extent||Math.abs(a.z-z)>h/(2*scale))continue;
      c.beginPath();c.arc(...pos(a),2.4,0,Math.PI*2);c.fillStyle='#fff';c.fill();
    }
    for(const a of thermals){
      c.save();c.translate(...pos(a));c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fillStyle='#137585';c.fill();
      c.strokeStyle='#fff5ab';c.lineWidth=2;c.beginPath();c.moveTo(-3.4,1.6);c.lineTo(0,-2.6);c.lineTo(3.4,1.6);c.stroke();c.restore();
    }
  }else{
    c.strokeStyle='#ffffee44';c.lineWidth=1;c.beginPath();
    for(let a=0;a<w;a+=120){c.moveTo(a,0);c.lineTo(a,h);c.moveTo(0,a);c.lineTo(w,a)}c.stroke();
  }
  c.save();c.translate(w/2-x*scale,h/2-z*scale);c.scale(scale,scale);
  drawRoads(c,(local?2.1:3.25)/scale);c.restore();
  }
  if(japan&&!local)view.tiles?.paint(c);
  const line=(a,b,color,weight)=>{
    c.save();c.beginPath();c.moveTo(...pos(a));c.lineTo(...pos(b));
    c.strokeStyle='#11364d88';c.lineWidth=weight+3;c.stroke();
    c.strokeStyle=color;c.lineWidth=weight;c.setLineDash([8,6]);c.stroke();c.restore();
  };
  if(target)line(p,visitRoute(target),'#ffcf54',4);
  if(incident&&local)line(p,incident.pos,'#ffbad3',3);
  if(p.guide&&(local||!japan||!p.guide.survey)&&(!target||p.guide.home!==target))line(p,p.guide,'#fff',3);
  if(local&&nest.estate.dock){
    const ship=nest.estate.dock;
    if(nav)line(nav.from,ship,'#7af8fb',4);
    if(ship.route)line(ship,ship.route,'#fff2a3',3);
    if(!japan)for(const site of ports){
      if(distance(site,p)>865||site===atPort(nest.data.x,nest.data.z))continue;
      c.save();c.translate(...pos(site));
      c.fillStyle='#165965';c.strokeStyle='#ffe093';c.lineWidth=3;
      c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#fff6cd';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('★',0,6);
      c.restore();
    }
  }
  if(detail&&!japan)for(const a of homes){
    c.save();c.translate(...pos(a));
    c.fillStyle='#764633';c.fillRect(-3,-1,6,6);c.fillStyle='#fffacf';c.fillRect(-2,0,4,4);
    c.fillStyle='#e4583c';c.beginPath();c.moveTo(-5,0);c.lineTo(0,-5);c.lineTo(5,0);c.fill();c.restore();
  }
  if(!japan||!pilot)nest.marker(c,pos,local);
  if(!japan&&extent<89000)for(const [q,label] of [[pier,'桟橋'],[nest.moored,'ボート'],[nest.yacht,'クルーザー']]){
    if(!q||q.finished)continue;
    const [x,y]=pos(q);
    c.save();c.fillStyle='#fff3c5';c.strokeStyle='#113954';c.lineWidth=4;
    c.font='bold '+(local?19:15)+'px sans-serif';c.textAlign=x>c.canvas.width*.75?'right':'left';
    c.strokeText(label,x,y-12);c.fillText(label,x,y-12);
    c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.stroke();c.fill();c.restore();
  }
  if(local){
    const goal=nest.estate.dock?.route||p.guide;
    if(goal?.waypoint){
      const [tx,tz]=pos(goal);
      c.beginPath();c.arc(clamp(tx,10,w-10),clamp(tz,10,h-10),8,0,Math.PI*2);
      c.fillStyle='#f45a3e';c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
    }
  }
  if(target){
    const [tx,tz]=pos(visitRoute(target));
    c.save();c.translate(clamp(tx,10,w-10),clamp(tz,10,h-10));c.rotate(Math.PI/4);
    c.fillStyle='#ffbc33';c.strokeStyle='#834421';c.lineWidth=3;c.fillRect(-6,-6,12,12);c.strokeRect(-6,-6,12,12);c.restore();
  }
  if(incident){
    const [tx,tz]=pos(incident.pos);
    c.save();c.translate(clamp(tx,11,w-11),clamp(tz,11,h-11));
    c.fillStyle='#902363';c.strokeStyle='#ffe58e';c.lineWidth=3;
    c.beginPath();c.arc(0,0,local?11:8,0,Math.PI*2);c.fill();c.stroke();
    if(local&&Math.hypot(tx-w/2,tz-h/2)<27){
      c.beginPath();c.arc(0,0,22,0,Math.PI*2);c.strokeStyle='#be347c';c.stroke();
    }
    c.font='bold '+(local?18:13)+'px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText('!',0,local?7:5);c.restore();
  }
  if(!local)return;
  c.save();c.translate(...pos(pilot||p));c.rotate(pilot?Math.PI+pilot.yaw:p.heading);
  c.lineJoin='round';c.strokeStyle='#173353';c.lineWidth=6;c.fillStyle='#ff5342';
  c.beginPath();c.moveTo(0,-17);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();c.stroke();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();c.fill();c.restore();
}
function atlasPins(view,p,spots,spot,target,choose,goal){
  const side=n=>Number((n/500).toFixed(2)).toLocaleString('ja-JP');
  set('atlasExtent','北が上　'+side(view.rx)+' × '+side(view.rz)+' km');
  const pins=$('atlasPins');
  const [playerU,playerV]=view.project(p);
  pins.replaceChildren();
  const size=$('atlasChart').clientWidth||560;
  const placed=[];
  const height=$('atlasChart').clientHeight||size*.75;
  if(japan){
    const major='富士山 札幌 東京 大阪 福岡 那覇 仙台 名古屋 広島 新潟 鹿児島 金沢 羽田空港 新千歳空港 那覇空港 福岡空港 関西国際空港 仙台空港 中部国際空港'.split(' ');
    spots=[spot,goal,...major.map(name=>spots.find(q=>q.name===name)),...spots].filter(Boolean);
  }
  const broad=view.rx>8700;
  if(!japan&&broad)spots=[spot,...spots.filter(q=>q!==spot)];
  for(const a of spots){
    const [u,v]=view.project(a);
    if(u<0||u>1||v<0||v>1)continue;
    const below=Math.abs(playerU-u)*size<64&&(playerV-v)*height>5&&(playerV-v)*height<54;
    let south=v>.8||below&&v>.2;
    if(japan){
      // Count the pin as well as the caption. Labels can be above or below their pins.
      const x=u*size,y=v*height,half=a.name.length*7+13;
      const blocked=above=>placed.some(r=>Math.abs(r.x-x)<half+r.half&&
        y-(above?42:7)<r.bottom&&y+(above?7:42)>r.top);
      if(blocked(south)){
        // On small screens the flight destination can be close to the preview.
        if(a!==goal||blocked(!south)||(south?y+42>height:y<42))continue;
        south=!south;
      }
      placed.push({x,half,top:y-(south?42:7),bottom:y+(south?7:42)});
    }else if(broad){
      if(placed.some(([x,y])=>Math.abs(x-u)*size<85&&Math.abs(y-v)*size*.75<34))continue;
      placed.push([u,v]);
    }
    const b=document.createElement('button');
    b.style.left=u*100+'%';b.style.top=v*100+'%';
    b.className=(a.houses?'hamlet':'scenic')+(a===spot?' chosen':'')+(a===villages[target?.regionId]?' activeMail':'');
    if(sameLocation(a,goal))b.classList.add('flyingTo');
    b.classList.toggle('south',south);
    const distant=japan||a.remote||outlooks.includes(a)||a===summitStop;
    b.classList.toggle('compact',(!distant&&view.rx>6900)||Math.min(u,1-u)*size<Math.min(49,size*.13));
    b.textContent=b.title=a.name;b.ariaPressed=String(a===spot);
    b.onclick=()=>choose(a);pins.append(b);
  }
  atlasArrow(view,p);
}
function atlasArrow(view,p){
  const pins=$('atlasPins'),[u,v]=view.project(p);
  const here=pins.querySelector('i')||document.createElement('i');
  here.hidden=u<0||u>1||v<0||v>1;
  here.style.left=clamp(u*100,2.5,97.5)+'%';
  here.style.top=clamp(v*100,3,97)+'%';
  here.style.transform='translate(-50%,-50%) rotate('+p.heading+'rad)';
  here.ariaLabel='現在地';pins.append(here);
}
function showChart(game,origin,spot,ship,spots,choose,target,leg){
  const {p,nest,map,atlas:view}=game,c=$('atlasChart').getContext('2d');
  view.pick=point=>{
    const q=mapPoint(game.world,.5+point.x/(2*HALF_X),.5+point.z/(2*HALF_Z),ship);
    q.name=point.name||place(q.x,q.z);
    choose(q);
  };
  view.draw=(terrainOnly=false,live=false)=>{
    // A gesture redraws the vector overlays immediately. Resample heights
    // once, after movement settles, and never invalidate the flight HUD.
    if(!live)clearTimeout(view.timer);
    const sharp=covers(view.detail,view.x,view.z,view.rx,map.season)&&(!japan||view.detail.rx<=view.rx*1.65);
    if(!live&&view.zoom>1.8&&!sharp){
      view.timer=setTimeout(()=>{
        if(!$('worldMap').open)return;
        if(!japan){
          view.detail=chart(map.season,view.x,view.z,view.rx*1.3,352);
          view.draw(true);return;
        }
        // Keep the live aircraft, route and zoom controls responsive. A new
        // gesture cancels the old timer; never expose an unfinished canvas.
        const tile=document.createElement('canvas');
        const w=clamp(Math.ceil(($('atlasChart').clientWidth||580)*.38)*4,576,1104);
        tile.width=w;tile.height=w*.75;
        Object.assign(tile,{season:map.season,cx:view.x,cz:view.z,rx:view.rx*1.24});
        const steps=japan.renderChart(tile.getContext('2d'),w,tile.height,tile.cx,tile.cz,tile.rx);
        const refine=()=>{
          if(!$('worldMap').open||!japan)return;
          const until=performance.now()+10;
          do{
            if(steps.next().done){view.detail=tile;view.draw(true);return}
          }while(performance.now()<until);
          view.timer=setTimeout(refine,0);
        };
        refine();
      },180);
    }
    mapBase(c,p,map,nest,false,target,view,game.piloting&&nest.estate.dock,game.patrol.report());
    const path=(points,color,width,dashes=[])=>{
      c.save();c.beginPath();c.setLineDash(dashes);c.lineWidth=width;c.strokeStyle=color;
      for(const point of points){
        const [u,v]=view.project(point);
        c.lineTo(u*c.canvas.width,v*c.canvas.height);
      }
      c.stroke();c.restore();
    };
    if(leg){path(leg,'#8947179e',6);path(leg,'#fff2a2',3.5,[8,6])}
    const goal=japan&&game.atlasFlying()?(ship?nest.estate.dock.route:p.guide):null;
    if(goal){
      path([origin,goal],'#083746',10);
      path([origin,goal],'#5ffff1',5);
      const [u,v]=view.project(goal);
      c.save();c.beginPath();c.arc(u*c.canvas.width,v*c.canvas.height,9,0,2*Math.PI);
      c.fillStyle='#5ffff1';c.fill();c.strokeStyle='#083746';c.lineWidth=4;c.stroke();c.restore();
    }
    if(japan&&!sameLocation(goal,spot)){
      path([origin,spot],'#30200e',9,[15,9]);
      path([origin,spot],'#ffda54',5,[15,9]);
    }else if(!japan)path([origin,spot],'#0f526f',5,[10,8]);
    if(live)atlasArrow(view,p);
    if(terrainOnly)return;
    atlasPins(view,p,spots,spot,target,choose,goal);
    const pin=$('mapPin'),[u,v]=view.project(spot);
    pin.hidden=!!japan||!spot.waypoint||u<0||u>1||v<0||v>1;
    pin.classList.toggle('north',v<.16);
    pin.style.left=100*u+'%';pin.style.top=100*v+'%';
    view.legend();
  };
  view.draw();
}
function japanDestinations(game,selected,route,nearby){
 const search=$('jpSearch'),tabs=$('jpTypes');
 if(!selected){
  game.atlas.category=route?.airport?'airports':'near';
  search.value='';
 }
 const type=game.atlas.category;
 const chooseType=next=>{
  search.value='';
  game.atlas.category=next;
  portChart(game,selected||route||nearby[0],true);
  if(next==='pilgrimage')$('portList').scrollIntoView({block:'nearest'});
 };
 for(const button of tabs.children){
  button.ariaPressed=String(button.dataset.places===type);
  button.onclick=()=>chooseType(button.dataset.places);
 }
 const journal=type==='pilgrimage';
 const stats=$('pilgrimStats'),filter=$('sealFilter'),book=game.stamps;
 stats.hidden=!journal;
 if(journal){
  const count=book.entries.size,total=japan.pilgrimage.length;
  set('sealCount','参拝印　'+count+' / '+total);
  set('sealGuide',!book.saved?'保存できないため、参拝印は今回のプレイ中のみ有効です。':
   count===total?'全国のパワースポットを巡りました。':'境内か低い上空に約2秒とどまると、参拝印が残ります。');
  filter.ariaPressed=String(!!game.unvisited);
  filter.onclick=()=>{game.unvisited=!game.unvisited;portChart(game,selected||route||nearby[0],true)};
 }
 const all=type==='near'?nearby:journal?nearby.filter(q=>q.sacred&&(!game.unvisited||!book.entries.has(q.id))):japan[type];
 search.placeholder=journal?'神社・寺院・都道府県':type==='seats'?'都道府県・都市名':type==='castles'?'城名・城跡・都道府県':type==='sights'?'名所・都道府県':'地名・空港・城・名所';
 search.oninput=()=>portChart(game,selected||route||nearby[0],true);
 search.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'){
   e.preventDefault();
   $('portList').querySelector('button[data-jp]')?.click();
  }
 };
 const results=search.value.trim()?all.filter(q=>destinationMatch(q,search.value)):all;
 set('jpCount',results.length+'件');
 return results;
}
function embarkHere(game,spot){
  const summon=$('yachtSpot');
  summon.hidden=game.yacht.linked||!openSea(spot.x,spot.z,17);
  summon.onclick=()=>{
    if(game.yacht.linked)return;
    const yacht=cruiserState(spot.x,spot.z);
    if(yacht){$('worldMap').close();game.toggleBoat(yacht)}
  };
  const btn=$('seaSpot');
  btn.hidden=!openSea(spot.x,spot.z);
  btn.onclick=()=>{
    const boat=seaBoat(spot.x,spot.z);
    if(boat){$('worldMap').close();game.toggleBoat(boat)}
  };
}
function portChart(game,selected,resetList=false){
  const {p,nest}=game,a=nest.estate.dock,home=nest.data;
  const ship=game.chartShip,origin=ship?a:p;
  const nearby=(japan?[...japan.sites,...japan.airports,...japan.castles,...japan.sights.slice(1)]:ship?[...ports.filter(q=>q!==atPort(home.x,home.z)),summitStop]:destinations.slice()).concat(japan?[]:farSpots)
    .sort((u,v)=>distance(origin,u)-distance(origin,v));
  const route=ship?a.route:p.guide;
  const spot=selected||(ship?route:route?.survey&&route)||nearby[0];
  $('jpFinder').hidden=!japan;
  if(japan){
    game.atlas.tiles.spot=spot;
    const external=$('jpExternal');
    external.href=mapLink(spot);
    external.title=spot.name+'を Google マップで開く（別タブ）';
    external.ariaLabel=external.title;
    // Inspect or return to a destination without issuing another flight command.
    $('jpCourse').onclick=()=>{
      const goal=ship?a.route:p.guide;
      if(!game.atlasFlying()||!goal)return;
      if(game.atlas.tiles.kind==='terrain')game.atlas.frameRoute(origin,goal);
      else game.atlas.tiles.focus(goal);
      portChart(game,goal);
    };
  }
  const sites=japan?japanDestinations(game,selected,route,nearby):nearby;
  const points=japan?sites:ship?[...sites,...outlooks.slice(1)]:sites;
  showChart(game,origin,spot,ship,points,q=>{
    if(ship&&outlooks.includes(q))game.atlas.pick(q);
    else portChart(game,q);
  });
  set('portHeading',japan?'日本の目的地':ship?'着陸場と目的地':'村と見晴らしスポット');
  set('navHint',ship?'地図で飛行先を選べます。青い海を選ぶと、そこからボートで出航できます。':'好きな場所へ飛んだり、青い海からボートで出航したりできます。');
  const controls=matchMedia('(pointer:coarse)').matches?'加速を長押し、速度固定で維持。上昇・下降で高度を調整。':
    keyName('ShiftLeft')+' 長押しで加速、'+keyName('Digit5')+' で上限変更、'+keyName('KeyF')+' で速度固定。'+keyName('Space')+' / '+keyName('KeyC')+' で高度を調整。';
  const help=ship?'自動運転中は '+controls+'前後移動・旋回で解除。':'移動操作で自動飛行を解除できます。';
  const link=$('aerialSwitch'),objects=$('objectSwitch'),photos=game.world.imagery;
  const approaches=$('approachViews');
  approaches.hidden=true;
  $('flightLayers').hidden=!japan;
  link.hidden=!photos;
  if(japan){
    const label=()=>{
      if(photos){
        link.textContent=photos.online?'飛行実景 ON':'飛行実景 OFF';
        link.setAttribute('aria-pressed',String(photos.online));
      }
      objects.textContent=japanObjects?'立体物 ON':'立体物 OFF';
      objects.setAttribute('aria-pressed',String(japanObjects));
      approaches.hidden=!game.piloting||!japanObjects||!(spot.views||spot.gateView||spot.statueView);
      $('viewDaibutsu').hidden=!spot.statueView;
      $('viewKaminari').hidden=!spot.gateView;
      $('viewTorii').hidden=$('viewOmura').hidden=!spot.views;
      set('courseHelp',help+(!photos?'軽量3Dでは内蔵の地形を表示します。':'')+
        (japanObjects?'建物の高さには推定値を含みます。':'立体物は非表示です。地形には着陸できます。'));
    };
    label();
    if(photos)link.onclick=()=>{
      photos.reset(!photos.online);label();
      game.toast(photos.online?'飛行用の航空写真を読み込みます':'飛行用の実景をオフにしました',2);
    };
    objects.onclick=()=>{
      setJapanObjects(!japanObjects);
      game.syncJapanObjects();label();
    };
  }else set('courseHelp',help+(ship?'斜面では脚が自動で伸びます。':''));
  const trial=$('trySpot');
  trial.hidden=!japan||!game.piloting;
  if(japan){
    const previewSite=site=>{
      if(!game.piloting||!a)return;
      const {x,z}=site.preview??site;
      const y=site.preview?.y??Math.max(site.y,game.world.above(x,z)+130);
      const next=dock(game.world,home,{x,y,z,yaw:site.preview?.yaw??a.yaw,lift:0,hold:true},a.craft);
      next.machLimit=a.machLimit;
      game.sfx.jet?.stop();game.sfx.cancelPA('flight');
      nest.estate.dock=next;
      Object.assign(p,{x:next.x,y:next.y+.025,z:next.z,heading:Math.PI+next.yaw,groundSpeed:0,guide:null});
      nest.estate.saveShip();
      if(site.eye&&!game.inCockpit)game.shipView(true);
      game.sightView=site.aim!=null&&game.inCockpit?site:null;
      if(game.sightView)game.follow.reset();
      game.follow.snap=true;game.lastUI=-1;
      $('worldMap').close();
      game.toast(game.sightView?site.name+'　移動で操縦席に戻ります':site.name+'の上空に移動しました',2.1);
    };
    trial.onclick=()=>previewSite(spot);
    $('viewDaibutsu').onclick=()=>{
      const q=spot.statueView;
      const back=Math.max(0,8.7/(innerWidth/innerHeight)-12);
      previewSite({...q,eye:{...q.eye,z:q.eye.z+back}});
    };
    $('viewKaminari').onclick=()=>{
      const q=spot.gateView;
      const back=Math.max(0,7.1/(innerWidth/innerHeight)-5);
      previewSite({...q,eye:{...q.eye,z:q.eye.z+back}});
    };
    $('viewTorii').onclick=()=>previewSite(spot.views[0]);
    $('viewOmura').onclick=()=>previewSite(spot.views[1]);
  }
  const cancel=$('cancelCourse');
  cancel.hidden=!route;
  cancel.textContent=ship?'自動運転を中止':'自動飛行を中止';
  cancel.onclick=()=>{
    if(ship)game.landShip(null);
    else{p.guide=null;game.toast('自動飛行を中止しました',1.6)}
    $('worldMap').close();
  };
  const list=$('portList');
  const scroll=list.scrollTop;
  list.replaceChildren();
  if(!ship&&a&&(!japan||game.atlas.category==='near'&&!$('jpSearch').value)){
    const back=document.createElement('button'),label=document.createElement('small');
    back.textContent='飛行船に戻る';label.textContent='迎えを呼ばずに';
    back.style.setProperty('--port','#36b795');
    back.onclick=()=>{$('worldMap').close();game.returnHome(true)};
    back.append(label);list.append(back);
  }
  if(japan&&!sites.length){
    const empty=document.createElement('p');
    empty.textContent=game.atlas.category==='pilgrimage'&&game.unvisited&&!$('jpSearch').value?
      'すべての参拝印を集めました。':'見つかりません。検索する文字を減らしてみてください。';
    list.append(empty);
  }
  const ranges=[];
  for(const q of sites){
    const b=document.createElement('button'),d=document.createElement('small');
    b.style.setProperty('--port','#'+(q.tint??0x418ca3).toString(16).padStart(6,'0'));
    if(japan){
      const label=document.createElement('span'),detail=document.createElement('em');
      label.textContent=q.name;
      detail.textContent=[q.pref||'山梨県・静岡県',q.name==='東京'?'新宿区':q.kindLabel||(q.landmark?'シーキャンドル':q.iata),q.name==='礼文空港'?'休止中':''].filter(Boolean).join(' ・ ');
      if(q.sacred){
        const stamp=game.stamps.entries.get(q.id);
        if(game.atlas.category==='pilgrimage')detail.textContent+=' ・ '+blessing(q)[0];
        if(stamp){
          b.classList.add('stamped');
          detail.textContent+=' ・ '+new Date(stamp).toLocaleDateString('ja-JP')+' 参拝';
        }
      }
      label.append(detail);b.append(label);b.dataset.jp=q.name;
    }else b.textContent=q.name;
    b.ariaPressed=String(q===spot);
    if(q.name!==summit.name)ranges.push([q,d]);
    d.textContent=q===a.port?'停泊中':q.name===summit.name?'標高 8,850 m':range(distance(origin,q));
    b.append(d);b.onclick=()=>{
      const view=game.atlas;
      if(japan&&view.tiles.kind!=='terrain')view.tiles.focus(q);
      else view.fit(q);
      portChart(game,q);
    };list.append(b);
  }
  list.scrollTop=selected&&!resetList?scroll:0;
  set('spotName',spot.name);
  const label=japan?'標高 '+Math.round(japan.height(spot.x,spot.z)).toLocaleString('ja-JP')+' m':spot===summitStop||spot===landmarks[9]?'標高 8,850 m':
    ship?(spot.waypoint?'上空で停止':'標高 '+spot.y+' m'):'ミャウルで飛行';
  game.atlas.ranges=()=>{
    set('spotRange',label+'　'+range(distance(origin,spot)));
    for(const [q,d] of ranges){
      const value=q===a.port?'停泊中':range(distance(origin,q));
      if(d.textContent!==value)d.textContent=value;
    }
    if(japan){
      const goal=ship?a.route:p.guide;
      const navigating=game.atlasFlying();
      $('jpCourse').hidden=$('jpRole').hidden=!navigating;
      if(navigating){
        const selected=sameLocation(spot,goal);
        set('jpGoal',goal.name);
        set('jpRemaining','残り '+range(distance(origin,goal)));
        set('jpRole',selected?'目的地':'候補');
        $('jpRole').classList.toggle('candidate',!selected);
      }
    }
    cancel.hidden=!(ship?a.route:p.guide);
  };
  game.atlas.ranges();
  embarkHere(game,spot);
  const land=$('landSpot');
  $('skiSpot').hidden=!game.scenic||spot.name!==summit.name;
  $('skiSpot').onclick=()=>{
    $('worldMap').close();
    game.toggleSkis(true);
  };
  land.hidden=!ship||!spot.waypoint;
  land.onclick=()=>{
    $('worldMap').close();
    game.landShip(fieldLanding(game.world,spot.x,spot.z,a.yaw,spot.name,a.craft));
  };
  const fly=$('goSpot');
  fly.disabled=spot===a.port;
  fly.textContent=fly.disabled?'停泊中':!ship?'ここへ飛ぶ':spot.waypoint?'上空に停まる':'ここに着陸';
  fly.onclick=()=>{
    $('worldMap').close();
    if(ship)game.landShip(spot);
    else game.flyTo(spot);
  };
}
function renderAtlas(game,spot,selected){
  $('goSpot').disabled=false;set('goSpot','ここへ飛ぶ');
  const {p,mail,nest}=game,dialog=$('worldMap');
  const target=mail.target,ready=mail.ready(p);
  const pick=spot.houses?spot:villages.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
  const options=errands.filter(q=>q.from.regionId===pick.id);
  const job=mail.job||selected||options.find(q=>!mail.done.has(q.id))||options[0];
  const {from,to,item}=job;
  showChart(game,p,spot,false,[...destinations,...farSpots],a=>renderAtlas(game,a),target||game.market.target,mail.carrying?null:[from,to]);
  for(const sky of [false,true]){
    const d=nest.destination(sky),b=$(sky?'mapShip':'mapGround');
    b.hidden=sky?!game.market.estate.ship:!d;
    if(b.hidden)continue;
    b.textContent=(sky?'飛行船 ':'地上の巣 ')+range(distance(p,d));
    b.onclick=()=>{
      if(game.market.estate.ship&&!game.market.changeHome('sky',sky)){game.toast('帰り先を保存できません',1.6);return}
      dialog.close();game.returnHome(sky);
    };
  }
  embarkHere(game,spot);
  set('spotName',spot.name);set('spotRange',(spot===landmarks[9]?'標高 8,850 m　':'')+'現在地から '+range(distance(p,spot)));
  $('goSpot').onclick=()=>{
    dialog.close();
    if(spot.houses){game.visitHost(spot.houses[0]);return}
    game.flyTo(spot);
  };
  $('stopAtlas').hidden=!p.guide;
  $('stopAtlas').onclick=()=>{p.guide=null;dialog.close();game.toast('案内を止めました',1.5)};
  const stamps=mail.stamps;
  set('stampTotal','村の消印　'+stamps.size+' / 6');
  set('mailCount','配達済み '+mail.count+' 件');
  $('stamps').replaceChildren();
  for(const a of villages){
    const b=document.createElement('span');b.textContent=a.name.slice(0,-2);
    b.className=stamps.has(a.id)?'inked':'';b.title=a.name;b.style.setProperty('--ink','#'+a.tint.toString(16).padStart(6,'0'));
    $('stamps').append(b);
  }
  const choices=$('mailChoices');choices.replaceChildren();
  if(!mail.job){
    for(const q of options){
      const b=document.createElement('button');b.textContent=(mail.done.has(q.id)?'✓ ':'')+q.item;
      b.ariaPressed=String(q===job);b.onclick=()=>renderAtlas(game,spot,q);choices.append(b);
    }
  }
  choices.hidden=!!mail.job;
  const panel=$('mailDetails');panel.replaceChildren();
  const add=(tag,txt)=>{const line=document.createElement(tag);line.textContent=txt;panel.append(line)};
  if(mail.job)add('strong',(mail.carrying?'配達中　':'受け取り前　')+item);
  add('b',from.village+'の'+from.who+' → '+to.village+'の'+to.who);
  add('small',target?(ready?'庭に着いたよ！':target.who+'の庭まで '+range(distance(p,visitRoute(target)))):'飛行距離 '+range(distance(from,to))+'　時間制限なし');
  add('span',target?'庭に着地して「'+(mail.carrying?'渡す':'受け取る')+'」を押そう。':'依頼人の庭で荷物を受け取り、相手の庭に届けよう。');
  const go=$('mailGo'),cancel=$('mailCancel');
  go.textContent=ready?(mail.carrying?'荷物を渡す':'荷物を受け取る'):target?target.who+'の庭へ飛ぶ':'引き受けて庭へ飛ぶ';
  cancel.hidden=!mail.job;cancel.textContent='依頼をやめる';
  cancel.onclick=()=>{
    cancel.textContent='取り消しを確定';
    cancel.onclick=()=>{if(p.guide?.home===mail.target)p.guide=null;mail.cancel();renderAtlas(game,spot)};
  };
  go.onclick=()=>{
    dialog.close();
    if(ready){game.exchange();return}
    if(!mail.job)mail.accept(job);
    if(mail.ready(p))game.toast('庭で荷物を受け取ろう',2);
    else game.visitHost(mail.target);
    game.lastUI=-1;
  };
}

// A low-pass wind bed and the user's river recording share the game's mute bus.
class AirSound{
  constructor(sfx){this.sfx=sfx;this.nextVariant=0}
  reset(){
    for(const source of this.voices||[]){
      source.stop();source.disconnect();
    }
    this.voices=null;
    if(this.call&&this.sfx.active.has(this.call.voice)){
      const now=this.sfx.context.currentTime;
      this.call.voice.gain.gain.setTargetAtTime(0,now,.018);
      this.call.voice.node.stop(now+.1);
    }
    this.call=null;
    this.nextCall=0;
  }
  init(){
    const {context:ctx,master}=this.sfx;
    this.voices=[];
    const add=(buf,cutoff)=>{
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      source.buffer=buf;source.loop=true;
      filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=.42;
      gain.gain.value=0;source.connect(filter).connect(gain).connect(master);source.start();
      this.voices.push(source);return {filter,gain:gain.gain};
    };
    if(!this.noise){
      this.noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const a=this.noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      this.stream=ctx.decodeAudioData(Uint8Array.from(atob(brook),c=>c.charCodeAt(0)).buffer).then(buf=>{
        const n=Math.round(buf.sampleRate*.7),len=buf.length-n;
        const result=ctx.createBuffer(buf.numberOfChannels,len,buf.sampleRate);
        for(let k=0;k<buf.numberOfChannels;k++){
          const a=buf.getChannelData(k),b=result.getChannelData(k);
          b.set(a.subarray(n));
          for(let i=0;i<n;i++)b[len-n+i]=mix(a[len+i],a[i],i/n);
        }
        return result;
      }).catch(()=>null);
    }
    this.wind=add(this.noise,380);
    this.rumble=add(this.noise,115);
    const voices=this.voices;
    this.river=null;
    this.stream.then(buf=>{if(this.voices===voices&&buf)this.river=add(buf,12800)});
    this.last=-1;
  }
  calls(p,kites,yaw,safe,now){
    const s=this.sfx;
    if(this.call&&s.active.has(this.call.voice)){
      const {bird,voice}=this.call;
      const mix=kiteMix(p,bird.route,yaw,safe);
      voice.gain.gain.setTargetAtTime(mix.level,now,.065);
      voice.panControl?.setTargetAtTime(mix.pan,now,.065);
      return;
    }
    this.call=null;
    if(p.time<this.nextCall)return;
    for(const bird of kites){
      if(p.time<bird.callAt)continue;
      bird.callAt=p.time+15+Math.random()*11;
      const mix=kiteMix(p,bird.route,yaw,safe);
      if(mix.level<.015)continue;
      const voice=s.play('kite'+(1+this.nextVariant),mix.level,1,mix.pan);
      if(voice){
        this.call={bird,voice};
        this.nextVariant=(this.nextVariant+1)%3;
        this.nextCall=p.time+8;
        return;
      }
    }
  }
  tick(p,gust,nest,kites,yaw){
    const s=this.sfx;
    if(!s.enabled||s.failure||s.phase!=='playing'||!s.master){this.reset();return}
    if(!this.voices)this.init();
    const t=s.context.currentTime;
    if(t-this.last<.08)return;
    this.last=t;
    this.calls(p,kites,yaw,nest.safe,t);
    const strength=.32*gust+.39*apparentSpeed(p)/35+.18*Math.min(1,p.y/210);
    const air=1-.94*T.MathUtils.smoothstep(p.y,1500,60000);
    const gale=nest.storm||0;
    const cruiser=p.boat?.yacht;
    const breeze=cruiser?.05+.42*p.boat.power+.53*gale:1;
    this.rumble.gain.setTargetAtTime(gale*(.24+.13*Math.sin(p.time*1.9))*(nest.safe?.72:1),t,.26);
    this.wind.gain.setTargetAtTime(breeze*air*(.045+.074*clamp(p.lift/11,0,1)+.18*strength+nest.fade*.113+gale*.15)*(nest.safe?.35:1),t,.36);
    this.wind.filter.frequency.setTargetAtTime(350+640*strength+nest.fade*1400,t,.28);
    const dist=Math.hypot(p.y,Math.max(0,bank(p.x,p.z)));
    this.river?.gain.setTargetAtTime(cruiser?0:p.boat?.sea ? .13+.13*p.boat.power : .39*clamp(1-dist/64,0,1)**2,t,.27);
  }
}
// The splash stays at the point of contact, independent of fish splashes
// and the small ripples that follow the swimming player.
function riverSplash(scene){
  const root=new T.Group();scene.add(root);
  const geo=new T.BufferGeometry(),count=36;
  const pos=new T.BufferAttribute(new Float32Array(count*6*3),3).setUsage(T.DynamicDrawUsage);
  const colors=[],faces=[];
  for(let i=0;i<count;i++){
    const a=6*i;
    for(let j=0;j<4;j++){
      const b=a+2+j,c=a+2+(j+1)%4;
      faces.push(a,b,c,a+1,c,b);
    }
    colors.push(1,1,1,.07,.65,.94);
    for(let j=0;j<4;j++)colors.push(...(i%3?[.61,.96,1]:[1,1,1]));
  }
  geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);
  const drops=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  drops.frustumCulled=false;root.add(drops);
  const ring=new T.RingGeometry(.946,1,44);ring.rotateX(-Math.PI/2);
  function line(parent){
    const o=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xe2ffff,transparent:true,depthWrite:false,side:T.DoubleSide}));
    parent.add(o);return o;
  }
  const crest=[line(root),line(root)],wake=[line(scene),line(scene)];
  let age=2,force=0;
  return {
    reset(){age=2;root.visible=false;for(const o of wake)o.visible=false},
    tick(p,dt){
      age+=dt;
      if(p.waterImpact){
        root.position.set(p.x,WATER_Y+.026,p.z);age=.035;
        force=.43+.57*clamp(p.waterImpact/15,0,1);
      }
      for(const [i,o] of wake.entries()){
        o.visible=p.floating;
        if(!o.visible)continue;
        const u=(p.time*.78+i*.5)%1,trail=u*p.speed*.32;
        o.position.set(p.x-Math.sin(p.heading)*trail,WATER_Y+.024,p.z+Math.cos(p.heading)*trail);
        o.rotation.y=-p.heading;o.scale.set(.48+u*.92,1,.56+u*1.16);
        o.material.opacity=.64*Math.sin(Math.PI*u);
      }
      root.visible=age<1.04;if(!root.visible)return;
      for(const [i,o] of crest.entries()){
        const u=clamp((age-.11*i)/.91,0,1);
        o.scale.setScalar(.36+force*(1-(1-u)**2)*2.75);
        o.material.opacity=.96*(1-u);o.visible=u>0&&u<1;
      }
      // Paired fans of foam and smaller beads with independent launch speeds.
      for(let i=0;i<count;i++){
        const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),k=6*i;
        const v=force*(3.4+2.96*((i*17)%23)/23);
        const h=age*(v-8*age),r=.53+age*force*(1.64+(i%7)*.59);
        const x=dx*r,z=dz*r,b=h>0?force*(i%3?.071:.116)*(1-age*.66):0;
        const length=b*(1.2+Math.abs(v-16*age)*.41),lean=b*(i%3?.54:.95);
        pos.setXYZ(k,x+dx*lean,h+length,z+dz*lean);
        pos.setXYZ(k+1,x-dx*lean,h-length,z-dz*lean);
        pos.setXYZ(k+2,x+b,h,z);pos.setXYZ(k+3,x,h,z+b);
        pos.setXYZ(k+4,x-b,h,z);pos.setXYZ(k+5,x,h,z-b);
      }
      pos.needsUpdate=true;
    }
  };
}
// Two short, tapering slipstreams let the viewer read the curve in open sky.
// Sample the path in world coordinates, shared by the CPU and WebGL renderers.
function loopMist(scene){
  const segments=32,geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(segments*2*6*3),3);
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
  const mat=new T.MeshBasicMaterial({color:0xe8fbff,transparent:true,depthWrite:false,side:T.DoubleSide});
  const mist=new T.Mesh(geo,mat);
  mist.frustumCulled=mist.visible=false;scene.add(mist);
  return f=>{
    mist.visible=!!f?.running&&f.radius>=12;
    if(!mist.visible)return;
    const arc=Math.min(2.35,f.angle),o=f.origin,r=f.radius;
    mat.opacity=.58*clamp((f.duration-f.age)/.55,0,1);
    let n=0;
    for(const side of [-1,1]){
      let x,y,z,w,u,v;
      for(let i=0;i<=segments;i++){
        const t=i/segments,a=f.angle-t*arc;
        const h=(.015+.069*Math.sin(t*Math.PI))*(1-t);
        const d=r*Math.sin(a),spread=side*(1.04+.52*t);
        const X=o.x+f.dx*d-f.dz*spread,Y=o.y+.81+r*(1-Math.cos(a)),Z=o.z+f.dz*d+f.dx*spread;
        const W=h*f.dx*Math.sin(a),U=-h*Math.cos(a),V=h*f.dz*Math.sin(a);
        if(i){
          pos.setXYZ(n++,x-w,y-u,z-v);pos.setXYZ(n++,x+w,y+u,z+v);pos.setXYZ(n++,X+W,Y+U,Z+V);
          pos.setXYZ(n++,x-w,y-u,z-v);pos.setXYZ(n++,X+W,Y+U,Z+V);pos.setXYZ(n++,X-W,Y-U,Z-V);
        }
        x=X;y=Y;z=Z;w=W;u=U;v=V;
      }
    }
    pos.needsUpdate=true;
  };
}

export class Roam{
  constructor(soft,sfx,toast,npcs,scenic=false){
    this.scenic=scenic;
    document.body.classList.toggle('strolling',scenic);
    this.world=buildMeadow(soft);
    this.upperSky=upperSky(this.world.scene,soft);
    this.scene=this.world.scene;
    const valleyScene=japan?new T.Scene():this.scene;
    this.animals=wildlife(valleyScene,soft,this.world.groundAt);
    this.village=new Village(valleyScene,npcs,sfx,toast,this.world.groundAt);
    this.room=this.village.room;
    $('viewWindow').onclick=()=>this.windowView(!this.viewing);
    $('helm').onclick=()=>this.helm(true);
    $('shipWeather').onclick=()=>this.cycleWeather();
    $('shipRoom').onclick=()=>this.house();
    $('steerShip').onclick=()=>this.helm(!this.piloting);
    $('landHere').onclick=()=>this.landHere();
    $('dockShip').onclick=()=>this.nest.estate.dock.route?this.landShip(null):this.openMap();
    $('cabinTime').onclick=()=>this.light.change(false);
    this.nest=new Nest(this.world,soft,toast,scenic);
    this.boatRig=new BoatRig(this.scene);
    this.boatKey=japan?'meowl-boat-japan-1':'meowl-boat-'+(scenic?'stroll':'free')+'-1';
    try{
      const q=JSON.parse(localStorage.getItem(this.boatKey));
      if(q?.sea&&Number.isFinite(q.heading)){
        const b=seaBoat(q.x,q.z,q.heading);
        if(b){b.trip=Number.isFinite(q.trip)?Math.max(0,q.trip):0;this.nest.moored=b}
      }else if(Number.isFinite(q?.x)&&Number.isFinite(q.offset)&&!q.sea)this.nest.moored=boatState(q.x,q.offset,q.upstream===true);
    }catch{}
    this.yacht=new Cruiser(this);
    this.nest.yacht=this.yacht.b;
    $('yachtHome').onclick=()=>{
      const yacht=this.yacht.b||cruiserState(-123035,46450,-.15);
      if(yacht){$('worldMap').close();this.toggleBoat(yacht)}
    };
    $('couple').onclick=()=>this.yacht.link();
    $('seaLift').onclick=()=>this.yacht.lift();
    const deck=(x,z)=>this.nest.floor(x,z,this.p);
    const pierAt=(x,z)=>this.pierAt(x,z);
    const surface=(x,z,...skip)=>deck(x,z)??Math.max(pierAt(x,z),this.world.above(x,z,...skip),this.village.peopleTop(x,z),flowerTop(x,z));
    this.p=new Soar(surface,(x,z)=>deck(x,z)??Math.max(pierAt(x,z),this.world.groundAt(x,z),flowerTop(x,z),bridgeTop(x,z)),this.world.perchAt);
    this.p.block=(...args)=>pierBlocked(...args)||this.nest.block(...args)||this.village.block(...args);
    if(japan){
      const ground=(x,z)=>deck(x,z)??japan.footing(x,z,this.p?.y);
      this.p=new Soar(ground,ground,this.world.perchAt);
      this.p.onRoof=(x,z)=>japan.footing(x,z,this.p?.y)>japan.height(x,z)+.4;
      this.p.block=(x,z,y,walking)=>japan.blocks(x,z,y,walking)||this.nest.block(x,z,y,walking);
      $('jpLocation').hidden=false;
      this.stamps=stampBook(japan.pilgrimage);
      this.shrineGlow=shrineLights(japan.scenery,soft,matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.sealTime=0;
    }
    window.addEventListener('pagehide',()=>{if(this.p.boat)this.saveBoat(this.p.boat)});
    this.p.terrain=this.world.groundAt;
    this.p.resolveMotion=(p,from)=>{
      const ceiling=japan?.bridgeCeiling?.(p.x,p.z);
      if(from.y<ceiling&&p.y>ceiling-1.4){
        p.y=ceiling-1.4;p.rise=Math.min(0,p.rise);
      }
      const {barrier,dock}=this.nest.estate;
      this.nest.estate.resolve(p,from);
      if(barrier.resolve(dock,p,from)){
        this.sfx.play('pop',.34,.83);
        this.toast('ふわっ！　船外に出るときは「お守り」を使おう',2);
      }
    };
    this.p.onAirship=(x,z)=>this.nest.onDeck(x,z,this.p.y);
    this.tipL=new T.Vector3();this.tipR=new T.Vector3();
    $('toHome').onclick=()=>this.house();
    $('letGo').onclick=()=>this.nest.safe&&!this.onPlanks()?this.deposit():this.release();
    $('nestGo').onclick=()=>this.openNest();
    $('returnNest').onclick=()=>this.toggleReturn();
    $('wingWard').onclick=()=>this.toggleBarrier();
    $('skiBtn').onclick=()=>this.toggleSkis();
    $('boatBtn').onclick=()=>this.toggleBoat();
    $('boatTurn').onclick=()=>this.turnBoat();
    $('seaJet').onclick=()=>this.switchHyper();
    $('riverStart').onchange=()=>{
      const opt=$('riverStart').value;
      set('boatStartLabel',opt==='sea'?'出航':opt==='resume'?'再開':'川下り');
    };
    $('boatSpot').onclick=()=>{
      const opt=$('riverStart').value;
      $('worldMap').close();
      this.toggleBoat(opt==='resume'?this.p.boat?.yacht?this.nest.moored:this.p.boat||this.nest.moored:opt==='sea'?seaBoat(-123035,46450,-1.2):boatState(Number(opt)));
    };
    this.sfx=sfx;sfx.jet??=new JetAudio(sfx);this.sound=new AirSound(sfx);this.toast=toast;
    this.english=scenic?null:new English(this,homes);this.trail=feathers(this.scene);this.loopMist=loopMist(this.scene);
    this.mail=new Courier(!scenic);
    this.market=new MarketDesk(this);
    if(scenic)Object.assign(this.market.estate,{plot:{x:takeoff.x,z:takeoff.z},ship:true,sky:true});
    this.nest.sync(this.market);
    this.guard=new SkyGuard(this);
    this.patrol=new GroundPatrol(this);
    this.prize=new PrizeFlight(this);
    this.rescue=new Rescue(this);
    this.light=new Twilight(this,soft);
    if(soft)this.world.scene.userData.twilight=(r,c)=>this.light.paint(r,c);
    this.season=this.market.season;
    this.p.winter=this.season===3;
    if(this.season)this.world.change(this.season);
    this.map=chart(seasons[this.season]);
    this.atlas=new AtlasView();
    bindAtlas(this.atlas,()=>this.p);
    $('openAtlas').onclick=()=>this.openMap();
    $('closeAtlas').onclick=()=>$('worldMap').close();
    this.look=new T.Vector3();

    const mat=new T.MeshBasicMaterial({color:0xbaffff,transparent:true,side:T.DoubleSide});
    this.spray=riverSplash(this.world.scene);
    this.splash=new T.Mesh(new T.RingGeometry(.94,1,32),mat);
    this.splash.rotation.x=-Math.PI/2;this.scene.add(this.splash);
    this.shadow=new T.Mesh(new T.CircleGeometry(.7,24),new T.MeshBasicMaterial({color:0x335641,transparent:true,opacity:.29,depthWrite:false}));
    this.shadow.rotation.x=-Math.PI/2;this.shadow.scale.setScalar(MIAOWL_SCALE);this.scene.add(this.shadow);
    $('seasonBtn').onclick=()=>this.changeSeason();
    $('toRiver').onclick=()=>this.river();
    $('cruise').onclick=()=>this.cruise();
    $('boostLimit').onclick=()=>this.toggleMach();
    $('speedLock').onclick=()=>this.cruise();
    $('hyperCruise').onclick=()=>this.switchHyper();
    $('skyTravel').onclick=()=>this.skyTrip(true);
  }
  setEnglish(on,quiet=false){
    if(this.scenic){
      this.learning=false;
      document.querySelector('.stage').innerHTML=japan?'JAPAN　<b>日本の空</b>':'SKY WALK　<b>空の散歩</b>';
      return;
    }
    this.learning=!!on;this.startLesson=0;this.lastUI=-1;
    const button=$('langSwitch');
    button.textContent='英会話 '+(on?'ON':'OFF');
    button.setAttribute('aria-pressed',String(!!on));
    button.title='英会話の切り替え ('+keyName('KeyO')+')';
    $('endEnglish').hidden=!on;
    document.querySelector('.stage').innerHTML=on?'ENGLISH　<b>英会話</b>':'FREE FLIGHT　<b>自由飛行</b>';
    if(!on)this.english.silence();
    if(!quiet){
      if(this.indoor&&!this.indoor.nest)$('tip').textContent=on?'住人に近づいて英会話':'家具や住人に近づいていたずら';
      this.toast(on?'英会話 ON　村人のそばで「話す」か「学習帳」へ':'英会話 OFF　日本語でのんびり遊ぼう',2.5);
    }
  }
  bindClaws(){
    const toon=this.player.getObjectByName('MeadowCat');
    const find=(a,b)=>toon?.visible?toon.getObjectByName(a):this.player.getObjectByName(b);
    this.claws={left:find('Foot_L','leftFoot'),right:find('Foot_R','rightFoot'),offset:toon?.visible?.094:.082};
  }
  start(player,follow,learning=false){
    this.rescue.reset();
    this.prize.finish(false,true);
    this.guard.exit();this.guard.end();this.guard.patrol=0;this.patrol.reset(14);
    this.nest.estate.endVisit();
    this.endBoat();
    this.endSkiing();
    if(this.viewing)this.windowView(false);
    if(this.piloting)this.helm(false);
    if(this.indoor?.ship)this.bridge.active(false);
    this.setEnglish(learning,true);
    this.startLesson=this.learning?2:0;
    $('arrival').hidden=true;
    this.trail.clear();
    this.fishIcon=document.querySelector('[data-act=prank] span').innerHTML;
    this.player=player;this.actor=player.children[0];this.follow=follow;
    this.bag??=mailbag(this.actor);
    this.indoors(null);
    this.bindClaws();
    for(const f of [this.held,this.caught])if(f)this.detach(f);
    for(const d of this.fallingFish||[])this.detach(d.f);
    this.fallingFish=[];this.held=null;this.rest=0;
    this.divePose=0;this.ignoreLift=false;this.p.reset();this.animals.reset();this.sound.reset();follow.reset();
    this.total=this.salmon=this.bass=0;this.target=null;
    this.sawCloudTop=this.sawSpace=false;
    this.dip=0;this.caught=null;this.avoid=this.branchLook=0;this.glide=0;this.flight=this.hover=this.walk=0;this.wasEdge=false;this.lastUI=-1;
    this.spray.reset();this.wet=0;this.splashTime=0;this.splash.visible=false;this.nest.safe=!!this.nest.data;
    const home=this.nest.destination();
    this.showHome=0;
    if(home)Object.assign(this.p,{x:home.x,z:home.z,y:home.y+.025,heading:Math.PI+(home.yaw||0)});
    if(this.scenic){
      if(home.route)setCourse(home,null);
      this.nest.aboard=true;
      this.helm(true);this.renderUI();
      const touch=matchMedia('(pointer: coarse)').matches;
      this.toast(touch?'移動＋加速でジェット飛行　「席を立つ」で船室へ':
        keyName('KeyW')+'＋'+keyName('ShiftLeft')+' ジェット　'+keyName('Digit1')+' 格納庫　'+keyName('KeyJ')+' 地図　'+keyName('KeyZ')+' 席を立つ',5);
      return;
    }
    if(this.learning){
      const h=homes[0];
      this.p.exitHouse(h);this.p.x=h.x+1.14;this.p.z=h.z+10.61;
      this.p.heading=-Math.atan2(2.22,.91);
      this.nest.safe=false;this.renderUI();
      this.toast('花屋のハナと話そう　「学習帳」から村人名簿を開けます',3);
      return;
    }
    this.renderUI();this.toast(this.market.job?'おつかいの続きは「市場」から':this.market.ripe?'果樹園で'+this.market.ripe.name+'を収穫できるよ':this.mail.job?'配達の続きは「地図・配達」から':home?'おかえり！　巣でひと休みしよう':'ジャンプは2回まで　3回目か長押しで空へ！',4);
  }
  get destination(){
    if(this.scenic)return null;
    // Keep the two jobs independent. Show the route being flown first.
    const h=this.p.guide?.home;
    if(h&&(h===this.market.target||h===this.mail.target||h===this.market.garden||h.trade==='fruit'||h.trade==='fish'))return h;
    return this.market.target||this.mail.target;
  }
  atlasFlying(){
    return !!(this.chartShip?this.nest.estate.dock?.route:this.scenic&&this.p.guide?.survey);
  }
  refreshAtlas(dt){
    const v=this.atlas;
    v.elapsed=(v.elapsed||0)+dt;
    if(v.elapsed<.12&&this.atlasFlying())return;
    v.elapsed=0;
    // Keep the chart fixed during a gesture, including when picking another
    // destination. Only update moving symbols, the route and the distances.
    v.draw(this.atlasFlying(),true);
    v.ranges();
    if(!this.atlasFlying())set('atlasHeading','到着しました');
  }
  syncJapanObjects(){
    if(!japan||japan.scenery.visible===japanObjects)return;
    japan.scenery.visible=japanObjects;
    const dock=this.nest.estate.dock;
    if(dock)dock.recheckScenery=true;
  }
  openMap(){
    if(this.indoor||this.dip)return;
    if(this.yacht.busy)return;
    $('yachtHome').hidden=!!japan;
    set('yachtHome',this.yacht.b?'クルーザーに戻る':'クルーザーで暮らす');
    const select=$('riverStart'),saved=this.p.boat?.yacht?this.nest.moored:this.p.boat||this.nest.moored;
    select.replaceChildren();
    if(saved&&!saved.finished)select.add(new Option(saved.sea?'続きから　海の旅':'続きから　あと '+range(remaining(saved.x)),'resume'));
    for(const [name,x] of stops)select.add(new Option(name+'から　'+range(remaining(x)),String(x)));
    if(!japan)select.add(new Option('中央の海から出航','sea'));
    select.onchange();
    if(document.pointerLockElement){
      document.exitPointerLock();
      $('worldMap').addEventListener('close',()=>{
        if(!document.hidden&&$('overlay').classList.contains('hidden'))this.follow.captureOnStart();
      },{once:true});
    }
    this.follow.stick.reset();
    const spot=villages[this.mail.target?.regionId]||villageAt(this.p.x,this.p.z,120)||
      villages.reduce((a,b)=>distance(a,this.p)<distance(b,this.p)?a:b);
    this.chartShip=!!this.piloting||!!(this.scenic&&this.nest.aboard&&this.p.grounded);
    const simple=this.chartShip||this.scenic;
    $('worldMap').classList.toggle('portMap',simple);
    $('portPanel').hidden=!simple;
    $('navHint').hidden=!simple||!!japan;
    $('jpCourse').hidden=$('jpRole').hidden=true;
    $('jpLayers').hidden=$('jpCredits').hidden=!japan;
    if(japan){
      const tiles=new ChartTiles(this.atlas,$('jpLayers'),$('jpTileStatus'));
      this.atlas.tiles=tiles;
      $('worldMap').addEventListener('close',()=>tiles.close(),{once:true});
    }
    set('atlasHeading',this.atlasFlying()?'自動飛行中':this.chartShip?'飛行船の自動運転':simple?'ミャウルの飛行マップ':'空の旅マップ');
    if(japan&&this.atlasFlying()){
      const origin=this.chartShip?this.nest.estate.dock:this.p;
      this.atlas.frameRoute(origin,this.chartShip?origin.route:origin.guide);
    }else if(!japan&&(this.piloting||this.p.boat?.sea))this.atlas.center(this.p,1);
    else this.atlas.locate(this.p);
    $('worldMap').showModal();
    if(simple)portChart(this);
    else renderAtlas(this,spot);
    $('worldMap').scrollTop=0;
  }
  flyTo(spot){
    this.follow.center();
    this.p.steerTo({...spot,y:spot.waypoint?spot.y:this.world.above(spot.x,spot.z)+25,survey:true});
    $('arrival').hidden=true;
    this.toast(spot.name+'へ　移動操作で解除',2.3);
  }
  exchange(){
    const msg=this.mail.handOver(this.p);
    if(!msg)return;
    this.lastUI=-1;
    if(this.mail.carrying)this.sfx.play('rustle',.24,1.1);
    else this.sfx.mission();
    const help=matchMedia('(pointer:coarse)').matches?'地図':keyName('KeyJ');
    this.toast(msg+(this.mail.carrying?'　'+help+'で案内':''),4);
  }
  changeSeason(){
    if(this.scenic)this.season=(this.season+1)%seasons.length;
    else{this.market.nextSeason();this.season=this.market.season;this.market.grow()}
    const w=seasons[this.season];
    this.p.winter=this.season===3;
    this.world.change(this.season);this.map=chart(w);this.renderUI();
    const ripe=this.market.ripe;
    this.toast(ripe?w.name+'　'+ripe.name+'が実ったよ！ 「市場」→「仕事」で果樹園へ':w.name+'の草原　'+w.wind+'の風',ripe?3:1.75);
  }
  get seaEngine(){return this.yacht?.sailing?this.yacht.b.engine:null}
  toggleMach(){
    const a=this.seaEngine||(this.piloting&&this.nest.estate.dock);
    if(!a||a.hyper)return;
    const locked=!!a.speedLock;
    if(locked)toggleSpeedLock(a);
    a.machLimit=a.machLimit===1?3:1;
    const button=matchMedia('(pointer:coarse)').matches?'加速':keyName('ShiftLeft');
    this.toast((locked?'速度固定を解除　':'')+button+' 長押しでマッハ'+a.machLimit+'まで加速',2);
    this.lastUI=-1;
  }
  switchHyper(){
    const engine=this.seaEngine;
    const a=engine||(this.piloting&&this.nest.estate.dock);
    if(!a)return;
    if(a.hyper&&!hyperActive(a))return;
    this.lastUI=-1;
    if(a.hyper){
      stopHyper(a);
      this.toast(a.route?'減速して通常の自動操縦に戻ります':'超高速巡航を解除　減速します',1.6);
    }else if(engine){
      this.toast(startSeaJet(this.yacht.b)?'ジェット起動　発射音で超高速巡航へ':'前方に岸があります　沖を向いてください',2.4);
    }else if(a.y<hyperAltitude){
      this.toast('超高速巡航は高度30 kmから　'+(a.auto>0?'上昇中です':'「宇宙へ」で自動上昇'),3);
    }else if(startHyper(a)){
      this.toast('ジェット起動　発射音で超高速巡航へ',2.4);
    }else{
      this.toast(a.route?'目的地が近いため通常速度で進みます':'前方に十分な距離がありません　方向を変えてください',2.4);
    }
  }
  cruise(){
    if(this.piloting||this.seaEngine){
      const a=this.seaEngine||this.nest.estate.dock;
      if(!toggleSpeedLock(a)){
        this.toast(a.hyper?'超高速巡航中は速度を固定できません':this.seaEngine?'クルーザーの前進中に速度を固定できます':'離陸して前進中に速度を固定できます',1.7);
        return;
      }
      this.lastUI=-1;
      const again=matchMedia('(pointer:coarse)').matches?'もう一度タップ':keyName('KeyF');
      this.toast(a.speedLock?'速度固定　'+Math.round(a.speedLock*3.6).toLocaleString('ja-JP')+' km/h　'+again+' で解除':'速度固定を解除しました',2);
      return;
    }
    if(this.p.boat){
      const b=this.p.boat;
      if(b.yacht&&!this.yacht.sailing)return;
      if(!b.finished){
        b.boost=!b.boost;b.anchored=false;this.lastUI=-1;
        const again=matchMedia('(pointer:coarse)').matches?'もう一度タップで解除':keyName('KeyF')+' をもう一度押すと解除';
        this.toast(b.boost?'連続加速 ON　'+again:'連続加速 OFF',1.8);
      }
      return;
    }
    if(this.indoor||this.p.skis)return;
    this.p.guide=null;this.p.cruise=!this.p.cruise;
    this.toast(this.p.cruise?'自動前進　左右で旋回':'自動前進を解除',1.4);
  }
  landHere(){
    const a=this.nest.estate.dock;
    if(!this.piloting||!a)return;
    if(a.port){this.toast('着陸済みです　上昇で離陸できます',1.8);return}
    if(a.departing)a.departing=false;
    this.landShip(a.route?.field?null:fieldLanding(this.world,a.x,a.z,a.yaw,'現在地',a.craft));
  }
  landShip(port){
    const a=this.nest.estate.dock;
    if(!this.piloting&&!(this.nest.aboard&&this.p.grounded))return;
    if(this.yacht?.linked&&port&&!port.waypoint){
      const site=port.field?port:fieldLanding(this.world,port.x,port.z,port.yaw??a.yaw,port.name,a.craft);
      port=carrierLanding(this.world,site);
    }
    if(!setCourse(a,port))return;
    this.sfx.flightPA(port);
    // A held key or thumb on the stick when selecting the destination
    // must not instantly override that command. Re-arm on release.
    this.awaitNeutral=!!port;
    this.lastUI=-1;$('arrival').hidden=true;
    this.toast(port?.seaBerth?'連結したまま着水します':port?.field?'着陸します　地面に合わせて脚を伸ばします':port?port.name+(port.waypoint?'の上空へ自動運転':'へ　着陸まで自動操縦'):'自動運転を中止しました',2.3);
  }
  arrived(title,detail,spoken=false){
    const el=$('arrival');
    el.querySelector('b').textContent=title;
    el.querySelector('small').textContent=detail;
    el.hidden=false;this.noticeTime=6;
    if(!spoken)this.sfx.play('ring',.5,1);
  }
  shipArrival(spot){
    const a=this.nest.estate.dock;
    if(!spot||a.route)return;
    if(spot.pickup){
      if(this.p.guide?.ship&&a.hold)this.toast('飛行船が到着！　デッキに降りるよ',2.4);
      return;
    }
    if(a.port===spot){
      this.arrived(spot.seaBerth?'着水しました':spot.field?'着陸しました':spot.name+'に到着',spot.seaBerth?'下のクルーザーで連結を解除できます':spot.field?'４本の脚で船を水平に支えています':'飛行船が着陸しました',this.sfx.arrivalPA(spot));
    }else if(a.hold){
      this.arrived(spot.name+'の上空に到着',this.piloting?'空中で停留中　操縦すると出発します':'飛行船が空中で停留しています',this.sfx.arrivalPA(spot));
    }
    this.lastUI=-1;
  }
  skyTrip(held){
    if(this.indoor||this.dip)return;
    this.endBoat();
    this.endSkiing();
    if(this.piloting){
      const a=this.nest.estate.dock;
      if(a.route){this.landShip(null);return}
      stopHyper(a);
      a.auto=a.auto?0:a.y>=MAX_ALT-.5?-1:1;
      this.lastUI=-1;
      this.toast(a.auto>0?'高度100 kmへ自動上昇':a.auto<0?'地上近くの安全高度まで下降':'自動昇降を止めました',2.2);
      return;
    }
    const p=this.p;
    this.follow.stick.reset();
    this.ignoreLift=held;
    p.toggleSkyTrip();
    if(p.diving)this.sfx.dive();
    this.toast(p.autoClimb?'高度100 kmへ　もう一度押すと停止':p.diving?'地上へ　地面の手前で自動停止':'今の高さでひと休み',2.2);
    this.lastUI=-1;
  }
  river(){
    if(japan)return;
    if(this.indoor||this.piloting)return;
    const p=this.p;
    if(p.guide&&!p.guide.nest&&!p.guide.home&&!p.guide.survey){p.guide=null;return}
    this.follow.center();
    p.steerTo(closestShoal(p,this.animals.fish));
    this.toast('川へ向かっています　移動操作で解除',2.6);
  }
  openFleet(){
    if(this.indoor&&!this.indoor.ship||this.viewing||this.dip)return;
    if(!this.market.estate.plot){this.toast(keyName('KeyN')+' で巣を作り、「土地・増築」で土地を買おう',2.5);return}
    this.nest.open(this,true);
  }
  openNest(){
    if(this.piloting||this.scenic&&!this.indoor){this.cycleWeather();return}
    if(this.indoor?.nest){this.windowView(!this.viewing);return}
    if(this.indoor){this.toast('外に出てから巣を選んでね',1.42);return}
    this.nest.open(this);
  }
  atNest(){
    const {p,nest,indoor}=this,d=nest.destination();
    if(d?.ship&&nest.aboard&&p.grounded&&!p.guide&&!indoor)return true;
    return !!d&&!indoor&&!p.guide&&p.grounded&&Math.abs(p.y-d.y)<.35&&Math.hypot(p.x-d.x,p.z-d.z)<.45;
  }
  pierAt(x,z){
    const b=this.nest.moored;
    if(b&&Math.abs(b.x-x)<4&&Math.abs(b.z-z)<4){
      const dx=x-b.x,dz=z-b.z,s=Math.sin(b.heading),c=Math.cos(b.heading);
      if(Math.abs(dx*c+dz*s)<1.01&&Math.abs(dx*s-dz*c-.63)<1.97)return WATER_Y+.45;
    }
    return Math.max(pierFloor(x,z),this.yacht.floor(x,z));
  }
  byBoat(){
    if(japan)return false;
    const p=this.p,b=this.nest.moored;
    return !this.indoor&&!this.piloting&&!this.nest.aboard&&!this.dip&&!p.skis&&!p.perch&&
      (this.yacht.nearby||canLaunch(p)||p.y<5&&openSea(p.x,p.z)||b&&!b.finished&&p.y<5&&distance(p,b)<6);
  }
  saveBoat(b){
    if(b.yacht){this.yacht.save();return}
    this.savedBoatX=b.x;this.savedBoatZ=b.z;
    const data=b.sea?{sea:true,x:b.x,z:b.z,heading:b.heading,trip:b.trip}:{x:b.x,offset:b.offset,upstream:b.upstream};
    try{localStorage.setItem(this.boatKey,JSON.stringify(data))}catch{}
  }
  turnBoat(){
    const b=this.p.boat;
    if(b?.yacht)return this.toggleMach();
    if(!b)return;
    if(b.sea){
      b.express=!b.express;this.lastUI=-1;
      this.toast(b.express?'高速航行　加速すると沖を一気に進めます':'通常航行　岸辺でのんびり進めます',2.4);
      return;
    }
    if(!turnBoat(b)){this.toast('桟橋から少し離れてから向きを変えよう',1.8);return}
    this.saveBoat(b);this.lastUI=-1;
    this.toast(b.upstream?'船首を上流へ　バックで流れに乗れるよ':'船首を下流へ　前に漕いで加速しよう',2);
  }
  stopForDock(a){
    stopHyper(a);setCourse(a,null);
  }
  landOnUpper(a){
    this.endBoat();this.ontoDeck(a);
    this.p.heading=Math.PI+a.yaw;
    this.p.touchDown(a.y+.025,false);
    this.nest.aboard=this.nest.safe=true;
    this.follow.center();this.follow.snap=true;
    this.toast('飛行船のデッキ　'+keyName('KeyZ')+' で操縦席へ',2.6);
  }
  endBoat(fly=false){
    const p=this.p,b=p.boat;
    if(!b)return;
    if(b.yacht){
      this.guard.exit();if(this.yacht.solo)this.guard.end();
      this.yacht.ride=null;this.yacht.mode('helm');this.yacht.save();
      p.boat=null;p.jump.reset();p.groundSpeed=p.speed=p.turn=p.rise=0;
      Object.assign(p,onCruiser(b,0,2.26,8.52));
      p.touchDown(p.y,false);
      if(fly){p.floating=p.grounded=false;p.y+=.54;p.jump.flying=true;p.rise=5.6}
      this.follow.center();this.follow.snap=true;this.yacht.draw();
      $('skyUI').classList.remove('boating','sailing','yachting');this.skiControls(false);
      $('couple').hidden=$('seaLift').hidden=true;
      return;
    }
    disembark(p,fly);
    if(b.finished){
      $('arrival').hidden=true;
      this.follow.center();this.follow.snap=true;
    }
    this.nest.moored=b;this.saveBoat(b);
    this.boatRig.update(p,b);
    $('skyUI').classList.remove('boating','sailing');this.skiControls(false);
    this.lastUI=-1;
  }
  toggleBoat(start=null){
    if(japan)return;
    const p=this.p,b=p.boat;
    if(!start&&b?.yacht){this.yacht.toggle();return}
    if(!start&&!b&&this.yacht.nearby)start=this.yacht.b;
    if(!start&&b){
      if(b.gap<7){this.toast('橋の下を抜けてから降りよう',1.8);return}
      this.endBoat();this.sfx.play(b.finished?'pop':'splash',.34,1);
      this.toast(b.finished?'下流の桟橋に降りたよ':'ここに停泊したよ　地図の「続きから」で再開できます',2.6);
      return;
    }
    if(!start&&!this.byBoat()){
      this.toast('海面や川辺で乗れるよ。地図で海を選んでも出航できます',2);return;
    }
    if(this.piloting)this.helm(false);
    if(this.indoor)this.leave();
    if(b)this.endBoat();
    if(start?.yacht&&!this.yacht.linked)this.guard.end();
    this.endSkiing();this.nest.aboard=this.nest.safe=false;
    const old=this.nest.moored;
    const boat=start||(old&&!old.finished&&distance(p,old)<6?old:seaBoat(p.x,p.z,p.heading)||boatState(p.x,p.z-channel(p.x)));
    if(!boat.yacht)this.nest.moored=null;
    board(p,boat);
    if(boat.yacht)this.yacht.board(boat);else this.saveBoat(boat);
    this.boatRig.update(p,this.nest.moored);
    this.follow.center();this.follow.snap=true;this.follow.stick.reset();
    this.flight=this.hover=this.avoid=this.showHome=this.rest=this.divePose=this.wet=this.branchLook=0;
    this.lastUI=-1;this.target=this.interaction=null;$('arrival').hidden=true;
    $('skyUI').classList.toggle('yachting',!!boat.yacht);
    $('skyUI').classList.add('boating');$('skyUI').classList.toggle('sailing',!!boat.sea);
    const down=$('down');down.querySelector('small').textContent='停泊';down.ariaLabel='停泊';
    showControls(true);
    if(boat.yacht){this.toast('海の家　'+keyName('Digit4')+' で船内へ　'+keyName('KeyG')+' で上下連結',3);return}
    this.toast(matchMedia('(pointer:coarse)').matches?'「加速」は長押し　「連続加速」はタップで切り替え　下に引くとバック':
      keyName('ShiftLeft')+' を押している間だけ加速　'+keyName('KeyF')+' で連続加速を切り替え',4);
  }
  skiLocation(){
    const p=this.p,a=this.nest.estate.dock;
    if(this.dip||p.guide||p.diving||p.autoClimb)return '';
    if(this.piloting||this.indoor||this.nest.aboard){
      return !japan&&a?.port&&distance(a,summit)<20&&(!this.indoor||this.indoor.ship)?'summit':'';
    }
    if(onSnow(p))return 'snow';
    return !japan&&!p.grounded&&distance(p,summit)<35&&Math.abs(p.y-summit.height)<31?'summit':'';
  }
  endSkiing(){
    if(!this.p.skis)return;
    takeOffSkis(this.p);
    this.gear.update(this.p);
    this.lastUI=-1;
    this.skiControls(false);
  }
  skiControls(active){
    this.sfx.stopSkis();
    const down=$('down'),name=active?'ブレーキ':'下降';
    down.querySelector('small').textContent=name;down.ariaLabel=name;
    $('skyUI').classList.toggle('skiing',active);
    showControls(true);
  }
  toggleSkis(restart=false){
    const p=this.p;
    if(p.skis&&!restart){
      this.endSkiing();this.toast('板を外したよ　長押しで空へ',1.7);return;
    }
    const spot=restart?'summit':this.skiLocation();
    if(!spot){this.toast('雪の積もった地面に着地してから板を履こう',2);return}
    if(spot==='summit'){
      this.endBoat();
      if(this.piloting)this.helm(false);
      if(this.indoor)this.leave();
      this.nest.aboard=false;
      // Stay clear of the hull even when it has landed on the summit.
      const x=summit.x,z=summit.z+55;
      Object.assign(p,{x,z,y:this.world.groundAt(x,z)+.025,grounded:true,floating:false});
      p.clearPerch();
    }
    if(!putOnSkis(p))return;
    this.gear??=new SkiRig(this.world.scene);
    this.gear.update(p,[],this.follow.firstPerson);this.skiControls(true);
    this.follow.center();this.follow.snap=true;this.follow.stick.reset();
    this.flight=this.hover=this.avoid=this.showHome=this.rest=this.divePose=0;
    this.lastUI=-1;$('arrival').hidden=true;
    const hint=matchMedia('(pointer:coarse)').matches?'スティックで前進・ターン　↓ でブレーキ':
      keyName('KeyW')+' で滑り出す　'+keyName('KeyA')+'・'+keyName('KeyD')+' でターン　'+keyName('KeyC')+' でブレーキ';
    this.toast(hint,4);
  }
  toggleBarrier(){
    const {barrier,dock}=this.nest.estate;
    if(this.piloting||this.indoor||!protectedByShip(dock,this.p))return;
    barrier.pass=!barrier.pass;
    this.sfx.play('pop',.46,1);
    this.toast(barrier.pass?'お守りを準備したよ　そのまま飛んでバリアを通り抜けよう':'お守りをしまったよ',2.5);
    this.lastUI=-1;
  }
  canLoopTo(q){
    const {dock}=this.nest.estate;
    return !protectedByShip(dock,this.p)||protectedByShip(dock,q);
  }
  toggleReturn(){
    if(this.yacht?.onUpper||this.p.boat?.yacht&&this.yacht.linked){this.yacht.lift();return}
    if(this.piloting){this.helm(false);return}
    if(this.p.guide?.nest){
      const meeting=this.p.guide.meet;
      this.p.guide=null;this.lastUI=-1;
      this.toast(meeting?'お迎えを中止したよ':'帰還を中止したよ',1.35);return;
    }
    if(!this.nest.data){this.toast('まずは「巣を作る」で巣を作ろう',2);return}
    if(this.atNest()){this.toast('もう巣にいるよ',1.25);return}
    if(this.indoor)this.leave();
    this.returnHome(undefined,true);
  }
  returnHome(sky,pickup=false){
    const d=this.nest.destination(sky);
    if(!d)return;
    const meet=pickup&&d.ship?callShip(this.nest.estate.dock,this.p,this.world):null;
    this.p.steerTo({x:d.x,y:d.y,z:d.z,nest:true,ship:!!d.ship,yaw:d.yaw||0,meet});
    this.follow.center();this.lastUI=-1;
    this.toast((meet?'飛行船が迎えに来るよ！　合流地点へ':d.ship?'飛行船へ':'地上の巣へ')+'　移動操作で中止',2.6);
  }
  deposit(){
    if(!this.held||!this.nest.close(this.p))return;
    const f=this.held;this.held=null;this.detach(f);this.nest.receive(f.type);
    this.sfx.mission();this.toast(this.scenic?'魚を巣にしまったよ！':'魚を巣にしまったよ！　「巣」でひと休み',2.35);
  }
  nearHost(){
    const a=this.indoor?this.room.action:this.interaction;
    return a?.kind==='boo'?a.h:a?.kind==='greet'?a.relative.member:null;
  }
  visitHost(h){
    if(this.piloting)this.helm(false);
    if(this.dip)return;
    if(this.indoor)this.leave();
    if(h.local){
      const {x,z}=meetingSpot(h),y=(h.floor??this.world.groundAt(x,z))+.96;
      this.flyTo({x,z,y,name:hostName(h),waypoint:true,local:h});
      return;
    }
    this.follow.center();
    this.p.steerTo(visitRoute(h));
    this.toast((h===this.market.garden?h.name:hostName(h)+'の庭')+'へ　移動操作で解除',2.6);
  }
  house(){
    if(this.piloting){this.helm(false);return}
    if(this.indoor){this.leave();return}
    const p=this.p;
    if(p.guide?.home){p.guide=null;return}
    const v=this.interaction;
    if(v?.kind==='door'||v?.kind==='chimney'){this.enter(v);return}
    const dist=h=>Math.hypot(p.x-h.x,p.z-h.z);
    const h=homes.reduce((a,b)=>dist(a)<dist(b)?a:b);
    this.follow.center();p.steerTo({x:h.x-2.7,z:h.z-.65,home:h});
    this.toast(hostName(h)+'の煙突へ　移動操作で解除',2.52);
  }
  indoors(value){
    if(!value)this.guard.exit();
    if(!value){this.room.stop();this.room=this.village.room}
    document.body.classList.toggle('nestInside',!!value?.nest);
    document.body.classList.toggle('shipInside',!!value?.ship);
    this.indoor=value;this.deckBoom=null;
    this.scene=value&&!value.ship?this.room.scene:this.world.scene;
    (value?this.room.scene:this.world.scene).add(this.player);this.follow.reset();this.interaction=this.target=null;
    document.body.classList.toggle('indoors',!!value);
    this.lastUI=-1;
    showControls(true);
    if(value){
      this.follow.onFoot=true;this.follow.showHome();
      $('tip').textContent=this.learning?'住人の近くで '+inputName('KeyE')+' で英会話　'+keyName('KeyH')+' 外へ':'家具や住人に近づいて '+inputName('KeyE')+' でいたずら　'+keyName('KeyH')+' 外へ';
      this.sound.reset();
    }
  }
  travel(h){
    if(this.scenic)return;
    if(this.piloting)this.helm(false);
    if(!this.english.book.enabled.travel||!this.english.book.visited.has(h.i)||this.dip)return;
    if(this.indoor)this.leave();
    this.endBoat();
    this.p.exitHouse(h);this.p.waterImpact=0;
    this.spray.reset();this.splashTime=0;this.splash.visible=false;
    this.flight=this.hover=this.avoid=this.wet=this.branchLook=this.glide=0;
    this.interaction=this.target=null;this.nest.safe=false;
    this.trail.clear();this.follow.reset();this.follow.snap=true;
    this.lastUI=-1;this.toast('風の道　'+h.name+'に着いたよ',2);
  }
  enterNest(fromWheel=false){
    const p=this.p;
    if(this.indoor||(!fromWheel&&!this.nest.close(p))||this.dip)return;
    this.endBoat();this.endSkiing();
    const ship=fromWheel||!!this.nest.nearest(p).ship;
    this.nest.aboard=ship;
    $('helm').hidden=!ship;
    $('viewWindow').firstElementChild.textContent=ship?'窓の外を見る':'外を眺める';
    p.pullUp();p.clearPerch();p.jump.reset();p.cruise=p.autoClimb=false;p.guide=null;
    this.showHome=0;this.trail.clear();
    const roomKey=ship?'shipRoom':'nestRoom';
    this.room=this[roomKey]??=new NestRoom(this,ship);
    this.room.enter(ship,fromWheel);
    this.indoors({nest:true,ship,name:this.nest.title+(ship?'の船室':'')});
    if(ship){
      this.bridge??=new Cockpit(this.nest.estate.ship);
      this.bridge.active(true);
      this.follow.yaw=fromWheel?Math.PI:0;
      $('tip').textContent=inputName('KeyE')+' 調べる・操縦　'+keyName('KeyN')+' 窓　'+keyName('KeyH')+' デッキへ';
      if(!fromWheel)this.sfx.play('doorOpen',.47,1.05);
      this.toast(fromWheel?'操縦席を離れました　階段の下が船室です':'青いじゅうたんの先が操縦席です',2.2);
      return;
    }
    this.sfx.play('doorOpen',.47,.98);
    $('tip').textContent=inputName('KeyE')+' 食卓・寝床・かご・お風呂・トイレ　'+keyName('KeyN')+' 外の景色　'+keyName('KeyH')+' 外へ';
    this.toast('ただいま！　ミャウルの巣',2.3);
  }
  cycleWeather(){
    this.nest.mode=(this.nest.mode+1)%weatherNames.length;this.lastUI=-1;
    const high=this.p.y>=lowCloudTop&&this.nest.mode>=2;
    this.toast('天気　'+weatherNames[this.nest.mode]+(high?'　雲の下まで降りると体験できます':''),2);
  }
  // Attach the actual selected character in local coordinates. It shares
  // the hull's motion (including banking) without a second world-space chase.
  mountPilot(parent,x=0,y=2.07,z=helmZ-.18){
    parent.add(this.player);
    this.player.position.set(x,y,z);this.player.rotation.set(0,0,0);
    this.actor.visible=true;this.actor.scale.setScalar(1);
    this.actor.position.set(0,0,0);this.actor.rotation.set(0,0,0);
    this.bag.visible=false;
  }
  posePilot(animate,turn,seated=true){
    animate({time:this.p.time,phase:0,stride:0,flight:0,glide:0,flap:0,land:0,
      action:0,bank:0,dive:0,menu:false,look:-turn*.25,seated,pilot:true});
  }
  shipView(inside){
    const ship=this.nest.estate.ship;
    this.bridge??=new Cockpit(ship);
    this.sightView=null;
    this.inCockpit=inside;this.leverInput=0;
    ship.root.visible=true;
    this.bridge.active(inside);
    this.player.visible=!this.piloting||!inside;
    document.body.classList.toggle('cockpit',inside);
    const f=this.follow;
    f.airship=this.piloting;f.cockpit=inside;f.reset();
    if(this.piloting){
      const label=inside?'外観':'操縦席';
      set('cameraMode',label+' '+keyName('KeyV'));
      $('cameraMode').title=label+'に切り替える';
      $('cameraMode').ariaLabel=$('cameraMode').title;
    }else f.drawLabel();
  }
  ontoDeck(a){
    // Stand close to the open rail, looking out across the landscape.
    const out=a.port&&!a.port.field?6.24:5.1;
    Object.assign(this.p,{x:a.x+out*Math.sin(a.yaw),z:a.z-out*Math.cos(a.yaw),heading:a.yaw});
  }
  helm(active){
    const a=this.nest.estate.dock,p=this.p;
    if(this.p.boat?.yacht)return;
    if(!a||!!this.piloting===active||active&&!(this.indoor?.ship||this.nest.aboard))return;
    if(this.indoor?.ship){
      if(this.viewing)this.windowView(false);
      this.indoors(null);
    }
    this.piloting=active;this.showHome=0;
    if(active)this.mountPilot(this.nest.estate.ship.bridge.frame);
    else {this.world.scene.add(this.player);stopHyper(a)}
    a.auto=0;
    if(active&&!this.market.estate.sky)this.market.changeHome('sky',true);
    this.shipView(active);
    $('openAtlas').querySelector('span').firstChild.nodeValue=active?'航行マップ ':this.scenic?'飛行マップ ':'地図・配達 ';
    $('openAtlas').ariaLabel=active?'飛行船の目的地を選ぶ':this.scenic?'飛行マップを開く':'全体地図と空の配達を開く';
    this.nest.estate.saveShip();
    p.pullUp();p.clearPerch();p.jump.reset();
    Object.assign(p,{x:a.x,y:a.y+.025,z:a.z,heading:Math.PI+a.yaw,grounded:true,
      guide:null,cruise:false,autoClimb:false,rise:0,turn:0,speed:0,groundSpeed:0,floating:false});
    document.body.classList.toggle('piloting',active);
    showControls(true);
    this.lastUI=-1;
    if(!active){
      this.enterNest(true);
      return;
    }
    this.toast(a.port?'上昇で離陸　地図から次の着陸場も選べます':
      a.route?a.route.name+'へ自動航行中':a.hold?'飛行船は空中で停留中です':'コックピット　窓の外を見渡そう',2.5);
  }
  manualOverride(a,steer){
    const moving=Math.hypot(steer.forward,steer.turn)>.15;
    if(!moving&&!steer.up)this.awaitNeutral=false;
    if(!a.route||this.awaitNeutral)return false;
    return moving||!chartFlight(a)&&(steer.up>0||steer.up<0&&!!a.route.waypoint);
  }
  steer(dt,ctrl){
    const {p,follow}=this,{key,joy,jumpHeld,descend,dashHeld,camera}=ctrl;
    // A quick tap can start and finish between frames on a phone.
    const launch=!!this.nest.estate.dock.port&&!!ctrl.jumpPressed;
    const pressed=(a,b)=>Number(key.has(a)||key.has(b));
    const steer={forward:clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-joy.y,-1,1),
      turn:clamp(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x,-1,1),
      up:this.leverInput||Number(jumpHeld||launch)-Number(descend||key.has('KeyC')),fast:dashHeld||key.has('ShiftLeft')||key.has('ShiftRight')};
    p.time+=dt;
    const season=seasons[this.season],a=this.nest.estate.dock,oldY=a.y;
    if(steer.up)a.auto=0;
    if(this.manualOverride(a,steer))this.landShip(null);
    const route=a.route,climbing=a.auto>0,hyper=a.hyper,log=a.logDistance||0,boosting=!!a.sonic;
    this.sail(dt,season,steer);
    p.distance+=Math.hypot(a.logDistance-log,a.y-oldY);
    this.shipArrival(route);
    if(!this.piloting)return;
    if(!this.inCockpit)this.posePilot(ctrl.animate,steer.turn);
    if(climbing&&!a.auto)this.toast('高度100 km　宇宙の入口に到着！',3);
    else if(hyper!==a.hyper&&a.hyper==='edge')this.toast('マップの端が近いため自動で減速します',2);
    else if(hyper!==a.hyper&&a.hyper==='approach')this.toast('目的地が近づきました　減速します',2);
    else if(!boosting&&a.sonic&&a.route&&a.cruiseY!=null&&!steer.up)
      this.toast('設定高度 '+Math.round(a.cruiseY).toLocaleString('ja-JP')+' m　自動運転で加速',2);
    else if(oldY<hyperAltitude&&a.y>=hyperAltitude)this.toast(matchMedia('(pointer:coarse)').matches?'地図の下のスイッチで超高速巡航':keyName('Digit6')+' キーで超高速巡航 ON / OFF',3);
    this.nest.tick(p,season,dt,this.light.mode===2,this.sfx,this.follow.viewYaw);
    this.village.tick(p,dt,season,this.destination);const gust=this.world.tick(dt,p);
    // Starting at the wheel skips the first on-foot update. Bird positions
    // must exist and keep moving before the spatial audio mix is evaluated.
    this.animals.tick(p,dt,true);
    this.sound.tick(p,gust,this.nest,this.animals.kites,follow.yaw);
    this.shadow.visible=false;
    const yaw=Math.PI+a.yaw;
    if(follow.snap){follow.yaw=-yaw;follow.snap=false}
    else if(this.inCockpit)follow.yaw-=a.yaw-this.lastBow;
    this.lastBow=a.yaw;
    follow.track(-yaw,dt,true,4.8);
    if(this.inCockpit){
      // The pilot has a separate layer of rain beyond the windscreen.
      // Keep the outdoor particles out of the space between eye and wheel.
      this.nest.rain.visible=false;
      // Preserve a continuous orbit through the stern, even across ±π.
      follow.pitch=clamp(follow.pitch,-1.60,1.49);
      // A stationary bow view keeps the console out of the landmark tour.
      // Steering, resuming a route or changing seats restores the usual view.
      if(this.sightView&&(a.route||a.auto||a.hyper||a.speed>.2||steer.up||Math.hypot(steer.forward,steer.turn)>.1)){
        this.sightView=null;follow.reset();
      }
      if(this.sightView){
        const q=this.sightView;
        if(q.eye)camera.position.copy(q.eye);
        else camera.position.set(a.x-26*Math.sin(a.yaw),a.y+6,a.z+26*Math.cos(a.yaw));
        const target=q.base+(!japanObjects?0:q.id===307?27:q.id===308?32:q.id===227?109:q.aim);
        const pitch=Math.atan2(camera.position.y-target,distance(camera.position,q));
        camera.rotation.set(-clamp(pitch+follow.viewPitch,-1.55,1.55),follow.viewYaw,0,'YXZ');
        camera.near=.19;camera.far=2200;camera.fov=camera.aspect<.86?79:55;camera.updateProjectionMatrix();
        this.bridge.facingMonitor=false;
      }else this.bridge.view(camera,a,p.time,dt,follow,steer,this.nest,season,this.light.mode);
    }else{
      // Ease out to show the landing circle, then face the open gangway.
      const site=a.port||(!route?.waypoint&&route);
      const near=site?1-T.MathUtils.smoothstep(Math.hypot(distance(a,site),a.y-site.y),16,105):0;
      this.berthView=mix(this.berthView||0,near,1-Math.exp(-dt*2.8));
      const framing=this.berthView,azimuth=follow.viewYaw-.89*framing;
      const center=this.yacht.linked?-1:a.craft==='owl'?3.9:a.craft==='rotor'?1.25:a.craft==='crystal'?-.35:7;
      const wide=a.craft==='balloon'||a.craft==='owl';
      const r=Math.max(this.yacht.linked?53:0,camera.aspect<.85?54:a.craft==='balloon'?43:wide?38:32,(wide?35:29)/Math.max(.32,camera.aspect))+framing*11,h=clamp(.38+follow.pitch+.08*framing,-.54,1.34);
      const x=p.x-4.5*Math.sin(a.yaw),z=p.z+4.5*Math.cos(a.yaw);
      this.jetFov=mix(this.jetFov||0,clamp((a.speed-44)/145,0,1)*6,1-Math.exp(-dt*2.5));
      camera.fov=(camera.aspect<.85?69:56)+this.jetFov;camera.near=.25;camera.far=2200;
      const cx=x+r*Math.sin(azimuth)*Math.cos(h),cz=z+r*Math.cos(azimuth)*Math.cos(h);
      camera.position.set(cx,Math.max(this.world.groundAt(cx,cz)+2,p.y+center+r*Math.sin(h)),cz);
      this.lookAhead=mix(this.lookAhead??0,follow.manual?0:6,1-Math.exp(-dt*4));
      const ahead=this.lookAhead*(1-framing);
      camera.lookAt(x-ahead*Math.sin(a.yaw),p.y+mix(center,Math.min(3,center),framing),z+ahead*Math.cos(a.yaw)-framing*2);camera.updateProjectionMatrix();
    }
    const sky=skyView(p.y);
    this.light.tick(dt,p,sky);
    if(this.inCockpit&&ctrl.renderer)this.bridge.renderRear(ctrl.renderer,this,sky);
    this.world.drawView(camera,p);
    this.upperSky(camera,p,sky,this.light.mode);
    if(p.time-this.lastUI>.09){this.renderUI();this.lastUI=p.time}
  }
  windowView(value){
    if(this.room?.lower||this.room?.liftRide)return;
    this.guard?.exit();
    if(!this.indoor?.nest)return;
    this.viewing=value;
    if(this.indoor.ship){
      const r=this.room,f=this.follow;
      if(value){
        r.previousLook={yaw:f.yaw,pitch:f.pitch,manual:f.manual};
        r.lookout=r.windowSeat();
        f.reset();f.yaw=r.lookout[3];f.pitch=.12;
      }else{
        f.reset();Object.assign(f,r.previousLook);f.snap=false;
        r.lookout=null;
      }
      f.onFoot=true;f.showHome();
      this.player.visible=!value;
      document.body.classList.toggle('watching',value);
      $('viewWindow').firstElementChild.textContent=value?'室内に戻る':'窓の外を見る';
      return;
    }
    this.follow.reset();
    this.follow.onFoot=true;this.follow.showHome();
    this.scene=value?this.world.scene:this.room.scene;
    this.nest.home.visible=!value;
    document.body.classList.toggle('watching',value);
    $('viewWindow').firstElementChild.textContent=value?'室内に戻る':'外を眺める';
    if(value){
      this.follow.yaw=-.29;this.follow.pitch=0;
      this.toast('ドラッグや移動操作で見渡す　時間帯も変えられます',2.35);
    }
  }
  walkShip(dt,ctrl){
    const {key,joy,camera,follow,renderer}=ctrl;
    const {room,p,nest,bridge,world}=this;
    const season=seasons[this.season],a=nest.estate.dock;
    nest.tick(p,season,dt,this.light.mode===2,this.sfx,follow.viewYaw-Math.PI-a.yaw,true);
    nest.rain.visible=false;
    this.shadow.visible=false;
    this.village.tick(p,dt,season,this.destination);
    world.tick(dt,p);
    this.animals.tick(p,dt,true);
    if(this.guard.seated)this.guard.camera(camera,key,joy,dt);
    else if(this.viewing){
      const [x,y,z]=room.lookout;
      const held=(k,b)=>Number(key.has(k)||key.has(b));
      follow.yaw-=dt*(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+joy.x);
      follow.pitch=clamp(follow.pitch+dt*(held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+joy.y),-1.28,1.27);
      camera.position.set(x,y,z);
      camera.rotation.set(-follow.pitch,follow.viewYaw,0,'YXZ');
      camera.fov=camera.aspect<.86?85:67;
      room.aboardCamera(camera);
    }else room.tick(dt,p.time,{...ctrl,holding:!!this.held});
    const sky=skyView(p.y);
    this.light.tick(dt,p,sky);
    if(!room.lower&&!this.guard.seated){
      bridge.updateWindow(camera,p.time,nest,a,season);
      if(renderer)bridge.renderRear(renderer,this,sky);
    }
    world.drawView(camera,p);this.upperSky(camera,p,sky,this.light.mode);
  }
  lookOutside(dt,{key,joy,camera,follow}){
    const p=this.p,a=this.nest.destination(false);
    const held=(k,b)=>Number(key.has(k)||key.has(b));
    follow.yaw-=dt*(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+joy.x);
    follow.pitch=clamp(follow.pitch+dt*(held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+joy.y),-1.28,1.27);
    camera.position.set(a.x,a.y+(this.market.estate.level===2?5.3:2.35),a.z);
    camera.near=.13;camera.far=2200;camera.fov=camera.aspect<.92?78:63;
    camera.rotation.set(-follow.pitch,follow.viewYaw,0,'YXZ');
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    this.nest.tick(p,seasons[this.season],dt,this.light.mode===2,this.sfx,this.follow.viewYaw);
    this.village.tick(p,dt,seasons[this.season],this.destination);
    this.world.tick(dt,p);this.world.drawView(camera,p);
    const sky=skyView(p.y);
    this.upperSky(camera,p,sky,this.light.mode);this.light.tick(dt,p,sky);
  }
  enter(v){
    if(this.dip)return;
    this.endBoat();
    this.english?.book.visit(v.h.i);this.trail.clear();
    this.p.pullUp();this.p.jump.reset();this.p.guide=null;this.p.cruise=this.p.autoClimb=false;
    const hut=this.village.huts[v.h.i];
    this.village.activate(hut,true,this.p.time);
    this.room.start(v.h,v.kind==='chimney',hut);
    this.nest.estate.visit(this.room);
    this.indoors(v.h);this.sfx.play(v.kind==='chimney'?'rush':'doorOpen',.43,.98);
    this.toast(hostName(v.h)+'の家　'+(v.kind==='chimney'?'煙突から入ったよ！':'おじゃまします！'),2.06);
  }
  leave(){
    const h=this.indoor;
    if(!h)return;
    if(h.nest){
      if(this.viewing)this.windowView(false);
      const a=this.nest.destination(h.ship);
      this.p.clearPerch();this.p.jump.reset();
      Object.assign(this.p,{x:a.x,z:a.z,y:a.y+.025,grounded:true,heading:Math.PI,
        rise:0,speed:0,groundSpeed:0,turn:0,floating:false});
      if(h.ship){this.bridge.active(false);this.ontoDeck(a)}
    }else{
      this.nest.estate.endVisit();
      this.p.exitHouse(h);
    }
    this.sfx.play('doorClose',.34,1.01);
    this.flight=this.hover=this.avoid=this.branchLook=0;this.indoors(null);
    this.toast('外に出たよ　長押しで空へ',1.6);
  }
  detach(f){
    f.o.visible=false;this.world.scene.add(f.o);f.cool=17;
    f.o.scale.copy(f.baseScale);f.o.rotation.set(0,0,0);
    f.mode=f.site=null;
  }
  onPlanks(){
    return canPlaceOnDeck(this.nest.estate?.dock,this.p);
  }
  placeDeckFish(f,ship,local){
    f.site={ship,local,time:this.p.time};f.mode='ground';f.cool=0;
    syncDeckFish(f);
    f.o.scale.copy(f.baseScale);f.o.position.set(f.x,f.y,f.z);f.o.rotation.set(0,f.yaw,1.46);
    this.lastUI=-1;
    if(this.piloting||this.indoor)return;
    if(Math.hypot(this.p.x-f.x,this.p.y-f.y,this.p.z-f.z)<45)this.sfx.play('rustle',.23,1.12);
    this.toast('甲板に魚を置いたよ',1.45);
  }
  release(){
    const f=this.held;
    if(!f||this.dip)return;
    if(this.indoor){this.toast('魚は外で放せるよ',1.48);return}
    if(this.piloting){this.toast('甲板に出ると魚を置けるよ',1.48);return}
    this.held=null;this.target=null;
    this.world.scene.attach(f.o);
    const p=this.p,{x,z}=f.o.position,y=p.floating?WATER_Y+.04:f.o.position.y;
    const ship=this.nest.estate?.dock,local=deckSpot(ship,p);
    if(local)return this.placeDeckFish(f,ship,local);
    // Land beside the silhouette in the chase camera. On a slope or by a
    // wall, try the other side before falling straight down.
    let tx=x,tz=z;
    const river=bank(x,z)<0,s=Math.sin(p.heading),c=Math.cos(p.heading);
    const forward=river?.48:.92;
    for(const side of river?[0]:[1.48,-1.48,0]){
      const a=clamp(x+s*forward+c*side,-HALF_X,HALF_X);
      const b=clamp(z-c*forward+s*side,-HALF_Z,HALF_Z);
      if(this.world.above(a,b)>y+.36||(bank(a,b)<0)!==river)continue;
      tx=a;tz=b;break;
    }
    // The flight clearance sits above the foliage. A fish put down while
    // resting belongs on the leaves, within reach of the feet.
    const resting=p.perch&&p.grounded;
    if(resting){
      tx=p.x+s*.51;tz=p.z-c*.51;
    }
    const ground=resting?p.perch.perchY+.32:this.world.above(tx,tz);
    const water=bank(tx,tz)<0&&ground<=WATER_Y;
    const end=water?WATER_Y:ground+(f.type==='salmon'?.15:.125);
    const startHeight=localHeight(y),endHeight=localHeight(end);
    const duration=Math.max(.33,Math.sqrt(Math.max(0,startHeight-endHeight)*2/16)+.18);
    f.mode='falling';f.o.visible=true;
    (this.fallingFish??=[]).push({f,t:0,x,startHeight,z,tx,tz,end,endHeight,water,duration,yaw:Math.PI/2-p.heading});
    this.sfx.play('flurry',.29,1.1);
    this.lastUI=-1;
  }
  splashAt(x,z){
    this.splash.position.set(x,WATER_Y+.04,z);
    this.splashTime=.57;this.splash.visible=true;
    this.sfx.play('splash',.53,1.09);
  }
  shipAudio(camera){
    const {ship,dock}=this.nest.estate,sfx=this.sfx;
    const cruiser=this.p.boat?.yacht?this.p.boat:null;
    sfx.jet.update(cruiser?.engine||(this.prize.active?{...dock,v:this.prize.speed,speed:Math.abs(this.prize.speed)}:this.piloting||this.indoor?.ship||this.nest.aboard?dock:null),
      !!(this.seaEngine?this.follow.firstPerson:this.indoor?.ship||this.piloting&&this.inCockpit),this.light.mode===2,ignitionDelay,cruiser);
    if(!sfx.enabled||!sfx.bank||!sfx.wingVolume)return;
    const pulse=ship?.downstroke&&ship.wings?.length&&dock&&!dock.port;
    let playing=false;
    for(const v of sfx.active)if(v.wing){playing=true;break}
    if(!pulse&&!playing)return;
    if(!ship?.wings?.length||!dock||dock.port){sfx.stopWings();return}
    // Resolve both emitters after camera movement and the ship's roll.
    const cabin=this.indoor?.ship,helm=this.piloting&&this.inCockpit;
    const listener=cabin||helm?camera.position:this.p;
    const right=this.earAxis??=new T.Vector3();
    right.set(1,0,0).applyQuaternion(camera.quaternion);
    const mixes=ship.wings.map(({wrist,soundPoint})=>{
      wrist.localToWorld(soundPoint.set(3.7,0,0));
      return shipWingMix(listener,soundPoint,right,cabin?.65:helm?.84:this.indoor?.38:1);
    });
    if(playing)for(const v of sfx.active)if(v.wing)sfx.adjustWing(v,mixes[v.side]);
    if(pulse){ship.downstroke=false;sfx.shipStroke(mixes)}
  }
  sail(dt,season,steer){
    const estate=this.nest.estate,a=estate.dock;
    const prev=a&&this.fallingFish.length?{x:a.x,y:a.y,z:a.z,yaw:a.yaw}:null;
    const wasYaw=a?.yaw;
    this.sfx.jet?.sync(this.seaEngine||a);
    estate.sail(this,dt,season,steer);
    if(!this.p.boat?.yacht)this.yacht?.draw();
    if(estate.ship&&a){
      this.bridge??=new Cockpit(estate.ship);
      const turn=clamp(Math.atan2(Math.sin(a.yaw-wasYaw),Math.cos(a.yaw-wasYaw))/Math.max(.001,dt),-1,1);
      this.bridge.instruments(a,dt,turn,steer?.up||0);
    }
    // Run even while piloting or indoors, using the same interval as the ship.
    this.dropTick(dt,prev);
  }
  dropTick(dt,prev=this.nest.estate?.dock){
    const drops=this.fallingFish;
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];
      this.fall(d,dt,prev);
      if(d.f.mode!=='falling')drops.splice(i,1);
    }
  }
  fall(d,dt,prev){
    const {f,x,startHeight,z,tx,tz,end,endHeight,water,duration,yaw}=d;
    d.t+=dt;
    const u=clamp(d.t/duration,0,1),v=1-(1-u)**2;
    const y=worldHeight(mix(startHeight,endHeight,u*u))+.24*Math.sin(Math.PI*u);
    const next={x:mix(x,tx,v),y,z:mix(z,tz,v)};
    const ship=this.nest.estate?.dock;
    const local=deckLanding(ship,prev,f.o.position,next,yaw);
    if(local)return this.placeDeckFish(f,ship,local);
    f.o.position.copy(next);
    f.o.rotation.set(.25*Math.sin(Math.PI*u),yaw,water?0:1.46*u);
    f.o.scale.copy(f.baseScale).multiplyScalar(.82+.18*v);
    f.m.pose(f.o.geometry,this.p.time*6+f.phase);
    if(u<1)return;
    f.cool=0;
    f.site={x:tx,z:tz,time:this.p.time};
    f.x=tx;f.y=end;f.z=tz;f.yaw=yaw;
    f.mode=water?'released':'ground';
    if(this.piloting||this.indoor)return;
    const nearby=Math.hypot(tx-this.p.x,end-this.p.y,tz-this.p.z)<45;
    if(water){
      if(nearby)this.splashAt(tx,tz);
      this.toast('魚が川へ帰ったよ',1.3);
    }else{
      if(nearby)this.sfx.play('rustle',.22,1.12);
      this.toast(nearby?'近づいて魚を拾えるよ':'魚が地上に着いたよ',1.65);
    }
    this.lastUI=-1;
  }
  carryFish(f){
    // A fish lifted off the ground is already within reach. Attach it in
    // this frame, independently of the timed dive used for river fishing.
    this.target=this.caught=null;this.dip=0;
    // A double tap on "pick up" should not immediately throw the fish away.
    // The dedicated release control and delivery at the nest are always available.
    this.releaseAfter=f.mode==='ground'?this.p.time+.28:0;
    f.mode='carried';f.site=null;f.cool=0;
    f.baseScale??=f.o.scale.clone();
    f.ripple.visible=false;
    this.actor.add(f.o);
    f.o.scale.copy(f.baseScale).multiplyScalar(.82/MIAOWL_SCALE);
    this.held=f;this.lastUI=-1;
    this.holdFish();
  }
  holdFish(){
    if(!this.held)return;
    const f=this.held;
    f.o.visible=true;
    // Follow the actual foot joints while banking, in either character rig.
    const {left,right,offset}=this.claws;
    if(left&&right){
      left.getWorldPosition(this.tipL);right.getWorldPosition(this.tipR);
      this.tipL.lerp(this.tipR,.5);this.actor.worldToLocal(this.tipL);
      f.o.position.copy(this.tipL);f.o.position.y-=offset;
    }else f.o.position.set(0,.066,.16);
    f.o.rotation.set(.04*Math.cos(this.p.time*7),Math.PI/2,.021);
    f.m.pose(f.o.geometry,this.p.time*5+f.phase);
  }
  dive(held){
    if(this.p.skis||this.p.boat)return;
    if(this.piloting)return;
    if(this.indoor||this.dip)return;
    const active=this.p.diving;
    if(this.p.dive()){
      this.sfx.dive();
      this.ignoreLift=held;
    }else if(!active)this.toast('もう少し高く飛ぶと急降下できます',1.4);
  }
  catchFish(){
    if(this.rescue?.active){this.rescue.command("KeyE");return}
    if(this.prize?.active)return;
    if(this.prize?.ready){this.prize.start(false);return}
    if(this.guard?.armed){this.guard.tap=.12;return}
    if(this.p.boat?.yacht){this.yacht.use();return}
    if(this.patrol?.capture())return;
    if(this.p.boat){
      const b=this.p.boat;
      if(b.finished)this.toggleBoat();
      else{b.anchored=!b.anchored;b.boost=false;this.lastUI=-1}
      return;
    }
    if(this.piloting){this.helm(false);return}
    if(this.dip>0)return;
    if(this.market.here){this.market.open(true);return}
    if(!this.indoor&&this.mail.ready(this.p)){this.exchange();return}
    if(this.market.workHere){this.market.open(true);return}
    const speaker=this.learning&&this.nearHost();
    if(speaker){this.english.open(false,speaker);return}
    if(this.indoor){
      if(this.viewing)this.windowView(false);
      else if(this.room.act())this.leave();
      return;
    }
    if(this.held&&this.nest.close(this.p)){this.deposit();return}
    const pickup=this.target?.mode==='ground';
    const a=this.interaction;
    if(!pickup&&a){
      if(a.kind==='greet')this.village.greet(a);
      else if(a.kind==='boo')this.village.prank(a);
      else this.enter(a);
      return;
    }
    if(!pickup&&this.nest.close(this.p)){this.enterNest();return}
    if(this.held){
      if(this.p.time>=this.releaseAfter)this.release();
      return;
    }
    const p=this.p,f=this.target;
    if(!f){
      this.toast('「川へ」で魚を探す　「家へ」で煙突に向かう',2.14);return;
    }
    if(pickup){
      p.pullUp();
      this.carryFish(f);
      this.sfx.play('pop',.32,1.16);
      this.toast((f.type==='salmon'?'サケ':'ブラックバス')+'を拾ったよ',1.6);
      return;
    }
    this.dip=.57;this.caught=f;this.target=null;
    f.pickY=f.o.position.y;f.mode='carried';
    this.total++;this[f.type]++;
    f.baseScale??=f.o.scale.clone();
    f.ripple.visible=false;
    this.splashAt(f.x,f.z);
    this.sfx.mission();
    this.toast((f.type==='salmon'?'サケ':'ブラックバス')+'をつかんだ！　巣に持ち帰ろう',2.25);
    this.lastUI=-1;
  }

  renderArrival(ship){
    const p=this.p,guide=p.guide,route=ship?.route;
    const goal=guide||route||ship?.auto;
    const box=$('flightETA');
    if(!goal){box.hidden=true;this.eta=null;if(this.sfx.paRoute)this.sfx.flightPA(null);return}
    // Recompute on course changes and once per flight second. Count down
    // in simulation time, so pausing shifts the local arrival clock.
    let estimate=this.eta;
    const now=Date.now();
    if(!estimate||estimate.goal!==goal||estimate.route!==route||estimate.hyper!==ship?.hyper||estimate.sonic!==ship?.sonic||
      estimate.final!==guide?.final||p.time<estimate.at||p.time-estimate.at>=1){
      let seconds=guide?guideSeconds(p,guide):shipArrivalSeconds(ship,this.world);
      if(guide?.meet&&route?.pickup)seconds=Math.max(seconds,(shipArrivalSeconds(ship,this.world)??0)+5);
      if(!Number.isFinite(seconds)){box.hidden=true;this.eta=null;return}
      estimate=this.eta={goal,route,hyper:ship?.hyper,sonic:ship?.sonic,final:guide?.final,at:p.time,end:p.time+seconds};
    }
    const remaining=Math.max(0,estimate.end-p.time);
    if(!guide)this.sfx.remainingPA(route,remaining);
    const text=arrivalText(now,remaining);
    box.hidden=false;
    set('etaLabel',guide?.meet?'合流予定':!guide&&route?.pickup?'お迎え予定':'到着予定');
    set('etaClock',text.clock);
    set('etaLeft',text.left);
  }
  renderUI(){
    const p=this.p,w=seasons[this.season];
    const eye=this.eye,ship=this.nest.estate.dock;
    this.renderArrival(ship);
    const lower=p.boat?.yacht&&!this.guard.seated;
    $('skyUI').classList.toggle('mooredHome',!!lower&&!this.yacht.sailing);
    $('couple').hidden=!lower||!!this.yacht.ride;
    set('couple',(this.yacht.docking?'連結中…':this.yacht.linked?'連結解除':'上下連結')+' '+keyName('KeyG'));
    $('seaLift').hidden=!(this.yacht.ready&&(lower||this.yacht.onUpper))||!!this.yacht.ride;
    set('seaLift',(lower?'↑ 飛行船へ':'↓ クルーザーへ')+' '+keyName('KeyB'));
    const call=this.patrol.report();
    $('patrolRadio').hidden=!call||this.indoor||this.piloting;
    if(call){
      const h=call.height;
      const view=eye?.getWorldDirection(new T.Vector3());
      const yaw=view?Math.atan2(view.x,-view.z):p.heading;
      $('patrolArrow').style.transform='rotate('+(call.heading-yaw)+'rad)';
      set('patrolSite',this.patrol.location);
      set('patrolTime','逃走まで '+call.left+'秒');
      set('patrolRange','黒ひげ団 '+call.count+'羽');
      set('patrolHeight',call.dir+' '+call.range+'m　'+(Math.abs(h)<2?'同じ高さ':Math.abs(h)+'m'+(h>0?'上':'下')));
    }
    const orbit=eye&&!this.indoor&&p.y>=1000;
    $('skyCompass').hidden=!orbit;
    if(orbit){
      const sun=sunDirection(this.light.mode);
      set('sunGuide',solarExposure(sun,skyView(p.y).dip)>.001?'太陽 '+bearing(eye,sun):'');
      set('moonGuide',this.light.mode===2||p.y>=6000?'月 '+bearing(eye,moonDirection):'');
    }
    const range3D=ship?Math.hypot(ship.x-p.x,ship.y-p.y,ship.z-p.z):0;
    if(japan)set('jpLocation',this.sightView?this.sightView.name:japan.place(p.x,p.z));
    const ward=$('wingWard'),inside=protectedByShip(ship,p);
    const ski=p.skis,here=ski?'':this.skiLocation();
    const boat=p.boat;
    $('boatBtn').hidden=(!boat&&!this.byBoat())||!!(boat?.yacht&&this.yacht.busy);
    set('boatText',boat?.yacht?(boat.mode==='helm'?'席を立つ':'操縦席へ'):this.yacht.nearby?'クルーザーに乗る':boat?(boat.finished?'桟橋に降りる':'ボートを降りる'):'ボートに乗る');
    set('boatKey',keyName('Digit4'));
    const engine=this.seaEngine;
    const jetState=engine?.spool?'起動 '+engine.spool.toFixed(1)+' 秒':engine?.hyper==='brake'?'減速中':engine?.hyper?'超高速 ON':'超高速巡航';
    $('seaJet').hidden=!engine;
    if(engine){
      set('seaJetText',jetState);
      set('seaJetKey',keyName('Digit6'));
      $('seaJet').setAttribute('aria-pressed',String(hyperActive(engine)));
      $('seaJet').disabled=engine.hyper==='brake';
    }
    $('boatTurn').hidden=!boat||boat.yacht&&!engine;
    if(boat){
      set('boatTurnKey',keyName('Digit5'));
      set('boatTurnText',engine?'加速上限 M'+engine.machLimit:boat.sea?(boat.express?'高速航行 ON':'高速航行 OFF'):boat.upstream?'下流を向く':'上流を向く');
      $('boatTurn').disabled=!!engine?.hyper||!boat.sea&&pier.x-boat.x<14;
    }
    $('skiBtn').hidden=!ski&&!here;
    if(ski||here){
      set('skiText',ski?'板を外す':here==='summit'?'スキーへ':'スキーを履く');
      set('skiKey',keyName('Digit3'));
    }
    const onShip=ship&&range3D<60&&ship.y>=5000;
    const pass=this.nest.estate.barrier.pass,canExit=inside&&!this.indoor&&!this.piloting;
    ward.hidden=!onShip&&p.y<10000||!!this.indoor&&!this.indoor.ship;
    if(!ward.hidden){
      ward.disabled=!canExit;
      ward.setAttribute('aria-pressed',String(canExit&&pass));
      $('wardKey').hidden=!canExit;set('wardKey',keyName('Digit2'));
      set('wardText',canExit?(pass?'通過待ち・取消':'お守りで外へ'):
        p.y>=10000&&!inside?'お守り作動中':ship.y>=10000?'バリア作動中':
        ship.y>=8000?'バリア展開 '+Math.floor((ship.y-8000)/20)+'%':'バリア準備中');
    }
    const guide=eye&&!this.indoor&&!this.piloting&&range3D>55;
    $('shipGuide').hidden=!guide;
    if(guide){
      const ray=new T.Vector3(ship.x-5*Math.sin(ship.yaw),ship.y+8,ship.z+5*Math.cos(ship.yaw)).sub(eye.position);
      set('shipGuide',(p.guide?.meet?'お迎え ':'飛行船 ')+bearing(eye,ray)+' '+range(range3D));
    }
    const vessel=this.piloting&&this.nest.estate.dock;
    const ride=vessel||(this.nest.aboard&&p.grounded&&this.nest.estate.dock);
    const speed=ride?(ride.sonic||ride.groundSpeed>220?ride.groundSpeed:Math.hypot(ride.groundSpeed||0,ride.verticalSpeed||0)):Math.hypot(p.groundSpeed,p.verticalSpeed);
    set('heightLabel',engine?'針路':'高度');
    const course=engine?(Math.round(boat.heading*180/Math.PI)%360+360)%360:0;
    set('skyHeight',engine?course+'°':boat&&!boat.yacht?'0':p.y<999.5?String(Math.round(p.y)):(p.y/1000).toFixed(p.y<99950?1:0));
    set('heightUnit',engine?['北','北東','東','南東','南','南西','西','北西'][Math.round(course/45)%8]:p.y<999.5?'m':'km');
    const hyper=!!vessel?.hyper;
    const wideSpeed=hyper||!!(ride||boat?.sea)&&speed>=220;
    $('skySpeed').classList.toggle('hyper',wideSpeed);
    set('skySpeed',wideSpeed?Math.round(speed*3.6).toLocaleString('ja-JP'):speed<277.5?String(Math.round(speed*3.6)):(speed/1000).toFixed(1));
    set('speedUnit',wideSpeed||speed<277.5?'km/h':'km/s');
    const tripDistance=boat?.sea?boat.trip:boat?remaining(p.x):ski?ski.trip:ride?ride.logDistance||0:p.distance;
    set('tripLabel',boat?.sea?'航行距離':boat?'桟橋まで':ski?'滑走距離':ride?'船の移動':'飛行距離');
    set('skyDist',tripDistance<1000?Math.floor(tripDistance)+' m':(tripDistance/1000).toFixed(2)+' km');
    const trip=$('skyTravel'),busy=vessel?!!(vessel.auto||vessel.route):p.autoClimb||p.diving,backToEarth=p.y>=MAX_ALT-.5;
    const destination=busy?'停止':backToEarth?'地上へ':'宇宙へ';
    set('skyDestination',destination);
    trip.classList.toggle('descend',backToEarth);
    trip.setAttribute('aria-pressed',String(busy));
    trip.title=(busy?'今の高度で停止':backToEarth?'地上近くまで急降下':'高度100 kmまで自動上昇')+' ('+keyName('KeyT')+')';
    const jump=this.indoor?this.room.jump:p.jump;
    const lift=this.indoor?jump.flying:!p.grounded&&!jump.jumping;
    const button=document.querySelector('[data-act=jump]'),captionJump=boat?'飛び立つ':vessel?.port?'離陸':lift||vessel?'上昇':!this.indoor&&p.perch?'飛び立つ':'ジャンプ';
    if(button.querySelector('small').textContent!==captionJump){
      button.querySelector('small').textContent=captionJump;
      button.ariaLabel=captionJump==='ジャンプ'?'ジャンプ・長押しで羽ばたく':captionJump;
    }
    const field=this.nest.estate.dock&&p.grounded&&!this.nest.aboard&&atPort(p.x,p.z);
    const area=this.indoor?(this.room.liftRide?'中央リフト':this.room.lower?'銃座通路':this.room.bathing?'入浴中':this.indoor.nest?this.indoor.name:hostName(this.indoor)):field?field.name+' 着陸場':
      this.market.workHere==='果樹園'?'ミノリの果樹園':p.guide?.survey?p.guide.name+'へ':p.guide?.yard?hostName(p.guide.home)+'へ':
      p.lift?'上昇気流':p.perch&&p.grounded?'木の上で休憩中':p.floating?'遊泳中':this.world.scene.userData.cloud>.15?'雲の中':
      p.y>=MAX_ALT-.5?'宇宙の入口':p.y>80000?'星の海':p.y>50000?'中間圏':
      this.nest.safe?this.nest.title:p.y>11000?'成層圏':p.y>=lowCloudTop?'低い雲の上':place(p.x,p.z);
    const onDeck=ride&&!vessel&&!this.indoor;
    const motion=onDeck&&(ride.port?'着陸中':ride.hold?'空中で停留中':!ride.courseName?'飛行船の上':
      !ride.route&&Math.abs(ride.v)<.05?'風で'+ride.courseName+'へ':ride.courseName+'へ航行中');
    const snowName=ski?(ski.braking?'ブレーキ':ski.parked?'停止中':'スキー'):(here?place(p.x,p.z):'');
    set('skyPlace',motion||(jump.jumping?(jump.hops>1?'二段ジャンプ':'ジャンプ'):snowName|| (p.diving?'急降下中':Number.isFinite(pierFloor(p.x,p.z))&&p.grounded?'下流の桟橋':area)));
    $('steerShip').hidden=!!this.indoor||!this.piloting&&(!this.nest.aboard||!p.grounded);
    set('steerShip',this.piloting?'席を立つ':'コックピットへ');
    $('steerShip').title=(this.piloting?'席を立つ ':'コックピットへ ')+keyName('KeyZ');
    $('hangar').hidden=!this.market.estate.ship||!!this.indoor&&!this.indoor.ship;
    set('hangarKey',keyName('Digit1'));
    set('fishN',String(this.total));
    const fishing=!!p.guide&&!p.guide.home&&!p.guide.nest&&!p.guide.survey;
    set('toRiver',fishing?'案内中 ×':'川へ');
    set('toHome',this.indoor?.ship?'デッキへ':this.indoor?'外へ':p.guide?.home?'案内中 ×':'家へ');
    set('nestGo',this.scenic?'天気':this.nest.data?'自分の巣':'巣を作る');
    const back=$('returnNest'),returning=!!p.guide?.nest;
    back.hidden=!this.nest.data||this.yacht.onUpper||!!(boat?.yacht&&this.yacht.linked);
    back.disabled=this.atNest();
    back.setAttribute('aria-pressed',String(returning));
    set('returnLabel',returning?(p.guide.meet?'合流中止':'帰還中止'):this.market.estate.sky?(range3D>=pickupRange?'迎えを呼ぶ':'飛行船へ'):'巣に戻る');
    $('letGo').hidden=!this.held||!!this.piloting;
    set('letGo',this.onPlanks()?'甲板に置く':this.nest.safe?'しまう':'魚を放す');

    set('seasonBtn',w.name+' '+(this.nest.raining?'雨':w.wind+'風'));
    set('cruise',engine?(engine.speedLock?'速度固定 ON':'速度固定'):boat?(boat.boost?'連続加速 ON':'連続加速 OFF'):p.cruise?'自動前進 ON':'自動前進');
    $('cruise').title=(engine?'速度固定 ':boat?'連続加速を切り替え ':'自動前進 ')+keyName('KeyF');
    $('cruise').setAttribute('aria-pressed',String(!!(engine?engine.speedLock:boat?boat.boost:p.cruise)));
    $('toRiver').setAttribute('aria-pressed',String(fishing));
    const action=document.querySelector('[data-act=prank]');
    let label='',caption='いたずら';
    if(this.indoor){
      const a=this.room.action;label=a?.text||'';if(a?.kind==='door')caption='外へ';
      if(this.indoor.nest){
        caption=this.viewing?'戻る':a?.caption||'調べる';
        if(this.viewing)label='室内に戻る';
        set('cabinTime',['☀ 昼','夕暮れ','☾ 夜'][this.light.mode]);
      }
    }else if(this.target?.mode==='ground'){label='魚を拾う';caption='拾う'}
    else if(this.nest.safe&&this.held){label='巣に魚をしまう';caption='しまう'}
    else if(this.interaction){label=this.interaction.text;caption=this.interaction.kind==='boo'?'いたずら':'入る'}
    else if(this.nest.safe){label=this.nest.aboard?'ミャウルの扉から船室に入る':'巣の中に入る';caption='入る'}
    else if(this.held){caption='放す'}
    else{caption='つかまえる';if(this.target)label='つかまえる！　'+(this.target.type==='salmon'?'サケ':'ブラックバス')}
    const host=this.nearHost();
    const interaction=this.indoor?this.room.action:this.interaction;
    if(host&&this.learning){
      label=hostName(host)+'と話す';caption='話す';
    }else if(interaction?.kind==='greet'&&label===interaction.text){
      caption='あいさつ';
    }else if(host&&caption==='いたずら'){
      label=hostName(host)+'を驚かす';
    }else if(!this.indoor&&caption==='入る'&&this.interaction){
      label=hostName(this.interaction.h)+' ・ '+label;
    }
    const ready=!this.indoor&&this.mail.ready(p);
    if(ready){
      caption=this.mail.carrying?'渡す':'受け取る';
      label=this.mail.carrying?this.mail.target.who+'に'+this.mail.job.item+'を渡す':this.mail.job.item+'を受け取る';
    }
    if(this.market.here){
      caption=this.market.verb;
      label=this.market.s.paid?this.market.target.who+'に品物とおつりを渡す':this.market.target.who+'のお店でお会計';
    }
    if(!ready&&!this.market.here&&this.market.workHere){
      caption=this.market.workHere;label=caption==='果樹園'?'ミノリの果樹園 ・ 種まきと収穫':caption;
    }
    $('openMarket').classList.toggle('busy',!!this.market.job);
    if(this.patrol.target){caption='捕獲網';label='黒ひげ団に網を投げる　＋'+patrolReward+'コイン'}
    if(this.guard.armed){
      const b=this.guard.board;
      caption=b?(b.u.captured?(this.prize.ready?'操舵':'拿捕済み'):'捕獲網'):'連射';label='';
    }
    if(this.piloting)caption='席を立つ';
    if(boat){
      set('skyPlace',boat.sea?(boat.blocked?(boat.edge?'地図の端':'岸に到着'):boat.anchored?'停泊中':farSpots.find(q=>distance(p,q)<5000&&openSea(q.x,q.z))?.name||place(p.x,p.z)):boat.finished?'下流の桟橋':boat.anchored?'停泊中':boat.gap<28?'橋をくぐるよ':
        boat.speed<-.08?'上流へ移動中':remaining(p.x)<90?'桟橋に接近中':boat.spin>.5*Math.PI?'後ろ向きで川下り':place(p.x,p.z));
      caption=boat.finished?'降りる':boat.anchored?'再開':'停泊';
      label=boat.anchored&&!boat.finished?(boat.sea?'停泊を解除':'川下りを再開'):'';
    }
    if(boat?.yacht){
      const use=this.yacht.action();
      caption=use||'調べる';label=use;
      set('skyPlace',this.yacht.ride?'リフト移動中':this.yacht.linked?'上下連結':boat.blocked?'岸に到着':boat.mode==='bed'?'寝室':boat.mode==='sofa'?'リビング':boat.mode==='walk'?'船内散歩':engine?.hyper?jetState:boat.anchored?'停泊中':'クルーザー');
    }
    $('cruise').disabled=!!engine?.hyper||!!boat?.finished||!!boat?.yacht&&!this.yacht.sailing;
    const dash=document.querySelector('[data-act=dash]');
    dash.classList.toggle('rowing',!!boat?.accelerating);
    const dashLabel=boat?.mode==='walk'?'早歩き':boat?.accelerating?'加速中':'加速';
    if(dash.querySelector('small').textContent!==dashLabel)dash.querySelector('small').textContent=dashLabel;
    if(action.querySelector('small').textContent!==caption){
      action.querySelector('small').textContent=caption;action.ariaLabel=caption;
      action.querySelector('span').innerHTML=caption==='停泊'?'⚓':caption==='再開'?'▶':caption==='あいさつ'?'♡':caption==='話す'?(this.learning?'英':'♡'):caption==='つかまえる'||caption==='放す'||caption==='拾う'?this.fishIcon:caption==='いたずら'?'✦':caption==='休む'?'☾':'↗';
    }
    action.classList.toggle('ready',!!label);
    const touch=matchMedia('(pointer:coarse)').matches;
    const down=touch?'下降':keyName('KeyC');
    if(this.piloting){
      const {port,route,auto,departing}=vessel;
      set('shipWeather','天気　'+weatherNames[this.nest.mode]);
      $('shipWeather').title='天気を切り替える '+keyName('KeyN');
      set('shipRoom',this.inCockpit?'席を立つ':'船室へ');
      $('shipRoom').title='船室へ '+keyName('KeyH')+' / '+keyName('KeyZ');
      const jet=vessel.jetPower>.48&&(vessel.jetBoost>.01||vessel.jetLift>.01);
      const horizontal=vessel.jetBoost>.01?(vessel.jetSign<0?'後退':'前進'):'';
      const vertical=vessel.jetLift>.01?(Math.sin(vessel.jetAngle)<0?'上昇':'下降'):'';
      const mode=jet?'ジェット'+horizontal+vertical:'飛行船を操縦中';
      const running=hyperActive(vessel),button=$('hyperCruise');
      set('machLimit','M'+(vessel.machLimit||3));
      $('boostLimit').disabled=hyper;
      const lock=$('speedLock');
      lock.disabled=hyper;
      lock.setAttribute('aria-pressed',String(!!vessel.speedLock));
      lock.title=keyName('KeyF')+(vessel.speedLock?' で速度固定を解除':' で現在の前進速度を固定');
      const target=vessel.speedLock;
      set('lockValue',!target?'OFF':target<10?Math.round(3.6*target)+' km/h':'M'+(target/soundSpeed).toFixed(2));
      $('boostLimit').classList.toggle('boosting',!!vessel.sonic);
      $('boostLimit').title=keyName('Digit5')+' でマッハ1／3を選び、'+keyName('ShiftLeft')+(route?' 長押しで高度を保って加速':' を長押しして加速');
      set('hyperState',running?'ON':'OFF');
      button.setAttribute('aria-checked',String(running));
      button.disabled=hyper&&!running;
      button.title=hyper&&!running?'減速中':(running?'超高速巡航を解除':'高度30 km以上で最高12,000 km/hまで加速')+' ('+keyName('Digit6')+')';
      const status=running&&vessel.spool>0?'起動中 '+vessel.spool.toFixed(1)+' 秒':vessel.hyper==='align'?'進路調整中':running?'超高速巡航中':hyper?'減速中':
        vessel.sonic?(route?'自動運転':vessel.speedLock?'速度固定':'加速')+' M'+(speed/soundSpeed).toFixed(2):'';
      set('skyPlace',status||(departing?'離陸中':port?'停泊中':route?.waypoint?'自動運転中':route?'自動着陸中':vessel.hold?'空中で停留中':auto>0?'自動上昇中':auto<0?'自動下降中':backToEarth?'宇宙の入口':mode));
      const remaining=route&&(japan?distance(vessel,route):shipRemaining(vessel,route));
      const finalApproach=route&&!route.waypoint&&distance(vessel,route)<.04;
      const low=vessel.hoverY!=null;
      const gap=low?vessel.y-vessel.hoverY:0;
      const approach=gap>.05?down+' であと '+gap.toFixed(1)+' m 下降':touch?'「ここに着陸」をタップ':keyName('KeyG')+' でここに着陸';
      set('prompt',finalApproach?'自動着陸中　接地まで '+remaining.toFixed(1)+' m':
        route?route.name+(remaining<1?'にまもなく到着':'まで '+range(remaining)):
        port?'上昇で離陸　または目的地を選択':low?approach:'');
      $('prompt').classList.toggle('show',!!(route||port||low));
      $('landHere').hidden=!!(port||route);
      set('landHere','ここに着陸'+(touch?'':' '+keyName('KeyG')));
      set('dockShip',route?'自動運転を中止':'目的地を選ぶ');
      $('dockShip').dataset.shortcut=keyName(route?'KeyT':'KeyJ');
      $('atlasRoute').hidden=!(route||port);
      if(route||port)set('atlasRoute',route&&japan?route.name+' '+range(remaining): (route||port).name);
      mapBase($('skyMap').getContext('2d'),p,this.map,this.nest,true,null,undefined,vessel);
      this.bridge?.navigation($('skyMap'),vessel);
      return;
    }
    const hint=this.indoor||p.guide||this.patrol.target?'':call&&call.range<=16&&call.height>2&&p.grounded?
      (touch?'上昇':keyName('Space'))+' 長押しで空から追いかけよう':p.branch?down+' で木に止まる':
      p.lift&&!label?'風に乗って滑空中　'+down+' で抜ける':'';
    set('prompt',hint||(label&&(!touch?inputName('KeyE')+'　':'')+label));
    $('prompt').classList.toggle('show',!!(label||hint));
    if(!this.indoor){
      const target=this.destination;
      const route=p.guide||(target&&visitRoute(target));
      const ship=this.nest.estate.dock;
      $('atlasRoute').hidden=!boat&&!route&&!ship?.route;
      if(boat?.sea){
        set('atlasRoute',boat.blocked?'旋回・バックで離れよう':engine?.hyper?jetState:engine?.speedLock?'速度固定中':boat.express?'高速航行':'海の旅');
      }else if(boat){
        const up=boat.speed<0,next=up?stops.findLast(([,x])=>x<p.x):stops.find(([,x])=>x>p.x);
        set('atlasRoute',next?next[0]+'まで '+range(Math.abs(remaining(p.x)-remaining(next[1]))):boat.finished?'桟橋に到着':up?'源流へ':'下流の桟橋へ');
      }else if(route){
        const leg=target&&route.home===target?(target===this.market.target?this.market.verb:this.mail.carrying?'届ける':'受取'):'案内';
        set('atlasRoute',this.market.here||ready?'庭に到着！':leg+' '+range(distance(p,route)));
      }else if(ship?.route)set('atlasRoute','船の到着まで '+range(shipRemaining(ship,ship.route)));
      mapBase($('skyMap').getContext('2d'),p,this.map,this.nest,true,target,undefined,null,call);
    }
  }
  visitShrine(dt){
    const book=this.stamps,card=$('powerNotice');
    const motion=this.piloting||this.nest.aboard&&this.p.grounded?this.nest.estate.dock:this.p;
    const eye=this.sightView?.eye;
    $('skyUI').classList.toggle('approachPreview',!!eye);
    const site=book.update(this.indoor||this.prize.active||this.rescue.active?null:eye??this.p,dt,motion);
    this.shrineGlow(book.spot,this.p,dt);
    if(site){
      const count=book.entries.size;
      set('powerType','パワースポット　'+blessing(site)[0]);
      set('powerName',site.name);
      set('powerJournal',count===japan.pilgrimage.length?'全国の参拝印を集めました！':
        '参拝印を集めたよ　'+count+' / '+japan.pilgrimage.length);
      this.sfx.play('ring',.24,.89,0,1.2,'pilgrimage');
      this.sealTime=4.3;this.sealSite=site.id;
    }
    if(this.sealTime>0)this.sealTime=Math.max(0,this.sealTime-dt);
    card.hidden=this.sealTime<=0||book.spot?.id!==this.sealSite;
  }
  update(dt,ctrl){
    this.eye=ctrl.camera;
    if(this.stamps)this.visitShrine(dt);
    if(this.rescue.tick(dt,ctrl))return;
    if(this.prize.active){this.prize.tick(dt,ctrl);return}
    if(!$('arrival').hidden&&(this.noticeTime-=dt)<=0)$('arrival').hidden=true;
    const {key,joy,jumpHeld,jumpPressed,descend,dashHeld,player,actor,follow,camera,animate}=ctrl;
    this.bag.visible=!this.piloting&&(this.market.s.paid||this.mail.carrying)&&!follow.firstPerson;
    if(this.patrol.active&&(this.piloting||this.indoor))this.patrol.reset();
    if(this.piloting){this.steer(dt,ctrl);return}
    const destination=this.nest.estate.dock?.route;
    this.sail(dt,seasons[this.season]);
    this.shipArrival(destination);
    if(this.indoor){
      follow.flightPitch=0;
      this.p.time+=dt;
      if(this.indoor.ship)this.walkShip(dt,ctrl);
      else if(this.viewing)this.lookOutside(dt,ctrl);
      else {
        this.nest.weatherTick(this.p,dt,this.light.mode===2,this.sfx,follow.viewYaw,true);
        this.room.tick(dt,this.p.time,{...ctrl,holding:!!this.held});
        if(!this.indoor.nest)this.nest.estate.visitTick(this.room,this.p.time,dt);
      }
      this.holdFish();this.renderUI();return;
    }
    const p=this.p;
    const pressed=(a,b)=>Number(key.has(a)||key.has(b));
    if(!jumpHeld||jumpPressed)this.ignoreLift=false;
    const rising=(jumpHeld&&!this.ignoreLift)||!!jumpPressed,lowering=descend||key.has('KeyC');
    let up=rising||lowering?Number(rising)-Number(lowering):follow.stick.lift;
    const pitch=rising||lowering?0:follow.stick.pitch;
    const fast=!!(dashHeld||key.has('ShiftLeft')||key.has('ShiftRight'));
    const forward=clamp(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-joy.y,-1,1);
    const steering=clamp(pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x,-1,1);
    const turn=steering||follow.stick.turn;
    const route=p.guide;
    // In first person steer with the view, except while an automatic
    // route is flying. Then the camera can look around independently.
    if(follow.firstPerson&&!route&&!p.boat&&!ctrl.flip?.running)p.heading-=follow.lookTurn;
    const previousWing=p.grounded||p.jump.jumping?null:p.wing;
    const previousAltitude=p.y;
    if(p.boat){
      if(route||p.autoClimb)this.endBoat();
      else if(jumpPressed&&!this.guard.seated&&!this.yacht.busy){
        if(p.boat.gap<7)this.toast('橋の下を抜けてから飛び立とう',1.8);
        else{this.endBoat(true);this.toast('ボートはここで待ってるよ',2)}
      }
    }
    if(p.skis&&(route||p.autoClimb))this.endSkiing();
    if(p.boat?.yacht)this.yacht.update(dt,{forward,turn:steering,fast,brake:lowering,
      reverseKey:key.has('KeyS')||key.has('ArrowDown')});
    else if(p.boat){
      const b=p.boat;
      const stroke=Math.floor(b.phase/(2*Math.PI));
      if(boatTick(p,dt,{forward,turn:steering,fast,brake:lowering})){
        this.saveBoat(b);
        this.arrived('下流の桟橋に到着！','みんなで川下り　「桟橋に降りる」で上陸しよう');
      }else if(Math.hypot(p.x-this.savedBoatX,p.z-this.savedBoatZ)>80)this.saveBoat(b);
      if(!b.finished&&b.speed<0&&!$('arrival').hidden)$('arrival').hidden=true;
      if(Math.abs(b.speed)>1&&b.power>.35&&Math.floor(b.phase/(2*Math.PI))!==stroke){
        this.sfx.play('splash',.065*b.power,1.14+.05*Math.sin(p.time));
      }
    }else if(p.skis){
      if(!skiTick(p,dt,{forward,turn,fast,brake:lowering,jump:jumpPressed})){
        this.skiControls(false);this.lastUI=-1;
        this.toast('雪の終わりで板を外したよ　ここからは歩くか飛んでいこう',3);
      }else if(approachingGrass(p)){
        this.toast('この先で雪が途切れるよ　雪を出ると板が外れます',2.4);
      }
    }else{
      if(lowering&&this.guard.active&&!this.guard.board){
        const deck=this.guard.boardingTarget(true);
        if(deck)this.guard.boardShip(deck);
      }
      if(!this.guard.ridePirate(dt,forward,turn,jumpPressed))
        p.tick(dt,{forward:this.patrol.slow&&p.grounded?forward*.48:forward,turn,up,
          fast:fast&&!(this.patrol.slow&&p.grounded),pitch,jumpPresses:jumpPressed,flip:ctrl.flip,vessel:this.nest.estate.dock});
    }
    this.boatRig.update(p,this.nest.moored);
    if(p.autoClimb)up=1;
    if(!this.sawCloudTop&&previousAltitude<lowCloudTop&&p.y>=lowCloudTop&&p.rise>0&&!p.grounded&&!p.skis){
      this.sawCloudTop=true;
      this.toast(p.autoClimb?'低い雲を抜けたよ！　宇宙の入口まで自動上昇中':'低い雲を抜けたよ！　上昇を続けると高度100 kmへ',3);
    }
    if(!this.sawSpace&&p.y>=MAX_ALT-.5&&!p.grounded){
      this.sawSpace=true;
      const cameraKey=matchMedia('(pointer:coarse)').matches?'右上の視点ボタン':keyName('KeyV');
      this.toast(follow.mode===2?'高度100 km　眼下に広がる海と雲を眺めよう':cameraKey+' で視点を変えて、水平線を眺めよう',3.5);
    }
    if(p.grounded||p.perch)follow.stick.reset();
    const flying=!p.grounded&&!p.jump.jumping;
    follow.advanceFlight(dt,flying);
    follow.trackPitch(dt,flying&&!p.perch&&!ctrl.flip?.running?pitch:0,p.rise,p.groundSpeed);
    if(p.skis)this.sfx.ski(p);
    else if(p.groundLanded)this.sfx.groundLanding();
    if(p.leafImpact){
      this.sfx.play(p.perch?.pine?'needles':'leaves',.48,1);
      this.toast('木の上でひと休み　前進か上昇で飛び立とう',2.2);
      this.lastUI=-1;
    }
    if(p.waterImpact){
      this.sfx.play('splash',.37+.43*clamp(p.waterImpact/15,0,1),.94);
      this.lastUI=-1;
    }
    this.spray.tick(p,dt);
    this.wet=mix(this.wet,+p.floating,1-Math.exp(-dt*10));
    if(p.arrived&&route?.nest){
      p.heading=Math.PI+(route.ship?this.nest.estate.dock.yaw:0);follow.center();follow.snap=true;
      // A deck return ends in the same view used for the first walking step.
      this.showHome=!route.ship&&this.market.estate.level===2?5.5:0;
    }
    if(p.arrived&&route?.home){
      follow.center();
      if(route.yard){
        follow.snap=true;
        this.village.huts[route.home.i].person.welcomeUntil=p.time+5;
      }
    }
    p.loopAngle=ctrl.flip?.angle||0;p.fishing=this.dip>0;
    this.nest.tick(p,seasons[this.season],dt,this.light.mode===2,this.sfx,follow.viewYaw);
    this.gear?.update(p,this.nest.estate.flock,follow.firstPerson);
    const onFoot=!!(p.grounded||p.jump.jumping);
    if(follow.onFoot!==onFoot){
      follow.onFoot=onFoot;follow.stick.reset();follow.showHome();
    }
    this.interaction=this.village.tick(p,dt,seasons[this.season],this.destination);
    this.patrol.tick(dt);
    if(p.arrived&&route?.nest)this.toast(this.held?'おかえり！　魚を巣にしまおう':'おかえり！　自分の巣に着いたよ',1.8);
    else if(p.arrived&&route?.survey)this.arrived(route.name+'に到着','自動飛行を終了しました');
    else if(p.arrived&&route?.yard){
      const detail=this.market.here?this.market.verb+'を押そう':this.mail.ready(p)?(this.mail.carrying?'荷物を渡そう':'荷物を受け取ろう'):
        this.market.workHere?'「市場」から仕事を選べるよ':this.learning?'近くで話そう':'自動飛行を終了しました';
      const where=route.home===this.market.garden?route.home.name:hostName(route.home)+'の庭';
      this.arrived(where+'に到着',detail);
    }
    else if(p.arrived&&!this.dip)$('toast').classList.remove('show');
    if(p.edge&&!this.wasEdge)this.toast('草原の端です　左右で方向転換',1.8);
    this.wasEdge=p.edge;
    const gust=this.world.tick(dt,p);
    const perks=this.english?.book.enabled||{};
    this.trail.tick(p,dt,perks.stars&&flying);
    this.loopMist(ctrl.flip);
    const target=this.animals.tick(p,dt,!!this.held||!!this.dip,perks.river);
    this.target=this.dip>0?null:target;
    const plunge=Math.max(+p.diving,T.MathUtils.smoothstep(-follow.flightPitch,.7,1.4));
    const glide=p.lift>0||plunge>.25||(up<=0&&p.rise<3&&Math.abs(p.speed)>4&&Math.sin(p.time*1.64)<.46);
    this.glide=mix(this.glide,Number(glide),1-Math.exp(-dt*6.2));
    if(flying&&!glide)this.sfx.flightStroke(previousWing,p.wing,up>0||p.rise>3);
    this.dip=Math.max(0,this.dip-dt);
    const kick=Math.sin(Math.PI*this.dip/.57),banking=clamp(p.turn/1.8,-1,1);
    if(this.caught){
      // Bring the selected fish to Miaowl's feet in a short arc.
      const f=this.caught,u=1-this.dip/.57,v=1-Math.max(0,1-u/.56)**2;
      f.o.visible=true;
      const foot=p.y-Math.min(.91,p.y-.22)*kick+.081*Math.cos(p.wing)+.08;
      f.o.position.set(mix(f.x,p.x,v),mix(f.pickY,foot,v)+Math.sin(v*Math.PI)*.24,mix(f.z,p.z,v));
      f.o.rotation.set(0,mix(f.o.rotation.y,Math.PI/2-p.heading,v),0);
      if(!this.dip)this.carryFish(f);
    }
    if(this.splash.visible){
      this.splashTime=Math.max(0,this.splashTime-dt);
      this.splash.scale.setScalar(.45+(1-this.splashTime/.57)*2.2);
      this.splash.material.opacity=this.splashTime/.57;
      if(!this.splashTime)this.splash.visible=false;
    }
    const f=1-Math.exp(-dt*10);
    this.flight=mix(this.flight,+flying,f);
    this.divePose=mix(this.divePose||0,plunge,1-Math.exp(-dt*7));
    this.hover=mix(this.hover,!flying||this.dip>0?0:(1-clamp(p.groundSpeed/9,0,1))*(1-clamp(Math.abs(p.rise)/10,0,1)),1-Math.exp(-dt*4.5));
    const swing=drift(p,seasons[this.season],gust,this.nest.safe||p.perch?0:this.hover);
    // Wind sway is visual only. Do not let it undo the wall contact or
    // stretch the extended feathers through a façade while turning.
    const ski=p.skis,boat=p.boat;
    let spread=this.flight;
    if(japan&&spread>.02&&!boat&&!ski){
      if(japan.blocks(p.x+swing.x,p.z+swing.z,p.y+swing.y,false))swing.x=swing.z=0;
      const tight=japan.tightSpace(p.x+swing.x,p.z+swing.z,p.y,p.heading);
      this.wingRoom=tight?0:mix(this.wingRoom??1,1,f);
      spread*=this.wingRoom;
    }
    if(p.perch&&p.grounded){
      const wave=Math.sin(1.9*p.time)*gust;
      swing.y=.021*wave;swing.roll=.042*wave;
      if(!p.perch.pine&&!this.world.scene.userData.soft){
        const sway=.38*gust*(.55+.45*Math.sin(2.1*p.time+p.x*.15+p.z*.18));
        swing.x=seasons[this.season].dx*sway;swing.z=seasons[this.season].dz*sway;
      }
    }
    this.rest=Math.max(0,this.rest-dt);
    if(forward||turn||up)this.rest=0;
    this.walk+=Math.min(18.5,p.groundSpeed*3.8)*dt;
    const walking=p.grounded&&!p.floating&&!ski&&(!boat||boat.mode==='walk');
    this.sfx.footsteps(this.walk,p.groundSpeed,walking,this.guard.board?'board':'grass',dt);
    const stride=walking?clamp(p.groundSpeed/4,0,1):0;
    const bounce=ski ? .126 : p.grounded?.054*stride*Math.abs(Math.sin(this.walk)):.081*Math.cos(p.wing);
    const floating=this.wet*(-.51*MIAOWL_SCALE+.06*Math.sin(3.52*p.time)+.024*Math.cos(this.walk));
    player.position.set(p.x+swing.x,p.y-Math.min(.91,p.y-.22)*kick+bounce+swing.y+floating,p.z+swing.z);
    if(boat&&!boat.yacht)player.position.copy(boatSeat(boat));
    if(boat?.yacht)player.position.set(p.x,p.y+bounce,p.z);
    player.rotation.y=Math.PI-p.heading;
    actor.visible=true;actor.scale.set(1,this.rest?.88+.045*Math.cos(this.rest*9):1,1);
    actor.position.set(0,((this.nest.safe&&!this.nest.aboard?.125:0)+(this.held&&p.grounded?.154:0))/MIAOWL_SCALE,0);
    const bodyTilt=(.17+.25*Math.max(0,p.speed)/35-.021*clamp(p.rise,-39,24)+.53*kick)*this.flight+swing.tilt+.062*stride+this.wet*(.11+.05*Math.sin(p.time*3));
    if(ski)actor.scale.y=1-.12*clamp(ski.speed/18,0,1);
    if(boat?.mode==='bed')actor.scale.y=.69+.022*Math.cos(2.8*p.time);
    const tuck=boat?.mode==='bed'?-1.24:boat?-.075+.053*boat.power*Math.sin(boat.phase):ski?-.36*ski.pitch+(ski.braking?-.14:.12):bodyTilt;
    posePitch(actor,ctrl.flip?.running?.19:tuck,follow.flightPitch,dt,10);
    actor.rotation.z=mix(actor.rotation.z,ski?ski.roll*.4+banking*.39:banking*(.08+.5*this.flight)+swing.roll+this.wet*.061*Math.sin(2.5*p.time)+.041*stride*Math.sin(this.walk),f);
    if(boat)actor.rotation.z=boat.rock;
    this.shadow.visible=!ski&&!boat&&!flying&&!p.floating&&!p.perch;
    if(!flying)this.shadow.position.set(p.x,p.grounded?p.y+.014:this.world.above(p.x,p.z)+.042,p.z);
    animate({time:p.time,phase:this.walk,stride,flight:spread,glide:this.glide,flap:p.wing,
      land:0,action:kick*.4,bank:banking,dive:Math.max(kick,this.divePose),menu:false,look:-banking*.37,
      wind:swing.roll,seated:!!boat&&!walking&&boat.mode!=='lift',holding:!!this.held,perched:!!p.perch&&p.grounded,catchPhase:this.dip?1-this.dip/.57:0});
    this.holdFish();
    if(camera.view?.enabled)camera.clearViewOffset();
    const nearWater=(1-smoothHeight(p.y))*(this.flight+.42*this.wet)*(1-clamp(bank(p.x,p.z)/13,0,1)),view=follow.mode;
    // At the manor the turrets are behind our back. Look in from the
    // garden until takeoff, leaving manual orbit and first person alone.
    const porch=this.nest.safe&&!this.nest.aboard&&this.market.estate.level===2&&p.grounded&&!p.guide;
    const ship=this.nest.estate.dock;
    const arriving=boat&&!boat.sea&&!follow.firstPerson?1-T.MathUtils.smoothstep(pier.x-p.x,0,65):0;
    const targetYaw=boat?.yacht?-boat.heading:porch&&!follow.firstPerson?.18:boat&&!follow.firstPerson?-boat.course-.86*arriving:-p.heading;
    if(follow.snap)follow.yaw=targetYaw;
    if(follow.firstPerson&&!p.guide&&!boat)follow.yaw=-p.heading;
    else follow.track(targetYaw,dt,true,6.8);
    this.sound.tick(p,gust,this.nest,this.animals.kites,follow.yaw);
    // Let the crown come into view when slowing to land. Leave manual
    // look and passing flights alone.
    const landingTree=!follow.manual&&!p.guide&&!p.grounded&&!p.leavingTree&&
      (p.perch||(p.branch&&Math.abs(p.speed)<4));
    this.branchLook=mix(this.branchLook,landingTree?1:0,1-Math.exp(-dt*4));
    const sky=skyView(p.y);
    camera.far=sky.fade===1?skyDepth+10:2200;camera.near=.15;
    if(follow.firstPerson){
      this.avoid=0;
      // Let the helmsman see the water over the bow seats, even under a bridge.
      const height=follow.eyeHeight*actor.scale.y+MIAOWL_SCALE*(actor.position.y-.51*this.wet)+(boat ? .7 : 0);
      const clearance=p.y-this.world.above(p.x,p.z);
      const high=smoothHeight(clearance);
      const fishing=nearWater*(1-clamp(Math.abs(p.speed)/15,0,1));
      const below=this.interaction?.kind==='chimney'?1.16:0;
      const tilt=ski ? .13-ski.look : .10+.21*high+Math.max(.76*this.divePose,.72*fishing,below,.84*this.branchLook);
      const air=flying?{time:p.time,wing:p.wing,turn:p.turn,speed:p.groundSpeed,
        rise:p.rise,glide:this.glide,gust,guide:!!route,upperSky:sky.high}:null;
      // Lean with the slope so the tips stay near the bottom of the view.
      // Only the eye moves. The bindings and tracks remain at the feet.
      let eyeBase=p,eyeHeight=height;
      if(ski){
        const lean=-ski.look*.92,reach=height*Math.sin(lean);
        eyeBase=this.look.set(p.x+Math.sin(p.heading)*reach,p.y,p.z-Math.cos(p.heading)*reach);
        eyeHeight*=Math.cos(lean);
      }
      follow.eyes(eyeBase,dt,eyeHeight+.18*swing.y+.025*this.wet*Math.sin(3.52*p.time),tilt,air);
    }else{
      const portrait=camera.aspect<.85;
      // Keep the chase camera outside the cabin while walking down the ramp.
      const deck=ship&&p.grounded&&Math.abs(p.y-ship.y)<4.25&&aboard(ship,p.x,p.z);
      const ramp=deck&&Math.abs(deck.x)<5&&deck.z< -6&&deck.z>(ship.port&&!ship.port.field?-27:-7);
      const gap=ramp?-deck.z:0,back=Math.cos(follow.viewYaw+(ship?.yaw||0));
      const sweep=ctrl.flip?.sideView||0;
      const yaw=follow.viewYaw+sweep*1.15;
      const arm=[5.2,7.4,14.6][view]+sweep*(portrait?6.5:10)+(portrait?1.23:0)+apparentSpeed(p)*.038+nearWater*(portrait?5.4:3.25);
      const range=ramp&&back>0?Math.min(arm,Math.max(1,gap+.32)/back):arm;
      const base=[.12,.188,.69][view]+.12*smoothHeight(p.y-64)+(ramp&&ship.port&&!ship.port.field?.34*clamp((27-gap)*.2,0,1)*Math.max(0,back):0);
      const overview=view===2;
      const horizon=boat?(overview?.61:.335):ski&&!follow.manual?clamp(base-.58*ski.look,-.28,1.24):overview?mix(base,1.12,sky.high):base;
      let tilt=follow.chaseTilt(horizon+.53*this.divePose+.59*nearWater+.48*this.branchLook+(p.guide?.home||this.interaction?.kind==='chimney'?.39:0),-.67,1.33+.21*sky.high);
      const passage=boat?T.MathUtils.smoothstep(boat.gap,range+4,range+29):1;
      if((deck||this.guard.board?.landed)&&(follow.manual||follow.looking)&&tilt<0){
        // Stop at eye level without accumulating a dead zone below deck.
        if(follow.looking)follow.peekPitch-=tilt;else follow.pitch-=tilt;
        tilt=0;
      }
      if(boat)tilt=mix(0,Math.max(tilt,-.055),passage);
      const r=range*Math.cos(tilt);
      this.look.set(p.x,p.y-.4*kick+(boat?.78:1.16)+.36*this.flight-nearWater*1.13+(portrait?.25:0),p.z);
      if(boat){
        this.look.x+=.7*Math.sin(boat.heading);
        this.look.z-=.7*Math.cos(boat.heading);
      }
      const x=p.x+Math.sin(yaw)*r,z=p.z+Math.cos(yaw)*r;
      // Check the entire sightline. Rise immediately to avoid occlusion,
      // ease back down after passing the canopy.
      const dy=Math.sin(tilt)*range;
      let extra=0;
      for(let j=1;j<=5;j++){
        const t=j/5;
        const h=boat&&passage<1?0:this.world.above(mix(p.x,x,t),mix(p.z,z,t),null,p.perch)+.68;
        extra=Math.max(extra,(h-this.look.y)/t-dy);
      }
      this.avoid=Math.max(extra,this.avoid*Math.exp(-dt*4.8));
      // Pitch upward along this line instead of zooming far away from Miaowl.
      // Never extend beyond the tested segment when looking up a slope.
      const scale=Math.min(1,range/Math.hypot(r,dy+this.avoid));
      camera.position.set(mix(p.x,x,scale),this.look.y+(dy+this.avoid)*scale,mix(p.z,z,scale));
      const skyFov=overview?58:portrait?62:clamp(48*1.78/camera.aspect,40,48);
      camera.fov=mix((portrait?62:52)+apparentSpeed(p)*.17,skyFov,sky.high);
      if(ski&&!follow.manual)camera.fov+=12;
      follow.frameFlight(player.position,this.look);
      camera.lookAt(this.look);
      if(ski&&!follow.manual)camera.rotateX(T.MathUtils.smoothstep(-ski.look,.1,.85)*.14);
      camera.updateProjectionMatrix();follow.snap=false;
    }
    if(follow.firstPerson||p.guide||!p.grounded||forward||turn||up||follow.manual)this.showHome=0;
    if(this.showHome>0){
      this.showHome=Math.max(0,this.showHome-dt);
      const blend=T.MathUtils.smoothstep(this.showHome,0,1.6);
      const depth=13*Math.max(1,.98/camera.aspect);
      const arc=.27+.035*this.showHome;
      camera.position.lerp(this.look.set(p.x+Math.sin(arc)*depth,p.y+5,p.z+Math.cos(arc)*depth),blend);
      camera.lookAt(p.x,p.y+mix(1.16,3.7,blend),p.z);
    }
    if(!follow.firstPerson){
      this.deckBoom??={};
      if(!follow.onFoot||this.deckBoom.mode!==view)this.deckBoom.range=null;
      this.deckBoom.mode=view;
      this.deckBoom.manual=(follow.manual||follow.looking)&&p.grounded;
      safeView(camera,p,ship,japan?this.world.above:this.world.groundAt,this.deckBoom,dt);
    }else{
      this.deckBoom=null;
      clearTerrain(camera,p,japan?this.world.above:this.world.groundAt,true);
    }
    if(boat?.yacht)this.yacht.view(camera,follow,player,key,joy,dt);
    if(this.guard.board?.landed)this.guard.boardCamera(camera,follow);
    if(this.nest.aboard&&p.grounded&&this.nest.estate.dock.motion){
      const m=this.nest.estate.dock.motion;
      camera.rotateZ(m.bank*.5);camera.rotateX(m.pitch*.44);
    }
    if(this.nest.data){
      camera.updateMatrixWorld();
      this.nest.updateCover(camera,player.position,!follow.firstPerson);
      this.nest.estate.cover(camera,player.position,!follow.firstPerson);
    }
    if(this.startLesson){
      const h=homes[0],host=this.village.huts[0].person.g;
      host.position.set(-1.08,0,9.7);
      host.rotation.y=Math.atan2(2.22,.91);
      // Frame both characters in the space to the left of the notebook.
      if(!follow.firstPerson&&innerWidth>=1000){
        camera.position.set(h.x,h.y+2.04,h.z+15.72);
        camera.lookAt(h.x,h.y+.91,h.z+10.2);
        camera.fov=40;
        camera.setViewOffset(innerWidth,innerHeight,innerWidth*.235,0,innerWidth,innerHeight);
      }
    }
    const hull=this.nest.estate.ship;
    if(hull?.far?.root.visible){
      if(ridgeBlocksShip(camera.position,hull.root.position))hull.far.root.visible=false;
      else projectHull(hull,camera.position);
    }
    this.world.drawView(camera,p);
    this.upperSky(camera,p,sky,this.light.mode);
    this.light.tick(dt,p,sky);
    if(p.time-this.lastUI>.09){this.renderUI();this.lastUI=p.time}
  }
}
// A small pool of short-lived, faceted feathers. Old positions stay in
// world space, so the trail bends through corners and never moves the player.
function feathers(scene){
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(24*18),3);
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
  const group=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffdc63,side:T.DoubleSide}));
  group.frustumCulled=false;group.visible=false;scene.add(group);
  const motes=Array.from({length:24},()=>({life:0}));
  let cursor=0,wait=0;
  return {clear(){group.visible=false;for(const m of motes)m.life=0},
    tick(p,dt,on){
      if(!on){if(group.visible)this.clear();return}
      wait-=dt;
      if(wait<=0&&p.groundSpeed+Math.abs(p.rise)>1){
        const side=(cursor%2?1:-1)*1.12;
        const m=motes[cursor++%motes.length];wait=.045;
        m.x=p.x+side*Math.cos(p.heading);m.z=p.z+side*Math.sin(p.heading);m.y=p.y+.85;m.life=1;
      }
      let i=0;
      for(const m of motes){
        m.life=Math.max(0,m.life-dt);if(!m.life)continue;
        const w=.114*m.life,a=8*m.life,x=m.x+Math.sin(a)*.18,z=m.z,y=m.y+m.life-.8;
        const dx=Math.cos(a)*w,dz=Math.sin(a)*w;
        pos.setXYZ(i++,x-dx,y,z-dz);pos.setXYZ(i++,x,y+2*w,z);pos.setXYZ(i++,x+dx,y,z+dz);
        pos.setXYZ(i++,x-dx,y,z-dz);pos.setXYZ(i++,x,y-2*w,z);pos.setXYZ(i++,x+dx,y,z+dz);
      }
      group.visible=i>0;geo.setDrawRange(0,i);pos.needsUpdate=true;
    }};
}
function smoothHeight(h){const t=clamp((h-3)/15,0,1);return t*t*(3-2*t)}
