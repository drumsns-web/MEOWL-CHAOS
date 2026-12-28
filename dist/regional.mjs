// Original, local metre-scale meshes. Reuse the same surfaces for the
// light renderer, the WebGL batch and the landing/obstacle height index.
import * as T from './vendor/three.module.min.js';
import {box,shape} from './village.mjs';
import {line,barrel,vec,turn,bands} from './tokyo.mjs';

const sides=[-1,1],pi=Math.PI,Tau=2*pi;
const trim=0xdcd9c5,glass=0x354853,black=0x282832,slate=0x454b53,
 wood=0x644735,beam=0x49322a,gild=0xc49949,red=0x954031;
const rod=(g,c,x,y,z,X,Y,Z,w,d=w)=>line(g,c,vec(x,y,z),vec(X,Y,Z),w,d);
function panel(g,c,points){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 geo.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);
 geo.computeVertexNormals();shape(g,geo,c,0,0,0,1,1,1);
}
function gable(g,x,y,z,w,d,h,wall,cap,t=.32){
 const r=w/2,l=d/2;
 for(const s of sides){
  panel(g,wall,[[x-r,y,z+s*l],[x+r,y,z+s*l],[x,y+h,z+s*l]]);
  rod(g,cap,x,y+h,z,x+s*r,y,z,t,d+.44);
 }
 box(g,cap,x,y+h,z,t*1.5,t,d+.64);
}
function dial(g,y,z,r){
 for(const [c,k] of [[black,1.07],[0xeee6d3,1]]){
  barrel(g,c,0,z+(1.07-k)*r,y-.05,r*k,.1,r*k,32).rotation.x=pi/2;
 }
 for(let i=0;i<12;i++){
  const a=i*pi/6;
  box(g,black,r*.84*Math.sin(a),y+r*.84*Math.cos(a),z+r*.15,.055*r,.2*r,.08,-a);
 }
 for(const [x,v] of [[-.48,.29],[.58,.46]])
  rod(g,black,0,y,z+r*.19,x*r,y+v*r,z+r*.19,.088*r);
}
function clockHall(g,low){
 const white=0xd5ded4,rust=0x913532;
 box(g,white,0,4.1,-1,15,8.2,27);
 gable(g,0,8.2,-1,16.4,28,4.65,white,rust);
 for(const s of sides){
  for(let i=-3;i<=3;i++){
   const z=i*3.56-1;
   for(const [y,h] of [[2,2.3],[6.1,2.96]]){
    box(g,glass,s*7.52,y,z,.15,h,1.51);
    box(g,trim,s*7.62,y,z,.13,.12,1.56);
    if(!low)box(g,white,s*7.62,y,z,.1,h,.095);
   }
  }
  for(const y of [2,6.1])for(const x of [3.8,6]){
   box(g,glass,s*x,y,12.58,1.25,2.34,.16);
   box(g,white,s*x,y,12.68,.11,2.4,.1);
  }
  box(g,white,0,4,s*13.5-1,15.3,.3,.55);
  box(g,rust,s*7.8,8.19,-1,.77,.27,28.15);
 }
 const start=g.children.length;
 box(g,white,0,8,0,5.1,16,5.1);
 for(let i=0;i<4;i++){
  const a=g.children.length;
  dial(g,14.05,2.61,1.86);
  for(const s of sides)box(g,trim,s*2.39,13.26,2.6,.33,5.6,.26);
  turn(g,i*pi/2,a);
 }
 for(const y of [11.66,16.15])box(g,trim,0,y,0,5.81,.43,5.81);
 barrel(g,rust,0,0,16.34,4.4,3.42,.18,4).rotation.y=pi/4;
 for(const p of g.children.slice(start))p.position.z+=9.7;
 box(g,white,0,4.76,13.3,5.36,9.52,3.7);
 gable(g,0,9.5,13.3,6.8,4.2,2.2,white,rust);
 box(g,wood,0,2,15.27,2.82,4,.24);
 box(g,glass,0,7.27,15.23,2.95,2.78,.2);
 for(const x of [-.97,0,.97])box(g,white,x,7.27,15.38,.13,2.84,.12);
 gable(g,0,4.34,15.44,4.78,3,1.57,trim,rust);
 for(const s of sides)box(g,white,1.92*s,2.14,16.65,.32,4.28,.32);
 for(let i=0;i<3;i++)box(g,0x8f908a,0,.17+i*.25,16.84-i*.37,5,.38,2);
 for(let i=0;i<10;i++){
  const p=j=>{const r=j%2 ? .29 : .72;return [r*Math.sin(j*pi/5),10.33+r*Math.cos(j*pi/5),15.47]};
  panel(g,rust,[[0,10.33,15.47],p(i),p(i+1)]);
 }
}
function spiralHall(g,low){
 const side=(i,r,y)=>[r*Math.sin((i+.5)*pi/3),y,r*Math.cos((i+.5)*pi/3)];
 barrel(g,wood,0,0,0,4.04,13.1,4.04,6).rotation.y=pi/6;
 for(let k=0;k<6;k++)rod(g,beam,...side(k,4.18,0),...side(k,4.18,13.2),.42);
 // Inclined hexagonal skirts follow the rising outer gallery.
 for(let k=0;k<12;k++){
  const a=k*.76+2.45,b=a+.76;
  const p=side(k,5.17,a),q=side(k+1,5.17,b);
  panel(g,slate,[p,q,side(k+1,3.9,b+.92),side(k,3.9,a+.92)]);
  rod(g,beam,...p,...q,.34);
  for(const v of [.44,2.47])rod(g,beam,...side(k,4.26,a+v),...side(k+1,4.26,b+v),.21);
  const count=low?3:7;
  for(let i=1;i<count;i++){
   const u=i/count,A=side(k,4.23,0),B=side(k+1,4.23,0);
   box(g,0xa5845c,A[0]*(1-u)+B[0]*u,a+.76*u+1.54,A[2]*(1-u)+B[2]*u,.18,1.89,.18);
  }
 }
 for(const [b,h,y,t] of [[5.67,.4,12.92,5.52],[5.58,1,13.31,3.32],[3.32,1.92,14.31,.29]])
  barrel(g,slate,0,0,y,b,h,t,6).rotation.y=pi/6;
 barrel(g,black,0,0,16.23,.41,.67,.13,8);
 box(g,black,0,1.55,3.61,2.2,3.09,.32);
 for(const s of sides)box(g,beam,1.5*s,1.85,5.2,.38,3.7,.38);
 gable(g,0,3.7,4.62,4.7,3,1.48,wood,slate);
}
function bellTower(g,low){
 for(const s of sides)for(const v of sides){
  rod(g,wood,s*2.02,0,v*2.48,s*1.67,13.98,v*2.19,.55);
  rod(g,beam,s*1.86,6.1,v*2.45,-s*1.8,10.12,v*2.21,.27);
 }
 for(const y of [5.3,10.2,13.9]){
  box(g,beam,0,y,0,4.9,.48,5.78);
  for(const t of sides)box(g,wood,0,y-.48,t*2.31,5.32,.33,.46);
 }
 for(const s of sides){
  box(g,wood,0,7,s*2.5,4.62,3.26,.19);
  for(let i=-3;i<=3;i++)box(g,beam,i*.64,7,s*2.63,.1,3.25,.11);
  box(g,wood,s*2.32,8,0,.27,4.1,4.96);
  for(const y of [10.54,11.18])box(g,wood,0,y,s*2.81,5,.14,.18);
  for(let i=-3;i<=3;i++)box(g,wood,i*.73,10.87,s*2.82,.13,.95,.13);
 }
 bands(g,0,0,[[11.53,1.14],[11.78,.99,0x496158],[13.15,.86,0x48554e],[13.58,.25,black],[13.83,.15,black]],low?10:18);
 gable(g,0,14.17,0,6.74,6.77,2.1,wood,slate);
}
function drumGate(g,low){
 const c=0x81422e,c2=0xa05d40;
 for(const s of sides){
  const count=low?16:24;
  for(let i=0;i<count;i++){
   const a=i*Tau/count,b=a+s*2.04;
   rod(g,i%2?c:c2,s*8.3+Math.cos(a)*3,0,Math.sin(a)*3,s*9.35+Math.cos(b)*5.96,13.6+.0081*(s*9.35+Math.cos(b)*5.96)**2,Math.sin(b)*6,.58);
  }
  barrel(g,beam,s*8.3,0,0,3.35,.41,3.39,16);
 }
 const h=x=>13.42+.0081*x*x;
 for(let i=-17;i<17;i++){
  const x=i+.5;
  box(g,c2,x,h(x),0,1.07,.74,14.6,.0162*x);
  if(!low||i%2===0)box(g,beam,x,h(x)-.46,0,.23,.31,14.76,.0162*x);
  if(!low||i%2===0)box(g,beam,x,h(x)+.52,0,.2,.44,14.62,.0162*x);
 }
 for(const z of [-7,-4,-2,0,2,4,7])for(let j=-4;j<4;j++){
  const x=j*4.25;
  rod(g,c,x,h(x)+.69,z,x+4.25,h(x+4.25)+.69,z,.37);
  rod(g,beam,x,h(x)-.58,z,x+4.25,h(x+4.25)-.58,z,.35);
 }
 // A gridded atrium, separate from the wooden gate.
 for(let k=-6;k<=6;k++){
  const x=k*7.7,y=27.1-x*x*.0052;
  box(g,0x78929b,x,y,-34,7.86,.39,28,-x*.0104);
  box(g,0xb3bdba,x,y+.22,-34,.29,.66,28);
  for(const z of [-20,-27,-34,-41,-48])
   box(g,0xb3bdba,x,y+.3,z,7.83,.39,.28,-x*.0104);
 }
 for(const s of sides)for(const z of [-20,-46]){
  rod(g,trim,s*43,0,z,s*46,16,z,1.2);
  rod(g,trim,s*43,0,z,s*31,22,z,1.07);
  rod(g,trim,s*43,0,z,s*39,19,z,.93);
 }
 turn(g,2.06);
}
function farmhouse(g,low){
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
  const x=i*27,z=j*37+(i%2)*7,big=!i&&!j;
  const r=big?7:6,h=big?11.5:10.35,l=big?12:10;
  const roof=(i+j)%2===0?0x74614b:0x645644;
  box(g,wood,x,2,z,r*1.86,4,l*2+2.26);
  gable(g,x,4,z,r*2.23,l*2+2.26,h,0x8b6947,roof,1.27);
  for(const s of sides){
   box(g,glass,x+s*r*.94,2.23,z,.12,1.94,l*1.91);
   for(let u=-4;u<=4;u++)box(g,beam,x+s*r*.96,2.24,z+u*l*.23,.22,3.57,.19);
   const Z=z+s*(l+1.18);
   for(let n=-2;n<=2;n++)box(g,beam,x+n*r*.37,2.02,Z+s*.21,.16,4,.18);
   for(let k=0;k<3;k++){
    const y=2.4+k*3.61,w=r*(1.68-.53*k);
    box(g,glass,x,y,Z,w,1.72,.25);
    box(g,beam,x,y+1.02,Z,w+.5,.27,.41);
    for(let n=-1;n<=1;n++)box(g,wood,x+.27*w*n,y,Z+s*.16,.15,2.05,.14);
   }
   if(!low)for(let k=-3;k<=3;k++){
    const X=x+s*.57;
    rod(g,0x8a765b,X,4+h+.38,z+k*l*.29,X+s*r*1.12,4.44,z+k*l*.29,.16);
   }
  }
 }
}
function station(g,low){
 const stone=0xb7ac96,cap=0x55665d;
 box(g,stone,0,5.71,0,22,11.42,15);
 for(const s of sides){
  box(g,stone,s*8.75,5.69,7.36,4.77,11.38,2.64);
  box(g,stone,s*18,3.12,0,14,6.26,13);
  box(g,cap,s*18,6.53,0,14.5,.48,14);
  box(g,cap,s*18,4.6,7.66,14.43,.28,3.91,0,0,.16);
  for(let i=0;i<5;i++){
   const x=s*(12.5+i*2.69);
   box(g,glass,x,2.55,6.53,1.52,3.29,.27);
   box(g,trim,x+.96,2.56,9.25,.22,4.78,.26);
   box(g,glass,x,5.71,6.54,1.92,.78,.2);
  }
  for(const x of [6.82,10.62])box(g,trim,s*x,5.5,8.77,.68,10.8,.76);
  for(const y of [2.92,8.13])box(g,glass,s*8.71,y,8.76,1.96,3.02,.27);
  for(const y of [1,5.25,10.73,11.6])box(g,trim,s*8.73,y,8.62,5.57,.39,1.02);
 }
 for(let i=-2;i<=2;i++)for(const y of [2.7,7.75]){
  box(g,glass,i*2.43,y,7.56,1.74,3.65,.32);
  if(!low)box(g,trim,i*2.43,y+.58,7.79,1.78,.19,.2);
 }
 box(g,trim,0,10.83,7.64,13.68,.96,1.26);
 box(g,cap,0,5.15,8.89,12.89,.45,3.82);
 for(const x of [-5.58,5.58])box(g,black,x,2.4,10.33,.21,4.8,.21);
 for(const s of sides){
  panel(g,cap,[[-11.7,11.54,8.66*s],[11.7,11.54,8.66*s],[9.31,17.53,5.15*s],[-9.31,17.53,5.15*s]]);
  panel(g,cap,[[11.7*s,11.54,8.66],[11.7*s,11.54,-8.66],[9.31*s,17.53,-5.15],[9.31*s,17.53,5.15]]);
  for(const t of sides)rod(g,black,11.7*s,11.54,8.66*t,9.31*s,17.53,5.15*t,.32);
  for(let i=-6;i<=6;i++)box(g,black,i*1.5,17.96,5*s,.095,Math.abs(i)===6?3.6:.97,.1);
  box(g,black,0,18.38,5*s,18,.1,.11);
 }
 box(g,cap,0,17.56,0,18.76,.32,10.36);
 gable(g,0,11.15,7.31,11.98,2.22,3.52,stone,trim,.46);
 dial(g,12.13,8.58,1.55);
}
function beacon(g,n,h,low){
 const chalk=0xe0e4dc,rail=n===12?0xdedfd8:0x56636a,base=n===30?4.3:n===47?3.72:3.47;
 const count=low?12:20;
 bands(g,0,0,[[0,base+.52],[1.1,base+.52,chalk],[1.32,base,chalk],[h-7,2.59,chalk],
  [h-6.1,3.84,chalk],[h-5.75,3.84,rail],[h-5.74,2.18,chalk],[h-5.01,2.18,chalk],
  [h-2.38,2.04,glass],[h-2.28,2.3,rail],[h-.88,.91,chalk],[h-.75,.25,chalk],[h,.09,rail]],count);
 for(let i=0;i<count;i++){
  const p=(k,y,r)=>[r*Math.sin(k*Tau/count),h-y,r*Math.cos(k*Tau/count)];
  rod(g,rail,...p(i,5.79,3.69),...p(i,4.57,3.69),.105);
  for(const y of [4.57,5.14])rod(g,rail,...p(i,y,3.69),...p(i+1,y,3.69),.094);
  if(i%2===0)rod(g,chalk,...p(i,5,2.18),...p(i,2.36,2.06),.17);
 }
 for(let y=5;y<h-8;y+=4){
  box(g,glass,0,y,base-(base-2.59)*(y-1.32)/(h-8.32),.58,1.15,.32);
 }
 const x=n===47?-5:7.8,w=n===47?6.4:12;
 box(g,chalk,x,2.19,0,w,4.38,7.7);
 box(g,n===30?rail:0xb6bebd,x,4.43,0,w+.49,.36,8.12);
 for(const s of sides)box(g,glass,x+s*w*.28,2.21,3.91,1.25,1.91,.16);
 box(g,rail,x,1.54,3.97,1.51,3.08,.2);
 if(n===30)for(let y=2;y<h-7;y+=1.26)barrel(g,0xb7bdb8,0,0,y,base+.056-(base-2.59)*(y-1.32)/(h-8.32),.08,undefined,16);
}
function cathedral(g,low){
 const chalk=0xe4e1cf,stone=0xbcb3a3;
 const lancet=(x,y,z,r,h,c)=>{
  box(g,c,x,y+h*.5,z,r*2,h,.21);
  panel(g,c,[[x-r,y+h,z+.1],[x+r,y+h,z+.1],[x,y+h+r*1.58,z+.1]]);
  for(const s of sides)rod(g,stone,x+s*r,y+h,z+.17,x,y+h+r*1.58,z+.17,.2);
  box(g,stone,x,y+h*.55,z+.17,.11,h*1.1,.23);
 };
 box(g,chalk,0,5.3,-2,15.8,10.6,28);
 gable(g,0,10.6,-2,16.25,28.2,5.16,chalk,slate);
 box(g,chalk,0,8.63,12.68,5.84,17.26,5.41);
 lancet(0,1,15.52,1.77,3.38,wood);
 lancet(0,7.54,15.52,1.36,3.72,0x3c6677);
 for(const x of [-.91,0,.91])lancet(x,14.47,15.52,.34,1.57,glass);
 for(const y of [6.98,13.91,17.24])box(g,stone,0,y,12.74,6.28,.29,5.91);
 for(const s of sides){
  for(const x of [3.34,7.5])box(g,stone,s*x,5.54,12.3,.64,11.08,.88);
  lancet(5.38*s,1,12.18,1.18,2.92,wood);
  lancet(5.38*s,6.15,12.18,1.08,2.96,0x436377);
  barrel(g,slate,7.49*s,11.7,10.58,1.12,4.3,.07,4).rotation.y=pi/4;
  for(let j=-3;j<=3;j++){
   const z=j*3.71-2;
   box(g,stone,s*8,5,z-1.64,.88,10,.61);
   box(g,glass,s*7.97,5.47,z,.18,5.65,1.52);
   if(!low)box(g,chalk,s*8.07,5.37,z,.13,5.7,.11);
  }
 }
 barrel(g,slate,0,12.68,17.38,3.48,8.04,.12,8).rotation.y=pi/8;
 box(g,beam,0,25.92,12.68,.19,2.05,.19);
 box(g,beam,0,26.23,12.68,1.49,.19,.19);
 for(let i=0;i<6;i++)box(g,0x968e82,0,.075*(6-i),16.12+i*.5,16,.15*(6-i),.59);
}
function dome(g,low){
 const brick=0x976d59,wall=0x92867b;
 // The walls are pierced. Openings and the roofless centre stay open from above.
 for(const s of sides)for(const z of [-6,6]){
  for(let i=0;i<6;i++){
   const x=s*(4+i*2.34),h=9.63+Math.sin(i*7.6+s)*1.12+(i<3?2.85:0);
   box(g,i%2?wall:brick,x,h/2,z,1.1,h,.81);
   box(g,brick,x,h+.21,z,.71,.41,.63);
   if(i<5)for(let j=0;j<(i<3?4:3);j++)box(g,wall,x+s*1.17,1+j*3.32,z,2.66,1.38,.86);
  }
  box(g,wall,s*15.72,3.64,z*.5,.78,7.28,6.2);
 }
 const pt=(i,y,r=1)=>[Math.sin(i*Tau/16)*5*r,y,2+Math.cos(i*Tau/16)*5.96*r];
 for(let i=0;i<16;i++){
  const h=18.58+Math.sin(i*7)*.53;
  rod(g,i%3?wall:brick,...pt(i,0),...pt(i,h),.83);
  for(let j=0;j<6;j++)rod(g,wall,...pt(i,j*3.44+.91),...pt(i+1,j*3.44+.91),1.49,1.11);
  const steps=low?4:7;
  for(let j=0;j<steps;j++){
   const a=pi*j/(steps*2),b=pi*(j+1)/(steps*2);
   const tip=(i,a)=>pt(i,18.5+7.56*Math.sin(a),Math.cos(a));
   rod(g,black,...tip(i,a),...tip(i,b),.136);
   if(j%2===0)rod(g,black,...tip(i,a),...tip(i+1,a),.12);
  }
 }
 for(let i=0;i<23;i++){
  const x=13*Math.sin(43*i),z=-10+Math.cos(27*i)*2;
  box(g,i%2?brick:wall,x,.36,z,1.37,.77,.71,i*.31,i);
 }
}
function dogo(g,low,roof){
 const plaster=0xd9d2bb;
 for(const [x,z,w,d,h] of [[0,0,22,17,12.52],[-15,-4,11,21,7.9],[14,2,10,20,8.9],[0,11,12,8,7.7]]){
  const count=x||z?2:3,step=h/count;
  box(g,plaster,x,h/2,z,w,h,d);
  for(let j=0;j<count;j++){
   const y=j*step;
   box(g,beam,x,y+.4,z,w+.23,.76,d+.37);
   for(const s of sides){
    const Z=z+s*(d*.5+.12);
    box(g,glass,x,y+.53*step,Z,w*.91,step*.68,.21);
    for(let k=-4;k<=4;k++)box(g,wood,x+k*w*.113,y+.5*step,Z+s*.15,.25,step,.38);
    box(g,wood,x+s*(w*.5+.1),y+.5*step,z,.19,step*.57,d*.92);
    if(j){
     box(g,beam,x,y+1.46,Z+s*.74,w+.33,.25,.24);
     for(let k=-7;k<=7;k++)box(g,wood,x+k*w*.068,y+.76,Z+s*.74,.14,1.45,.16);
    }
   }
   if(j<count-1)box(g,slate,x,y+step,z,w+2,.46,d+2.4);
  }
  roof(g,x,h,z,w+2.6,d+2.61,x||z?2.75:3.09,slate,.5);
 }
 gable(g,0,7.89,13,11.36,4.7,3.96,plaster,slate);
 for(let k=-4;k<=4;k++){
  const rise=3.48-.66*Math.abs(k);
  box(g,wood,k,7.9+rise*.5,15.45,.14,rise,.22);
 }
 const curve=x=>4.16+1.62*Math.exp(-.34*x*x);
 for(let i=-6;i<6;i++){
  const x=i*.66,X=x+.66;
  rod(g,slate,x,curve(x),16.86,X,curve(X),16.86,.34,3.61);
  rod(g,wood,x,curve(x),18.69,X,curve(X),18.69,.39);
 }
 for(const s of sides)box(g,wood,s*3.33,2.01,17.64,.34,4.03,.34);
 box(g,beam,0,2.45,15.36,5,4.9,.39);
 for(const s of sides)box(g,0x4a5365,s*1.16,3.42,15.91,2.24,2.43,.18);
 box(g,0xb33221,0,16.81,0,4.49,3,4.49);
 for(const s of sides)for(let i=-2;i<=2;i++){
  box(g,beam,i*1.06,16.86,s*2.26,.17,3.05,.21);
  box(g,beam,s*2.26,16.86,i*1.06,.21,3.05,.17);
 }
 roof(g,0,18.29,0,6.94,6.94,1.34,slate,.12);
 rod(g,trim,0,19.85,0,0,20.48,0,.21);
 rod(g,trim,0,20.44,.45,0,20.64,-.56,.46);
 rod(g,trim,0,20.61,-.45,0,21.36,-.61,.19);
 rod(g,gild,0,21.35,-.56,0,21.34,-1.08,.12);
}
export function yomeimon(g,low,roof){
 const z=40;
 for(const s of sides)for(const t of sides){
  const x=s*3.72,Z=z+2.38*t;
  for(const p of [x,x+s*1.27]){
   barrel(g,trim,p,Z,.24,.38,5.86,.38,low?8:12);
   for(const y of [.23,1.05,5.1,5.76])barrel(g,gild,p,Z,y,.46,.28,.46,8);
  }
  box(g,red,x,3.22,z+t*1.91,2.35,5.69,.54);
  box(g,beam,x,2.71,z+t*2.22,1.35,3.91,.16);
 }
 for(const [y,w,d,c] of [[5.74,11.13,6.25,black],[6.13,12,7.27,gild],[6.55,12.8,7.8,trim],[7.03,13.42,8.46,black],[7.38,13.86,8.86,gild]]){
  box(g,c,0,y,z,w,.42,d);
 }
 box(g,black,0,8.69,z,10.8,2.61,6.19);
 for(const s of sides){
  for(let i=-6;i<=6;i++){
   const x=i*.91;
   box(g,i%2?gild:trim,x,6.86,z+s*4.23,.42,.88,.69);
   box(g,gild,x,9.01,z+s*3.21,.27,2.11,.42);
   box(g,red,x,8.01,z+s*4.26,.13,1.14,.21);
  }
  box(g,red,0,8.51,z+s*4.27,13.29,.18,.21);
 }
 roof(g,0,10.28,z,15.38,9.61,3.39,black,.51);
 // The gold cornice and green brackets frame the upper balcony.
 for(const s of sides){
  box(g,0x376154,0,9.92,z+s*3.36,11.97,.23,.41);
  box(g,gild,0,7.69,z+s*4.47,13.96,.16,.26);
  for(let i=-5;i<=5;i++){
   const x=i*.886;
   box(g,trim,x,9.62,z+s*3.59,.62,.23,.6);
   box(g,gild,x,9.34,z+s*3.54,.35,.31,.49);
   box(g,0x376154,x,6.32,z+s*3.73,.69,.24,.53);
   if(!low)box(g,red,x,6.36,z+s*4,.31,.18,.12);
  }
 }
 const count=low?10:20,top=x=>11.03+2.11*Math.exp(-.39*x*x);
 for(let j=0;j<count;j++){
  const x=8*j/count-4,X=x+8/count;
  rod(g,black,x,top(x),z+4.1,X,top(X),z+4.1,.45,3.42);
  rod(g,gild,x,top(x),z+5.81,X,top(X),z+5.81,.29);
 }
 box(g,gild,0,10.83,z+5.43,1.46,2.62,.51);
 box(g,black,0,10.86,z+5.73,1.21,2.33,.13);
 for(let i=-1;i<=1;i++)box(g,gild,0,10.85+.68*i,z+5.82,.49,.39,.1);
}
export function kagura(g,low){
 const x=-43,z=12;
 box(g,wood,x,4.61,z,22,9.22,17);
 gable(g,x,9.23,z+2.1,27,24.7,8.27,0x76634e,0x47534a,1);
 for(const s of sides){
  rod(g,0xb79e73,x,17.3,z+14.91,x+s*13.42,9.02,z+14.91,.45);
  box(g,wood,x+s*9,4.76,z+13,.97,9.51,1.1);
  for(let k=-3;k<=3;k++)box(g,glass,x+k*2.84,3.44,z+s*8.59,2.49,5.45,.18);
 }
 box(g,beam,x,9,z+13.8,25,.94,1);
 for(let i=-8;i<=8;i++){
  const h=7.42-.63*Math.abs(i);
  box(g,0x525749,x+i,9.32+h/2,z+14.53,.8,h,.13);
  box(g,0xb5935f,x+i+.46,9.32+h/2,z+14.69,.1,h,.17);
 }
 const strand=(t,s)=>vec(x+7*t,6.27+t*t*1.7+.42*Math.cos(t*10+s),z+13.94+.42*Math.sin(t*10+s));
 const up=vec(0,1,0);
 for(let i=0,n=low?16:32;i<n;i++)for(const a of [0,2.094,4.189]){
  const p=strand(i*2/n-1,a),q=strand((i+1)*2/n-1,a),delta=q.clone().sub(p);
  const r=.62-.22*Math.abs(2*(i+.5)/n-1),mid=p.lerp(q,.5);
  const length=delta.length()+.27;
  barrel(g,a?0xb99352:0x947240,mid.x,mid.z,mid.y-length/2,r,length,r,low?6:9)
   .quaternion.setFromUnitVectors(up,delta.normalize());
 }
 for(let j=-1;j<=1;j++){
  const X=x+j*3.1;
  barrel(g,0xb49969,X,z+14,3.63+j*j*.43,1.04,2.43,.53,12);
  barrel(g,0x81603d,X,z+14,4.89+j*j*.43,.81,.2,.81,12);
 }
}
const models={401:clockHall,407:spiralHall,411:bellTower,417:drumGate,421:farmhouse,434:dome,438:dogo,440:station,442:cathedral};
export function regional(g,q,low,roof){
 if([412,430,447].includes(q.id))beacon(g,q.id-400,q.h,low);
 else if(models[q.id])models[q.id](g,low,roof);
 else return false;
 return true;
}
