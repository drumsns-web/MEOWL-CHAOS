import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,projectJapan,destinationMatch} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {Scene} from '../dist/vendor/three.module.min.js';

const j=makeJapan(),sites=j.sights.filter(q=>q.venue);
test('Venue search includes the earlier domes, shrines and normalized names',()=>{
 const find=s=>j.sights.filter(q=>destinationMatch(q,s));
 assert.equal(sites.length,40);
 assert.equal(find('球場').length,13);
 assert.equal(find('神社').length,138);
 assert.equal(find('寺院').length,13);
 assert.equal(find('遊園地').length,7);
 for(const [key,id] of [['サンシャイン６０',531],['USJ',526],['TDL',524],['TDS',525],['甲子園',508],['西新宿 三角ビル',533],['武道館',517],['球場 東京ドーム',306],['球場 札幌',451]]){
  assert.ok(find(key).some(q=>q.id===id),key);
 }
});
test('Budokan has a gilded shoulder, pointed tip and solid drum at both detail levels',()=>{
 for(const low of [true,false]){
  const m=monuments(projectJapan,j.height);m.init();
  const tick=m.attach(new Scene(),low),q=m.sights.find(s=>s.id===517);
  tick(q.preview);
  const {position,color}=q.root.children[0].geometry.attributes;
  const top=m.floor(q.x,q.z,false)-q.base;
  assert.ok(top>44.4&&top<44.6);
  assert.ok(m.floor(q.x+4,q.z,false)-q.base>41);
  assert.ok(m.floor(q.x+5,q.z,false)-q.base>39);
  assert.ok(m.floor(q.x+4.78,q.z,false,.52)>m.floor(q.x+4.78,q.z,false)+1);
  let gold=0;
  for(let i=0;i<position.count;i++)if(position.getY(i)>40.1){
   if(position.getY(i)>44.2)assert.ok(Math.hypot(position.getX(i),position.getZ(i))<.2);
   if(color.getX(i)>color.getY(i)&&color.getY(i)>color.getZ(i)*2)gold++;
  }
  assert.ok(gold>100);
 }
});
test('Budokan has eight raised hips and a concave, landable copper roof',()=>{
 for(const low of [true,false]){
  const m=monuments(projectJapan,j.height);m.init();
  const tick=m.attach(new Scene(),low),q=m.sights.find(s=>s.id===517);
  tick(q.preview);
  const floor=(r,a)=>m.floor(q.x+r*Math.sin(a),q.z+r*Math.cos(a),false)-q.base;
  for(let i=0;i<8;i++){
   const hip=i*Math.PI/4,face=hip+Math.PI/8;
   const [top,mid,lower,lip]=[10,30,50,62].map(r=>floor(r,face));
   assert.ok(top<35&&top>33&&mid>lower&&lower>lip&&lip>15);
   assert.ok(top-mid>mid-lower+1);
   assert.ok(floor(68,hip)>lip+2);
  }
 }
});
test('Fields stay open, while domes and skyscrapers have solid roofs',()=>{
 for(const [id,min,max] of [[508,1,4],[512,1,4],[509,69,74],[511,82,86],[531,238,241],[533,209,211]]){
  const q=sites.find(z=>z.id===id),h=j.footing(q.x,q.z)-q.base;
  assert.ok(min<h&&h<max,q.name+' '+h);
 }
});
test('Venue previews and geometry in both modes fit inside the intended envelopes',()=>{
 for(const soft of [true,false]){
  const scene=new Scene(),m=monuments(projectJapan,j.height);
  m.init();const tick=m.attach(scene,soft);
  for(const q of m.sights.filter(q=>q.venue)){
   const p=q.preview;tick(p);
   assert.ok(p.y>j.above(p.x,p.z)+4,q.name);
   assert.equal(q.root.children.length,1);
   const geo=q.root.children[0].geometry,pos=geo.attributes.position;
   assert.ok(geo.attributes.normal.array.every(Number.isFinite));
   assert.ok(geo.index.array.every(i=>i<pos.count));
   for(let i=0;i<pos.count;i++){
    assert.ok(Math.hypot(pos.getX(i),pos.getZ(i))<q.range,q.name+' radius');
    assert.ok(pos.getY(i)<=q.h+1,q.name+' height '+pos.getY(i));
   }
  }
  tick({x:0,y:100000,z:0});assert.equal(scene.children.length,0);
 }
});
