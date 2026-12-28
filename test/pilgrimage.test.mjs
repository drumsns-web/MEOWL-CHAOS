import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,projectJapan,destinationMatch} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {stampBook,blessing,shrineLights} from '../dist/pilgrimage.mjs';
import {Scene} from '../dist/vendor/three.module.min.js';

const world=makeJapan(),sites=world.pilgrimage;
const find=term=>sites.filter(q=>destinationMatch(q,term));
const visit=(book,point,speed=0)=>{
 const stamped=[];
 for(let i=0;i<24;i++){
  const site=book.update(point,.1,{groundSpeed:speed});
  if(site)stamped.push(site.id);
 }
 return stamped;
};

test('The journal covers all prefectures, both Ise sanctuaries and the three Kumano sites',()=>{
 assert.equal(sites.length,150);
 assert.equal(new Set(sites.map(q=>q.pref)).size,47);
 assert.equal(new Set(sites.map(q=>q.id)).size,150);
 assert.equal(new Set(sites.map(q=>blessing(q)[0])).size,5);
 assert.deepEqual(find('伊勢神宮').map(q=>q.id),[461,653]);
 assert.equal(find('三重 豊受大神宮')[0].id,653);
 assert.equal(find('伊勢神宮内宮')[0].id,461);
 assert.equal(find('熊野三山').length,3);
 assert.equal(find('二十二社').length,26);
 assert.equal(find('パワースポット').length,150);
});

test('Every preview earns exactly its own stamp and restores that entry on reload',()=>{
 let data;
 const store={getItem(){return data},setItem(k,v){data=v}};
 const book=stampBook(sites,store);
 for(const site of sites){
  assert.deepEqual(visit(book,site.preview),[site.id],site.name);
  assert.deepEqual(visit(book,site.preview),[]);
 }
 const again=stampBook(sites,store);
 assert.deepEqual([...again.entries],[...book.entries]);
 assert.deepEqual(visit(again,sites[0].preview),[]);
});

test('Both outer approach views and the haiden count as one visit',()=>{
 const q=find('靖国神社')[0],book=stampBook(sites,{getItem(){},setItem(){}});
 assert.deepEqual(visit(book,q.views[0].eye),[466]);
 assert.deepEqual(visit(book,q.views[1].eye),[]);
 assert.equal(book.spot,q);
 assert.deepEqual(visit(book,q.preview),[]);
 assert.equal(book.entries.size,1);
});
test('Ignore invalid entries, flight at altitude, fast ships and interrupted visits; handle disabled storage',()=>{
 const q=sites[0],p=q.preview;
 const book=stampBook(sites,{getItem:()=>'[[0,100],[60000,8],[461,null]]',setItem(){throw Error('quota')}});
 assert.equal(book.entries.size,0);
 assert.deepEqual(visit(book,{...p,y:q.base+500}),[]);
 assert.deepEqual(visit(book,p,150),[]);
 for(let n=0;n<3;n++){
  for(let i=0;i<15;i++)assert.equal(book.update(p,.1),null);
  book.update(null,.2);
 }
 assert.deepEqual(visit(book,p),[q.id]);
 assert.equal(book.saved,false);
 assert.deepEqual(visit(book,p),[]);
});
test('Naiku and Geku have opposite storehouse layouts and solid main roofs in both renderers',()=>{
 for(const low of [true,false]){
  const m=monuments(projectJapan,world.height);m.init();
  const tick=m.attach(new Scene(),low);
  for(const q of m.sights.filter(s=>s.shrineStyle)){
   tick(q.preview);
   const h=(dx,dz)=>m.floor(q.x+dx,q.z+dz,false)-q.base;
   assert.ok(h(0,0)>10,q.name);
   if(q.shrineStyle==='ise'){
    const z=q.id===461?-10:10;
    assert.ok(h(14,z)>7&&h(-14,z)>7&&h(14,-z)<1,q.name);
   }
  }
 }
});

test('Each renderer reuses the lights and respects the visibility and reduced motion settings',()=>{
 for(const soft of [false,true]){
  const parent=new Scene(),show=shrineLights(parent,soft,true);
  const group=parent.children[0],q=sites[0];
  assert.equal(group.visible,false);
  show(q,q.preview,.5);
  assert.ok(group.visible);
  const read=()=>soft?group.children[0].position.toArray():[...group.children[0].geometry.attributes.position.array];
  const initial=read();
  show(q,q.preview,.5);
  assert.deepEqual(read(),initial);
  show(sites[1],sites[1].preview,.25);
  assert.equal(group.position.x,sites[1].x);
  assert.equal(parent.children.length,1);
  parent.visible=false;show(q,q.preview,.1);
  assert.equal(group.visible,false);
  parent.visible=true;show(q,q.preview,.1);show(null,q.preview,.1);
  assert.equal(group.visible,false);
 }
});

