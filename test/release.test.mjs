import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const dist=new URL('../dist/',import.meta.url);
const read=name=>readFileSync(new URL(name,dist),'utf8');
const html=read('index.html');
const version=html.match(/id="releaseVersion">v([\d.]+)</)[1];

test('The title, newest release note and hosted entry points share a release',()=>{
 assert.ok(html.includes('<title>MEOWL CHAOS v'+version+' |'));
 assert.equal(html.match(/class="release-list"[^]*?<h3><span>v([\d.]+)</)[1],version);
 for(const asset of ['boot.js','style.css'])assert.ok(html.includes(asset+'?v='+version+'"'));
 for(const asset of ['game.js','lite.js'])assert.ok(read('boot.js').includes(asset+'?v='+version+"'"));
});

test('Refreshing the hosted game also selects the current scenery and gameplay modules',()=>{
 const {imports}=JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]);
 for(const file of readdirSync(dist).filter(name=>name.endsWith('.mjs'))){
  assert.equal(imports['./'+file],'./'+file+'?v='+version,file);
 }
});
