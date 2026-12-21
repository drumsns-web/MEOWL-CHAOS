import {MIAOWL_SCALE} from './physics.mjs';
import {keyName,mousePilot} from './bindings.mjs';
import { MathUtils, Vector3, Mesh, MeshBasicMaterial } from './vendor/three.module.min.js';

export const modes = ['近接', '三人称', '俯瞰', '一人称'];
// A vertical loop in the original flight plane. Physics and rendering
// sample the same angle, with more airspeed on the lower arc.
// At cruising speed the loop spans about 55 m, at full boost about 78 m.
export function skyLoopRadius(speed,space){
  const r=Math.min(16+.65*Math.min(35,Math.abs(speed)),space*.5);
  return r>=12?r:0;
}
export class Somersault{
  constructor(){this.center=new Vector3();this.axis=new Vector3();this.origin=new Vector3();this.reset()}
  reset(){this.running=false;this.angle=this.tuck=this.age=0}
  start(canFly,track,p,heading=0,radius=6,clear=()=>true){
    if(!canFly||this.running||radius<1.25)return false;
    this.reset();this.track=track;this.heading=heading;
    this.dx=Math.sin(heading);this.dz=-Math.cos(heading);
    if(p)this.origin.copy(p);
    this.clear=clear;
    // Try progressively tighter loops, checking every chord against the
    // scenery. Recheck while flying in case a moving ship crosses the arc.
    const minimum=radius>=12?Math.max(12,radius*.6):Math.max(1.25,radius*.43);
    for(let r=radius;r>=minimum;r*=.8){
      this.radius=r;
      let prev=this.origin,i=1;
      const n=Math.max(48,Math.ceil(2*Math.PI*r/.32));
      for(;i<=n;i++){
        const next=this.point(2*Math.PI*i/n);
        if(!clear(next,prev))break;
        prev=next;
      }
      if(i>n){
        this.running=true;this.duration=r<3?1.95:r<12?2.85:3.7+.07*r;
        return true;
      }
    }
    return false;
  }
  // Ease out to a three-quarter profile while keeping the horizon level.
  // A tracked view instead rides the tangent all the way through the loop.
  get sideView(){
    if(!this.running||this.track||this.radius<12)return 0;
    return MathUtils.smoothstep(Math.min(this.age,this.duration-this.age),0,1.45);
  }
  point(a){
    const d=this.radius*Math.sin(a),o=this.origin;
    return {x:o.x+d*this.dx,y:o.y+this.radius*(1-Math.cos(a)),z:o.z+d*this.dz};
  }
  advance(dt,airborne,p){
    if(!this.running)return;
    if(!airborne){this.reset();return}
    this.age+=dt;
    const u=Math.min(1,this.age/this.duration),a=2*Math.PI*u;
    this.angle=a+.23*Math.sin(a);
    this.tuck=Math.sin(Math.PI*u)**2;
    if(p){
      const next=this.point(this.angle);
      if(!this.clear(next,p)){this.reset();return false}
      p.x=next.x;p.y=next.y;p.z=next.z;
    }
    if(u>=1)this.reset();
    return true;
  }
  pose(model,height){
    model.rotation.x=-this.angle;
    model.position.set(0,height*(1-Math.cos(this.angle)),height*Math.sin(this.angle));
  }
  view(camera,player,firstPerson,ground){
    if(!this.running||!this.track)return;
    if(!firstPerson){
      this.center.copy(player.position);this.center.y+=.82;
      this.axis.set(1,0,0).applyQuaternion(camera.quaternion);
      const pos=camera.position;
      pos.sub(this.center).applyAxisAngle(this.axis,this.angle).add(this.center);
      const bottom=ground(pos.x,pos.z)+.43;
      if(pos.y<bottom&&pos.y<this.center.y){
        const k=MathUtils.clamp((this.center.y-bottom)/(this.center.y-pos.y),.14,1);
        pos.lerp(this.center,1-k);
      }
    }
    camera.rotateX(this.angle);camera.updateMatrixWorld();
  }
}
const firstPersonMode=modes.indexOf('一人称');
const key='miaowl-camera-v3';
export const deltaAngle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// Test the segment from the body to the camera against a conservative
// bounding cylinder. Missing it costs no extra draw calls.
export function crossesCover(eye,body,center,radius,low,high){
  const dx=eye.x-body.x,dy=eye.y-body.y,dz=eye.z-body.z;
  const x=center.x-body.x,z=center.z-body.z;
  const t=MathUtils.clamp((x*dx+z*dz)/Math.max(.00001,dx*dx+dz*dz),0,1);
  return Math.max(eye.y,body.y)+1.25>=center.y+low&&Math.min(eye.y,body.y)-1.25<=center.y+high&&
    (x-t*dx)**2+(z-t*dz)**2<=(radius+1.65)**2;
}

// Keep the roof, poles and rim in the scene. Where the view crosses Miaowl,
// blend just the nearest surface once, even in a stack of overlapping leaves.
export function cameraCover(group,center,radius,low,high){
  const body=new Vector3(),view=new Vector3(),parts=[];
  let active=false;
  function prepare(){
    const variants=new Map();
    for(const mesh of group.children){
      if(!mesh.isMesh)continue;
      const base=mesh.material;
      if(!variants.has(base)){
        const depth=new MeshBasicMaterial({side:base.side,transparent:true,colorWrite:false,depthWrite:true});
        depth.forceSinglePass=true;depth.userData.coverPass='depth';
        const surface=base.clone();
        surface.transparent=true;surface.depthWrite=false;surface.forceSinglePass=true;
        surface.userData.coverPass='color';
        surface.onBeforeCompile=shader=>{
          shader.uniforms.bodyCenter={value:view};
          shader.vertexShader='varying vec3 coverPoint;\n'+shader.vertexShader.replace(
            '#include <project_vertex>', '#include <project_vertex>\ncoverPoint=mvPosition.xyz;');
          shader.fragmentShader='varying vec3 coverPoint; uniform vec3 bodyCenter;\n'+shader.fragmentShader.replace(
            '#include <opaque_fragment>',`
              vec2 offset=coverPoint.xy*(bodyCenter.z/coverPoint.z)-bodyCenter.xy;
              float front=smoothstep(-.24,.34,coverPoint.z-bodyCenter.z);
              diffuseColor.a*=1.-.74*front*(1.-smoothstep(.72,1.42,length(offset)));
              #include <opaque_fragment>`);
        };
        variants.set(base,{depth,surface});
      }
      const {depth,surface}=variants.get(base);
      const pass=new Mesh(mesh.geometry,depth);pass.renderOrder=6;
      mesh.add(pass);
      parts.push({mesh,base,pass,surface,order:mesh.renderOrder});
    }
  }
  return (camera,feet,enabled=true)=>{
    body.copy(feet);body.y+=1.05;
    const next=enabled&&crossesCover(camera.position,body,center,radius,low,high);
    if(next)view.copy(body).applyMatrix4(camera.matrixWorldInverse);
    if(next===active)return;
    active=next;
    if(!parts.length)prepare();
    for(const {mesh,base,pass,surface,order} of parts){
      pass.visible=active;
      mesh.material=active?surface:base;
      mesh.renderOrder=active?7:order;
    }
  };
}

// Mouse deltas displace a virtual stick. Its position commands a rate, so
// input is independent of the browser's mouse event frequency.
export class MouseStick {
  constructor(gauge=null){
    this.gauge=gauge;
    this.dot=gauge?.querySelector('#pilotDot');
    this.line=gauge?.querySelector('line');
    this.label=gauge?.querySelector('span');
    this.reset();
  }
  reset(){
    this.x=this.y=this.turn=this.lift=this.pitch=this.idle=this.turnIdle=0;
    this.dragging=false;
    if(this.gauge&&!this.gauge.hidden)this.gauge.hidden=true;
  }
  push(dx,dy,dragging=false){
    if(!Number.isFinite(dx)||!Number.isFinite(dy)||(!dx&&!dy))return;
    this.x+=dx;this.y+=dy;
    if(dx)this.turnIdle=0;
    this.idle=0;this.dragging=dragging;
  }
  release(options){
    if(options.holdMode==='center'){this.reset();return}
    this.dragging=false;
    if(options.holdMode==='pitch')this.x=0;
    this.sample(0,options);
  }
  sample(dt,options){
    if(!options.enabled){this.reset();return}
    // Suppress tiny unintended motions on each axis. Deflected drags stay
    // put until released, even when the locked mouse uses spring return.
    // Keep seven pixels of jitter tolerance at every sensitivity. Lower
    // settings allow a longer physical stroke without limiting full lift.
    const maxY=7+9300/(options.liftPct??100);
    // A sideways sweep must not erode the stored climb angle. Only
    // normalise the indicator, except in the original spring-return mode.
    const spring=options.holdMode==='center';
    if(spring){
      const radius=Math.max(1,Math.hypot(this.x/100,this.y/maxY));
      this.x/=radius;this.y/=radius;
    }else{
      this.x=MathUtils.clamp(this.x,-100,100);
      this.y=MathUtils.clamp(this.y,-maxY,maxY);
    }
    const axis=(v,limit)=>Math.sign(v)*MathUtils.clamp((Math.abs(v)-7)/(limit-7),0,1);
    this.turn=axis(this.x,100)||0;
    this.lift=axis(this.y,maxY)*(options.invert?1:-1)||0;
    this.pitch=this.lift*MathUtils.degToRad(options.maxPitch??85);
    if(this.gauge){
      const hide=!this.turn&&!this.lift;
      if(this.gauge.hidden!==hide)this.gauge.hidden=hide;
      if(!hide){
        const scale=31/Math.max(1,Math.hypot(this.x/100,this.y/maxY));
        const x=(this.x*scale/100).toFixed(1),y=(this.y*scale/maxY).toFixed(1);
        this.dot.setAttribute('cx',x);this.dot.setAttribute('cy',y);
        this.line.setAttribute('x2',x);this.line.setAttribute('y2',y);
        const degrees=Math.round(Math.abs(MathUtils.radToDeg(this.pitch)));
        const vertical=this.lift>0?(degrees>=60?'急上昇':'上昇'):this.lift<0?(degrees>=60?'急降下':'下降'):'';
        const held=options.holdMode==='stay'||(!spring&&this.lift);
        const label=[this.turn>0?'右旋回':this.turn<0?'左旋回':'',vertical?vertical+' '+degrees+'°':''].filter(Boolean).join(' ・ ')+(held?'　'+keyName('KeyX')+' で中立':'');
        if(this.label.textContent!==label)this.label.textContent=label;
      }
    }
    if(options.holdMode==='stay'||this.dragging||(!this.x&&(!spring||!this.y)))return;
    const idle=spring?this.idle:this.turnIdle;
    const relax=Math.min(dt,Math.max(0,idle+dt-.22));
    this.idle+=dt;this.turnIdle+=dt;
    const factor=Math.exp(-relax*7.5);
    this.x*=factor;
    if(Math.abs(this.x)<.5)this.x=0;
    if(spring){
      this.y*=factor;
      if(Math.abs(this.y)<.5)this.y=0;
    }
  }
}

export class FollowCamera {
  constructor(camera,surface,button,canMove,onChange,onAction,canPilot=()=>false) {
    this.camera=camera;this.surface=surface;
    this.canPilot=canPilot;
    this.stick=new MouseStick(document.getElementById('pilotGauge'));
    this.home=document.getElementById('recenter');
    this.home.onclick=()=>this.recenterView();
    this.button=button;
    this.canMove=canMove;
    this.onChange=onChange;
    this.anchor=new Vector3();
    this.focus=new Vector3();
    this.obstacles=[];
    this.mode=1;
    try {
      const name=localStorage.getItem(key);
      if(modes.includes(name)) this.mode=modes.indexOf(name);
    } catch {}
    this.reset();
    this.drawLabel();
    button.onclick=()=>this.next();
    document.querySelectorAll('[data-view]').forEach((b,i)=>b.onclick=()=>this.select(i));
    surface.style.touchAction='none';
    surface.addEventListener('contextmenu',e=>e.preventDefault());
    surface.addEventListener('pointerdown',e=>{
      if(!canMove()||this.pointer!==null||e.button>2)return;
      if(document.pointerLockElement===surface)return;
      if(e.button===1)e.preventDefault();
      this.pointer=e.pointerId;
      this.x=e.clientX;this.y=e.clientY;
      this.pressedAt=e.timeStamp;
      this.drag=false;
      surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
      if(this.pointer!==e.pointerId||!canMove())return;
      const dx=e.clientX-this.x,dy=e.clientY-this.y;
      if(!this.drag&&Math.hypot(dx,dy)<6)return;
      this.drag=true;
      if(e.pointerType==='mouse')this.mouseMotion(dx,dy,true);
      else this.orbit(dx,dy);
      this.x=e.clientX;this.y=e.clientY;
    });
    surface.addEventListener('pointerup',e=>{
      if(this.pointer!==e.pointerId)return;
      this.pointer=null;
      if(this.stick.dragging)this.stick.release(mousePilot);
      // Touch actions have dedicated buttons, leaving the entire view free to swipe.
      if(canMove()&&e.pointerType==='mouse'&&!this.drag&&e.timeStamp-this.pressedAt<450
         &&Math.hypot(e.clientX-this.x,e.clientY-this.y)<6)onAction(e.button);
    });
    for(const type of ['lostpointercapture','pointercancel']){
      surface.addEventListener(type,e=>{
        if(this.pointer===e.pointerId){this.pointer=null;this.stick.reset()}
      });
    }
    document.addEventListener('mousemove',e=>{
      if(canMove()&&document.pointerLockElement===surface)this.mouseMotion(e.movementX,e.movementY);
    });
    document.addEventListener('mousedown',e=>{
      if(canMove()&&document.pointerLockElement===surface){e.preventDefault();onAction(e.button)}
    });
    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===surface;
      this.pointer=null;
      this.stick.reset();
      this.showHome();
    });
    document.addEventListener('pointerlockerror',()=>this.dragHint());
  }
  dragHint(){this.onChange(mousePilot.enabled?'飛行中はドラッグで操縦できます':'ドラッグで見回せます')}
  // Free look is a rendering offset only. The stick, flight yaw and
  // camera-relative movement all stay independent of the inspection angle.
  get viewYaw(){return this.yaw+this.peekYaw}
  get viewPitch(){return this.pitch+this.peekPitch}
  get wideLook(){return mousePilot.wideLook&&(this.mouseView||this.looking||!!this.peekPitch)}
  // Measure pitch from the current chase angle, including camera assists
  // near water. Avoid crossing the vertical where lookAt would flip.
  cameraTilt(base,min,max,wideMin=-1.48,wideMax=1.48){
    this.mouseMin=wideMin-base;
    this.mouseMax=wideMax-base;
    const pitch=base+this.viewPitch;
    return this.wideLook?MathUtils.clamp(pitch,wideMin,wideMax):MathUtils.clamp(pitch,min,max);
  }
  clearPilot(keepStick=false){
    if(!keepStick)this.stick?.reset();
    const wasLooking=this.looking;
    this.looking=false;
    this.peekYaw=this.peekPitch=0;
    if(wasLooking)this.showHome();
  }
  toggleFlightLook(){
    if(!this.looking)this.stick.reset();
    this.holdLook(!this.looking);
  }
  holdLook(down){
    if(this.looking===down)return;
    if(down)this.stick.release(mousePilot);
    this.looking=down;
    this.showHome();
  }
  mouseMotion(dx,dy,dragging=false){
    const lookY=dy*mousePilot.lookPct/100*(mousePilot.lookInvert?-1:1);
    if(this.airship||(this.onFoot&&!this.looking)||!mousePilot.enabled){this.orbit(dx,lookY,true);return}
    if(this.looking){
      this.peekYaw=deltaAngle(0,this.peekYaw-dx*(this.firstPerson?.0045:.007));
      const pitch=this.peekPitch+lookY*.004;
      this.peekPitch=this.wideLook?this.limitMousePitch(pitch+this.pitch)-this.pitch:
        MathUtils.clamp(pitch,-1.74,1.52);
    }else if(this.canPilot())this.stick.push(dx,dy,dragging);
  }
  sampleStick(dt){
    if(!this.looking&&(this.peekYaw||this.peekPitch)){
      const decay=Math.exp(-dt*13);
      this.peekYaw=Math.abs(this.peekYaw)<.001?0:this.peekYaw*decay;
      this.peekPitch=Math.abs(this.peekPitch)<.001?0:this.peekPitch*decay;
    }
    const s=this.stick;
    if(!mousePilot.enabled||this.onFoot||this.airship||!this.canPilot()){
      if(s.x||s.y||s.turn||s.lift||s.dragging)s.reset();
      return;
    }
    if(this.looking)return;
    s.sample(dt,mousePilot);
    if((s.turn||s.lift)&&this.manual){
      this.manual=false;this.align=true;this.showHome();
    }
  }
  get firstPerson(){return this.mode===firstPersonMode}
  showHome(){
    if(!this.home)return;
    this.home.hidden=!this.manual&&!this.locked&&!this.looking;
    this.home.classList.toggle('locked',!!this.locked);
    const hint=this.onFoot||this.airship?'マウスで見回す　':mousePilot.enabled?(this.looking?keyName('KeyL')+' で操縦に戻る　':keyName('KeyL')+' で見回す　'):'';
    this.home.textContent=this.locked?hint+'Esc マウス解除':this.firstPerson||this.cockpit?'正面に戻す':'背後に戻す';
  }
  limitMousePitch(pitch){
    return MathUtils.clamp(pitch,this.mouseMin,this.mouseMax);
  }
  orbit(dx,dy,mouse=false){
    if(!dx&&!dy)return;
    this.mouseView=mouse;
    const yaw=-dx*(this.firstPerson?.0045:.007);
    this.yaw+=yaw;
    if(this.firstPerson)this.lookTurn+=yaw;
    if(this.cockpit)this.pitch=MathUtils.clamp(this.pitch+dy*.004,-1.60,1.49);
    else if(this.wideLook)this.pitch=this.limitMousePitch(this.pitch+dy*.004);
    else if(this.firstPerson){
      const bias=this.eyeTilt||0;
      this.pitch=MathUtils.clamp(this.pitch+dy*.004,-1.45-bias,1.53-bias);
    }else this.pitch=MathUtils.clamp(this.pitch+dy*.004,-.94,1.17);
    this.align=false;
    if(!this.manual){this.manual=true;this.showHome()}
  }
  center(keepStick=false){
    this.clearPilot(keepStick);
    this.manual=false;this.align=true;this.pointer=null;
    this.showHome();
  }
  // X and the on-screen button reset the view without changing input modes.
  recenterView(){
    const looking=this.looking;
    this.center();
    if(looking)this.holdLook(true);
  }
  track(target,dt,chase,rate=4.1){
    // A chosen orbit stays put until the player requests a new view.
    if(this.manual||this.pointer!==null&&!this.stick?.dragging&&!this.looking)return;
    if(!chase&&!this.align)return;
    const turn=deltaAngle(this.yaw,target);
    const k=this.align?16:rate;
    const decay=Math.exp(-dt*k);
    this.yaw+=turn*(1-decay);
    this.pitch*=decay;
    if(Math.abs(turn*decay)<.005&&Math.abs(this.pitch)<.005){
      this.yaw+=turn*decay;this.pitch=0;this.align=false;
    }
  }
  captureOnStart(event){
    if(event?.pointerType==='touch'||matchMedia('(pointer:coarse)').matches)return;
    if(document.pointerLockElement!==this.surface)this.toggleLook();
  }
  toggleLook(){
    if(document.pointerLockElement===this.surface){document.exitPointerLock();return}
    const fallback=()=>this.dragHint();
    try{
      if(!this.surface.requestPointerLock)return fallback();
      this.surface.requestPointerLock()?.catch(fallback);
    }catch{fallback()}
  }
  reset(){
    this.clearPilot();
    this.onFoot=false;
    this.mouseView=false;this.mouseMin=-1.54;this.mouseMax=1.54;
    this.resetFlightView();
    this.lookTurn=this.eyeTilt=0;
    this.yaw=this.pitch=0;
    this.airFrame=0;
    this.manual=false;
    this.showHome();
    this.pointer=null;this.align=false;
    this.inputYaw=0;
    this.moving=false;
    this.snap=true;
  }
  drawLabel(){
    const label=modes[this.mode];
    this.button.textContent=label;
    this.button.title=label+'視点　次は'+modes[(this.mode+1)%modes.length]+' ('+keyName('KeyV')+')';
    this.button.setAttribute('aria-label','視点切替　現在は'+label);
    document.querySelectorAll('[data-view]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===this.mode)));
  }
  next(){this.select((this.mode+1)%modes.length)}
  select(id){
    if(!modes[id])return;
    const keep=mousePilot.enabled&&mousePilot.holdMode!=='center'&&this.canPilot();
    // Switching through the head must not interpolate through the model.
    if(this.firstPerson||id===firstPersonMode){
      this.snap=true;
      const slope=this.flightPitch;
      this.resetFlightView();
      if(keep)this.flightPitch=slope;
      this.lookTurn=this.pitch=this.eyeTilt=0;
    }
    this.mode=id;
    this.center(keep);
    this.moving=false;
    this.drawLabel();
    try{localStorage.setItem(key,modes[id])}catch{}
    this.onChange(modes[id]);
  }
  // Hold the movement frame while a direction is held. Turning the camera
  // automatically must never turn a straight run into a circle.
  direction(mx,mz,out,pilotYaw=null){
    const moving=Math.hypot(mx,mz)>.01;
    const heading=Math.atan2(mx,mz);
    this.strafe=MathUtils.clamp(mx,-1,1);
    if(pilotYaw!==null||this.firstPerson||!moving||!this.moving||Math.abs(deltaAngle(this.heading,heading))>.55){
      this.inputYaw=pilotYaw??this.yaw;
      this.heading=heading;
    }
    this.moving=moving;
    const c=Math.cos(this.inputYaw),s=Math.sin(this.inputYaw);
    out.set(mx*c+mz*s,0,-mx*s+mz*c);
    if(out.lengthSq()>1)out.normalize();
  }
  resetFlightView(){
    this.flightPitch=0;
    this.strafe=this.eyeTurn=this.eyeBank=this.eyeLift=this.eyeNod=this.eyeDrift=0;
  }
  // Flight follows the commanded slope. No camera rotation is fed back
  // into the stick. Ease out if a roof, the ground or the ceiling stops us.
  trackPitch(dt,pitch,rise,speed){
    const angle=pitch*rise>0?Math.sign(pitch)*Math.min(Math.abs(pitch),Math.atan2(Math.abs(rise),Math.abs(speed))):0;
    this.flightPitch=MathUtils.damp(this.flightPitch,angle,19,dt);
    if(!angle&&Math.abs(this.flightPitch)<.001)this.flightPitch=0;
  }
  flightTilt(base,first=false){
    const a=this.flightPitch;
    if(!a)return base;
    // Keep some distance above the tail in chase view and leave the
    // overhead map view stable. At eye level look along the flight path.
    if(!first&&this.mode===2)return base;
    return base*(1-MathUtils.smoothstep(Math.abs(a),0,1.38))-a*(first?1:.86);
  }
  chaseTilt(base,min,max){
    return this.cameraTilt(this.flightTilt(base),this.flightPitch?-1.43:min,this.flightPitch?1.43:max);
  }
  // Use the same stroke phase as the wings. Keep these offsets separate
  // from yaw, pitch and collision coordinates so the controls stay precise.
  flightView(dt,air){
    let roll=0,lift=0,nod=0,drift=0;
    if(air){
      const {time,wing,turn,speed,rise,glide=0,gust=.4,guide=false}=air;
      const fast=MathUtils.smoothstep(speed,0,23);
      // Positive steering turns to the right. The camera's local right
      // axis must point down on that side. Looking around on a guided
      // flight is independent of the actual turn.
      // Spread a short swipe over a few frames before limiting the angle.
      this.eyeTurn=guide?0:MathUtils.damp(this.eyeTurn,-this.lookTurn/Math.max(dt,1/240),12,dt);
      const bank=MathUtils.clamp((turn+this.eyeTurn)*(.098+.124*fast),-.39,.39);
      const breeze=(.58+.57*gust)*(1-.33*fast);
      const sway=breeze*(Math.sin(1.57*time)+.32*Math.sin(2.79*time+1.3));
      const stroke=1-.88*glide;
      roll=-bank+.026*sway;
      drift=.105*sway;
      lift=.092*stroke*Math.cos(wing)+.074*breeze*Math.sin(2.42*time+.24);
      nod=.018*stroke*Math.cos(wing-.53)+.012*breeze*Math.sin(2.42*time)
        +.105*MathUtils.clamp(rise/14,-1,1);
    }else this.eyeTurn=0;
    const ease=(v,target,k)=>{
      const next=MathUtils.damp(v,target,k,dt);
      return !air&&Math.abs(next)<.0004?0:next;
    };
    this.eyeBank=ease(this.eyeBank,roll,air?6.3:10);
    this.eyeDrift=ease(this.eyeDrift,drift,9);
    this.eyeLift=ease(this.eyeLift,lift,16);
    this.eyeNod=ease(this.eyeNod,nod,11);
  }
  eyes(feet,dt,height,tilt,air=null){
    const cam=this.camera;
    if(cam.view?.enabled)cam.clearViewOffset();
    this.flightView(dt,air);
    tilt=this.flightTilt(tilt,true);
    this.eyeTilt=this.snap?tilt:MathUtils.damp(this.eyeTilt,tilt,this.flightPitch?24:4.8,dt);
    if(this.align){
      this.pitch*=Math.exp(-dt*13);
      if(Math.abs(this.pitch)<.003){this.pitch=0;this.align=false}
    }
    const down=this.cameraTilt(this.eyeTilt,this.flightPitch?-1.53:-1.45,1.53,-1.54,1.54);
    // Soften banking when looking straight down to pick up a fish.
    const level=1-.84*MathUtils.smoothstep(Math.abs(down),.72,1.48);
    const side=level*this.eyeDrift;
    cam.position.set(feet.x+Math.cos(this.viewYaw)*side,feet.y+height+this.eyeLift,feet.z-Math.sin(this.viewYaw)*side);
    cam.rotation.set(MathUtils.clamp(-down+level*this.eyeNod,this.wideLook?-1.54:-1.53,this.wideLook?1.54:this.flightPitch?1.53:1.45),this.viewYaw,
      level*MathUtils.clamp(this.eyeBank,-.41,.41),'YXZ');
    cam.fov=MathUtils.lerp(cam.aspect<.9?80:70,cam.aspect<.9?72:MathUtils.clamp(54*1.78/cam.aspect,44,54),air?.upperSky??0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.getWorldDirection(this.focus).add(cam.position);
    this.snap=false;
    this.lookTurn=0;
  }
  advanceFlight(dt,flying){
    // Wing poses change quickly. Give the camera half a second to follow,
    // including when a short flight is interrupted by a landing.
    this.airFrame=MathUtils.clamp(this.airFrame+dt*(flying?2:-1.65),0,1);
  }
  frameFlight(feet,focus){
    if(this.mode!==0&&this.mode!==1)return;
    // Scale the entire view about the feet, keeping the original FOV and pitch.
    let amount=(1-MIAOWL_SCALE)*MathUtils.smoothstep(this.airFrame,0,1);
    // The long primaries can span almost the entire phone display.
    // Limit the airborne zoom once the tips approach the screen edge.
    if(this.wingReach&&amount>0){
      const cam=this.camera,halfWidth=Math.tan(cam.fov*Math.PI/360)*cam.aspect;
      const minRange=.39+this.wingReach/((this.mode===0?.94:.84)*halfWidth);
      const range=cam.position.distanceTo(focus);
      if(range>0)amount=Math.min(amount,Math.max(0,1-minRange/range));
    }
    this.camera.position.lerp(feet,amount);
    focus.lerp(feet,amount);
  }
  update(position,angle,velocity,dt,t,shake,menu,air=null,pilotYaw=null){
    if(!menu)this.advanceFlight(dt,!!air);
    const cam=this.camera, portrait=cam.aspect<.88, narrow=cam.aspect<1.25;
    if(menu){
      // Off-axis title shot leaves room for the logo without yawing the model.
      const distance=portrait?Math.max(6.75,3.30/cam.aspect):Math.max(6.3,10.25/cam.aspect);
      this.focus.set(position.x,position.y+1.52,position.z);
      cam.position.copy(this.focus);
      cam.position.z+=distance;
      cam.position.y+=portrait?.60:.37;
      cam.fov=portrait?54:39;
      // Leave the face above all four mode buttons on short portrait screens.
      const titleOffset=innerHeight*.278+MathUtils.clamp(47+(840-innerHeight)*.28,35,85);
      cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.214,portrait?titleOffset:0,innerWidth,innerHeight);
      this.snap=true;
    } else if(this.firstPerson){
      if(pilotYaw!==null)this.yaw=pilotYaw;
      const high=MathUtils.smoothstep(position.y,1.4,7.2);
      this.eyes(position,dt,Math.max(this.eyeHeight,.52-position.y),.14+.44*high,air);
    } else {
      if(cam.view?.enabled)cam.clearViewOffset();
      const chase=this.mode===1, wide=this.mode===2;
      const speed=velocity.length();
      const high=MathUtils.smoothstep(position.y,1.4,7.2);

      this.track(pilotYaw??angle-Math.PI,dt,pilotYaw!==null||chase&&speed>.7);
      const damp=(old,to,k)=>this.snap?to:MathUtils.damp(old,to,k,dt);
      const boost=MathUtils.smoothstep(speed,4.9,8);
      this.distance=damp(this.distance,wide?22.5:chase?(portrait?7.5:6.28)+.45*boost+2.6*high:12.15,7);
      this.tilt=damp(this.tilt,this.chaseTilt(wide?.735:chase?.29+high*.26:.54+high*.13,-.46,1.36),this.flightPitch?20:9);
      this.height=damp(this.height,chase?1.38:1.03,9);
      cam.fov=damp(cam.fov,(portrait?58:chase?52:44)+boost*3,7);
      cam.updateProjectionMatrix();
      const u=Math.sin(this.viewYaw),v=Math.cos(this.viewYaw);
      // Follow vertical motion without pulling the ground out of frame.
      this.anchor.x=damp(this.anchor.x,position.x,14);
      this.anchor.z=damp(this.anchor.z,position.z,14);
      const pitchWeight=MathUtils.smoothstep(Math.abs(this.flightPitch),0,1);
      this.anchor.y=damp(this.anchor.y,position.y*MathUtils.lerp(chase?.84:.74,1,pitchWeight),12);
      this.focus.copy(this.anchor);
      this.focus.y+=this.height;
      const r=this.distance*Math.cos(this.tilt);
      cam.position.set(this.focus.x+u*r,Math.max(.34,this.focus.y+Math.sin(this.tilt)*this.distance),this.focus.z+v*r);
      if(shake>0){
        cam.position.x+=Math.sin(t*55)*shake*.42;
        cam.position.y+=Math.cos(t*53)*shake*.29;
      }
      this.snap=false;
    }
    if(menu||!this.firstPerson){
      if(!menu)this.frameFlight(position,this.focus);
      cam.lookAt(this.focus);
      cam.updateMatrixWorld();
    }
    // Hide only foreground scenery crossing the sightline to Miaowl.
    const dx=cam.position.x-position.x, dz=cam.position.z-position.z;
    for(const {object,radius,roof,cover} of this.obstacles){
      if(cover){cover(cam,position,!menu&&!this.firstPerson);continue}
      if(this.firstPerson){object.visible=true;continue}
      const x=object.position.x-position.x,z=object.position.z-position.z;
      const k=MathUtils.clamp((x*dx+z*dz)/(dx*dx+dz*dz),0,1);
      const h=MathUtils.lerp(position.y+.74*MIAOWL_SCALE,cam.position.y,k);
      object.visible=menu||h>roof||Math.hypot(x-k*dx,z-k*dz)>radius;
    }
  }
}
