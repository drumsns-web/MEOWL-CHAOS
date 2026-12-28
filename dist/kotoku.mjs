import * as T from './vendor/three.module.min.js';
import {shape,box} from './village.mjs';
import {barrel,bands,parkTree,vec} from './tokyo.mjs';

// Kotoku-in's measured height (metres): 11.312 for the casting, 13.35 overall.
// https://www.kotoku-in.jp/characteristic.html
// All details go into the same batch and collision mesh as the stonework.
const pi=Math.PI,tau=pi*2,sides=[-1,1];
const bronze=0x53857b,light=0x749e8b,shadow=0x315951,deep=0x183631;
const balls=[new T.SphereGeometry(1,16,10),new T.SphereGeometry(1,9,6)];
const curls=[new T.SphereGeometry(1,7,5),new T.SphereGeometry(1,5,3)];
export function kamakura(g,low){
 const oval=(c,x,y,z,w,h,d)=>shape(g,balls[+low],c,x,y,z,w,h,d);
 const detail=low?4:7;
 function cord(c,r,points){
  const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  const geo=new T.TubeGeometry(curve,(points.length-1)*(low?2:4),r,detail);
  shape(g,geo,c,0,0,0,1,1,1);
 }
 // Rounded cross sections. Vary the depth of the actual surface to model
 // the folds. A patina in the crevices keeps them legible in flat light.
 function cast(rows,c,relief,segments=low?22:44){
  const pos=[],idx=[],rgb=[],col=new T.Color(c);
  for(const [k,[y,w,d,zc=0,xc=0]] of rows.entries()){
   for(let i=0;i<segments;i++){
    const a=i*tau/segments,u=Math.sin(a),v=Math.cos(a);
    const [bump,tone]=relief?relief(u*w,y,v,a):[0,1];
    pos.push(xc+u*(w+bump),y,zc+v*(d+bump));
const green=tone*(1.04-.28*u+.085*Math.cos(8*a+y)+.09*Math.sin(y*5-5*a));
    rgb.push(col.r*green,col.g*green,col.b*green);
    if(k){
     const j=k*segments+i,b=k*segments+(i+1)%segments;
     idx.push(j-segments,b-segments,j,j,b-segments,b);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  shape(g,geo,c,0,0,0,1,1,1);
 }
 // Block courses set on a wider stone step, with staggered joints.
 const granite=[0x928f7a,0x78796a,0x999a88,0x787c74,0xa39f8d];
 const n=low?20:32;
 barrel(g,0x807d72,0,0,-.65,7.64,.91,7.64,16);
 barrel(g,0x575a55,0,0,.26,6.59,1.74,6.4,n);
 for(let k=0;k<4;k++){
  const r=[6.77,6.68,6.59,6.83][k],h=k===3?.34:.47;
  for(let i=0;i<n;i++){
   const a=tau*(i+k*.5)/n;
   box(g,granite[(i*7+k+Math.floor(i/4))%5],(r-.29)*Math.sin(a),.272+k*.47+h/2,
    (r-.29)*Math.cos(a),2*r*Math.tan(pi/n)-.019,h-.018,.58,0,a);
  }
 }
 barrel(g,0x817e68,0,0,1.98,6.8,.058,6.78,n);
 // The lower robe spreads over the crossed legs. The apron hangs over
 // the plinth and its nested folds meet the two knees.
 cast([[2.038,5.57,3.88],[2.13,5.76,3.99],[2.5,5.8,4.03],
  [3.18,5.69,3.7],[3.67,5.37,3.35],[3.95,4.8,3.03],[4.03,2.8,2.62],[4.05,0,0]],bronze);
 for(const s of sides){
  const rows=[];
  for(let i=0;i<=(low?10:22);i++){
   const f=i/(low?10:22),y=2.04+1.96*f,v=Math.sqrt(1-Math.pow(f*1.23-.23,2));
   rows.push([y,1.99*v,2.07*v,1.63+.4*f,s*(3.76-.21*f)]);
  }
  cast(rows,bronze,(x,y,v,a)=>{
   const t=6*(y-2.15)-s*x*2.1+2.2*v;
   const wave=Math.sin(t)*Math.sin((y-2.04)*1.54);
   return [.09*wave,1+.42*wave];
  });
  oval(light,s*3.05,3.88,2.06,1.08,.26,.59).rotation.z=.06*s;
  if(!low)for(let i=0;i<5;i++)oval(light,s*(3.18+.163*i),4.01-i*.016,2.43,.122,.118,.26);
  for(let i=0;i<(low?2:4);i++){
   const u=i*.235;
   cord(i%2?0x4e8070:light,.089,[[s*(4.16+u),3.79-u*.38,2.76],
    [s*(4.36+u),3.51-u*.25,3.22-.49*u],[s*(4.14+u),3.11-u*.38,3.63-.27*u],
    [s*(3.37+u),2.82-u*.6,3.88],[s*2.26,2.82-u*.76,3.95]]);
  }
 }
 cast([[1.94,2.17,.21,4.05],[2.05,2.26,.26,4.08],[2.61,2.31,.31,4.02],
  [3.3,2.38,.4,3.68],[3.74,2.33,.52,3.18],[3.97,2.12,.58,2.68],[4.12,.01,.01,2.08]],bronze);
 for(let i=0;i<(low?3:6);i++){
  const y=2.1+.218*i,z=4.395-.051*i;
  cord(i%2?bronze:light,.082,[[-2.04,y+.45,z-.28],[-1.32,y+.14,z-.132],[0,y,z],[1.32,y+.14,z-.132],[2.04,y+.45,z-.28]]);
 }
 // Torso, broad shoulders and the folded outer garment.
 const torso=[[3.36,3.5,2.34],[4.15,3.57,2.13],[5.1,3.56,2.09],[6.18,3.49,2.03],
  [7.48,3.44,2],[8.22,3.35,1.85],[8.66,3.12,1.72],[9,2.8,1.55],
  [9.26,2.21,1.35],[9.55,1.18,1.01],[9.6,.01,.01]];
 cast(torso,bronze,(x,y,v,a)=>{
  const folds=Math.sin(25*a+.3*y)*Math.min(1,Math.max(0,Math.abs(x)-1.25));
  return [.095*folds,1+.34*folds];
 },low?52:96);
 cast([[5.5,1.41,.56,1.61],[6.62,1.47,.58,1.59],[7.63,1.45,.65,1.54],
  [8.21,1.4,.58,1.43],[9.02,1.16,.56,1.02],[9.4,.85,.34,.81]],0x6d9880,(x,y)=>[
  -.06*Math.exp(-12*x*x),1-.17*Math.exp(-8*x*x)]);
 for(const s of sides){
  const at=x=>s*x;
  const sleeve=[[3.78,.53,.62,1.11,at(3.08)],[4.16,.86,1.09,1.04,at(2.98)],
   [4.55,1,1.5,.6,at(2.86)],[5.05,1.08,1.56,.41,at(2.79)],
   [6.15,1.02,1.47,.22,at(2.78)],[7.65,.97,1.28,.12,at(2.72)],
   [8.33,.87,1.07,.12,at(2.57)],[8.84,.64,.82,.09,at(2.32)],[9.17,0,0,0,at(2)]];
  cast(sleeve,bronze,(x,y,v,a)=>{
   const k=Math.sin(9*a+.47*y*s);
   return [.068*k,1+.37*k];
  },low?24:48);
  // Deep return folds from the elbow to the cuff.
  oval(bronze,at(2.28),4.27,2.11,1.4,.56,.83).rotation.z=.13*s;
  for(let i=0;i<(low?2:4);i++){
   const u=i*.24;
   cord(i%2?bronze:light,.112,[[at(3.58),6.35-u,1.04],[at(3.29),5.07-u*.3,1.6],
    [at(2.74+u*.36),4.74-u*.35,2.38],[at(2.1+u),4.73-u*.37,2.77],[at(1.72+u),4.29-u*.35,2.97]]);
  }
  oval(bronze,at(1.62),4.26,2.7,.44,.42,.57);
  // Meditation mudra. Thumbs touch above the two loops.
  oval(0x669383,at(.92),4.17,2.78,.85,.35,.48);
  for(let i=0;i<3;i++)oval(0x679282,at(.36),3.963+.103*i,3.02+.076*i,.38,.075,.11);
  cord(light,.114,[[at(.88),4.32,3.08],[at(.51),4.51,3.16],[at(.09),4.535,3.22],[0,4.49,3.23]]);
  cord(bronze,.085,[[at(.65),4.18,3.12],[at(.51),4.09,3.26],[at(.18),4.13,3.29],[at(.14),4.43,3.22]]);
 }
 for(let i=0;i<(low?4:7);i++){
  const u=i/(low?3:6),r=1+u*.93,b=5.73-u*1.08;
  const side=s=>[[s*r,9.37-.2*u,1.01],[s*(r+.13),8.2,1.8-.16*u],
    [s*(r+.17),6.65-u*.49,1.97-.12*u],[s*r*.84,b+.31,2.19],[s*r*.51,b+.05,2.32]];
  cord(i%2?0x456f64:0x709681,.108,[...side(-1),[0,b,2.35],...side(1).reverse()]);
 }
 // Neck rings.
 cast([[9.23,1.07,1,0],[9.5,1.02,1.04,.11],[9.9,.98,1.01,.21],[10.53,1.12,1.04,.31]],bronze);
 for(let i=0;i<3;i++)oval(i===1?shadow:bronze,0,9.58+i*.19,.17,1,.136,1.092);
 // The chin projects slightly forward of the brow. Sculpt the sockets,
 // cheekbones and bridge of the nose directly in the facial surface.
 const headStart=g.children.length;
 const face=[[9.86,.12,.27,.75],[9.92,.58,.73,.64],[10.09,.9,1.03,.56],
  [10.39,1.14,1.18,.5],[10.73,1.26,1.26,.43],[11.17,1.34,1.32,.36],
  [11.71,1.36,1.36,.27],[12.16,1.32,1.34,.21],[12.47,1.21,1.28,.17],[12.79,.87,1,.14],[13,.01,.01,.12]];
 const skin=[];
 for(let j=1;j<face.length;j++){
  const m=low?2:5;
  for(let k=0;k<m;k++)skin.push(face[j-1].map((v,i)=>v+(face[j][i]-v)*k/m));
 }
 skin.push(face.at(-1));
 const hill=(x,y)=>Math.exp(-x*x-y*y);
 cast(skin,0x699588,(x,y,v)=>{
  if(v<0)return [0,.84];
  const t=Math.abs(x),eye=hill((t-.59)/.4,(y-11.54)/.205),lip=hill(x/.47,(y-10.56)/.25);
  const ridge=hill(x/.16,(y-11.31)/.59),brow=hill((t-.61)/.58,(y-11.87)/.19);
  return [.11*brow-.084*eye+.211*ridge+.075*lip+.055*hill((t-.76)/.44,(y-11)/.33),
   1-.53*eye+.18*brow-.19*lip+.14*ridge];
 },low?32:64);
 for(const s of sides){
  oval(bronze,s*1.293,11.04,.14,.247,.953,.29).rotation.z=-s*.067;
  oval(shadow,s*1.397,11.2,.356,.106,.57,.064);
  oval(0x263f39,s*1.306,10.32,.393,.068,.145,.038);
  cord(0x90aa92,.041,[[s*1.47,11.73,.29],[s*1.525,11.44,.32],[s*1.44,10.49,.378],[s*1.305,10.135,.336],[s*1.219,10.37,.31]]);
  const lid=[[.15,11.515,1.673],[.38,11.558,1.575],[.741,11.614,1.398],[1.094,11.625,1.077]];
  const arc=(dy,dz)=>lid.map(([x,y,z],i)=>[x*s,y+dy*(i===0||i===3?.33:1),z+dz]);
  cord(0x18322e,.041,arc(0,.027));
  cord(0x83aa98,.053,arc(.083,.032));
  cord(0x385c50,.037,[[s*.135,11.84,1.79],[s*.45,11.985,1.608],[s*.78,11.974,1.41],[s*1.125,11.855,1.023]]);
  oval(bronze,s*.178,10.93,1.787,.159,.1,.144);
  oval(deep,s*.148,10.876,1.903,.07,.025,.033);
 }
 oval(0x709888,0,11.28,1.745,.145,.435,.162).rotation.x=-.235;
 oval(0x759b8a,0,10.994,1.892,.191,.141,.177);
 oval(0xb0b7a0,0,12.155,1.674,.09,.09,.063);
 oval(bronze,0,10.436,1.749,.32,.093,.091);
 for(const s of sides)oval(0x486f63,.154*s,10.586,1.764,.22,.069,.072).rotation.z=-.16*s;
 cord(0x182f2c,.029,[[-.41,10.545,1.696],[-.2,10.523,1.819],[0,10.512,1.848],[.2,10.523,1.819],[.41,10.545,1.696]]);
 // Raised curls continue around the back of the head.
 oval(0x27483f,0,12.085,.165,1.386,.946,1.393).rotation.x=.23;
 const rows=low?6:9;
 for(let i=0;i<rows;i++){
  const f=i/rows,r=1.374*Math.cos(f*pi/2),count=Math.max(6,Math.round(tau*r/(low?.35:.235)));
  for(let j=0;j<count;j++){
   const a=tau*(j+i*.5)/count,v=Math.cos(a),b=Math.sin(f*pi/2);
   const y=12.29+.958*b+(.18*v-.24*(1-v))*(1-b);
   const size=low?.184:.129;
   shape(g,curls[+low],(i+j)%3?0x416b5f:0x35564c,r*Math.sin(a),y,.194+r*v,size,.117,size);
  }
 }
 oval(0x4c7464,0,13.198,.194,low?.42:.29,.152,low?.42:.29);
 // The Amida looks down towards the person standing in front.
 const tilt=new T.Quaternion().setFromAxisAngle(vec(1,0,0),.31);
 const pivot=vec(0,11.51,.3),centre=vec(0,11.49,.526);
 for(const part of g.children.slice(headStart)){
  part.position.sub(pivot).applyQuaternion(tilt).add(centre);
  part.quaternion.premultiply(tilt);
 }

 // Incense burner on the axis of the forecourt, in front of the steps.
 const z=9.76,iron=0x504031,edge=0x967a51;
 bands(g,0,z,[[0,.736],[.18,.75,0x877c6b],[.25,.688,edge],[.41,.49,iron],[.52,.66,edge],
  [.61,.77,iron],[.85,.88,iron],[1.38,.9,iron],[1.66,.82,iron],[1.85,.676,iron],
  [1.898,.73,edge],[1.96,.71,iron],[2.08,.47,iron],[2.15,.23,edge],[2.27,.061,iron]],low?14:28);
 for(let i=0;i<(low?10:20);i++){
  const a=tau*i/(low?10:20);
  oval(0x241e17,.713*Math.sin(a),1.8,z+.713*Math.cos(a),.05,.034,.05);
 }
 for(const s of sides){
  const a=s*.429;
  const panel=(c,r,w,h)=>box(g,c,r*Math.sin(a),1.214,z+r*Math.cos(a),w,h,.048,0,a);
  panel(edge,.852,.689,.842);panel(iron,.883,.613,.754);
  const x=.931*Math.sin(a),d=z+.931*Math.cos(a);
  oval(edge,x,1.39,d,.086,.091,.074);
  oval(0x79603c,x,1.18,d,.12,.163,.093);
  oval(edge,x,1.04,d,.185,.08,.115);
 }
 // A shallow terrace keeps changing terrain tiles out of the courtyard.
 box(g,0x8c8676,0,-1.06,3.6,28,2.09,28);
 if(!low)for(let i=-9;i<=9;i++)for(let j=0;j<9;j++){
  const x=i*1.43,z=4.9+j*1.425;
  if(x*x+z*z<40)continue;
  box(g,[0xb7b6aa,0xbdbbad,0xb3b2a7][(i*7+j*5+90)%3],x,-.02,z,1.412,.038,1.407);
 }
 function tree(x,z,h,k){
  const start=g.children.length;
  parkTree(g,x,z,h,k);
  for(const part of g.children.slice(start+1)){
   part.scale.multiplyScalar(.61);
   part.position.y-=.65;
  }
 }
 for(const s of sides){
  for(let j=0;j<7;j++)tree(s*(13.8+Math.cos(j)*.92),-13+3.45*j,4.8+1.08*Math.sin(j*3.4+s),9+j+(s===1?7:0));
  box(g,0x887562,s*13.4,1.2,-.1,10,2.6,4);
  for(const k of sides)box(g,0x44505a,s*13.4,2.82,-.1+1.36*k,10.6,.21,3.02,0,0,.31*k);
  for(let k=0;k<5;k++)box(g,0x403934,s*(9+k*2),1.27,2,.17,2.7,.19);
 }
 for(let i=0;i<6;i++)tree(-11+i*4.5,-13.6,5.4+Math.sin(i*9),i+1);
}
