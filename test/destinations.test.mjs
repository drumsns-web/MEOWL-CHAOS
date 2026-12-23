import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,destinationMatch} from '../dist/japan.mjs';
import {HALF_X,HALF_Z} from '../dist/valley.mjs';

const map=makeJapan();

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
