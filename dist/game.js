import {createMiaowl,pose} from './miaowl-rig.mjs';
import {logical,keyName,setupKeys,showControls,mouseAction,inputName,mousePilot,flipCamera,pirateRaids,japanObjects} from './bindings.mjs';
import {meadowCat} from './meadow-cat.mjs';
import {realFlock,restorePirates} from './real-flock.mjs';
import {selectJapan} from './valley.mjs';
import {makeJapan,mobileJapan} from './japan.mjs';
import {Roam,safeView} from './roam.mjs';
import {MAX_ALT,HALF_X,HALF_Z} from './valley.mjs';
import {shipHit} from './homestead.mjs';
import {Solids,Flight,posePitch,MIAOWL_SCALE,HUMAN_SCALE,guestRadius,guestHeight,bodyHeight,radius,island,endurance,ceiling} from './physics.mjs';
import {JetAudio} from './jets.mjs';
import {GameSound,wingPeriod} from './sound.mjs';
import {buildIsland,courses,zone} from './island.mjs';
import {summerSky,poolMaterial,drawMap} from './summer.mjs';
import {inReach,ricochet,reward,gateCrossed,waterAt,support,swimmingY,poolDepth,DIVE_RADIUS,COMBO_WINDOW} from './action.mjs';
import {Somersault,skyLoopRadius,FollowCamera,deltaAngle,cameraCover} from './camera.mjs';
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { SoftwareRenderer } from './software3d.js?v=3';
const $=id=>document.getElementById(id);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8de1ed);scene.fog=new THREE.Fog(0xbef2fa,29,85);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,150);
let renderer;
try{
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:true});
 if(!context)throw Error('WebGL2 unavailable');
 renderer=new THREE.WebGLRenderer({canvas,context,antialias:true});
}catch(e){renderer=new SoftwareRenderer()}
const software=renderer.isSoftware===true;document.body.classList.toggle('software',software);$('renderMode').textContent=software?'軽量3D':'高画質3D';
const mobileGraphics=mobileJapan();
const mobileLimit=()=>Math.min(1.25,Math.sqrt(1120000/(innerWidth*innerHeight)));
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,mobileGraphics?mobileLimit():1.5));renderer.shadowMap.enabled=!software;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;$('scene').append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xfff9e8,0x93c5e1,1.8));const sunlight=new THREE.DirectionalLight(0xfff4dd,2.4);sunlight.position.set(-10,24,13);sunlight.castShadow=true;sunlight.shadow.mapSize.set(innerWidth<760?1024:1536,innerWidth<760?1024:1536);Object.assign(sunlight.shadow.camera,{left:-23,right:23,top:24,bottom:-24,near:1,far:70});sunlight.shadow.normalBias=.035;sunlight.shadow.bias=-.00025;scene.add(sunlight,sunlight.target);
const gradient=new THREE.DataTexture(new Uint8Array([75,158,225,255]),4,1,THREE.RedFormat);gradient.needsUpdate=true;gradient.minFilter=gradient.magFilter=THREE.NearestFilter;gradient.generateMipmaps=false;
const mat=(c)=>new THREE.MeshToonMaterial({color:c,gradientMap:gradient});
const M={sand:mat(0xffd994),deck:mat(0xffe6c3),line:mat(0xd8b790),rim:mat(0xfffcf2),white:mat(0xfff6e3),ink:mat(0x24444a),leaf:mat(0x29b96e),leaf2:mat(0x159a72),trunk:mat(0xc58c52),pink:mat(0xff7271),yellow:mat(0xffda4f),aqua:mat(0x36c9cd),blue:mat(0x4582d4),roof:mat(0xe86755),green:mat(0x71d69b),purple:mat(0x9977cf)};
const boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,16,12),cylGeo=new THREE.CylinderGeometry(1,1,1,14),torusGeo=new THREE.TorusGeometry(1,.26,10,24);
function mesh(g,m,p,x,y,z,sx=1,sy=sx,sz=sx,shadow=true){let o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
const box=(p,m,x,y,z,a,b,c,shadow=true)=>mesh(boxGeo,m,p,x,y,z,a,b,c,shadow);
const sphere=(p,m,x,y,z,a,b=a,c=a)=>mesh(sphereGeo,m,p,x,y,z,a,b,c);
const cylinder=(p,m,x,y,z,r,h,r2=r)=>mesh(cylGeo,m,p,x,y,z,r,h,r2);
function group(p,x=0,y=0,z=0){let g=new THREE.Group;g.position.set(x,y,z);p.add(g);return g}
const world=group(scene),decor=group(world),items=group(world),guests=group(world);
const scenery=group(scene),obstacles=[],solids=new Solids();summerSky(scene,software);
const cloudMat=mat(0xfffaff);for(let i=0;i<8;i++){let a=i*Math.PI/4;let g=group(scenery,Math.cos(a)*44,12+Math.sin(i*3)*1.3,Math.sin(a)*44);for(let k=0;k<4;k++)sphere(g,cloudMat,(k-1.5)*2.2,Math.cos(k*1.7)*.5,0,2.3,1.2,1.4);}
// Distant island shapes frame the resort in every camera direction.
for(let i=0;i<6;i++){let a=i*Math.PI/3+.4;let x=Math.cos(a)*56,z=Math.sin(a)*56;mesh(new THREE.ConeGeometry(11,8+i%3*2,9),mat(i%2?0x76c9a3:0x83bcb1),scenery,x,2,z,1,1,1,false)}
// Leave the pool opening clear in every layer, including the ocean plane.
const pool={x:0,z:-1,w:14,d:8};
function surround(material,w,d,y,h){
  for(const sign of [-1,1]){
    const edge=pool.z+sign*4;
    box(world,material,0,y,(sign*d/2+edge)/2,w,h,d/2-sign*edge,false);
    box(world,material,sign*(w/4+3.5),y,-1,w/2-7,h,8,false);
  }
}
surround(mat(0x2dbede),180,180,-.63,.14);
surround(M.sand,2*(island.x+1),2*(island.z+1),-.26,.5);
surround(M.deck,34,25,-.095,.2);
for(let x=-16;x<=16;x+=2){
  if(Math.abs(x)>=7)box(world,M.line,x,.016,0,.023,.01,25,false);
  else for(const [z,d] of [[-8.75,7.5],[7.75,9.5]])box(world,M.line,x,.016,z,.023,.01,d,false);
}
for(let z=-12;z<=12;z+=2){
  if(z<-5||z>3)box(world,M.line,0,.017,z,34,.01,.022,false);
  else for(const x of [-12,12])box(world,M.line,x,.017,z,10,.01,.022,false);
}
const basin=new THREE.PlaneGeometry(14,8,56,32);
const floorPoints=basin.attributes.position;
for(let i=0;i<floorPoints.count;i++){
  const depth=poolDepth({x:floorPoints.getX(i),z:-1-floorPoints.getY(i)});
  floorPoints.setZ(i,.16-Math.max(.18,depth));
}
basin.computeVertexNormals();
const floorMat=poolMaterial(true);
floorMat.transparent=false;floorMat.opacity=1;floorMat.depthWrite=true;
const tiles=mesh(basin,floorMat,world,0,0,-1,1,1,1,false);
tiles.rotation.x=-Math.PI/2;
const watermat=poolMaterial(software);
const water=mesh(new THREE.PlaneGeometry(pool.w-.46,pool.d-.46),watermat,world,0,.16,-1,1,1,1,false);
water.rotation.x=-Math.PI/2;
watermat.transparent=true;watermat.opacity=.62;watermat.depthWrite=false;
// Software rendering draws the translucent surface after the swimmer.

for(const [x,z,sx,sz] of [[0,-5.05,14.7,.62],[0,3.05,14.7,.62],[-7.05,-1,.62,7.7],[7.05,-1,.62,7.7]])box(world,M.rim,x,.18,z,sx,.25,sz);
const waves=[];for(let i=0;i<25;i++){let x=-6.4+((i*2.83)%12.8),z=-4.5+((i*1.87)%7);let a=box(world,new THREE.MeshBasicMaterial({color:0xc6fcff,transparent:true,opacity:.43}),x,.17,z,.35+(i%4)*.18,.009,.037,false);waves.push({a,x,z,i});}
for(let k=0;k<4;k++)box(world,M.rim,-5.3+k*.65,.28,-4.38,.55,.22,.48);
for(let x of [-3.8,-2.8]){const g=group(world,x,.2,3.1);cylinder(g,M.ink,0,.45,0,.046,.9);const t=mesh(torusGeo,M.white,g,0,.75,-.16,.22,.31,.12);t.rotation.y=Math.PI/2;}
function palm(x,z,s=1){solids.post(x,z,.265*s,3.32*s);
 solids.post(x-.15*s,z,1.63*s,3.72*s,2.64*s);
 let g=group(decor,x,0,z);obstacles.push({object:g,radius:.74*s,roof:3.9*s});g.scale.setScalar(s);let trunk=cylinder(g,M.trunk,0,1.66,0,.16,3.3);trunk.rotation.z=.10;for(let i=0;i<8;i++){let a=i*Math.PI/4;let leaf=group(g,-.15,3.3,0);leaf.rotation.y=a;let b=mesh(sphereGeo,i%2?M.leaf:M.leaf2,leaf,0,.1,.91,.38,.12,1.15);b.rotation.x=.27;let c=mesh(sphereGeo,M.leaf,leaf,0,-.12,1.65,.23,.09,.68);c.rotation.x=.55;}for(let i=0;i<3;i++)sphere(g,M.trunk,-.15+Math.cos(i*2.1)*.18,3.1,Math.sin(i*2.1)*.18,.17);}
for(const [x,z,s] of [[-15,-11,1.2],[-15,10,1.1],[15,10,1.15],[15,-11,1.3],[-10,-12,.95],[11,12,.9],[17,0,.95],[-17,0,1]])palm(x,z,s);
function umbrella(x,z,color){
 solids.post(x,z,.45,.20);solids.post(x,z,.09,2.49);
 solids.post(x,z,1.735,2.81,2.09);
 const g=group(decor,x,0,z);
 g.name='Parasol';
 obstacles.push({object:g,cover:cameraCover(g,g.position,1.75,0,2.9)});
 cylinder(g,M.ink,0,.10,0,.48,.2);cylinder(g,M.white,0,1.25,0,.055,2.5);mesh(new THREE.ConeGeometry(1.72,.58,24,1,false),color,g,0,2.45,0);
 for(let i=0;i<6;i++)mesh(new THREE.ConeGeometry(1.73,.59,2,1,true,i*Math.PI/3,Math.PI/6),M.rim,g,0,2.459,0);
let ring=mesh(new THREE.TorusGeometry(1.69,.06,8,24),M.white,g,0,2.16,0);ring.rotation.x=Math.PI/2;sphere(g,M.yellow,0,2.79,0,.095);}
umbrella(-11,-3,M.pink);umbrella(11,-3,M.yellow);umbrella(-12,5,M.aqua);umbrella(12,5,M.pink);
function chair(x,z,rot,c){
 const sideways=Math.abs(Math.sin(rot))>.5;
 solids.box(x,z,sideways?2.36:1.15,sideways?1.15:2.36,.43);
 solids.box(x-.84*Math.sin(rot),z-.84*Math.cos(rot),sideways?.85:1.06,sideways?1.06:.85,1.015);
 let g=group(decor,x,0,z);g.rotation.y=rot;box(g,M.white,0,.24,0,1.15,.14,2.15);box(g,c,0,.35,.15,1.02,.13,1.7);let b=box(g,c,0,.65,-.81,1.02,.13,1.0);for(let k of [-1,1])box(g,M.white,k*.26,.422,.15,.12,.012,1.7,false);b.rotation.x=.66;for(let dx of [-.42,.42])for(let dz of [-.75,.75])box(g,M.ink,dx,.12,dz,.08,.25,.08);}
for(let i=0;i<3;i++){chair(-9.3,-3.3+i*3.3,-Math.PI/2,i%2?M.aqua:M.pink);chair(9.3,-3.3+i*3.3,Math.PI/2,i%2?M.blue:M.yellow)}
for(let i=0;i<4;i++)chair(-4.8+i*3,-7.1,Math.PI,i%2?M.pink:M.aqua);
function table(x,z){
 solids.post(x,z,.75,1.165);
 let g=group(decor,x,0,z);cylinder(g,M.white,0,.08,0,.51,.16);cylinder(g,M.ink,0,.55,0,.075,1.0);cylinder(g,M.white,0,1.08,0,.75,.17);return g;}
for(let z of [-5,2,8]){table(-13,z);table(13,z);}
solids.box(0,-10.15,6.60,2.20,2.4);
solids.box(0,-10.15,7.10,2.70,2.72,2.4);
solids.box(0,-8.65,6.9,.95,1.05);
solids.box(0,-8.67,7.08,1.1,2.71,2.25);
solids.box(0,-8.69,3.8,.1,3.53,2.54);
const shack=group(decor,0,0,-10.15);shack.rotation.y=Math.PI;box(shack,M.white,0,1.2,0,6.6,2.4,2.2);box(shack,M.ink,0,1.42,-1.11,5.5,1.15,.10);box(shack,M.roof,0,.94,-1.5,6.9,.22,.95);box(shack,M.roof,0,2.6,0,7.1,.24,2.7);for(let i=0;i<8;i++){let strip=box(shack,i%2?M.white:M.pink,-3.1+i*.88,2.48,-1.48,.88,.17,1.04);strip.rotation.x=.25;}
function textTexture(text, color='#163c43', bg='#fff3ca',w=512,h=128){let can=document.createElement('canvas');can.width=w;can.height=h;let ctx=can.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.font='900 49px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,w/2,h/2);let t=new THREE.CanvasTexture(can);t.colorSpace=THREE.SRGBColorSpace;return t}
const sign=mesh(new THREE.PlaneGeometry(3.8,.95),new THREE.MeshBasicMaterial({map:textTexture('★  SNACK BAR  ★','#fffde6','#138c95'),side:THREE.DoubleSide}),shack,0,3.05,-1.46);sign.rotation.y=Math.PI;
for(let i=0;i<7;i++)box(decor,i%2?M.green:M.blue,-16, .35,-10+i*3, .32,.7,.32);
for(let i=0;i<7;i++)box(decor,i%2?M.green:M.blue,16, .35,-10+i*3, .32,.7,.32);
for(let s of [-1,1]){for(let i=0;i<4;i++)box(decor,M.white,s*(6+i*3),.23,-12,.12,.46,.12);box(decor,M.white,s*10.5,.45,-12,9,.10,.16);}
for(const sign of [-1,1]){
 for(let i=0;i<7;i++)solids.box(sign*16,-10+i*3,.32,.32,.7);
 solids.box(sign*10.5,-12,9.12,.16,.50);
}
for(const x of [-3.8,-2.8])solids.box(x,3.02,.12,.71,1.26);
function flower(x,z){solids.post(x,z,.39,.90);let g=group(decor,x,0,z);cylinder(g,M.pink,0,.24,0,.34,.48);sphere(g,M.leaf,0,.54,0,.4,.26,.4);for(let i=0;i<5;i++)sphere(g,i%2?M.yellow:M.pink,Math.sin(i*1.3)*.22,.77,Math.cos(i*1.3)*.22,.12)}
for(const [x,z] of [[-15,-7],[-15,8],[15,-7],[15,8],[-4,10],[4,10],[-7,-11],[7,-11]])flower(x,z);
const types={
 ball:{icon:'🏐',name:'ビーチボール',action:'ボールを吹き飛ばす',pts:120,target:3},
 drink:{icon:'🥤',name:'ドリンク',action:'ドリンクを倒す',pts:100,target:3},
 float:{icon:'🛟',name:'浮き輪',action:'浮き輪を転がす',pts:160,target:2},
 person:{icon:'😱',name:'ゲスト',action:'ゲストを驚かせる',pts:220,target:3}
};
const targets=[],npcs=[],effects=[];let count={},score=0,heat=0,combo=0,lastPrank=-99,elapsed=0,remaining=90,best=0,status='loading',invuln=0,prankAnim=0,toastTime=0,prankCD=0,groundY=0;
try{best=Number(localStorage.getItem('miaowl-best')||0)||0}catch{}
$('best').textContent=$('introBest').textContent=best;
function addItem(type,x,z,y=0){let g=group(items,x,y,z),o={type,g,spawn:new THREE.Vector3(x,y,z),v:new THREE.Vector3(),rot:new THREE.Vector3(),done:false,base:y,bounce:0};targets.push(o);
 if(type==='ball'){sphere(g,M.white,0,.39,0,.39);for(let i=0;i<3;i++){let b=mesh(new THREE.SphereGeometry(.397,13,10,i*2.094,.80),[M.pink,M.yellow,M.blue][i],g,0,.39,0);}}
 if(type==='drink'){cylinder(g,M.pink,0,.23,0,.16,.46);cylinder(g,M.white,0,.46,0,.19,.06);let straw=cylinder(g,M.yellow,.055,.61,0,.024,.28);straw.rotation.z=.17;box(g,M.white,0,.24,.157,.19,.15,.018);}
 if(type==='float'){let tor=mesh(torusGeo,o.spawn.x>0?M.yellow:M.pink,g,0,.22,0,.6,.6,.6);tor.rotation.x=Math.PI/2;for(let i=0;i<4;i++){let a=i*Math.PI/2;sphere(g,M.white,Math.sin(a)*.59,.24,Math.cos(a)*.59,.15,.12,.17);}}
 return o;
}
for(const [x,z] of [[-5,5],[2,5],[5.8,-7],[-7,-7],[8,7],[-8.6,9]])addItem('ball',x,z);
for(const [x,z] of [[-13,-5],[-13,2],[-13,8],[13,-5],[13,2],[13,8],[-2,-8.62],[1.5,-8.62]])addItem('drink',x,z,z===-8.62?1.1:1.19);
for(const [x,z] of [[-6.5,5.6],[6.1,5.4],[-7.8,-6.5],[8,-6.5],[5.9,-9.35]])addItem('float',x,z);
const skin=[mat(0xecb991),mat(0xcc936c),mat(0x8e593f)],shirt=[M.pink,M.aqua,M.blue,M.yellow,M.purple,M.green];
function createNPC(x,z,i){let g=group(guests,x,0,z),skinMat=skin[i%3];const body=group(g);const limbs=[];const torso=mesh(new THREE.CapsuleGeometry(.26,.42,4,12),shirt[i%6],body,0,.88,0,.94,1, .75);sphere(body,skinMat,0,1.53,0,.28,.31,.27);sphere(body,M.ink,0,1.68,-.045,.285,.19,.25);for(let side of [-1,1]){sphere(body,M.ink,side*.096,1.52,.24,.035,.045,.024);let arm=group(body,side*.32,1.11,0);let ar=mesh(new THREE.CapsuleGeometry(.079,.38,4,8),skinMat,arm,0,-.20,0);arm.rotation.z=side*.19;limbs.push({o:arm,side,arm:true});let leg=group(body,side*.13,.60,0);mesh(new THREE.CapsuleGeometry(.092,.34,4,8),M.ink,leg,0,-.22,0);box(leg,M.white,0,-.51,.045,.20,.13,.30);limbs.push({o:leg,side,arm:false});}
sphere(body,skinMat,0,1.49,.244,.044,.038,.043);
 sphere(body,M.roof,0,1.415,.233,.056,.022,.015);
 const accessoryStart=body.children.length;
 if(i%3===0){
   cylinder(body,M.yellow,0,1.74,0,.39,.048);
   cylinder(body,M.white,0,1.838,0,.245,.19);
   cylinder(body,M.pink,0,1.786,0,.253,.06);
 }else if(i%3===1){
   sphere(body,M.ink,0,1.79,-.2,.145);
   sphere(body,M.pink,0,1.77,-.138,.123);
 }else{
   for(const s of [-1,1])sphere(body,M.ink,s*.11,1.537,.24,.098,.068,.036);
   box(body,M.ink,0,1.55,.275,.09,.023,.026);
 }
 cylinder(body,M.white,0,.825,0,.254,.077,.19);
 for(const o of body.children.slice(accessoryStart))o.name='BeachAccessory';
 const alarm=group(g,0,2.15,0);let ex=mesh(new THREE.PlaneGeometry(.5,.5),new THREE.MeshBasicMaterial({map:textTexture('!','#fff3d2','#e76451',128,128),transparent:true,side:THREE.DoubleSide}),alarm,0,0,0);alarm.visible=false;
if(software){let sh=mesh(new THREE.CircleGeometry(.43,14),new THREE.MeshBasicMaterial({color:0x879b80,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}),g,0,.035,0,1,1,1,false);sh.rotation.x=-Math.PI/2}
g.scale.setScalar(HUMAN_SCALE);
const o={type:'person',g,body,alarm,limbs,spawn:new THREE.Vector3(x,0,z),done:false,angry:0,i,base:0,v:new THREE.Vector3()};targets.push(o);npcs.push(o)}
if(software){const shadeMat=new THREE.MeshBasicMaterial({color:0x62816c,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
 const sg=new THREE.CircleGeometry(1,18);
 for(const [x,z,r] of [[-11,-3,1.35],[11,-3,1.35],[-12,5,1.35],[12,5,1.35],[0,-9,1.35],[-15,-11,.95],[-15,10,.95],[15,10,.95],[15,-11,.95],[-10,-12,.95],[11,12,.95]]){let m=mesh(sg,shadeMat,world,x+.3,.039,z+.2,r,r,r,false);m.rotation.x=-Math.PI/2}
}
for(const [i,[x,z]] of [[-5,7],[3,7],[-11,0],[11,1],[-4,-9],[4,-9],[10,9],[-10,9]].entries())createNPC(x,z,i);
buildIsland({world,scenery,mat,M,box,sphere,mesh,cylinder,group,palm,umbrella,
 chair,table,addItem,createNPC,npcs,software,textTexture,obstacles,solids});
const people=npcs.map(o=>o.g.position);
const player=group(scene,0,.03,6),actor=group(player),model=group(actor);let miaowl=null,wings=null;let flapTime=0,landTime=0,bank=0,stride=0,inFlight=0;
if(software)scene.add(water);
const shadow=mesh(new THREE.CircleGeometry(.68,30),new THREE.MeshBasicMaterial({color:0x194952,transparent:true,opacity:.18,depthWrite:false}),scene,0,.035,6,1,1,1,false);shadow.rotation.x=-Math.PI/2;
// Keep the title scenery visible until the selected character is ready.
actor.visible=shadow.visible=false;
$('play').disabled=$('soar').disabled=true;
let anime=null,chosen='anime',realCrew;
function dressFlock(){
 if(chosen==='real')realCrew??=realFlock(miaowl,wings,software,mobileGraphics);
 else if(realCrew)restorePirates(valley);
 const make=chosen==='real'?realCrew.companion:anime?.companion;
 for(const pal of valley.nest.estate.flock)pal.dress(make,software);
}
// Keep the same controls and model availability when the overlay is rebuilt.
const lookSelector=$('looks');
try{if(localStorage.getItem('miaowl-look')==='real')chosen='real'}catch{}
function chooseLook(value,save=true){
 chosen=value;
 follow.eyeHeight=(value==='anime'?1.075:1.496)*MIAOWL_SCALE;
 follow.wingReach=value==='real'?2.12*MIAOWL_SCALE:0;
 if(save)try{localStorage.setItem('miaowl-look',value)}catch{}
 if(miaowl)miaowl.visible=value==='real';
 if(wings)wings.visible=value==='real';
 if(anime)anime.root.visible=value==='anime';
 if(save&&free&&valley){dressFlock();valley.bindClaws()}
 for(const b of document.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',String(b.dataset.look===value));
}
async function loadActor(){
 const loader=new GLTFLoader();
 const suffix=software?'-lite.glb':'.glb';
 async function getMesh(name){
   const gltf=await loader.loadAsync('./'+name+suffix);
   let mesh;
   gltf.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});
   if(!mesh)throw Error('Empty model');
   return mesh;
 }
 const extra='miaowl-anime.glb';
 const [folded,open,toon]=await Promise.allSettled([getMesh('miaowl-folded'),getMesh('miaowl'),
   loader.loadAsync(window.localAsset?window.localAsset(extra):'./'+extra).then(meadowCat)]);
 if(folded.value){
   miaowl=createMiaowl(folded.value,gradient,'body');
   if(open.value)wings=createMiaowl(open.value,gradient,'wings');
 }else if(open.value)miaowl=createMiaowl(open.value,gradient);
 if(miaowl)model.add(miaowl);
 if(wings)model.add(wings);
 if(toon.value){anime=toon.value;model.add(anime.root)}
 if(!anime&&!miaowl)throw new AggregateError([folded.reason,open.reason,toon.reason],'No character model loaded');
 if(!anime)chosen='real';
 else if(!miaowl)chosen='anime';
 chooseLook(chosen,false);
 for(const b of document.querySelectorAll('[data-look]')){
   b.disabled=b.dataset.look==='anime'?!anime:!miaowl;
   b.onclick=()=>chooseLook(b.dataset.look);
 }
 $('loading').textContent=(software?'軽量3D':'高画質3D')+(wings&&anime?'　準備完了':'　一部モデルのみ読み込み済み');
}
for(const b of document.querySelectorAll('[data-look]'))b.disabled=true;
loadActor().then(()=>{
 actor.visible=shadow.visible=true;
 $('play').disabled=false;$('soar').disabled=$('stroll').disabled=$('japan').disabled=$('study').disabled=false;status='menu';
}).catch(e=>{
 console.error(e);
 const retry=document.createElement('button');
 retry.textContent='再読み込み';
 retry.onclick=()=>location.reload();
 $('loading').replaceChildren('ミャウルを読み込めませんでした。',retry);
});
const flip=new Somersault();
function canFlip(){
 if(free&&valley?.rescue?.active)return false;
 if(status!=='playing'||inDialog())return false;
 if(!free)return !diving&&!wingbeat.jump.jumping&&player.position.y-groundY>.84;
 const p=valley.p;
 return !valley.indoor&&!valley.piloting&&!p.grounded&&!p.jump.jumping&&!p.diving&&!p.perch&&!p.guide&&!valley.dip;
}
function clearLoop(q,prev){
 if(free){
  const p=valley.p;
  return q.y<=MAX_ALT&&valley.canLoopTo(q)&&Math.abs(q.x)<HALF_X&&Math.abs(q.z)<HALF_Z&&
    q.y>p.surface(q.x,q.z)+.11&&!p.block(q.x,q.z,q.y,false)&&
    shipHit(valley.nest.estate.dock,prev,q)===1&&valley.nest.estate.palHit(prev,q)===1;
 }
 const trial={...q};
 solids.walk(trial,0,0,people);
 return Math.hypot(q.x-trial.x,q.z-trial.z)<.001&&q.y>solids.floor(q,support(q))+.04&&q.y<=solids.headroom(q);
}
function requestFlip(){
 if(flip.running)return;
 if(!canFlip()){setToast('空に飛び立ってから宙返りしよう',1.5);return}
 const p=free?valley.p:player.position;
 const r=free?skyLoopRadius(p.speed,MAX_ALT-p.y):Math.min(2.75,(ceiling-p.y)*.5);
 if(!flip.start(true,flipCamera,p,free?p.heading:Math.PI-angle,r,clearLoop)){
  setToast('宙返りのスペースが足りないよ　周りと上空の広い場所で試してね',2.45);return;
 }
 if(free)p.autoClimb=false;
 sfx.play('flurry',.46,1.08);
}
$('flip').onclick=requestFlip;
function updateFlip(dt){
 const ready=canFlip();
 if(flip.running&&!ready)flip.reset();
 $('flip').hidden=!ready&&!flip.running;
 $('flip').disabled=flip.running;
}
function animateMiaowl(frame){
 flip.pose(model,chosen==='anime'?.79:1.05);
 if(flip.running)frame={...frame,flight:1,glide:.48+.45*flip.tuck,dive:0};
 // Keep held fish and the animated foot joints independent of camera choice.
 model.visible=frame.pilot||frame.menu||!follow.firstPerson;
 if(chosen==='anime'&&anime)anime.pose(frame);
 else {pose(miaowl,frame);pose(wings,frame)}
}
const wingbeat=new Flight();
const key=new Set(), joy=new THREE.Vector2(), move=new THREE.Vector3(), vel=new THREE.Vector3();
let jumpPressed=0,jumpHeld=false,dashHeld=false,vy=0,angle=Math.PI,walking=0,currentNear=null,flight=0,airFlaps=0,shake=0,gliding=false;
const clamp=THREE.MathUtils.clamp;
let valley=null,free=false,descend=false,pilotYaw=null;
const inDialog=()=>$('releaseNotes').open||$('wingSettings').open||$('market').open||$('lesson').open||$('nestMenu').open||$('worldMap').open;
// Mouse steering is armed only for manual flight. Looking is a separate input.
function canPilot(){
  if(free&&valley?.rescue?.active)return false;
  if(status!=='playing'||inDialog())return false;
  if(!free)return wingbeat.jump.flying&&!diving&&player.position.y>groundY+.01;
  const p=valley.p;
  return !valley.indoor&&!valley.dip&&!p.grounded&&!p.jump.jumping&&!p.perch&&!p.guide&&!p.diving;
}
const sfx=new GameSound();
sfx.bind($('sound'),$('titleSound'));
function setupWingSound(){
 const dialog=$('wingSettings'),slider=$('wingLevel'),label=$('wingValue');
 const master=$('wingMaster'),players=dialog.querySelectorAll('[data-wing]');
 const cruise=$('jetLevel'),cabin=dialog.querySelectorAll('[data-jet]');
 const speech=$('paLevel');
 let repeat,sample,preview,ticket=0;
 const mix=()=>{
   if(!sample||!sfx.jet)return;
   sfx.jet.cruiseMix(sample.dataset.jet==='in',false,1,0,sample.dataset.voice?.56:1);
 };
 const halt=()=>{
   ticket++;
   if(preview){
     const now=sfx.context.currentTime;
     preview.gain.gain.setTargetAtTime(0,now,.007);
     preview.node.stop(now+.04);
     preview=null;
   }
   if(sample)sfx.jet?.stop();
   sample=null;
   for(const b of cabin)b.setAttribute('aria-pressed','false');
   clearInterval(repeat);repeat=null;sfx.endAudition();
   for(const b of players)b.setAttribute('aria-pressed','false');
 };
 const draw=()=>{
   slider.value=sfx.wingVolume;label.value=sfx.wingVolume+'%';
   master.textContent=sfx.failure?'音を読み込めませんでした':sfx.enabled?'効果音 ON':'効果音 OFF';
   master.setAttribute('aria-pressed',sfx.enabled);master.disabled=sfx.failure;
   for(const b of players)b.disabled=!sfx.enabled||sfx.failure||!sfx.wingVolume;
   cruise.value=sfx.jetVolume;$('jetValue').value=sfx.jetVolume+'%';
   speech.value=sfx.paVolume;$('paValue').value=sfx.paVolume+'%';
   for(const b of cabin)b.disabled=!sfx.enabled||sfx.failure||!(b.dataset.voice?sfx.paVolume:sfx.jetVolume);
   if(!sfx.enabled||(sample?sample.disabled:!sfx.wingVolume)||sfx.failure)halt();
 };
 cruise.oninput=()=>{
   sfx.setCruiseVolume(+cruise.value);draw();
   mix();
 };
 speech.oninput=()=>{
   sfx.setPAVolume(+speech.value);draw();
   if(preview)preview.gain.gain.setTargetAtTime(sfx.paLevel(sample.dataset.jet==='in'),sfx.context.currentTime,.025);
 };
 for(const b of cabin)b.onclick=async()=>{
   const active=sample===b;
   halt();if(active)return;
   const id=ticket;
   sample=b;b.setAttribute('aria-pressed','true');
   try{
     await sfx.ready();
     const jet=sfx.jet??=new JetAudio(sfx);
     jet.load();await jet.loading;
     if(ticket!==id||!dialog.open||sfx.phase==='playing')return;
     if(jet.failed)throw Error('flight audio');
     mix();
     if(b.dataset.voice){
       preview=sfx.play(b.dataset.voice,sfx.paLevel(b.dataset.jet==='in'),1,0,0,'paPreview',{preview:true,delay:.28});
       if(!preview)return halt();
       preview.node.addEventListener('ended',()=>{if(ticket===id){preview=null;halt()}},{once:true});
     }
   }catch{if(ticket===id){halt();$(b.dataset.voice?'paValue':'jetValue').value='試聴できません'}}
 };
 slider.oninput=()=>{sfx.setWings(+slider.value);draw()};
 master.onclick=()=>{sfx.toggle();draw()};
 for(const b of players)b.onclick=()=>{
   const active=b.getAttribute('aria-pressed')==='true';
   halt();if(active)return;
   b.setAttribute('aria-pressed','true');
   const play=()=>sfx.audition(+b.dataset.wing).then(()=>{if(sfx.failure)draw()});
   play();repeat=setInterval(play,wingPeriod*1000);
 };
 dialog.onclose=halt;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open)halt()});
 $('wingDone').onclick=()=>dialog.close();
 const open=()=>{draw();dialog.showModal()};
 $('titleWing').hidden=false;$('titleWing').onclick=open;
 return open;
}
const openWings=setupWingSound();

const follow=new FollowCamera(camera,renderer.domElement,$('cameraMode'),()=>status==='playing'&&!inDialog(),
  label=>{if(status==='playing')setToast(label.length<5?label+'視点':label,1.4)},button=>perform(mouseAction(button)),canPilot);
const openKeys=setupKeys(()=>{clearInput();valley?.guard?.setRaids(pirateRaids);valley?.syncJapanObjects();showControls(free);follow.drawLabel();valley?.light.labels()});
showControls(false);
follow.obstacles=obstacles;
function changeCamera(){
 if(free&&valley?.rescue?.active)return;
 if(status==='playing'&&free&&valley.prize?.active){valley.prize.view(!valley.prize.outside);return}
 if(status==='playing'&&free&&valley.piloting){valley.shipView(!valley.inCockpit);return}
 if(status==='playing'||status==='menu')follow.next();
}
$('cameraMode').onclick=changeCamera;
const sparkWorld=group(scene),sparks=[],rings=[];const sparkGeo=new THREE.OctahedronGeometry(.095,0);const sparkMats=[new THREE.MeshBasicMaterial({color:0xffed78}),new THREE.MeshBasicMaterial({color:0xff7b76}),new THREE.MeshBasicMaterial({color:0xffffff})];
function burst(pos,n=12){for(let i=0;i<n;i++){let m=mesh(sparkGeo,sparkMats[i%3],sparkWorld,pos.x,pos.y+.55,pos.z,1,1,1,false);let a=i*2.399;let v=new THREE.Vector3(Math.cos(a)*(2+Math.random()*4),2+Math.random()*3,Math.sin(a)*(2+Math.random()*4));sparks.push({m,v,life:.45+Math.random()*.25});}}
function shock(pos){
  const water=waterAt(pos);
  const g=new THREE.RingGeometry(water?.949:.83,1,40);
  const m=mesh(g,new THREE.MeshBasicMaterial({color:water?0xd5ffff:0xffdf69,
    transparent:true,opacity:water?.58:.85,side:THREE.DoubleSide,depthWrite:false}),
    sparkWorld,pos.x,Math.max(.20,pos.y+.025),pos.z,1,1,1,false);
  m.rotation.x=-Math.PI/2;m.renderOrder=2;
  rings.push({m,life:.55,water});
}
const targetRing=mesh(new THREE.RingGeometry(.72,.81,32),new THREE.MeshBasicMaterial({color:0xffed66,side:THREE.DoubleSide}),scene,0,.18,0,1,1,1,false);targetRing.rotation.x=-Math.PI/2;targetRing.visible=false;

function setToast(s,secs=1.6){$('toast').textContent=s;$('toast').classList.add('show');toastTime=secs}
function floatText(text,p,color){let el=document.createElement('div');el.className='float';el.textContent=text;if(color)el.style.color=color;$('floating').append(el);effects.push({el,pos:p.clone().add(new THREE.Vector3(0,1.5,0)),t:0});}
function refreshUI(){
 $('score').textContent=score.toLocaleString();$('heatBar').style.width=heat+'%';$('heatText').textContent=heat<26?'平穏':heat<60?'注意':'大混乱';$('goalBar').style.width=Math.min(score/1600*100,100)+'%';
 $('ringCount').textContent=gateCount+'/'+gates.length;let done=0;$('missionList').innerHTML=Object.entries(types).map(([k,v])=>{let c=Math.min(count[k]||0,v.target);let completed=c===v.target;if(completed)done++;return '<div class="mission '+(completed?'complete':'')+'"><span class="emoji">'+v.icon+'</span><span class="name">'+v.action+'</span><b>'+ (completed?'✓':c+'/'+v.target)+'</b></div>'}).join('');$('doneCount').textContent=done+'/4';
 $('combo').textContent=combo>1&&elapsed-lastPrank<COMBO_WINDOW?combo+' COMBO!':'';
}
let pendingAlt='';
// The locked mouse aims from the centre. Touch and unlocked clicks use
// their actual screen coordinates. Let empty glass pass through to look.
function bindCockpit(surface){
 let pointer=null,action=null;
 const aiming=() => free&&status==='playing'&&valley?.piloting&&valley.inCockpit&&!inDialog();
 const hit=e=>{
   if(!aiming())return null;
   if(document.pointerLockElement===surface)return valley.bridge.hitControl(camera,0,0);
   const rect=surface.getBoundingClientRect();
   return valley.bridge.hitControl(camera,(e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
 };
 const setLever=mode=>{
   valley.leverInput=mode==='up'?1:mode==='down'?-1:0;
   if(mode==='hold'){
     const a=valley.nest.estate.dock;
     if(a.route)valley.landShip(null);
     a.auto=0;
   }
 };
 const reset=()=>{
   if(valley)valley.leverInput=0;
   if(action==='wheel'&&valley?.yacht)valley.yacht.grip=null;
   pointer=action=null;
 };
 surface.addEventListener('pointerdown',e=>{
   if(pointer!==null||e.button!==0)return;
   const wheel=free&&status==='playing'&&!inDialog()&&!document.pointerLockElement&&
      valley?.yacht?.sailing&&valley.yacht.gripWheel(camera,surface.getBoundingClientRect(),e.clientX,e.clientY);
   const target=wheel?'wheel':hit(e);
   if(!target)return;
   e.preventDefault();e.stopImmediatePropagation();
   pointer=e.pointerId;action=target;
   if(!document.pointerLockElement)surface.setPointerCapture(e.pointerId);
   if(!wheel&&action!=='auto'&&action!=='nav')setLever(action);
 },true);
 surface.addEventListener('pointermove',e=>{
   if(pointer!==e.pointerId)return;
   if(action==='wheel'){
     if(valley?.yacht?.grip)valley.yacht.grip.x=e.clientX;
     return;
   }
   if(!aiming()||action==='auto'||action==='nav')return;
   const target=hit(e);
   if(target==='up'||target==='down'||target==='hold')setLever(target);
 },true);
 surface.addEventListener('pointerup',e=>{
   if(pointer!==e.pointerId)return;
   const tap=hit(e)===action?action:null;
   reset();
   if(tap==='nav'||tap==='auto'){
     const a=valley.nest.estate.dock;
     clearInput();
     if(tap==='auto'&&a.route)valley.landShip(null);
     else if(tap==='auto'&&a.auto){a.auto=0;valley.toast('自動昇降を止めました',1.8)}
     else valley.openMap();
   }
 },true);
 for(const name of ['pointercancel','lostpointercapture'])surface.addEventListener(name,e=>{
   if(e.pointerId===pointer)reset();
 });
 document.addEventListener('pointerlockchange',()=>{
   document.body.classList.toggle('helmAim',document.pointerLockElement===surface);
   reset();
 });
 window.addEventListener('blur',reset);
 return reset;
}
const releaseLever=bindCockpit(renderer.domElement);
function clearForMap(){
 const boost=['ShiftLeft','ShiftRight'].filter(k=>key.has(k));
 clearInput();
 for(const k of boost)key.add(k);
}
function clearInput(){
 if(valley?.guard)valley.guard.held=false;
 releaseLever();
 pendingAlt='';descend=false;
 key.clear();joy.set(0,0);jumpHeld=dashHeld=false;jumpPressed=0;
 prankBuffer=0;joyID=null;
 follow.pointer=null;follow.clearPilot();
 $('stick').style.transform='translate(-50%,-50%)';
}
// Retain full detail on fast displays. When frames repeatedly exceed 40ms,
// reduce just the drawing buffer in free flight. The HUD remains at native size.
const coarseFlight=matchMedia('(pointer:coarse)');
let slowFrames=0,fastFrames=0;
function flightResolution(dt){
 if(software)return;
 const ratio=renderer.getPixelRatio();
 const japanTouch=mobileGraphics&&document.body.classList.contains('japan');
 const limit=Math.min(devicePixelRatio,japanTouch?mobileLimit():coarseFlight.matches?1.25:1.5,
                      Math.sqrt(2180000/(innerWidth*innerHeight)));
 const min=Math.min(japanTouch?.66:.8,limit);
 slowFrames=dt>.04?slowFrames+1:Math.max(0,slowFrames-1);
 fastFrames=dt<.02?fastFrames+1:0;
 let desired=Math.min(ratio,limit);
 if(slowFrames>32)desired=Math.max(min,desired*.85);
 if(fastFrames>240)desired=Math.min(limit,ratio*1.1);
 if(Math.abs(desired-ratio)>.01){
   renderer.setPixelRatio(desired);
   slowFrames=fastFrames=0;
 }
}
function startFlight(event){
 flip.reset();
 if(status==='loading')return;
 const study=event?.currentTarget?.id==='study'||(free&&valley?.learning);
 if(!study)follow.captureOnStart(event);
 clearInput();
 if(!valley){
  const id=event?.currentTarget?.id;
  if(id==='japan'){selectJapan(makeJapan(japanObjects));document.body.classList.add('japan')}
  valley=new Roam(software,sfx,setToast,npcs,id==='stroll'||id==='japan');
  dressFlock();
 }
 if(camera.view?.enabled)camera.clearViewOffset();
 free=true;status='playing';elapsed=0;
 renderer.shadowMap.enabled=false;
 document.body.classList.add('roaming');
 $('overlay').classList.add('hidden');
 $('prompt').classList.remove('show');
 

 for(const [act,label,icon] of [['jump','ジャンプ','↑'],['dash','加速','»'],['prank','つかまえる','<svg width="33" height="24" viewBox="0 0 34 22" fill="currentColor"><path d="M10 9Q21 -4 33 11Q22 25 10 13L1 20V2Z"/><circle cx="25" cy="10" r="2" fill="#ffdb50"/></svg>']]){
   const button=document.querySelector('[data-act='+act+']');
   button.setAttribute('aria-label',label);button.querySelector('small').textContent=label;button.querySelector('span').innerHTML=icon;
 }
 showControls(true);
 player.scale.setScalar(MIAOWL_SCALE);
 valley.start(player,follow,study);sfx.start(false);
}
function homeButton(){
 const back=document.createElement('button');back.className='secondary';back.id='backHome';
 back.textContent='モード選択へ';back.onclick=()=>location.reload();
 $('intro').append(back);
}
function reset(event){
 flip.reset();
 if(free){startFlight(event);return}
 follow.captureOnStart(event);
 clearInput();
 actor.rotation.set(0,0,0);actor.position.set(0,0,0);actor.visible=true;actor.scale.setScalar(1);
 player.scale.setScalar(MIAOWL_SCALE);
 gateGroup.visible=true;for(const gate of gates)gate.g.visible=true;
 diving=gliding=diveMarker.visible=false;pilotYaw=null;
 gateCount=nextTrail=flapKick=0;groundY=.03;
 $('prompt').dataset.text='';$('prompt').classList.remove('show');
 for(const p of sparks)sparkWorld.remove(p.m);
 for(const p of rings){sparkWorld.remove(p.m);p.m.geometry.dispose();p.m.material.dispose()}
 sparks.length=rings.length=0;

 score=heat=combo=elapsed=0;remaining=90;lastPrank=-99;count={ball:0,drink:0,float:0,person:0};invuln=prankAnim=prankCD=0;player.position.set(0,.03,6);angle=Math.PI;player.rotation.y=angle;vy=0;wingbeat.reset();flight=endurance;airFlaps=0;shake=0;follow.reset();walking=flapTime=bank=stride=inFlight=landTime=0;targetRing.visible=false;vel.set(0,0,0);jumpHeld=dashHeld=false;jumpPressed=0;key.clear();joy.set(0,0);$('stick').style.transform='translate(-50%,-50%)';
 for(let o of targets){o.startle=o.life=0;o.g.position.copy(o.spawn);o.g.rotation.set(0,0,0);o.v.set(0,0,0);o.done=false;if(o.rot)o.rot.set(0,0,0);if(o.alarm){o.angry=0;o.alarm.visible=false;o.body.rotation.set(0,0,0);o.body.position.set(0,0,0);}}
 for(let e of effects)e.el.remove();effects.length=0;$('timer').textContent='1:30';$('timerBox').classList.remove('urgent');refreshUI();status='playing';$('overlay').classList.add('hidden');$('tip').textContent='空中で '+inputName('KeyQ')+' で急降下！';setToast('ジャンプは2回まで　3回目か長押しで空へ！',3.5);sfx.start();
}
function finish(){
 if(document.pointerLockElement)document.exitPointerLock();
 clearInput();$('toast').classList.remove('show');
 status='ended';$('overlay').classList.remove('hidden');$('prompt').classList.remove('show');const rank=score>=2500?'S':score>=1600?'A':score>=800?'B':'C';let newBest=score>best;if(newBest){best=score;try{localStorage.setItem('miaowl-best',String(best))}catch{}}
 $('best').textContent=best;$('intro').className='intro finish';$('intro').innerHTML='<div class="intro-tag">POOL PARTY　｜　'+(score>=1600?'目標クリア！':'タイムアップ')+'</div><h1>CHAOS <em>RANK '+rank+'</em></h1><div class="result-score">'+score.toLocaleString()+' <small>pts</small></div><div class="round-stat">ミッション '+$('doneCount').textContent+'　飛行リング '+gateCount+'/'+gates.length+'</div><p class="intro-desc">'+(newBest?'新記録達成！ ': '')+'アイテムとゲストに '+Object.values(count).reduce((a,b)=>a+b,0)+' 回いたずら成功。<br>ベストスコア：'+best.toLocaleString()+' pts</p><button class="primary" id="retry">もう一度遊ぶ <span>▶</span></button>';$('retry').onclick=reset;homeButton();sfx.finish(score>=1600)
}
function pause(event){
 if(status==='playing'){
   if(document.pointerLockElement)document.exitPointerLock();
   clearInput();status='paused';$('nestMenu').close();$('lesson').close();$('worldMap').close();$('market').close();sfx.pause();valley?.sound.reset();
   $('overlay').classList.remove('hidden');$('intro').className='intro finish';
   const line=free?'飛行距離 '+$('skyDist').textContent+'　サケ '+valley.salmon+' 匹　ブラックバス '+valley.bass+' 匹':'残り時間 '+$('timer').textContent+' ・ '+score.toLocaleString()+' pts';
   $('intro').innerHTML='<div class="intro-tag">'+(free?valley.scenic?'空の散歩':'FREE FLIGHT':'POOL PARTY')+'</div><h1>一時<em>停止</em></h1><p class="intro-desc">'+line+'</p><button class="primary" id="resume">ゲームを再開 <span>▶</span></button><button class="secondary" id="restart">最初からやり直す</button>';
   $('resume').before(lookSelector);
   $('resume').onclick=pause;$('restart').onclick=reset;
   const config=document.createElement('button');config.className='secondary';config.id='pauseKeys';
   config.textContent='操作・設定';config.onclick=openKeys;$('intro').append(config);
   if(!free){
     const b=sfx.pauseMusic=document.createElement('button');
     b.className='secondary';b.id='pauseMusic';b.onclick=()=>sfx.toggleMusic();
     $('intro').append(b);sfx.musicLabels();
   }
   if(free){
     const sound=document.createElement('button');sound.className='secondary';sound.id='pauseWing';
     sound.textContent='飛行船の音';sound.onclick=openWings;$('intro').append(sound);
   }
   homeButton();
 }else if(status==='paused'){
   follow.captureOnStart(event);
   status='playing';sfx.resume();$('overlay').classList.add('hidden');
 }
}
$('soar').onclick=$('stroll').onclick=$('japan').onclick=$('study').onclick=startFlight;
$('openMarket').onclick=()=>{
 if(free&&!valley.scenic&&status==='playing'){clearInput();if(valley.piloting)valley.helm(false);valley.market.open()}
};
$('langSwitch').onclick=()=>{if(free&&status==='playing'){clearInput();valley.setEnglish(!valley.learning)}};
$('hangar').onclick=()=>{if(free&&status==='playing'){clearInput();valley.openFleet()}};
$('endEnglish').onclick=()=>{valley.setEnglish(false);$('lesson').close()};
$('learnBook').onclick=()=>{
 if(free&&!valley.scenic&&status==='playing'){clearInput();valley.english.open(false,valley.nearHost())}
};
$('play').onclick=reset;$('pause').onclick=pause;
let diving=false, prankBuffer=0, flapKick=0, nextTrail=0, gateCount=0;
const diveMarker=mesh(new THREE.RingGeometry(DIVE_RADIUS-.055,DIVE_RADIUS,64),
  new THREE.MeshBasicMaterial({color:0xffdd42,side:THREE.DoubleSide,depthWrite:false}),
  scene,0,.34,0,1,1,1,false);
diveMarker.rotation.x=-Math.PI/2;
diveMarker.visible=false;
const previousPos=new THREE.Vector3();
const gateGroup=group(scene);
gateGroup.visible=false;
const gates=courses.flat().map(([x,y,z],i)=>{
  const center=new THREE.Vector3(x,y,z);
  const g=group(gateGroup,x,y,z);
  const rim=mesh(new THREE.TorusGeometry(1.36,.083,8,40),M.yellow,g,0,0,0,1,1,1,false);
  const glint=new THREE.MeshBasicMaterial({color:0xfffaaf});
  mesh(new THREE.TorusGeometry(1.36,.031,6,40),glint,g,0,0,.074,1,1,1,false);
  for(let k=0;k<4;k++){
    const a=k*Math.PI*.5;
    mesh(sparkGeo,glint,g,Math.sin(a)*1.36,Math.cos(a)*1.36,0,1.35,2,1,false);
  }
  return {g,center,rim,course:Math.floor(i/3)};
});
function flyThrough(oldZ){
  if(diving || player.position.y<.45)return;
  for(const {g,center,course} of gates){
    if(!g.visible || !gateCrossed(player.position,oldZ,center))continue;
    g.visible=false;
    wingbeat.energy=flight=endurance;
    gateCount++;
    const clear=!gates.some(gate=>gate.course===course&&gate.g.visible);
    sfx.ring(clear);
    const gain=clear?300:100;
    score+=gain;
    burst(center,14);
    floatText('+'+gain+'  リング '+gateCount+'/'+gates.length+'',center);
    setToast(clear?'リング制覇！ +300':'翼のスタミナ回復！',1);
    refreshUI();
  }
}
function hitTarget(o,dir,kind){
  if(o.done)return;
  o.done=true;
  const air=kind==='air',chain=kind==='chain';
  dir.y=0;
  if(dir.lengthSq()<.01)dir.set(Math.sin(angle),0,Math.cos(angle));
  dir.normalize();
  count[o.type]++;
  combo=elapsed-lastPrank<=COMBO_WINDOW?combo+1:1;
  lastPrank=elapsed;
  sfx.hit(o.type,player.position,o.g.position,follow.yaw,chain,combo);
  const gain=reward(types[o.type].pts,combo,kind);
  score+=gain;
  heat=clamp(heat+(o.type==='person'?21:12),0,100);
  if(o.type==='person'){
    o.angry=5+heat*.045;
    o.startle=.52;
    o.alarm.visible=true;
    o.v.copy(dir).multiplyScalar(4.5);
  }else{
    o.life=1.55;
    o.v.copy(dir).multiplyScalar(air?10:o.type==='float'?7:8.7);
    o.v.y=o.type==='drink'?2.9:o.type==='float'?1.25:air?4.8:3.3;
    o.rot.set(3+Math.random()*6,2,4);
  }
  burst(o.g.position,air?16:10);
  const reaction=chain?'玉突き！':air?'急降下！':o.type==='person'?'ビックリ！':o.type==='drink'?'ガシャッ！':'バビューン！';
  floatText('+'+gain+'  '+reaction,o.g.position);
  if(chain)setToast('玉突き連鎖！  +90 ボーナス',1.35);
  if(count[o.type]===types[o.type].target){
    sfx.mission();
    score+=150;
    setToast(types[o.type].name+' 達成！ +150',1.7);
  }
  if(heat>55)for(const n of npcs)if(n.done&&n.angry>0)n.angry=Math.max(n.angry,5);
  refreshUI();
}
function reachable(p,air){
  return inReach(targets,p,air).filter(o=>solids.clear(p,o.g.position));
}
function resolvePrank(air){
  const hits=reachable(player.position,air);
  if(!air&&hits.length>1)hits.length=1;
  prankAnim=.38;
  prankCD=air?.48:.32;
  shake=air?.23:.12;
  if(air)shock(player.position);
  if(!hits.length&&!air)sfx.miss();
  if(!hits.length){floatText('空振り！',player.position,'#cdebe6');return}
  if(hits.length>1)setToast(hits.length+'連鎖カオス！',1.25);
  for(const o of hits){
    const d=o.g.position.clone().sub(player.position);
    hitTarget(o,d,air?'air':'ground');
  }
}
function perform(action){
  if(status!=='playing'||inDialog())return;
  if(free&&valley.rescue?.active){valley.rescue.command(action);return}
  if(free&&valley.prize?.active){valley.prize.command(action);return}
  if(action==='KeyL'){
    if(!mousePilot.enabled||(follow.onFoot&&!follow.looking)||follow.airship){
      setToast('今はマウスで見回せます',1.35);return;
    }
    follow.toggleFlightLook();
    setToast(follow.looking?'見回し中　'+keyName('KeyL')+' で操縦へ':'マウス操縦　'+keyName('KeyL')+' で見回す',1.5);
    return;
  }
  if(action==='KeyX'){follow.recenterView();return}
  if(action==='KeyE'){prank();return}
  if(action!=='KeyQ')return;
  follow.stick.reset();
  if(free){valley.dive(jumpHeld);return}
  if(!diving&&prankCD<=0&&player.position.y-groundY>.26){
    diving=true;gliding=false;vy=-11;vel.set(0,0,0);
    prankBuffer=0;sfx.dive();
  }
}
function prank(){
  if(free){if(status==='playing')valley.catchFish();return}
  if(status==='playing'&&!diving&&prankCD<.14)prankBuffer=.20;
}

function avoidEquipment(p){
  for(const o of targets){
    if(o.done||o.type==='person'||o.type==='drink')continue;
    const ball=o.type==='ball';
    solids.separate(p,o.g.position,radius,bodyHeight,ball?.39:.71,ball?.79:.39,vel);
  }
}

function updateMovement(dt,t){
  if(follow.firstPerson&&follow.snap)follow.yaw=angle-Math.PI+follow.lookTurn;
  const mx=(key.has('KeyD')||key.has('ArrowRight')?1:0)-(key.has('KeyA')||key.has('ArrowLeft')?1:0)+joy.x;
  const mz=(key.has('KeyS')||key.has('ArrowDown')?1:0)-(key.has('KeyW')||key.has('ArrowUp')?1:0)+joy.y;
  const stick=follow.stick;
  // Steer the flight direction itself. Visual camera turns and camera
  // smoothing must never feed back into Miaowl's trajectory.
  if(mousePilot.enabled&&canPilot()){
    if(pilotYaw===null)pilotYaw=angle-Math.PI;
    pilotYaw-=stick.turn*1.72*dt;
  }else pilotYaw=null;
  follow.direction(mx,mz,move,pilotYaw);
  if(stick.turn)follow.strafe=stick.turn;
  const sprint=dashHeld||key.has('ShiftLeft')||key.has('ShiftRight');
  const p=player.position;
  const frames=Math.max(1,Math.ceil(dt*60)), step=dt/frames;
  for(let i=0;i<frames;i++){
    const oldZ=p.z;
    if(flip.running){
      const x=p.x;
      if(!flip.advance(step,true,p)){vy=0;vel.set(0,0,0);continue}
      groundY=solids.floor(p,support(p));
      angle=Math.PI-flip.heading;pilotYaw=null;vy=0;
      vel.set((p.x-x)/step,0,(p.z-oldZ)/step);
      gliding=true;flyThrough(oldZ);continue;
    }
    const submerged=waterAt(p);
    groundY=solids.floor(p,support(p));
    const onGround=p.y<=groundY+1e-5&&vy<=0;
    const airSpeed=sprint?9.75:7.25;
    vy=wingbeat.step(step,onGround,jumpPressed,jumpHeld,diving,vy,stick.pitch,airSpeed);
    jumpPressed=0;
    if(wingbeat.jump.leap){
      if(onGround&&p.y<0){vy+=1.42;shock(p)}
      landTime=0;
    }
    if(wingbeat.down){
      if(onGround&&p.y<0){vy+=1.42;shock(p)}
      flapTime=1.72;flapKick=.32;
      sfx.flap(wingbeat.jump.launch);
      if(onGround||wingbeat.beats<=2)burst(p,5);
    }
    flight=wingbeat.energy;airFlaps=wingbeat.taps;
    if(prankBuffer>0&&!diving&&prankCD<=0){
      if(p.y-groundY>.26){
        perform('KeyQ');
      }else if(vy<=0 && (reachable(p,false).length || prankBuffer<=step)){
        resolvePrank(false);prankBuffer=0;
      }
    }
    prankBuffer=Math.max(0,prankBuffer-step);
    gliding=!diving&&wingbeat.glide;
    const airborne=!onGround||wingbeat.down||wingbeat.jump.leap;
    const speed=airborne?airSpeed*Math.cos(wingbeat.pitch):(sprint?7.95:5.05)*(submerged?p.y<swimmingY?.55:.72:1);
    if(!diving){
      const k=1-Math.exp(-step*(move.lengthSq()<.001?21:onGround||wingbeat.pitch?16:10));
      vel.x+=(move.x*speed-vel.x)*k;vel.z+=(move.z*speed-vel.z)*k;
      solids.walk(p,vel.x*step,vel.z*step,people,null,vel);
      avoidEquipment(p);
    }
    const oldFloor=groundY;
    groundY=solids.floor(p,support(p));
    // Follow the pool slope when walking instead of firing a new landing each step.
    if(!airborne&&(submerged||waterAt(p))&&Math.abs(groundY-oldFloor)<.25)p.y=groundY;
    const headroom=solids.headroom(p);
    const fromY=p.y;
    p.y=clamp(p.y+vy*step,groundY,headroom);
    if(fromY>=guestHeight&&p.y<guestHeight){
      solids.walk(p,0,0,people,null,vel);
      groundY=solids.floor(p,support(p));
    }
    if(p.y>=headroom)vy=Math.min(0,vy);
    if(p.y<=groundY){
      if(!onGround){
        if(vy<-.5||diving){
          landTime=.32;
          sfx.land(p,diving,-vy);
          burst(p,diving?16:6);
          if(diving){diving=false;resolvePrank(true)}
          else if(vy<-4||waterAt(p))shock(p);
        }
        wingbeat.land();stick.reset();pilotYaw=null;
      }
      vy=0;airFlaps=0;flight=endurance;gliding=false;
    }
    flyThrough(oldZ);
  }
  const speed=vel.length(),onGround=p.y<=groundY&&vy<=0;
  follow.trackPitch(dt,wingbeat.pitch,vy,speed);
  document.querySelector('[data-act=prank] small').textContent=onGround?'いたずら':'急降下';
  const turn=pilotYaw!==null?deltaAngle(angle,pilotYaw+Math.PI):
    speed>.17?deltaAngle(angle,Math.atan2(vel.x,vel.z)):0;
  if(!flip.running)angle+=turn*(1-Math.exp(-15*dt));
  bank=THREE.MathUtils.damp(bank,flip.running?0:pilotYaw===null?clamp(turn,-1,1):-stick.turn,9,dt);
  player.rotation.y=angle;
  walking+=speed*dt*2.55;
  const swimming=onGround&&p.y<swimmingY;
  sfx.move(p,speed,onGround,sprint,walking,dt);
  stride=THREE.MathUtils.damp(stride,onGround?Math.min(1,speed/4):0,16,dt);
  inFlight=THREE.MathUtils.damp(inFlight,onGround||wingbeat.jump.jumping?0:1,onGround?12:15,dt);
  landTime=Math.max(0,landTime-dt);
  flapKick=Math.max(0,flapKick-dt);
  // One complete wing stroke per repeat. No discontinuity at the next beat.
  if(wingbeat.powered)flapTime=1.72+Math.PI*2*(1-wingbeat.wait/.52);
  else flapTime+=dt*(flapKick>0?17:gliding?5:11);
  const land=Math.sin(Math.PI*landTime/.32)*(landTime/.32);
  const action=Math.sin(prankAnim*8);
  const bob=Math.abs(Math.sin(walking))*.052*stride;
  actor.position.y=swimming?.05*Math.sin(t*4.4):bob+.012*Math.sin(t*2.8)*(1-stride)+inFlight*.035;
  actor.rotation.z=Math.sin(walking)*.046*stride-.23*bank+.15*action;
  posePitch(actor,diving?.77:swimming?.12:gliding?.29:vy>0?-.17:vy<0?.13:stride*.09,follow.flightPitch,dt,15);
  actor.scale.set(1+.10*action+.12*land,1-.08*action-.24*land+.035*inFlight,1+.08*land);
  actor.visible=invuln<=0||Math.floor(t*12)%2===0;
  animateMiaowl({time:t,phase:walking,stride,flight:inFlight,glide:gliding,flap:flapTime,land,action,bank,dive:diving?1:THREE.MathUtils.smoothstep(-follow.flightPitch,.7,1.4),menu:false,look:clamp(turn*Math.exp(-15*dt),-.72,.72)});
  nextTrail-=dt;
  if(nextTrail<=0&&onGround&&(swimming||speed>2&&(sprint||waterAt(p)))){
    nextTrail=swimming?(speed>1?.32:.92):.16;
    if(waterAt(p))shock(p); else burst(p,2);
  }
  $('flightBar').style.width=Math.round(flight/endurance*100)+'%';
  $('flightText').textContent=swimming?'泳ぎ中':wingbeat.label(onGround,diving);
}
window.addEventListener('keydown',e=>{
 if(e.target.id==='jpSearch')return;
 if(pendingAlt&&e.code!==pendingAlt)pendingAlt='';
 if($('market').open&&e.target.tagName!=='INPUT'&&logical(e)==='KeyK'&&!e.repeat){e.preventDefault();$('market').close();return}
 if($('worldMap').open&&logical(e)==='KeyJ'&&!e.repeat){e.preventDefault();$('worldMap').close();return}
 if($('nestMenu').open&&logical(e)==='Digit1'&&!e.repeat){e.preventDefault();$('nestMenu').close();return}
 if($('worldMap').open&&valley?.atlasFlying()){
   const code=logical(e);
   if(code==='ShiftLeft'||code==='ShiftRight'){key.add(code);return}
   if(code==='KeyF'&&valley.piloting){
     e.preventDefault();
     if(!e.repeat)valley.cruise();
     return;
   }
 }
 if(inDialog())return;
 const code=logical(e);if(!code)return;
 if(status==='playing'&&code!=='Escape')e.preventDefault();
 if(e.repeat)return;
 if(code==='Escape'&&document.pointerLockElement){follow.toggleLook();return}
 if(code==='Escape'||code==='KeyP'){pause();return}
 if(code==='KeyV'){changeCamera();return}
 if(status!=='playing')return;
 key.add(code);
 if(free&&valley.rescue?.active&&code!=='Space'){valley.rescue.command(code);return}
 if(free&&valley.prize?.active&&code!=='Space'){valley.prize.command(code);return}
 if(free&&code==='Digit5'&&valley.prize?.ready&&!valley.prize.owned){valley.prize.start(true);return}
 if(code==='KeyX'||code==='KeyQ'||code==='KeyE')perform(code);
 if(free&&code==='KeyZ'&&(valley.nest.aboard||valley.indoor?.ship)&&valley.p.grounded&&!valley.viewing)valley.helm(!valley.piloting);
 else if(code==='KeyZ')requestFlip();
 if(code==='KeyM')follow.toggleLook();
 if(code==='KeyL'){
   // Wait for a solo Alt release so Alt+Tab and browser shortcuts do not toggle.
   if(e.code==='AltLeft'||e.code==='AltRight')pendingAlt=e.code;
   else perform(code);
 }
 if(free&&code==='KeyH')valley.house();
 if(free&&code==='KeyG')valley.piloting?valley.landHere():valley.p.boat?.yacht?valley.yacht.link():valley.release();
 if(free&&code==='KeyN'){clearInput();valley.openNest()}
 if(free&&code==='Digit1'){clearInput();valley.openFleet()}
 if(free&&!valley.scenic&&code==='KeyO'){clearInput();valley.setEnglish(!valley.learning)}
 if(free&&code==='KeyB')valley.toggleReturn();
 if(free&&code==='Digit2')valley.toggleBarrier();
 if(free&&code==='Digit3')valley.toggleSkis();
 if(free&&code==='Digit4')valley.toggleBoat();
 if(free&&code==='Digit5')valley.piloting?valley.toggleMach():valley.turnBoat();
 if(free&&code==='Digit7')valley.guard.toggle();
 if(free&&code==='Digit8')valley.guard.station();
 if(free&&code==='Digit9')valley.guard.backAction();
 if(free&&code==='Digit6'&&(valley.piloting||valley.seaEngine))valley.switchHyper();
 if(free&&code==='KeyR')valley.river();
 if(free&&code==='KeyT')valley.skyTrip(jumpHeld);
 if(free&&!valley.scenic&&code==='KeyK'){clearInput();if(valley.piloting)valley.helm(false);valley.market.open()}
 if(free&&code==='KeyI'&&!valley.indoor)valley.changeSeason();
 if(free&&(code==='KeyY'||code==='KeyU'))valley.light.change(code==='KeyU');
 if(free&&code==='KeyJ'){clearForMap();valley.openMap()}
 if(free&&code==='KeyF')valley.cruise();
 if(code==='Space'){jumpPressed=Math.min(3,jumpPressed+1);jumpHeld=true}
});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(status==='playing'&&free&&valley.guard.armed&&mouseAction(e.button)==='KeyE')valley.guard.hold(e);
});
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
 if(valley?.guard&&(!valley.guard.pointer||valley.guard.pointer===e.pointerId)){
  valley.guard.held=false;valley.guard.pointer=null;
 }
});
window.addEventListener('keyup',e=>{
 const code=logical({code:e.code});key.delete(code);if(code==='Space')jumpHeld=false;
 if(pendingAlt&&e.code===pendingAlt){
   pendingAlt='';e.preventDefault();perform('KeyL');
 }
});
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&status==='playing')pause()});

for(let b of document.querySelectorAll('[data-act]')){let a=b.dataset.act;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(a==='prank'){if(free&&valley.guard.armed)valley.guard.hold(e);prank()}if(a==='dive')perform('KeyQ');if(a==='jump'){jumpPressed=Math.min(3,jumpPressed+1);jumpHeld=true}if(a==='down')descend=true;if(a==='dash')dashHeld=true});const up=()=>{if(a==='jump')jumpHeld=false;if(a==='down')descend=false;if(a==='dash')dashHeld=false};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);}
const joystick=$('joystick');let joyID=null;function updateJoy(e){const r=joystick.getBoundingClientRect();joy.set((e.clientX-r.left-r.width/2)/42,(e.clientY-r.top-r.height/2)/42);if(joy.length()<.13)joy.set(0,0);else joy.setLength(clamp((joy.length()-.13)/.87,0,1));$('stick').style.transform='translate(calc(-50% + '+joy.x*35+'px),calc(-50% + '+joy.y*35+'px))'}
joystick.addEventListener('pointerdown',e=>{if(joyID!==null)return;joyID=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoy(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyID)updateJoy(e)});for(let e of ['pointerup','pointercancel'])joystick.addEventListener(e,event=>{if(event.pointerId!==joyID)return;joyID=null;joy.set(0,0);$('stick').style.transform='translate(-50%,-50%)'});

const clock=new THREE.Clock();
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<650?57:43;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();
function renderLoop(){
 requestAnimationFrame(renderLoop);const realDt=clock.getDelta(),dt=Math.min(realDt,.22),t=status==='playing'?elapsed:clock.elapsedTime;
 if(status==='playing')follow.sampleStick(dt);
 if(free){
   if(status==='playing'){
     const navigating=$('worldMap').open&&valley.atlasFlying();
     if(inDialog()&&!navigating){sfx.jet?.stop();clearInput();return}
     if(navigating)clearForMap();
     flightResolution(realDt);updateFlip(dt);
     valley.update(dt,{renderer,key,joy,jumpHeld,jumpPressed,descend,dashHeld,player,actor,follow,camera,animate:animateMiaowl,flip});
     jumpPressed=0;
     if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show')}
     flip.view(camera,player,follow.firstPerson,valley.world.groundAt);
     if(flip.running&&flip.track&&!follow.firstPerson&&!valley.indoor&&!valley.piloting)
       safeView(camera,valley.p,valley.nest.estate.dock,valley.world.groundAt);
     if(navigating)valley.refreshAtlas(dt);
     valley.guard.update(dt,key);
     if(chosen==='real')realCrew.update(valley,camera);
     valley.rescue.display();
     sfx.tickPA();
     valley.shipAudio(camera);
    valley.nest.estate.barrier.draw(valley);
     valley.guard.render(renderer,camera);
     if(valley.startLesson>0&&--valley.startLesson===0){clearInput();valley.english.open(true)}
   }
   return;
 }
 if(status==='playing'){
  updateFlip(dt);
  elapsed+=dt;remaining=Math.max(0,90-elapsed);let secs=Math.ceil(remaining);$('timer').textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');$('timerBox').classList.toggle('urgent',secs<=15);if(remaining<=0){finish();targetRing.visible=false;return}
  invuln=Math.max(0,invuln-dt);prankCD=Math.max(0,prankCD-dt);prankAnim=Math.max(0,prankAnim-dt);heat=Math.max(0,heat-dt*2.5);
  updateMovement(dt,t);
  for(let o of targets){
   if(o.type==='person'){
    if(o.angry>0){o.angry-=dt;o.alarm.visible=true;let d=player.position.clone().sub(o.g.position);d.y=0;let dist=d.length();if(o.angry>3&&dist>.1){d.normalize();o.v.lerp(d.clone().multiplyScalar(heat>60?3.75:2.8),dt*3);if(o.startle<=0&&dist<radius+guestRadius+.085&&player.position.y<.7&&invuln<=0&&solids.clear(player.position,o.g.position)){invuln=2;heat=Math.max(0,heat-18);score=Math.max(0,score-120);o.angry=0;o.alarm.visible=false;setToast('捕まった！ −120 pts');floatText('−120',player.position,'#ff9a8c');sfx.caught();solids.walk(player.position,d.x*1.35,d.z*1.35,people);refreshUI();}}else{o.v.multiplyScalar(Math.exp(-dt*4))}
      if(o.angry<=0)o.alarm.visible=false;
    }else{let tx=o.spawn.x+Math.sin(t*.55+o.i*2)*.95,tz=o.spawn.z+Math.cos(t*.48+o.i*2)*.63;if(o.done){tx=o.spawn.x;tz=o.spawn.z}let drift=new THREE.Vector3(tx-o.g.position.x,0,tz-o.g.position.z);if(drift.length()>1.2)drift.setLength(1.2);o.v.lerp(drift,Math.min(1,dt*2));o.body.rotation.z=Math.sin(t*2+o.i)*.018;}
    solids.walk(o.g.position,o.v.x*dt,o.v.z*dt,people,player.position,o.v);
    if(o.v.length()>.15){o.g.rotation.y=Math.atan2(o.v.x,o.v.z);o.body.position.y=Math.abs(Math.sin(t*13+o.i))*.095;o.body.rotation.z=Math.sin(t*13+o.i)*.08}else{o.body.position.y=0;}
    for(let limb of o.limbs){let v=o.v.length();limb.o.rotation.x=v>.2?Math.sin(t*12+o.i)*limb.side*(limb.arm?-.65:.7):0;limb.o.rotation.z=limb.arm?limb.side*(o.angry>0?.6:.19):0;}
    if(o.startle>0){
      o.startle=Math.max(0,o.startle-dt);
      const surprise=Math.sin(o.startle/.52*Math.PI);
      o.body.position.y+=surprise*.54;
      o.body.rotation.x=-surprise*.32;
      for(const a of o.limbs)if(a.arm)a.o.rotation.z=a.side*(.65+surprise*1.85);
    }else o.body.rotation.x=0;
    o.alarm.quaternion.copy(camera.quaternion).premultiply(o.g.quaternion.clone().invert());
   }else if(o.done&&o.v.length()>.02){
     previousPos.copy(o.g.position);
     o.life-=dt;
     const p=o.g.position;
     const r=o.type==='drink'?.205:o.type==='float'?.71:.39;
     const height=o.type==='float'?.42:.77;
     const steps=Math.max(1,Math.ceil(dt*60)),slice=dt/steps;
     for(let i=0;i<steps;i++){
       o.v.y-=slice*12;
       solids.move(p,o.v.x*slice,o.v.z*slice,r,height,o.v,.52);
       const floor=solids.floor(p,waterAt(p)?.16:.03,r);
       const limit=solids.headroom(p,r,height);
       p.y+=o.v.y*slice;
       if(p.y>limit){p.y=limit;o.v.y=-Math.abs(o.v.y)*.42}
       if(p.y<floor){
         if(o.v.y< -2.7)sfx.bounce(o.type,player.position,p,follow.yaw);
         p.y=floor;
         o.v.y=Math.abs(o.v.y)*.35;
         if(o.v.y<.35)o.v.y=0;
         const friction=Math.exp(-slice*(waterAt(p)?4:2.5));
         o.v.x*=friction;o.v.z*=friction;
       }
     }
     o.v.x*=Math.exp(-dt*.65);o.v.z*=Math.exp(-dt*.65);
     o.g.rotation.x+=o.rot.x*dt*Math.min(1,o.v.length()*.6);
     o.g.rotation.z+=o.rot.z*dt*Math.min(1,o.v.length()*.6);
     const other=ricochet(o,previousPos,targets);
     if(other&&solids.clear(p,other.g.position)){
       hitTarget(other,o.v.clone(),'chain');
       o.life=0;
       o.v.multiplyScalar(-.28);o.v.y=2.1;
     }
   }
  }
  const air=player.position.y-groundY>.26||diving;
  const hits=reachable(player.position,air);
  currentNear=hits[0];
  targetRing.visible=!!currentNear;
  if(currentNear){
    targetRing.position.copy(currentNear.g.position);
    targetRing.position.y=Math.max(.21,currentNear.g.position.y+.03);
    targetRing.scale.setScalar(.88+Math.sin(t*8)*.09);
  }
  diveMarker.visible=air;
  diveMarker.position.set(player.position.x,Math.max(.335,groundY+.025),player.position.z);
  const prompt=$('prompt');
  const caption=diving?'急降下！':air?'急降下　'+hits.length+' 件':currentNear?types[currentNear.type].action:'';
  if(caption!==prompt.dataset.text){
    prompt.dataset.text=caption;
    prompt.innerHTML='<b class="prompt-key">'+(coarseFlight.matches?'':inputName(air?'KeyQ':'KeyE'))+'</b> '+caption;
    prompt.classList.toggle('show',!!caption);
  }
  $('comboBar').style.transform='scaleX('+clamp(1-(elapsed-lastPrank)/COMBO_WINDOW,0,1)+')';
  if(combo&&elapsed-lastPrank>COMBO_WINDOW){combo=0;$('combo').textContent=''}$('heatBar').style.width=heat+'%';$('heatText').textContent=heat<26?'平穏':heat<60?'注意':'大混乱';
 }
 if(status!=='paused'){
  watermat.userData.time.value=t;
  if(status==='playing'){
    const zoneNow=player.position.y<swimmingY?'プール深部':zone(player.position);
    const hints=[inputName('KeyQ')+' で急降下　'+keyName('KeyM')+' でマウス切替','ボールをゲストや浮き輪に当てると玉突き連鎖！','マウスで見回す　'+inputName('KeyX')+' で視点を戻す','東の浜辺には、空高く飛ぶリングコースがあるよ！'];
    const hint=hints[Math.floor(elapsed/10)%hints.length];
    if($('tip').textContent!==hint)$('tip').textContent=hint;
    if($('area').textContent!==zoneNow)$('area').textContent=zoneNow;
    drawMap($('map'),player,angle,follow.yaw,targets,gates);
    const x=Math.round(player.position.x),z=Math.round(player.position.z);
    sunlight.position.set(x-10,24,z+13);sunlight.target.position.set(x,0,z);
  }
  for(let {a,x,z,i} of waves){a.position.x=x+Math.sin(t*1.2+i)*.22;a.position.z=z+Math.sin(t+i)*.1;a.scale.x=.3+(i%4)*.15+Math.sin(t*3+i)*.10;}
  if(status==='menu'||status==='loading'){
    player.position.set(0,1.1+Math.sin(t*2.5)*.115,6.2);
    player.rotation.y=-.055+.065*Math.sin(t*.72);
    // Leave both extended wings inside the title shot, including the
    // narrower area to the right of the menu in landscape.
    const portrait=camera.aspect<.88;
    const fit=portrait?clamp(1.54*camera.aspect,.72,1.09):clamp(.54*camera.aspect,.90,1.36);
    actor.position.y=.07*Math.sin(t*3)+(chosen==='real'?((portrait?1.09:1.36)-fit)*.87:0);
    actor.scale.setScalar(chosen==='anime'?(portrait?.90:1.20):fit);
    actor.rotation.z=Math.sin(t*1.8)*.032;
    animateMiaowl({time:t,phase:0,stride:0,flight:1,glide:false,flap:t*4.6,land:0,action:0,bank:0,dive:0,menu:true});
  }
 for(let i=sparks.length-1;i>=0;i--){let p=sparks[i];p.life-=dt;p.v.y-=10*dt;p.m.position.addScaledVector(p.v,dt);p.m.rotation.x+=dt*7;p.m.scale.setScalar(Math.max(.15,p.life*2));if(p.life<=0){sparkWorld.remove(p.m);sparks.splice(i,1)}}
 for(let i=rings.length-1;i>=0;i--){let p=rings[i];p.life-=dt;p.m.scale.setScalar(p.water?.46+(1-p.life/.55)*.98:1+(1-p.life/.55)*3);p.m.material.opacity=Math.max(0,p.life/.55)*(p.water?.63:1);if(p.life<=0){sparkWorld.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();rings.splice(i,1)}}
  shadow.position.x=player.position.x;shadow.position.z=player.position.z;shadow.position.y=Math.max(waterAt(player.position)?.185:.035,groundY+.006);shadow.scale.setScalar(player.scale.x*(1+Math.max(0,player.position.y-groundY)*.11));
 }
 const menu=status==='menu'||status==='loading';
 if(status!=='paused') {
   const air=status==='playing'&&player.position.y>groundY+.01&&!wingbeat.jump.jumping
     ?{time:t,wing:flapTime,turn:follow.strafe*1.52,speed:vel.length()*2,
       rise:vy,glide:Number(gliding||diving)}:null;
   follow.update(player.position,angle,vel,dt,t,shake,menu,air,pilotYaw);
   flip.view(camera,player,follow.firstPerson,()=>groundY);
   shake=Math.max(0,shake-dt);
   const d=new THREE.Vector3().subVectors(camera.position,player.position);
   const len=Math.max(.00001,d.x*d.x+d.z*d.z);
   const k=clamp(((shack.position.x-player.position.x)*d.x+(shack.position.z-player.position.z)*d.z)/len,0,1);
   const qx=player.position.x+d.x*k,qz=player.position.z+d.z*k;
   shack.visible=menu||follow.firstPerson||!(Math.abs(qx)<3.85&&Math.abs(qz-shack.position.z)<1.95&&player.position.y+d.y*k<3.2&&k>.02);
 }
 if(status==='playing'&&toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show')}
 for(let i=effects.length-1;i>=0;i--){let e=effects[i];if(status!=='paused')e.t+=dt;if(e.t>1.25){e.el.remove();effects.splice(i,1);continue}let p=e.pos.clone();p.y+=e.t*1.4;p.project(camera);e.el.style.left=(p.x*.5+.5)*innerWidth+'px';e.el.style.top=(-p.y*.5+.5)*innerHeight+'px';e.el.style.opacity=Math.min(1,(1.25-e.t)*3);}
 renderer.render(scene,camera);
}
camera.position.set(0,7,18);refreshUI();renderLoop();
