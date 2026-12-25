import * as T from './vendor/three.module.min.js';
import {bridgeGlass,helmZ,helmHeight,meowlBadge,hyperSpeed} from './homestead.mjs';
import {canopyPoint,discardRig} from './airframes.mjs';
import {bake,group,shape,box,ball,cone} from './village.mjs';
import {clamp,mix,localHeight,MAX_ALT,random} from './valley.mjs';

const tau=Math.PI*2,walnut=0x552b2a,oak=0xb65a2e,amber=0xeb934a,brass=0xfcb649,light=0xffefaa,
      teal=0x187882,mint=0x63cfc1,blue=0x133848,black=0x0d2230,red=0xf25741;
const rim=new T.CylinderGeometry(1,1,1,48);
function coin(g,c,x,y,z,r,d){
 return shape(g,rim,c,x,y,z,r,d,r,0,0,Math.PI/2);
}
function ring(g,c,x,y,z,r,b){
 return shape(g,new T.TorusGeometry(r,b,7,48),c,x,y,z,1,1,1);
}
function beam(g,c,x,y,z,X,Y,Z,r){
 const start=new T.Vector3(x,y,z),dir=new T.Vector3(X,Y,Z).sub(start);
 const o=shape(g,new T.CylinderGeometry(r,r,dir.length(),9),c,(x+X)/2,(y+Y)/2,(z+Z)/2,1,1,1);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
}
function yoke(parent,craft){
 const g=group(parent);
 if(craft==='crystal'){
  ring(g,brass,0,0,0,.144,.009);
  ring(g,mint,0,0,0,.119,.004);
  for(const s of [-1,1]){
   shape(g,cone,s>0?0x7affff:0x149dcc,0,.06*s,.04,.073,.12,.073,s>0?0:Math.PI);
   for(let j=0;j<4;j++){
    const x=.133+j*.011,y=-.085+j*.045;
    beam(g,brass,s*x,y,0,s*(x+.032),y+.021,0,.009);
    const petal=ball(g,j%2?0x5cc493:0x29895d,s*(x+.035),y+.028,.01,.023,.046,.016);
    petal.rotation.z=-s*.57;
   }
  }
  return bake(g);
 }
 const jet=craft==='rotor';
 for(const s of [-1,1]){
  beam(g,jet?black:walnut,0,0,0,s*.148,-.041,0,.025);
  beam(g,jet?mint:brass,0,0,.022,s*.158,-.041,.022,.007);
  if(!jet)for(let i=0;i<4;i++){
   const x=.054+.027*i,y=.003+.017*i;
   const o=ball(g,[brass,amber,oak,walnut][i],s*x,y,.001,.028,.063,.015);
   o.rotation.z=-s*.69;
   ball(g,light,s*x,y+.007,.02,.006);
  }
  const x=.166*s;
  beam(g,jet?blue:oak,x,-.064,0,x,.091,.015,.026);
  for(const y of [-.06,.058])beam(g,jet?red:brass,x,y,.012,x,y+.017,.012,.029);
  ball(g,jet?red:amber,x,.094,.018,.026);
  if(jet)for(let i=0;i<4;i++)box(g,mint,x,.036-.02*i,.035,.033,.005,.004);
 }
 coin(g,jet?black:walnut,0,0,.014,.065,.051);
 coin(g,jet?red:brass,0,0,.044,.056,.016);
 coin(g,teal,0,0,.056,.046,.011);meowlBadge(g,0,0,.064,.038);
 return bake(g);
}
function wheel(parent,craft){
 if(craft!=='balloon')return yoke(parent,craft);
 const g=group(parent);
 for(let i=0;i<8;i++){
  const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
  beam(g,oak,.02*s,.02*c,0,.181*s,.181*c,0,.012);
  for(const d of [.075,.151,.183])ball(g,d===.183?amber:brass,s*d,c*d,.002,.016,.016,.016);
 }
 ring(g,walnut,0,0,0,.134,.021);
 ring(g,oak,0,0,.008,.134,.019);
 ring(g,brass,0,0,.025,.134,.0038);
 for(let j=0;j<8;j++)ball(g,light,.134*Math.cos(j*tau/8),.134*Math.sin(j*tau/8),.029,.005);
 coin(g,walnut,0,0,.012,.06,.047);coin(g,brass,0,0,.038,.054,.014);
 coin(g,teal,0,0,.046,.044,.01);meowlBadge(g,0,0,.055,.034);
 return bake(g);
}

// Only the printed dial face is a texture. The moving brass and red needles
// are meshes, so they also work with the software renderer's texture cache.
function printFace(type){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=384;
 const c=canvas.getContext('2d'),compass=type===0;
 c.translate(192,192);c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
 const bg=c.createRadialGradient(0,-42,12,0,0,188);
 bg.addColorStop(0,compass?'#296875':'#fffbe0');
 bg.addColorStop(1,compass?'#0d3047':'#f8d491');
 c.fillStyle=bg;c.fillRect(-192,-192,384,384);
 const ink=compass?'#ffe8ac':'#1a4051',count=compass?48:40;
 for(let i=0;i<(compass?count:count+1);i++){
  const angle=compass?i*tau/count:(i/count-.5)*4.8,big=i%(compass?6:5)===0;
  const s=Math.sin(angle),v=Math.cos(angle);
  c.strokeStyle=(!compass&&i>35)?'#d34531':ink;c.lineWidth=big?9:4;
  c.beginPath();c.moveTo(s*172,-v*172);c.lineTo(s*(big?146:158),-v*(big?146:158));c.stroke();
 }
 c.fillStyle=ink;
 if(compass){
  c.font='bold 57px sans-serif';
  for(const [i,l] of ['N','E','S','W'].entries())c.fillText(l,Math.sin(i*tau/4)*107,-Math.cos(i*tau/4)*107);
 }else{
  const height=type<0,rpm=type===2,fullScale=type===3?hyperSpeed*3.6:800;
  c.font='900 41px sans-serif';c.fillText(height?'高度':rpm?'回転':'速度',0,75);
  c.font='bold 30px sans-serif';c.fillText(height?'m':rpm?'rpm':'km/h',0,114);
  const labels=height?[0,100,250,500,2000,10000,100000]:rpm?[0,50,100,150,200]:Array.from({length:9},(_,i)=>fullScale*i/8);
  for(const n of labels){
   const a=4.8*((height?localHeight(n)/localHeight(MAX_ALT):n/(rpm?200:fullScale))-.5);
   c.font=type===3?'bold 23px sans-serif':'bold 28px sans-serif';c.fillText(n>=1000?n/1000+'k':String(n),Math.sin(a)*116,-Math.cos(a)*116);
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({map:tex}));
}
function dial(parent,type){
 const g=group(parent),casework=group(g);
 for(const [i,col] of [walnut,brass,light,blue].entries())
  coin(casework,col,0,0,i*.039,1.22-i*.058,.092);
 ring(casework,amber,0,0,.15,1.19,.035);
 bake(casework);
 const face=printFace(type);face.position.z=.171;g.add(face);
 const needle=group(g);
 if(type===0)shape(needle,cone,light,0,-.339,0,.145,.68,.046,Math.PI);
 else box(needle,blue,0,-.106,0,.066,.31,.03);
 shape(needle,cone,red,0,.37,0,type===0?.145:.057,.79,.04);
 coin(needle,blue,0,0,.039,.122,.082);coin(needle,brass,0,0,.087,.072,.042);
 bake(needle);needle.position.z=.21;return {g,needle,face};
}

// All controls live in the same curved wheelhouse, viewed from either
// side of the glass. Local -Z here points towards the bow.
// Instruments shared by all four cockpits. Keep glass, lever and pushbutton
// separate from the baked console so the switch state matches its hit surface.
export function display(parent,w,h,width,height,dynamic=false){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ink=canvas.getContext('2d',{willReadFrequently:dynamic});
 const texture=dynamic?new T.DataTexture(new Uint8Array(width*height*4),width,height):new T.CanvasTexture(canvas);
 texture.flipY=true;texture.colorSpace=T.SRGBColorSpace;
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 parent.add(mesh);
 return {mesh,ink,update(){
   // The lightweight renderer reads the shared byte buffer directly.
   if(dynamic)texture.image.data.set(ink.getImageData(0,0,width,height).data);
   texture.needsUpdate=true;
 }};
}
function consolePod(root,side,w,h){
 const pod=group(root);
 pod.position.set(side*.89,-.435,-1.127);
 pod.scale.setScalar(.805);
 pod.rotation.set(-.27,-side*.335,0,'YXZ');
 const trim=group(pod);
 box(trim,blue,0,-.153,-.172,w*.7,.15,.26);
 box(trim,blue,0,0,-.048,w+.055,h+.055,.13);
 box(trim,brass,0,0,.021,w+.04,h+.04,.02);
 box(trim,black,0,0,.033,w+.021,h+.022,.009);
 for(const x of [-1,1])for(const y of [-1,1])ball(trim,light,x*(w*.5+.012),y*(h*.5+.012),.034,.007);
 bake(trim);return pod;
}
function helmControls(root){
 const left=consolePod(root,-1,.405,.422),right=consolePod(root,1,.55,.44);
 const scale=display(left,.405,.422,288,300),c=scale.ink;
 scale.mesh.position.z=.04;
 c.fillStyle='#123649';c.fillRect(0,0,288,300);
 c.fillStyle='#071a29';c.fillRect(186,15,68,270);
 c.fillStyle='#f9d179';c.fillRect(217,31,6,238);
 for(const [i,txt] of ['▲ 上昇','― 維持','▼ 下降'].entries()){
   c.fillStyle=['#8ef5d4','#fff5ce','#90d8ff'][i];c.font='bold 39px sans-serif';
   c.fillText(txt,13,70+i*96);
   c.fillRect(174,51+i*96,19,6);
 }
 scale.update();
 const lever=group(left);
 box(lever,brass,0,0,.065,.032,.026,.068);
 box(lever,walnut,0,0,.108,.121,.058,.031);
 box(lever,brass,0,0,.129,.122,.054,.018);
 box(lever,red,0,0,.142,.094,.044,.013);
 box(lever,light,0,.01,.15,.071,.006,.003);
 lever.position.x=.107;bake(lever);
 const nav=display(right,.55,.298,352,192,true);
 nav.mesh.position.set(0,.071,.04);
 const button=display(right,.505,.112,360,80,true);
 button.mesh.position.set(0,-.148,.067);
 const bed=group(right);
 box(bed,brass,0,-.148,.049,.535,.127,.03);bake(bed);
 return {lever,scale,nav,button,hit:[scale.mesh,nav.mesh,button.mesh],ray:new T.Raycaster(),next:0};
}
function drawNavigation(panel,canvas,a){
 const {nav,button}=panel,ctx=nav.ink;
 const route=a.route,active=!!(route||a.auto);
 const status=route?route.name:a.hyper==='run'?'超高速巡航':a.hyper?'減速中':a.auto>0?'自動上昇':a.auto<0?'自動下降':'目的地を選ぶ';
 if(panel.status===status&&panel.next>performance.now())return;
 panel.next=performance.now()+225;panel.status=status;
 ctx.fillStyle='#082b39';ctx.fillRect(0,0,352,192);
 // Keep the map's 4:3 aspect ratio. A waypoint at the edge must stay visible.
 ctx.drawImage(canvas,0,0,188,141);
 const speed=(a.groundSpeed||0)*3.6;
 ctx.textAlign='center';
 ctx.fillStyle='#9bf3e3';ctx.font='bold 30px sans-serif';
 ctx.fillText(a.courseName?a.courseName+'へ':a.port?'停泊中':'停留中',270,37,150);
 ctx.fillStyle='#fff9e4';ctx.font='bold 48px sans-serif';
 ctx.fillText(speed.toFixed(speed<10?1:0),270,92,145);
 ctx.fillStyle='#a9ced2';ctx.font='bold 26px sans-serif';
 ctx.fillText('対地 km/h',270,128);
 ctx.textAlign='left';
 ctx.fillStyle='#0b3547';ctx.fillRect(0,141,352,51);
 ctx.fillStyle='#ffdd81';ctx.font='bold 34px sans-serif';ctx.fillText('ナビ',12,179);
 ctx.fillStyle='#f3ffff';ctx.font='bold 32px sans-serif';ctx.fillText(status,98,179,202);
 ctx.fillText('↗',306,179);
 nav.update();
 if(panel.auto===active)return;
 panel.auto=active;
 const c=button.ink;
 c.fillStyle=active?'#ae422a':'#14695f';c.fillRect(0,0,360,80);
 c.fillStyle=active?'#ffeb89':'#a5f9dc';
 c.beginPath();c.arc(33,40,12,0,tau);c.fill();
 c.fillStyle='#fff9dd';c.font='bold 43px sans-serif';
 c.fillText(active?'自動操縦  停止':'自動操縦',active?63:89,56,279);
 button.update();
}
const instrumentScale=craft=>craft==='rotor'||craft==='balloon'?.83:1;
function controls(parent,craft){
 const g=group(parent);
 const [frame,face,trim]={balloon:[walnut,teal,oak],owl:[walnut,oak,amber],
  rotor:[black,blue,0x136881],crystal:[0x18483e,0x1d8862,0x79e0bd]}[craft];
 box(g,frame,0,-.97,-1.59,3.37,.74,.46);
 box(g,face,0,-.94,-1.34,3.31,.61,.067);
 box(g,blue,0,-1.11,-1.29,3.28,.177,.04);
 box(g,brass,0,-1.014,-1.29,3.29,.022,.042);
 box(g,trim,0,-.612,-1.55,3.42,.111,.57);
 box(g,brass,0,-.662,-1.285,3.39,.024,.061);
 box(g,craft==='owl'?walnut:craft==='crystal'?frame:blue,0,-.83,-1.258,.63,.72,.26);
 box(g,brass,0,-.903,-1.12,.61,.026,.028);
 beam(g,walnut,0,-.53,-1.25,0,-.53,-1.05,.069);
 for(const s of [-1,1]){
  for(let j=0;j<10;j++)ball(g,brass,s*(.387+j*.13),-.974,-1.283,.014);
 }
 // Mount all overhead instruments to one curved rail just inside the
 // actual canopy. The short wheelhouses have less headroom at the nose.
 const depth=1,arc=craft==='balloon'?null:canopyPoint;
 const t=arc?Math.asin((helmZ+depth-11.64)/(arc(craft,1,0)[2]-11.64))*2/Math.PI:0;
 const rim=arc?arc(craft,t,Math.PI/2):null;
 const ceiling=x=>arc?arc(craft,t,Math.asin(x/rim[0]))[1]-helmHeight:
    4.3-.29*(1.09+depth)/2.37-helmHeight;
 const y=x=>ceiling(x)-.058;
 for(let i=-12;i<12;i++){
  const a=i*.1,b=a+.1;
  beam(g,frame,a,y(a),-depth,b,y(b),-depth,.069);
  beam(g,brass,a,y(a)-.047,-depth+.038,b,y(b)-.047,-depth+.038,.016);
 }
 // Continue each end of the rail back to the nearest structural hoop.
 for(const s of [-1,1]){
  const x=1.2*s;
  let p=[x,y(x),-depth];
  const end={rotor:.31,owl:.37,crystal:.47}[craft];
  for(let i=1;i<=8;i++){
   let q;
   if(arc){
    const u=mix(t,end,i/8),w=arc(craft,u,Math.PI/2)[0];
    const [X,Y,Z]=arc(craft,u,Math.asin(x/w));
    q=[X,Y-helmHeight-.05,helmZ-Z];
   }else q=[mix(x,1.62*s,i/8),mix(y(x),4.184-helmHeight,i/8),mix(-depth,-.66,i/8)];
   beam(g,frame,...p,...q,.055);
   p=q;
  }
  ball(g,teal,x,y(x),-depth,.088);
  ball(g,brass,x,y(x),-depth+.064,.036);
 }
 const scale=instrumentScale(craft);
 for(const u of [-.74,-.34,.34,.816]){
  const x=u*scale,lo=(u===-.74?.768:u===.816?.795:.86)*scale,z=-1.56*scale;
  beam(g,teal,x,lo,z,x,y(x),-depth,.04);
  beam(g,brass,x,lo,z+.036,x,y(x)-.015,-depth+.036,.018);
  ball(g,teal,x,y(x),-depth,.09,.081,.088);
  ball(g,brass,x,y(x),-depth+.076,.046,.046,.025);
 }
 if(craft==='rotor')beam(g,blue,-1.037*scale,.628*scale,-1.51*scale,-.74*scale,.628*scale,-1.51*scale,.04);
 const housing=group(parent);
 housing.scale.setScalar(scale);
 for(const [col,w,h,d,z] of [[blue,1.077,.512,.108,-1.594],[brass,1.044,.488,.032,-1.525],[black,1.01,.453,.017,-1.5]]){
  box(housing,col,0,.61,z,w,h,d);
 }
 ball(housing,0x86ffd4,.499,.617,-1.477,.012);
 for(const s of [-1,1]){
  for(const y of [.413,.807])ball(housing,brass,s*.494,y,-1.484,.009);
 }
 bake(housing);bake(g);g.add(housing);return g;
}

// Beads slide down the glass, while rain in the valley moves in world space.
function glass(parent){
 const n=114,rnd=random(4358),data=Array.from({length:n},()=>[rnd()-.5,rnd(),rnd(),rnd()]);
 const geo=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(n*12),3);
 const indices=[];
 for(let i=0;i<n;i++){const j=i*4;indices.push(j,j+1,j+2,j+2,j+3,j)}
 geo.setIndex(indices);geo.setAttribute('position',coords);
 const pane=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xc0efff,transparent:true,side:T.DoubleSide,depthWrite:false}));
 parent.add(pane);pane.frustumCulled=false;
 return (time,wet,storm,roll,width)=>{
  pane.visible=wet>.03;
  if(!pane.visible)return;
  pane.material.opacity=.48*wet;
  for(let i=0;i<n;i++){
   const [u,v,q,b]=data[i],t=(time*(.041+q*q*.73)+v)%1;
   const y=.74-t*1.28,x=u*2.48+(.058*storm+.1*roll)*t+.006*Math.sin(13*t+b*32);
   const r=(.0015+.004*b)/width,h=.006+q*q*q*.062*(1+storm),k=i*4;
   coords.setXYZ(k,x+r,y,-1.25);coords.setXYZ(k+1,x,y-r*1.15,-1.25);
   coords.setXYZ(k+2,x-r,y,-1.25);coords.setXYZ(k+3,x-h*(.06*storm+.09*roll),y+h,-1.25);
  }
  coords.needsUpdate=true;
 };
}

// The outer streaks cross the panes much faster than the beads on the
// glass. Their sideways component is the crosswind in the ship's frame.
function rainBand(frame){
 const n=310,rnd=random(9674),pos=new T.BufferAttribute(new Float32Array(n*9),3);
 const drops=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',pos);
 const curtain=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xc8efff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
 frame.add(curtain);curtain.frustumCulled=false;
 return (t,wet,storm,width,wind)=>{
  curtain.visible=wet>.04;
  if(!curtain.visible)return;
  curtain.material.opacity=wet*(.26+storm*.33);
  const drift=wind*(.22+storm*1.27)+.15*Math.sin(t*2.31);
  for(let i=0;i<n;i++){
   const [a,b,c,d]=drops[i],speed=1+c*1.91,k=i*3;
   const x=(((a+t*speed*drift/3)%1+1)%1-.5)*3,y=(.5-((b+t*speed/1.48)%1))*1.48;
   const r=(.0007+.001*d)/width,h=(.026+.041*d)*(1+.77*storm),z=3+5*c;
   pos.setXYZ(k,(x-r)*z,y*z,-z);
   pos.setXYZ(k+1,(x+r)*z,y*z,-z);
   pos.setXYZ(k+2,(x+drift*h)*z,(y-h)*z,-z);
  }
  pos.needsUpdate=true;
 };
}

// Place a distant fork once per passing squall. It stays at the same
// world bearing as the pilot turns. A soft single fade avoids flicker.
export function distantBolt(scene){
 const g=group(scene),rnd=random(6149);
 function fork(x,y,length,n,r){
  for(let i=0;i<n;i++){
   const xx=x+(rnd()-.42)*length*2.15/n,yy=y-length/n;
   beam(g,0xdbfaff,x,y,0,xx,yy,0,r*(1-i/n*.78));
   if(i===5&&n>12)fork(x,y,length*.43,10,r*.43);
   x=xx;y=yy;
  }
 }
 fork(0,48,65,20,.43);
 bake(g);
 const mesh=g.children[0];
 mesh.material=new T.MeshBasicMaterial({color:0xe1fcff,transparent:true,side:T.DoubleSide,depthWrite:false});
 let next=0,start=-10,heard=true,delay=.4;
 g.visible=false;
 return Object.assign((a,t,storm,sfx,inside=false)=>{
  if(storm<.65){next=t+1.9;start=-10;heard=true;g.visible=false;return}
  if(t>=next||t<next-15){
   const angle=a.yaw+Math.PI/2+(rnd()-.5)*.78;
   g.position.set(a.x+125*Math.cos(angle),a.y+2,a.z+125*Math.sin(angle));
   g.rotation.y=-Math.PI/2-angle;
   start=t;next=t+8+rnd()*5;heard=false;delay=.31+.28*rnd();
  }
  if(!heard&&t-start>=delay){
   heard=true;
   sfx?.play('thunder',inside?.19:.41,.94+.1*rnd(),0,3);
  }
  const phase=(t-start)/1.08;
  g.visible=phase>=0&&phase<=1;
  mesh.material.opacity=g.visible?.92*Math.sin(Math.PI*Math.sqrt(phase)):0;
 },{mesh:g});
}
export function rearView(camera,hull){
 camera.position.set(0,3.92,-2.43).applyQuaternion(hull.quaternion).add(hull.position);
 camera.quaternion.copy(hull.quaternion);
 camera.rotateX(-.285);
 camera.updateMatrixWorld();
}


// Hull-local space has -X to starboard and +Z forward. A ship heading
// change therefore needs no second rotation in the heading-up display.
export function radarContact(p){
 const x=-p.x,y=5.3-p.z,flat=Math.hypot(x,y),k=108/Math.max(150,flat);
 return {x:x*k,y:y*k,range:Math.hypot(flat,p.y-3.7)};
}
function radarMonitor(root){
 const base=group(root);
 base.position.set(.816,.552,-1.482);
 const trim=group(base);
 box(trim,blue,0,0,-.096,.529,.493,.139);
 box(trim,brass,0,0,-.027,.512,.479,.023);
 box(trim,black,0,0,-.013,.486,.455,.016);
 for(const s of [-1,1])for(const j of [-1,1])ball(trim,light,s*.248,j*.228,-.011,.006);
 bake(trim);
 return display(base,.468,.439,320,300,true);
}
function paintRadar(monitor,guard,time){
 const c=monitor.ink;
 c.fillStyle='#061e2c';c.fillRect(0,0,320,300);
 c.save();c.translate(160,146);
 const circle=(r,stroke,fill)=>{
  c.beginPath();c.arc(0,0,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.stroke()}
 };
 const beam=time*2.75;
 c.lineWidth=2;
 circle(114,'#69ceba','#083340');
 for(let i=0;i<12;i++){
  c.rotate(tau/12);
  c.fillStyle='#7fe3c2';c.fillRect(-1.6,103,3.2,9);
 }
 c.strokeStyle='#297376';c.beginPath();c.moveTo(-110,0);c.lineTo(110,0);c.moveTo(0,-110);c.lineTo(0,110);c.stroke();
 for(const r of [36,72,108])circle(r,'#327b79');
 for(let i=0;i<14;i++){
  c.beginPath();c.moveTo(0,0);c.arc(0,0,108,beam-i*.049-.05,beam-i*.049);
  c.fillStyle='rgba(69,255,170,'+(.35-.024*i)+')';c.fill();
 }
 c.strokeStyle='#62f1bc';c.beginPath();c.moveTo(0,0);c.lineTo(108*Math.cos(beam),108*Math.sin(beam));c.stroke();
 let nearest=Infinity,missile=Infinity;
 if(guard.active){
  for(const u of guard.units)if(u.hp>0){
   const p=radarContact(u.root.position);
   nearest=Math.min(nearest,p.range);
   c.save();c.translate(p.x,p.y);c.rotate(Math.PI/4);
   c.lineWidth=3;c.strokeStyle='#391d17';c.fillStyle='#ffbe44';
   c.strokeRect(-8,-8,16,16);c.fillRect(-8,-8,16,16);c.restore();
  }
  for(const m of guard.missiles)if(m.visible){
   const p=radarContact(m.position);
   missile=Math.min(missile,p.range);
   c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(-p.y,-p.x));
   c.strokeStyle='#ff685d';c.lineWidth=4;c.beginPath();c.moveTo(-22,0);c.lineTo(0,0);c.stroke();
   circle(7,'#ff554c','#fff4d5');c.restore();
  }
 }
 const alert=missile<42||nearest<90&&guard.t<4.7;
 if(alert){
  c.lineWidth=5;
  circle(115,Math.sin(time*10)>0?'#ff6051':'#9c3c42');
 }
 c.fillStyle='#82ffdf';c.strokeStyle='#061b26';c.lineWidth=2;
 c.beginPath();c.moveTo(0,-15);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();c.stroke();c.fill();
 c.restore();
 c.textAlign='left';c.font='bold 23px sans-serif';c.fillStyle='#abffdf';c.fillText('レーダー',8,26);
 c.textAlign='right';c.fillStyle='#c6e4e9';c.fillText('150 m',310,26);
 c.textAlign='center';c.font='bold 26px sans-serif';
 c.fillStyle=missile<Infinity?'#ff8777':nearest<Infinity?'#ffce76':'#87f6c6';
 c.fillText(missile<Infinity?'ミサイル '+Math.round(missile)+' m':
  nearest<Infinity?(alert?'急接近 ':'海賊船 ')+Math.round(nearest)+' m':'周辺クリア',160,290);
 monitor.update();
}

export class Cockpit{
 constructor(ship){
  this.ship=ship;
  const root=this.root=group(ship.bridge.frame);
  root.position.set(0,helmHeight,helmZ);
  root.rotation.y=Math.PI;
  this.alt=dial(root,-1);this.speed=dial(root,1);this.overhead=group(root);this.compass=dial(this.overhead,0);
  for(const [d,side] of [[this.alt,-1],[this.speed,1]]){
   d.g.position.set(.52*side,-.61,-1.244);
   d.g.scale.setScalar(.137);
  }
  this.compass.g.position.set(-.74,.628,-1.458);
  this.compass.g.scale.setScalar(.15);
  this.controls=helmControls(root);
  this.scope=radarMonitor(this.overhead);
  this.fitPanel();
  this.weather=group(root);
  this.beads=glass(this.weather);this.rain=rainBand(this.weather);
  this.weather.scale.set(1.42,1.17,1.44);
  this.screen=new T.Mesh(new T.PlaneGeometry(.956,.41),new T.MeshBasicMaterial({color:black,toneMapped:false}));
  this.screen.position.set(0,.61,-1.482);
  this.overhead.add(this.screen);
  const label=document.createElement('canvas');
  label.width=192;label.height=64;
  const ctx=label.getContext('2d');
  ctx.fillStyle='#103442';ctx.fillRect(0,0,192,64);
  ctx.fillStyle='#ffe1a2';ctx.font='bold 48px sans-serif';ctx.fillText('後方',67,49);
  ctx.fillStyle='#87ffc1';ctx.beginPath();ctx.arc(33,32,12,0,tau);ctx.fill();
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Mesh(new T.PlaneGeometry(.176,.059),new T.MeshBasicMaterial({map}));
  tag.position.set(-.378,.775,-1.477);this.overhead.add(tag);
  this.rear=new T.PerspectiveCamera(49,7/3,.17,2200);
  this.nextFeed=0;
  this.monitorView=new T.Frustum();this.projection=new T.Matrix4();
  this.active(false);
 }
 fitPanel(){
  const craft=this.craft=this.ship.craft;
  discardRig(this.panel);discardRig(this.wheel);
  this.overhead.scale.setScalar(instrumentScale(craft));
  this.panel=controls(this.root,craft);
  this.wheel=wheel(this.root,craft);
  this.wheel.position.set(0,-.53,-1.072);
  this.wheel.scale.setScalar(1.43);
  if(craft==='rotor'&&!this.tach){
   this.tach=dial(this.overhead,2);
   this.tach.g.position.set(-1.037,.628,-1.458);
   this.tach.g.scale.setScalar(.103);
  }
  if(this.tach)this.tach.g.visible=craft==='rotor';
 }
 active(inside){
  bridgeGlass(this.ship.bridge,inside);
  this.weather.visible=inside;
  this.nextFeed=0;
 }
 radar(guard,t){
  if(this.scanState===guard.active&&Math.abs(t-this.lastScan)<.08)return;
  this.lastScan=t;this.scanState=guard.active;
  paintRadar(this.scope,guard,t);
  const mirror=document.getElementById('contactView');
  mirror.hidden=!guard.active;
  if(guard.active&&mirror.clientWidth)mirror.getContext('2d').drawImage(this.scope.ink.canvas,0,0);
 }
 navigation(canvas,a){drawNavigation(this.controls,canvas,a)}
 hitControl(camera,x,y){
  const {hit,ray}=this.controls;
  camera.updateMatrixWorld();
  ray.setFromCamera({x,y},camera);
  for(const mesh of hit)mesh.updateWorldMatrix(true,false);
  const pick=ray.intersectObjects(hit,false)[0];
  if(!pick)return null;
  if(pick.object===hit[0])return pick.uv.y>.62?'up':pick.uv.y<.38?'down':'hold';
  return pick.object===hit[1]?'nav':'auto';
 }
 instruments(a,dt,turn,input=0){
  const lever=this.controls.lever;
  const climb=a.route||a.auto?clamp(a.verticalSpeed/5,-1,1):input;
  lever.position.y=mix(lever.position.y,.135*climb,1-Math.exp(-dt*13));
  if(this.craft!==this.ship.craft)this.fitPanel();
  if(this.tach?.g.visible)this.tach.needle.rotation.z=2.4-4.8*clamp((a.rotorRate||0)*60/tau/200,0,1);
  this.wheel.rotation.z=mix(this.wheel.rotation.z,-1.17*turn,1-Math.exp(-dt*6));
  this.alt.needle.rotation.z=2.4-4.8*localHeight(a.y)/localHeight(MAX_ALT);
  const dial=this.speed,fast=!!a.hyper||!!a.sonic||(a.groundSpeed??a.speed)>800/3.6;
  if(fast&&!dial.high){
   dial.high=printFace(3);dial.high.position.copy(dial.face.position);dial.g.add(dial.high);
  }
  dial.face.visible=!fast;
  if(dial.high)dial.high.visible=fast;
  dial.needle.rotation.z=2.4-4.8*clamp((a.groundSpeed??a.speed)/(fast?hyperSpeed:800/3.6),0,1);
  this.compass.needle.rotation.z=-Math.PI-a.yaw;
 }
 view(camera,a,t,dt,look,steer,nest,wind,mode=0){
  const glazing=this.ship.bridge?.innerGlass;
  if(glazing)glazing.opacity=mode===2?.42:mode===1?.78:1;
  const hull=this.ship.root;
  const heading=look.viewYaw+Math.PI+a.yaw,down=clamp(look.viewPitch,-1.60,1.49);
  camera.fov=camera.aspect<.86?85:74;camera.near=.103;camera.far=2200;
  // Use the ship's actual transform, including its storm roll and pitch.
  camera.position.set(0,helmHeight,helmZ).applyQuaternion(hull.quaternion).add(hull.position);
  camera.quaternion.copy(hull.quaternion);
  camera.rotateY(Math.PI+heading);camera.rotateX(-down-.055);
  camera.updateProjectionMatrix();
  this.updateWindow(camera,t,nest,a,wind,Math.cos(heading)>.1&&Math.abs(down+.36)<1.18);
 }
 updateWindow(camera,t,nest,a,wind,visible=true){
  this.beads(t,nest.fade,nest.storm,a.motion.bank,1.42);
  this.rain(t,nest.fade,nest.storm,1.42,-wind.dz*Math.sin(a.yaw)-wind.dx*Math.cos(a.yaw));
  this.facingMonitor=visible;
  if(this.facingMonitor&&this.screen){
   camera.updateMatrixWorld();this.screen.updateWorldMatrix(true,false);
   this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   this.facingMonitor=this.monitorView.setFromProjectionMatrix(this.projection).intersectsObject(this.screen);
  }
 }
 // Another view of this frame's world, without advancing simulation or
 // feeding the display back into itself. Reuse all buffers across frames.
 renderRear(renderer,game,sky){
  const now=performance.now(),soft=renderer.isSoftware;
  if(!this.facingMonitor||now<this.nextFeed)return;
  const {rear,screen,ship}=this,scene=game.world.scene;
  // Leave time for foreground frames even on a slow software renderer.
  rearView(rear,ship.root);
  if(!screen.material.map){
   let tex;
   if(soft){
    const r=this.mini=new renderer.constructor();
    r.setSize(168,72);r.fixed=true;
    tex=new T.DataTexture(new Uint8Array(r.image.data.buffer),r.w,r.h);
    tex.flipY=true;
   }else{
    this.target=new T.WebGLRenderTarget(336,144);
    tex=this.target.texture;
   }
   tex.colorSpace=T.SRGBColorSpace;
   screen.material.map=tex;screen.material.color.set(0xffffff);screen.material.needsUpdate=true;
  }
  const out=soft?null:renderer.getRenderTarget();
  screen.visible=false;
  try{
   game.world.drawView(rear,game.p);
   game.upperSky(rear,game.p,sky,game.light.mode);
   if(!soft)renderer.setRenderTarget(this.target);
   game.light.render(soft?this.mini:renderer,scene,rear);
  }finally{
   if(!soft)renderer.setRenderTarget(out);
   screen.visible=true;
   this.nextFeed=performance.now()+(soft?210:83);
  }
 }
}
