import test from 'node:test';
import assert from 'node:assert/strict';
import {Market,orders,bill,tax,projects,lessons,stories,crops,catches,field} from '../dist/market.mjs';
import {visitRoute,homes} from '../dist/valley.mjs';
import {readBindings,defaults,actionFor} from '../dist/bindings.mjs';

const store=()=>({getItem(){return this.raw??null},setItem(key,json){this.raw=json}});
const yard=h=>({...visitRoute(h),y:h.y+.025,grounded:true});

test('all 18 requests have four affordable whole-coin exercises, including discounts',()=>{
  assert.equal(orders.length,18);
  for(const j of orders){
    assert.ok(j.shop&&j.to&&j.shop!==j.to);
    const variations=new Set();
    for(let i=0;i<4;i++){
      const b=bill(j,i);
      variations.add(b.price);
      assert.equal(b.total,b.price*j.qty*(100-j.off)/100);
      assert.ok(Number.isInteger(b.change)&&b.change>0);
      assert.equal(b.budget,b.total+b.change);
      assert.equal(b.fee,b.reward+tax);
    }
    assert.equal(variations.size,4);
  }
  assert.deepEqual(orders.map(o=>bill(o).change),[40,30,15,15,60,25,20,90,60,215,100,116,230,180,260,141,440,415]);
});

test('payment is local, saved separately from personal cash and cannot be collected twice',()=>{
  const disk=store();
  let m=new Market(disk);
  for(const j of orders){
    const before=m.cash,p=yard(j.shop),q=yard(j.to);
    assert.ok(m.take(j.id));assert.ok(!m.take(0));
    m=new Market(disk);
    const {change,reward}=m.receipt;
    assert.ok(!m.deliver(q)&&!m.checkout(q,change));
    assert.ok(!m.checkout({...p,grounded:false},change));
    assert.ok(!m.checkout(p,change+1));assert.ok(m.checkout(p,change));
    assert.ok(!m.checkout(p,change));assert.ok(!m.deliver(p));
    m=new Market(disk);
    assert.equal(m.target,j.to);assert.equal(m.cash,before);
    assert.ok(m.deliver(q));assert.ok(!m.deliver(q));
    assert.equal(m.cash,before+reward);assert.equal(m.fund,(j.id+1)*tax);
  }
  assert.equal(m.earned,1800);
  assert.equal(m.done,18);
  assert.equal(new Market(disk).cash,2100);
});

test('the public budget can pay for each building project just once',()=>{
  const disk=store(),m=new Market(disk);
  assert.ok(!m.build(0));
  for(let i=0;i<9;i++){
    m.take(i);m.checkout(yard(m.target),m.receipt.change);m.deliver(yard(m.target));
  }
  const cash=m.cash;
  projects.forEach((_,i)=>{assert.ok(m.build(i));assert.ok(!m.build(i))});
  const after=new Market(disk);
  assert.equal(after.fund,0);assert.equal(after.cash,cash);
  assert.deepEqual(after.s.works,[0,1,2]);
});

test('cancelling, even after checkout, cannot turn entrusted money into income',()=>{
  const m=new Market(store());
  m.take(12);m.checkout(yard(m.target),230);m.cancel();
  assert.equal(m.cash,300);assert.equal(m.fund,0);assert.ok(!m.target&&!m.s.paid);
  m.take(0);assert.equal(m.receipt.change,40);
});

test('only a new week changes prices and pays dividends to existing holders',()=>{
  const disk=store(),m=new Market(disk);
  assert.ok(!m.trade(1,false)&&!m.trade(-1,true));
  assert.ok(m.trade(0,true)&&m.trade(1,true));
  assert.ok(!m.trade(0,true)&&!m.trade(2,true));
  assert.equal(m.cash,120);assert.equal(m.value,180);assert.equal(m.gain,0);
  assert.ok(!m.advance(0,2));assert.equal(m.s.week,0);
  assert.ok(m.advance(0,1));assert.ok(!m.advance(0,1));
  assert.equal(m.s.lastDividend,4);
  assert.equal(m.cash,124);assert.equal(m.value,185);assert.equal(m.gain,9);
  const after=new Market(disk);
  assert.ok(after.trade(1,false));assert.equal(after.s.sold,-10);
  assert.ok(after.trade(0,false));assert.equal(after.s.sold,5);
  assert.equal(after.value,0);assert.equal(after.cash,309);
  assert.ok(after.advance(1,1,()=>0));assert.equal(after.s.lastDividend,0);
  assert.equal(after.s.dividends,4);
});

test('wallet and portfolio balance over repeated weeks and cannot borrow',()=>{
  const disk=store();let m=new Market(disk);
  for(let week=0;week<220;week++){
    const i=week%3;
    m.trade(i,!m.s.shares[i]);m.advance(week,1,()=>week%13/13);
    m=new Market(disk);
    assert.ok(m.cash>=0&&m.prices.every(n=>n>=10));
    assert.equal(m.cash+m.value,300+m.gain);
    assert.equal(m.s.week,week+1);
  }
  assert.equal(m.s.history.length,9);
  assert.equal(lessons.length,12);assert.equal(stories.length,12);
  for(const q of lessons)assert.equal(new Set(q.slice(1,4)).size,3);
});

test('bad or unavailable storage does not block shopping or mint money',()=>{
  const disk=store(),m=new Market(disk);
  disk.raw=JSON.stringify({...m.s,works:[0]});
  assert.equal(new Market(disk).fund,0);
  disk.raw=JSON.stringify({...m.s,shares:[1000,0,0]});
  assert.equal(new Market(disk).cash,300);
  const blocked=new Market({getItem(){throw Error()},setItem(){throw Error()}});
  assert.ok(blocked.take(0));assert.equal(blocked.saved,false);
});

test('existing custom key K is preserved when the market shortcut is added',()=>{
  const old=defaults();delete old.KeyK;old.KeyP='KeyK';
  const mapped=readBindings(JSON.stringify(old));
  assert.equal(actionFor(mapped,'KeyK'),'KeyP');
  assert.equal(actionFor(mapped,mapped.KeyK),'KeyK');
});

const fieldFeet={x:field.x,z:field.z+4.65,y:homes[3].y+.025,grounded:true};
test('four crops require a purchased seed, a visit and a later matching season',()=>{
  const disk=store();
  let m=new Market(disk);
  for(const [i,c] of crops.entries()){
    const before=m.cash;
    assert.ok(!m.plant(fieldFeet,i));assert.ok(m.seed(i));assert.ok(!m.seed(i));
    assert.equal(m.cash,before-c.cost);
    assert.ok(!m.plant(yard(homes[0]),i));assert.ok(m.plant(fieldFeet,i));
    assert.ok(!m.harvest(fieldFeet,i));
  }
  assert.equal(m.cash,40);
  for(let turn=1;turn<=8;turn++){
    m.nextSeason();m=new Market(disk);
    assert.equal(m.season,turn%4);
    for(const [i,c] of crops.entries()){
      assert.ok(!m.harvest({...fieldFeet,grounded:false},i));
      assert.equal(m.harvest(fieldFeet,i),m.season===c.season);
      assert.ok(!m.harvest(fieldFeet,i));
      assert.ok(!m.seed(i));
    }
  }
  m=new Market(disk);
  assert.equal(m.harvestValue,920);
  assert.ok(!m.sellFruit(yard(homes[7])));
  assert.equal(m.sellFruit(yard(homes[30])),920);
  assert.equal(m.sellFruit(yard(homes[14])),0);
  assert.equal(new Market(disk).cash,960);
  assert.equal(m.fund,0);
});

test('unpicked fruit waits for its next season and different shops take the same crop',()=>{
  const m=new Market(store());
  m.seed(0);m.plant(fieldFeet,0);m.nextSeason();
  assert.equal(m.phase(0),'ripe');m.nextSeason();assert.ok(!m.harvest(fieldFeet,0));
  for(let k=0;k<3;k++)m.nextSeason();
  assert.ok(m.harvest(fieldFeet,0));
  assert.equal(m.sellFruit(yard(homes[14])),90);
  assert.equal(m.income,40);
});

test('fishmongers buy only the fish in the claws and release it once',()=>{
  const disk=store(),m=new Market(disk);
  let removed=0;
  const g={detach(){removed++}};
  for(const [i,type] of ['salmon','bass'].entries()){
    g.held={type};g.p=yard(homes[14]);
    assert.equal(m.sellFish(g),0);
    g.p=yard(homes[[7,24][i]]);
    g.indoor=true;assert.equal(m.sellFish(g),0);g.indoor=false;
    assert.equal(m.sellFish(g),catches[type].price);
    assert.equal(g.held,null);assert.equal(m.sellFish(g),0);
  }
  assert.equal(removed,2);assert.equal(new Market(disk).cash,460);
});

test('investments, stocks of fruit and delivery cash stay separate',()=>{
  const m=new Market(store());
  m.trade(0,true);m.trade(2,true);
  assert.equal(m.cash,50);assert.ok(!m.seed(3));assert.ok(m.seed(0));
  assert.equal(m.cash,0);
  m.take(0);m.checkout(yard(m.target),40);m.deliver(yard(m.target));
  assert.equal(m.cash,80);assert.ok(m.seed(3));assert.equal(m.cash,0);
  assert.equal(m.fund,20);
});

test('custom flight controls keep Y and U on upgrade',()=>{
  const old=defaults();delete old.KeyY;delete old.KeyU;
  old.KeyH='KeyY';old.KeyB='KeyU';
  const layout=readBindings(JSON.stringify(old));
  for(const k of ['KeyY','KeyU','KeyH','KeyB'])assert.equal(actionFor(layout,layout[k]),k);
  assert.equal(actionFor(layout,'KeyU'),'KeyB');assert.equal(actionFor(layout,'KeyY'),'KeyH');
});
