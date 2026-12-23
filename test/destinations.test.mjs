import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,destinationMatch} from '../dist/japan.mjs';
import {Soar,HALF_X,HALF_Z} from '../dist/valley.mjs';

const map=makeJapan();

test('200 forts cover all prefectures and sampled keep roofs and ruins use different geometry',()=>{
 assert.equal(map.castles.length,200);
 assert.equal(new Set(map.castles.map(q=>q.pref)).size,47);
 assert.equal(new Set(map.castles.map(q=>q.name)).size,200);
 for(const q of [...map.castles,...map.sights]){
  assert.ok(Number.isFinite(q.y)&&Number.isFinite(map.above(q.x,q.z)),q.name);
  assert.ok(q.y>map.above(q.x,q.z)+30,q.name);
 }
 const q=map.castles.find(t=>t.name==='小田原城');
 assert.ok(Math.abs(map.above(q.x,q.z)-q.base-36.43)<.05);
 const ruins=map.castles.find(t=>t.name==='竹田城');
 assert.ok(map.above(ruins.x,ruins.z)-ruins.base<12);
});
test('Miaowl lands and rests on the observation deck, cap and keep, then flies off',()=>{
 const light=map.sights[0],keep=map.castles[22];
 for(const [x,z] of [[light.x+6,light.z],[light.x+2,light.z],[keep.x,keep.z]]){
  const p=new Soar(map.footing,map.footing);
  p.block=map.blocks;p.onRoof=(x,z)=>map.footing(x,z)>map.height(x,z)+.4;
  const floor=map.footing(x,z);
  assert.ok(floor>map.height(x,z)+30);
  Object.assign(p,{x,z,y:floor+6,grounded:false});
  for(let i=0;i<150;i++)p.tick(1/60,{up:-1});
  assert.ok(p.grounded);
  assert.ok(Math.abs(p.y-floor-.025)<.001);
  for(let i=0;i<35;i++)p.tick(1/60,{up:1});
  assert.ok(!p.grounded&&p.y>floor+1);
 }
 const p=new Soar(map.footing,map.footing);
 p.block=map.blocks;p.onRoof=(x,z)=>map.footing(x,z)>map.height(x,z)+.4;
 Object.assign(p,{x:light.x+12,z:light.z,y:102,heading:-Math.PI/2,grounded:false});
 for(let i=0;i<60;i++)p.tick(1/60,{forward:1});
 assert.ok(p.x>=light.x+8.74&&p.x<light.x+12);
 assert.ok(p.y<105);
});


test('Enoshima can be found by either spelling or landmark name and previews from offshore',()=>{
 const site=map.sites.find(q=>q.name==='江の島');
 for(const text of ['江ノ島','江の島灯台','シーキャンドル','神奈川 江の島','Enoshima'])
  assert.ok(destinationMatch(site,text),text);
 const {x,z,preview:p}=site;
 assert.ok(Math.abs(map.height(x,z)-59.81)<.01);
 assert.ok(map.place(x,z).includes('江の島'));
 assert.equal(map.height(x,z+500),0);
 assert.ok(map.height(x+90,z)>35);
 assert.ok(Math.abs(map.above(x+327,z-506)-4.2)<.01);
 assert.ok(map.height(x-30,z-400)<10);
 assert.ok(Math.abs(map.above(x,z)-119.61)<.01);
 assert.ok(Math.abs(map.above(x+6,z)-105.71)<.01);
 assert.ok(Math.abs(map.above(x+16,z+10)-65.81)<.01);
 assert.ok(map.flightFloor(x+26,z)>=119.6);
 assert.equal(map.height(p.x,p.z),0);
 assert.ok(map.above(p.x,p.z)+42<p.y);
 assert.ok(Math.abs(Math.atan2(p.x-x,z-p.z)-p.yaw)<1e-6);
 assert.ok(!map.towns3D.list.some(q=>q.site===site));
});

test('All 47 prefectures have one capital independent of the airport list',()=>{
 assert.equal(map.seats.length,47);
 assert.equal(new Set(map.seats.map(q=>q.pref)).size,47);
 assert.equal(map.seats.find(q=>q.pref==='東京都').name,'東京');
 assert.equal(map.seats.find(q=>q.pref==='福岡県').name,'福岡');
 assert.equal(map.seats.find(q=>q.pref==='三重県').name,'津');
 assert.ok(map.seats.every(q=>map.sites.includes(q)));
 assert.ok(!map.sites.some(q=>q.airport));
});

test('Airport and capital positions are usable by the existing flight planner',()=>{
 assert.equal(map.airports.length,97);
 assert.equal(new Set(map.airports.map(q=>q.name)).size,97);
 for(const q of [...map.seats,...map.airports]){
  assert.ok(q.waypoint && Math.abs(q.x)<HALF_X && Math.abs(q.z)<HALF_Z,q.name);
  assert.equal(q.y,Math.ceil(map.height(q.x,q.z))+130,q.name);
 }
 const field=map.airports.find(q=>q.iata==='HND');
 const tokyo=map.seats.find(q=>q.name==='東京');
 const d=Math.hypot(field.x-tokyo.x,field.z-tokyo.z);
 assert.ok(d>12000&&d<25000);
});

test('Airport search accepts names, aliases, prefectures, and codes',()=>{
 const search=query=>map.airports.filter(site=>destinationMatch(site,query)).map(q=>q.name);
 for(const term of ['東京国際空港','東京 羽田','HND','ｈｎｄ','rjtt'])assert.deepEqual(search(term),['羽田空港']);
 assert.deepEqual(search('伊丹空港'),['大阪国際空港']);
 assert.deepEqual(search('セントレア'),['中部国際空港']);
 assert.deepEqual(search('該当なし'),[]);
 assert.equal(search('沖縄県').length,13);
 assert.equal(search('').length,97);
});
