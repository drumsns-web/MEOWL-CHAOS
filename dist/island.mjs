import * as T from './vendor/three.module.min.js';

import {island} from './physics.mjs';
export {confine} from './physics.mjs';

export function zone({x,z}){
  if(z>island.z)return 'サンセット桟橋';
  if(x< -28)return '虹色の浜辺';
  if(x>29)return '東の空中コース';
  if(x< -17)return 'ビーチコート';
  if(x>17)return 'パラソルビーチ';
  if(z< -12)return '灯台ビーチ';
  if(z>12.5)return 'ヤシの木通り';
  return 'プールサイド';
}
export const courses=[
  [[0,2.28,1.55],[0,2.6,-1],[0,2.28,-3.55]],
  [[-22,2.25,-5],[-22,3.48,0],[-22,5.25,5]],
  [[0,2.35,28],[0,3.1,34],[0,4.5,40]],
  [[32,3.25,14],[32,7.55,0],[32,7.95,-14]],
];
export function buildIsland(api){
  const {world,scenery,mat,M,box,sphere,mesh,cylinder,group,palm,umbrella,
    chair,table,addItem,createNPC,npcs,software,textTexture,obstacles,solids}=api;
  const white=M.rim,red=mat(0xff514c),wood=mat(0xc78351),edge=mat(0xf2b470);
  const beach=group(world);
  const tile=mat(0xfff2d1);
  const seaFoam=new T.MeshBasicMaterial({color:0xb8fff5});
  const {x:X,z:Z,pier}=island;
  for(const s of [-1,1]){
    box(beach,tile,0,-.058,s*(Z+.9),2*X+2,.065,.7,false);
    box(beach,tile,s*(X+.9),-.058,0,.7,.065,2*Z+2,false);
    box(beach,seaFoam,0,-.45,s*(Z+1.52),2*X+3,.05,.68,false);
    box(beach,seaFoam,s*(X+1.5),-.45,0,.73,.05,2*Z+3,false);
  }
  for(const [x,z,s] of [[-28,-17,1.55],[-27,-13,1],[-29,15,1.3],[-19,19,1.1],
     [28,-18,1.6],[26,-15,1.1],[29,12,1.5],[20,18,1.34],[-10,-20,1.2],[15,-20,1.47],
     [-5.8,19,1.22],[5.8,19,1.22]])palm(x,z,s);
  // Planked pier, mooring posts and white rope rails.
  const length=pier-Z+1,planks=Math.round(length/.6),span=(length-1)/6;
  box(beach,wood,0,-.18,Z+length/2,8,.32,length);
  for(let i=0;i<planks;i++)box(beach,i%3?edge:M.trunk,0,-.018,Z+(i+.5)*length/planks,7.97,.07,length/planks-.025,false);
  for(const s of [-1,1]){
    solids.box(s*3.89,Z+length/2,.3,length,1);
    for(let i=0;i<=6;i++){
      const z=Z+.5+i*span;
      cylinder(beach,wood,s*3.89,.16,z,.148,1.68);
      cylinder(beach,white,s*3.89,.92,z,.162,.135);
      if(i<6)box(beach,white,s*3.89,.65,z+span/2,.07,.075,span,false);
    }
  }
  // Volleyball court. The middle gate is high enough to clear the net.
  solids.box(-22,0,9.7,.08,2.315);
  for(const s of [-1,1])solids.post(-22+s*4.85,0,.08,2.66);
  const court=mat(0xffc678);
  box(beach,court,-22,-.038,0,10,.058,16,false);
  for(const s of [-1,1]){
    box(beach,white,-22+4.9*s,.005,0,.095,.035,16,false);
    box(beach,white,-22,.005,s*7.9,9.9,.035,.095,false);
    cylinder(beach,M.blue,-22+4.85*s,1.32,0,.078,2.65);
  }
  for(let i=0;i<=5;i++)box(beach,i===5?white:M.ink,-22,1.2+i*.21,0,9.65,i===5?.12:.022,.027,false);
  for(let i=0;i<22;i++)box(beach,M.ink,-26.65+i*.44,1.72,0,.02,1.02,.018,false);
  // Alternating rows of shade and sun beds face the open sea.
  for(const [i,z] of [-10,0,10].entries()){
    umbrella(24,z,[M.aqua,M.pink,M.yellow][i]);
    for(const side of [-1,1])chair(25.2,z+1.32*side,Math.PI*.5,i===1?M.pink:M.blue);
    table(22,z);addItem('drink',22,z,1.19);
  }
  for(const [x,z] of [[-21,-16],[10,16],[-12,16],[11,-16]]){
    umbrella(x,z,x<0?M.yellow:M.aqua);
    table(x+1.3,z);addItem('drink',x+1.3,z,1.19);
  }
  for(const [x,z] of [[-24,-6],[-20,3],[-22,5.5],[-25,15],[21,-9],[23,13],[1.9,31],[-1.6,42],[-6,-17],[7,16]])addItem('ball',x,z);
  for(const [x,z] of [[-23,-9],[-18,13],[25,-7],[20,14],[-2,36],[4,-17]])addItem('float',x,z);
  for(const [x,z] of [[-22,-3.7],[-22,7],[23,3],[22,13],[2,39],[-8,16],[9,-17]])createNPC(x,z,npcs.length);
  // West beach cabins face the court. East beach is an unobstructed flight lane.
  for(const [i,z] of [-11,-4,3,10].entries()){
    const x=-34,paint=[M.aqua,M.pink,M.yellow,M.blue][i];
    const hut=group(world,x,0,z);
    box(hut,wood,0,.20,0,3.65,.40,4.2);
    box(hut,paint,0,1.49,0,3.2,2.25,3.85);
    box(hut,white,1.62,1.38,0,.08,2.04,1.32);
    box(hut,M.ink,1.68,1.47,0,.08,1.77,1.06);
    for(const side of [-1,1]){
      box(hut,white,1.63,1.37,1.77*side,.13,2.24,.11);
      box(hut,white,1.64,1.65,1.12*side,.11,.82,.64);
      box(hut,M.blue,1.71,1.65,1.12*side,.04,.65,.48);
      const roof=box(hut,i%2?M.roof:M.ink,0,2.99,1.06*side,3.88,.2,2.45);
      roof.rotation.x=side*.39;
    }
    const panel=new T.BufferGeometry();
    panel.setAttribute('position',new T.Float32BufferAttribute([0,2.56,-2.1,0,3.45,0,0,2.56,2.1],3));
    panel.computeVertexNormals();
    const trim=new T.MeshBasicMaterial({color:0xfff5dd,side:T.DoubleSide});
    for(const side of [-1,1])mesh(panel,trim,hut,1.6*side,0,0,1,1,1,false);
    mesh(new T.TorusGeometry(.285,.076,6,16),M.roof,hut,1.68,2.89,0).rotation.y=Math.PI/2;
    solids.box(x,z,3.62,4.2,2.63);
    solids.box(x,z,3.88,4.46,3.55,2.5);
    obstacles.push({object:hut,radius:2.36,roof:3.58});
    box(beach,paint,-30,.01,z,2.2,.03,1.42,false);
    for(const side of [-1,1])box(beach,white,-30+side*.78,.03,z,.14,.018,1.42,false);
    addItem(i%2?'ball':'float',-30,z);
  }
  for(const [x,z,s] of [[-35,18,1.24],[-31,-20,1.38],[35,-21,1.15],
    [35,20,1.32],[27,22,1.16],[-22,23,1.13],[3,-23,1.2]])palm(x,z,s);
  for(const [x,z] of [[-29,-8],[-31,15],[33,-10],[31,16],[10,22]])createNPC(x,z,npcs.length);
  for(const [x,z] of [[32,-18],[34,6],[-8,-22],[-12,22]])addItem('ball',x,z);
  for(const [x,z] of [[-32,18],[19,-22],[18,22]]){
    table(x,z);addItem('drink',x,z,1.19);
    umbrella(x+1.65,z,M.pink);
  }
  // Bordered runway with chevrons marking the start of the high course.
  for(const side of [-1,1]){
    for(let n=0;n<3;n++){
      const arrow=box(beach,n===0?M.aqua:white,32+side*.65,.02,22-n*1.36,1.64,.05,.37,false);
      arrow.rotation.y=-side*.59;
    }
    for(const z of [16,-16]){
      cylinder(beach,white,32+side*2.42,1.43,z,.071,2.86);
      sphere(beach,M.yellow,32+side*2.42,2.92,z,.18);
      solids.post(32+side*2.42,z,.10,3.1);
      for(let i=0;i<3;i++)box(beach,i%2?white:M.aqua,32+side*2.42,2.52-i*.28,z,.91,.28,.07,false);
    }
  }
  // Poles with bunting framing the two new beach entrances.
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-.34,0,0, .34,0,0, 0,-.57,0],3));
  triangle.computeVertexNormals();
  const flags=[0xff5c64,0xffffdd,0xffbf21,0x0fd5cd].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  for(const [x,z,w] of [[0,20,10],[0,-14,19],[-22,11,10],[23,-13,10]]){
    for(const side of [-1,1]){
      cylinder(beach,wood,x+side*w/2,2,z,.066,4);
      solids.post(x+side*w/2,z,.07,4);
    }
    for(let i=0;i<w;i++){
      const dx=i+.5-w/2;
      const h=3.3+.64*(2*dx/w)**2;
      const slope=5.12*dx/(w*w);
      const rope=box(beach,white,x+dx,h,z,1.04,.032,.032,false);
      rope.rotation.z=slope;
      const flag=mesh(triangle,flags[i%4],beach,x+dx,h,z,1,1,1,false);
      flag.rotation.z=slope;
    }
  }
  // A striped lighthouse on the northern rocks, a visual bearing from the pool.
  const light=group(scenery,12,0,-36);
  for(let i=0;i<6;i++)sphere(light,i%2?M.leaf2:M.ink,Math.sin(i*2)*2,.1,Math.cos(i*2)*2,2.8,1.4,2.35);
  for(let i=0;i<6;i++)mesh(new T.CylinderGeometry(1.94-(i+1)*.145,1.94-i*.145,1.58,16),i%2?red:white,light,0,1.82+i*1.58,0);
  cylinder(light,M.ink,0,10.65,0,1.65,.28);
  cylinder(light,new T.MeshBasicMaterial({color:0xffeb83}),0,11.45,0,.96,1.4);
  mesh(new T.ConeGeometry(1.54,1.08,16),red,light,0,12.61,0);
  sphere(light,M.yellow,0,13.2,0,.18);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    cylinder(light,M.ink,Math.cos(a),11.42,Math.sin(a),.05,1.4);
  }
  // Sailboats beyond the shore.
  for(const [i,[x,z]] of [[-35,34],[18,48],[-21,-36],[45,4]].entries()){
    const g=group(scenery,x,-.25,z);
    g.rotation.y=i*.76;
    sphere(g,white,0,0,0,2.25,.55,.86);
    cylinder(g,M.ink,0,2.1,0,.045,4.4);
    const sail=new T.BufferGeometry();
    sail.setAttribute('position',new T.Float32BufferAttribute([.11,.64,0,.11,4.1,0,2,.64,0],3));
    mesh(sail,flags[i%4],g,0,0,0,1,1,1,false);
    mesh(sail,flags[1],g,0,0,0,-.79,.85,1,false);
  }
  // Safe to instance static primitives only. Occluders and moving props
  // retain their individual transforms and visibility.
  if(!software){
    const buckets=new Map();
    for(const o of beach.children){
      if(!o.isMesh)continue;
      const key=o.geometry.id+':'+o.material.id+':'+o.castShadow;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(o);
    }
    for(const list of buckets.values()){
      if(list.length<4)continue;
      const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
      batch.castShadow=list[0].castShadow;batch.receiveShadow=true;
      list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);beach.remove(o)});
      beach.add(batch);
    }
  }
}
