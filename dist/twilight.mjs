import {jetMount} from './airframes.mjs';
import * as T from './vendor/three.module.min.js';
import {clamp,random,smooth} from './valley.mjs';
import {keyName} from './bindings.mjs';
import {cabinLights} from './homestead.mjs';
import {aisleY,liftZ,passageBays} from './skyguard.mjs';
import {moonDirection,moonRadius,settingSun,sunDirection,solarShader,solarTexture,solarPixel,solarPixels} from './orbit.mjs';
const nightSun=sunDirection(2),moonDot=nightSun.dot(moonDirection);

// The terrain, characters and houses use different shading models, including
// baked vertex colours. Reconstruct the visible surface from depth once so
// the lantern illuminates the actual contours, even in the software renderer.
const vertexShader=`varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=`
varying vec2 coord;
uniform sampler2D frame,depthMap,sparkles;
uniform mat4 viewWorld,invProjection;
uniform vec3 homes[4],lamp,nest;
uniform vec3 airship;
uniform mat3 hullAxes;
uniform vec4 pendants,galleries[3];
uniform vec4 jet,beacon;
uniform vec3 skyTree,redTower;
uniform float dusk,night,rain,porch,skyFade,cockpit;
uniform int count;
${solarShader}
float lightAt(vec3 q,float scale){
 return max(0.,1.32/(1.+dot(q,q)*scale)-.12);
}
vec3 heavens(vec3 r){
 float horizon=1.-smoothstep(-.09,.55,r.y);
 vec3 orange=mix(vec3(.22,.19,.47),vec3(1.,.61,.34),horizon);
 vec3 navy=mix(vec3(.014,.021,.083),vec3(.105,.172,.31),horizon);
 vec3 sky=mix(orange,navy,night);
 vec2 point=.5+.49*r.xz/(1.+max(0.,r.y));
 float stars=texture2D(sparkles,point).r;
 vec3 moon=vec3(${moonDirection.toArray().join(',')});
 float d=max(0.,1.-dot(r,moon));
 vec3 rim=(r-(1.-d)*moon)/${moonRadius};
 vec3 normal=rim-moon*sqrt(max(0.,1.-dot(rim,rim)));
 float phase=smoothstep(-.08,.08,dot(normal,vec3(${nightSun.toArray().join(',')})));
 vec3 shine=vec3(.29,.49,.91)*(.36/(1.+200.*d))+vec3(1.,.93,.71)*(1.-smoothstep(.001,.0012,d))*phase;
 vec4 sun=solarDisc(r,vec3(${settingSun.toArray().join(',')}),1.);
 sky*=(1.-.49*rain)*(1.-sun.a*(1.-night)*(1.-rain));
 return sky+(1.-rain)*(mix(sun.rgb,shine,night)+stars*night*smoothstep(-.03,.16,r.y)*vec3(.82,.93,1.));
}
void main(){
 vec3 raw=texture2D(frame,coord).rgb;
 vec3 c=pow(max(raw,vec3(0.)),vec3(.45455));
 float depth=texture2D(depthMap,coord).r;
 vec4 eye=invProjection*vec4(coord*2.-1.,depth*2.-1.,1.);
 vec3 ray=mat3(viewWorld)*(eye.xyz/eye.w);
 vec3 p=viewWorld[3].xyz+ray;
 float strength=1.-skyFade;
 vec3 lit=mix(c*vec3(.89,.58,.49)+vec3(.075,.023,.074),c*vec3(.075,.128,.247)+vec3(.008,.014,.053),night);
 if(depth>=.99999994){
    // The orbital shader supplies display-space star and planet colours.
    c=mix(c,raw,skyFade);
    lit=heavens(normalize(ray));
 }else{
    float d=length(ray);
    if(cockpit>.5&&d<3.){gl_FragColor=vec4(c*vec3(1.,.87,.72),1.);return;}
    float glow=lightAt(p-lamp,.205)+lightAt(p-nest,.29);
    float hot=1.-smoothstep(.127,.16,length(p-lamp));
    vec3 rel=p-airship;
    if(abs(rel.x)<24.&&abs(rel.z)<24.&&rel.y>-4.&&rel.y<23.){
      vec3 local=hullAxes*rel;
      float x=abs(local.x),z=local.z,y=local.y;
      vec3 windowOffset=vec3(x-3.52,y-2.03,z-1.56);
      glow+=lightAt(windowOffset,.45)*.78+lightAt(vec3(x*.48,y-3.65,z-.7),.36)*.79;
      bool cabin=y>-.015&&y<4.065&&x<5.96&&z>1.93&&z<11.79;
      if(cabin){
        strength=1.;
        // Mirror the two rows, then fold the four evenly spaced bays.
        float dx=x-pendants.x,dy=y-pendants.y;
        float dz=abs(abs(z-pendants.z)-pendants.w)-.5*pendants.w;
        float radial=dx*dx+dz*dz;
        glow+=.48+.59*lightAt(vec3(dx,dy*.47,dz),.57);
        hot+=.34*lightAt(vec3(dx,dy,dz),2.85);
        if(dy<.039&&radial+dy*dy*2.55<.055)hot+=1.45;
        vec3 shade=vec3(x-5.13,y-1.961,z-pendants.z+.94);
        glow+=.44*lightAt(shade,.96);
        shade.y*=.72;
        if(y<2.17&&dot(shade,shade)<.146)hot+=1.15;
      }
      // Fold all four corridors into a single row of lamps. The light
      // pools follow the actual window spacing on either side of the arch.
      float h=y-(${aisleY}),az=abs(z-${liftZ}),across=min(x,az),along=max(x,az);
      if(h>-.01&&h<2.8&&across<1.52){
        vec4 bay=x>az?galleries[1]:(z>${liftZ}?galleries[0]:galleries[2]);
        if(along>1.53&&along<bay.w){
          strength=1.;
          float pitch=along<bay.x?bay.y:bay.z;
          float off=mod(along-bay.x,pitch)-pitch*.5;
          float dy=h-2.685;
          vec3 q=vec3(across,dy,off);
          glow+=.32+.73*lightAt(q*vec3(.76,.57,1.),.74);
          hot+=.27*lightAt(q,3.2);
          if(abs(dy)<.048&&across<.44&&abs(off)<.135)hot+=1.16;
          float foot=length(vec2(across-1.39,h-.21));
          lit+=vec3(.10,.64,.87)*(.30*lightAt(vec3(foot,0.,0.),19.)+.72*(1.-smoothstep(.033,.066,foot)));
        }else if(along<1.54){
          strength=1.;
          glow+=.52;
        }else if(abs(along-bay.w-2.8)<1.&&across<.89&&h>.95&&h<2.18){
          glow+=.58*lightAt(vec3(across,h-1.77,along-bay.w-2.8),1.3);
        }
      }
      if(y>1.57&&y<4.17&&x<3.06&&z>11.7&&z<18.6)glow+=.67;
      if(y>7.5)glow+=.15+lightAt(vec3(x,y-14.76,abs(z-4.5)-7.2),.24)*.54;
      if(!cabin&&y<1.72&&y>-1.65&&c.r>.73&&c.g>.55&&c.b<.53)hot=max(hot,.55);
    }
    for(int i=0;i<4;i++){
      if(i>=count)break;
      vec3 a=p-homes[i];float x=abs(a.x),z=abs(a.z),y=a.y-2.33;
      if(x>11.||z>13.||abs(y)>6.)continue;
      float u=abs(x-3.62);
      bool glass=abs(y)>.045&&abs(y)<.815&&(
        (abs(z-4.84)<.19&&u>.046&&u<1.045)||
        (abs(x-6.14)<.115&&z>.05&&z<1.55));
      if(glass||abs(a.z-5.16)<.10&&x<.60&&abs(y+.09)<.34) hot=max(hot,.99+.08*y);
      glow+=lightAt(vec3(u,y,z-4.9),.65)*.84+lightAt(vec3(x-6.11,y,z),.64)*.46;
      if(porch>.5){
        vec3 bulb=vec3(x-1.65,y+.17,a.z-5.21);
        if(dot(bulb,bulb)<.094)hot=1.3;
        glow+=lightAt(bulb,.24)*.91+lightAt(vec3(x*.81,a.y,a.z-6.45),.31)*.56;
      }
    }
    lit+=mix(.56,1.,night)*(min(glow,1.25)*(c*vec3(.93,.61,.245)+vec3(.13,.06,.013))+
           hot*vec3(1.06,.82,.38));
    lit=mix(lit,mix(vec3(.89,.48,.39),vec3(.092,.15,.28),night),smoothstep(105.,710.,d)*.83);
 }
 // Light the visible steel and glass after depth reconstruction.
 if(depth<.99999994&&length(ray)>18.){
   vec3 s=p-skyTree,r=p-redTower;
   float fade=1.-smoothstep(1400.,4800.,length(ray));
   if(s.y>6.&&s.y<636.&&length(s.xz)<(s.y<352.?39.:s.y<365.?36.:20.)){
     float deck=max(1.-smoothstep(6.,9.,abs(s.y-348.)),1.-smoothstep(5.,8.,abs(s.y-450.)));
     lit+=mix(vec3(.11,.46,.97)*(.45+.55*c.b),vec3(.94,.8,.58),deck)*fade;
   }
   if(r.y>5.&&r.y<335.&&length(r.xz)<(r.y>137.&&r.y<160.?26.:max(14.,61.-r.y*.28))){
     float band=1.-smoothstep(5.,8.,abs(r.y-148.));
     lit+=mix(vec3(1.,.415,.08)*(.41+.65*c.r),vec3(.98,.81,.63),band)*fade;
   }
 }
 // Only illuminate visible surfaces at the island landmark. Depth also
 // blocks the ten-second flash when the cabin or the hill is in front.
 if(beacon.w>=0.){
   vec3 rel=p-beacon.xyz;
   float radius=length(rel.xz);
   if(radius<9.&&rel.y> -45.&&rel.y<2.){
     float ring=1.-smoothstep(1.5,2.,abs(rel.y+7.94));
     lit+=mix(vec3(.17,.42,.66)*smoothstep(.15,.78,c.r),vec3(.79,.58,.28),ring);
   }
   vec3 offset=beacon.xyz-viewWorld[3].xyz,dir=normalize(ray);
   float along=dot(dir,offset);
   if(along>0.&&along<length(ray)+3.4){
     float glow=length(offset-dir*along)/max(1.,along*.002);
     lit+=vec3(.96,.98,1.)*(.2+beacon.w*1.45)/(1.+glow*glow*.33);
   }
 }
 // Translucent exhaust has no depth of its own. Keep a soft luminous
 // centre after the night pass, stopping at the first opaque surface.
 if(jet.w>0.){
    vec3 source=hullAxes*(viewWorld[3].xyz-airship);
    vec3 dir=hullAxes*normalize(ray);
    vec3 axis=vec3(0.,jet.x,jet.y);
    float len=length(ray);
    for(int i=0;i<2;i++){
       vec3 hub=vec3((i==0?-1.:1.)*${jetMount.x},${jetMount.y},${jetMount.z});
       vec3 v=hub+axis*2.32-source;
       float b=dot(axis,dir);
       float along=clamp((b*dot(v,dir)-dot(v,axis))/max(.0001,1.-b*b),0.,jet.z);
       vec3 q=v+axis*along;
       float t=dot(q,dir);
       if(t<0.||t>len)continue;
       float power=jet.w*(1.-along/jet.z);
       float glow=power*(1.-smoothstep(.02,.4+.78*power,length(q-dir*t)));
       lit+=glow*mix(vec3(.15,.55,1.),vec3(.71,.96,1.),power)*.72;
    }
 }
 gl_FragColor=vec4(mix(c,lit,dusk*strength),1.);
}`;
const key='miaowl-light-v1';
const times=['昼','夕暮れ','夜'];
function skyMap(){
 const data=new Uint8Array(768*768),rnd=random(882);
 for(let i=0;i<2600;i++){
   const x=2+Math.floor(rnd()*764),y=2+Math.floor(rnd()*764),k=x+y*768;
   data[k]=96+rnd()*159;
   if(i<130)for(const n of [1,-1,768,-768]){data[k+n]=95;data[k+2*n]=29}
 }
 const tex=new T.DataTexture(data,768,768,T.RedFormat);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}
export function makeLamp(scene){
 const root=new T.Group();
 const add=(shape,hex,y)=>{
   const o=new T.Mesh(shape,new T.MeshBasicMaterial({color:hex}));
   o.position.y=y;root.add(o);return o;
 };
 add(new T.CylinderGeometry(.125,.107,.226,8),0xffde79,0);
 add(new T.CylinderGeometry(.078,.172,.097,8),0x196d74,.161);
 add(new T.CylinderGeometry(.154,.104,.067,8),0x165569,-.149);
 add(new T.TorusGeometry(.076,.016,5,12),0xffb33b,.245);
 for(const y of [-.113,.115])add(new T.CylinderGeometry(.156,.156,.024,10),0xffb33b,y);
 const oval=new T.SphereGeometry(1,10,6);
 const wings=root.wings=[];
 for(const s of [-1,1]){
   const hinge=new T.Group();root.add(hinge);wings.push(hinge);
   hinge.position.set(s*.114,.039,0);
   // Tapering flight feathers overlap under a single rounded shoulder.
   for(let j=0;j<5;j++){
     const tip=add(oval,[0xfff7da,0xffeec1,0xffdb92,0xffb85c,0xfa9644][j],0);
     hinge.add(tip);
     const length=.24-.026*j,angle=.37-j*.185;
     tip.scale.set(length,.054,.077);
     tip.rotation.z=s*angle;
     tip.position.set(s*length*Math.cos(angle),length*Math.sin(angle)-j*.012,j*.018);
   }
   const joint=add(oval,0xfff8de,.04);hinge.add(joint);
   joint.position.set(s*.115,-.006,-.008);joint.scale.set(.136,.093,.103);
 }
 root.visible=false;scene.add(root);return root;
}
export function followLamp(object,lamp,p,dt){
 const h=p.heading,t=p.time;
 // Track a shoulder, with bounded lag even across orbit-scale climbs.
 const side=(p.grounded?1.04:1.51)+.052*Math.cos(t*2.13);
 const tail=p.grounded?.11:.38;
 const x=p.x+side*Math.cos(h)-tail*Math.sin(h);
 const z=p.z+side*Math.sin(h)+tail*Math.cos(h);
 const y=p.y+1.24+.092*Math.sin(t*3.26);
 const lag=Math.exp(-dt*8);
 const r=Math.hypot(lamp.x-x,lamp.y-y,lamp.z-z);
 const k=r>12?0:Math.min(lag,(p.grounded?.36:.82)/Math.max(.001,r));
 lamp.set(x+(lamp.x-x)*k,y+(lamp.y-y)*k,z+(lamp.z-z)*k);
 object.position.copy(lamp);
 object.rotation.set(.12*Math.cos(t*2.38),-h,.093*Math.sin(t*2),'YXZ');
 const stroke=.23+.68*Math.sin(14*t)+.09*Math.sin(28*t+.38);
 object.wings[0].rotation.z=-stroke;object.wings[1].rotation.z=stroke;
}
const vec=()=>new T.Vector3();
export class Twilight{
 constructor(game,soft){
   this.key=game.scenic?'miaowl-light-scenic-v1':key;
   this.game=game;this.soft=soft;
   this.mode=0;this.on=true;
   try{
    const saved=JSON.parse(localStorage.getItem(this.key));
    if(Number.isInteger(saved?.mode)&&times[saved.mode])this.mode=saved.mode;
    this.on=saved?.on!==false;
   }catch{}
   this.dusk=+(this.mode>0);this.night=+(this.mode===2);
   this.airship=vec();this.hullAxes=new T.Matrix3();
   this.jet=new T.Vector4(0,0,0,0);
   this.galleries=[0,1,2].map(i=>passageBays('balloon',i));
   this.pendants=new T.Vector4(cabinLights.x,cabinLights.y,cabinLights.z,cabinLights.spacing);
   this.lamp=vec().setY(-1e5);this.nest=vec();this.houses=Array.from({length:4},vec);
   this.size=new T.Vector2();
   this.object=makeLamp(game.world.scene);
   this.dayButton=document.getElementById('timeOfDay');
   this.lampButton=document.getElementById('lantern');
   this.dayButton.onclick=()=>this.change(false);
   this.lampButton.onclick=()=>this.change(true);
   this.labels();
 }
 labels(){
   const day=this.dayButton,bulb=this.lampButton;
   day.textContent=['☀ 昼','夕暮れ','☾ 夜'][this.mode];
   bulb.hidden=this.mode===0;bulb.textContent=this.on?'灯り ON':'灯り OFF';
   bulb.setAttribute('aria-pressed',String(this.on));
   day.dataset.key=keyName('KeyY');bulb.dataset.key=keyName('KeyU');
   day.title='時間帯を切り替える ('+keyName('KeyY')+')';
   bulb.title='ランタンを切り替える ('+keyName('KeyU')+')';
 }
 change(lamp){
   if(this.game.indoor&&!this.game.indoor.nest)return;
   if(lamp){
     if(!this.mode){this.game.toast('夕暮れや夜にランタンが使えるよ',2);return}
     this.on=!this.on;
   }else this.mode=(this.mode+1)%3;
   this.labels();this.game.nestRoom?.timeOfDay();
   const bulb='ランタン '+(this.on?'ON':'OFF');
   this.game.toast((lamp?bulb:times[this.mode]+(this.mode?'　'+bulb:'')),1.6);
   try{localStorage.setItem(this.key,JSON.stringify({mode:this.mode,on:this.on}))}catch{}
 }
 tick(dt,p,sky){
   const rate=1-Math.exp(-dt*4.6);
   this.dusk+=(+(this.mode>0)-this.dusk)*rate;
   this.night+=(+(this.mode===2)-this.night)*rate;
   const g=this.game;
   const ship=g.nest.estate.dock;
   const near=ship&&Math.hypot(ship.x-p.x,ship.y-p.y,ship.z-p.z)<96;
   this.enabled=this.dusk>.003&&(sky.fade<1||!!near);
   const lit=this.enabled&&this.on&&!g.indoor&&!g.viewing&&!g.piloting;
   this.object.visible=lit&&!g.follow.firstPerson;
   if(lit)followLamp(this.object,this.lamp,p,dt);
   else this.lamp.set(0,-1e5,0);
   if(!this.enabled)return;
   this.stars??=skyMap();
   this.fade=sky.fade;this.rain=g.nest.fade||0;
   this.porch=g.market.s.works.includes(0);
   this.count=0;
   for(const hut of g.village.huts){
     const h=hut.h;
     if(!hut.g.visible||!hut.building.visible||(h.x-p.x)**2+(h.z-p.z)**2>185**2)continue;
     this.houses[this.count++].set(h.x,h.y,h.z);if(this.count===4)break;
   }
   this.jet.w=0;
   if(ship&&g.nest.estate.ship.root.visible){
     const engine=g.nest.estate.ship.drive?.jets?.[0];
     const plume=engine?.blaze?.visible?engine.blaze:engine?.flame;
     if(near&&plume?.visible&&plume.scale.z>0){
       const power=plume===engine.blaze?Math.min(1.8,plume.scale.x*1.8):ship.jetPower;
       this.jet.set(Math.sin(ship.jetAngle),-Math.cos(ship.jetAngle),plume.scale.z*5.9,power);
     }
     const {root:hull,craft}=g.nest.estate.ship;
     if(this.lightingCraft!==craft){
       this.lightingCraft=craft;
       this.galleries[0].copy(passageBays(craft,0));
     }
     hull.updateMatrix();
     this.airship.copy(hull.position);this.hullAxes.setFromMatrix4(hull.matrix).transpose();
   }else this.airship.set(0,-1e5,0);
   const home=g.nest.nearest(p);
   if(home)this.nest.set(home.x,home.y+1.19,home.z);
   else this.nest.set(0,-1e5,0);
 }
 init(){
   const target=this.target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),depthBuffer:true});
   const uniforms=this.uniforms={};
   for(const [k,v] of Object.entries({frame:target.texture,depthMap:target.depthTexture,sparkles:this.stars,sunMap:solarTexture,
      viewWorld:null,invProjection:null,homes:this.houses,lamp:this.lamp,nest:this.nest,airship:this.airship,hullAxes:this.hullAxes,pendants:this.pendants,galleries:this.galleries,
      skyTree:new T.Vector3(),redTower:new T.Vector3(),jet:this.jet,beacon:new T.Vector4(0,0,0,-1),count:0,night:0,dusk:0,rain:0,porch:0,skyFade:0,cockpit:0}))uniforms[k]={value:v};
   const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false});
   this.screen=new T.Scene();this.flat=new T.Camera();
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
   quad.frustumCulled=false;this.screen.add(quad);
 }
 render(renderer,scene,camera){
   if(!this.enabled||this.soft||scene.userData.cabin||this.game.indoor&&!this.game.indoor.ship&&!this.game.viewing){
     renderer.render(scene,camera);return;
   }
   if(!this.target)this.init();
   // Keep the rear camera's small depth pass separate from the main view.
   const out=renderer.getRenderTarget();
   const target=out?(this.rearDepth??=this.target.clone()):this.target;
   if(out)this.size.set(out.width,out.height);
   else renderer.getDrawingBufferSize(this.size);
   target.setSize(this.size.x,this.size.y);
   renderer.setRenderTarget(target);
   try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(out)}
   const u=this.uniforms;
   const scenery=this.game.world.scenery;
   const lights=scenery?.visible&&scenery.parent===scene?scenery.userData:null;
   for(const tower of ['skyTree','redTower']){
     if(lights?.[tower])u[tower].value.copy(lights[tower]);
     else u[tower].value.set(0,-1e6,0);
   }
   if(lights?.beacon)u.beacon.value.copy(lights.beacon);
   else u.beacon.value.w=-1;
   u.frame.value=target.texture;u.depthMap.value=target.depthTexture;
   u.viewWorld.value=camera.matrixWorld;u.invProjection.value=camera.projectionMatrixInverse;
   u.cockpit.value=this.game.inCockpit&&!out?1:0;u.count.value=this.count;u.night.value=this.night;u.dusk.value=this.dusk;
   u.porch.value=+this.porch;u.rain.value=this.rain;u.skyFade.value=this.fade;
   renderer.render(this.screen,this.flat);
 }

 // The software z buffer already contains positive view-space metres.
 paint(r,cam){
   if(!this.enabled)return;
   const w=r.w,h=r.h,buf=r.image.data,zbuf=r.depth;
   const m=cam.matrixWorld.elements,proj=cam.projectionMatrix.elements;
   const mix=this.dusk*(1-this.fade),n=this.night,day=1-n;
   const axes=this.hullAxes.elements,lights=this.pendants;
   const sky=this.stars.image.data,weather=1-this.rain,l=this.lamp,b=this.nest;
   const fall=(d,k)=>Math.max(0,1.32/(1+d*k)-.12);
   const dx=2/(w*proj[0]),moon=moonDirection,sun=settingSun;
   for(let y=0,k=0;y<h;y++){
     const sy=(1-2*(y+.5)/h+proj[9])/proj[5],sx=(1/w-1+proj[8])/proj[0];
     let u=sx*m[0]+sy*m[4]-m[8],v=sx*m[1]+sy*m[5]-m[9],t=sx*m[2]+sy*m[6]-m[10];
     for(let x=0;x<w;x++,k++,u+=dx*m[0],v+=dx*m[1],t+=dx*m[2]){
       const i=k*4,d=zbuf[k];if(this.game.inCockpit&&d<2.15){buf[i+1]*=.87;buf[i+2]*=.72;continue}
       let red,green,blue,strength=mix;
       if(d>=1e19){
         const inv=1/Math.sqrt(u*u+v*v+t*t),up=v*inv;
         const horizon=1-smooth((up+.09)/.64),z=.49*inv/(1+Math.max(0,up));
         const stars=sky[((.5+t*z)*768|0)*768+((.5+u*z)*768|0)]/255*smooth((up+.03)/.19);
         const md=1-(u*moon.x+v*moon.y+t*moon.z)*inv,sd=1-(u*sun.x+v*sun.y+t*sun.z)*inv;
         const moonlight=.36/(1+200*md);
         let disk=0;
         if(md<.0012){
           const rim=((u*nightSun.x+v*nightSun.y+t*nightSun.z)*inv-(1-md)*moonDot)/moonRadius;
           const normal=rim-moonDot*Math.sqrt(Math.max(0,1-md*(2-md)/(moonRadius*moonRadius)));
           disk=(1-smooth((md-.001)/.0002))*smooth((normal+.08)/.16);
         }
         const s=sd<.09?solarPixel(1-sd,up,sun):solarPixels.length-4;
         const factor=(255-solarPixels[s+3]*day*weather)*(1-.49*this.rain);
         red=factor*((.22+.78*horizon)*day+(.014+.091*horizon)*n)+weather*(solarPixels[s]*day+255*n*(.29*moonlight+disk+.82*stars));
         green=factor*((.19+.42*horizon)*day+(.021+.151*horizon)*n)+weather*(solarPixels[s+1]*day+255*n*(.49*moonlight+.93*disk+.93*stars));
         blue=factor*((.47-.13*horizon)*day+(.083+.227*horizon)*n)+weather*(solarPixels[s+2]*day+255*n*(.91*moonlight+.71*disk+stars));
       }else{
         const X=m[12]+u*d,Y=m[13]+v*d,Z=m[14]+t*d;
         let glow=0,hot=0,guide=0;
         if(d<48){
           const a=(X-l.x)**2+(Y-l.y)**2+(Z-l.z)**2;
           glow=fall(a,.205);if(a<.022)hot=1;
         }
         if(b.y>0)glow+=fall((X-b.x)**2+(Y-b.y)**2+(Z-b.z)**2,.29);
         const ship=this.airship;
         if(Math.abs(X-ship.x)<24&&Math.abs(Z-ship.z)<24&&Math.abs(Y-ship.y)<23){
           const rx=X-ship.x,ry=Y-ship.y,rz=Z-ship.z;
           const x=Math.abs(rx*axes[0]+ry*axes[3]+rz*axes[6]);
           const y=rx*axes[1]+ry*axes[4]+rz*axes[7],z=rx*axes[2]+ry*axes[5]+rz*axes[8];
           const a=x-3.52,e=y-2.03,k=z-1.56;
           glow+=fall(a*a+e*e+k*k,.45)*.78+fall(x*x*.23+(y-3.65)**2+(z-.7)**2,.36)*.79;
           const cabin=y>-.015&&y<4.065&&x<5.96&&z>1.93&&z<11.79;
           if(cabin){
             strength=this.dusk;
             const dx=x-lights.x,dy=y-lights.y,dz=Math.abs(Math.abs(z-lights.z)-lights.w)-.5*lights.w;
             const radial=dx*dx+dz*dz;
             glow+=.48+.59*fall(radial+dy*dy*.47*.47,.57);
             hot+=.34*fall(radial+dy*dy,2.85);
             if(dy<.039&&radial+dy*dy*2.55<.055)hot+=1.45;
             const side=(x-5.13)**2+(z-lights.z+.94)**2,vertical=(y-1.961)**2;
             glow+=.44*fall(side+vertical,.96);
             if(y<2.17&&side+vertical*.72*.72<.146)hot+=1.15;
           }
           const h=y-aisleY,az=Math.abs(z-liftZ),across=Math.min(x,az),along=Math.max(x,az);
           if(h>-.01&&h<2.8&&across<1.52){
             const bay=this.galleries[x>az?1:z>liftZ?0:2];
             if(along>1.53&&along<bay.w){
               strength=this.dusk;
               const pitch=along<bay.x?bay.y:bay.z;
               const off=along-bay.x-(Math.floor((along-bay.x)/pitch)+.5)*pitch,dy=h-2.685;
               glow+=.32+.73*fall((across*.76)**2+(dy*.57)**2+off*off,.74);
               hot+=.27*fall(across*across+dy*dy+off*off,3.2);
               if(Math.abs(dy)<.048&&across<.44&&Math.abs(off)<.135)hot+=1.16;
               const foot=(across-1.39)**2+(h-.21)**2;
               guide=.30*fall(foot,19)+.72*(1-smooth((Math.sqrt(foot)-.033)/.033));
             }else if(along<1.54){
               strength=this.dusk;
               glow+=.52;
             }else if(Math.abs(along-bay.w-2.8)<1&&across<.89&&h>.95&&h<2.18){
               glow+=.58*fall(across*across+(h-1.77)**2+(along-bay.w-2.8)**2,1.3);
             }
           }
           if(y>1.57&&y<4.17&&x<3.06&&z>11.7&&z<18.6)glow+=.67;
           if(y>7.5)glow+=.15+fall(x*x+(y-14.76)**2+(Math.abs(z-4.5)-7.2)**2,.24)*.54;
           if(!cabin&&y<1.72&&y>-1.65&&buf[i]>186&&buf[i+1]>140&&buf[i+2]<135)hot=Math.max(hot,.55);
         }
         for(let j=0;j<this.count;j++){
           const h=this.houses[j],a=Math.abs(X-h.x),c=Math.abs(Z-h.z),e=Y-h.y-2.33;
           if(a>11||c>13||Math.abs(e)>6)continue;
           const wx=Math.abs(a-3.62);
           if(Math.abs(e)>.045&&Math.abs(e)<.815&&((Math.abs(c-4.84)<.19&&wx>.046&&wx<1.045)||
             (Math.abs(a-6.14)<.115&&c>.05&&c<1.55))||Math.abs(Z-h.z-5.16)<.10&&a<.6&&Math.abs(e+.09)<.34)hot=.99+.08*e;
           glow+=fall(wx*wx+e*e+(c-4.9)**2,.65)*.84+fall((a-6.11)**2+e*e+c*c,.64)*.46;
           if(this.porch){
             const bulb=(a-1.65)**2+(e+.17)**2+(Z-h.z-5.21)**2;
             if(bulb<.094)hot=1.3;
             glow+=fall(bulb,.24)*.91+fall(a*a*.6561+(Y-h.y)**2+(Z-h.z-6.45)**2,.31)*.56;
           }
         }
         const level=.56+.44*n;
         glow=Math.min(glow,1.25)*level;hot*=level;
         red=buf[i]*(.89-.815*n+.93*glow)+19-17*n+33*glow+270*hot+25.5*guide;
         green=buf[i+1]*(.58-.452*n+.61*glow)+6-2.5*n+15*glow+209*hot+163*guide;
         blue=buf[i+2]*(.49-.243*n+.245*glow)+19-5.5*n+3*glow+97*hot+222*guide;
         if(d>105){
           const a=smooth((d-105)/475)*.83;
           red+=a*(227-204*n-red);green+=a*(122-84*n-green);blue+=a*(99-28*n-blue);
         }
       }
       buf[i]+=(red-buf[i])*strength;buf[i+1]+=(green-buf[i+1])*strength;buf[i+2]+=(blue-buf[i+2])*strength;
     }
   }
 }
}
