import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {GroundPatrol} from '../dist/patrol.mjs';
import {Market,savedMarket,patrolReward} from '../dist/market.mjs';

function field(remote=false){
 const scene=new T.Scene(),g=new T.Group(),body=new T.Group(),alarm=new T.Group();
 body.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()));
 g.add(body,alarm);g.position.set(0,10,-55);scene.add(g);
 const village={sources:[{g,body,alarm,limbs:[]}],walkers:[],civilians:remote?[{g,scare:0}]:[]};
 const p={x:0,y:10.025,z:0,grounded:true,heading:0,block:()=>false};
 const events=[],cues=[],storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
 const world={scene,above:()=>10,groundAt:()=>10};
 const game={village,p,world,guard:{},nest:{},market:new Market(storage),sfx:{play:(...args)=>cues.push(args)},toast:s=>events.push(s)};
 const q=new GroundPatrol(game);
 const step=n=>{for(let i=0;i<Math.round(n*25);i++){village.walkers=[];q.tick(.04)}};
 q.wait=0;
 return {game,q,step,p,storage,events,cues};
}
test('dispatch locates a real resident, includes relative height and stops beyond flying range',()=>{
 const {q,step,p,game,cues}=field(true);step(2);
 assert.ok(q.active);assert.equal(q.pairs.length,2);
 assert.equal(q.origin.z,-55);assert.ok(q.location);
 const info=q.report();
 assert.equal(info.left,88);assert.equal(info.count,2);assert.equal(info.dir,'北');
 assert.ok(info.range>45&&info.range<65);assert.ok(info.height>0);
 assert.equal(q.pairs[1].victim,game.village.civilians[0]);
 assert.equal(cues.filter(c=>c[0]==='ring').length,2);
 assert.equal(q.capture(),false);
 p.x=270;step(.08);assert.equal(q.report(),null);assert.equal(q.root.visible,false);
});
test('officers can net a low swoop but the high flier escapes without Miaowl',()=>{
 const {q,step,game,events}=field();
 step(59);assert.ok(q.pairs.every(a=>!a.caught));
 step(3);assert.ok(q.pairs[0].caught);
 assert.equal(q.pairs[1].caught,false);assert.equal(q.report().count,1);
 assert.equal(q.capture(),false);assert.equal(game.market.cash,300);
 step(31);assert.equal(q.active,false);assert.match(events.at(-1),/逃げ/);
 assert.equal(game.market.cash,300);
});
test('air interception, one reward per net, and old wallet compatibility',()=>{
 const {q,p,step,game,storage}=field();
 const previous={...game.market.s};delete previous.rescues;
 storage.setItem(savedMarket,JSON.stringify(previous));
 game.market=new Market(storage);assert.equal(game.market.patrolPay,0);
 step(3);assert.ok(q.slow>0);assert.equal(q.target.i,0);
 assert.ok(q.capture());assert.ok(!q.capture());step(.7);
 assert.equal(game.market.cash,300+patrolReward);assert.equal(q.target,null);
 const bird=q.pairs[1].cat.position;
 p.y=bird.y;p.grounded=false;step(.12);assert.equal(q.target.i,1);
 assert.ok(q.capture());step(.7);
 assert.equal(game.market.cash,300+2*patrolReward);
 assert.equal(q.report(),null);step(4);
 assert.equal(new Market(storage).cash,300+2*patrolReward);
 assert.equal(q.active,false);
});
test('dry land only, reuse of actors, and conflict with airship raid',()=>{
 const {q,step,game,p}=field();
 p.boat={};step(1);assert.equal(q.active,false);
 p.boat=null;game.world.groundAt=()=>0;p.y=.025;step(.6);assert.equal(q.active,false);
 game.world.groundAt=()=>10;p.y=10.025;q.wait=0;step(1);
 const root=q.root;assert.ok(q.active);assert.equal(game.village.walkers.length,2);
 game.guard.active=true;step(.1);assert.equal(q.active,false);
 game.guard.active=false;q.wait=0;step(.1);
 assert.ok(q.active);assert.equal(q.root,root);
 assert.ok(q.pairs.every(a=>!a.net.visible&&!a.caught&&!a.cast&&!a.ink.visible));
});
