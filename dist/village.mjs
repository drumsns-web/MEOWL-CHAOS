import * as T from './vendor/three.module.min.js';
import {bridges,spanY,bridgeTop,roads,walkingPoint} from './roads.mjs';
import {locals,strollOffset} from './locals.mjs';
import {homes,villages,villageAt,orchard,nearby,roof,clamp,mix,angleGap} from './valley.mjs';
import {Solids,JumpSequence,MIAOWL_SCALE,HUMAN_SCALE,radius,guestRadius,guestHeight} from './physics.mjs';

// Flat-shaded village pieces are merged once. Each cottage and the whole
// furnished interior each cost a single draw call for their static geometry.
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,10,7),round=new T.CylinderGeometry(1,1,1,14);
const cone=new T.ConeGeometry(1,1,8);
const mats=new Map();
function shape(g,geo,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
 if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));
 const o=new T.Mesh(geo,mats.get(color));
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');g.add(o);return o;
}
const box=(g,c,...a)=>shape(g,cube,c,...a);
const ball=(g,c,x,y,z,r,h=r,d=r)=>shape(g,orb,c,x,y,z,r,h,d);
const cyl=(g,c,x,y,z,r,h)=>shape(g,round,c,x,y,z,r,h,r);
const group=g=>{const o=new T.Group();g.add(o);return o};
const baked=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const sunlit=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
// Match the softer contrast and cool shadow floor of the aerial tiles.
// Work in linear light on the merged vertex colours, never on the shared
// paint swatches also used by characters and ships.
const monument=sunlit.clone();
monument.customProgramCacheKey=()=>'aerial-monument';
monument.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 masonry;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   masonry=position;`);
 s.fragmentShader=`
 varying vec3 masonry;
 float patina(vec2 p){
   vec2 f=fract(p);f=f*f*(3.-2.*f);
   vec2 b=floor(p);
   vec4 v=fract(sin(dot(b,vec2(21.23,47.11))+vec4(0.,21.23,47.11,68.34))*4375.12);
   return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y)-.5;
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uvStone=masonry.xz+masonry.y*vec2(.39,.74);
   float d=length(vViewPosition);
   float detail=1.-smoothstep(.3,1.4,length(fwidth(uvStone)));
   float tone=.105*patina(uvStone*.13)+detail*.095*patina(uvStone*.87);
   outgoingLight*=1.+tone*(1.-smoothstep(800.,3100.,d));
   // Match the haze on the terrain and retain the current day/night light.
   float air=.13*smoothstep(160.,1600.,d)+.47*smoothstep(3200.,17600.,d);
   vec3 sky=vec3(.48,.66,.84)*clamp(.28+outgoingLight.g,.28,1.);
   outgoingLight=mix(outgoingLight,sky,air);
   #include <opaque_fragment>`);
};
function aerialPaint(c,out){
 const y=c.r*.2126+c.g*.7152+c.b*.0722;
 const chroma=Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b);
 const saturation=.81-.25*chroma;
 // Compress bright enamel, lift black tiles and retain coloured markings.
 const tone=.87-.17*y,grey=y*(1-saturation);
 return out.setRGB((grey+c.r*saturation)*tone+.016,(grey+c.g*saturation)*tone+.023,
   (grey+c.b*saturation)*tone+.031);
}
export function bake(g,dynamic=false,aerial=false){
 if(aerial)g.userData.landmark=true;
 const paint=aerial?new T.Color():null;
 // Allocate the final buffers once. Large landmarks used to leave four
 // growing number arrays and their typed copies for the GC on each visit.
 let count=0,size=0;
 for(const o of g.children){count+=o.geometry.attributes.position.count;size+=o.geometry.index.count}
 const coords=new Float32Array(count*3),colors=new Float32Array(count*3);
 const indices=count>=65536?new Uint32Array(size):new Uint16Array(size);
 const normals=dynamic?new Float32Array(count*3):null;
 let k=0,cursor=0;
 const n=new T.Vector3(),mat=new T.Matrix3(),p=new T.Vector3(),light=new T.Vector3(-.52,.81,.34).normalize();
 for(const o of g.children){
  o.updateMatrix();mat.getNormalMatrix(o.matrix);
  const q=o.geometry,offset=k/3,c=aerial?aerialPaint(o.material.color,paint):o.material.color;
  for(let i=0;i<q.attributes.position.count;i++){
   p.fromBufferAttribute(q.attributes.position,i).applyMatrix4(o.matrix);
   p.toArray(coords,k);
   n.fromBufferAttribute(q.attributes.normal,i).applyMatrix3(mat).normalize();
   if(dynamic)n.toArray(normals,k);
   const shade=dynamic?1:.71+.31*n.dot(light)+.13*n.y;
   const tint=aerial&&q.attributes.color;
   if(tint){colors[k]=tint.getX(i);colors[k+1]=tint.getY(i);colors[k+2]=tint.getZ(i)}
   else{colors[k]=c.r*shade;colors[k+1]=c.g*shade;colors[k+2]=c.b*shade}
   k+=3;
  }
  for(let i=0;i<q.index.count;i++)indices[cursor++]=offset+q.index.getX(i);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(coords,3));
 geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setIndex(new T.BufferAttribute(indices,1));
 if(dynamic)geo.setAttribute('normal',new T.BufferAttribute(normals,3));
 g.clear();g.add(new T.Mesh(geo,aerial?monument:dynamic?sunlit:baked));return g;
}
const brown=0x874728,wood=0xb26a37,cream=0xffedbd,white=0xfff8ed,glass=0x71c9e2,ink=0x503333;
const roofs=[0xe65b3a,0x27988e,0xe29336,0x3873ae,0xb6526c];
function pane(g,x,y,z,w,h){
 box(g,brown,x,y,z,w+.24,h+.24,.14);box(g,glass,x,y,z+.09,w,h,.065);
 for(const s of [-1,1])box(g,cream,x+s*w*.28,y+h*.22,z+.135,w*.41,h*.41,.035);
 box(g,white,x,y,z+.16,.07,h,.08);box(g,white,x,y,z+.16,w,.07,.08);
 box(g,wood,x,y-h*.5-.12,z+.12,w+.46,.16,.4);
}
function plant(g,x,y,z,r){
 cyl(g,0xd3663b,x,y+r*.52,z,r*.69,r);
 for(let j=-1;j<=1;j++){
  ball(g,0x419853,x+r*.46*j,y+r*1.35,z,r*.52,r*(j?.56:.85),r*.45);
  ball(g,j?0xffda51:0xff8b92,x+r*.55*j,y+r*(j?1.95:2.22),z+.05,r*.26);
 }
}
function cottage(h,garden){
 const g=new T.Group(),red=h.roofTint??roofs[h.i%5];
 box(g,0xb18a76,0,.22,0,12.25,.63,9.55);
 box(g,cream,0,2.34,0,12,3.94,9.4);
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   box(g,brown,5.91*s,2.42,4.64*t,.28,4.09,.27);
   if(t===1)pane(g,s*3.62,2.33,4.72,2.12,1.66);
   else{
    box(g,brown,s*3.62,2.33,-4.74,2.29,1.86,.15);
    box(g,glass,s*3.62,2.33,-4.86,2.11,1.63,.11);
    box(g,white,s*3.62,2.33,-4.95,.082,1.72,.07);
    box(g,white,s*3.62,2.33,-4.95,2.14,.088,.07);
   }
  }
  box(g,wood,5.99*s,2.35,0,.17,1.78,3.22);
  box(g,glass,6.1*s,2.35,0,.08,1.54,2.98);
  box(g,white,6.17*s,2.35,0,.06,1.55,.1);
  box(g,white,6.17*s,2.35,0,.06,.11,3);
  if(s>0)plant(garden,2.52,0,5.36,.63);
  else{
   // The workbench fits in the original planter's collision footprint.
   box(garden,wood,-2.52,.798,5.43,1.604,.124,.86);
   box(garden,h.color,-2.52,.667,5.71,1.514,.228,.13);
   for(const x of [-3.14,-1.9])box(garden,brown,x,.388,5.43,.15,.777,.628);
  }
  for(let i=0;i<15;i++)box(g,cream,0,4.33+i*.196,4.56*s,11.85-.79*i,.201,.25);
  box(g,brown,0,4.27,4.78*s,12.51,.33,.34);
  box(g,red,3.19*s,5.71,0,7.39,.49,11.15,-s*.465);
  for(let i=1;i<=6;i++)box(g,red,s*i,7.54-i*.502,0,.15,.12,11.18,-s*.465);
  box(g,brown,3.15*s,5.68,5.55,7.4,.39,.21,-s*.465);
 }
 box(g,red,0,7.41,0,.54,.39,11.44);
 box(g,brown,0,1.6,4.8,2.33,3.23,.3);box(g,red,0,1.49,5,1.91,2.93,.14);
 ball(g,0xffd04a,.72,1.41,5.19,.128);box(g,glass,0,2.24,5.1,1.24,.7,.12);
 box(g,wood,0,3.47,5.12,3.08,.2,1.45,0,0,.23);
 box(garden,0xd7bd95,0,.082,5.48,3.11,.18,1.37);
 for(let i=0;i<5;i++)box(garden,0xe9d9ab,.18*Math.sin(i*1.8),.02,6.78+i*1.15,1.65,.07,.88,0,.15*Math.cos(i));
 box(g,0xb15438,-2.7,6.86,-.65,1.56,2.94,1.56);
 for(const a of [-1,1]){
  box(g,0xe0945e,-2.7+a*.846,8.16,-.65,.24,.52,1.92);
  box(g,0xe0945e,-2.7,8.16,-.65+a*.85,1.53,.52,.24);
 }
 box(g,ink,-2.7,8.035,-.65,1.51,.07,1.51);
 return bake(g);
}
// Only the village clones wear work clothes. The pool guests keep their own materials.
function dress(body,h){
 for(const o of [...body.children])if(o.name==='BeachAccessory')body.remove(o);
 const shirt=body.children[0];
 shirt.material=shirt.material.clone();
 shirt.material.color.set(h.hat==='medic'||h.hat==='chef'?white:h.color);
 const g=group(body),c=h.color,gold=0xffca48;
 if(h.voice==='woman'){
  for(const s of [-1,1])ball(g,ink,s*.223,1.484,-.075,.081,.186,.169);
  ball(g,ink,0,1.43,-.247,.207,.157,.138);
  ball(g,c,0,1.48,-.342,.145,.048,.059);
 }else{
  for(const s of [-1,1])ball(g,ink,s*.215,1.594,.045,.057,.084,.127);
 }
 const apron=['flowers','bread','farm','fish','cafe','art','honey','fruit','cook','tailor'].includes(h.trade);
 const trim=apron?(h.hat==='chef'?c:cream):c;
 if(apron){
  box(g,trim,0,.88,.173,.365,.626,.066);
  for(const s of [-1,1])box(g,trim,s*.145,1.225,.115,.044,.19,.065,0,0,-.51);
  box(g,h.hat==='chef'?cream:c,0,.794,.214,.23,.13,.02);
  box(g,gold,.072,.82,.227,.048,.029,.012);
 }else{
  for(const s of [-1,1])box(g,h.hat==='medic'?c:white,s*.075,1.207,.157,.156,.086,.062,s*.58);
  box(g,gold,.12,1.044,.176,.108,.06,.027);
  if(h.trade==='mail'||h.trade==='photo'||h.trade==='forest'){
   box(g,brown,0,.947,.211,.071,.745,.032,.53);
   box(g,wood,.23,.697,.135,.245,.209,.17);
   box(g,brown,.23,.735,.223,.251,.115,.037);
   box(g,gold,.23,.71,.25,.044,.04,.022);
  }
 }
 if(h.hat==='police'){
  const navy=0x132946;
  cyl(g,navy,0,1.8,0,.302,.16);
  ball(g,c,0,1.894,0,.354,.10,.328);
  ball(g,navy,0,1.736,.206,.297,.034,.243);
  cyl(g,gold,0,1.786,0,.31,.039);
  ball(g,gold,0,1.85,.31,.066,.084,.022);
  box(g,navy,0,.698,0,.535,.116,.369);
  box(g,gold,0,.704,.196,.109,.08,.029);
  box(g,navy,0,1.053,.183,.068,.269,.037);
  for(const s of [-1,1])box(g,0x71daff,s*.212,1.221,0,.11,.05,.29);
  box(g,navy,0,1,-.199,.45,.198,.032);
  for(const x of [-.137,0,.137])box(g,white,x,1,-.223,.084,.061,.023);
 }else if(h.hat==='chef'){
  cyl(g,white,0,1.814,0,.291,.225);
  for(let j=-1;j<=1;j++)ball(g,white,.185*j,1.972-.052*Math.abs(j),0,.18,.171,.267);
  cyl(g,c,0,1.767,0,.296,.046);
 }else if(h.hat==='straw'||h.hat==='ranger'){
  const straw=h.hat==='straw'?0xffc861:0xb0854b;
  cyl(g,straw,0,1.747,0,.443,.048);cyl(g,straw,0,1.836,0,.278,.19);
  cyl(g,c,0,1.804,0,.287,.069);
  if(h.trade==='flowers'){
   for(let j=0;j<5;j++)ball(g,white,.197+.063*Math.sin(j*1.257),1.834+.064*Math.cos(j*1.257),.22,.041);
   ball(g,gold,.197,1.834,.251,.043);
  }
 }else if(h.hat==='beret'){
  ball(g,c,-.041,1.825,-.017,.341,.137,.302).rotation.z=.19;
  cyl(g,gold,-.05,1.965,0,.033,.066);
  cyl(g,ink,0,1.751,0,.28,.047);
 }else if(h.hat==='medic'){
  cyl(g,white,0,1.807,0,.292,.18);
  ball(g,c,0,1.8,.286,.072,.059,.023);
  for(const x of [-.062,0,.062])ball(g,c,x,1.873-Math.abs(x)*.4,.29,.022);
 }else{
  ball(g,c,0,1.755,0,.307,.178,.287);ball(g,c,0,1.724,.225,.302,.031,.224);
  box(g,gold,0,1.827,.273,.102,.077,.028);
 }
 bake(g);
}

// Small, solid-colour shop displays. Move the same display inside when the player enters.
function display(h){
 const g=new T.Group(),c=h.color,gold=0xffb630,leaf=0x469549;
 const block=(...a)=>box(g,...a),dot=(...a)=>ball(g,...a),pot=(...a)=>cyl(g,...a);
 switch(h.trade){
  case 'flowers':
   for(let j=-1;j<=1;j++)plant(g,j*.421,0,0,j?.235:.307);
   break;
  case 'bread':
   block(wood,0,.059,0,1.29,.116,.6);
   for(const x of [-.4,0,.4]){
    dot(0xdc8133,x,.24,0,.193,.161,.298);
    for(let j=-1;j<=1;j++)block(cream,x,.399-Math.abs(j)*.016,.119*j,.212,.014,.043,0,.22);
   }break;
  case 'wood':
   for(let j=0;j<3;j++)block(j===1?wood:0xe6ae65,-.1,.074+j*.136,.02,1.055,.135,.391,0,j*.11);
   block(brown,.37,.39,.23,.074,.736,.067,-.5);
   block(0x4d6171,.52,.711,.23,.316,.16,.15,-.5);
   break;
  case 'farm': case 'fruit':
   block(brown,0,.07,0,1.22,.133,.621);
   for(let i=0;i<6;i++){
    const x=(i%3-1)*.348,z=i<3?-.117:.15;
    if(h.trade==='fruit'){
     dot(i===1||i===3?0x90c747:0xe03b32,x,.249,z,.164);
     dot(leaf,x+.062,.408,z,.088,.035,.039).rotation.z=.46;
    }else{
     shape(g,cone,0xfc8229,x,.286,z,.113,.409,.109,Math.PI-.23);
     for(const k of [-1,1])block(leaf,x+k*.047-.05,.541,z,.07,.19,.075,-.42*k);
    }
   }
   for(const s of [-1,1])block(wood,0,.17,s*.311,1.26,.135,.051);
   break;
  case 'forest':
   for(let i=-1;i<=1;i++){
    pot(0xb66444,i*.404,.108,0,.163,.215);pot(brown,i*.404,.275,0,.039,.162);
    for(let j=0;j<2;j++)shape(g,cone,j?0x75c048:0x248559,i*.404,.403+.187*j+(i?0:.11),0,.251-.061*j,.427,.241-.064*j);
   }break;
  case 'vet':
   block(cream,-.215,.236,0,.65,.46,.408);block(c,-.215,.48,0,.68,.078,.427);
   block(c,-.215,.568,0,.254,.117,.103);
   dot(c,-.215,.198,.21,.11,.089,.027);
   for(const x of [-1,0,1])dot(c,-.215+x*.094,.34-.041*Math.abs(x),.21,.043);
   pot(glass,.398,.21,0,.137,.42);pot(white,.398,.445,0,.103,.066);
   pot(c,.398,.241,0,.141,.127);break;
  case 'photo':
   block(0x254256,0,.259,.054,.758,.483,.361);block(ink,.023,.519,0,.296,.107,.257);
   block(gold,.24,.386,.24,.117,.066,.036);
   for(const [z,r,col] of [[.263,.203,ink],[.35,.153,glass],[.367,.094,0x174668]])dot(col,-.058,.236,z,r,r,.069);
   break;
  case 'fish':
   block(0x85cfe8,0,.052,0,1.34,.105,.642);
   for(const s of [-1,1]){
    const color=s===1?0xf77b60:0x508e7c;
    dot(color,-s*.053,.205,s*.155,.433,.151,.132);
    shape(g,cone,color,s*.441,.21,s*.155,.163,.248,.104,s*Math.PI/2);
    dot(ink,-s*.352,.251,s*.155+.094,.032);
   }break;
  case 'cafe':
   for(const x of [-.313,.275]){
    pot(white,x,.053,0,.275,.068);pot(x<0?c:cream,x,.21,0,.181,.274);
    pot(brown,x,.349,0,.146,.021);dot(white,x+.176,.223,0,.101,.074,.039);
   }break;
  case 'art':
   block(brown,0,.475,0,1.09,.863,.11);block(0xffb975,0,.475,.073,.998,.756,.051);
   dot(0xffed98,.18,.597,.117,.15,.15,.016);
   for(const s of [-1,1])shape(g,cone,s>0?0x397b77:0x316385,.189*s,.295,.139,.346,s>0?.34:.458,.032);
   block(wood,0,.105,.144,1.207,.109,.273);break;
  case 'stars': case 'weather':
   for(const s of [-1,1])block(wood,s*.141,.277,0,.069,.618,.073,s*.444);
   if(h.trade==='stars'){
    for(const [x,y,w,r,col] of [[0,.66,.86,.105,0x34445e],[-.369,.49,.166,.073,gold],[.395,.837,.159,.16,gold]])
      shape(g,round,col,x,y,0,r,w,r,-1.15);
   }else{
    pot(ink,0,.519,0,.027,1.032);block(c,0,.818,0,.856,.044,.072);
    shape(g,cone,0xf2643d,.479,.818,0,.166,.24,.105,-Math.PI/2);
    block(gold,-.319,.818,0,.197,.244,.071);
   }break;
  case 'tailor': case 'honey':
   for(let i=-1;i<=1;i++){
    const x=.398*i,d=i?.355:.49;
    if(h.trade==='tailor'){
     for(const y of [.041,d])pot(brown,x,y,0,.183,.072);
     pot([c,glass,gold][i+1],x,d*.51,0,.147,d-.049);
    }else{
     pot(gold,x,d/2,0,.171,d);pot(cream,x,d*.46,0,.176,.129);
     pot(wood,x,d+.043,0,.177,.083);
     dot(c,x,d*.455,.178,.062,.041,.012);
    }
   }break;
  case 'mail':
   block(0xa97447,.324,.21,0,.523,.42,.373);
   block(cream,.324,.21,0,.111,.428,.389);
   for(let j=0;j<3;j++)block(white,-.239,.062+j*.085,0,.522,.073,.39,0,j*.097);
   block(c,-.236,.308,0,.082,.054,.393);break;
  case 'cook':
   pot(ink,0,.251,0,.354,.467);pot(0xb2d1cb,0,.497,0,.379,.054);
   dot(brown,0,.587,0,.093);block(ink,0,.373,0,1.02,.091,.123);
   block(wood,.422,.36,.107,.055,.739,.053,-.371);break;
  case 'books':
   for(let i=-2;i<=2;i++){
    const x=i*.205,d=.642-.08*Math.abs(i);
    block([c,0x248c7e,0xcd4e4e,0xea9e26,c][i+2],x,d*.5,0,.188,d,.445);
    block(cream,x,d-.091,.229,.145,.057,.016);
    block(white,x,d,.011,.134,.009,.365);
   }break;
  default:throw Error('Unknown trade '+h.trade);
 }
 return bake(g);
}
export function resident(source,parent,h){
 const g=source.g.clone(true);g.scale.setScalar(HUMAN_SCALE);parent.add(g);
 g.position.set(0,0,9.72);g.rotation.set(0,0,0);
 const body=g.children[source.g.children.indexOf(source.body)];
 const alert=g.children[source.g.children.indexOf(source.alarm)];
 const limbs=source.limbs.map(l=>({...l,o:body.children[source.body.children.indexOf(l.o)]}));
 dress(body,h);
 const watching=['photo','weather','stars'].includes(h.trade);
 const beat={wood:6.4,bread:4.3,cook:3.6,art:2.8,tailor:5.2}[h.trade]||2.1;
 const state={g,t:0,scare:0,work:0,wave:0,greeting:0,welcomeUntil:0,show(dt,speed,tending=false,visitor=false){
  state.t+=dt;state.scare=Math.max(0,state.scare-dt);
  const panic=state.scare>0,u=state.t;
  state.work=mix(state.work,Number(tending&&!panic&&!visitor),1-Math.exp(-dt*8));
  state.greeting=visitor&&!panic?state.greeting+dt:0;
  state.wave=mix(state.wave,Number(state.greeting>0&&state.greeting<2.4),1-Math.exp(-dt*9));
  const swing=Math.sin(u*beat),work=state.work;
  body.position.y=panic?.44*Math.abs(Math.sin(state.scare*9)):.018*Math.sin(u*4)+.045*speed*Math.abs(Math.sin(u*5));
  body.rotation.z=panic?.1*Math.sin(u*17):0;
  body.rotation.x=work*(watching?-.16:.23+.086*swing);
  alert.visible=panic;alert.position.y=body.position.y+2.41;
  for(const l of limbs){
   l.o.rotation.x=l.side*(l.arm?-1:1)*Math.sin(u*5)*speed*.55;
   if(l.arm){
    const right=l.side<0;
    const reach=watching?(right?2.36:.35):right?1.36+.39*swing:1.1+.22*(h.trade==='bread'?swing:-swing);
    l.o.rotation.x-=work*reach;
    const idle=.24+.12*Math.sin(u*2),greeting=right?state.wave*(1.81+.28*Math.sin(u*7)):0;
    l.o.rotation.z=l.side*(panic?2.55:idle+greeting-work*.29);
   }
  }
 }};
 return state;
}
// Family members share the village palette. Child proportions, step length,
// reach and collision height change together. Only nearby households need rigs.
const skinTones=[0xffdbb6,0xf8be93,0xd49366,0xffcea5];
const hairTones=[0x4f3432,0x633528,0x9a5130,0x39303b,0x744333];
const coats=[0x27858c,0xf06e60,0x5292d3,0xf0aa3f,0xa068ac,0x58a867,0xcf5774,0x416099];
const bead=new T.SphereGeometry(1,8,5);
function relativeRig(h,member){
 const {slot}=member,k=h.i*5+slot*3,child=slot>0;
 const scale=HUMAN_SCALE*[.98,.72,.59][slot],shirt=coats[k%coats.length];
 const hair=hairTones[(h.i+slot*2)%hairTones.length],skin=skinTones[(h.i+Number(!child))%skinTones.length];
 const g=new T.Group(),body=group(g),head=group(body),outfit=group(body);
 g.scale.setScalar(scale);
 const dot=(o,c,x,y,z,w,h=w,d=w)=>shape(o,bead,c,x,y,z,w,h,d);
 // A soft fringe, ears and cheeks make the faces legible at walking height.
 head.position.y=child?1.48:1.53;head.scale.setScalar(child?1.17:1);
 dot(head,skin,0,0,0,.298,.315,.279);
 dot(head,hair,0,.15,-.043,.319,.232,.307);
 for(const s of [-1,1]){
  dot(head,hair,s*.22,.113,.127,.083,.141,.087);
  dot(head,skin,s*.29,-.032,0,.053,.075,.05);
  dot(head,ink,s*.105,-.02,.25,.035,.05,.027);
  dot(head,white,s*.105-.009,-.002,.276,.011);
  dot(head,0xe99378,s*.155,-.084,.212,.051,.023,.025);
 }
 dot(head,skin,0,-.053,.264,.038,.029,.038);
 dot(head,0xb44c40,0,-.116,.246,.044,.016,.012);
 dot(head,hair,-.077,.186,.187,.156,.077,.081).rotation.z=.31;
 if(member.voice==='girl'){
  for(const s of [-1,1]){
   dot(head,hair,s*.271,.14,-.156,.126,.141,.126);
   dot(head,shirt,s*.27,.214,-.073,.068);
  }
 }else if(child){
  dot(head,shirt,0,.267,-.01,.31,.158,.304);
  dot(head,shirt,0,.221,.224,.286,.042,.201);
  dot(head,cream,0,.42,0,.054);
 }else if(member.voice==='woman'){
  dot(head,hair,0,.196,-.274,.189,.17,.171);
  dot(head,shirt,0,.188,-.193,.172,.155,.151);
 }
 bake(head);
 const trousers=child?0x365377:0x3e4856;
 dot(outfit,shirt,0,.9,0,.265,.398,.202);
 cyl(outfit,shirt,0,.804,0,.243,.304).scale.z=.194;
 dot(outfit,trousers,0,.609,0,.246,.128,.175);
 cyl(outfit,cream,0,1.197,0,.181,.072);
 box(outfit,child?trousers:cream,0,.811,.185,.265,.288,.051);
 for(const s of [-1,1])box(outfit,child?trousers:cream,s*.109,1.023,.159,.057,.361,.05,-s*.18);
 box(outfit,child?shirt:h.color,0,.808,.22,.13,.083,.024);
 bake(outfit);
 const arm=new T.Group(),leg=new T.Group();
 dot(arm,shirt,0,-.105,0,.104,.203,.108);
 dot(arm,skin,0,-.318,0,.074,.174,.073);
 dot(arm,skin,0,-.45,0,.087,.094,.083);
 dot(leg,trousers,0,-.201,0,.105,.274,.109);
 dot(leg,cream,0,-.5,.056,.119,.092,.176);
 dot(leg,shirt,0,-.473,.105,.113,.066,.139);
 bake(arm);bake(leg);
 const limbs=[];
 for(const s of [-1,1]){
  const a=s<0?arm:arm.clone(),l=s<0?leg:leg.clone();
  body.add(a,l);a.position.set(s*.291,1.103,0);l.position.set(s*.129,.592,0);
  limbs.push({s,a,l});
 }
 const shadow=dot(g,0x344d46,0,.022,0,.41,.014,.308);
 shadow.material=footShade;
 let wheel=null;
 if(child){
  // A pinwheel carried in the left hand spins faster while running.
  const hand=limbs[1].a;
  const stick=cyl(hand,wood,.135,-.46,.24,.017,.65);
  stick.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.27,0,.48).normalize());
  wheel=group(hand);wheel.position.set(.27,-.49,.48);
  wheel.rotation.x=Math.PI/2;
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2;
   box(wheel,[0xff6568,0xffc540,0x3bbca7,0xfff2b6][j],Math.cos(a)*.111,Math.sin(a)*.111,0,.196,.09,.035,a+.4);
  }
  dot(wheel,cream,0,0,.024,.058);bake(wheel);
 }
 return {member,g,body,head,limbs,wheel,height:scale*2,radius:(child?.293:.416)*HUMAN_SCALE,phase:h.i*1.61+slot*2.475,
   step:0,wave:0,cheer:0,attention:0,greetings:0};
}
const footShade=new T.MeshBasicMaterial({color:0x30414c,opacity:.22,transparent:true,depthWrite:false});
// One small, feathered contact patch shared by all three walkable interiors.
// Only the alpha varies, so the underlying carpet and boards keep their colour.
let contactMap;
const contactPlane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
export function indoorShadow(scene){
 if(!contactMap){
  const n=64,rgba=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(2*i+1)/n-1,z=(2*j+1)/n-1;
   rgba[4*(j*n+i)+3]=Math.round(255*Math.max(0,1-x*x-z*z)**2);
  }
  contactMap=new T.DataTexture(rgba,n,n);
  contactMap.magFilter=contactMap.minFilter=T.LinearFilter;
  contactMap.userData.softAlpha=true;contactMap.needsUpdate=true;
 }
 const o=new T.Mesh(contactPlane,new T.MeshBasicMaterial({
  map:contactMap,transparent:true,opacity:.27,depthWrite:false,toneMapped:false
 }));
 o.visible=false;o.userData.contactShadow=true;scene.add(o);
 return o;
}
export function placeShadow(shadow,p,floor,visible,depth=.72){
 const height=Math.max(0,p.y-floor),fade=Math.max(0,1-height/1.55);
 shadow.visible=visible&&fade>.01;
 if(!shadow.visible)return;
 shadow.position.set(p.x,floor+.006,p.z);
 shadow.material.opacity=.27*fade*fade;
 shadow.scale.set(1.04+.20*height,1,depth*(1+.18*height));
}
export function familyRoute(slot,t,inside,welcome=false){
 const swing=clamp(1.25*Math.sin(t*(slot?1.13:.62)),-1,1);
 if(inside){
  if(!slot)return [-1.95+.95*swing,-3.32+.31*Math.cos(t*.62)];
  if(slot===1)return [-2.6+1.27*swing,1.64+.14*Math.cos(t)];
  return [5+.88*swing,1.77+.27*Math.cos(t)];
 }
 if(welcome)return [[1.52,9.73],[2.95,10.26],[-2.86,10.42]][slot];
 if(!slot)return [3.39+.94*swing,7.15+.44*Math.cos(t*.62)];
 return [(slot===1?1:-1)*(3.84+1.09*swing),10.02+.58*Math.cos(t*1.13)];
}
function moveFamily(hut,t,dt,x,y,z,inside,groundAt){
 const welcome=!inside&&t<hut.person.welcomeUntil;
 for(const a of hut.relatives){
  const {member,g,body,head,limbs,wheel,phase}=a,slot=member.slot,pos=g.position;
  const u=t+phase,[tx,tz]=familyRoute(slot,u,inside,welcome);
  const dx=tx-pos.x,dz=tz-pos.z,length=Math.hypot(dx,dz);
  const near=Math.hypot(pos.x-x,pos.z-z)<(inside?1.87:3.46)&&Math.abs(y-pos.y)<2.75;
  a.cheer=Math.max(0,a.cheer-dt);
  const looking=(welcome?length<.12:near)||a.cheer>0;
  const step=Math.min(length,dt*(slot?2.1:1.32));
  let stride=0;
  if(!looking&&length>.008){
   const nx=pos.x+dx*step/length,nz=pos.z+dz*step/length;
   if(y>pos.y+a.height+.12||Math.hypot(nx-x,nz-z)>radius+.08+a.radius){
    pos.x=nx;pos.z=nz;
    stride=clamp(step/Math.max(.001,dt*1.46),0,1);a.step+=step*(slot?6.3:4.9);
   }
  }
  if(!inside)pos.y=groundAt(hut.h.x+pos.x,hut.h.z+pos.z)-hut.h.y;
  const angle=looking?Math.atan2(x-pos.x,z-pos.z):stride>.1?Math.atan2(dx,dz):slot?0:Math.PI;
  g.rotation.y+=angleGap(g.rotation.y,angle)*(1-Math.exp(-dt*7));
  a.attention=looking?a.attention+dt:0;
  a.wave=mix(a.wave,Number(a.cheer>0||(looking&&a.attention<2.8)),1-Math.exp(-dt*8));
  const hop=slot&&a.cheer>0?.24*Math.abs(Math.sin(a.cheer*Math.PI*2)):0;
  body.position.y=hop+.016*Math.sin(3.2*u)+stride*.044*Math.abs(Math.sin(a.step));
  body.rotation.x=looking?0:stride*.1;
  head.rotation.z=.084*Math.sin(u*2.4)+.117*a.wave;
  head.rotation.x=near?clamp((pos.y+.68-y)*.24,-.48,.21):.041*Math.cos(u*3.1);
  for(const {s,a:arm,l} of limbs){
   l.rotation.x=s*stride*.46*Math.sin(a.step);
   arm.rotation.x=wheel&&s>0?-1.39:-l.rotation.x+(!slot&&!looking?-.56*Math.abs(Math.cos(2*u)):0);
   arm.rotation.z=s*(.22+(s<0?a.wave*(1.84+.37*Math.sin(8*u)):.03));
  }
  if(wheel)wheel.rotation.z+=dt*(1.7+stride*9+a.wave*4);
 }
}
function familyAction(hut,x,y,z,action,inside){
 if(action&&action.kind!=='boo'&&action.kind!=='cup')return action;
 const host=hut.person.g.position;
 let best=action?.kind==='cup'?Math.hypot(action.x-x,action.z-z):action?Math.hypot(host.x-x,host.z-z):Infinity;
 for(const relative of hut.relatives){
  const {g,member}=relative,o=g.position,d=Math.hypot(o.x-x,o.z-z);
  if(d>=best||d>(inside?1.94:2.65)||Math.abs(y-o.y)>2.44)continue;
  best=d;
  action={kind:'greet',h:hut.h,relative,text:member.who+'にあいさつ'};
 }
 return action;
}
function greetFamily({relative:a,h},toast){
 const {member:m}=a;
 const lines=m.slot?[
   'ミャウル、いっしょに遊ぼう！','見て！　風車がくるくる回るよ！',
   '雲の上って、どんなところ？','今度、お空からうちを探してね！'
 ]:[
   h.who+'がいつもお世話になってるね。','よかったら、家でひと休みしていってね。','今日も子どもたちと遊んでくれる？'
 ];
 a.cheer=m.slot?1:1.6;
 const line=lines[(a.greetings+h.i+m.slot)%lines.length];a.greetings++;
 toast(m.who+'「'+line+'」',2.65);
}
function fright(v,sfx,toast){
 v.scare=2.5;sfx.play('pop',.58,1.21);toast('びっくり！　羽の音に跳び上がった',1.6);
}
// Three independent errands per village. The first six form a tour and
// each delivery ends at the doorstep of another potential sender.
const parcels=[
 ['モミの苗','毛糸の手袋','くるみパン'],['星座早見盤','風の観測日誌','絵本の包み'],
 ['川魚の燻製','湖の写真','焙煎した豆'],['花のはちみつ','小鳥の薬','手彫りの額縁'],
 ['りんごのかご','栗のジャム','紅葉の絵'],['桜の花束','野菜の種','春の便り']
];
const circle=[0,1,3,5,4,2];
export function mailbag(parent){
 const bag=group(parent);
 bag.position.set(0,.69,-.43);
 box(bag,0x773d24,0,0,0,.49,.35,.19);
 box(bag,0xc76235,0,.013,-.019,.465,.313,.204);
 box(bag,0xe58b45,0,.084,-.043,.496,.197,.184);
 for(const sign of [-1,1]){
   box(bag,0x693528,sign*.171,.002,-.135,.052,.318,.026);
   box(bag,0xffca4a,sign*.171,-.006,-.151,.066,.057,.013);
 }
 box(bag,cream,0,.045,-.143,.212,.127,.014);
 for(const sign of [-1,1])box(bag,0x9b4526,sign*.049,.071,-.154,.115,.013,.006,sign*.53);
 ball(bag,0xe24b36,0,.038,-.164,.024);
 bag.visible=false;return bake(bag);
}
export const errands=villages.flatMap(v=>v.houses.map((from,j)=>{
 const dest=villageAlongRoute(v.id,[1,5,2][j]);
 const to=dest.houses[j];
 return {id:v.id*3+j,from,to,item:parcels[v.id][j]};
}));
function villageAlongRoute(id,n){
 return villages[circle[(circle.indexOf(id)+n)%circle.length]];
}
const mailbox='miaowl-airmail-v1';
export class Courier{
 constructor(persistent=true){
  this.done=new Set();this.count=0;this.job=null;this.carrying=false;
  this.persistent=persistent;
  if(!persistent)return;
  try{
   const s=JSON.parse(localStorage.getItem(mailbox));
   if(!s||!Array.isArray(s.done))return;
   this.done=new Set(s.done.filter(id=>Number.isInteger(id)&&errands[id]));
   this.count=Number.isSafeInteger(s.count)&&s.count>=this.done.size?s.count:this.done.size;
   if(Number.isInteger(s.id)&&errands[s.id]){this.job=errands[s.id];this.carrying=s.carrying===true}
  }catch{}
 }
 save(){
  if(!this.persistent)return;
  try{localStorage.setItem(mailbox,JSON.stringify({done:[...this.done],count:this.count,id:this.job?.id,carrying:this.carrying}))}catch{}
 }
 get target(){return this.job?.[this.carrying?'to':'from']}
 get stamps(){return new Set([...this.done].map(i=>errands[i].to.regionId))}
 accept(job){
  if(this.job||!job||errands[job.id]!==job)return false;
  this.job=job;this.save();return true;
 }
 cancel(){this.job=null;this.carrying=false;this.save()}
 ready(p){
  const h=this.target;
  return !!h&&p.grounded&&!p.perch&&Math.abs(p.y-h.y)<.6&&Math.hypot(p.x-h.x,p.z-h.z-9.5)<5;
 }
 handOver(p){
  if(!this.ready(p))return '';
  const {id,to,item}=this.job;
  if(!this.carrying){
   this.carrying=true;this.save();
   return item+'を預かったよ！　'+to.village+'の'+to.who+'に届けよう';
  }
  const fresh=!this.stamps.has(to.regionId);
  this.done.add(id);this.count++;this.cancel();
  return to.who+'「'+item+'、ありがとう！」　'+(fresh?to.village+'の消印を獲得！':'配達完了！');
 }
}
// Plan the wooden borders, soil, flowers and collision footprint together.
const beds=villages.map(v=>{
 const list=[];
 function row(points){
  for(let k=0;k<points.length;k++){
   const [x,z]=points[k],left=points[k-1]||points[k],right=points[k+1]||points[k];
   const angle=Math.atan2(left[1]-right[1],right[0]-left[0]);
   const width=(Math.hypot(x-left[0],z-left[1])||1.95)*.5+
    (Math.hypot(x-right[0],z-right[1])||1.95)*.5;
   list.push({x,z,k,width,angle,c:Math.cos(angle),s:Math.sin(angle)});
  }
 }
 for(const sign of [-1,1]){
  row(Array.from({length:5},(_,i)=>[sign*(4+i*1.7),-5.9+Math.cos(i)]));
  row(Array.from({length:5},(_,i)=>[sign*(3+i*2.1),10.8+i*1.73]));
  for(const h of v.houses)row(Array.from({length:3},(_,i)=>[h.x-v.x+sign*(4+i*1.6),h.z-v.z+6.2]));
 }
 return list;
});
export function flowerTop(x,z){
 const v=villageAt(x,z,44);
 if(v){
  const a=x-v.x,b=z-v.z;
  for(const bed of beds[v.id]){
   const dx=a-bed.x,dz=b-bed.z;
   if(Math.abs(dx)>2||Math.abs(dz)>2)continue;
   const u=Math.max(0,Math.abs(dx*bed.c-dz*bed.s)-bed.width/2);
   const w=Math.max(0,Math.abs(dx*bed.s+dz*bed.c)-.64);
   if(u*u+w*w<radius*radius)return v.y+.96;
  }
 }
 return -Infinity;
}
function plaza(scene,v){
 const g=group(scene);g.position.set(v.x,v.y,v.z);
 // Flower inlaid in the plaza and paths to the last stones in each yard.
 cyl(g,0xe3be8f,0,.008,0,5.1,.036);
 cyl(g,0xffe9b4,0,.023,0,4.48,.03);
 for(let a=0;a<6;a++){
  const angle=a*Math.PI/3;
  shape(g,orb,v.tint,2.1*Math.sin(angle),.04,2.1*Math.cos(angle),.77,.026,1.33,0,angle);
 }
 cyl(g,0xffb52d,0,.05,0,.84,.04);
 for(const h of v.houses){
  const dx=h.x-v.x,dz=h.z+12.4-v.z,d=Math.hypot(dx,dz);
  for(let l=5.4;l<d;l+=1.45){
   box(g,0xedd09b,dx*l/d,.008,dz*l/d,2.3,.055,1.22,0,Math.atan2(dx,dz));
  }
 }
 // All shaded patches stay on the flat part of the village terrace.
 const shade=group(g);
 for(const h of v.houses)box(shade,0x25394c,h.x-v.x+1.4,.009,h.z-v.z-.65,13.9,.005,11.4);
 for(const s of [-1,1])for(const [a,b,r] of orchard){
  shape(shade,round,0x24444b,s*a+1,.01,b-.8,.36*r,.009,.29*r);
 }
 bake(shade);
 shade.children[0].material=new T.MeshBasicMaterial({color:0x264054,transparent:true,opacity:.18,depthWrite:false});
 g.remove(shade);
 // Low beds of flowers around the square and on either side of each lane.
 const petal=new T.SphereGeometry(.5,6,4),stem=new T.CylinderGeometry(1,1,1,5);
 // Compose in local space, then batch with the plaza so the beds cost no extra draw calls.
 function append(parent,child){
  child.updateMatrix();
  for(const part of [...child.children]){part.applyMatrix4(child.matrix);parent.add(part)}
 }
 for(const {x,z,k,width:w,angle} of beds[v.id]){
  const bed=new T.Group();bed.position.set(x,0,z);bed.rotation.y=angle;
  box(bed,0x71422e,0,.147,0,w-.06,.291,1.18);
  for(const sign of [-1,1]){
   box(bed,0xb7613e,0,.172,sign*.57,w,.36,.109);
   box(bed,0xefa55d,0,.352,sign*.57,w,.067,.146);
   box(bed,0xb96842,sign*(w/2-.046),.168,0,.093,.34,1.12);
   for(const end of [-1,1]){
    box(bed,0x8e4b2b,end*(w/2-.071),.218,sign*.572,.136,.454,.15);
    box(bed,0xf4bd75,end*(w/2-.071),.447,sign*.572,.154,.056,.165);
   }
  }
  for(let j=-1;j<=1;j++){
   const X=j*w*.306,Z=j?.154:-.145,Y=.673+.068*Math.cos(2*j+k)+(j?0:.084);
   const color=(j+k)%3?v.tint:0xffd34e;
   shape(bed,stem,0x448d46,X,(.286+Y)/2,Z,.029,Y-.286,.029);
   for(const d of [-1,1]){
    shape(bed,petal,d>0?0x74bf41:0x429350,X+.115*d,.463,Z,.41,.131,.211,d*.61);
    shape(bed,petal,0x509346,X+.067*d,.386,Z-.204*d,.303,.208,.501,0,.37);
   }
   const bloom=new T.Group();bloom.position.set(X,Y,Z);
   bloom.rotation.set(.91+.31*Math.sin(j+k),j*.44+(k%2?.52:0),-j*.19,'YXZ');
   for(let i=0;i<5;i++){
    const a=i*Math.PI*.4+k;
    shape(bloom,petal,color,.147*Math.sin(a),0,.147*Math.cos(a),.219,.119,.29,0,a,-.22);
   }
   shape(bloom,petal,color===v.tint?0xffed9e:0xf28029,0,.067,0,.211,.148,.211);
   append(bed,bloom);
  }
  append(g,bed);
 }
 bake(g);g.add(shade);petal.dispose();stem.dispose();return g;
}
// All projects fit on the facade. Share each baked mesh between houses and
// draw it only at garden distance, including in the CPU renderer.
function streetProject(id){
 const g=new T.Group();
 if(id===0){
  for(const s of [-1,1]){
   const x=1.65*s;
   box(g,ink,x,2.83,4.97,.15,.14,.64);
   cyl(g,ink,x,2.7,5.21,.05,.24);
   shape(g,cone,0x28685f,x,2.55,5.21,.35,.29,.35);
   cyl(g,0xffba39,x,2.16,5.21,.235,.55);
   cyl(g,0xffef9c,x,2.16,5.21,.25,.38);
   cyl(g,ink,x,1.87,5.21,.27,.1);
  }
 }else if(id===1){
  for(const s of [-1,1]){
   const x=3.62*s;
   box(g,0x337d78,x,1.29,5.02,2.44,.41,.49);
   box(g,0xffe09c,x,1.47,5.04,2.56,.09,.58);
   for(let j=-2;j<=2;j++){
    const xx=x+j*.454;
    shape(g,cone,0x579551,xx,1.63,5.17,.23,.48,.23,-.65*s);
    cyl(g,[0xf46e68,0xffda56,0xfff8cf][(j+2)%3],xx,1.76+(j%2)*.08,5.23,.162,.16);
   }
  }
 }else{
  for(let j=-7;j<=7;j++){
   const x=j*.72,y=3.96+.68*(j/7)**2;
   box(g,wood,x,y,5.57,.76,.038,.035,j*.04);
   const c=[0xffc056,0xf26b5b,0x48b8a5,0xfff3ce][(j+7)%4];
   shape(g,cone,c,x,y-.29,5.59,.32,.57,.045,Math.PI);
  }
 }
 return bake(g);
}
// Deck and handrails follow the same shallow arch as the walking surface.
function footbridge(scene,b){
 const g=group(scene);g.position.set(b.x,0,b.z);
 const y=z=>spanY(b,z+b.z),n=Math.ceil(2*b.r/3.5);
 function plank(x,z,v,h,w,d,c){
  const rise=y(v)-y(z);
  box(g,c,x,(y(z)+y(v))/2+h,(v+z)/2,w,d,Math.hypot(v-z,rise)+.012,0,0,-Math.atan2(rise,v-z));
 }
 for(let i=0;i<4*n;i++){
  const z=b.r*(i/(2*n)-1),v=z+b.r/(2*n);
  plank(0,z,v,-.11,6,.22,[0xd99552,0xe6a966,0xdca261,0xe1a660][i%4]);
 }
 for(const s of [-1,1]){
  for(let i=0;i<=n;i++){
   const z=b.r*(2*i/n-1),v=z+2*b.r/n,x=2.82*s;
   if(i<n){
    plank(x,z,v,-.31,.34,.39,0x84462b);
    plank(x,z,v,.93,.18,.145,0x9a472b);
    plank(x,z,v,.53,.105,.1,0xc56b3c);
   }
   // Keep the middle span clear for boats, with supports to either side.
   const deep=(Math.abs(z)>5.5&&(i%4===1||Math.abs(z)<5.5+2*b.r/n))?y(z)+2.22:.46;
   box(g,0x9a472b,x,y(z)+(.99-deep)*.5,z,.22,.99+deep,.22);
   box(g,0x286e6a,x,y(z)+1.012,z,.325,.18,.325);
   shape(g,cone,0xffbc54,x,y(z)+1.192,z,.218,.212,.218);
  }
 }
 return bake(g);
}

// Leave shopkeepers available. Travellers walk both ways on a continuous
// timetable. Only nearby travellers need a body or a collision volume.
function traffic(scene,sources,civilians){
 const actors=[],trips=[];
 for(const [i,path] of roads.entries()){
  const count=Math.max(1,Math.round(path.length/164));
  for(let j=0;j<count;j++){
   const seed=i*53+j;
   trips.push({path,seed,offset:(j+(i===8?.58:.13))*path.length/count+(j%2?path.length:0),delay:0});
  }
 }
 return (p,dt,groundAt)=>{
  for(const a of actors)a.g.visible=false;
  const visible=[];
  if(p.y>390)return visible;
  for(const trip of trips){
   const {path,seed,offset}=trip,d=offset+1.66*(p.time-trip.delay);
   const q=walkingPoint(path,d);
   if((p.x-q.x)**2+(p.z-q.z)**2>136**2)continue;
   const y=Math.max(groundAt(q.x,q.z),bridgeTop(q.x,q.z));
   if(Math.abs(p.y-y)>95)continue;
   const pause=Math.abs(p.y-y)<guestHeight+.15&&Math.hypot(p.x-q.x,p.z-q.z)<radius+guestRadius+.47;
   if(pause)trip.delay+=dt;
   const style=seed%5;
   let actor=actors.find(a=>a.style===style&&!a.g.visible);
   if(!actor){
    const person=resident(sources[style%sources.length],scene,homes[[15,4,8,11,7][style]]);
    person.style=style;actors.push(person);actor=person;
   }
   const o=actor.g;
   o.visible=true;o.position.set(q.x,y+.024,q.z);
   o.rotation.y=pause?Math.atan2(p.x-q.x,p.z-q.z):q.yaw;
   actor.show(dt,pause?0:.79,false,pause);
   visible.push(o.position);civilians.push(actor);
  }
  return visible;
 };
}
// Share outfitted rigs between distant workplaces. Only active workers
// participate in greetings and the same ground/flight collisions as traffic.
function workplaces(scene,sources,civilians){
 const pool=[];
 return (p,dt,groundAt,walkers)=>{
  for(const a of pool)a.g.visible=false;
  let closest=null,distance=2.75;
  if(p.y>390)return null;
  for(const h of locals){
   if((p.x-h.x)**2+(p.z-h.z)**2>112**2)continue;
   if(Math.abs(p.y-(h.floor??groundAt(h.x,h.z)))>95)continue;
   let a=pool.find(a=>!a.g.visible&&a.member.trade===h.trade&&a.member.voice===h.voice);
   if(!a){
    a=resident(sources[h.index%sources.length],scene,h);
    pool.push(a);
   }
   const o=a.g,pos=o.position,goal=p.guide?.local===h?0:strollOffset(h,p.time);
   if(a.member!==h){
    a.member=h;a.offset=goal;a.t=h.index*1.3;a.wave=a.greeting=0;
   }
   const visitor=Math.abs(p.y-pos.y)<guestHeight+.25&&Math.hypot(p.x-pos.x,p.z-pos.z)<3.18;
   const limit=dt*1.46/Math.hypot(h.dx,h.dz);
   const step=visitor?0:clamp(goal-a.offset,-limit,limit);
   a.offset+=step;
   const x=h.x+h.dx*a.offset,z=h.z+h.dz*a.offset;
   o.visible=true;pos.set(x,h.floor??groundAt(x,z)+.024,z);
   walkers.push(pos);civilians.push(a);
   const d=Math.hypot(p.x-x,p.z-z),near=d<3.18&&Math.abs(p.y-pos.y)<guestHeight+.25;
   const yaw=near?Math.atan2(p.x-x,p.z-z):step?Math.atan2(h.dx*step,h.dz*step):o.rotation.y;
   o.rotation.y+=angleGap(o.rotation.y,yaw)*(1-Math.exp(-dt*8));
   a.show(dt,limit ? .7*Math.abs(step)/limit : 0,!step&&!near,near);
   if(near&&d<distance){closest=a;distance=d}
  }
  return closest;
 };
}
export class Village{
 constructor(scene,sources,sfx,toast,groundAt){
  this.sfx=sfx;this.toast=toast;this.sources=sources;
  this.groundAt=groundAt;
  this.room=new Cabin(sfx,toast);
  this.plazas=villages.map(v=>plaza(scene,v));
  this.bridges=bridges.map(b=>footbridge(scene,b));
  this.civilians=[];
  this.traffic=traffic(scene,sources,this.civilians);this.walkers=[];
  this.workplaces=workplaces(scene,sources,this.civilians);
  const pin=this.pin=group(scene);
  box(pin,0xa24d24,0,0,0,1.18,.9,.86);
  box(pin,0xffb947,0,.05,0,1.12,.79,.9);
  box(pin,cream,0,0,0,.21,.94,.93);box(pin,cream,0,0,0,1.21,.16,.94);
  shape(pin,cone,0xf06a2b,0,-.93,0,.35,.48,.35,Math.PI);bake(pin);
  pin.visible=false;
  this.huts=homes.map(h=>{
   const g=group(scene);g.position.set(h.x,h.y,h.z);
   const garden=group(g),building=cottage(h,garden);
   bake(garden);g.add(building);
   const person=resident(sources[h.i%sources.length],g,h);
   const wares=display(h);g.add(wares);wares.position.set(-2.52,.86,5.43);
   const smoke=[0,1,2].map(()=>ball(g,0xf2f6eb,-2.7,9,-.65,.33));
   return {g,h,building,person,smoke,wares,relatives:[],active:false};
  });
 }
 grow(plots){
  const h=this.huts[3];
  if(!this.beds)this.beds=group(h.g);
  for(const batch of this.beds.children)batch.geometry.dispose();
  const g=this.beds;g.clear();
  this.trees=[];
  for(const [i,c] of plots.entries()){
   const x=c.x-h.h.x,z=c.z-h.h.z,y=this.groundAt(c.x,c.z)-h.h.y;
   cyl(g,0x996135,x,y+.03,z,.94,.17);
   cyl(g,0xc88c53,x,y+.11,z,.76,.11);
   box(g,wood,x+.55,y+.4,z+.62,.06,.7,.06);
   box(g,cream,x+.55,y+.65,z+.62,.46,.34,.06);
   ball(g,c.color,x+.55,y+.65,z+.68,.10,.108,.045);
   if(c.phase==='seed'||c.phase==='empty')continue;
   const young=c.phase==='young',s=young?.5:1;
   this.trees.push({x:c.x,z:c.z,h:h.h.y+y+3.07*s,r:young?.58:1});
   cyl(g,brown,x,y+.85*s,z,.19*s,1.63*s);
   ball(g,0x2c8c60,x,y+1.95*s,z,.96*s,.87*s,.91*s);
   ball(g,0x76bf52,x-.18*s,y+2.43*s,z,.74*s,.67*s,.72*s);
   ball(g,0x5bad56,x+.36*s,y+2.15*s,z+.27*s,.66*s,.57*s,.63*s);
   if(c.phase==='ripe'||c.phase==='bloom')for(let j=0;j<c.count;j++){
    const a=[-.76,.15,.90,-.18,.67,-.69][j],v=[1.82,2.01,1.72,2.54,2.39,2.34][j];
    const fx=x+Math.sin(a)*.89,fz=z+Math.cos(a)*.93;
    if(c.phase==='bloom'){
      for(let k=0;k<5;k++)ball(g,0xffd4df,fx+.105*Math.sin(k*1.257),y+v+.105*Math.cos(k*1.257),fz,.088);
      ball(g,0xffbe37,fx,y+v,fz+.06,.07);
    }else{
      ball(g,c.color,fx,y+v,fz,.18,.195,.174);
      ball(g,cream,fx-.058,y+v+.078,fz+.142,.038);
      ball(g,0x3e7538,fx+.061,y+v+.21,fz,.111,.057,.068);
    }
   }
  }
  bake(g);
 }
 improve(projects){
  for(const id of projects){
   if(this.huts[0].decor?.[id])continue;
   const template=streetProject(id);
   for(const h of this.huts){
    h.decor??=[];
    const obj=h.decor[id]=template.clone();
    h.building.add(obj);
   }
  }
 }
 activate(hut,visible,t){
  if(hut.active===visible)return;
  hut.active=visible;
  if(!visible){
   for(const a of hut.relatives)hut.g.remove(a.g);
   return;
  }
  if(!hut.relatives.length)hut.relatives=hut.h.family.map(m=>relativeRig(hut.h,m));
  for(const a of hut.relatives){
   const [x,z]=familyRoute(a.member.slot,t+a.phase,false);
   a.g.position.set(x,this.groundAt(hut.h.x+x,hut.h.z+z)-hut.h.y,z);
   hut.g.add(a.g);
  }
 }
 // The flight floor includes people so a vertical descent cannot finish
 // inside a resident. Use the same footprints when walking into a crowd.
 peopleTop(x,z){
  for(const pos of this.walkers){
   if(Math.hypot(x-pos.x,z-pos.z)<radius+guestRadius+.04)return pos.y+guestHeight+.05;
  }
  const h=nearby(x,z,14);
   if(h===homes[3]&&this.trees)for(const t of this.trees){
    if((x-t.x)**2+(z-t.z)**2<t.r*t.r)return t.h;
   }
  if(!h)return -Infinity;
  const hut=this.huts[h.i],a=x-h.x,b=z-h.z,o=hut.person.g.position;
  let top=Math.hypot(a-o.x,b-o.z)<radius+guestRadius+.04?h.y+o.y+guestHeight+.05:-Infinity;
  if(hut.active)for(const member of hut.relatives){
   const pos=member.g.position;
   if(Math.hypot(a-pos.x,b-pos.z)<radius+member.radius)top=Math.max(top,h.y+pos.y+member.height);
  }
  return top;
 }
 block(x,z,y,ground){
  const rail=bridgeTop(x,z,true);
  if(y<flowerTop(x,z)||y<this.peopleTop(x,z)||(y<rail&&rail>bridgeTop(x,z)))return true;
  const h=nearby(x,z,10);
  if(!h)return false;
  const a=x-h.x,b=z-h.z;
  if(y<h.y+4.5&&Math.abs(a)<6.76&&Math.abs(b)<5.56)return true;
  if(!ground&&y<roof(h,x,z,.53)+.12)return true;
  return y<h.y+2.14&&Math.abs(Math.abs(a)-2.52)<.97&&Math.abs(b-5.36)<1.03;
 }
 tick(p,dt,wind,target){
  const t=p.time;
  this.civilians.length=0;
  this.walkers=this.traffic(p,dt,this.groundAt);
  const worker=this.workplaces(p,dt,this.groundAt,this.walkers);
  for(const g of this.bridges)g.visible=Math.hypot(p.x-g.position.x,p.z-g.position.z)<770;
  for(const g of this.plazas)g.visible=Math.hypot(p.x-g.position.x,p.z-g.position.z)<430;
  this.pin.visible=!!target&&Math.hypot(p.x-target.x,p.z-target.z)<330;
  if(this.pin.visible){
   const d=Math.hypot(p.x-target.x,p.z-target.z-10,p.y-target.y);
   const size=clamp(d/30,.72,5);
   this.pin.scale.setScalar(size);
   this.pin.position.set(target.x,target.y+2.4+1.65*size+.23*Math.sin(t*3),target.z+10);
   this.pin.rotation.y=t*1.62;
  }
  let action=null;
  for(const hut of this.huts){
   const {g,h,building,person,smoke,wares}=hut;
   building.visible=true;
   const x=p.x-h.x,z=p.z-h.z,y=p.y-h.y;
   const d=Math.hypot(x,z);
   if(h.family.length)this.activate(hut,d<(hut.active?76:62)&&y<85,t);
   g.visible=d<435;
   if(!g.visible)continue;
   if(hut.decor)for(const obj of hut.decor)if(obj)obj.visible=d<100;
   const o=person.g;
   o.visible=d<82;
   wares.visible=d<82;
   if(o.visible){
    this.civilians.push(person);
    const a=.301*t+h.i*1.763;
    if(p.guide?.yard&&p.guide.home===h)person.welcomeUntil=t+5;
    const visiting=t<person.welcomeUntil;
    const facing=y<2.6&&Math.hypot(x-o.position.x,z-o.position.z)<3.36;
    const next=visiting?-1:clamp(Math.sin(a)*5.3,-2.52,h.family.length?.72:4.24);
    const bz=visiting?10.4:next<0?9.72-3.24*clamp((-Math.sin(a)-.5)*3,0,1):9.72-2.89*Math.pow(Math.sin(a),4);
    if(!facing&&!person.scare){
      const dist=Math.hypot(next-o.position.x,bz-o.position.z);
      const k=Math.min(1,2.6*dt/Math.max(.001,dist));
      const nx=mix(o.position.x,next,k);
      const nz=Math.max(mix(o.position.z,bz,k),9.5-2.45*Math.max(0,Math.abs(nx)-1.25));
      if(y>guestHeight+.05||Math.hypot(x-nx,z-nz)>radius+guestRadius+.06)o.position.set(nx,0,nz);
    }
    const tending=o.position.x< -2.43&&o.position.z<6.63;
    const angle=facing||person.scare?Math.atan2(x-o.position.x,z-o.position.z):
      visiting?0:tending?Math.PI:next>4.2?-2.15:Math.atan2(5.3*Math.cos(a),-2.2*Math.sin(2*a));
    o.rotation.y+=angleGap(o.rotation.y,angle)*(1-Math.exp(-dt*9));
    person.show(dt,tending||facing||visiting?.02:Math.abs(Math.cos(a)),tending,facing);
    o.position.y=this.groundAt(h.x+o.position.x,h.z+o.position.z)-h.y;
    if(hut.active)moveFamily(hut,t,dt,x,y,z,false,this.groundAt);
   }
   smoke.forEach((o,j)=>{
    o.visible=d<142&&(Math.hypot(x+2.7,z+.65)>4.5||y<5||y>15);
    if(!o.visible)return;
    const a=(t*.34+j/3+h.i*.3)%1;
    o.position.set(-2.7+wind.dx*a*a*4,8.63+4.5*a,-.65+wind.dz*a*a*4);
    o.scale.setScalar(.15+.46*Math.sin(a*Math.PI));
   });
   if(d>14)continue;
   if(Math.hypot(x+2.7,z+.65)<3.12&&y>6.4&&y<12.8)action={kind:'chimney',h,text:'煙突から入る'};
   else if(Math.abs(x)<1.97&&z>4.5&&z<7.12&&y<3.3)action={kind:'door',h,text:'玄関から入る'};
   else if(Math.hypot(x-o.position.x,z-o.position.z)<3.37&&y<3.2)action={kind:'boo',h,person,text:'住人を驚かす'};
   if(hut.active)action=familyAction(hut,x,y,z,action,false);
  }
  if(!action&&worker)return {kind:'greet',relative:worker,text:worker.member.who+'にあいさつ'};
  return action;
 }
 prank(action){fright(action.person,this.sfx,this.toast)}
 greet(action){
  const h=action.relative.member;
  if(h.local)this.toast(h.who+'「'+h.line+'」',3);
  else greetFamily(action,this.toast);
 }
}

export const tub={x:5.46,z:-3.765,water:.89,feet:.89-.61*MIAOWL_SCALE,rim:1.015};
export function inTub(p,b=tub){
 return Math.abs(p.x-b.x)<.97&&Math.abs(p.z-b.z)<1.20;
}
// Close the open sides of the dollhouse only when viewed from inside.
function interiorWalls(scene){
 const shell=group(scene);
 box(shell,cream,0,4.07,-5.52,14.36,1.8,.26);
 box(shell,cream,0,2.48,5.52,14.36,5,.24);
 box(shell,0xffdda1,0,5.02,0,14.47,.17,11.44);
 for(const x of [-6.86,-3.43,0,3.43,6.86]){
  box(shell,brown,x,4.82,0,.21,.25,11.15);
  for(const s of [-1,1])box(shell,wood,x,4.03,s*5.3,.2,1.61,.16);
 }
 for(const s of [-1,1]){
  box(shell,cream,s*7.075,2.96,0,.24,4.04,11.3);
  box(shell,brown,s*6.9,3.18,0,.18,.16,11.1);
  box(shell,brown,0,3.18,s*5.31,14.05,.16,.17);
  const x=3.66*s;
  box(shell,brown,x,1.94,5.32,2.53,1.89,.14);
  box(shell,glass,x,1.94,5.22,2.29,1.65,.07);
  box(shell,white,x,1.94,5.17,.07,1.65,.05);
  box(shell,white,x,1.94,5.17,2.29,.07,.05);
  box(shell,wood,x,1.02,5.24,2.72,.15,.34);
 }
 box(shell,brown,0,1.44,5.41,2.37,2.88,.16);
 box(shell,0x389888,0,1.37,5.30,2,2.74,.12);
 for(const s of [-1,1])box(shell,0x26746e,.45*s,.67,5.23,.75,.95,.05);
 box(shell,glass,0,2.02,5.21,1.52,1.02,.06);
 box(shell,white,0,2.02,5.17,.075,1.03,.045);
 box(shell,white,0,2.02,5.17,1.53,.075,.045);
 ball(shell,0xffb338,-.81,1.28,5.16,.092);
 return bake(shell);
}
// Only one interior is resident, shared across the cottages. The high
// cutaway camera keeps the stove and both washrooms readable at once.
class Cabin{
 constructor(sfx,toast){
  this.sfx=sfx;this.toast=toast;
  const scene=this.scene=new T.Scene();scene.background=new T.Color(0x193f51);scene.userData.cabin=true;
  this.shell=interiorWalls(scene);
  scene.add(new T.HemisphereLight(0xfff8dd,0xffd4cc,1.92));
  const light=new T.DirectionalLight(0xffedc8,1.7);light.position.set(-4,8,5);scene.add(light);
  const g=group(scene),sol=this.solids=new Solids(.41);
  const solid=(x,z,w,d,h=2.8)=>sol.box(x,z,w,d,h,-.3);
  box(g,0x73462b,0,-.24,0,14.56,.44,11.58);
  for(let i=0;i<23;i++)box(g,i%2?0xedb877:0xf4ce91,0,-.053,-5.455+i*.492,14.2,.098,.478);
  box(g,cream,0,1.57,-5.52,14.36,3.2,.26);
  box(g,brown,0,3.18,-5.52,14.58,.16,.39);
  for(const s of [-1,1]){
   box(g,cream,s*7.075,.44,0,.24,.94,11.3);
   box(g,wood,s*7.075,.95,0,.29,.12,11.32);
   box(g,wood,s*3.98,.19,5.5,6.14,.44,.24);
   box(g,brown,s*1.1,.42,5.47,.18,.9,.24);
  }
  for(const z of [-5.53,5.53])solid(0,z,15,.34);
  for(const x of [-7.07,7.07])solid(x,0,.31,12);
  pane(g,-1.97,1.98,-5.32,2.66,1.54);
  // Hearth, flue and kitchen
  box(g,0xaf5132,-5.31,1.54,-4.77,2.58,3.17,1.27);
  for(let i=0;i<6;i++)box(g,0xe58a5a,-5.31,.22+.5*i,-4.11,2.57,.064,.045);
  box(g,ink,-5.31,.72,-4.05,1.75,1.39,.19);
  box(g,0xb66c44,-5.31,.1,-3.85,2.69,.2,.84);
  box(g,wood,-5.31,1.72,-4,2.87,.24,.49);
  box(g,brown,-5.31,3.2,-4.73,2.87,.24,1.61);
  solid(-5.31,-4.5,2.72,2.06);
  this.flame=group(scene);
  for(let i=-2;i<=2;i++)shape(this.flame,cone,i%2?0xffd04f:0xff6b27,-5.32+i*.274,.58,-3.856,.24,.84-.129*Math.abs(i),.21,i*.14);
  box(g,0x538d88,-1.89,.51,-4.88,3.91,1,.97);box(g,white,-1.89,1.075,-4.85,4.03,.14,1.1);
  for(let i=0;i<4;i++)box(g,0xffd470,-3.4+i,.79,-4.35,.28,.065,.07);
  solid(-1.89,-4.87,4.04,1.17,1.16);
  solid(-1.89,-4.85,3.94,.96,2.15);
  plant(g,-.55,1.14,-4.8,.37);
  cyl(g,0x364959,-3,1.33,-4.8,.343,.394);cyl(g,0xd4e0dc,-3,1.559,-4.8,.361,.085);
  ball(g,ink,-3,1.67,-4.8,.093);
  // Dining room and two chairs
  box(g,0xcf653f,-2.26,.009,.17,6.77,.025,4.56);
  box(g,0xfebc75,-2.26,.022,.17,6.23,.018,4.07);
  box(g,wood,-2.26,1.085,.15,3.1,.196,1.73);
  solid(-2.26,.15,3.1,1.73,1.2);
  solid(-2.37,-.29,.38,.38,1.61);
  for(const s of [-1,1]){
   for(const k of [-1,1])box(g,brown,-2.26+s*1.27,.53,.15+k*.624,.164,1.06,.164);
   const x=-2.26+s*2.24;
   box(g,brown,x,.59,.15,.92,.17,1);
   box(g,0x478986,x,.716,.15,.86,.106,.9);
   box(g,wood,x+s*.423,1.078,.15,.13,1.14,1.06);
   for(const j of [-1,1])for(const k of [-1,1])box(g,brown,x+j*.35,.32,.15+k*.38,.115,.59,.11);
   solid(x,.15,1,1,1.75);
   cyl(g,white,-2.26+s*.74,1.208,.28,.367,.057);
    solid(-2.26+s*.74,.28,.62,.64,1.45);
   ball(g,0xffad50,-2.28+s*.72,1.312,.28,.23,.116,.17);
  }
  this.cup=cyl(scene,0xed4771,-2.37,1.393,-.29,.161,.396);
  // Separate WC and bath, with open doorways facing the front corridor.
  for(let j=0;j<6;j++)for(let k=0;k<5;k++)
   box(g,(j+k)%2?0xa2ddd9:0xcceae7,1.04+j*1.08,.016,-4.84+k*1.02,1.075,.036,1.013);
  for(const x of [.49,3.87]){
   box(g,0x7cb9be,x,1.03,-2.88,.15,2.05,5.14);
   box(g,white,x,2.09,-2.88,.206,.112,5.14);
   solid(x,-2.88,.16,5.16);
  }
  for(const x of [.78,3.46,4.17,6.69]){
   box(g,0x74b5be,x,.499,-.34,.72,.99,.16);solid(x,-.34,.72,.18);
  }
  for(const x of [2.11,5.366])pane(g,x,2.345,-5.31,1.54,.781);
  box(g,white,2.04,.854,-4.74,1.16,1.5,.51);
  box(g,0x6c9d9a,2.05,1.627,-4.74,.24,.046,.07);
  ball(g,white,2.06,.452,-3.995,.61,.495,.752);
  ball(g,0x3b85a5,2.06,.86,-3.935,.44,.077,.507);
  solid(2.06,-4.27,1.33,1.87);
  this.lid=group(scene);this.lid.position.set(2.06,.912,-4.53);
  ball(this.lid,white,0,0,.632,.612,.087,.726);
  box(g,0x5ca4a4,2.14,.058,-2,1.58,.032,.89);
  // Four solid walls surround an open inset basin.
  box(g,white,tub.x,.094,tub.z,2.33,.12,2.82);
  box(g,0x178eb0,tub.x,.161,tub.z,1.96,.025,2.43);
  for(const sign of [-1,1]){
    const sx=tub.x+sign*1.074,sz=tub.z+sign*1.307;
    for(const [x,z,w,d] of [[sx,tub.z,.19,2.82],[tub.x,sz,2.29,.2]]){
      box(g,0xc3e9ed,x,.506,z,w,.887,d);
      box(g,white,x,.95,z,w+.035,.13,d+.035);
      solid(x,z,w,d,tub.rim);
    }
  }
  const water=new T.Mesh(new T.PlaneGeometry(1.97,2.43),
    new T.MeshBasicMaterial({color:0x42d9ec,transparent:true,opacity:.62,depthWrite:false}));
  water.rotation.x=-Math.PI/2;water.position.set(tub.x,tub.water,tub.z);
  water.userData.waterSheet=true;water.renderOrder=-1;scene.add(water);
  const ring=new T.RingGeometry(.955,1,36);ring.rotateX(-Math.PI/2);
  this.waves=[0,1].map(()=>{
    const o=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xd4ffff,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}));
    scene.add(o);return o;
  });
  cyl(g,0x7693ad,6.254,1.735,-4.85,.047,1.606);
  box(g,0xb1c4d2,6.254,2.56,-4.516,.093,.093,.75);
  cyl(g,0x758eab,6.254,2.493,-4.15,.16,.13);
  const duck=this.duck=group(scene);
  ball(duck,0xffdc46,0,.06,0,.182,.15,.228);
  ball(duck,0xffdc46,0,.23,.072,.137);
  ball(duck,0xff9138,0,.208,.212,.074,.042,.077);
  for(const k of [-1,1])ball(duck,ink,.083*k,.26,.166,.024);
  duck.position.set(4.81,tub.water,-3.2);
  box(g,0x54a29c,5.41,.054,-1.38,1.86,.033,1.15);
  box(g,0x1b7d8a,0,.042,4.61,2.22,.049,1.22);
  for(let s of [-1,1])box(g,0xffefa0,.204*s,.085,4.61,.58,.03,.131,0,.57*s);
  plant(g,6.17,0,4.43,.71);solid(6.17,4.43,1.4,1.19);
  plant(g,-6.035,0,4.34,.666);solid(-6.035,4.34,1.32,1.29);
  bake(g);
  this.bubbles=Array.from({length:23},(_,i)=>ball(scene,i%3?0xc2ffff:0x50ceed,0,0,0,.115));
  this.shadow=indoorShadow(scene);
  this.items=[
   ['door',0,4.48,1.77,'外に出る'],['fire',-5.27,-3.95,2.27,'かまどに風を送る'],
   ['cup',-2.26,.12,2.72,'コップを倒す'],['wc',2.06,-3.96,2.05,'ふたをパタパタ'],
   ['bath',5.46,-3.54,2.44,'お風呂を泡だらけにする']
  ].map(([kind,x,z,r,text])=>({kind,x,z,r,text}));
 }
 stop(){
  if(!this.hut)return;
  const {g,wares,person,relatives}=this.hut;
  for(const a of relatives){
   g.add(a.g);a.g.position.copy(a.outside);a.g.rotation.y=a.outsideYaw;
  }
  g.add(person.g,wares);
  person.g.position.copy(this.outside);
  wares.position.set(-2.52,.86,5.43);
  this.hut=null;this.action=null;
 }
 start(h,chimney,hut){
  this.stop();
  this.h=h;this.p=new T.Vector3(chimney?-5.24:0,chimney?2.91:.05,chimney?-2.78:4.31);
  this.motion=new T.Vector3();
  this.jump=new JumpSequence();this.bathing=false;this.bathFocus=0;
  this.vy=0;this.phase=0;this.wing=null;this.facing=chimney?0:Math.PI;this.last=0;
  this.fx={fire:0,cup:0,wc:0,bath:0};
  this.hut=hut;
  this.person=hut.person;
  this.outside=this.person.g.position.clone();
  this.scene.add(this.person.g,hut.wares);
  this.person.g.visible=hut.wares.visible=true;
  hut.wares.position.set(-1.82,1.15,-4.85);
  this.person.scare=this.person.work=this.person.wave=this.person.greeting=0;
  this.person.g.position.set(3.2,0,3.06);
  this.occupants=[this.person.g.position];
  for(const a of hut.relatives){
   a.outside=a.g.position.clone();a.outsideYaw=a.g.rotation.y;
   const [x,z]=familyRoute(a.member.slot,a.phase,true);
   this.scene.add(a.g);a.g.position.set(x,.036,z);a.g.rotation.y=0;
   this.occupants.push({position:a.g.position,radius:a.radius,height:a.height});
  }
  this.action=null;
 }
 act(){
  const a=this.action;if(!a)return this.toast('住人や家具のそばでいたずらしよう',1.45);
  if(a.kind==='greet'){greetFamily(a,this.toast);return}
  if(a.kind==='boo'){fright(this.person,this.sfx,this.toast);return}
  if(a.kind==='door')return true;
  this.fx[a.kind]=a.kind==='bath'?4.2:2.9;
  this.person.scare=1.7;
  const [sound,text]={wc:['pop','パタパタッ！'],bath:['splash','あわあわ大作戦！'],cup:['clink','おっと、コップが！'],fire:['rush','ふわっ！　かまどの火が揺れた']}[a.kind];
  this.sfx.play(sound,.49,1.1);this.toast(text,1.35);
 }
 tick(dt,t,ctrl){
  const {key,joy,player,actor,follow,camera,animate,dashHeld,jumpHeld,jumpPressed}=ctrl;
  const p=this.p,n=this.person,o=n.g;
  const dest=3.82*clamp(1.26*Math.cos(t*.421),-1,1);
  const paused=Math.abs(dest-o.position.x)<.087;
  const a=paused?Math.PI:Math.atan2(dest-o.position.x,.01);
  const next=mix(o.position.x,dest,1-Math.exp(-dt*5));
  const visitor=Math.hypot(p.x-o.position.x,p.z-o.position.z)<2.24;
  if(!visitor&&Math.hypot(p.x-next,p.z-3.06)>radius+guestRadius+.11)o.position.x=next;
  o.rotation.y=n.scare||visitor?Math.atan2(p.x-o.position.x,p.z-o.position.z):a;
  n.show(dt,paused||visitor?.02:Math.abs(Math.sin(t*.421)),false,visitor);
  moveFamily(this.hut,t,dt,p.x,p.y,p.z,true);
  const held=(k,v)=>Number(key.has(k)||key.has(v));
  const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+joy.x;
  const z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+joy.y;
  const speed=this.bathing?1.65:dashHeld||key.has('ShiftLeft')?6.1:3.83;
  if(follow.firstPerson&&follow.snap){
   follow.yaw=this.facing-Math.PI+follow.lookTurn;
   if(p.y>2.8)follow.yaw+=.89; // From the hearth, face the dining area.
  }
  follow.direction(x,z,this.motion);
  const dx=this.motion.x*speed,dz=this.motion.z*speed;
  const fromX=p.x,fromZ=p.z;
  let walking=clamp(Math.hypot(dx,dz)*.48,0,1);
  if(walking>.13)this.facing+=angleGap(this.facing,Math.atan2(dx,dz))*(1-Math.exp(-dt*14));
  const steps=Math.max(1,Math.ceil(dt*60));
  const j=this.jump;
  for(let k=0;k<steps;k++){
   const d=dt/steps;
   const base=this.solids.floor(p,inTub(p)?tub.feet:.06);
   j.advance(d,k===0?jumpPressed:0,jumpHeld);
   if(j.leap)this.vy=j.hops===1?6.5:Math.max(5.9,this.vy+1.6);
   if(j.launch)this.vy=4.25;
   this.vy=j.flying&&jumpHeld?3.94:Math.max(-6,this.vy-14*d);
   p.y=clamp(p.y+this.vy*d,base,Math.max(2.16,p.y));
   if(p.y<=base){
     if((j.jumping||j.flying)&&!inTub(p))this.sfx.groundLanding();
     this.vy=0;j.reset();
   }
   if(p.y>=2.16&&this.vy>0)this.vy=0;
   this.solids.walk(p,dx*d,dz*d,this.occupants);
   // Draw the folded wings and tail clear of the rim as we settle in.
   if(inTub(p)&&p.y<tub.rim){
     const depth=clamp((tub.rim-p.y)/.51,0,1);
     const rx=mix(.50,.10,depth),rz=mix(.73,.27,depth);
     p.x=clamp(p.x,tub.x-rx,tub.x+rx);p.z=clamp(p.z,tub.z-rz,tub.z+rz);
   }
   p.x=clamp(p.x,-6.48,6.48);p.z=clamp(p.z,-4.93,4.94);
  }
  const soaking=inTub(p)&&p.y<tub.water;
  if(soaking!==this.bathing){
    this.sfx.play('splash',soaking?.44:.23,soaking?1.06:1.25);
    if(soaking)this.toast('お風呂でひと休み　ジャンプで外へ',2.3);
    this.bathing=soaking;
  }
  this.bathFocus=mix(this.bathFocus,Number(soaking),1-Math.exp(-dt*3.6));
  const actual=dt?Math.hypot(p.x-fromX,p.z-fromZ)/dt:0;
  walking=clamp(actual*.48,0,1);
  this.phase+=dt*walking*(speed>4?14:10);
  const standing=this.solids.floor(p,inTub(p)?tub.feet:.06);
  const airborne=p.y>standing+.04;
  const flying=airborne&&!j.jumping&&!soaking;
  this.sfx.footsteps(this.phase,actual,!airborne&&!soaking&&!j.jumping&&!j.flying,'board',dt);
  const previousWing=this.wing;
  this.wing=flying?(previousWing??Math.PI/2)+dt*10:null;
  if(flying&&jumpHeld)this.sfx.flightStroke(previousWing,this.wing,true);
  player.position.copy(p);player.rotation.y=this.facing;
  actor.rotation.set(soaking?-.07+.025*Math.sin(t*2.2):0,0,soaking?.045*Math.sin(t*2.48):0);
  actor.scale.setScalar(.9);
  actor.position.set(0,soaking?.033*Math.sin(t*3):.042*walking*Math.abs(Math.cos(this.phase)),0);
  animate({time:t,phase:this.phase,stride:soaking?0:walking,flight:flying?1:0,glide:false,flap:this.wing??0,land:0,action:0,bank:0,dive:0,menu:false,holding:ctrl.holding});
  placeShadow(this.shadow,p,standing,!inTub(p)&&!follow.firstPerson);
  const dxWater=soaking?(p.x-tub.x)*.3:0,dzWater=soaking?(p.z-tub.z)*.32:0;
  for(const [i,wave] of this.waves.entries()){
   const r=(t*(soaking?.94:.53)+i*.5)%1;
   wave.position.set(tub.x+dxWater,tub.water+.012,tub.z+dzWater);
   wave.scale.set((.78-.28*Math.abs(dxWater))*(.53+.47*r),1,.52+.42*r);
   wave.material.opacity=.55*Math.sin(r*Math.PI);
  }
  const duck=this.duck;
  duck.position.x=mix(duck.position.x,tub.x+(soaking?.69*Math.sign(duck.position.x-tub.x):-.57),1-Math.exp(-dt*3));
  duck.position.z=mix(duck.position.z,tub.z+(soaking?(p.z<tub.z?.84:-.84):.57),1-Math.exp(-dt*2));
  duck.position.y=tub.water+.026*Math.sin(3*t);
  duck.rotation.set(0,.73+.38*Math.sin(t*.9),.078*Math.sin(t*2));
  const candidates=this.items.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r
    &&(!['wc','bath'].includes(q.kind)||p.z<-.36&&(q.kind==='wc'?p.x>.54&&p.x<3.79:p.x>3.93)));
  if(Math.hypot(o.position.x-p.x,o.position.z-p.z)<2.25)candidates.push({kind:'boo',h:this.h,text:'住人を驚かす',...o.position});
  const dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
  const nearest=candidates.sort((a,b)=>dist(a)-dist(b))[0]||null;
  this.action=familyAction(this.hut,p.x,p.y,p.z,nearest,true);
  for(const k in this.fx)this.fx[k]=Math.max(0,this.fx[k]-dt);
  const {wc,bath,cup,fire}=this.fx;
  this.flame.scale.y=(fire?1.58:1)+.15*Math.sin(t*14);
  this.lid.rotation.x=wc?-1.52*Math.abs(Math.sin(7*wc)):-1.37;
  this.cup.rotation.z=cup?Math.min(1.53,cup*7):0;
  this.cup.position.y=cup?1.353:1.393;
  this.bubbles.forEach((b,i)=>{
   b.visible=bath>0;if(!bath)return;
   const f=(i*.917+4.2-bath)%1;
   b.position.set(5.46+.91*Math.cos(i*2.8),1+f*2.65,-3.76+Math.sin(i)*1.02);b.scale.setScalar(.08+.14*Math.sin(f*Math.PI));
  });
  this.shell.visible=follow.firstPerson;
  if(follow.firstPerson){
   follow.eyes(p,dt,.9*follow.eyeHeight,.09+.51*this.bathFocus);
   return;
  }
  follow.track(this.facing-Math.PI,dt,false);
  const portrait=camera.aspect<.95,zoom=[.69,1,1.12][follow.mode];
  const focus=portrait?.81:follow.mode===0?.46:0;
  const q=this.bathFocus;
  const x0=mix(focus*p.x,tub.x,q),z0=mix(focus*p.z,tub.z,q);
  const angle=follow.cameraTilt(.861-.16*q,.54,1.4,.44,1.48);
  const aim=.51+.53*q;
  const range=mix(portrait?16.4:Math.max(14.98,16.6/camera.aspect),portrait?6.7:5.25,q)*zoom;
  camera.fov=portrait?61:53;camera.updateProjectionMatrix();
  camera.position.set(x0+Math.sin(follow.viewYaw)*range*Math.cos(angle),aim+Math.sin(angle)*range,z0+Math.cos(follow.viewYaw)*range*Math.cos(angle));
  camera.lookAt(x0,aim,z0);
 }
}

export {shape,group,box,ball,cyl,cone,orb};
